"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { promisify } = require("node:util");
const { Pool } = require("pg");
const { WebSocketServer, WebSocket } = require("ws");

const scrypt = promisify(crypto.scrypt);
const PORT = Number(process.env.PORT || 10000);
const SESSION_DAYS = 30;
const MAX_BODY_BYTES = 900_000;
const ALLOWED_STICKERS = new Set(["🎄", "❄️", "☃️", "🎁", "✨", "🧦", "🕯️", "🥂", "🦌", "🍪", "🤍", "🌟"]);
const SESSION_COOKIE = "floxgram_session";
const databaseUrl = process.env.DATABASE_URI || process.env.DATABASE_URL;
const pool = new Pool({
  connectionString: databaseUrl,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false
});
const activeSockets = new Map();

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function normalizeUsername(value) {
  return value.trim().replace(/^@/, "").toLowerCase();
}

function publicUser(row) {
  return {
    id: String(row.id),
    username: row.username,
    firstName: row.first_name,
    lastName: row.last_name,
    avatar: row.avatar
  };
}

function getCookie(request, name) {
  const cookie = request.headers.cookie || "";
  for (const part of cookie.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return null;
}

function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}${secure}`);
}

function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function getAuthenticatedUser(request) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) throw new HttpError(401, "Войдите в аккаунт");
  const result = await pool.query(
    `SELECT u.id, u.username, u.first_name, u.last_name, u.avatar
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
    [hashToken(token)]
  );
  if (!result.rowCount) throw new HttpError(401, "Сессия истекла, войдите снова");
  return publicUser(result.rows[0]);
}

async function readJson(request) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) throw new HttpError(413, "Слишком большой запрос");
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new HttpError(400, "Ожидается JSON-объект");
    }
    return value;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "Некорректный JSON");
  }
}

function validateProfile(input, includePassword = false) {
  const firstName = typeof input.firstName === "string" ? input.firstName.trim() : "";
  const lastName = typeof input.lastName === "string" ? input.lastName.trim() : "";
  const username = normalizeUsername(typeof input.username === "string" ? input.username : "");
  const avatar = input.avatar === "" || input.avatar == null ? null : input.avatar;
  if (!firstName || firstName.length > 40 || lastName.length > 40) {
    throw new HttpError(400, "Имя обязательно, максимум 40 символов");
  }
  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    throw new HttpError(400, "Username: 3–24 латинских букв, цифр или знаков _");
  }
  if (avatar !== null && (
    typeof avatar !== "string" ||
    avatar.length > 700_000 ||
    !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar)
  )) {
    throw new HttpError(400, "Фото должно быть JPEG, PNG или WebP до 500 КБ");
  }
  if (includePassword) {
    if (typeof input.password !== "string" || input.password.length < 8 || Buffer.byteLength(input.password) > 128) {
      throw new HttpError(400, "Пароль должен содержать от 8 до 128 байт");
    }
  }
  return { firstName, lastName, username, avatar };
}

async function createSession(response, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await pool.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [hashToken(token), userId, expiresAt]
  );
  setSessionCookie(response, token);
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(value));
}

function safeUserQuery(row) {
  return {
    id: String(row.user_id),
    username: row.username,
    firstName: row.first_name,
    lastName: row.last_name,
    avatar: row.avatar,
    conversationId: row.conversation_id ? String(row.conversation_id) : null,
    lastMessage: row.last_message || "",
    lastMessageKind: row.last_message_kind || "text",
    lastMessageAt: row.last_message_at || null
  };
}

