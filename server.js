"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { promisify } = require("node:util");
const { Client } = require("pg");
const { createClient } = require("@supabase/supabase-js");
const { WebSocketServer, WebSocket } = require("ws");
const { createMinesweeperState, formatMinesweeperBoard, revealMinesweeperCell } = require("./minesweeper");

const scrypt = promisify(crypto.scrypt);
const PORT = Number(process.env.PORT || 3000);
const SESSION_DAYS = 30;
const MAX_BODY_BYTES = 900_000;
const MAX_STORY_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_STORY_BODY_BYTES = Math.ceil(MAX_STORY_IMAGE_BYTES * 4 / 3) + 4096;
const MAX_IMAGE_DATA_LENGTH = 800_000;
const MAX_MESSAGE_BYTES = 900_000;
const BOT_USERNAME = "minesweeper_bot";
const BOT_SEARCH_USERNAMES = new Set([BOT_USERNAME, "minesweeper"]);
const PUBLIC_USER_COLUMNS = "id, username, first_name, last_name, status, about, streak_days, last_login_date, avatar, avatar_bg, avatar_frame, is_verified, is_bot, collectible_usernames, is_pro, pro_expires_at";
const CHAT_SETTINGS_COLUMNS = "msg_color_own, msg_color_other, msg_brightness_own, msg_brightness_other";
const AUTH_USER_COLUMNS = `${PUBLIC_USER_COLUMNS}, ${CHAT_SETTINGS_COLUMNS}`;
const PRIVACY_SETTINGS = [
  "phone", "last_seen", "profile_photos", "forwarding", "calls",
  "voice_messages", "messages", "birthday", "gifts", "about"
];
const PRIVACY_VISIBILITIES = new Set(["everyone", "contacts", "nobody"]);
const ALLOWED_MESSAGE_COLORS = new Set([
  "#243447", "#3b4c63", "#b85c38", "#4b8c68", "#3974ad", "#7654a5",
  "#d9e2ec", "#616b78", "#f0e8db", "#e48a4a", "#bd5c55", "#536b84"
]);
const ALLOWED_STICKERS = new Set(["🎄", "❄️", "☃️", "🎁", "✨", "🧦", "🕯️", "🥂", "🦌", "🍪", "🤍", "🌟"]);
const ALLOWED_REACTIONS = new Set(["👍", "❤️", "😂", "🔥", "😮", "😢"]);
const ALLOWED_STATUS_EMOJIS = new Set(["😎", "🔥", "🎮", "📚", "😴", "🎧", "💼", "🏖️", "🍕", "✈️", "💪", "🌟", "❤️", "☕️", "🎨", "🐾"]);
const ALLOWED_AVATAR_BACKGROUNDS = new Set(["blue", "gray", "orange", "green", "snowflakes", "bears", "hearts", "stars", "flowers"]);
const ALLOWED_AVATAR_FRAMES = new Set(["winter", "cats", "candy", "garland", "snowflakes"]);
const FLOXSTARS_GIFTS = new Map([
  ["rose", { starsCost: 15 }],
  ["heart", { starsCost: 25 }],
  ["diamond", { starsCost: 100 }],
  ["christmas_tree", { starsCost: 50 }],
  ["santa", { starsCost: 60 }],
  ["snowman", { starsCost: 80 }],
  ["reindeer", { starsCost: 90 }]
]);
const DAILY_TASKS = new Map([
  ["messages", { target: 3, reward: 15 }],
  ["reactions", { target: 2, reward: 10 }],
  ["profile_visit", { target: 1, reward: 10 }]
]);
const SESSION_COOKIE = "floxgram_session";
const USERNAME_TAKEN_MESSAGE = "Этот username уже занят";
const activeSockets = new Map();
const activeSocketUsers = new WeakMap();
const activeTyping = new Map();
let supabase;
let minesweeperBot;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function normalizeUsername(value) {
  return value.trim().replace(/^@/, "").toLowerCase();
}

function normalizeCollectibleUsernames(value) {
  const names = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const seen = new Set();
  return names.map(normalizeUsername).filter(name => {
    if (!/^[a-z0-9_]{3,24}$/.test(name) || seen.has(name)) return false;
    seen.add(name);
    return true;
  });
}

function collectibleUsernamesFor(row) {
  return row.username === "wnepatek"
    ? normalizeCollectibleUsernames(row.collectible_usernames)
    : [];
}

function publicUser(row) {
  const isPro = row.is_pro === true && row.pro_expires_at && Date.parse(row.pro_expires_at) > Date.now();
  return {
    id: String(row.id),
    username: row.username,
    firstName: row.first_name,
    lastName: row.last_name,
    status: row.status || "",
    about: row.about || "",
    streakDays: Number(row.streak_days || 0),
    avatar: row.avatar,
    avatarBg: row.avatar_bg || null,
    avatarFrame: row.avatar_frame || null,
    isVerified: row.is_verified === true,
    isBot: row.is_bot === true,
    collectibleUsernames: collectibleUsernamesFor(row),
    isPro: Boolean(isPro),
    proExpiresAt: row.pro_expires_at || null
  };
}

function authenticatedUser(row) {
  return {
    ...publicUser(row),
    chatSettings: {
      msgColorOwn: row.msg_color_own,
      msgColorOther: row.msg_color_other,
      msgBrightnessOwn: row.msg_brightness_own,
      msgBrightnessOther: row.msg_brightness_other
    }
  };
}

