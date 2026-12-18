"use strict";

(() => {
  const stickers = ["🎄", "❄️", "☃️", "🎁", "✨", "🧦", "🕯️", "🥂", "🦌", "🍪", "🤍", "🌟"];
  const elements = {
    chatList: document.getElementById("chatList"),
    chatCount: document.getElementById("chatCount"),
    messages: document.getElementById("messages"),
    overlay: document.getElementById("setupOverlay"),
    setupForm: document.getElementById("setupForm"),
    search: document.getElementById("search"),
    searchResults: document.getElementById("searchResults"),
    toast: document.getElementById("toast"),
    fileInput: document.getElementById("avatarFile"),
    imageInput: document.getElementById("imageInput"),
    imageButton: document.getElementById("imageButton"),
    stickerPanel: document.getElementById("stickerPanel"),
    messageInput: document.getElementById("messageInput")
  };
  let user = null;
  let chats = [];
  let selectedConversationId = null;
  let selectedPeer = null;
  let socket = null;
  let reconnectDelay = 1000;
  let reconnectTimer = null;
  let toastTimer = null;
  let searchTimer = null;
  let avatarData = "";
  let authMode = "register";
  let editingProfile = false;
  let currentMessages = [];

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function safeAvatar(value) {
    return typeof value === "string" && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
      ? value
      : "";
  }

  function safeMessageImage(value) {
    return typeof value === "string" &&
      value.length <= 800_000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
      ? value
      : "";
  }

  function avatarMarkup(person, fallback = "❄️") {
    const photo = safeAvatar(person?.avatar);
    if (photo) return `<img src="${photo}" alt="">`;
    const initial = person?.firstName?.trim()?.[0];
    return `<span>${escapeHTML(initial || fallback)}</span>`;
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2800);
  }

  async function api(path, options = {}) {
    let response;
    try {
      response = await fetch(path, {
        credentials: "same-origin",
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers
        }
      });
    } catch {
      throw new Error("Сервер недоступен. Попробуйте позже.");
    }
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("Сервер вернул некорректный ответ");
    }
    if (!response.ok) throw new Error(result.error || "Запрос не выполнен");
    return result;
  }

  function setComposerEnabled(enabled) {
    elements.messageInput.disabled = !enabled;
    document.querySelector("#messageForm [type=submit]").disabled = !enabled;
    document.getElementById("stickerButton").disabled = !enabled;
    elements.imageButton.disabled = !enabled;
    elements.messageInput.placeholder = enabled ? "Написать сообщение..." : "Сначала выберите собеседника";
  }

  function renderProfile() {
    if (!user) return;
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
    document.getElementById("myName").textContent = fullName;
    document.getElementById("myHandle").textContent = "@" + user.username;
    document.getElementById("smallAvatar").innerHTML = avatarMarkup(user, "☃️");
    document.getElementById("largeAvatar").innerHTML = avatarMarkup(user, "☃️");
    document.getElementById("firstName").value = user.firstName;
    document.getElementById("lastName").value = user.lastName || "";
    document.getElementById("username").value = user.username;
    avatarData = user.avatar || "";
  }

  function chatPreview(chat) {
    if (!chat.lastMessage) return "Начните переписку";
    if (chat.lastMessageKind === "image") return "📷 Фото";
    return chat.lastMessageKind === "sticker" ? `${chat.lastMessage} Стикер` : chat.lastMessage;
  }

  function timeLabel(dateValue) {
    if (!dateValue) return "";
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("ru", { hour: "2-digit", minute: "2-digit" }).format(date);
  }

  function renderChats() {
    elements.chatCount.textContent = `${chats.length} ${chats.length === 1 ? "чат" : "чатов"}`;
    elements.chatList.innerHTML = chats.map(chat => `
      <button type="button" class="chat-item${String(chat.conversationId) === selectedConversationId ? " active" : ""}" data-conversation="${escapeHTML(chat.conversationId)}">
        <div class="avatar mint">${avatarMarkup(chat)}</div>
        <div class="chat-copy">
          <div class="chat-title-row"><span class="chat-name">${escapeHTML([chat.firstName, chat.lastName].filter(Boolean).join(" "))}</span><span class="chat-time">${escapeHTML(timeLabel(chat.lastMessageAt))}</span></div>
          <div class="chat-preview-row"><span class="chat-preview">${escapeHTML(chatPreview(chat))}</span></div>
        </div>
      </button>`).join("");
    elements.chatList.querySelectorAll("[data-conversation]").forEach(button => {
      button.addEventListener("click", () => selectChat(button.dataset.conversation));
    });
  }

  async function loadChats() {
    const result = await api("/api/chats");
    chats = result.chats;
    renderChats();
  }

  function renderWelcome() {
    document.getElementById("contactName").textContent = "Новый диалог";
    document.getElementById("contactStatus").textContent = "найдите пользователя по username";
    document.getElementById("contactAvatar").className = "avatar";
    document.getElementById("contactAvatar").innerHTML = "<span>💌</span>";
    elements.messages.innerHTML = `
      <div class="welcome-card">
        <div class="welcome-emoji">💌</div>
        <h2>Найдите собеседника</h2>
        <p>Введите уникальный username в строке поиска слева, чтобы начать личный чат.</p>
        <div class="welcome-badge">❄️ &nbsp; сообщения приходят в реальном времени</div>
      </div>`;
  }

  function renderMessages(items) {
    currentMessages = items;
    if (!items.length) {
      elements.messages.innerHTML = `
        <div class="welcome-card">
          <div class="welcome-emoji">✨</div>
          <h2>Начните разговор</h2>
          <p>Отправьте первое сообщение или поделитесь стикером.</p>
        </div>`;
      return;
    }
    elements.messages.innerHTML = items.map(message => {
      const mine = String(message.senderId) === String(user.id);
      const image = message.kind === "image" ? safeMessageImage(message.body) : "";
      const content = message.kind === "sticker"
        ? `<div class="bubble sticker-bubble">${escapeHTML(message.body)}</div>`
        : message.kind === "image"
          ? image
            ? `<div class="bubble image-bubble"><img src="${image}" alt="Фото" loading="lazy"></div>`
            : `<div class="bubble">Фото недоступно</div>`
          : `<div class="bubble">${escapeHTML(message.body)}</div>`;
      return `
        <div class="message${mine ? " mine" : ""}" data-message="${escapeHTML(message.id)}">
          ${content}
          <div class="message-meta"><span>${escapeHTML(timeLabel(message.createdAt))}</span>${mine ? "<span>✓✓</span>" : ""}</div>
        </div>`;
    }).join("");
    elements.messages.scrollTop = elements.messages.scrollHeight;
  }

  async function selectChat(conversationId) {
    const chat = chats.find(item => String(item.conversationId) === String(conversationId));
    if (!chat) return;
    selectedConversationId = String(conversationId);
    selectedPeer = chat;
    document.getElementById("contactName").textContent = [chat.firstName, chat.lastName].filter(Boolean).join(" ");
    document.getElementById("contactStatus").textContent = `@${chat.username}`;
    document.getElementById("contactAvatar").className = "avatar mint";
    document.getElementById("contactAvatar").innerHTML = avatarMarkup(chat);
    elements.stickerPanel.classList.remove("open");
    setComposerEnabled(true);
    renderChats();
    try {
      const result = await api(`/api/chats/${encodeURIComponent(conversationId)}/messages`);
      if (selectedConversationId === String(conversationId)) renderMessages(result.messages);
    } catch (error) {
      showToast(error.message);
    }
  }

  function updateChatPreview(conversationId, message) {
    let chat = chats.find(item => String(item.conversationId) === String(conversationId));
    if (!chat && message.sender && String(message.sender.id) !== String(user.id)) {
      chat = {
        ...message.sender,
        conversationId: String(conversationId),
        lastMessage: "",
        lastMessageKind: "text",
        lastMessageAt: null
      };
      chats.unshift(chat);
    }
    if (!chat) return;
    chat.lastMessage = message.body;
    chat.lastMessageKind = message.kind;
    chat.lastMessageAt = message.createdAt;
    chats.sort((left, right) => new Date(right.lastMessageAt || 0) - new Date(left.lastMessageAt || 0));
    renderChats();
  }

  function connectSocket() {
    if (!user) return;
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    socket = new WebSocket(`${protocol}//${location.host}/ws`);
    socket.addEventListener("open", () => { reconnectDelay = 1000; });
    socket.addEventListener("message", event => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        showToast("Получено некорректное сообщение сервера");
        return;
      }
      if (payload.type === "message") {
        updateChatPreview(payload.conversationId, payload.message);
        if (selectedConversationId === String(payload.conversationId)) {
          if (!currentMessages.some(item => String(item.id) === String(payload.message.id))) {
            currentMessages.push(payload.message);
            renderMessages(currentMessages);
          }
        }
      } else if (payload.type === "error") {
        showToast(payload.message || "Не удалось отправить сообщение");
      }
    });
    socket.addEventListener("close", () => {
      if (!user) return;
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connectSocket, reconnectDelay);
      reconnectDelay = Math.min(reconnectDelay * 2, 30_000);
    });
    socket.addEventListener("error", () => socket.close());
  }

  async function startConversation(peer) {
    try {
      const result = await api("/api/chats", {
        method: "POST",
        body: JSON.stringify({ userId: peer.id })
      });
      await loadChats();
      elements.search.value = "";
      closeSearchResults();
      await selectChat(result.conversationId);
    } catch (error) {
      showToast(error.message);
    }
  }

  function renderSearchResults(foundUsers, message = "") {
    if (message) {
      elements.searchResults.innerHTML = `<div class="chat-preview" style="padding:10px">${escapeHTML(message)}</div>`;
    } else {
      elements.searchResults.innerHTML = foundUsers.map(person => `
        <button type="button" class="search-result" data-user="${escapeHTML(person.id)}">
          <div class="avatar mint">${avatarMarkup(person)}</div>
          <div class="search-result-copy">
            <div class="search-result-name">${escapeHTML([person.firstName, person.lastName].filter(Boolean).join(" "))}</div>
            <div class="search-result-handle">@${escapeHTML(person.username)}</div>
          </div>
        </button>`).join("") || `<div class="chat-preview" style="padding:10px">Пользователи не найдены</div>`;
      elements.searchResults.querySelectorAll("[data-user]").forEach(button => {
        button.addEventListener("click", () => {
          const selected = foundUsers.find(person => person.id === button.dataset.user);
          if (selected) startConversation(selected);
        });
      });
    }
    elements.searchResults.classList.add("open");
  }

  function closeSearchResults() {
    elements.searchResults.classList.remove("open");
    elements.searchResults.innerHTML = "";
  }

  async function searchUsers() {
    const query = elements.search.value.trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9_]{2,24}$/.test(query)) {
      closeSearchResults();
      return;
    }
    renderSearchResults([], "Ищем аккаунты…");
    try {
      const result = await api(`/api/users?q=${encodeURIComponent(query)}`);
      if (elements.search.value.trim().replace(/^@/, "").toLowerCase() === query) {
        renderSearchResults(result.users);
      }
    } catch (error) {
      renderSearchResults([], error.message);
    }
  }

  function setAuthMode(mode) {
    authMode = mode;
    editingProfile = false;
    const isLogin = mode === "login";
    document.querySelectorAll(".registration-only").forEach(element => { element.hidden = isLogin; });
    document.getElementById("setupTitle").textContent = isLogin ? "С возвращением" : "Создать аккаунт";
    document.getElementById("setupDescription").textContent = isLogin
      ? "Войдите, чтобы продолжить переписку."
      : "Создайте аккаунт, чтобы найти друзей и общаться в реальном времени.";
    document.getElementById("setupSubmit").textContent = isLogin ? "Войти" : "Создать аккаунт";
    document.getElementById("authSwitch").textContent = isLogin ? "Нет аккаунта? Зарегистрироваться" : "Уже есть аккаунт? Войти";
    document.getElementById("authSwitch").hidden = false;
    document.getElementById("password").autocomplete = isLogin ? "current-password" : "new-password";
    document.getElementById("password").required = true;
    document.querySelector(".auth-password").hidden = false;
    document.getElementById("firstName").required = !isLogin;
    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
    avatarData = "";
    document.getElementById("largeAvatar").innerHTML = "<span>☃️</span>";
  }

  function openProfileEditor() {
    editingProfile = true;
    document.querySelectorAll(".registration-only").forEach(element => { element.hidden = false; });
    document.getElementById("setupTitle").textContent = "Ваш профиль";
    document.getElementById("setupDescription").textContent = "Изменения профиля будут видны в поиске и чатах.";
    document.getElementById("setupSubmit").textContent = "Сохранить профиль";
    document.getElementById("authSwitch").hidden = true;
    document.querySelector(".auth-password").hidden = true;
    document.getElementById("password").required = false;
    document.getElementById("firstName").required = true;
    renderProfile();
    elements.overlay.hidden = false;
    setTimeout(() => document.getElementById("firstName").focus(), 0);
  }

  function showAuth(mode = "register") {
    user = null;
    chats = [];
    selectedConversationId = null;
    selectedPeer = null;
    setComposerEnabled(false);
    renderChats();
    renderWelcome();
    setAuthMode(mode);
    elements.overlay.hidden = false;
  }

  function applyUser(nextUser) {
    user = nextUser;
    elements.overlay.hidden = true;
    renderProfile();
    loadChats().then(connectSocket).catch(error => showToast(error.message));
    setComposerEnabled(false);
  }

  async function submitAuth(event) {
    event.preventDefault();
    const payload = {
      username: document.getElementById("username").value.trim().replace(/^@/, ""),
      password: document.getElementById("password").value
    };
    if (editingProfile || authMode === "register") {
      payload.firstName = document.getElementById("firstName").value.trim();
      payload.lastName = document.getElementById("lastName").value.trim();
      payload.avatar = avatarData;
    }
    const endpoint = editingProfile ? "/api/me" : authMode === "login" ? "/api/auth/login" : "/api/auth/register";
    try {
      const result = await api(endpoint, {
        method: editingProfile ? "PUT" : "POST",
        body: JSON.stringify(payload)
      });
      if (editingProfile) {
        user = result.user;
        renderProfile();
        await loadChats();
        elements.overlay.hidden = true;
        showToast("Профиль обновлён");
      } else {
        applyUser(result.user);
        showToast(authMode === "login" ? "Вы вошли в аккаунт" : "Аккаунт создан");
      }
    } catch (error) {
      showToast(error.message);
    }
  }

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      const objectUrl = URL.createObjectURL(file);
      image.addEventListener("load", () => {
        URL.revokeObjectURL(objectUrl);
        const scale = Math.min(1, 600 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Не удалось обработать фото"));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        let quality = 0.82;
        let encoded = canvas.toDataURL("image/jpeg", quality);
        while (encoded.length > 650_000 && quality > 0.4) {
          quality -= 0.1;
          encoded = canvas.toDataURL("image/jpeg", quality);
        }
        if (encoded.length > 650_000) {
          reject(new Error("Фото слишком большое для загрузки"));
          return;
        }
        resolve(encoded);
      });
      image.addEventListener("error", () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Не удалось открыть изображение"));
      });
      image.src = objectUrl;
    });
  }

  elements.setupForm.addEventListener("submit", submitAuth);
  document.getElementById("authSwitch").addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));
  document.getElementById("editProfile").addEventListener("click", openProfileEditor);
  document.getElementById("profileButton").addEventListener("click", openProfileEditor);
  document.getElementById("searchFocus").addEventListener("click", () => elements.search.focus());
  document.getElementById("newChat").addEventListener("click", () => elements.search.focus());

  elements.search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(searchUsers, 250);
  });
  elements.search.addEventListener("focus", searchUsers);
  document.addEventListener("click", event => {
    if (!event.target.closest(".search-wrap")) closeSearchResults();
    if (!event.target.closest("#stickerPanel") && !event.target.closest("#stickerButton")) {
      elements.stickerPanel.classList.remove("open");
    }
  });

  document.getElementById("messageForm").addEventListener("submit", event => {
    event.preventDefault();
    const body = elements.messageInput.value.trim();
    if (!body || !selectedPeer || !socket || socket.readyState !== WebSocket.OPEN) {
      if (body && socket?.readyState !== WebSocket.OPEN) showToast("Нет соединения. Переподключаемся…");
      return;
    }
    socket.send(JSON.stringify({ type: "send", to: selectedPeer.id, kind: "text", body }));
    elements.messageInput.value = "";
  });

  elements.imageButton.addEventListener("click", () => elements.imageInput.click());
  elements.imageInput.addEventListener("change", async () => {
    const file = elements.imageInput.files?.[0];
    if (!file) return;
    const peer = selectedPeer;
    if (!peer || !socket || socket.readyState !== WebSocket.OPEN) {
      showToast("Сначала выберите собеседника и дождитесь подключения");
      elements.imageInput.value = "";
      return;
    }
    if (!file.type.startsWith("image/")) {
      showToast("Выберите файл изображения");
      elements.imageInput.value = "";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showToast("Размер исходного фото не должен превышать 20 МБ");
      elements.imageInput.value = "";
      return;
    }

    elements.imageButton.disabled = true;
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Не удалось обработать фото");
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        let photo;
        for (const quality of [0.78, 0.62, 0.45]) {
          const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
          if (!blob) throw new Error("Не удалось обработать фото");
          photo = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Не удалось прочитать фото"));
            reader.readAsDataURL(blob);
          });
          if (photo.length <= 800_000) break;
        }
        while (photo.length > 800_000 && Math.max(canvas.width, canvas.height) > 200) {
          canvas.width = Math.max(1, Math.round(canvas.width * 0.75));
          canvas.height = Math.max(1, Math.round(canvas.height * 0.75));
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.65));
          if (!blob) throw new Error("Не удалось обработать фото");
          photo = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Не удалось прочитать фото"));
            reader.readAsDataURL(blob);
          });
        }
        if (typeof photo !== "string" || photo.length > 800_000) {
          throw new Error("Фото слишком большое даже после сжатия");
        }
        if (!socket || socket.readyState !== WebSocket.OPEN) {
          throw new Error("Нет соединения. Переподключаемся…");
        }
        socket.send(JSON.stringify({ type: "send", to: peer.id, kind: "image", body: photo }));
      } finally {
        bitmap.close();
      }
    } catch (error) {
      showToast(error.message || "Не удалось обработать фото");
    } finally {
      elements.imageButton.disabled = !selectedPeer;
      elements.imageInput.value = "";
    }
  });

  document.getElementById("stickerButton").addEventListener("click", () => {
    elements.stickerPanel.classList.toggle("open");
  });
  elements.stickerPanel.innerHTML = stickers.map(sticker => `
    <button class="sticker-option" type="button" data-sticker="${escapeHTML(sticker)}" aria-label="Отправить стикер ${escapeHTML(sticker)}">${escapeHTML(sticker)}</button>
  `).join("");
  elements.stickerPanel.querySelectorAll("[data-sticker]").forEach(button => {
    button.addEventListener("click", () => {
      if (!selectedPeer || !socket || socket.readyState !== WebSocket.OPEN) {
        showToast("Сначала выберите собеседника");
        return;
      }
      socket.send(JSON.stringify({ type: "send", to: selectedPeer.id, kind: "sticker", body: button.dataset.sticker }));
      elements.stickerPanel.classList.remove("open");
    });
  });

  document.getElementById("logoutButton")?.addEventListener("click", async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
      user = null;
      socket?.close();
      socket = null;
      showAuth("login");
    } catch (error) {
      showToast(error.message);
    }
  });

  elements.fileInput.addEventListener("change", async () => {
    const file = elements.fileInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      showToast("Выберите изображение размером до 5 МБ");
      elements.fileInput.value = "";
      return;
    }
    try {
      avatarData = await compressImage(file);
      document.getElementById("largeAvatar").innerHTML = `<img src="${avatarData}" alt="Предпросмотр фото профиля">`;
    } catch (error) {
      showToast(error.message);
    }
  });

  async function initialize() {
    setComposerEnabled(false);
    try {
      const result = await api("/api/me");
      applyUser(result.user);
    } catch (error) {
      if (error.message !== "Войдите в аккаунт" && error.message !== "Сессия истекла, войдите снова") {
        showToast(error.message);
      }
      showAuth("register");
    }
  }

  initialize();
})();