async function getOrCreateConversation(userId, peerId) {
  if (!/^\d{1,19}$/.test(String(peerId))) {
    throw new HttpError(400, "Выберите другого пользователя");
  }
  const normalizedPeerId = BigInt(peerId).toString();
  if (BigInt(normalizedPeerId) > 9_223_372_036_854_775_807n) {
    throw new HttpError(400, "Некорректный пользователь");
  }
  if (String(userId) === normalizedPeerId) throw new HttpError(400, "Выберите другого пользователя");
  const peer = await pool.query("SELECT id FROM users WHERE id = $1", [normalizedPeerId]);
  if (!peer.rowCount) throw new HttpError(404, "Пользователь не найден");
  const [memberA, memberB] = BigInt(userId) < BigInt(normalizedPeerId) ? [userId, normalizedPeerId] : [normalizedPeerId, userId];
  const result = await pool.query(
    `INSERT INTO conversations (member_a, member_b) VALUES ($1, $2)
     ON CONFLICT (member_a, member_b) DO UPDATE SET member_a = EXCLUDED.member_a
     RETURNING id`,
    [memberA, memberB]
  );
  return String(result.rows[0].id);
}

async function handleApi(request, response, url) {
  const method = request.method;
  const route = url.pathname;

  if (method === "POST" && route === "/api/auth/register") {
    const input = await readJson(request);
    const profile = validateProfile(input, true);
    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = await scrypt(input.password, salt, 64);
    let result;
    try {
      result = await pool.query(
        `INSERT INTO users (username, first_name, last_name, avatar, password_salt, password_hash)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, username, first_name, last_name, avatar`,
        [profile.username, profile.firstName, profile.lastName, profile.avatar, salt, passwordHash.toString("hex")]
      );
    } catch (error) {
      if (error.code === "23505") throw new HttpError(409, "Это имя пользователя уже занято");
      throw error;
    }
    await createSession(response, result.rows[0].id);
    return sendJson(response, 201, { user: publicUser(result.rows[0]) });
  }

  if (method === "POST" && route === "/api/auth/login") {
    const input = await readJson(request);
    const username = normalizeUsername(typeof input.username === "string" ? input.username : "");
    if (!/^[a-z0-9_]{3,24}$/.test(username) || typeof input.password !== "string") {
      throw new HttpError(400, "Введите username и пароль");
    }
    const result = await pool.query(
      `SELECT id, username, first_name, last_name, avatar, password_salt, password_hash
       FROM users WHERE username = $1`,
      [username]
    );
    const row = result.rows[0];
    if (!row) throw new HttpError(401, "Неверный username или пароль");
    const candidate = await scrypt(input.password, row.password_salt, 64);
    const expected = Buffer.from(row.password_hash, "hex");
    if (expected.length !== candidate.length || !crypto.timingSafeEqual(expected, candidate)) {
      throw new HttpError(401, "Неверный username или пароль");
    }
    await createSession(response, row.id);
    return sendJson(response, 200, { user: publicUser(row) });
  }

  if (method === "POST" && route === "/api/auth/logout") {
    const token = getCookie(request, SESSION_COOKIE);
    if (token) await pool.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
    clearSessionCookie(response);
    return sendJson(response, 200, { ok: true });
  }

  const user = await getAuthenticatedUser(request);
  if (method === "GET" && route === "/api/me") return sendJson(response, 200, { user });

  if (method === "PUT" && route === "/api/me") {
    const profile = validateProfile(await readJson(request));
    try {
      const result = await pool.query(
        `UPDATE users SET username = $1, first_name = $2, last_name = $3, avatar = $4
         WHERE id = $5
         RETURNING id, username, first_name, last_name, avatar`,
        [profile.username, profile.firstName, profile.lastName, profile.avatar, user.id]
      );
      return sendJson(response, 200, { user: publicUser(result.rows[0]) });
    } catch (error) {
      if (error.code === "23505") throw new HttpError(409, "Это имя пользователя уже занято");
      throw error;
    }
  }

  if (method === "GET" && route === "/api/users") {
    const query = normalizeUsername(url.searchParams.get("q") || "");
    if (!/^[a-z0-9_]{2,24}$/.test(query)) return sendJson(response, 200, { users: [] });
    const result = await pool.query(
      `SELECT id AS user_id, username, first_name, last_name, avatar
       FROM users
       WHERE STRPOS(username, $1) > 0 AND id <> $2
       ORDER BY CASE WHEN username = $1 THEN 0 ELSE 1 END, username
       LIMIT 15`,
      [query, user.id]
    );
    return sendJson(response, 200, { users: result.rows.map(safeUserQuery) });
  }

  if (method === "GET" && route === "/api/chats") {
    const result = await pool.query(
      `SELECT c.id AS conversation_id, u.id AS user_id, u.username, u.first_name, u.last_name, u.avatar,
              m.body AS last_message, m.kind AS last_message_kind, m.created_at AS last_message_at
       FROM conversations c
       JOIN users u ON u.id = CASE WHEN c.member_a = $1 THEN c.member_b ELSE c.member_a END
       LEFT JOIN LATERAL (
         SELECT body, kind, created_at FROM messages
         WHERE conversation_id = c.id ORDER BY id DESC LIMIT 1
       ) m ON TRUE
       WHERE c.member_a = $1 OR c.member_b = $1
       ORDER BY m.created_at DESC NULLS LAST, c.id DESC`,
      [user.id]
    );
    return sendJson(response, 200, { chats: result.rows.map(safeUserQuery) });
  }

  if (method === "POST" && route === "/api/chats") {
    const input = await readJson(request);
    const conversationId = await getOrCreateConversation(user.id, input.userId);
    return sendJson(response, 201, { conversationId });
  }

  const messageRoute = route.match(/^\/api\/chats\/(\d+)\/messages$/);
  if (method === "GET" && messageRoute) {
    const result = await pool.query(
      `SELECT m.id, m.sender_id, m.kind, m.body, m.created_at
       FROM messages m JOIN conversations c ON c.id = m.conversation_id
       WHERE c.id = $1 AND (c.member_a = $2 OR c.member_b = $2)
       ORDER BY m.id DESC LIMIT 100`,
      [messageRoute[1], user.id]
    );
    return sendJson(response, 200, {
      messages: result.rows.reverse().map(row => ({
        id: String(row.id),
        senderId: String(row.sender_id),
        kind: row.kind,
        body: row.body,
        createdAt: row.created_at
      }))
    });
  }

  throw new HttpError(404, "Маршрут не найден");
}