function validateChatSettings(input) {
  if (!ALLOWED_MESSAGE_COLORS.has(input.msgColorOwn) || !ALLOWED_MESSAGE_COLORS.has(input.msgColorOther)) {
    throw new HttpError(400, "Выберите цвет сообщений из доступной палитры");
  }
  if (!Number.isInteger(input.msgBrightnessOwn) || input.msgBrightnessOwn < 50 || input.msgBrightnessOwn > 150 ||
    !Number.isInteger(input.msgBrightnessOther) || input.msgBrightnessOther < 50 || input.msgBrightnessOther > 150) {
    throw new HttpError(400, "Яркость сообщений должна быть от 50 до 150");
  }
  return {
    msg_color_own: input.msgColorOwn,
    msg_color_other: input.msgColorOther,
    msg_brightness_own: input.msgBrightnessOwn,
    msg_brightness_other: input.msgBrightnessOther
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

function normalizeSupabaseUrl(value) {
  const cleaned = value
    .trim()
    .replace(/^SUPABASE_URL\s*=\s*/i, "")
    .replace(/^(['"])(.*)\1$/s, "$2");
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`);
  } catch {
    throw new Error("SUPABASE_URL must be a project URL such as https://<project-ref>.supabase.co");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("SUPABASE_URL must use HTTP or HTTPS");
  }
  return url.origin;
}

function validateDatabaseUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL must be a PostgreSQL connection string using Supabase pooler port 5432 or 6543");
  }
  if ((url.protocol !== "postgres:" && url.protocol !== "postgresql:") || !["5432", "6543"].includes(url.port)) {
    throw new Error("DATABASE_URL must be a PostgreSQL connection string using Supabase pooler port 5432 or 6543");
  }
  return value;
}

function privacySettingsFromRows(rows) {
  const settings = Object.fromEntries(PRIVACY_SETTINGS.map(setting => [setting, "everyone"]));
  for (const row of rows) settings[row.setting] = row.visibility;
  return settings;
}

async function getAuthenticatedUser(request) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) throw new HttpError(401, "Войдите в аккаунт");
  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select("user_id")
    .eq("token_hash", hashToken(token))
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (sessionError) throw sessionError;
  if (!session) throw new HttpError(401, "Сессия истекла, войдите снова");

  const { error: expiryError } = await supabase
    .from("users")
    .update({ is_pro: false })
    .eq("id", session.user_id)
    .eq("is_pro", true)
    .lte("pro_expires_at", new Date().toISOString());
  if (expiryError) throw expiryError;

  await recordUserActivity(session.user_id);
  const { data: user, error: userError } = await supabase
    .from("users")
    .select(AUTH_USER_COLUMNS)
    .eq("id", session.user_id)
    .maybeSingle();
  if (userError) throw userError;
  if (!user) throw new HttpError(401, "Сессия истекла, войдите снова");
  return authenticatedUser(user);
}

async function recordUserActivity(userId) {
  const { error } = await supabase.rpc("record_user_activity", { p_user_id: userId });
  if (error) throw error;
}

async function readJson(request, maxBytes = MAX_BODY_BYTES) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > maxBytes) throw new HttpError(413, "Слишком большой запрос");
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

function validateStoryImage(value) {
  if (typeof value !== "string" || value.length > MAX_STORY_BODY_BYTES) {
    throw new HttpError(413, "Размер фото не должен превышать 10 МБ");
  }
  const match = value.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) throw new HttpError(400, "Выберите фото в формате JPEG, PNG, WebP или GIF");
  const image = Buffer.from(match[2], "base64");
  if (image.length > MAX_STORY_IMAGE_BYTES) throw new HttpError(413, "Размер фото не должен превышать 10 МБ");
  const mimeType = match[1];
  const signatures = {
    "image/jpeg": image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff,
    "image/png": image.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    "image/webp": image.toString("ascii", 0, 4) === "RIFF" && image.toString("ascii", 8, 12) === "WEBP",
    "image/gif": image.toString("ascii", 0, 6) === "GIF87a" || image.toString("ascii", 0, 6) === "GIF89a"
  };
  if (!image.length || !signatures[mimeType]) throw new HttpError(400, "Файл не является корректным изображением");
  return { mediaUrl: value, mediaType: mimeType };
}

function validateProfile(input, includePassword = false) {
  const firstName = typeof input.firstName === "string" ? input.firstName.trim() : "";
  const lastName = typeof input.lastName === "string" ? input.lastName.trim() : "";
  const username = normalizeUsername(typeof input.username === "string" ? input.username : "");
  const statusEmoji = input.statusEmoji === undefined ? "" : input.statusEmoji;
  const statusText = typeof input.statusText === "string" ? input.statusText.trim() : "";
  const about = typeof input.about === "string" ? input.about.trim() : "";
  const avatar = input.avatar === "" || input.avatar == null ? null : input.avatar;
  if (!firstName || firstName.length > 40 || lastName.length > 40) {
    throw new HttpError(400, "Имя обязательно, максимум 40 символов");
  }
  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    throw new HttpError(400, "Username: 3–24 латинских букв, цифр или знаков _");
  }
  if ((input.statusEmoji !== undefined && typeof input.statusEmoji !== "string") ||
    (!ALLOWED_STATUS_EMOJIS.has(statusEmoji) && statusEmoji !== "")) {
    throw new HttpError(400, "Выберите эмодзи статуса из списка");
  }
  if ((input.statusText !== undefined && typeof input.statusText !== "string") || Array.from(statusText).length > 30) {
    throw new HttpError(400, "Текст статуса должен содержать не более 30 символов");
  }
  if ((input.about !== undefined && typeof input.about !== "string") || Array.from(about).length > 200) {
    throw new HttpError(400, "Информация «О себе» должна содержать не более 200 символов");
  }
  const status = input.statusEmoji === undefined && input.statusText === undefined
    ? undefined
    : [statusEmoji, statusText].filter(Boolean).join(" ");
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
  return { firstName, lastName, username, avatar, status, about };
}

async function ensureUsernameAvailable(username, excludingUserId) {
  let query = supabase
    .from("users")
    .select("id")
    .eq("username", username);
  if (excludingUserId !== undefined) query = query.neq("id", excludingUserId);
  const { data, error } = await query.limit(1).maybeSingle();
  if (error) throw error;
  if (data) throw new HttpError(409, USERNAME_TAKEN_MESSAGE);
}

async function createSession(response, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await recordUserActivity(userId);
  const { error } = await supabase.from("sessions").insert({
    token_hash: hashToken(token),
    user_id: userId,
    expires_at: expiresAt.toISOString()
  });
  if (error) throw error;
  setSessionCookie(response, token);
  const { data: user, error: userError } = await supabase
    .from("users")
    .select(AUTH_USER_COLUMNS)
    .eq("id", userId)
    .single();
  if (userError) throw userError;
  return authenticatedUser(user);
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
  const userId = String(row.user_id ?? row.id);
  return {
    id: userId,
    username: row.username,
    firstName: row.first_name,
    lastName: row.last_name,
    status: row.status || "",
    about: row.about || "",
    streakDays: Number(row.streak_days || 0),
    avatar: row.avatar,
    avatarBg: row.avatar_bg || null,
    avatarFrame: row.avatar_frame || null,
    isVerified: row.is_verified === true,
    isBot: row.is_bot === true,
    collectibleUsernames: collectibleUsernamesFor(row),
    isPro: Boolean(row.is_pro === true && row.pro_expires_at && Date.parse(row.pro_expires_at) > Date.now()),
    proExpiresAt: row.pro_expires_at || null,
    conversationId: row.conversation_id ? String(row.conversation_id) : null,
    lastMessage: row.last_message || "",
    lastMessageKind: row.last_message_kind || "text",
    lastMessageAt: row.last_message_at || null,
    lastSeenAt: row.last_seen_at || null,
    isOnline: Boolean(activeSockets.get(userId)?.size),
    isTyping: row.is_typing === true,
    unreadCount: Number(row.unread_count || 0)
  };
}

function summarizeReactions(rows, userId) {
  const reactionsByMessage = new Map();
  for (const row of rows) {
    const messageId = String(row.message_id);
    if (!reactionsByMessage.has(messageId)) reactionsByMessage.set(messageId, new Map());
    const reactions = reactionsByMessage.get(messageId);
    const reaction = reactions.get(row.emoji) || { emoji: row.emoji, count: 0, reactedByMe: false };
    reaction.count += 1;
    reaction.reactedByMe ||= String(row.user_id) === String(userId);
    reactions.set(row.emoji, reaction);
  }
  return new Map([...reactionsByMessage].map(([messageId, reactions]) => [
    messageId,
    [...reactions.values()]
  ]));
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
  const { data: peer, error: peerError } = await supabase
    .from("users")
    .select("id")
    .eq("id", normalizedPeerId)
    .maybeSingle();
  if (peerError) throw peerError;
  if (!peer) throw new HttpError(404, "Пользователь не найден");
  const [memberA, memberB] = BigInt(userId) < BigInt(normalizedPeerId) ? [userId, normalizedPeerId] : [normalizedPeerId, userId];
  const { data, error } = await supabase
    .from("conversations")
    .upsert({ member_a: memberA, member_b: memberB }, { onConflict: "member_a,member_b" })
    .select("id")
    .single();
  if (error) throw error;
  return String(data.id);
}

async function runMinesweeperCommand(userId, conversationId, command) {
  let reply;
  if (command === "/start") {
    reply = "Привет! Я бот «Сапёр» ✅\n\nПоле 5×5, на нём 5 мин. Открывайте клетки и избегайте мин. Координаты: столбцы A–E, строки 1–5.\n\n/game — новая партия\n/move A1 — открыть клетку";
  } else if (command === "/game") {
    const { data: previousGame, error: previousError } = await supabase
      .from("bot_games")
      .select("id, state")
      .eq("user_id", userId)
      .eq("bot_id", minesweeperBot.id)
      .eq("game_type", "minesweeper")
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (previousError) throw previousError;
    if (previousGame?.state.status === "active") {
      const { error } = await supabase
        .from("bot_games")
        .update({ state: { ...previousGame.state, status: "abandoned" } })
        .eq("id", previousGame.id)
        .eq("user_id", userId)
        .eq("bot_id", minesweeperBot.id);
      if (error) throw error;
    }
    const state = createMinesweeperState();
    const { error } = await supabase.from("bot_games").insert({
      user_id: userId,
      bot_id: minesweeperBot.id,
      game_type: "minesweeper",
      state
    });
    if (error) throw error;
    reply = `Новая партия! Найдите 20 безопасных клеток и не наступите на одну из 5 мин.\n\n${formatMinesweeperBoard(state)}\n\nСделайте ход: /move A1`;
  } else {
    const move = command.match(/^\/move\s+([^\s]+)$/i);
    if (!move) {
      reply = "Команды: /start — правила, /game — новая партия, /move A1 — открыть клетку.";
    } else {
      const { data: game, error } = await supabase
        .from("bot_games")
        .select("id, state")
        .eq("user_id", userId)
        .eq("bot_id", minesweeperBot.id)
        .eq("game_type", "minesweeper")
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!game || game.state.status !== "active") {
        reply = "Активной партии нет. Начните новую командой /game.";
      } else {
        const result = revealMinesweeperCell(game.state, move[1]);
        reply = result.error || result.result;
        if (result.state) {
          const { error: updateError } = await supabase
            .from("bot_games")
            .update({ state: result.state })
            .eq("id", game.id)
            .eq("user_id", userId)
            .eq("bot_id", minesweeperBot.id);
          if (updateError) throw updateError;
        }
      }
    }
  }

  const { data: userMessage, error: userMessageError } = await supabase
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: userId, kind: "text", body: command })
    .select("id, sender_id, kind, body, created_at")
    .single();
  if (userMessageError) throw userMessageError;
  const { data: botMessage, error: botMessageError } = await supabase
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: minesweeperBot.id, kind: "text", body: reply })
    .select("id, sender_id, kind, body, created_at")
    .single();
  if (botMessageError) throw botMessageError;

  const messages = [
    { ...userMessage, sender: null },
    { ...botMessage, sender: minesweeperBot }
  ].map(row => ({
    id: String(row.id),
    senderId: String(row.sender_id),
    sender: row.sender,
    kind: row.kind,
    body: row.body,
    createdAt: row.created_at
  }));
  const notification = { type: "message", conversationId, message: messages[0] };
  for (const socket of activeSockets.get(String(userId)) || []) sendSocketJson(socket, notification);
  for (const message of messages.slice(1)) {
    const botNotification = { type: "message", conversationId, message };
    for (const socket of activeSockets.get(String(userId)) || []) sendSocketJson(socket, botNotification);
  }
  return messages;
}

async function fetchPinnedMessages(conversationId) {
  const { data: pinnedRows, error: pinnedError } = await supabase
    .from("pinned_messages")
    .select("message_id, pinned_at")
    .eq("chat_id", conversationId)
    .order("pinned_at", { ascending: true });
  if (pinnedError) throw pinnedError;
  if (pinnedRows.length === 0) return [];

  const { data: messages, error: messagesError } = await supabase
    .from("messages")
    .select("id, sender_id, kind, body, forwarded_from, created_at")
    .in("id", pinnedRows.map(row => row.message_id));
  if (messagesError) throw messagesError;
  const messagesById = new Map(messages.map(message => [String(message.id), message]));
  return pinnedRows.map(row => {
    const message = messagesById.get(String(row.message_id));
    if (!message) throw new Error(`Pinned message ${row.message_id} was not found`);
    return {
      messageId: String(message.id),
      senderId: String(message.sender_id),
      kind: message.kind,
      body: message.body,
      forwardedFrom: message.forwarded_from,
      createdAt: message.created_at,
      pinnedAt: row.pinned_at
    };
  });
}

async function handleApi(request, response, url) {
  const method = request.method;
  const route = url.pathname;

  if (method === "POST" && route === "/api/auth/register") {
    const input = await readJson(request);
    const profile = validateProfile(input, true);
    if (profile.username === "wnepatek") {
      throw new HttpError(409, "Это имя пользователя зарезервировано");
    }
    await ensureUsernameAvailable(profile.username);
    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = await scrypt(input.password, salt, 64);
    let data;
    try {
      const result = await supabase
        .from("users")
        .insert({
          username: profile.username,
          first_name: profile.firstName,
          last_name: profile.lastName,
          status: profile.status || "",
          about: profile.about,
          avatar: profile.avatar,
          password_salt: salt,
          password_hash: passwordHash.toString("hex")
        })
        .select(AUTH_USER_COLUMNS)
        .single();
      if (result.error) throw result.error;
      data = result.data;
    } catch (error) {
      if (error.code === "23505") throw new HttpError(409, USERNAME_TAKEN_MESSAGE);
      throw error;
    }
    const signedInUser = await createSession(response, data.id);
    return sendJson(response, 201, { user: signedInUser });
  }

  if (method === "POST" && route === "/api/auth/login") {
    const input = await readJson(request);
    const username = normalizeUsername(typeof input.username === "string" ? input.username : "");
    if (!/^[a-z0-9_]{3,24}$/.test(username) || typeof input.password !== "string") {
      throw new HttpError(400, "Введите username и пароль");
    }
    const { data: row, error } = await supabase
      .from("users")
      .select(`${AUTH_USER_COLUMNS}, password_salt, password_hash`)
      .eq("username", username)
      .maybeSingle();
    if (error) throw error;
    if (!row) throw new HttpError(401, "Неверный username или пароль");
    const candidate = await scrypt(input.password, row.password_salt, 64);
    const expected = Buffer.from(row.password_hash, "hex");
    if (expected.length !== candidate.length || !crypto.timingSafeEqual(expected, candidate)) {
      throw new HttpError(401, "Неверный username или пароль");
    }
    const signedInUser = await createSession(response, row.id);
    return sendJson(response, 200, { user: signedInUser });
  }

  if (method === "POST" && route === "/api/auth/logout") {
    const token = getCookie(request, SESSION_COOKIE);
    if (token) {
      const { data: session, error } = await supabase
        .from("sessions")
        .delete()
        .eq("token_hash", hashToken(token))
        .select("user_id")
        .maybeSingle();
      if (error) throw error;
      if (session) await recordUserActivity(session.user_id);
    }
    clearSessionCookie(response);
    return sendJson(response, 200, { ok: true });
  }

  const user = await getAuthenticatedUser(request);
  if (method === "GET" && route === "/api/me") return sendJson(response, 200, { user });

  if (method === "PUT" && route === "/api/me/chat-settings") {
    const input = await readJson(request);
    const settings = validateChatSettings(input);
    const { data, error } = await supabase
      .from("users")
      .update(settings)
      .eq("id", user.id)
      .select(AUTH_USER_COLUMNS)
      .single();
    if (error) throw error;
    return sendJson(response, 200, { chatSettings: authenticatedUser(data).chatSettings });
  }

  if (method === "GET" && route === "/api/me/privacy-settings") {
    const { data, error } = await supabase
      .from("user_privacy_settings")
      .select("setting, visibility")
      .eq("user_id", user.id);
    if (error) throw error;
    return sendJson(response, 200, { privacySettings: privacySettingsFromRows(data) });
  }

  if (method === "PUT" && route === "/api/me/privacy-settings") {
    const input = await readJson(request);
    if (!input || typeof input !== "object" || Array.isArray(input) || !PRIVACY_SETTINGS.includes(input.setting)) {
      throw new HttpError(400, "Выберите настройку конфиденциальности");
    }
    if (!PRIVACY_VISIBILITIES.has(input.visibility)) {
      throw new HttpError(400, "Выберите уровень доступа");
    }
    const { error: updateError } = await supabase
      .from("user_privacy_settings")
      .upsert({
        user_id: user.id,
        setting: input.setting,
        visibility: input.visibility
      }, { onConflict: "user_id,setting" });
    if (updateError) throw updateError;
    const { data, error } = await supabase
      .from("user_privacy_settings")
      .select("setting, visibility")
      .eq("user_id", user.id);
    if (error) throw error;
    return sendJson(response, 200, { privacySettings: privacySettingsFromRows(data) });
  }

  if (method === "GET" && route === "/api/stories") {
    const { data: rows, error } = await supabase
      .from("stories")
      .select("id, user_id, media_type, created_at, expires_at")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: true });
    if (error) throw error;
    if (rows.length === 0) return sendJson(response, 200, { stories: [] });

    const userIds = [...new Set(rows.map(row => String(row.user_id)))];
    const { data: people, error: peopleError } = await supabase
      .from("users")
      .select(PUBLIC_USER_COLUMNS)
      .in("id", userIds);
    if (peopleError) throw peopleError;
    const usersById = new Map(people.map(person => [String(person.id), publicUser(person)]));
    const storiesByUser = new Map();
    for (const row of rows) {
      const owner = usersById.get(String(row.user_id));
      if (!owner) throw new Error(`Story owner ${row.user_id} was not found`);
      if (!storiesByUser.has(owner.id)) storiesByUser.set(owner.id, { user: owner, stories: [] });
      storiesByUser.get(owner.id).stories.push({
        id: String(row.id),
        mediaUrl: `/api/stories/${encodeURIComponent(row.id)}/media`,
        mediaType: row.media_type,
        createdAt: row.created_at,
        expiresAt: row.expires_at
      });
    }
    return sendJson(response, 200, { stories: [...storiesByUser.values()] });
  }

  if (method === "POST" && route === "/api/stories") {
    if (!user.isPro) throw new HttpError(403, "Доступно только для Flox Pro");
    const input = await readJson(request, MAX_STORY_BODY_BYTES);
    const { mediaUrl, mediaType } = validateStoryImage(input.mediaUrl);
    const createdAt = new Date();
    const { data, error } = await supabase
      .from("stories")
      .insert({
        user_id: user.id,
        media_url: mediaUrl,
        media_type: mediaType,
        created_at: createdAt.toISOString(),
        expires_at: new Date(createdAt.getTime() + 24 * 60 * 60 * 1000).toISOString()
      })
      .select("id, media_type, created_at, expires_at")
      .single();
    if (error) throw error;
    return sendJson(response, 201, {
      story: {
        id: String(data.id),
        mediaUrl: `/api/stories/${encodeURIComponent(data.id)}/media`,
        mediaType: data.media_type,
        createdAt: data.created_at,
        expiresAt: data.expires_at
      }
    });
  }

  const storyMediaMatch = route.match(/^\/api\/stories\/(\d+)\/media$/);
  if (method === "GET" && storyMediaMatch) {
    const storyId = BigInt(storyMediaMatch[1]).toString();
    if (BigInt(storyId) > 9_223_372_036_854_775_807n) {
      throw new HttpError(400, "Некорректная история");
    }
    const { data, error } = await supabase
      .from("stories")
      .select("media_url, media_type")
      .eq("id", storyId)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(404, "История истекла или не найдена");
    const image = Buffer.from(data.media_url.slice(data.media_url.indexOf(",") + 1), "base64");
    response.writeHead(200, {
      "Content-Type": data.media_type,
      "Content-Length": image.length,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff"
    });
    return response.end(image);
  }

  if (method === "PUT" && route === "/api/me/avatar-bg") {
    const input = await readJson(request);
    const avatarBg = input.avatarBg === "" || input.avatarBg === null ? null : input.avatarBg;
    if (avatarBg !== null && (typeof avatarBg !== "string" || !ALLOWED_AVATAR_BACKGROUNDS.has(avatarBg))) {
      throw new HttpError(400, "Неизвестный фон аватарки");
    }
    if (avatarBg !== null && !user.isPro) {
      throw new HttpError(403, "Доступно только для Flox Pro");
    }
    const { data, error } = await supabase
      .from("users")
      .update({ avatar_bg: avatarBg })
      .eq("id", user.id)
      .select(AUTH_USER_COLUMNS)
      .single();
    if (error) throw error;
    return sendJson(response, 200, { user: authenticatedUser(data) });
  }

  if (method === "PUT" && route === "/api/me/avatar-frame") {
    const input = await readJson(request);
    const avatarFrame = input.avatarFrame === "" || input.avatarFrame === null ? null : input.avatarFrame;
    if (avatarFrame !== null && (typeof avatarFrame !== "string" || !ALLOWED_AVATAR_FRAMES.has(avatarFrame))) {
      throw new HttpError(400, "Неизвестная рамка аватарки");
    }
    if (avatarFrame !== null && !user.isPro) {
      throw new HttpError(403, "Доступно только для Flox Pro");
    }
    const { data, error } = await supabase
      .from("users")
      .update({ avatar_frame: avatarFrame })
      .eq("id", user.id)
      .select(AUTH_USER_COLUMNS)
      .single();
    if (error) throw error;
    const updatedUser = authenticatedUser(data);
    const frameUpdate = { type: "user_avatar_frame", userId: user.id, avatarFrame: updatedUser.avatarFrame };
    for (const socket of activeSockets.get(user.id) || []) {
      const socketUser = activeSocketUsers.get(socket);
      if (socketUser) socketUser.avatarFrame = updatedUser.avatarFrame;
    }
    for (const sockets of activeSockets.values()) {
      for (const socket of sockets) sendSocketJson(socket, frameUpdate);
    }
    return sendJson(response, 200, { user: updatedUser });
  }

  if (method === "GET" && route === "/api/floxstars") {
    const { data, error } = await supabase
      .from("floxstars")
      .select("balance")
      .eq("user_id", user.id)
      .single();
    if (error) throw error;
    return sendJson(response, 200, { balance: String(data.balance) });
  }

  if (method === "GET" && route === "/api/daily-clicks") {
    const { data, error } = await supabase.rpc("get_daily_click_status", { p_user_id: user.id });
    if (error) throw error;
    return sendJson(response, 200, { clicksToday: Number(data), limit: 100 });
  }

  if (method === "GET" && route === "/api/daily-tasks") {
    const [tasksResult, balanceResult] = await Promise.all([
      supabase.rpc("ensure_daily_tasks", { p_user_id: user.id }),
      supabase.from("floxstars").select("balance").eq("user_id", user.id).single()
    ]);
    if (tasksResult.error) throw tasksResult.error;
    if (balanceResult.error) throw balanceResult.error;
    if (!Array.isArray(tasksResult.data)) throw new Error("Daily task lookup returned no task list");
    return sendJson(response, 200, {
      tasks: tasksResult.data.map(task => {
        const definition = DAILY_TASKS.get(task.task_id);
        if (!definition) throw new Error(`Unknown daily task ${task.task_id}`);
        return {
          taskId: task.task_id,
          progress: task.progress,
          completed: task.completed,
          expiresAt: task.expires_at,
          target: definition.target,
          reward: definition.reward
        };
      }),
      balance: String(balanceResult.data.balance)
    });
  }

  if (method === "POST" && route === "/api/daily-tasks/profile-visit") {
    const input = await readJson(request);
    const targetId = String(input.userId || "");
    if (!/^\d{1,19}$/.test(targetId) || BigInt(targetId) > 9_223_372_036_854_775_807n ||
      BigInt(targetId).toString() === user.id) {
      throw new HttpError(400, "Выберите профиль другого пользователя");
    }
    const { data: target, error: targetError } = await supabase
      .from("users")
      .select("id")
      .eq("id", BigInt(targetId).toString())
      .maybeSingle();
    if (targetError) throw targetError;
    if (!target) throw new HttpError(404, "Пользователь не найден");
    const { data: progressResult, error } = await supabase.rpc("record_daily_task_progress", {
      p_user_id: user.id,
      p_task_id: "profile_visit"
    });
    if (error) throw error;
    if (!Array.isArray(progressResult) || progressResult.length !== 1) {
      throw new Error("Daily task progress update returned no result");
    }
    return sendJson(response, 200, { ok: true });
  }

  if (method === "POST" && route === "/api/daily-clicks/claim") {
    const { data, error } = await supabase.rpc("claim_daily_click", { p_user_id: user.id });
    if (error) throw error;
    const result = data?.[0];
    if (!result) throw new Error("Daily click claim returned no result");
    return sendJson(response, 200, {
      clicksToday: result.clicks_today,
      balance: result.balance === null ? null : String(result.balance),
      claimed: result.claimed
    });
  }

  if (method === "POST" && route === "/api/flox-pro/purchase") {
    const { data, error } = await supabase.rpc("purchase_flox_pro", { p_user_id: user.id });
    if (error) {
      if (error.message.includes("INSUFFICIENT_FLOXSTARS")) {
        throw new HttpError(400, "Недостаточно звёзд");
      }
      if (error.message.includes("FLOX_PRO_ALREADY_ACTIVE")) {
        throw new HttpError(409, "Подписка Flox Pro уже активна");
      }
      if (error.message.includes("USER_NOT_FOUND")) throw new HttpError(404, "Пользователь не найден");
      throw error;
    }
    const result = data?.[0];
    if (!result) throw new Error("Flox Pro purchase returned no result");
    return sendJson(response, 200, {
      balance: String(result.balance),
      user: { ...user, isPro: true, proExpiresAt: result.pro_expires_at }
    });
  }

  if (method === "POST" && route === "/api/gifts") {
    const input = await readJson(request);
    const recipientInput = String(input.recipientId || "");
    const giftType = String(input.giftType || "");
    const giftMessage = typeof input.message === "string" ? input.message.trim() : "";
    const hideSender = input.hideSender === undefined ? false : input.hideSender;
    const requestId = String(input.requestId || "");
    const gift = FLOXSTARS_GIFTS.get(giftType);
    if (!/^\d{1,19}$/.test(recipientInput) || BigInt(recipientInput) > 9_223_372_036_854_775_807n) {
      throw new HttpError(400, "Выберите получателя подарка");
    }
    const recipientId = BigInt(recipientInput).toString();
    if (!gift) throw new HttpError(400, "Неизвестный подарок");
    if (input.message !== undefined && typeof input.message !== "string") {
      throw new HttpError(400, "Некорректное сообщение к подарку");
    }
    if (giftMessage.length > 500) {
      throw new HttpError(400, "Сообщение к подарку должно быть не длиннее 500 символов");
    }
    if (typeof hideSender !== "boolean") throw new HttpError(400, "Некорректная настройка анонимности");
    if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(requestId)) {
      throw new HttpError(400, "Некорректный идентификатор отправки");
    }

    const { data, error } = await supabase.rpc("send_floxstars_gift", {
      p_sender_id: user.id,
      p_recipient_id: recipientId,
      p_gift_type: giftType,
      p_stars_cost: gift.starsCost,
      p_message: giftMessage,
      p_hide_sender: hideSender,
      p_request_id: requestId
    });
    if (error) {
      if (error.message.includes("INSUFFICIENT_FLOXSTARS")) {
        throw new HttpError(400, "Недостаточно floxstars");
      }
      if (error.message.includes("CANNOT_GIFT_SELF")) {
        throw new HttpError(400, "Нельзя отправить подарок себе");
      }
      if (error.message.includes("RECIPIENT_NOT_FOUND")) {
        throw new HttpError(404, "Получатель не найден");
      }
      if (error.message.includes("GIFT_REQUEST_ID_CONFLICT")) {
        throw new HttpError(409, "Этот подарок уже отправлен с другими данными");
      }
      if (error.message.includes("INVALID_GIFT_REQUEST")) {
        throw new HttpError(400, "Некорректные данные подарка");
      }
      if (error.message.includes("INVALID_GIFT")) throw new HttpError(400, "Неизвестный подарок");
      throw error;
    }
    const result = data?.[0];
    if (!result) throw new Error("Gift transaction returned no result");
    const message = {
      id: String(result.message_id),
      senderId: user.id,
      sender: user,
      kind: "gift",
      body: JSON.stringify({
        giftId: String(result.gift_id),
        giftType,
        starsCost: gift.starsCost,
        message: giftMessage,
        isAnonymous: hideSender
      }),
      createdAt: result.created_at
    };
    const notification = {
      type: "message",
      conversationId: String(result.conversation_id),
      message
    };
    for (const userId of [user.id, recipientId]) {
      for (const socket of activeSockets.get(userId) || []) sendSocketJson(socket, notification);
    }
    return sendJson(response, 201, {
      balance: String(result.balance),
      giftId: String(result.gift_id),
      conversationId: String(result.conversation_id),
      message
    });
  }

  const profileGiftsMatch = route.match(/^\/api\/users\/(\d+)\/gifts$/);
  if (method === "GET" && profileGiftsMatch) {
    const recipientId = BigInt(profileGiftsMatch[1]).toString();
    if (BigInt(recipientId) > 9_223_372_036_854_775_807n) {
      throw new HttpError(400, "Некорректный пользователь");
    }
    const { data: recipient, error: recipientError } = await supabase
      .from("users")
      .select("id")
      .eq("id", recipientId)
      .maybeSingle();
    if (recipientError) throw recipientError;
    if (!recipient) throw new HttpError(404, "Пользователь не найден");

    let giftsQuery = supabase
      .from("gifts")
      .select("id, sender_id, gift_type, stars_cost, gift_message, is_anonymous, is_visible, created_at")
      .eq("recipient_id", recipientId)
      .order("created_at", { ascending: false });
    if (recipientId !== user.id) giftsQuery = giftsQuery.eq("is_visible", true);
    const { data: gifts, error: giftsError } = await giftsQuery;
    if (giftsError) throw giftsError;

    const senderIds = [...new Set(gifts.filter(gift => !gift.is_anonymous).map(gift => String(gift.sender_id)))];
    let sendersById = new Map();
    if (senderIds.length > 0) {
      const { data: senders, error: sendersError } = await supabase
        .from("users")
        .select("id, username, first_name, last_name")
        .in("id", senderIds);
      if (sendersError) throw sendersError;
      sendersById = new Map(senders.map(sender => [String(sender.id), sender]));
    }
    return sendJson(response, 200, {
      gifts: gifts.map(gift => {
        const sender = gift.is_anonymous ? null : sendersById.get(String(gift.sender_id));
        if (!gift.is_anonymous && !sender) throw new Error("Gift sender not found");
        return {
          id: String(gift.id),
          giftType: gift.gift_type,
          starsCost: gift.stars_cost,
          message: gift.gift_message,
          isAnonymous: gift.is_anonymous,
          isVisible: gift.is_visible,
          createdAt: gift.created_at,
          sender: sender ? {
            firstName: sender.first_name,
            lastName: sender.last_name,
            username: sender.username
          } : null
        };
      })
    });
  }

  const giftVisibilityMatch = route.match(/^\/api\/gifts\/(\d+)\/visibility$/);
  if (method === "PUT" && giftVisibilityMatch) {
    const giftId = BigInt(giftVisibilityMatch[1]).toString();
    if (BigInt(giftId) > 9_223_372_036_854_775_807n) {
      throw new HttpError(400, "Некорректный подарок");
    }
    const input = await readJson(request);
    if (typeof input.isVisible !== "boolean") {
      throw new HttpError(400, "Укажите видимость подарка");
    }
    const { data, error } = await supabase
      .from("gifts")
      .update({ is_visible: input.isVisible })
      .eq("id", giftId)
      .eq("recipient_id", user.id)
      .select("id, is_visible")
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(404, "Подарок не найден");
    return sendJson(response, 200, { giftId: String(data.id), isVisible: data.is_visible });
  }

  if (method === "PUT" && route === "/api/me") {
    const input = await readJson(request);
    const profile = validateProfile(input);
    if (profile.username === "wnepatek" && !user.isVerified) {
      throw new HttpError(409, "Это имя пользователя зарезервировано");
    }
    await ensureUsernameAvailable(profile.username, user.id);
    try {
      const { data, error } = await supabase
        .from("users")
        .update({
          username: profile.username,
          first_name: profile.firstName,
          last_name: profile.lastName,
          ...(profile.status !== undefined ? { status: profile.status } : {}),
          ...(input.about !== undefined ? { about: profile.about } : {}),
          avatar: profile.avatar
        })
        .eq("id", user.id)
        .select(AUTH_USER_COLUMNS)
        .single();
      if (error) throw error;
      if (profile.status !== undefined && profile.status !== user.status) {
        const statusUpdate = { type: "user_status", userId: user.id, status: profile.status };
        for (const sockets of activeSockets.values()) {
          for (const socket of sockets) sendSocketJson(socket, statusUpdate);
        }
      }
      return sendJson(response, 200, { user: authenticatedUser(data) });
    } catch (error) {
      if (error.code === "23505") throw new HttpError(409, USERNAME_TAKEN_MESSAGE);
      throw error;
    }
  }

  if (method === "GET" && route === "/api/users") {
    const query = normalizeUsername(url.searchParams.get("q") || "");
    if (!/^[a-z0-9_]{2,24}$/.test(query)) return sendJson(response, 200, { users: [] });
    if (BOT_SEARCH_USERNAMES.has(query)) {
      const users = minesweeperBot && minesweeperBot.id !== user.id ? [minesweeperBot] : [];
      return sendJson(response, 200, { users });
    }
    const [exactResult, aliasResult, matchesResult] = await Promise.all([
      supabase
        .from("users")
        .select(PUBLIC_USER_COLUMNS)
        .eq("username", query)
        .neq("id", user.id)
        .maybeSingle(),
      supabase
        .from("users")
        .select(PUBLIC_USER_COLUMNS)
        .contains("collectible_usernames", [query])
        .eq("username", "wnepatek")
        .neq("id", user.id)
        .limit(1),
      supabase
        .from("users")
        .select(PUBLIC_USER_COLUMNS)
        .ilike("username", `%${query.replace(/[\\%_]/g, "\\$&")}%`)
        .neq("id", user.id)
        .neq("username", query)
        .order("username")
        .limit(15)
    ]);
    if (exactResult.error) throw exactResult.error;
    if (aliasResult.error) throw aliasResult.error;
    if (matchesResult.error) throw matchesResult.error;
    const data = [];
    const seenIds = new Set();
    for (const row of [
      ...(exactResult.data ? [exactResult.data] : []),
      ...aliasResult.data,
      ...matchesResult.data
    ]) {
      const id = String(row.id);
      if (!seenIds.has(id)) {
        seenIds.add(id);
        data.push(row);
      }
      if (data.length >= 15) break;
    }
    const users = data.map(safeUserQuery);
    if (
      minesweeperBot &&
      minesweeperBot.username.includes(query) &&
      !users.some(person => person.id === minesweeperBot.id)
    ) {
      users.unshift(minesweeperBot);
    }
    return sendJson(response, 200, { users: users.slice(0, 15) });
  }

  if (method === "POST" && route === "/api/bots/minesweeper/chat") {
    const conversationId = await getOrCreateConversation(user.id, minesweeperBot.id);
    return sendJson(response, 201, { conversationId });
  }

  if (method === "POST" && route === "/api/bots/minesweeper/command") {
    const input = await readJson(request);
    if (typeof input.command !== "string" || !input.command.trim() || input.command.length > 2000) {
      throw new HttpError(400, "Введите команду боту");
    }
    const command = input.command.trim();
    const conversationId = String(input.conversationId || "");
    if (!/^\d{1,19}$/.test(conversationId) || BigInt(conversationId) > 9_223_372_036_854_775_807n) {
      throw new HttpError(400, "Откройте чат с ботом «Сапёр»");
    }
    const { data: conversation, error } = await supabase
      .from("conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("member_a", BigInt(user.id) < BigInt(minesweeperBot.id) ? user.id : minesweeperBot.id)
      .eq("member_b", BigInt(user.id) < BigInt(minesweeperBot.id) ? minesweeperBot.id : user.id)
      .maybeSingle();
    if (error) throw error;
    if (!conversation) throw new HttpError(404, "Чат с ботом не найден");

    const messages = await runMinesweeperCommand(user.id, conversationId, command);
    return sendJson(response, 200, { conversationId, messages });
  }

  if (method === "GET" && route === "/api/chats") {
    const { data: conversations, error: conversationsError } = await supabase
      .from("conversations")
      .select("id, member_a, member_b, unread_a_count, unread_b_count, is_typing_a, is_typing_b, typing_a_until, typing_b_until")
      .or(`member_a.eq.${user.id},member_b.eq.${user.id}`);
    if (conversationsError) throw conversationsError;
    if (conversations.length === 0) return sendJson(response, 200, { chats: [] });

    const conversationIds = conversations.map(conversation => conversation.id);
    const peerIds = conversations.map(conversation =>
      String(conversation.member_a) === user.id ? conversation.member_b : conversation.member_a
    );
    const [usersResult, messagesResult] = await Promise.all([
      supabase.from("users").select(`${PUBLIC_USER_COLUMNS}, last_seen_at`).in("id", peerIds),
      supabase.from("conversation_last_messages").select("conversation_id, body, kind, created_at").in("conversation_id", conversationIds)
    ]);
    if (usersResult.error) throw usersResult.error;
    if (messagesResult.error) throw messagesResult.error;
    const usersById = new Map(usersResult.data.map(peer => [String(peer.id), peer]));
    const messagesByConversation = new Map(messagesResult.data.map(message => [String(message.conversation_id), message]));
    const chats = conversations.map(conversation => {
      const peerId = String(conversation.member_a) === user.id ? conversation.member_b : conversation.member_a;
      const peer = usersById.get(String(peerId));
      const message = messagesByConversation.get(String(conversation.id));
      if (!peer) throw new Error(`Conversation ${conversation.id} references a missing user`);
      return safeUserQuery({
        ...peer,
        conversation_id: conversation.id,
        user_id: peerId,
        last_message: message?.body,
        last_message_kind: message?.kind,
        last_message_at: message?.created_at,
        is_typing: String(conversation.member_a) === user.id
          ? conversation.is_typing_b && Date.parse(conversation.typing_b_until) > Date.now()
          : conversation.is_typing_a && Date.parse(conversation.typing_a_until) > Date.now(),
        unread_count: String(conversation.member_a) === user.id
          ? conversation.unread_a_count
          : conversation.unread_b_count
      });
    }).sort((a, b) => {
      if (a.lastMessageAt && b.lastMessageAt) {
        const byMessageDate = Date.parse(b.lastMessageAt) - Date.parse(a.lastMessageAt);
        if (byMessageDate !== 0) return byMessageDate;
      } else if (a.lastMessageAt || b.lastMessageAt) {
        return a.lastMessageAt ? -1 : 1;
      }
      const aId = BigInt(a.conversationId);
      const bId = BigInt(b.conversationId);
      return bId > aId ? 1 : bId < aId ? -1 : 0;
    });
    return sendJson(response, 200, { chats });
  }

  if (method === "POST" && route === "/api/chats") {
    const input = await readJson(request);
    const conversationId = await getOrCreateConversation(user.id, input.userId);
    return sendJson(response, 201, { conversationId });
  }

  const readRoute = route.match(/^\/api\/chats\/(\d+)\/read$/);
  if (method === "POST" && readRoute) {
    await markConversationRead(readRoute[1], user.id);
    return sendJson(response, 200, { ok: true, unreadCount: 0 });
  }

  const messageRoute = route.match(/^\/api\/chats\/(\d+)\/messages$/);
  if (method === "GET" && messageRoute) {
    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select("id")
      .eq("id", messageRoute[1])
      .or(`member_a.eq.${user.id},member_b.eq.${user.id}`)
      .maybeSingle();
    if (conversationError) throw conversationError;
    if (!conversation) return sendJson(response, 200, { messages: [], pinnedMessages: [] });
    await markConversationRead(conversation.id, user.id);
    const { data: messages, error } = await supabase
      .from("messages")
      .select("id, sender_id, kind, body, forwarded_from, created_at")
      .eq("conversation_id", conversation.id)
      .order("id", { ascending: false })
      .limit(100);
    if (error) throw error;
    const pinnedMessages = await fetchPinnedMessages(conversation.id);
    const messageIdsInHistory = new Set(messages.map(message => String(message.id)));
    const missingPinnedMessageIds = pinnedMessages
      .map(message => message.messageId)
      .filter(id => !messageIdsInHistory.has(id));
    const { data: olderPinnedMessages, error: olderPinnedMessagesError } = missingPinnedMessageIds.length
      ? await supabase
        .from("messages")
        .select("id, sender_id, kind, body, forwarded_from, created_at")
        .in("id", missingPinnedMessageIds)
      : { data: [], error: null };
    if (olderPinnedMessagesError) throw olderPinnedMessagesError;
    const allMessages = [...messages, ...olderPinnedMessages].sort((left, right) =>
      BigInt(left.id) < BigInt(right.id) ? -1 : BigInt(left.id) > BigInt(right.id) ? 1 : 0
    );
    const messageIds = allMessages.map(message => message.id);
    const { data: reactionRows, error: reactionsError } = messageIds.length
      ? await supabase
        .from("reactions")
        .select("message_id, user_id, emoji")
        .in("message_id", messageIds)
      : { data: [], error: null };
    if (reactionsError) throw reactionsError;
    const reactionsByMessage = summarizeReactions(reactionRows, user.id);
    return sendJson(response, 200, {
      messages: allMessages.map(row => ({
        id: String(row.id),
        senderId: String(row.sender_id),
        kind: row.kind,
        body: row.body,
        forwardedFrom: row.forwarded_from,
        createdAt: row.created_at,
        reactions: reactionsByMessage.get(String(row.id)) || []
      })),
      pinnedMessages
    });
  }

  const pinMessageRoute = route.match(/^\/api\/messages\/(\d+)\/pin$/);
  if ((method === "POST" || method === "DELETE") && pinMessageRoute) {
    if (BigInt(pinMessageRoute[1]) > 9_223_372_036_854_775_807n) {
      throw new HttpError(404, "Сообщение не найдено");
    }
    const { data: message, error: messageError } = await supabase
      .from("messages")
      .select("id, conversation_id")
      .eq("id", pinMessageRoute[1])
      .maybeSingle();
    if (messageError) throw messageError;
    if (!message) throw new HttpError(404, "Сообщение не найдено");

    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select("member_a, member_b")
      .eq("id", message.conversation_id)
      .maybeSingle();
    if (conversationError) throw conversationError;
    if (!conversation ||
      ![String(conversation.member_a), String(conversation.member_b)].includes(user.id)) {
      throw new HttpError(404, "Сообщение не найдено");
    }

    if (method === "POST") {
      const { error } = await supabase
        .from("pinned_messages")
        .upsert(
          { chat_id: message.conversation_id, message_id: message.id },
          { onConflict: "chat_id,message_id", ignoreDuplicates: true }
        );
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("pinned_messages")
        .delete()
        .eq("chat_id", message.conversation_id)
        .eq("message_id", message.id);
      if (error) throw error;
    }

    const pinnedMessages = await fetchPinnedMessages(message.conversation_id);
    const update = {
      type: "pinned_messages",
      conversationId: String(message.conversation_id),
      pinnedMessages
    };
    for (const userId of [String(conversation.member_a), String(conversation.member_b)]) {
      for (const socket of activeSockets.get(userId) || []) sendSocketJson(socket, update);
    }
    return sendJson(response, 200, update);
  }

  const deleteMessageRoute = route.match(/^\/api\/messages\/(\d+)$/);
  if (method === "DELETE" && deleteMessageRoute) {
    if (BigInt(deleteMessageRoute[1]) > 9_223_372_036_854_775_807n) {
      throw new HttpError(404, "Сообщение не найдено");
    }
    const { data: message, error: messageError } = await supabase
      .from("messages")
      .select("id, conversation_id")
      .eq("id", deleteMessageRoute[1])
      .eq("sender_id", user.id)
      .maybeSingle();
    if (messageError) throw messageError;
    if (!message) throw new HttpError(404, "Сообщение не найдено");

    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select("id, member_a, member_b")
      .eq("id", message.conversation_id)
      .maybeSingle();
    if (conversationError) throw conversationError;
    if (!conversation ||
      ![String(conversation.member_a), String(conversation.member_b)].includes(user.id)) {
      throw new HttpError(404, "Сообщение не найдено");
    }

    const { data: deletedMessage, error: deleteError } = await supabase
      .from("messages")
      .delete()
      .eq("id", message.id)
      .eq("sender_id", user.id)
      .select("id")
      .maybeSingle();
    if (deleteError) throw deleteError;
    if (!deletedMessage) throw new HttpError(404, "Сообщение не найдено");

    const { data: updatedConversation, error: unreadError } = await supabase
      .from("conversations")
      .select("member_a, member_b, unread_a_count, unread_b_count")
      .eq("id", conversation.id)
      .single();
    if (unreadError) throw unreadError;
    const { data: lastMessage, error: lastMessageError } = await supabase
      .from("messages")
      .select("kind, body, created_at")
      .eq("conversation_id", message.conversation_id)
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (lastMessageError) throw lastMessageError;
    const pinnedMessages = await fetchPinnedMessages(message.conversation_id);
    const latestMessage = lastMessage
      ? { kind: lastMessage.kind, body: lastMessage.body, createdAt: lastMessage.created_at }
      : null;
    const deletion = {
      type: "message_deleted",
      conversationId: String(message.conversation_id),
      messageId: String(deletedMessage.id),
      lastMessage: latestMessage,
      pinnedMessages
    };
    for (const userId of [String(updatedConversation.member_a), String(updatedConversation.member_b)]) {
      const userDeletion = {
        ...deletion,
        unreadCount: userId === String(updatedConversation.member_a)
          ? updatedConversation.unread_a_count
          : updatedConversation.unread_b_count
      };
      for (const socket of activeSockets.get(userId) || []) sendSocketJson(socket, userDeletion);
    }
    return sendJson(response, 200, {
      deleted: true,
      conversationId: deletion.conversationId,
      messageId: deletion.messageId,
      lastMessage: latestMessage,
      pinnedMessages,
      unreadCount: user.id === String(updatedConversation.member_a)
        ? updatedConversation.unread_a_count
        : updatedConversation.unread_b_count
    });
  }

  const forwardRoute = route.match(/^\/api\/messages\/(\d+)\/forward$/);
  if (method === "POST" && forwardRoute) {
    if (BigInt(forwardRoute[1]) > 9_223_372_036_854_775_807n) {
      throw new HttpError(404, "Сообщение не найдено");
    }
    const input = await readJson(request);
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new HttpError(400, "Выберите получателя сообщения");
    }
    const { data: source, error: sourceError } = await supabase
      .from("messages")
      .select("id, conversation_id, sender_id, kind, body, forwarded_from")
      .eq("id", forwardRoute[1])
      .maybeSingle();
    if (sourceError) throw sourceError;
    if (!source) throw new HttpError(404, "Сообщение не найдено");
    const { data: sourceConversation, error: conversationError } = await supabase
      .from("conversations")
      .select("member_a, member_b")
      .eq("id", source.conversation_id)
      .maybeSingle();
    if (conversationError) throw conversationError;
    if (!sourceConversation ||
      ![String(sourceConversation.member_a), String(sourceConversation.member_b)].includes(user.id)) {
      throw new HttpError(404, "Сообщение не найдено");
    }
    const { data: sourceAuthor, error: authorError } = await supabase
      .from("users")
      .select("first_name, last_name, username")
      .eq("id", source.sender_id)
      .maybeSingle();
    if (authorError) throw authorError;
    if (!sourceAuthor) throw new Error(`Message ${source.id} references a missing sender`);
    const forwardedFrom = source.forwarded_from ||
      [sourceAuthor.first_name, sourceAuthor.last_name].filter(Boolean).join(" ") ||
      `@${sourceAuthor.username}`;
    const conversationId = await getOrCreateConversation(user.id, input.userId);
    const { data: row, error: insertError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        kind: source.kind,
        body: source.body,
        forwarded_from: forwardedFrom
      })
      .select("id, sender_id, kind, body, forwarded_from, created_at")
      .single();
    if (insertError) throw insertError;
    const notification = {
      type: "message",
      conversationId,
      message: {
        id: String(row.id),
        senderId: String(row.sender_id),
        sender: user,
        kind: row.kind,
        body: row.body,
        forwardedFrom: row.forwarded_from,
        createdAt: row.created_at
      }
    };
    for (const userId of [user.id, String(input.userId)]) {
      for (const socket of activeSockets.get(userId) || []) sendSocketJson(socket, notification);
    }
    return sendJson(response, 201, { conversationId });
  }

  const reactionRoute = route.match(/^\/api\/messages\/(\d+)\/reactions$/);
  if (method === "POST" && reactionRoute) {
    const input = await readJson(request);
    if (!input || typeof input !== "object" || Array.isArray(input) ||
      typeof input.emoji !== "string" || !ALLOWED_REACTIONS.has(input.emoji)) {
      throw new HttpError(400, "Неизвестная реакция");
    }
    if (BigInt(reactionRoute[1]) > 9_223_372_036_854_775_807n) {
      throw new HttpError(404, "Сообщение не найдено");
    }

    const { data: message, error: messageError } = await supabase
      .from("messages")
      .select("id, conversation_id")
      .eq("id", reactionRoute[1])
      .maybeSingle();
    if (messageError) throw messageError;
    if (!message) throw new HttpError(404, "Сообщение не найдено");
    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select("member_a, member_b")
      .eq("id", message.conversation_id)
      .maybeSingle();
    if (conversationError) throw conversationError;
    if (!conversation || ![String(conversation.member_a), String(conversation.member_b)].includes(user.id)) {
      throw new HttpError(404, "Сообщение не найдено");
    }

    const { data: existingReaction, error: existingError } = await supabase
      .from("reactions")
      .select("emoji")
      .eq("message_id", message.id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existingReaction?.emoji === input.emoji) {
      const { error } = await supabase
        .from("reactions")
        .delete()
        .eq("message_id", message.id)
        .eq("user_id", user.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("reactions")
        .upsert(
          { message_id: message.id, user_id: user.id, emoji: input.emoji },
          { onConflict: "message_id,user_id" }
        );
      if (error) throw error;
    }

    const { data: reactionRows, error: reactionsError } = await supabase
      .from("reactions")
      .select("message_id, user_id, emoji")
      .eq("message_id", message.id);
    if (reactionsError) throw reactionsError;
    const reactions = summarizeReactions(reactionRows, user.id).get(String(message.id)) || [];
    const reactionUpdate = {
      type: "reaction",
      conversationId: String(message.conversation_id),
      messageId: String(message.id),
      reactions
    };
    for (const userId of [String(conversation.member_a), String(conversation.member_b)]) {
      for (const socket of activeSockets.get(userId) || []) sendSocketJson(socket, reactionUpdate);
    }
    return sendJson(response, 200, { reactions });
  }

  throw new HttpError(404, "Маршрут не найден");
}

function sendSocketJson(socket, payload) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}

async function markConversationRead(conversationId, userId) {
  const { error } = await supabase.rpc("mark_conversation_read", {
    p_conversation_id: conversationId,
    p_user_id: userId
  });
  if (error) throw error;
  const update = {
    type: "unread_count",
    conversationId: String(conversationId),
    unreadCount: 0
  };
  for (const socket of activeSockets.get(String(userId)) || []) sendSocketJson(socket, update);
}

async function setTypingState(conversationId, userId, peerId, isTyping, memberColumn) {
  const key = `${conversationId}:${userId}`;
  const existing = activeTyping.get(key);
  if (existing) clearTimeout(existing.timer);
  const typingColumn = memberColumn === "member_a" ? "is_typing_a" : "is_typing_b";
  const expiresColumn = memberColumn === "member_a" ? "typing_a_until" : "typing_b_until";
  const { error } = await supabase
    .from("conversations")
    .update({
      [typingColumn]: isTyping,
      [expiresColumn]: isTyping ? new Date(Date.now() + 4000).toISOString() : null
    })
    .eq("id", conversationId)
    .eq(memberColumn, userId);
  if (error) throw error;
  if (!isTyping && !existing) return;
  if (isTyping) {
    const timer = setTimeout(() => {
      setTypingState(conversationId, userId, peerId, false, memberColumn)
        .catch(error => console.error("Typing status update failed:", error));
    }, 4000);
    activeTyping.set(key, { timer, peerId, memberColumn });
  } else {
    activeTyping.delete(key);
  }
  const update = { type: "typing", conversationId, userId, isTyping };
  for (const socket of activeSockets.get(peerId) || []) sendSocketJson(socket, update);
}

async function handleTyping(user, payload) {
  const peerId = String(payload.to || "");
  if (!/^\d{1,19}$/.test(peerId) || BigInt(peerId) > 9_223_372_036_854_775_807n ||
    peerId === String(user.id) || typeof payload.isTyping !== "boolean") {
    throw new HttpError(400, "Некорректный статус набора текста");
  }
  const { data: conversation, error } = await supabase
    .from("conversations")
    .select("id, member_a")
    .or(`and(member_a.eq.${user.id},member_b.eq.${peerId}),and(member_a.eq.${peerId},member_b.eq.${user.id})`)
    .maybeSingle();
  if (error) throw error;
  if (!conversation) return;
  const memberColumn = String(conversation.member_a) === String(user.id) ? "member_a" : "member_b";
  await setTypingState(String(conversation.id), String(user.id), peerId, payload.isTyping, memberColumn);
}

async function broadcastPresence(userId) {
  const [{ data: account, error: accountError }, { data: conversations, error: conversationsError }] = await Promise.all([
    supabase.from("users").select("last_seen_at").eq("id", userId).single(),
    supabase.from("conversations").select("member_a, member_b").or(`member_a.eq.${userId},member_b.eq.${userId}`)
  ]);
  if (accountError) throw accountError;
  if (conversationsError) throw conversationsError;
  const recipients = new Set([userId]);
  for (const conversation of conversations) {
    recipients.add(String(conversation.member_a) === userId
      ? String(conversation.member_b)
      : String(conversation.member_a));
  }
  const update = {
    type: "presence",
    userId,
    isOnline: Boolean(activeSockets.get(userId)?.size),
    lastSeenAt: account.last_seen_at
  };
  for (const recipient of recipients) {
    for (const socket of activeSockets.get(recipient) || []) sendSocketJson(socket, update);
  }
}

function clearTypingForUser(userId) {
  for (const [key, state] of activeTyping) {
    if (!key.endsWith(`:${userId}`)) continue;
    const [conversationId] = key.split(":");
    setTypingState(conversationId, userId, state.peerId, false, state.memberColumn)
      .catch(error => console.error("Typing status update failed:", error));
  }
}

async function persistAndSendMessage(sender, payload) {
  if (!payload || !["text", "sticker", "image"].includes(payload.kind)) throw new HttpError(400, "Некорректный тип сообщения");
  const to = String(payload.to || "");
  const body = typeof payload.body === "string" ? (payload.kind === "image" ? payload.body : payload.body.trim()) : "";
  if (payload.kind === "text" && (!body || body.length > 2000)) throw new HttpError(400, "Сообщение должно быть от 1 до 2000 символов");
  if (payload.kind === "sticker" && !ALLOWED_STICKERS.has(body)) throw new HttpError(400, "Неизвестный стикер");
  if (payload.kind === "image" && (
    body.length > MAX_IMAGE_DATA_LENGTH ||
    !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(body)
  )) throw new HttpError(400, "Фото должно быть JPEG и не превышать 600 КБ после сжатия");

  const conversationId = await getOrCreateConversation(sender.id, to);
  const senderColumn = BigInt(sender.id) < BigInt(to) ? "member_a" : "member_b";
  await setTypingState(String(conversationId), String(sender.id), to, false, senderColumn);
  const { data: row, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: sender.id,
      kind: payload.kind,
      body
    })
    .select("id, sender_id, kind, body, created_at")
    .single();
  if (error) throw error;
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
  if (data.length > MAX_MESSAGE_BYTES) throw new HttpError(413, "Сообщение слишком большое");
  let payload;
  try {
    payload = JSON.parse(data.toString());
  } catch {
    throw new HttpError(400, "Некорректный формат сообщения");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new HttpError(400, "Некорректный формат сообщения");
  }
  await recordUserActivity(user.id);
  if (payload.type === "send") return persistAndSendMessage(user, payload);
  if (payload.type === "typing") return handleTyping(user, payload);
  throw new HttpError(400, "Неизвестная команда");
}

function handleSocketConnection(socket, user) {
  const userId = String(user.id);
  if (!activeSockets.has(userId)) activeSockets.set(userId, new Set());
  activeSockets.get(userId).add(socket);
  activeSocketUsers.set(socket, user);
  sendSocketJson(socket, { type: "ready" });
  recordUserActivity(userId)
    .then(() => broadcastPresence(userId))
    .catch(error => console.error("Presence update failed:", error));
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
    if (sockets?.size === 0) {
      activeSockets.delete(userId);
      clearTypingForUser(userId);
      recordUserActivity(userId)
        .then(() => broadcastPresence(userId))
        .catch(error => console.error("Presence update failed:", error));
    }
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
      const { error } = await supabase.from("users").select("id").limit(1);
      if (error) throw error;
      return sendJson(response, 200, { ok: true });
    }
    if (url.pathname.startsWith("/api/")) return await handleApi(request, response, url);
    const staticFiles = {
      "/": ["index.html", "text/html; charset=utf-8"],
      "/index.html": ["index.html", "text/html; charset=utf-8"],
      "/app.js": ["app.js", "text/javascript; charset=utf-8"],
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

const webSocketServer = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });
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
  const databaseUrl = process.env.DATABASE_URL;
  const rawSupabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!databaseUrl || !rawSupabaseUrl || !serviceRoleKey) {
    throw new Error("DATABASE_URL, SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY must be configured");
  }
  validateDatabaseUrl(databaseUrl);
  const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);

  const database = new Client({
    connectionString: databaseUrl,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false
  });
  await database.connect();
  try {
    await database.query(fs.readFileSync(path.join(__dirname, "supabase/schema.sql"), "utf8"));
    await database.query(
      `INSERT INTO public.users (
         username, first_name, last_name, status, password_salt, password_hash, is_verified, is_bot, avatar
       ) VALUES ($1, $2, '', $3, $4, $5, true, true, $6)
       ON CONFLICT (username) DO NOTHING`,
      [
        BOT_USERNAME,
        "Сапёр",
        "Бот Floxgram",
        crypto.randomBytes(16).toString("hex"),
        crypto.randomBytes(64).toString("hex"),
        "💣"
      ]
    );
  } finally {
    await database.end();
  }

  supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  let schemaError;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const schemaResults = await Promise.all(
      ["users", "user_privacy_settings", "sessions", "conversations", "messages", "pinned_messages", "reactions", "floxstars", "daily_clicks", "daily_tasks", "gifts", "stories", "bot_games", "conversation_last_messages"]
        .map(table => supabase.from(table).select("*").limit(0))
    );
    schemaError = schemaResults.find(result => result.error)?.error;
    if (!schemaError || schemaError.code !== "PGRST205") break;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  if (schemaError) {
    if (schemaError.code === "PGRST205") throw new Error("Supabase schema cache did not refresh after schema setup", { cause: schemaError });
    throw schemaError;
  }
  const { data: botAccount, error: botAccountError } = await supabase
    .from("users")
    .select(PUBLIC_USER_COLUMNS)
    .eq("username", BOT_USERNAME)
    .maybeSingle();
  if (botAccountError) throw botAccountError;
  if (!botAccount || botAccount.is_bot !== true) {
    throw new Error(`@${BOT_USERNAME} is already in use by a non-bot account`);
  }
  if (!botAccount.is_verified) {
    const { data: verifiedBot, error: verifyError } = await supabase
      .from("users")
      .update({ is_verified: true })
      .eq("id", botAccount.id)
      .eq("is_bot", true)
      .select(PUBLIC_USER_COLUMNS)
      .single();
    if (verifyError) throw verifyError;
    minesweeperBot = safeUserQuery(verifiedBot);
  } else {
    minesweeperBot = safeUserQuery(botAccount);
  }
  const { error: cleanupError } = await supabase
    .from("sessions")
    .delete()
    .lte("expires_at", new Date().toISOString());
  if (cleanupError) throw cleanupError;
  await expireFloxProSubscriptions();
  await expireStories();
  const proExpiryTimer = setInterval(() => {
    expireFloxProSubscriptions().catch(error => console.error("Flox Pro expiry cleanup failed:", error));
  }, 60_000);
  proExpiryTimer.unref();
  const storiesExpiryTimer = setInterval(() => {
    expireStories().catch(error => console.error("Story expiry cleanup failed:", error));
  }, 5 * 60_000);
  storiesExpiryTimer.unref();
  server.listen(PORT, "0.0.0.0", () => console.log(`Floxgram server listening on ${PORT}`));
}

async function expireFloxProSubscriptions() {
  const { error } = await supabase
    .from("users")
    .update({ is_pro: false })
    .eq("is_pro", true)
    .lte("pro_expires_at", new Date().toISOString());
  if (error) throw error;
}

async function expireStories() {
  const { error } = await supabase
    .from("stories")
    .delete()
    .lte("expires_at", new Date().toISOString());
  if (error) throw error;
}

start().catch(error => {
  console.error("Server startup failed:", error);
  process.exitCode = 1;
});

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