function sendSocketJson(socket, payload) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}

async function persistAndSendMessage(sender, payload) {
  if (!payload || !["text", "sticker"].includes(payload.kind)) throw new HttpError(400, "Некорректный тип сообщения");
  const to = String(payload.to || "");
  const body = typeof payload.body === "string" ? payload.body.trim() : "";
  if (payload.kind === "text" && (!body || body.length > 2000)) throw new HttpError(400, "Сообщение должно быть от 1 до 2000 символов");
  if (payload.kind === "sticker" && !ALLOWED_STICKERS.has(body)) throw new HttpError(400, "Неизвестный стикер");

  const conversationId = await getOrCreateConversation(sender.id, to);
  const result = await pool.query(
    `INSERT INTO messages (conversation_id, sender_id, kind, body)
     VALUES ($1, $2, $3, $4)
     RETURNING id, sender_id, kind, body, created_at`,
    [conversationId, sender.id, payload.kind, body]
  );
  const row = result.rows[0];
  const message = {
    type: "message",
    conversationId,
    message: {
      id: String(row.id),
      senderId: String(row.sender_id),
      sender,
      kind: row.kind,
      body: row.body,
      createdAt: row.created_at
    }
  };
  for (const userId of [String(sender.id), to]) {
    for (const socket of activeSockets.get(userId) || []) sendSocketJson(socket, message);
  }
}

async function handleSocketMessage(user, socket, data) {
  if (data.length > 16_384) throw new HttpError(413, "Сообщение слишком большое");
  let payload;
  try {
    payload = JSON.parse(data.toString());
  } catch {
    throw new HttpError(400, "Некорректный формат сообщения");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new HttpError(400, "Некорректный формат сообщения");
  }
  if (payload.type !== "send") throw new HttpError(400, "Неизвестная команда");
  await persistAndSendMessage(user, payload);
}

function handleSocketConnection(socket, user) {
  const userId = String(user.id);
  if (!activeSockets.has(userId)) activeSockets.set(userId, new Set());
  activeSockets.get(userId).add(socket);
  sendSocketJson(socket, { type: "ready" });
  socket.on("message", data => {
    handleSocketMessage(user, socket, data).catch(error => {
      if (error instanceof HttpError) sendSocketJson(socket, { type: "error", message: error.message });
      else {
        console.error("WebSocket message failed:", error);
        sendSocketJson(socket, { type: "error", message: "Не удалось отправить сообщение" });
      }
    });
  });
  socket.on("close", () => {
    const sockets = activeSockets.get(userId);
    sockets?.delete(socket);
    if (sockets?.size === 0) activeSockets.delete(userId);
  });
}

function setSecurityHeaders(response) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("X-Frame-Options", "DENY");
}

const server = http.createServer(async (request, response) => {
  setSecurityHeaders(response);
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  try {
    if (url.pathname === "/healthz" && request.method === "GET") {
      await pool.query("SELECT 1");
      return sendJson(response, 200, { ok: true });
    }
    if (url.pathname.startsWith("/api/")) return await handleApi(request, response, url);
    const staticFiles = {
      "/": ["index.html", "text/html; charset=utf-8"],
      "/index.html": ["index.html", "text/html; charset=utf-8"],
      "/app.js": ["app.js", "text/javascript; charset=utf-8"]
    };
    if (staticFiles[url.pathname] && request.method === "GET") {
      const [fileName, contentType] = staticFiles[url.pathname];
      response.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff"
      });
      return response.end(fs.readFileSync(path.join(__dirname, fileName)));
    }
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    if (status === 500) console.error("Request failed:", error);
    if (!response.headersSent) sendJson(response, status, { error: status === 500 ? "Внутренняя ошибка сервера" : error.message });
    else response.destroy();
  }
});

const webSocketServer = new WebSocketServer({ noServer: true, maxPayload: 16_384 });
server.on("upgrade", async (request, socket, head) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  const origin = request.headers.origin;
  if (url.pathname !== "/ws" || (origin && new URL(origin).host !== request.headers.host)) {
    socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
    socket.destroy();
    return;
  }
  try {
    const user = await getAuthenticatedUser(request);
    webSocketServer.handleUpgrade(request, socket, head, upgraded => handleSocketConnection(upgraded, user));
  } catch (error) {
    if (!(error instanceof HttpError)) console.error("WebSocket authentication failed:", error);
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
  }
});

async function start() {
  if (!databaseUrl) throw new Error("DATABASE_URI or DATABASE_URL must be configured");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      username VARCHAR(24) NOT NULL UNIQUE,
      first_name VARCHAR(40) NOT NULL,
      last_name VARCHAR(40) NOT NULL DEFAULT '',
      avatar TEXT,
      password_salt VARCHAR(32) NOT NULL,
      password_hash VARCHAR(128) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash CHAR(64) PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions (expires_at);
    CREATE TABLE IF NOT EXISTS conversations (
      id BIGSERIAL PRIMARY KEY,
      member_a BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      member_b BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (member_a < member_b),
      UNIQUE (member_a, member_b)
    );
    CREATE TABLE IF NOT EXISTS messages (
      id BIGSERIAL PRIMARY KEY,
      conversation_id BIGINT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      sender_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind VARCHAR(10) NOT NULL CHECK (kind IN ('text', 'sticker')),
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS messages_conversation_idx ON messages (conversation_id, id DESC);
    DELETE FROM sessions WHERE expires_at <= NOW();
  `);
  server.listen(PORT, "0.0.0.0", () => console.log(`Floxgram server listening on ${PORT}`));
}

start().catch(error => {
  console.error("Server startup failed:", error);
  process.exitCode = 1;
});

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    server.close(() => {
      pool.end().then(() => process.exit(0)).catch(error => {
        console.error("Database shutdown failed:", error);
        process.exit(1);
      });
    });
  });
}
