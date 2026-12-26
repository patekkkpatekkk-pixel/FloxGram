"use strict";

(() => {
  const stickers = ["🎄", "❄️", "☃️", "🎁", "✨", "🧦", "🕯️", "🥂", "🦌", "🍪", "🤍", "🌟"];
  const reactionEmojis = ["👍", "❤️", "😂", "🔥", "😮", "😢"];
  const statusEmojis = ["😎", "🔥", "🎮", "📚", "😴", "🎧", "💼", "🏖️", "🍕", "✈️", "💪", "🌟", "❤️", "☕️", "🎨", "🐾"];
  const floxStarsGifts = [
    { type: "rose", name: "Роза", emoji: "🌹", starsCost: 15 },
    { type: "heart", name: "Сердце", emoji: "💝", starsCost: 25 },
    { type: "diamond", name: "Бриллиант", emoji: "💎", starsCost: 100 },
    { type: "christmas_tree", name: "Ёлка", emoji: "🎄", starsCost: 50 },
    { type: "santa", name: "Санта", emoji: "🎅", starsCost: 60 },
    { type: "snowman", name: "Снеговик", emoji: "⛄", starsCost: 80 },
    { type: "reindeer", name: "Олень", emoji: "🦌", starsCost: 90 }
  ];
  const avatarBackgrounds = new Set([
    "blue", "gray", "orange", "green", "snowflakes", "bears", "hearts", "stars", "flowers"
  ]);
  const avatarFrames = new Set(["winter", "cats", "candy", "garland", "snowflakes"]);
  const messageColors = new Set([
    "#243447", "#3b4c63", "#b85c38", "#4b8c68", "#3974ad", "#7654a5",
    "#d9e2ec", "#616b78", "#f0e8db", "#e48a4a", "#bd5c55", "#536b84"
  ]);
  const supportedLanguages = ["ru", "uk", "en", "es", "de", "fr"];
  const privacySettingDefinitions = {
    phone: { title: "Номер телефона" },
    last_seen: { title: "Время захода" },
    profile_photos: { title: "Фотографии профиля" },
    forwarding: { title: "Пересылка сообщений" },
    calls: { title: "Звонки" },
    voice_messages: { title: "Голосовые сообщения" },
    messages: { title: "Сообщения" },
    birthday: { title: "День рождения" },
    gifts: { title: "Подарки" },
    about: { title: "О себе" }
  };
  const privacyVisibilityLabels = {
    everyone: "Все",
    contacts: "Контакты",
    nobody: "Никто"
  };
  const defaultPrivacySettings = Object.fromEntries(
    Object.keys(privacySettingDefinitions).map(setting => [setting, "everyone"])
  );
  const translations = {
    uk: {
      "Настройки": "Налаштування", "Язык": "Мова", "Выберите язык интерфейса Floxgram.": "Виберіть мову інтерфейсу Floxgram.",
      "Язык интерфейса": "Мова інтерфейсу", "Изменения применяются сразу и сохраняются на этом устройстве.": "Зміни застосовуються одразу та зберігаються на цьому пристрої.",
      "Floxgram · персонализация": "Floxgram · персоналізація", "Закрыть настройки": "Закрити налаштування",
      "Настройки чатов": "Налаштування чатів", "Настройте внешний вид переписки под себя.": "Налаштуйте вигляд листування на свій смак.",
      "Снег": "Сніг", "Падающие снежинки на фоне чата": "Сніжинки, що падають на тлі чату",
      "Размер текста сообщений": "Розмір тексту повідомлень", "Удобный размер для чтения": "Зручний розмір для читання",
      "Мои сообщения": "Мої повідомлення", "Сообщения собеседника": "Повідомлення співрозмовника",
      "Обои чата и ночные темы": "Шпалери чату та нічні теми", "Выбрать обои": "Вибрати шпалери",
      "Цвет имени": "Колір імені", "Тема оформления": "Тема оформлення", "Светлая": "Світла", "Тёмная": "Темна", "Системная": "Системна",
      "Данные и память": "Дані та пам’ять", "Очистить": "Очистити", "Автоочистка кэша": "Автоочищення кешу",
      "Хранить медиа": "Зберігати медіа", "Сбросить настройки чатов": "Скинути налаштування чатів",
      "Баланс FloxStars": "Баланс FloxStars", "Открыть баланс ⭐": "Відкрити баланс ⭐",
      "Ежедневный бот-клик": "Щоденний бот-клік", "Клик ⭐": "Клік ⭐", "Flox Pro 💎": "Flox Pro 💎",
      "Мои подарки": "Мої подарунки", "Мои истории": "Мої історії", "Добавить историю": "Додати історію",
      "Подарки": "Подарунки", "Истории": "Історії", "Переслать сообщение": "Переслати повідомлення",
      "Написать сообщение...": "Написати повідомлення...", "Сначала выберите собеседника": "Спочатку виберіть співрозмовника",
      "Найти по @username": "Знайти за @username", "Сообщения": "Повідомлення", "Список чатов": "Список чатів",
      "Найдите собеседника": "Знайдіть співрозмовника", "Начните разговор": "Почніть розмову",
      "Создать аккаунт": "Створити обліковий запис", "Войти": "Увійти", "Имя": "Ім’я", "Фамилия": "Прізвище",
      "Имя пользователя": "Ім’я користувача", "Пароль": "Пароль", "Выбрать фото": "Вибрати фото",
      "Ваш профиль": "Ваш профіль", "Сохранить профиль": "Зберегти профіль", "Профиль обновлён": "Профіль оновлено",
      "Переслано": "Переслано", "Переслать": "Переслати", "Удалить": "Видалити", "Закрепить": "Закріпити",
      "Открепить": "Відкріпити", "Добавить реакцию": "Додати реакцію", "Пользователи не найдены": "Користувачів не знайдено",
      "Кэш Floxgram очищен": "Кеш Floxgram очищено", "История добавлена на 24 часа": "Історію додано на 24 години",
      "Профиль": "Профіль", "Закрыть": "Закрити", "Выбрать изображение размером до 8 МБ": "Виберіть зображення розміром до 8 МБ",
      "Закрыть выбор обоев": "Закрити вибір шпалер", "Выбрать из галереи": "Вибрати з галереї"
    },
    en: {
      "Настройки": "Settings", "Язык": "Language", "Выберите язык интерфейса Floxgram.": "Choose the Floxgram interface language.",
      "Язык интерфейса": "Interface language", "Изменения применяются сразу и сохраняются на этом устройстве.": "Changes apply immediately and are saved on this device.",
      "Floxgram · персонализация": "Floxgram · personalization", "Закрыть настройки": "Close settings",
      "Настройки чатов": "Chat settings", "Настройте внешний вид переписки под себя.": "Customize the look of your chats.",
      "Снег": "Snow", "Падающие снежинки на фоне чата": "Falling snowflakes in the chat background",
      "Размер текста сообщений": "Message text size", "Удобный размер для чтения": "Choose a comfortable reading size",
      "Мои сообщения": "My messages", "Сообщения собеседника": "Other person's messages",
      "Обои чата и ночные темы": "Chat wallpapers and night themes", "Выбрать обои": "Choose wallpaper",
      "Цвет имени": "Name color", "Тема оформления": "Appearance", "Светлая": "Light", "Тёмная": "Dark", "Системная": "System",
      "Данные и память": "Data and storage", "Очистить": "Clear", "Автоочистка кэша": "Automatic cache cleanup",
      "Хранить медиа": "Keep media", "Сбросить настройки чатов": "Reset chat settings",
      "Баланс FloxStars": "FloxStars balance", "Открыть баланс ⭐": "View balance ⭐",
      "Ежедневный бот-клик": "Daily bot click", "Клик ⭐": "Click ⭐", "Flox Pro 💎": "Flox Pro 💎",
      "Мои подарки": "My gifts", "Мои истории": "My stories", "Добавить историю": "Add a story",
      "Подарки": "Gifts", "Истории": "Stories", "Переслать сообщение": "Forward message",
      "Написать сообщение...": "Write a message...", "Сначала выберите собеседника": "Select a chat first",
      "Найти по @username": "Find by @username", "Сообщения": "Messages", "Список чатов": "Chat list",
      "Найдите собеседника": "Find someone to chat with", "Начните разговор": "Start a conversation",
      "Создать аккаунт": "Create account", "Войти": "Sign in", "Имя": "First name", "Фамилия": "Last name",
      "Имя пользователя": "Username", "Пароль": "Password", "Выбрать фото": "Choose a photo",
      "Ваш профиль": "Your profile", "Сохранить профиль": "Save profile", "Профиль обновлён": "Profile updated",
      "Переслано": "Forwarded", "Переслать": "Forward", "Удалить": "Delete", "Закрепить": "Pin",
      "Открепить": "Unpin", "Добавить реакцию": "Add reaction", "Пользователи не найдены": "No users found",
      "Кэш Floxgram очищен": "Floxgram cache cleared", "История добавлена на 24 часа": "Story added for 24 hours",
      "Профиль": "Profile", "Закрыть": "Close", "Выбрать изображение размером до 8 МБ": "Choose an image up to 8 MB",
      "Закрыть выбор обоев": "Close wallpaper picker", "Выбрать из галереи": "Choose from gallery"
    },
    es: {
      "Настройки": "Ajustes", "Язык": "Idioma", "Выберите язык интерфейса Floxgram.": "Elige el idioma de la interfaz de Floxgram.",
      "Язык интерфейса": "Idioma de la interfaz", "Изменения применяются сразу и сохраняются на этом устройстве.": "Los cambios se aplican al instante y se guardan en este dispositivo.",
      "Floxgram · персонализация": "Floxgram · personalización", "Закрыть настройки": "Cerrar ajustes",
      "Настройки чатов": "Ajustes del chat", "Настройте внешний вид переписки под себя.": "Personaliza el aspecto de tus chats.",
      "Снег": "Nieve", "Падающие снежинки на фоне чата": "Copos de nieve en el fondo del chat",
      "Размер текста сообщений": "Tamaño del texto", "Удобный размер для чтения": "Elige un tamaño cómodo para leer",
      "Мои сообщения": "Mis mensajes", "Сообщения собеседника": "Mensajes de la otra persona",
      "Обои чата и ночные темы": "Fondos y temas nocturnos", "Выбрать обои": "Elegir fondo",
      "Цвет имени": "Color del nombre", "Тема оформления": "Apariencia", "Светлая": "Claro", "Тёмная": "Oscuro", "Системная": "Sistema",
      "Данные и память": "Datos y almacenamiento", "Очистить": "Limpiar", "Автоочистка кэша": "Limpieza automática de caché",
      "Хранить медиа": "Conservar archivos", "Сбросить настройки чатов": "Restablecer ajustes del chat",
      "Баланс FloxStars": "Saldo de FloxStars", "Открыть баланс ⭐": "Ver saldo ⭐",
      "Ежедневный бот-клик": "Clic diario del bot", "Клик ⭐": "Clic ⭐", "Flox Pro 💎": "Flox Pro 💎",
      "Мои подарки": "Mis regalos", "Мои истории": "Mis historias", "Добавить историю": "Añadir historia",
      "Подарки": "Regalos", "Истории": "Historias", "Переслать сообщение": "Reenviar mensaje",
      "Написать сообщение...": "Escribe un mensaje...", "Сначала выберите собеседника": "Primero elige un chat",
      "Найти по @username": "Buscar por @username", "Сообщения": "Mensajes", "Список чатов": "Lista de chats",
      "Найдите собеседника": "Encuentra a alguien", "Начните разговор": "Inicia una conversación",
      "Создать аккаунт": "Crear cuenta", "Войти": "Iniciar sesión", "Имя": "Nombre", "Фамилия": "Apellido",
      "Имя пользователя": "Nombre de usuario", "Пароль": "Contraseña", "Выбрать фото": "Elegir foto",
      "Ваш профиль": "Tu perfil", "Сохранить профиль": "Guardar perfil", "Профиль обновлён": "Perfil actualizado",
      "Переслано": "Reenviado", "Переслать": "Reenviar", "Удалить": "Eliminar", "Закрепить": "Fijar",
      "Открепить": "Desfijar", "Добавить реакцию": "Añadir reacción", "Пользователи не найдены": "No se encontraron usuarios",
      "Кэш Floxgram очищен": "Caché de Floxgram limpiada", "История добавлена на 24 часа": "Historia añadida por 24 horas",
      "Профиль": "Perfil", "Закрыть": "Cerrar", "Выбрать изображение размером до 8 МБ": "Elige una imagen de hasta 8 MB",
      "Закрыть выбор обоев": "Cerrar selector de fondos", "Выбрать из галереи": "Elegir de la galería"
    },
    de: {
      "Настройки": "Einstellungen", "Язык": "Sprache", "Выберите язык интерфейса Floxgram.": "Wähle die Sprache der Floxgram-Oberfläche.",
      "Язык интерфейса": "Oberflächensprache", "Изменения применяются сразу и сохраняются на этом устройстве.": "Änderungen werden sofort übernommen und auf diesem Gerät gespeichert.",
      "Floxgram · персонализация": "Floxgram · Personalisierung", "Закрыть настройки": "Einstellungen schließen",
      "Настройки чатов": "Chat-Einstellungen", "Настройте внешний вид переписки под себя.": "Passe das Erscheinungsbild deiner Chats an.",
      "Снег": "Schnee", "Падающие снежинки на фоне чата": "Schneeflocken im Chat-Hintergrund",
      "Размер текста сообщений": "Nachrichtentextgröße", "Удобный размер для чтения": "Wähle eine gut lesbare Größe",
      "Мои сообщения": "Meine Nachrichten", "Сообщения собеседника": "Nachrichten anderer",
      "Обои чата и ночные темы": "Chat-Hintergründe und Nachtthemen", "Выбрать обои": "Hintergrund auswählen",
      "Цвет имени": "Namensfarbe", "Тема оформления": "Darstellung", "Светлая": "Hell", "Тёмная": "Dunkel", "Системная": "System",
      "Данные и память": "Daten und Speicher", "Очистить": "Leeren", "Автоочистка кэша": "Cache automatisch leeren",
      "Хранить медиа": "Medien speichern", "Сбросить настройки чатов": "Chat-Einstellungen zurücksetzen",
      "Баланс FloxStars": "FloxStars-Guthaben", "Открыть баланс ⭐": "Guthaben ansehen ⭐",
      "Ежедневный бот-клик": "Täglicher Bot-Klick", "Клик ⭐": "Klick ⭐", "Flox Pro 💎": "Flox Pro 💎",
      "Мои подарки": "Meine Geschenke", "Мои истории": "Meine Stories", "Добавить историю": "Story hinzufügen",
      "Подарки": "Geschenke", "Истории": "Stories", "Переслать сообщение": "Nachricht weiterleiten",
      "Написать сообщение...": "Nachricht schreiben...", "Сначала выберите собеседника": "Wähle zuerst einen Chat",
      "Найти по @username": "Nach @username suchen", "Сообщения": "Nachrichten", "Список чатов": "Chatliste",
      "Найдите собеседника": "Finde jemanden zum Chatten", "Начните разговор": "Beginne ein Gespräch",
      "Создать аккаунт": "Konto erstellen", "Войти": "Anmelden", "Имя": "Vorname", "Фамилия": "Nachname",
      "Имя пользователя": "Benutzername", "Пароль": "Passwort", "Выбрать фото": "Foto auswählen",
      "Ваш профиль": "Dein Profil", "Сохранить профиль": "Profil speichern", "Профиль обновлён": "Profil aktualisiert",
      "Переслано": "Weitergeleitet", "Переслать": "Weiterleiten", "Удалить": "Löschen", "Закрепить": "Anheften",
      "Открепить": "Lösen", "Добавить реакцию": "Reaktion hinzufügen", "Пользователи не найдены": "Keine Nutzer gefunden",
      "Кэш Floxgram очищен": "Floxgram-Cache geleert", "История добавлена на 24 часа": "Story für 24 Stunden hinzugefügt",
      "Профиль": "Profil", "Закрыть": "Schließen", "Выбрать изображение размером до 8 МБ": "Bild bis zu 8 MB auswählen",
      "Закрыть выбор обоев": "Hintergrundauswahl schließen", "Выбрать из галереи": "Aus Galerie auswählen"
    },
    fr: {
      "Настройки": "Paramètres", "Язык": "Langue", "Выберите язык интерфейса Floxgram.": "Choisissez la langue de l’interface Floxgram.",
      "Язык интерфейса": "Langue de l’interface", "Изменения применяются сразу и сохраняются на этом устройстве.": "Les changements sont immédiats et enregistrés sur cet appareil.",
      "Floxgram · персонализация": "Floxgram · personnalisation", "Закрыть настройки": "Fermer les paramètres",
      "Настройки чатов": "Paramètres des discussions", "Настройте внешний вид переписки под себя.": "Personnalisez l’apparence de vos discussions.",
      "Снег": "Neige", "Падающие снежинки на фоне чата": "Flocons de neige en arrière-plan",
      "Размер текста сообщений": "Taille du texte", "Удобный размер для чтения": "Choisissez une taille confortable",
      "Мои сообщения": "Mes messages", "Сообщения собеседника": "Messages de l’interlocuteur",
      "Обои чата и ночные темы": "Fonds de discussion et thèmes nuit", "Выбрать обои": "Choisir un fond",
      "Цвет имени": "Couleur du nom", "Тема оформления": "Apparence", "Светлая": "Clair", "Тёмная": "Sombre", "Системная": "Système",
      "Данные и память": "Données et stockage", "Очистить": "Effacer", "Автоочистка кэша": "Nettoyage automatique du cache",
      "Хранить медиа": "Conserver les médias", "Сбросить настройки чатов": "Réinitialiser les paramètres",
      "Баланс FloxStars": "Solde FloxStars", "Открыть баланс ⭐": "Voir le solde ⭐",
      "Ежедневный бот-клик": "Clic quotidien du bot", "Клик ⭐": "Clic ⭐", "Flox Pro 💎": "Flox Pro 💎",
      "Мои подарки": "Mes cadeaux", "Мои истории": "Mes stories", "Добавить историю": "Ajouter une story",
      "Подарки": "Cadeaux", "Истории": "Stories", "Переслать сообщение": "Transférer le message",
      "Написать сообщение...": "Écrire un message...", "Сначала выберите собеседника": "Choisissez d’abord une discussion",
      "Найти по @username": "Rechercher par @username", "Сообщения": "Messages", "Список чатов": "Liste des discussions",
      "Найдите собеседника": "Trouvez quelqu’un", "Начните разговор": "Commencez une discussion",
      "Создать аккаунт": "Créer un compte", "Войти": "Se connecter", "Имя": "Prénom", "Фамилия": "Nom",
      "Имя пользователя": "Nom d’utilisateur", "Пароль": "Mot de passe", "Выбрать фото": "Choisir une photo",
      "Ваш профиль": "Votre profil", "Сохранить профиль": "Enregistrer le profil", "Профиль обновлён": "Profil mis à jour",
      "Переслано": "Transféré", "Переслать": "Transférer", "Удалить": "Supprimer", "Закрепить": "Épingler",
      "Открепить": "Désépingler", "Добавить реакцию": "Ajouter une réaction", "Пользователи не найдены": "Aucun utilisateur trouvé",
      "Кэш Floxgram очищен": "Cache Floxgram vidé", "История добавлена на 24 часа": "Story ajoutée pour 24 heures",
      "Профиль": "Profil", "Закрыть": "Fermer", "Выбрать изображение размером до 8 МБ": "Choisissez une image de 8 Mo maximum",
      "Закрыть выбор обоев": "Fermer le sélecteur de fond", "Выбрать из галереи": "Choisir dans la galerie"
    }
  };
  Object.assign(translations.uk, {
    "В сети": "У мережі",
    "Был(а) недавно": "Був(ла) нещодавно",
    "печатает...": "друкує...",
    "непрочитанных сообщений": "непрочитаних повідомлень"
  });
  Object.assign(translations.en, {
    "В сети": "Online",
    "Был(а) недавно": "Last seen recently",
    "печатает...": "typing...",
    "непрочитанных сообщений": "unread messages"
  });
  Object.assign(translations.es, {
    "В сети": "En línea",
    "Был(а) недавно": "Visto recientemente",
    "печатает...": "escribiendo...",
    "непрочитанных сообщений": "mensajes sin leer"
  });
  Object.assign(translations.de, {
    "В сети": "Online",
    "Был(а) недавно": "Kürzlich gesehen",
    "печатает...": "schreibt...",
    "непрочитанных сообщений": "ungelesene Nachrichten"
  });
  Object.assign(translations.fr, {
    "В сети": "En ligne",
    "Был(а) недавно": "Vu récemment",
    "печатает...": "écrit...",
    "непрочитанных сообщений": "messages non lus"
  });
  Object.assign(translations.uk, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Даруйте зірки друзям і діліться гарним настроєм.",
    "Посмотреть доступные звёзды": "Переглянути доступні зірки",
    "Войдите в аккаунт, чтобы получать FloxStars": "Увійдіть в обліковий запис, щоб отримувати FloxStars",
    "Больше возможностей и персонализации для ваших чатов.": "Більше можливостей і персоналізації для ваших чатів.",
    "Статус подписки": "Статус підписки", "Подписка Flox Pro не активна": "Підписка Flox Pro неактивна",
    "Купить Flox Pro за 300 ⭐": "Придбати Flox Pro за 300 ⭐", "Фон аватарки": "Тло аватара",
    "Падающие снежинки на фоне чата": "Сніжинки, що падають на тлі чату",
    "Управляйте временными файлами и хранением медиа.": "Керуйте тимчасовими файлами та зберіганням медіа.",
    "Автоочищать временные файлы автоматически": "Автоматично очищати тимчасові файли",
    "Срок хранения медиа": "Термін зберігання медіа",
    "Введите уникальный username в строке поиска слева, чтобы начать личный чат.": "Введіть унікальний username у рядку пошуку ліворуч, щоб почати особистий чат.",
    "❄️ сообщения приходят в реальном времени": "❄️ повідомлення надходять у реальному часі",
    "Уже есть аккаунт? Войти": "Вже маєте обліковий запис? Увійти",
    "Нет аккаунта? Зарегистрироваться": "Не маєте облікового запису? Зареєструватися",
    "Не менее 8 символов": "Не менше 8 символів", "Необязательно": "Необов’язково",
    "Ежедневно": "Щодня", "Еженедельно": "Щотижня"
  });
  Object.assign(translations.en, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Give stars to friends and share the joy.",
    "Посмотреть доступные звёзды": "View available stars",
    "Войдите в аккаунт, чтобы получать FloxStars": "Sign in to earn FloxStars",
    "Больше возможностей и персонализации для ваших чатов.": "More features and personalization for your chats.",
    "Статус подписки": "Subscription status", "Подписка Flox Pro не активна": "Flox Pro subscription is inactive",
    "Купить Flox Pro за 300 ⭐": "Buy Flox Pro for 300 ⭐", "Фон аватарки": "Avatar background",
    "Управляйте временными файлами и хранением медиа.": "Manage temporary files and media storage.",
    "Очищать временные файлы автоматически": "Clean temporary files automatically",
    "Срок хранения медиа": "Media retention",
    "Введите уникальный username в строке поиска слева, чтобы начать личный чат.": "Enter a unique username in the search bar to start a private chat.",
    "❄️ сообщения приходят в реальном времени": "❄️ messages arrive in real time",
    "Уже есть аккаунт? Войти": "Already have an account? Sign in",
    "Нет аккаунта? Зарегистрироваться": "No account? Sign up",
    "Не менее 8 символов": "At least 8 characters", "Необязательно": "Optional",
    "Зимняя почта": "Winter mail", "Новый диалог": "New conversation", "Мой профиль": "My profile",
    "Фото будет видно собеседникам": "Your photo will be visible to chat partners",
    "Например, Саша": "For example, Alex", "Статус": "Status",
    "Без эмодзи": "No emoji", "Добавить историю": "Add a story",
    "Найдите пользователя по username": "Find a user by username",
    "Отправить сообщение": "Send message", "Отправить фото": "Send photo", "Открыть стикеры": "Open stickers",
    "Настройки сохранены": "Settings saved"
  });
  Object.assign(translations.es, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Regala estrellas a tus amigos y comparte alegría.",
    "Посмотреть доступные звёзды": "Ver estrellas disponibles",
    "Войдите в аккаунт, чтобы получать FloxStars": "Inicia sesión para obtener FloxStars",
    "Больше возможностей и персонализации для ваших чатов.": "Más funciones y personalización para tus chats.",
    "Статус подписки": "Estado de la suscripción", "Подписка Flox Pro не активна": "La suscripción Flox Pro no está activa",
    "Купить Flox Pro за 300 ⭐": "Comprar Flox Pro por 300 ⭐", "Фон аватарки": "Fondo del avatar",
    "Управляйте временными файлами и хранением медиа.": "Gestiona los archivos temporales y el almacenamiento.",
    "Очищать временные файлы автоматически": "Limpiar archivos temporales automáticamente",
    "Срок хранения медиа": "Conservación de archivos",
    "Введите уникальный username в строке поиска слева, чтобы начать личный чат.": "Introduce un nombre de usuario único en la búsqueda para iniciar un chat privado.",
    "❄️ сообщения приходят в реальном времени": "❄️ los mensajes llegan en tiempo real",
    "Уже есть аккаунт? Войти": "¿Ya tienes una cuenta? Inicia sesión",
    "Нет аккаунта? Зарегистрироваться": "¿No tienes cuenta? Regístrate",
    "Не менее 8 символов": "Al menos 8 caracteres", "Необязательно": "Opcional",
    "Зимняя почта": "Correo de invierno", "Новый диалог": "Nueva conversación", "Мой профиль": "Mi perfil",
    "Фото будет видно собеседникам": "Tu foto será visible para tus contactos",
    "Например, Саша": "Por ejemplo, Alex", "Статус": "Estado",
    "Без эмодзи": "Sin emoji", "Найдите пользователя по username": "Busca un usuario por nombre",
    "Отправить сообщение": "Enviar mensaje", "Отправить фото": "Enviar foto", "Открыть стикеры": "Abrir stickers"
  });
  Object.assign(translations.de, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Verschenke Sterne an Freunde und teile gute Laune.",
    "Посмотреть доступные звёзды": "Verfügbare Sterne ansehen",
    "Войдите в аккаунт, чтобы получать FloxStars": "Melde dich an, um FloxStars zu erhalten",
    "Больше возможностей и персонализации для ваших чатов.": "Mehr Funktionen und Personalisierung für deine Chats.",
    "Статус подписки": "Abonnementstatus", "Подписка Flox Pro не активна": "Flox-Pro-Abo ist nicht aktiv",
    "Купить Flox Pro за 300 ⭐": "Flox Pro für 300 ⭐ kaufen", "Фон аватарки": "Avatar-Hintergrund",
    "Управляйте временными файлами и хранением медиа.": "Verwalte temporäre Dateien und Medienspeicher.",
    "Очищать временные файлы автоматически": "Temporäre Dateien automatisch löschen",
    "Срок хранения медиа": "Medienspeicherdauer",
    "Введите уникальный username в строке поиска слева, чтобы начать личный чат.": "Gib einen eindeutigen Benutzernamen in die Suche ein, um einen privaten Chat zu beginnen.",
    "❄️ сообщения приходят в реальном времени": "❄️ Nachrichten kommen in Echtzeit an",
    "Уже есть аккаунт? Войти": "Du hast schon ein Konto? Anmelden",
    "Нет аккаунта? Зарегистрироваться": "Noch kein Konto? Registrieren",
    "Не менее 8 символов": "Mindestens 8 Zeichen", "Необязательно": "Optional",
    "Зимняя почта": "Winterpost", "Новый диалог": "Neuer Chat", "Мой профиль": "Mein Profil",
    "Фото будет видно собеседникам": "Dein Foto ist für Chatpartner sichtbar",
    "Например, Саша": "Zum Beispiel Alex", "Статус": "Status",
    "Без эмодзи": "Kein Emoji", "Найдите пользователя по username": "Finde Nutzer über den Benutzernamen",
    "Отправить сообщение": "Nachricht senden", "Отправить фото": "Foto senden", "Открыть стикеры": "Sticker öffnen"
  });
  Object.assign(translations.fr, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Offrez des étoiles à vos amis et partagez votre bonne humeur.",
    "Посмотреть доступные звёзды": "Voir les étoiles disponibles",
    "Войдите в аккаунт, чтобы получать FloxStars": "Connectez-vous pour obtenir des FloxStars",
    "Больше возможностей и персонализации для ваших чатов.": "Plus de fonctionnalités et de personnalisation pour vos discussions.",
    "Статус подписки": "État de l’abonnement", "Подписка Flox Pro не активна": "L’abonnement Flox Pro est inactif",
    "Купить Flox Pro за 300 ⭐": "Acheter Flox Pro pour 300 ⭐", "Фон аватарки": "Arrière-plan de l’avatar",
    "Управляйте временными файлами и хранением медиа.": "Gérez les fichiers temporaires et le stockage des médias.",
    "Очищать временные файлы автоматически": "Nettoyer automatiquement les fichiers temporaires",
    "Срок хранения медиа": "Durée de conservation des médias",
    "Введите уникальный username в строке поиска слева, чтобы начать личный чат.": "Saisissez un nom d’utilisateur unique dans la recherche pour démarrer une discussion privée.",
    "❄️ сообщения приходят в реальном времени": "❄️ les messages arrivent en temps réel",
    "Уже есть аккаунт? Войти": "Vous avez déjà un compte ? Connexion",
    "Нет аккаунта? Зарегистрироваться": "Pas de compte ? Inscription",
    "Не менее 8 символов": "8 caractères minimum", "Необязательно": "Facultatif",
    "Зимняя почта": "Courrier d’hiver", "Новый диалог": "Nouvelle discussion", "Мой профиль": "Mon profil",
    "Фото будет видно собеседникам": "Votre photo sera visible par vos contacts",
    "Например, Саша": "Par exemple, Alex", "Статус": "Statut",
    "Без эмодзи": "Sans emoji", "Найдите пользователя по username": "Rechercher un utilisateur par nom",
    "Отправить сообщение": "Envoyer le message", "Отправить фото": "Envoyer une photo", "Открыть стикеры": "Ouvrir les stickers"
  });
  Object.assign(translations.uk, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Даруйте зірки друзям і діліться гарним настроєм.",
    "Посмотреть доступные звёзды": "Переглянути доступні зірки",
    "Больше возможностей и персонализации для ваших чатов.": "Більше можливостей і персоналізації для ваших чатів.",
    "Статус подписки": "Статус підписки", "Подписка Flox Pro не активна": "Підписка Flox Pro неактивна",
    "Купить Flox Pro за 300 ⭐": "Придбати Flox Pro за 300 ⭐", "Фон аватарки": "Тло аватара",
    "Управляйте временными файлами и хранением медиа.": "Керуйте тимчасовими файлами та зберіганням медіа.",
    "Цвет исходящих сообщений и его яркость · сохраняется в аккаунте": "Колір вихідних повідомлень і його яскравість · зберігається в обліковому записі",
    "Цвет входящих сообщений и его яркость · сохраняется в аккаунте": "Колір вхідних повідомлень і його яскравість · зберігається в обліковому записі",
    "Темнее": "Темніше", "Светлее": "Світліше", "Тёмный": "Темний", "Оранжевый": "Помаранчевий",
    "Зелёный": "Зелений", "Синий": "Синій", "Фиолетовый": "Фіолетовий", "Серый": "Сірий",
    "Белый": "Білий", "Голубой": "Блакитний", "Розовый": "Рожевий",
    "1 неделя": "1 тиждень", "1 месяц": "1 місяць", "Всегда": "Завжди",
    "Flox Pro активен до": "Flox Pro активний до", "Flox Pro уже активен": "Flox Pro вже активний",
    "Изменения профиля будут видны в поиске и чатах.": "Зміни профілю будуть видимі в пошуку та чатах.",
    "Создайте аккаунт, чтобы найти друзей и общаться в реальном времени.": "Створіть обліковий запис, щоб знаходити друзів і спілкуватися в реальному часі.",
    "Войдите, чтобы продолжить переписку.": "Увійдіть, щоб продовжити листування.",
    "Вы вошли в аккаунт": "Ви увійшли в обліковий запис", "Аккаунт создан": "Обліковий запис створено",
    "Подарков пока нет": "Подарунків поки немає", "Активных историй пока нет": "Активних історій поки немає",
    "Чаты не найдены": "Чатів не знайдено", "Начните переписку": "Почніть листування", "Показать": "Показати", "Скрыть": "Приховати",
    "Ваш баланс": "Ваш баланс", "📷 Фото": "📷 Фото", "🎁 Подарок": "🎁 Подарунок",
    "Официальный аккаунт Floxgram": "Офіційний обліковий запис Floxgram",
    "Играть в Сапёра": "Грати в Сапера",
    "Войдите в аккаунт, чтобы сохранить цвета сообщений": "Увійдіть в обліковий запис, щоб зберегти кольори повідомлень",
    "Цвета сообщений сохранены": "Кольори повідомлень збережено", "Настройки чатов сброшены": "Налаштування чатів скинуто"
  });
  Object.assign(translations.en, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Give stars to friends and share the joy.",
    "Посмотреть доступные звёзды": "View available stars", "Больше возможностей и персонализации для ваших чатов.": "More features and personalization for your chats.",
    "Статус подписки": "Subscription status", "Подписка Flox Pro не активна": "Flox Pro subscription is inactive",
    "Купить Flox Pro за 300 ⭐": "Buy Flox Pro for 300 ⭐", "Фон аватарки": "Avatar background",
    "Управляйте временными файлами и хранением медиа.": "Manage temporary files and media storage.",
    "Цвет исходящих сообщений и его яркость · сохраняется в аккаунте": "Outgoing message color and brightness · saved to your account",
    "Цвет входящих сообщений и его яркость · сохраняется в аккаунте": "Incoming message color and brightness · saved to your account",
    "Темнее": "Darker", "Светлее": "Lighter", "Тёмный": "Dark", "Оранжевый": "Orange", "Зелёный": "Green",
    "Синий": "Blue", "Фиолетовый": "Purple", "Серый": "Gray", "Белый": "White", "Голубой": "Sky blue", "Розовый": "Pink",
    "1 неделя": "1 week", "1 месяц": "1 month", "Всегда": "Always", "ежедневно": "daily", "еженедельно": "weekly",
    "Flox Pro активен до": "Flox Pro active until", "Flox Pro уже активен": "Flox Pro is already active",
    "Изменения профиля будут видны в поиске и чатах.": "Profile changes will appear in search and chats.",
    "Создайте аккаунт, чтобы найти друзей и общаться в реальном времени.": "Create an account to find friends and chat in real time.",
    "Войдите, чтобы продолжить переписку.": "Sign in to continue chatting.",
    "Вы вошли в аккаунт": "You are signed in", "Аккаунт создан": "Account created",
    "Подарков пока нет": "No gifts yet", "Активных историй пока нет": "No active stories yet",
    "Чаты не найдены": "No chats found", "Начните переписку": "Start chatting", "Показать": "Show", "Скрыть": "Hide",
    "Новый чат": "New chat", "Изменить профиль": "Edit profile", "Найти чат": "Find chat",
    "Удалить это сообщение у всех участников чата?": "Delete this message for everyone in the chat?",
    "Сбросить настройки чатов?": "Reset chat settings?", "Цвета сообщений сохранены": "Message colors saved",
    "Настройки чатов сброшены": "Chat settings reset", "Обои чата обновлены": "Chat wallpaper updated",
    "Фон аватарки обновлён": "Avatar background updated", "Доступно только для Flox Pro": "Available with Flox Pro only",
    "Ваш баланс": "Your balance", "📷 Фото": "📷 Photo", "🎁 Подарок": "🎁 Gift",
    "Официальный аккаунт Floxgram": "Official Floxgram account",
    "Играть в Сапёра": "Play Minesweeper",
    "Войдите в аккаунт, чтобы сохранить цвета сообщений": "Sign in to save message colors",
    "Подписка Flox Pro завершилась": "Flox Pro subscription has ended", "История истекла или фото недоступно": "Story expired or photo unavailable"
  });
  Object.assign(translations.es, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Regala estrellas a tus amigos y comparte alegría.",
    "Посмотреть доступные звёзды": "Ver estrellas disponibles", "Больше возможностей и персонализации для ваших чатов.": "Más funciones y personalización para tus chats.",
    "Статус подписки": "Estado de la suscripción", "Подписка Flox Pro не активна": "La suscripción Flox Pro no está activa",
    "Купить Flox Pro за 300 ⭐": "Comprar Flox Pro por 300 ⭐", "Фон аватарки": "Fondo del avatar",
    "Управляйте временными файлами и хранением медиа.": "Gestiona los archivos temporales y el almacenamiento.",
    "Темнее": "Más oscuro", "Светлее": "Más claro", "Тёмный": "Oscuro", "Оранжевый": "Naranja", "Зелёный": "Verde",
    "Синий": "Azul", "Фиолетовый": "Morado", "Серый": "Gris", "Белый": "Blanco", "Голубой": "Celeste", "Розовый": "Rosa",
    "1 неделя": "1 semana", "1 месяц": "1 mes", "Всегда": "Siempre", "ежедневно": "diariamente", "еженедельно": "semanalmente",
    "Flox Pro активен до": "Flox Pro activo hasta", "Flox Pro уже активен": "Flox Pro ya está activo",
    "Войдите, чтобы продолжить переписку.": "Inicia sesión para continuar el chat.",
    "Вы вошли в аккаунт": "Has iniciado sesión", "Аккаунт создан": "Cuenta creada",
    "Подарков пока нет": "Aún no hay regalos", "Активных историй пока нет": "No hay historias activas",
    "Чаты не найдены": "No se encontraron chats", "Начните переписку": "Empieza a chatear",
    "Показать": "Mostrar", "Скрыть": "Ocultar", "Новый чат": "Nuevo chat", "Изменить профиль": "Editar perfil",
    "Удалить это сообщение у всех участников чата?": "¿Eliminar este mensaje para todos los participantes?",
    "Сбросить настройки чатов?": "¿Restablecer los ajustes del chat?", "Цвета сообщений сохранены": "Colores de mensajes guardados",
    "Настройки чатов сброшены": "Ajustes del chat restablecidos", "Обои чата обновлены": "Fondo del chat actualizado",
    "Фон аватарки обновлён": "Fondo del avatar actualizado", "Доступно только для Flox Pro": "Solo disponible con Flox Pro",
    "Ваш баланс": "Tu saldo", "📷 Фото": "📷 Foto", "🎁 Подарок": "🎁 Regalo",
    "Официальный аккаунт Floxgram": "Cuenta oficial de Floxgram",
    "Играть в Сапёра": "Jugar al buscaminas",
    "Войдите в аккаунт, чтобы сохранить цвета сообщений": "Inicia sesión para guardar los colores de los mensajes",
    "Подписка Flox Pro завершилась": "La suscripción Flox Pro ha terminado", "История истекла или фото недоступно": "La historia ha caducado o la foto no está disponible"
  });
  Object.assign(translations.de, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Verschenke Sterne an Freunde und teile gute Laune.",
    "Посмотреть доступные звёзды": "Verfügbare Sterne ansehen", "Больше возможностей и персонализации для ваших чатов.": "Mehr Funktionen und Personalisierung für deine Chats.",
    "Статус подписки": "Abonnementstatus", "Подписка Flox Pro не активна": "Flox-Pro-Abo ist nicht aktiv",
    "Купить Flox Pro за 300 ⭐": "Flox Pro für 300 ⭐ kaufen", "Фон аватарки": "Avatar-Hintergrund",
    "Управляйте временными файлами и хранением медиа.": "Verwalte temporäre Dateien und Medienspeicher.",
    "Темнее": "Dunkler", "Светлее": "Heller", "Тёмный": "Dunkel", "Оранжевый": "Orange", "Зелёный": "Grün",
    "Синий": "Blau", "Фиолетовый": "Violett", "Серый": "Grau", "Белый": "Weiß", "Голубой": "Hellblau", "Розовый": "Rosa",
    "1 неделя": "1 Woche", "1 месяц": "1 Monat", "Всегда": "Immer", "ежедневно": "täglich", "еженедельно": "wöchentlich",
    "Flox Pro активен до": "Flox Pro aktiv bis", "Flox Pro уже активен": "Flox Pro ist bereits aktiv",
    "Войдите, чтобы продолжить переписку.": "Melde dich an, um weiterzuchatten.",
    "Вы вошли в аккаунт": "Du bist angemeldet", "Аккаунт создан": "Konto erstellt",
    "Подарков пока нет": "Noch keine Geschenke", "Активных историй пока нет": "Keine aktiven Stories",
    "Чаты не найдены": "Keine Chats gefunden", "Начните переписку": "Chat starten",
    "Показать": "Anzeigen", "Скрыть": "Ausblenden", "Новый чат": "Neuer Chat", "Изменить профиль": "Profil bearbeiten",
    "Удалить это сообщение у всех участников чата?": "Diese Nachricht für alle Chatteilnehmer löschen?",
    "Сбросить настройки чатов?": "Chat-Einstellungen zurücksetzen?", "Цвета сообщений сохранены": "Nachrichtenfarben gespeichert",
    "Настройки чатов сброшены": "Chat-Einstellungen zurückgesetzt", "Обои чата обновлены": "Chat-Hintergrund aktualisiert",
    "Фон аватарки обновлён": "Avatar-Hintergrund aktualisiert", "Доступно только для Flox Pro": "Nur mit Flox Pro verfügbar",
    "Ваш баланс": "Dein Guthaben", "📷 Фото": "📷 Foto", "🎁 Подарок": "🎁 Geschenk",
    "Официальный аккаунт Floxgram": "Offizielles Floxgram-Konto",
    "Играть в Сапёра": "Minesweeper spielen",
    "Войдите в аккаунт, чтобы сохранить цвета сообщений": "Melde dich an, um Nachrichtenfarben zu speichern",
    "Подписка Flox Pro завершилась": "Das Flox-Pro-Abo ist abgelaufen", "История истекла или фото недоступно": "Story abgelaufen oder Foto nicht verfügbar"
  });
  Object.assign(translations.fr, {
    "Дарите звёзды друзьям и делитесь хорошим настроением.": "Offrez des étoiles à vos amis et partagez votre bonne humeur.",
    "Посмотреть доступные звёзды": "Voir les étoiles disponibles", "Больше возможностей и персонализации для ваших чатов.": "Plus de fonctionnalités et de personnalisation pour vos discussions.",
    "Статус подписки": "État de l’abonnement", "Подписка Flox Pro не активна": "L’abonnement Flox Pro est inactif",
    "Купить Flox Pro за 300 ⭐": "Acheter Flox Pro pour 300 ⭐", "Фон аватарки": "Arrière-plan de l’avatar",
    "Управляйте временными файлами и хранением медиа.": "Gérez les fichiers temporaires et le stockage des médias.",
    "Темнее": "Plus sombre", "Светлее": "Plus clair", "Тёмный": "Sombre", "Оранжевый": "Orange", "Зелёный": "Vert",
    "Синий": "Bleu", "Фиолетовый": "Violet", "Серый": "Gris", "Белый": "Blanc", "Голубой": "Bleu ciel", "Розовый": "Rose",
    "1 неделя": "1 semaine", "1 месяц": "1 mois", "Всегда": "Toujours", "ежедневно": "quotidien", "еженедельно": "hebdomadaire",
    "Flox Pro активен до": "Flox Pro actif jusqu’au", "Flox Pro уже активен": "Flox Pro est déjà actif",
    "Войдите, чтобы продолжить переписку.": "Connectez-vous pour continuer la discussion.",
    "Вы вошли в аккаунт": "Vous êtes connecté", "Аккаунт создан": "Compte créé",
    "Подарков пока нет": "Aucun cadeau pour le moment", "Активных историй пока нет": "Aucune story active",
    "Чаты не найдены": "Aucune discussion trouvée", "Начните переписку": "Commencez à discuter",
    "Показать": "Afficher", "Скрыть": "Masquer", "Новый чат": "Nouvelle discussion", "Изменить профиль": "Modifier le profil",
    "Удалить это сообщение у всех участников чата?": "Supprimer ce message pour tous les participants ?",
    "Сбросить настройки чатов?": "Réinitialiser les paramètres des discussions ?", "Цвета сообщений сохранены": "Couleurs des messages enregistrées",
    "Настройки чатов сброшены": "Paramètres des discussions réinitialisés", "Обои чата обновлены": "Fond de discussion mis à jour",
    "Фон аватарки обновлён": "Arrière-plan de l’avatar mis à jour", "Доступно только для Flox Pro": "Disponible uniquement avec Flox Pro",
    "Ваш баланс": "Votre solde", "📷 Фото": "📷 Photo", "🎁 Подарок": "🎁 Cadeau",
    "Официальный аккаунт Floxgram": "Compte officiel Floxgram",
    "Играть в Сапёра": "Jouer au démineur",
    "Войдите в аккаунт, чтобы сохранить цвета сообщений": "Connectez-vous pour enregistrer les couleurs des messages",
    "Подписка Flox Pro завершилась": "L’abonnement Flox Pro a expiré", "История истекла или фото недоступно": "Story expirée ou photo indisponible"
  });
  Object.assign(translations.uk, {
    "Безопасность": "Безпека", "Конфиденциальность": "Конфіденційність",
    "Защитите аккаунт и управляйте доступом.": "Захистіть обліковий запис і керуйте доступом.",
    "Облачный пароль": "Хмарний пароль", "Дополнительная защита аккаунта": "Додатковий захист облікового запису",
    "Чёрный список": "Чорний список", "Заблокированные пользователи": "Заблоковані користувачі",
    "Устройства": "Пристрої", "Активные сеансы аккаунта": "Активні сеанси облікового запису",
    "Выберите, кому доступны ваши данные и действия.": "Виберіть, кому доступні ваші дані та дії.",
    "Номер телефона": "Номер телефону", "Время захода": "Час відвідування",
    "Фотографии профиля": "Фотографії профілю", "Пересылка сообщений": "Пересилання повідомлень",
    "Звонки": "Дзвінки", "Голосовые сообщения": "Голосові повідомлення", "День рождения": "День народження",
    "О себе": "Про себе", "Кто может видеть эту информацию?": "Хто може бачити цю інформацію?",
    "Все": "Усі", "Контакты": "Контакти", "Никто": "Ніхто",
    "Настройки сохранены": "Налаштування збережено",
    "Войдите в аккаунт, чтобы сохранить настройки конфиденциальности": "Увійдіть в обліковий запис, щоб зберегти налаштування конфіденційності"
  });
  Object.assign(translations.en, {
    "Безопасность": "Security", "Конфиденциальность": "Privacy",
    "Защитите аккаунт и управляйте доступом.": "Protect your account and manage access.",
    "Облачный пароль": "Cloud password", "Дополнительная защита аккаунта": "Additional account protection",
    "Чёрный список": "Blocked users", "Заблокированные пользователи": "Blocked users",
    "Устройства": "Devices", "Активные сеансы аккаунта": "Active account sessions",
    "Выберите, кому доступны ваши данные и действия.": "Choose who can see your information and activity.",
    "Номер телефона": "Phone number", "Время захода": "Last seen",
    "Фотографии профиля": "Profile photos", "Пересылка сообщений": "Forwarded messages",
    "Звонки": "Calls", "Голосовые сообщения": "Voice messages", "День рождения": "Birthday",
    "О себе": "About", "Кто может видеть эту информацию?": "Who can see this information?",
    "Все": "Everybody", "Контакты": "Contacts", "Никто": "Nobody",
    "Настройки сохранены": "Settings saved",
    "Войдите в аккаунт, чтобы сохранить настройки конфиденциальности": "Sign in to save privacy settings"
  });
  Object.assign(translations.es, {
    "Безопасность": "Seguridad", "Конфиденциальность": "Privacidad",
    "Защитите аккаунт и управляйте доступом.": "Protege tu cuenta y administra el acceso.",
    "Облачный пароль": "Contraseña en la nube", "Дополнительная защита аккаунта": "Protección adicional de la cuenta",
    "Чёрный список": "Lista de bloqueados", "Заблокированные пользователи": "Usuarios bloqueados",
    "Устройства": "Dispositivos", "Активные сеансы аккаунта": "Sesiones activas de la cuenta",
    "Выберите, кому доступны ваши данные и действия.": "Elige quién puede ver tu información y actividad.",
    "Номер телефона": "Número de teléfono", "Время захода": "Última conexión",
    "Фотографии профиля": "Fotos de perfil", "Пересылка сообщений": "Reenvío de mensajes",
    "Звонки": "Llamadas", "Голосовые сообщения": "Mensajes de voz", "День рождения": "Cumpleaños",
    "О себе": "Acerca de", "Кто может видеть эту информацию?": "¿Quién puede ver esta información?",
    "Все": "Todos", "Контакты": "Contactos", "Никто": "Nadie",
    "Настройки сохранены": "Ajustes guardados",
    "Войдите в аккаунт, чтобы сохранить настройки конфиденциальности": "Inicia sesión para guardar los ajustes de privacidad"
  });
  Object.assign(translations.de, {
    "Безопасность": "Sicherheit", "Конфиденциальность": "Datenschutz",
    "Защитите аккаунт и управляйте доступом.": "Schütze dein Konto und verwalte den Zugriff.",
    "Облачный пароль": "Cloud-Passwort", "Дополнительная защита аккаунта": "Zusätzlicher Kontoschutz",
    "Чёрный список": "Blockierte Nutzer", "Заблокированные пользователи": "Blockierte Nutzer",
    "Устройства": "Geräte", "Активные сеансы аккаунта": "Aktive Kontositzungen",
    "Выберите, кому доступны ваши данные и действия.": "Wähle, wer deine Daten und Aktivitäten sehen kann.",
    "Номер телефона": "Telefonnummer", "Время захода": "Zuletzt gesehen",
    "Фотографии профиля": "Profilfotos", "Пересылка сообщений": "Weiterleiten von Nachrichten",
    "Звонки": "Anrufe", "Голосовые сообщения": "Sprachnachrichten", "День рождения": "Geburtstag",
    "О себе": "Über mich", "Кто может видеть эту информацию?": "Wer kann diese Informationen sehen?",
    "Все": "Alle", "Контакты": "Kontakte", "Никто": "Niemand",
    "Настройки сохранены": "Einstellungen gespeichert",
    "Войдите в аккаунт, чтобы сохранить настройки конфиденциальности": "Melde dich an, um Datenschutzeinstellungen zu speichern"
  });
  Object.assign(translations.fr, {
    "Безопасность": "Sécurité", "Конфиденциальность": "Confidentialité",
    "Защитите аккаунт и управляйте доступом.": "Protégez votre compte et gérez les accès.",
    "Облачный пароль": "Mot de passe cloud", "Дополнительная защита аккаунта": "Protection supplémentaire du compte",
    "Чёрный список": "Liste des utilisateurs bloqués", "Заблокированные пользователи": "Utilisateurs bloqués",
    "Устройства": "Appareils", "Активные сеансы аккаунта": "Sessions actives du compte",
    "Выберите, кому доступны ваши данные и действия.": "Choisissez qui peut voir vos informations et votre activité.",
    "Номер телефона": "Numéro de téléphone", "Время захода": "Dernière connexion",
    "Фотографии профиля": "Photos de profil", "Пересылка сообщений": "Transfert des messages",
    "Звонки": "Appels", "Голосовые сообщения": "Messages vocaux", "День рождения": "Anniversaire",
    "О себе": "À propos", "Кто может видеть эту информацию?": "Qui peut voir ces informations ?",
    "Все": "Tout le monde", "Контакты": "Contacts", "Никто": "Personne",
    "Настройки сохранены": "Paramètres enregistrés",
    "Войдите в аккаунт, чтобы сохранить настройки конфиденциальности": "Connectez-vous pour enregistrer les paramètres de confidentialité"
  });
  const avatarFrameTranslations = {
    uk: {
      "Рамки аватарки": "Рамки аватара", "Праздничные детали вокруг фото": "Святкові деталі навколо фото",
      "Без рамки": "Без рамки", "Зимняя": "Зимова", "Котики": "Котики", "Леденцы": "Льодяники",
      "Гирлянда": "Гірлянда", "Снежинки": "Сніжинки", "Рамка аватарки обновлена": "Рамку аватара оновлено"
    },
    en: {
      "Рамки аватарки": "Avatar frames", "Праздничные детали вокруг фото": "Festive decorations around your photo",
      "Без рамки": "No frame", "Зимняя": "Winter", "Котики": "Cats", "Леденцы": "Candy",
      "Гирлянда": "Garland", "Снежинки": "Snowflakes", "Рамка аватарки обновлена": "Avatar frame updated"
    },
    es: {
      "Рамки аватарки": "Marcos de avatar", "Праздничные детали вокруг фото": "Detalles festivos alrededor de tu foto",
      "Без рамки": "Sin marco", "Зимняя": "Invernal", "Котики": "Gatos", "Леденцы": "Caramelos",
      "Гирлянда": "Guirnalda", "Снежинки": "Copos de nieve", "Рамка аватарки обновлена": "Marco de avatar actualizado"
    },
    de: {
      "Рамки аватарки": "Avatar-Rahmen", "Праздничные детали вокруг фото": "Festliche Details um dein Foto",
      "Без рамки": "Kein Rahmen", "Зимняя": "Winter", "Котики": "Katzen", "Леденцы": "Bonbons",
      "Гирлянда": "Girlande", "Снежинки": "Schneeflocken", "Рамка аватарки обновлена": "Avatar-Rahmen aktualisiert"
    },
    fr: {
      "Рамки аватарки": "Cadres d’avatar", "Праздничные детали вокруг фото": "Décorations festives autour de votre photo",
      "Без рамки": "Sans cadre", "Зимняя": "Hiver", "Котики": "Chats", "Леденцы": "Bonbons",
      "Гирлянда": "Guirlande", "Снежинки": "Flocons", "Рамка аватарки обновлена": "Cadre d’avatar mis à jour"
    }
  };
  for (const [language, entries] of Object.entries(avatarFrameTranslations)) {
    Object.assign(translations[language], entries);
  }
  const featureTranslations = {
    uk: {
      "Ежедневные задания": "Щоденні завдання", "Новые задания появляются каждые 12 часов.": "Нові завдання з’являються кожні 12 годин.",
      "Отправь 3 сообщения": "Надішли 3 повідомлення", "Поставь 2 реакции": "Постав 2 реакції", "Открой профиль друга": "Відкрий профіль друга",
      "Изменить профиль": "Змінити профіль", "Выйти из аккаунта": "Вийти з облікового запису", "Выйти": "Вийти",
      "Защищённое HTTPS-соединение": "Захищене HTTPS-з’єднання", "Соединение не использует HTTPS": "З’єднання не використовує HTTPS",
      "Пароль хранится в виде криптографического хеша · E2E-шифрование не используется": "Пароль зберігається як криптографічний хеш · E2E-шифрування не використовується",
      "О себе": "Про себе", "Расскажите немного о себе": "Розкажіть трохи про себе", "дней подряд": "днів поспіль",
      "Задание выполнено": "Завдання виконано", "Обновление": "Оновлення", "Войдите в аккаунт, чтобы увидеть задания": "Увійдіть, щоб побачити завдання",
      "Выйти из аккаунта?": "Вийти з облікового запису?"
    },
    en: {
      "Ежедневные задания": "Daily tasks", "Новые задания появляются каждые 12 часов.": "New tasks arrive every 12 hours.",
      "Отправь 3 сообщения": "Send 3 messages", "Поставь 2 реакции": "Add 2 reactions", "Открой профиль друга": "Visit a friend's profile",
      "Изменить профиль": "Edit profile", "Выйти из аккаунта": "Sign out", "Выйти": "Sign out",
      "Защищённое HTTPS-соединение": "Secure HTTPS connection", "Соединение не использует HTTPS": "Connection is not using HTTPS",
      "Пароль хранится в виде криптографического хеша · E2E-шифрование не используется": "Your password is stored as a cryptographic hash · E2E encryption is not used",
      "О себе": "About", "Расскажите немного о себе": "Tell others about yourself", "дней подряд": "day streak",
      "Задание выполнено": "Task completed", "Обновление": "Refreshes", "Войдите в аккаунт, чтобы увидеть задания": "Sign in to view tasks",
      "Выйти из аккаунта?": "Sign out of your account?"
    },
    es: {
      "Ежедневные задания": "Tareas diarias", "Новые задания появляются каждые 12 часов.": "Hay tareas nuevas cada 12 horas.",
      "Отправь 3 сообщения": "Envía 3 mensajes", "Поставь 2 реакции": "Añade 2 reacciones", "Открой профиль друга": "Visita el perfil de un amigo",
      "Изменить профиль": "Editar perfil", "Выйти из аккаунта": "Cerrar sesión", "Выйти": "Salir",
      "Защищённое HTTPS-соединение": "Conexión HTTPS segura", "Соединение не использует HTTPS": "La conexión no usa HTTPS",
      "Пароль хранится в виде криптографического хеша · E2E-шифрование не используется": "La contraseña se guarda como hash criptográfico · No se usa cifrado E2E",
      "О себе": "Acerca de", "Расскажите немного о себе": "Cuéntales algo sobre ti", "дней подряд": "días seguidos",
      "Задание выполнено": "Tarea completada", "Обновление": "Se renueva", "Войдите в аккаунт, чтобы увидеть задания": "Inicia sesión para ver las tareas",
      "Выйти из аккаунта?": "¿Cerrar sesión?"
    },
    de: {
      "Ежедневные задания": "Tägliche Aufgaben", "Новые задания появляются каждые 12 часов.": "Alle 12 Stunden gibt es neue Aufgaben.",
      "Отправь 3 сообщения": "Sende 3 Nachrichten", "Поставь 2 реакции": "Vergib 2 Reaktionen", "Открой профиль друга": "Besuche das Profil eines Freundes",
      "Изменить профиль": "Profil bearbeiten", "Выйти из аккаунта": "Abmelden", "Выйти": "Abmelden",
      "Защищённое HTTPS-соединение": "Sichere HTTPS-Verbindung", "Соединение не использует HTTPS": "Die Verbindung verwendet kein HTTPS",
      "Пароль хранится в виде криптографического хеша · E2E-шифрование не используется": "Das Passwort wird kryptografisch gehasht · E2E-Verschlüsselung wird nicht verwendet",
      "О себе": "Über mich", "Расскажите немного о себе": "Erzähl etwas über dich", "дней подряд": "Tage in Folge",
      "Задание выполнено": "Aufgabe abgeschlossen", "Обновление": "Erneuert sich", "Войдите в аккаунт, чтобы увидеть задания": "Melde dich an, um Aufgaben zu sehen",
      "Выйти из аккаунта?": "Möchtest du dich abmelden?"
    },
    fr: {
      "Ежедневные задания": "Missions quotidiennes", "Новые задания появляются каждые 12 часов.": "De nouvelles missions arrivent toutes les 12 heures.",
      "Отправь 3 сообщения": "Envoyer 3 messages", "Поставь 2 реакции": "Ajouter 2 réactions", "Открой профиль друга": "Visiter le profil d’un ami",
      "Изменить профиль": "Modifier le profil", "Выйти из аккаунта": "Se déconnecter", "Выйти": "Quitter",
      "Защищённое HTTPS-соединение": "Connexion HTTPS sécurisée", "Соединение не использует HTTPS": "La connexion n’utilise pas HTTPS",
      "Пароль хранится в виде криптографического хеша · E2E-шифрование не используется": "Le mot de passe est haché cryptographiquement · Le chiffrement E2E n’est pas utilisé",
      "О себе": "À propos", "Расскажите немного о себе": "Parlez un peu de vous", "дней подряд": "jours d’affilée",
      "Задание выполнено": "Mission terminée", "Обновление": "Renouvellement", "Войдите в аккаунт, чтобы увидеть задания": "Connectez-vous pour voir les missions",
      "Выйти из аккаунта?": "Se déconnecter du compte ?"
    }
  };
  for (const [language, entries] of Object.entries(featureTranslations)) {
    Object.assign(translations[language], entries);
  }
  const settingsTranslations = {
    uk: {
      "Быстрый переход по настройкам": "Швидкий перехід до налаштувань",
      "Виртуальный огонёк": "Віртуальний вогник", "Дни активности подряд в вашем профиле": "Дні активності поспіль у вашому профілі",
      "Открыть профиль": "Відкрити профіль", "Безопасность": "Безпека", "Оформление": "Оформлення",
      "Шифрование переписки": "Шифрування листування",
      "Сквозное шифрование E2E не используется; HTTPS защищает данные при передаче.": "Наскрізне шифрування E2E не використовується; HTTPS захищає дані під час передавання.",
      "Не удалось загрузить ежедневные задания": "Не вдалося завантажити щоденні завдання", "Повторить": "Повторити"
    },
    en: {
      "Быстрый переход по настройкам": "Settings shortcuts",
      "Виртуальный огонёк": "Activity streak", "Дни активности подряд в вашем профиле": "Consecutive active days on your profile",
      "Открыть профиль": "Open profile", "Безопасность": "Security", "Оформление": "Appearance",
      "Шифрование переписки": "Message encryption",
      "Сквозное шифрование E2E не используется; HTTPS защищает данные при передаче.": "End-to-end encryption is not enabled; HTTPS protects data in transit.",
      "Не удалось загрузить ежедневные задания": "Couldn't load daily tasks", "Повторить": "Retry"
    },
    es: {
      "Быстрый переход по настройкам": "Accesos rápidos a ajustes",
      "Виртуальный огонёк": "Racha de actividad", "Дни активности подряд в вашем профиле": "Días consecutivos de actividad en tu perfil",
      "Открыть профиль": "Abrir perfil", "Безопасность": "Seguridad", "Оформление": "Apariencia",
      "Шифрование переписки": "Cifrado de mensajes",
      "Сквозное шифрование E2E не используется; HTTPS защищает данные при передаче.": "El cifrado de extremo a extremo no está habilitado; HTTPS protege los datos durante la transmisión.",
      "Не удалось загрузить ежедневные задания": "No se pudieron cargar las tareas", "Повторить": "Reintentar"
    },
    de: {
      "Быстрый переход по настройкам": "Schnellzugriff auf Einstellungen",
      "Виртуальный огонёк": "Aktivitätsserie", "Дни активности подряд в вашем профиле": "Aufeinanderfolgende aktive Tage in deinem Profil",
      "Открыть профиль": "Profil öffnen", "Безопасность": "Sicherheit", "Оформление": "Darstellung",
      "Шифрование переписки": "Nachrichtenverschlüsselung",
      "Сквозное шифрование E2E не используется; HTTPS защищает данные при передаче.": "Ende-zu-Ende-Verschlüsselung ist nicht aktiviert; HTTPS schützt Daten bei der Übertragung.",
      "Не удалось загрузить ежедневные задания": "Aufgaben konnten nicht geladen werden", "Повторить": "Erneut versuchen"
    },
    fr: {
      "Быстрый переход по настройкам": "Raccourcis des paramètres",
      "Виртуальный огонёк": "Série d’activité", "Дни активности подряд в вашем профиле": "Jours d’activité consécutifs sur votre profil",
      "Открыть профиль": "Ouvrir le profil", "Безопасность": "Sécurité", "Оформление": "Apparence",
      "Шифрование переписки": "Chiffrement des messages",
      "Сквозное шифрование E2E не используется; HTTPS защищает данные при передаче.": "Le chiffrement de bout en bout n’est pas activé ; HTTPS protège les données pendant leur transfert.",
      "Не удалось загрузить ежедневные задания": "Impossible de charger les missions", "Повторить": "Réessayer"
    }
  };
  for (const [language, entries] of Object.entries(settingsTranslations)) {
    Object.assign(translations[language], entries);
  }
  const localeByLanguage = { ru: "ru-RU", uk: "uk-UA", en: "en", es: "es", de: "de", fr: "fr" };
  const chatCountForms = {
    ru: { one: "чат", few: "чата", many: "чатов", other: "чатов" },
    uk: { one: "чат", few: "чати", many: "чатів", other: "чатів" },
    en: { one: "chat", other: "chats" },
    es: { one: "chat", other: "chats" },
    de: { one: "Chat", other: "Chats" },
    fr: { one: "discussion", other: "discussions" }
  };
  const elements = {
    chatList: document.getElementById("chatList"),
    chatCount: document.getElementById("chatCount"),
    messages: document.getElementById("messages"),
    pinnedMessages: document.getElementById("pinnedMessages"),
    overlay: document.getElementById("setupOverlay"),
    setupForm: document.getElementById("setupForm"),
    search: document.getElementById("search"),
    searchResults: document.getElementById("searchResults"),
    toast: document.getElementById("toast"),
    fileInput: document.getElementById("avatarFile"),
    storyFileInput: document.getElementById("storyFileInput"),
    storiesStrip: document.getElementById("storiesStrip"),
    imageInput: document.getElementById("imageInput"),
    imageButton: document.getElementById("imageButton"),
    stickerPanel: document.getElementById("stickerPanel"),
    giftPanel: document.getElementById("giftPanel"),
    giftDetailOverlay: document.getElementById("giftDetailOverlay"),
    messageInput: document.getElementById("messageInput"),
    forwardOverlay: document.getElementById("forwardOverlay"),
    forwardSearch: document.getElementById("forwardSearch"),
    forwardTargets: document.getElementById("forwardTargets")
  };
  const appShell = document.querySelector(".app-shell");
  let user = null;
  let privacySettings = { ...defaultPrivacySettings };
  let privacySettingsLoaded = false;
  let privacySettingsSaving = false;
  let selectedPrivacySetting = null;
  let chats = [];
  let storyGroups = [];
  let storyViewerUserId = null;
  let storyViewerIndex = 0;
  let selectedConversationId = null;
  let selectedPeer = null;
  let socket = null;
  let reconnectDelay = 1000;
  let reconnectTimer = null;
  let toastTimer = null;
  let searchTimer = null;
  let searchRequestId = 0;
  let avatarData = "";
  let authMode = "register";
  let editingProfile = false;
  let currentMessages = [];
  let currentPinnedMessages = [];
  let forwardingMessageId = null;
  let forwardSearchRequest = 0;
  let forwardPeopleById = new Map();
  let floxStarsBalance = "0";
  let giftDetailState = null;
  const giftTranslations = {
    uk: {
      "Подарок": "Подарунок", "Подарок для": "Подарунок для", "Сообщение к подарку": "Повідомлення до подарунка",
      "Например: «С наступающим!»": "Наприклад: «З прийдешнім!»", "Скрыть моё имя": "Приховати моє ім’я",
      "Посмотреть": "Переглянути", "Отправить подарок за": "Надіслати подарунок за",
      "Отправляем подарок…": "Надсилаємо подарунок…", "Недостаточно floxstars": "Недостатньо floxstars",
      "Анонимный подарок": "Анонімний подарунок", "Анонимный отправитель": "Анонімний відправник",
      "Вы подарили": "Ви подарували", "Вам подарили": "Вам подарували", "От": "Від",
      "Закрыть окно подарка": "Закрити вікно подарунка"
    },
    en: {
      "Подарок": "Gift", "Подарок для": "Gift for", "Сообщение к подарку": "Gift message",
      "Например: «С наступающим!»": "For example: “Happy New Year!”", "Скрыть моё имя": "Hide my name",
      "Посмотреть": "View", "Отправить подарок за": "Send gift for",
      "Отправляем подарок…": "Sending gift…", "Недостаточно floxstars": "Not enough floxstars",
      "Анонимный подарок": "Anonymous gift", "Анонимный отправитель": "Anonymous sender",
      "Вы подарили": "You sent a gift", "Вам подарили": "You received a gift", "От": "From",
      "Закрыть окно подарка": "Close gift window"
    },
    es: {
      "Подарок": "Regalo", "Подарок для": "Regalo para", "Сообщение к подарку": "Mensaje del regalo",
      "Например: «С наступающим!»": "Por ejemplo: «¡Feliz Año Nuevo!»", "Скрыть моё имя": "Ocultar mi nombre",
      "Посмотреть": "Ver", "Отправить подарок за": "Enviar regalo por",
      "Отправляем подарок…": "Enviando regalo…", "Недостаточно floxstars": "No tienes suficientes floxstars",
      "Анонимный подарок": "Regalo anónimo", "Анонимный отправитель": "Remitente anónimo",
      "Вы подарили": "Enviaste un regalo", "Вам подарили": "Recibiste un regalo", "От": "De",
      "Закрыть окно подарка": "Cerrar la ventana del regalo"
    },
    de: {
      "Подарок": "Geschenk", "Подарок для": "Geschenk für", "Сообщение к подарку": "Nachricht zum Geschenk",
      "Например: «С наступающим!»": "Zum Beispiel: „Frohes neues Jahr!“", "Скрыть моё имя": "Meinen Namen verbergen",
      "Посмотреть": "Ansehen", "Отправить подарок за": "Geschenk senden für",
      "Отправляем подарок…": "Geschenk wird gesendet…", "Недостаточно floxstars": "Nicht genug floxstars",
      "Анонимный подарок": "Anonymes Geschenk", "Анонимный отправитель": "Anonymer Absender",
      "Вы подарили": "Du hast ein Geschenk gesendet", "Вам подарили": "Du hast ein Geschenk erhalten", "От": "Von",
      "Закрыть окно подарка": "Geschenkfenster schließen"
    },
    fr: {
      "Подарок": "Cadeau", "Подарок для": "Cadeau pour", "Сообщение к подарку": "Message du cadeau",
      "Например: «С наступающим!»": "Par exemple : « Bonne année ! »", "Скрыть моё имя": "Masquer mon nom",
      "Посмотреть": "Voir", "Отправить подарок за": "Envoyer le cadeau pour",
      "Отправляем подарок…": "Envoi du cadeau…", "Недостаточно floxstars": "Pas assez de floxstars",
      "Анонимный подарок": "Cadeau anonyme", "Анонимный отправитель": "Expéditeur anonyme",
      "Вы подарили": "Vous avez offert un cadeau", "Вам подарили": "Vous avez reçu un cadeau", "От": "De",
      "Закрыть окно подарка": "Fermer la fenêtre du cadeau"
    }
  };
  for (const [language, entries] of Object.entries(giftTranslations)) {
    Object.assign(translations[language], entries);
  }
  let dailyClicksToday = 0;
  let dailyClickPending = false;
  let dailyTasks = [];
  let dailyTasksRefreshTimer = null;
  let dailyTasksExpiryTimer = null;
  let dailyTasksLoadPending = false;
  let dailyTasksLoading = false;
  let dailyTasksLoadError = "";
  let avatarBgPending = false;
  let avatarFramePending = false;
  let dailyClickRefreshTimer = null;
  let chatSettingsSaving = false;
  let typingTimer = null;
  let peerTypingTimer = null;
  let lastTypingSentAt = 0;
  let typingTargetId = null;
  let presenceRefreshTimer = null;
  const defaultSettings = {
    language: "ru",
    messageTextSize: 16,
    wallpaper: "mint",
    snowEnabled: false,
    msgColorOwn: "#4b8c68",
    msgColorOther: "#d9e2ec",
    msgBrightnessOwn: 100,
    msgBrightnessOther: 100,
    nameColor: "#88e0d0",
    theme: "dark",
    autoCleanup: true,
    cleanupFrequency: "weekly",
    mediaRetention: "month",
    cacheSize: 214
  };
  const wallpaperPresets = [
    { id: "winter-midnight", name: "Зимняя полночь", background: "radial-gradient(ellipse at 78% 14%, rgb(134 168 226 / 22%), transparent 34%), linear-gradient(145deg, #071225, #142542 58%, #203b58)" },
    { id: "starlight", name: "Звёздная ночь", background: "radial-gradient(1px 1px at 12% 20%, #fff 99%, transparent), radial-gradient(2px 2px at 75% 30%, #d9e7ff 99%, transparent), radial-gradient(1px 1px at 43% 68%, #fff 99%, transparent), radial-gradient(2px 2px at 88% 82%, #e9d5a8 99%, transparent), linear-gradient(145deg, #0b1028, #1b2850 58%, #303863)" },
    { id: "snowy-pines", name: "Снежный лес", background: "radial-gradient(ellipse at 50% 100%, rgb(140 190 204 / 23%), transparent 45%), linear-gradient(145deg, #142a31, #1d4145 55%, #486b67)" },
    { id: "aurora", name: "Северное сияние", background: "linear-gradient(135deg, #173b53, #446b84 48%, #9acbb9)" },
    { id: "blush", name: "Розовый закат", background: "linear-gradient(135deg, #a77189, #dfa89b 52%, #f0d7b4)" },
    { id: "ocean", name: "Океан", background: "linear-gradient(135deg, #123f5a, #207f8c 56%, #72c6c1)" },
    { id: "lavender", name: "Лаванда", background: "linear-gradient(135deg, #49496f, #8273a8 55%, #c3a9c5)" },
    { id: "night", name: "Полночь", background: "linear-gradient(135deg, #111827, #202a42 55%, #26384a)" },
    { id: "graphite", name: "Графит", background: "linear-gradient(135deg, #202329, #393d45 55%, #5b6065)" },
    { id: "forest", name: "Тёмный лес", background: "linear-gradient(135deg, #152f2b, #285449 55%, #4f7962)" },
    { id: "plum", name: "Слива", background: "linear-gradient(135deg, #30213e, #533657 55%, #86516c)" },
    { id: "cloud", name: "Облака", background: "linear-gradient(135deg, #e3eff4, #d5e2f0 55%, #b8d5d5)" },
    { id: "sand", name: "Песок", background: "linear-gradient(135deg, #f3e8d6, #e9d3b4 55%, #d8c6b0)" },
    { id: "mint", name: "Мята", background: "linear-gradient(135deg, #e4f3ed, #cce9df 55%, #b3d9d4)" },
    { id: "lilac", name: "Сирень", background: "linear-gradient(135deg, #eee9f6, #dfd6ed 55%, #d0c6e4)" },
    { id: "nebula", name: "Туманность", background: "linear-gradient(135deg, #201440, #683f94 52%, #d06da0)", proOnly: true },
    { id: "emerald-night", name: "Изумрудная ночь", background: "linear-gradient(135deg, #092b2b, #14665b 52%, #70b887)", proOnly: true },
    { id: "stardust", name: "Звёздная пыль", background: "linear-gradient(135deg, #172644, #536a9c 52%, #d0a8c8)", proOnly: true },
    { id: "solar", name: "Солнечный свет", background: "linear-gradient(135deg, #633c33, #c17a51 52%, #f1ce8b)", proOnly: true }
  ];
  let wallpaperImageUrl = "";
  let activeWallpaper = "mint";
  let systemThemeQuery = null;
  let currentLanguage = "ru";
  const originalTranslations = new WeakMap();

  function translateText(value) {
    return translations[currentLanguage]?.[value] || value;
  }

  function streakLabel(days) {
    const forms = {
      ru: { one: "день подряд", few: "дня подряд", many: "дней подряд", other: "дней подряд" },
      uk: { one: "день поспіль", few: "дні поспіль", many: "днів поспіль", other: "днів поспіль" },
      en: { one: "day streak", other: "days streak" },
      es: { one: "día seguido", other: "días seguidos" },
      de: { one: "Tag in Folge", other: "Tage in Folge" },
      fr: { one: "jour d’affilée", other: "jours d’affilée" }
    };
    const plural = new Intl.PluralRules(localeByLanguage[appSettings.language]).select(days);
    return forms[appSettings.language][plural] || forms[appSettings.language].other;
  }

  function validatePrivacySettings(settings) {
    if (!settings || typeof settings !== "object") return false;
    return Object.keys(privacySettingDefinitions).every(setting =>
      Object.hasOwn(settings, setting) && Object.hasOwn(privacyVisibilityLabels, settings[setting])
    );
  }

  function renderPrivacySettings() {
    document.querySelectorAll("[data-privacy-summary]").forEach(summary => {
      const setting = summary.dataset.privacySummary;
      summary.textContent = privacyVisibilityLabels[privacySettings[setting]] || privacyVisibilityLabels.everyone;
    });
    document.querySelectorAll("[data-privacy-value]").forEach(choice => {
      choice.setAttribute("aria-checked", String(choice.dataset.privacyValue === privacySettings[selectedPrivacySetting]));
      choice.disabled = !user || !privacySettingsLoaded || privacySettingsSaving;
    });
  }
  renderPrivacySettings();

  let privacySettingsLoadRequest = null;

  function loadPrivacySettings() {
    if (!user) return Promise.resolve();
    const accountId = String(user.id);
    if (privacySettingsLoadRequest?.accountId === accountId) return privacySettingsLoadRequest.promise;
    privacySettingsLoaded = false;
    renderPrivacySettings();
    const promise = api("/api/me/privacy-settings").then(result => {
      if (!user || String(user.id) !== accountId) return;
      if (!validatePrivacySettings(result.privacySettings)) {
        throw new Error("Сервер вернул некорректные настройки конфиденциальности");
      }
      privacySettings = result.privacySettings;
      user.privacySettings = result.privacySettings;
      privacySettingsLoaded = true;
      renderPrivacySettings();
    }).finally(() => {
      if (privacySettingsLoadRequest?.promise === promise) privacySettingsLoadRequest = null;
    });
    privacySettingsLoadRequest = { accountId, promise };
    return promise;
  }

  async function savePrivacySetting(setting, visibility) {
    if (!user) {
      showToast("Войдите в аккаунт, чтобы сохранить настройки конфиденциальности");
      return;
    }
    if (!privacySettingsLoaded || privacySettingsSaving) return;
    const accountId = String(user.id);
    privacySettingsSaving = true;
    renderPrivacySettings();
    try {
      const result = await api("/api/me/privacy-settings", {
        method: "PUT",
        body: JSON.stringify({ setting, visibility })
      });
      if (!validatePrivacySettings(result.privacySettings)) {
        throw new Error("Сервер вернул некорректные настройки конфиденциальности");
      }
      if (!user || String(user.id) !== accountId) return;
      privacySettings = result.privacySettings;
      user.privacySettings = result.privacySettings;
      showToast("Настройки сохранены");
    } catch (error) {
      showToast(error.message);
    } finally {
      privacySettingsSaving = false;
      renderPrivacySettings();
    }
  }

  function translateNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!originalTranslations.has(node)) originalTranslations.set(node, node.nodeValue);
      const original = originalTranslations.get(node);
      const leading = original.match(/^\s*/)[0];
      const trailing = original.match(/\s*$/)[0];
      const content = original.trim();
      const translated = translateText(content);
      if (translated !== content) node.nodeValue = `${leading}${translated}${trailing}`;
      else if (node.nodeValue !== original) node.nodeValue = original;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    for (const attribute of ["aria-label", "title", "placeholder"]) {
      if (!node.hasAttribute(attribute)) continue;
      let originals = originalTranslations.get(node);
      if (!originals) {
        originals = new Map();
        originalTranslations.set(node, originals);
      }
      const current = node.getAttribute(attribute);
      const previous = originals.get(attribute);
      const source = previous && current === previous.translated ? previous.source : current;
      const translated = translateText(source);
      originals.set(attribute, { source, translated });
      if (current !== translated) node.setAttribute(attribute, translated);
    }
    node.childNodes.forEach(translateNode);
  }

  function applyLanguage() {
    if (!supportedLanguages.includes(appSettings.language)) appSettings.language = "ru";
    currentLanguage = appSettings.language;
    document.documentElement.lang = appSettings.language;
    document.getElementById("languageSelect").value = appSettings.language;
    translateNode(document.body);
  }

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

  function collectibleUsernames(person) {
    const value = person?.collectibleUsernames ?? person?.collectible_usernames;
    const names = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
    return names
      .map(name => String(name).trim().replace(/^@/, "").toLowerCase())
      .filter(name => /^[a-z0-9_]{3,24}$/.test(name))
      .filter((name, index, all) => all.indexOf(name) === index);
  }

  function isVerifiedAccount(person) {
    return person?.isVerified === true;
  }

  function isProUser(person = user) {
    return person?.isPro === true &&
      (!person.proExpiresAt || Date.parse(person.proExpiresAt) > Date.now());
  }

  function proBadgeMarkup(person) {
    return isProUser(person)
      ? '<span class="flox-pro-badge" title="Flox Pro" aria-label="Flox Pro">💎</span>'
      : "";
  }

  function formatProExpiration(dateValue) {
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(localeByLanguage[appSettings.language], { dateStyle: "long", timeStyle: "short" }).format(date);
  }

  function verifiedBadgeMarkup(person, interactive = false) {
    if (!isVerifiedAccount(person)) return "";
    const tag = interactive ? "button" : "span";
    const type = interactive ? ' type="button"' : "";
    return `<${tag} class="verified-badge"${type} data-verified="true" aria-label="${escapeHTML(translateText("Официальный аккаунт Floxgram"))}" title="${escapeHTML(translateText("Официальный аккаунт Floxgram"))}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 8.2 2.5 2.5L12 5.4"/></svg></${tag}>`;
  }

  function collectibleUsernamesMarkup(person) {
    return collectibleUsernames(person)
      .map(name => `<span class="collectible-username">@${escapeHTML(name)}</span>`)
      .join(", ");
  }

  function avatarMarkup(person, fallback = "❄️") {
    const photo = safeAvatar(person?.avatar);
    const initial = person?.firstName?.trim()?.[0];
    const content = photo
      ? `<img src="${photo}" alt="">`
      : `<span>${escapeHTML(initial || fallback)}</span>`;
    const background = isProUser(person) && avatarBackgrounds.has(person.avatarBg);
    const avatar = background
      ? `<span class="avatar-frame" data-avatar-bg="${person.avatarBg}"><span class="avatar-core">${content}</span></span>`
      : content;
    return isProUser(person) && avatarFrames.has(person.avatarFrame)
      ? `<span class="avatar-decoration" data-avatar-frame="${person.avatarFrame}">${avatar}</span>`
      : avatar;
  }

  function showToast(message) {
    elements.toast.textContent = translateText(message);
    elements.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2800);
  }

  function renderFloxStarsBalance() {
    document.getElementById("floxstarsBalance").textContent = `${translateText("Ваш баланс")} ${floxStarsBalance} ⭐️`;
    const balanceLabel = document.getElementById("giftPanelBalance");
    if (balanceLabel) balanceLabel.textContent = `${floxStarsBalance} ⭐`;
  }

  async function loadFloxStarsBalance() {
    const result = await api("/api/floxstars");
    if (!/^\d+$/.test(String(result.balance))) throw new Error("Сервер вернул некорректный баланс FloxStars");
    floxStarsBalance = String(result.balance);
    renderFloxStarsBalance();
  }

  function renderDailyClicks() {
    const button = document.getElementById("claimDailyClick");
    const status = document.getElementById("dailyClickStatus");
    button.disabled = !user || dailyClickPending || dailyClicksToday >= 100;
    status.textContent = !user
      ? "Войдите в аккаунт, чтобы получать FloxStars"
      : dailyClicksToday >= 100
        ? "Лимит кликов на сегодня исчерпан. Возвращайтесь завтра"
        : `Сегодня: ${dailyClicksToday} / 100 кликов · +10 ⭐ за каждый`;
  }

  async function loadDailyClicks() {
    const result = await api("/api/daily-clicks");
    if (!Number.isInteger(result.clicksToday) || result.clicksToday < 0 || result.clicksToday > 100) {
      throw new Error("Сервер вернул некорректный счётчик кликов");
    }
    dailyClicksToday = result.clicksToday;
    renderDailyClicks();
    clearTimeout(dailyClickRefreshTimer);
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Moscow",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23"
    }).formatToParts(now).reduce((values, part) => {
      if (part.type !== "literal") values[part.type] = Number(part.value);
      return values;
    }, {});
    const moscowTime = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    const moscowOffset = moscowTime - now.getTime();
    const nextMidnight = Date.UTC(parts.year, parts.month - 1, parts.day + 1) - moscowOffset;
    dailyClickRefreshTimer = setTimeout(() => {
      if (user) loadDailyClicks().catch(error => showToast(error.message));
    }, Math.max(1000, nextMidnight - now.getTime() + 1000));
  }

  async function claimDailyClick() {
    dailyClickPending = true;
    renderDailyClicks();
    try {
      const result = await api("/api/daily-clicks/claim", { method: "POST" });
      if (!Number.isInteger(result.clicksToday) || result.clicksToday < 0 || result.clicksToday > 100) {
        throw new Error("Сервер вернул некорректный счётчик кликов");
      }
      dailyClicksToday = result.clicksToday;
      if (result.claimed) {
        if (!/^\d+$/.test(String(result.balance))) throw new Error("Сервер вернул некорректный баланс FloxStars");
        floxStarsBalance = String(result.balance);
        renderFloxStarsBalance();
        showToast("Получено 10 FloxStars ⭐");
      } else {
        showToast("Лимит кликов на сегодня исчерпан. Возвращайтесь завтра");
      }
    } catch (error) {
      showToast(error.message);
    } finally {
      dailyClickPending = false;
      renderDailyClicks();
    }
  }

  const dailyTaskTitles = {
    messages: "Отправь 3 сообщения",
    reactions: "Поставь 2 реакции",
    profile_visit: "Открой профиль друга"
  };

  function renderDailyTasks() {
    const list = document.getElementById("dailyTasksList");
    const expiry = document.getElementById("dailyTasksExpiry");
    if (!user) {
      list.innerHTML = `<div class="daily-task"><span class="daily-task-title">${escapeHTML(translateText("Войдите в аккаунт, чтобы увидеть задания"))}</span></div>`;
      expiry.textContent = "";
      return;
    }
    if (dailyTasksLoading) {
      list.innerHTML = `<div class="daily-task"><span class="daily-task-title">${escapeHTML(translateText("Загружаем задания…"))}</span></div>`;
      expiry.textContent = "";
      return;
    }
    if (dailyTasksLoadError) {
      list.innerHTML = `<div class="daily-task-error">${escapeHTML(translateText("Не удалось загрузить ежедневные задания"))}<br><button class="daily-task-retry" type="button" data-retry-daily-tasks>${escapeHTML(translateText("Повторить"))}</button></div>`;
      expiry.textContent = "";
      return;
    }
    list.innerHTML = dailyTasks.map(task => {
      const title = dailyTaskTitles[task.taskId];
      if (!title) throw new Error(`Неизвестное ежедневное задание: ${task.taskId}`);
      const progress = task.completed
        ? translateText("Задание выполнено")
        : `${task.progress} / ${task.target}`;
      return `<div class="daily-task">
        <span class="daily-task-copy"><span class="daily-task-title">${escapeHTML(translateText(title))}</span><span class="daily-task-progress">${escapeHTML(progress)}</span></span>
        <span class="daily-task-reward">+${task.reward} ⭐</span>
      </div>`;
    }).join("") || '<div class="daily-task"><span class="daily-task-title">Нет активных заданий</span></div>';
    const nextExpiry = dailyTasks.map(task => Date.parse(task.expiresAt)).filter(Number.isFinite).sort((a, b) => a - b)[0];
    expiry.textContent = Number.isFinite(nextExpiry)
      ? `${translateText("Обновление")}: ${new Intl.DateTimeFormat(localeByLanguage[appSettings.language], { hour: "2-digit", minute: "2-digit" }).format(nextExpiry)}`
      : "";
  }

  async function loadDailyTasks() {
    if (!user || dailyTasksLoadPending) return;
    const accountId = String(user.id);
    dailyTasksLoadPending = true;
    dailyTasksLoading = true;
    dailyTasksLoadError = "";
    renderDailyTasks();
    try {
      const result = await api("/api/daily-tasks");
      if (!Array.isArray(result.tasks) || !/^\d+$/.test(String(result.balance))) {
        throw new Error("Сервер вернул некорректные ежедневные задания");
      }
      if (!user || String(user.id) !== accountId) return;
      const knownIds = new Set(["messages", "reactions", "profile_visit"]);
      result.tasks.forEach(task => {
        if (!knownIds.has(task.taskId) || !Number.isInteger(task.progress) || !Number.isInteger(task.target) ||
          task.progress < 0 || task.progress > task.target || typeof task.completed !== "boolean" ||
          !Number.isInteger(task.reward) || !Number.isFinite(Date.parse(task.expiresAt))) {
          throw new Error("Сервер вернул некорректное ежедневное задание");
        }
      });
      dailyTasks = result.tasks;
      floxStarsBalance = String(result.balance);
      renderFloxStarsBalance();
      renderDailyTasks();
      clearTimeout(dailyTasksExpiryTimer);
      const nextExpiry = Math.min(...dailyTasks.map(task => Date.parse(task.expiresAt)));
      if (Number.isFinite(nextExpiry)) {
        dailyTasksExpiryTimer = setTimeout(() => {
          if (user && String(user.id) === accountId) loadDailyTasks().catch(error => showToast(error.message));
        }, Math.max(1000, nextExpiry - Date.now() + 1000));
      }
    } catch (error) {
      if (user && String(user.id) === accountId) {
        dailyTasksLoadError = error.message;
        renderDailyTasks();
      }
      throw error;
    } finally {
      dailyTasksLoadPending = false;
      dailyTasksLoading = false;
      renderDailyTasks();
      if (user && String(user.id) !== accountId) refreshDailyTasksSoon();
    }
  }

  function refreshDailyTasksSoon() {
    clearTimeout(dailyTasksRefreshTimer);
    dailyTasksRefreshTimer = setTimeout(() => {
      loadDailyTasks().catch(error => showToast(error.message));
    }, 350);
  }

  function readSettings() {
    try {
      const parsed = JSON.parse(localStorage.getItem("floxgram-settings") || "{}");
      const saved = parsed && typeof parsed === "object" ? parsed : {};
      return {
        ...defaultSettings,
        ...saved,
        language: supportedLanguages.includes(saved.language) ? saved.language : defaultSettings.language,
        messageTextSize: Number.isInteger(saved.messageTextSize) && saved.messageTextSize >= 12 && saved.messageTextSize <= 30
          ? saved.messageTextSize : defaultSettings.messageTextSize,
        wallpaper: wallpaperPresets.some(item => item.id === saved.wallpaper) ? saved.wallpaper : defaultSettings.wallpaper,
        snowEnabled: typeof saved.snowEnabled === "boolean" ? saved.snowEnabled : defaultSettings.snowEnabled,
        msgColorOwn: messageColors.has(saved.msgColorOwn) ? saved.msgColorOwn : defaultSettings.msgColorOwn,
        msgColorOther: messageColors.has(saved.msgColorOther) ? saved.msgColorOther : defaultSettings.msgColorOther,
        msgBrightnessOwn: Number.isInteger(saved.msgBrightnessOwn) && saved.msgBrightnessOwn >= 50 && saved.msgBrightnessOwn <= 150
          ? saved.msgBrightnessOwn : defaultSettings.msgBrightnessOwn,
        msgBrightnessOther: Number.isInteger(saved.msgBrightnessOther) && saved.msgBrightnessOther >= 50 && saved.msgBrightnessOther <= 150
          ? saved.msgBrightnessOther : defaultSettings.msgBrightnessOther,
        nameColor: /^#[0-9a-f]{6}$/i.test(saved.nameColor || "") ? saved.nameColor : defaultSettings.nameColor,
        theme: ["light", "dark", "system", "mono"].includes(saved.theme) ? saved.theme : defaultSettings.theme,
        autoCleanup: typeof saved.autoCleanup === "boolean" ? saved.autoCleanup : defaultSettings.autoCleanup,
        cleanupFrequency: ["daily", "weekly"].includes(saved.cleanupFrequency) ? saved.cleanupFrequency : defaultSettings.cleanupFrequency,
        mediaRetention: ["week", "month", "always"].includes(saved.mediaRetention) ? saved.mediaRetention : defaultSettings.mediaRetention,
        cacheSize: Number.isFinite(saved.cacheSize) && saved.cacheSize >= 0 ? saved.cacheSize : defaultSettings.cacheSize
      };
    } catch (error) {
      console.error("Не удалось загрузить настройки Floxgram:", error);
      showToast("Не удалось загрузить настройки. Используются значения по умолчанию.");
      return { ...defaultSettings };
    }
  }

  let appSettings = readSettings();
  const translationObserver = new MutationObserver(records => {
    records.forEach(record => {
      if (record.type === "attributes") translateNode(record.target);
      else record.addedNodes.forEach(translateNode);
    });
  });
  translationObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-label", "title", "placeholder"]
  });

  function saveSettings() {
    try {
      localStorage.setItem("floxgram-settings", JSON.stringify(appSettings));
    } catch (error) {
      console.error("Не удалось сохранить настройки Floxgram:", error);
      showToast("Не удалось сохранить настройки на этом устройстве");
    }
  }

  function setAccountChatSettings(settings) {
    appSettings.msgColorOwn = messageColors.has(settings?.msgColorOwn) ? settings.msgColorOwn : defaultSettings.msgColorOwn;
    appSettings.msgColorOther = messageColors.has(settings?.msgColorOther) ? settings.msgColorOther : defaultSettings.msgColorOther;
    appSettings.msgBrightnessOwn = Number.isInteger(settings?.msgBrightnessOwn) &&
      settings.msgBrightnessOwn >= 50 && settings.msgBrightnessOwn <= 150
      ? settings.msgBrightnessOwn : defaultSettings.msgBrightnessOwn;
    appSettings.msgBrightnessOther = Number.isInteger(settings?.msgBrightnessOther) &&
      settings.msgBrightnessOther >= 50 && settings.msgBrightnessOther <= 150
      ? settings.msgBrightnessOther : defaultSettings.msgBrightnessOther;
  }

  async function persistChatSettings(showSavedToast = true) {
    if (!user) {
      showToast("Войдите в аккаунт, чтобы сохранить цвета сообщений");
      applySettings();
      return false;
    }
    chatSettingsSaving = true;
    applySettings();
    try {
      const result = await api("/api/me/chat-settings", {
        method: "PUT",
        body: JSON.stringify({
          msgColorOwn: appSettings.msgColorOwn,
          msgColorOther: appSettings.msgColorOther,
          msgBrightnessOwn: appSettings.msgBrightnessOwn,
          msgBrightnessOther: appSettings.msgBrightnessOther
        })
      });
      user.chatSettings = result.chatSettings;
      setAccountChatSettings(result.chatSettings);
      if (showSavedToast) showToast("Цвета сообщений сохранены");
      return true;
    } catch (error) {
      setAccountChatSettings(user.chatSettings);
      showToast(error.message);
      return false;
    } finally {
      chatSettingsSaving = false;
      applySettings();
    }
  }

  function applyTheme() {
    const isMono = appSettings.theme === "mono";
    const isLight = appSettings.theme === "light" ||
      (appSettings.theme === "system" && Boolean(systemThemeQuery?.matches));
    document.body.classList.toggle("light-theme", isLight);
    document.body.classList.toggle("mono-theme", isMono);
    document.querySelectorAll("[data-theme-choice]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.themeChoice === appSettings.theme));
    });
  }

  function applyWallpaper(id = appSettings.wallpaper) {
    const preset = wallpaperPresets.find(item => item.id === id);
    activeWallpaper = preset && (!preset.proOnly || isProUser()) ? id : "mint";
    const background = wallpaperImageUrl && id === "gallery"
      ? `linear-gradient(rgb(11 19 32 / 48%), rgb(11 19 32 / 48%)), url("${wallpaperImageUrl}") center / cover`
      : (preset || wallpaperPresets.find(item => item.id === "mint")).background;
    document.querySelector(".chat-area").style.setProperty("--chat-wallpaper", background);
    document.querySelectorAll("[data-wallpaper]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.wallpaper === activeWallpaper));
    });
  }

  function renderWallpaperChoices() {
    document.getElementById("wallpaperGrid").innerHTML = wallpaperPresets.map(item => `
      <button class="wallpaper-choice" type="button" data-wallpaper="${item.id}"${item.proOnly && !isProUser() ? " disabled" : ""} aria-label="${escapeHTML(item.name)}${item.proOnly ? ", Flox Pro" : ""}" aria-pressed="false" style="--wallpaper:${item.background}">
        <span>${item.proOnly && !isProUser() ? "🔒 " : ""}${escapeHTML(item.name)}</span>
      </button>`).join("");
    document.querySelectorAll("[data-wallpaper]").forEach(button => {
      button.addEventListener("click", () => {
        const preset = wallpaperPresets.find(item => item.id === button.dataset.wallpaper);
        if (preset?.proOnly && !isProUser()) {
          showToast("Эти обои доступны только с Flox Pro");
          return;
        }
        if (wallpaperImageUrl) {
          URL.revokeObjectURL(wallpaperImageUrl);
          wallpaperImageUrl = "";
        }
        applyWallpaper(button.dataset.wallpaper);
        appSettings.wallpaper = button.dataset.wallpaper;
        saveSettings();
      });
    });
  }

  function applySettings() {
    const proFeaturesAvailable = !user || isProUser();
    const allowedTextSize = proFeaturesAvailable ? 30 : 24;
    const allowedColors = new Set([
      "#88e0d0", "#8bb8ff", "#c4a4ff", "#ff9eae", "#ffc779",
      ...(proFeaturesAvailable ? ["#7ee787", "#ff7b72", "#79c0ff", "#d2a8ff", "#ffa657", "#f778ba", "#a5d6ff"] : [])
    ]);
    let settingsChanged = false;
    if (appSettings.messageTextSize > allowedTextSize) {
      appSettings.messageTextSize = allowedTextSize;
      settingsChanged = true;
    }
    if (!wallpaperPresets.some(item => item.id === appSettings.wallpaper && (!item.proOnly || proFeaturesAvailable))) {
      appSettings.wallpaper = "mint";
      settingsChanged = true;
    }
    if (!allowedColors.has(appSettings.nameColor)) {
      appSettings.nameColor = defaultSettings.nameColor;
      settingsChanged = true;
    }
    if (settingsChanged) saveSettings();
    document.documentElement.style.setProperty("--message-font-size", `${appSettings.messageTextSize}px`);
    document.documentElement.style.setProperty("--name-color", appSettings.nameColor);
    document.getElementById("messageTextSize").max = String(allowedTextSize);
    document.getElementById("messageTextSize").value = String(appSettings.messageTextSize);
    document.getElementById("messageTextSizeValue").value = `${appSettings.messageTextSize}px`;
    document.querySelectorAll("[data-name-color]").forEach(button => {
      const proOnly = button.dataset.proOnly === "true";
      button.disabled = proOnly && !proFeaturesAvailable;
      button.setAttribute("aria-pressed", String(button.dataset.nameColor === appSettings.nameColor));
    });
    document.querySelectorAll("[data-msg-color]").forEach(button => {
      const side = button.closest("[data-msg-color-group]")?.dataset.msgColorGroup;
      button.setAttribute("aria-pressed", String(button.dataset.msgColor === appSettings[`msgColor${side === "own" ? "Own" : "Other"}`]));
      button.disabled = !user || chatSettingsSaving;
    });
    for (const side of ["own", "other"]) {
      const capitalizedSide = side === "own" ? "Own" : "Other";
      const range = document.querySelector(`[data-msg-brightness="${side}"]`);
      range.value = String(appSettings[`msgBrightness${capitalizedSide}`]);
      range.disabled = !user || chatSettingsSaving;
      document.getElementById(`msgBrightness${capitalizedSide}Value`).textContent = `${range.value}%`;
    }
    applyMessageColors();
    document.querySelectorAll("[data-wallpaper]").forEach(button => {
      const preset = wallpaperPresets.find(item => item.id === button.dataset.wallpaper);
      button.disabled = Boolean(preset?.proOnly && !proFeaturesAvailable);
    });
    const cacheUnit = ["ru", "uk"].includes(appSettings.language) ? "МБ" : "MB";
    document.getElementById("cacheSize").textContent = `${appSettings.cacheSize} ${cacheUnit}`;
    document.getElementById("cacheCleanupToggle").setAttribute("aria-checked", String(appSettings.autoCleanup));
    document.getElementById("snowToggle").setAttribute("aria-checked", String(appSettings.snowEnabled));
    document.querySelector(".chat-area").classList.toggle("snow-enabled", appSettings.snowEnabled);
    document.getElementById("cacheCleanupFrequency").value = appSettings.cleanupFrequency;
    document.getElementById("cacheCleanupFrequency").disabled = !appSettings.autoCleanup;
    document.getElementById("mediaRetention").value = appSettings.mediaRetention;
    applyTheme();
    applyWallpaper();
    applyLanguage();
  }

  function adjustedMessageColor(color, brightness) {
    const multiplier = brightness / 100;
    const channels = color.match(/[0-9a-f]{2}/gi).map(channel => parseInt(channel, 16));
    return `#${channels.map(channel => Math.round(multiplier <= 1
      ? channel * multiplier
      : channel + (255 - channel) * (multiplier - 1)).toString(16).padStart(2, "0")).join("")}`;
  }

  function messageColorText(color) {
    const channels = color.match(/[0-9a-f]{2}/gi).map(channel => parseInt(channel, 16));
    const luminance = (channels[0] * 299 + channels[1] * 587 + channels[2] * 114) / 1000;
    return luminance > 160 ? "#172333" : "#f5f7ff";
  }

  function applyMessageColors() {
    for (const side of ["own", "other"]) {
      const capitalizedSide = side === "own" ? "Own" : "Other";
      const color = adjustedMessageColor(
        appSettings[`msgColor${capitalizedSide}`],
        appSettings[`msgBrightness${capitalizedSide}`]
      );
      document.documentElement.style.setProperty(`--message-color-${side}`, color);
      document.documentElement.style.setProperty(`--message-text-${side}`, messageColorText(color));
    }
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
    document.getElementById("giftButton").disabled = !enabled;
    elements.imageButton.disabled = !enabled;
    elements.messageInput.placeholder = translateText(enabled ? "Написать сообщение..." : "Сначала выберите собеседника");
    const isBotChat = enabled && selectedPeer?.isBot === true;
    document.getElementById("botCommandHint").hidden = !isBotChat;
    document.getElementById("stickerButton").hidden = isBotChat;
    document.getElementById("giftButton").hidden = isBotChat;
    elements.imageButton.hidden = isBotChat;
  }

  function setProfileTab(tab, peer = false) {
    const tabSelector = peer ? "[data-peer-profile-tab]" : "[data-profile-tab]";
    const panelSelector = peer ? "[data-peer-profile-panel]" : "[data-profile-panel]";
    document.querySelectorAll(tabSelector).forEach(button => {
      const selectedTab = peer ? button.dataset.peerProfileTab : button.dataset.profileTab;
      button.setAttribute("aria-selected", String(selectedTab === tab));
    });
    document.querySelectorAll(panelSelector).forEach(panel => {
      const panelTab = peer ? panel.dataset.peerProfilePanel : panel.dataset.profilePanel;
      panel.hidden = panelTab !== tab;
    });
  }

  function renderProfile() {
    if (!user) return;
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
    document.getElementById("myName").innerHTML = `${escapeHTML(fullName)}${verifiedBadgeMarkup(user, true)}${proBadgeMarkup(user)}${userStatusMarkup(user.status)}`;
    document.getElementById("myHandle").textContent = "@" + user.username;
    const collectibleNames = collectibleUsernames(user);
    const collectibleLine = document.getElementById("collectibleUsernamesProfile");
    collectibleLine.hidden = collectibleNames.length === 0;
    collectibleLine.innerHTML = collectibleNames.length
      ? `а также ${collectibleUsernamesMarkup(user)}`
      : "";
    document.getElementById("smallAvatar").innerHTML = avatarMarkup(user, "☃️");
    document.getElementById("largeAvatar").innerHTML = avatarMarkup(user, "☃️");
    document.getElementById("firstName").value = user.firstName;
    document.getElementById("lastName").value = user.lastName || "";
    document.getElementById("username").value = user.username;
    const savedStatus = parseUserStatus(user.status);
    document.getElementById("statusEmoji").value = savedStatus.emoji;
    document.getElementById("statusText").value = savedStatus.text;
    document.getElementById("aboutText").value = user.about || "";
    document.getElementById("myAboutView").textContent = user.about || "";
    const streakDays = Number(user.streakDays || 0);
    const streakText = `🔥 ${streakDays} ${streakLabel(streakDays)}`;
    document.getElementById("myStreakBadge").textContent = streakText;
    document.getElementById("settingsStreakBadge").textContent = streakText;
    avatarData = user.avatar || "";
    renderStoryAccess();
    renderFloxProStatus();
    renderAvatarBackgroundChoices();
    renderAvatarFrameChoices();
  }

  function currentUserStories() {
    return storyGroups.find(group => String(group.user.id) === String(user?.id));
  }

  function renderStoryAccess() {
    const active = isProUser();
    const button = document.getElementById("addStoryButton");
    button.setAttribute("aria-disabled", String(!active));
    button.title = active ? "Добавить историю" : "Доступно только для Flox Pro";
    document.getElementById("storyProHint").hidden = active;
    renderMyStories();
  }

  function renderMyStories() {
    const container = document.getElementById("myStoriesList");
    const ownStories = currentUserStories()?.stories || [];
    container.innerHTML = ownStories.map((story, index) => `
      <button class="profile-story-thumb" type="button" data-story-user="${escapeHTML(user.id)}" data-story-index="${index}" aria-label="Открыть историю ${index + 1}">
        <img src="${escapeHTML(story.mediaUrl)}" alt="" loading="lazy">
      </button>`).join("") || '<div class="profile-gifts-empty">Активных историй пока нет</div>';
  }

  function renderStories() {
    if (!user) {
      elements.storiesStrip.hidden = true;
      elements.storiesStrip.innerHTML = "";
      return;
    }
    elements.storiesStrip.hidden = false;
    const ownGroup = currentUserStories();
    const otherGroups = storyGroups.filter(group => String(group.user.id) !== String(user.id));
    const ownStoryButton = `
      <button class="story-person${ownGroup ? "" : " add-story"}" type="button" ${ownGroup
        ? `data-story-user="${escapeHTML(user.id)}" data-story-index="0" aria-label="Открыть свою историю"`
        : 'data-add-story aria-label="Добавить историю" title="Добавить историю"'}>
        <span class="story-avatar">${ownGroup ? `<span class="avatar mint">${avatarMarkup(user)}</span>` : "+"}</span>
        <span class="story-person-label">${ownGroup ? "Моя история" : "Моя"}</span>
      </button>`;
    elements.storiesStrip.innerHTML = ownStoryButton + otherGroups.map(group => `
      <button class="story-person" type="button" data-story-user="${escapeHTML(group.user.id)}" data-story-index="0" aria-label="История ${escapeHTML(group.user.firstName)}">
        <span class="story-avatar"><span class="avatar mint">${avatarMarkup(group.user)}</span></span>
        <span class="story-person-label">${escapeHTML(group.user.firstName || group.user.username)}</span>
      </button>`).join("");
    renderMyStories();
    renderPeerStories();
  }

  async function loadStories() {
    const result = await api("/api/stories");
    storyGroups = result.stories;
    renderStories();
  }

  function renderPeerStories() {
    const group = storyGroups.find(item => String(item.user.id) === String(selectedPeer?.id));
    document.getElementById("peerStoriesSection").hidden = false;
    const container = document.getElementById("peerStoriesList");
    container.innerHTML = group
      ? group.stories.map((story, index) => `
        <button class="profile-story-thumb" type="button" data-story-user="${escapeHTML(group.user.id)}" data-story-index="${index}" aria-label="Открыть историю ${index + 1}">
          <img src="${escapeHTML(story.mediaUrl)}" alt="" loading="lazy">
        </button>`).join("")
      : '<div class="profile-gifts-empty">Активных историй пока нет</div>';
  }

  function openStory(userId, index = 0) {
    const group = storyGroups.find(item => String(item.user.id) === String(userId));
    if (!group || !group.stories[index]) return;
    storyViewerUserId = String(userId);
    storyViewerIndex = index;
    renderStoryViewer();
    document.getElementById("storyViewerOverlay").hidden = false;
    document.getElementById("closeStoryViewer").focus();
  }

  function renderStoryViewer() {
    const group = storyGroups.find(item => String(item.user.id) === storyViewerUserId);
    const story = group?.stories[storyViewerIndex];
    if (!group || !story) {
      closeStoryViewer();
      return;
    }
    document.getElementById("storyViewerOwner").innerHTML = `
      <span class="avatar mint">${avatarMarkup(group.user)}</span>
      <span>${escapeHTML([group.user.firstName, group.user.lastName].filter(Boolean).join(" ") || `@${group.user.username}`)} · ${escapeHTML(formatGiftDate(story.createdAt))}</span>`;
    const image = document.getElementById("storyViewerImage");
    image.src = story.mediaUrl;
    document.getElementById("previousStory").disabled = storyViewerIndex === 0;
    document.getElementById("nextStory").disabled = storyViewerIndex >= group.stories.length - 1;
  }

  function closeStoryViewer() {
    document.getElementById("storyViewerOverlay").hidden = true;
    document.getElementById("storyViewerImage").removeAttribute("src");
    storyViewerUserId = null;
  }

  function userStatusMarkup(status) {
    return status ? `<span class="user-status">${escapeHTML(status)}</span>` : "";
  }

  function parseUserStatus(status) {
    const value = typeof status === "string" ? status : "";
    const emoji = statusEmojis.find(candidate => value.startsWith(candidate)) || "";
    return { emoji, text: emoji ? value.slice(emoji.length).trimStart() : value };
  }

  function giftEmoji(giftType) {
    return floxStarsGifts.find(gift => gift.type === giftType)?.emoji || "🎁";
  }

  function giftIcon(gift, className) {
    return gift?.image
      ? `<img class="${className} gift-illustration" src="${gift.image}" alt="${escapeHTML(gift.name || "")}" loading="eager" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('span'), {className: '${className}', textContent: '${gift.emoji || "🎁"}'}))">`
      : `<span class="${className}" aria-hidden="true">${gift?.emoji || "🎁"}</span>`;
  }

  function giftName(giftType) {
    return floxStarsGifts.find(gift => gift.type === giftType)?.name || "Подарок";
  }

  function formatGiftDate(dateValue) {
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(localeByLanguage[appSettings.language], { dateStyle: "medium", timeStyle: "short" }).format(date);
  }

  function renderGiftList(container, gifts, isOwner) {
    container.innerHTML = gifts.map(gift => {
      const senderName = gift.isAnonymous
        ? translateText("Анонимный отправитель")
        : [gift.sender.firstName, gift.sender.lastName].filter(Boolean).join(" ");
      return `
        <article class="profile-gift${gift.isVisible ? "" : " hidden-gift"}">
          ${giftIcon(floxStarsGifts.find(item => item.type === gift.giftType), "profile-gift-emoji")}
          <span class="profile-gift-copy">
            <span class="profile-gift-sender">${gift.isAnonymous ? escapeHTML(senderName) : `${escapeHTML(translateText("От"))} ${escapeHTML(senderName)} · @${escapeHTML(gift.sender.username)}`}</span>
            <span class="profile-gift-meta">${escapeHTML(giftName(gift.giftType))} · ${escapeHTML(formatGiftDate(gift.createdAt))} · ${escapeHTML(gift.starsCost)} ⭐ FloxStars${gift.isVisible ? "" : " · Скрыт"}</span>
            ${gift.message ? `<span class="profile-gift-meta">${escapeHTML(gift.message)}</span>` : ""}
          </span>
          ${isOwner ? `<button class="profile-gift-visibility" type="button" data-gift-visibility="${escapeHTML(gift.id)}" data-visible="${gift.isVisible}">${gift.isVisible ? "Скрыть" : "Показать"}</button>` : ""}
        </article>`;
    }).join("") || '<div class="profile-gifts-empty">Подарков пока нет</div>';
  }

  async function loadProfileGifts(userId, containerId) {
    const container = document.getElementById(containerId);
    const targetId = String(userId);
    const isOwner = targetId === String(user.id);
    container.dataset.userId = targetId;
    container.dataset.owner = String(isOwner);
    container.innerHTML = '<div class="profile-gifts-empty">Загружаем подарки…</div>';
    try {
      const result = await api(`/api/users/${encodeURIComponent(targetId)}/gifts`);
      if (container.dataset.userId !== targetId) return;
      renderGiftList(container, result.gifts, isOwner);
    } catch (error) {
      if (container.dataset.userId === targetId) {
        container.innerHTML = `<div class="profile-gifts-empty">${escapeHTML(error.message)}</div>`;
      }
    }
  }

  async function changeGiftVisibility(button, container) {
    const giftId = button.dataset.giftVisibility;
    if (!giftId) return;
    button.disabled = true;
    try {
      await api(`/api/gifts/${encodeURIComponent(giftId)}/visibility`, {
        method: "PUT",
        body: JSON.stringify({ isVisible: button.dataset.visible !== "true" })
      });
      await loadProfileGifts(container.dataset.userId, container.id);
    } catch (error) {
      button.disabled = false;
      showToast(error.message);
    }
  }

  function renderFloxProStatus() {
    const active = isProUser();
    const status = document.getElementById("floxProStatus");
    const button = document.getElementById("purchaseFloxPro");
    status.textContent = active
      ? `${translateText("Flox Pro активен до")} ${formatProExpiration(user.proExpiresAt)}`
      : translateText("Подписка Flox Pro не активна");
    button.disabled = active || !user;
    button.textContent = translateText(active ? "Flox Pro уже активен" : "Купить Flox Pro за 300 ⭐");
  }

  function renderAvatarBackgroundChoices() {
    const active = isProUser();
    document.querySelectorAll("[data-avatar-bg-choice]").forEach(button => {
      button.disabled = !active || avatarBgPending;
      button.setAttribute("aria-pressed", String((button.dataset.avatarBgChoice || null) === (user?.avatarBg || null)));
    });
    document.getElementById("avatarBgLocked").hidden = active;
  }

  function renderAvatarFrameChoices() {
    const active = isProUser();
    document.querySelectorAll("[data-avatar-frame-choice]").forEach(button => {
      button.disabled = !active || avatarFramePending;
      button.setAttribute("aria-pressed", String((button.dataset.avatarFrameChoice || null) === (user?.avatarFrame || null)));
    });
    document.getElementById("avatarFrameLocked").hidden = active;
  }

  function chatPreview(chat) {
    if (chat.isTyping) return translateText("печатает...");
    if (!chat.lastMessage) return "Начните переписку";
    if (chat.lastMessageKind === "image") return "📷 Фото";
    if (chat.lastMessageKind === "gift") return "🎁 Подарок";
    return chat.lastMessageKind === "sticker" ? `${chat.lastMessage} Стикер` : chat.lastMessage;
  }

  function timeLabel(dateValue) {
    if (!dateValue) return "";
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(localeByLanguage[appSettings.language], { hour: "2-digit", minute: "2-digit" }).format(date);
  }

  function presenceLabel(chat) {
    if (chat.isOnline) return translateText("В сети");
    if (!chat.lastSeenAt) return translateText("Был(а) недавно");
    const lastSeen = new Date(chat.lastSeenAt);
    if (Number.isNaN(lastSeen.getTime())) return translateText("Был(а) недавно");
    const elapsed = Date.now() - lastSeen.getTime();
    const locale = localeByLanguage[appSettings.language];
    if (elapsed < 60_000) return translateText("Был(а) недавно");
    if (elapsed < 24 * 60 * 60_000) {
      const minutes = Math.max(1, Math.floor(elapsed / 60_000));
      return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-minutes, "minute");
    }
    const lastSeenDay = new Date(lastSeen);
    lastSeenDay.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysAgo = Math.floor((today - lastSeenDay) / 86_400_000);
    if (daysAgo <= 1) {
      const connector = { ru: " в ", uk: " о ", en: " at ", es: " a las ", de: " um ", fr: " à " }[appSettings.language];
      return `${new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-1, "day")}${connector}${timeLabel(lastSeen)}`;
    }
    return new Intl.DateTimeFormat(locale, {
      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
    }).format(lastSeen);
  }

  function renderContactPresence(chat = selectedPeer) {
    const onlineDot = document.getElementById("contactOnlineDot");
    const presence = document.getElementById("contactPresence");
    onlineDot.hidden = !chat?.isOnline;
    presence.textContent = chat?.isTyping ? translateText("печатает...") : chat ? presenceLabel(chat) : "";
    presence.classList.toggle("typing", Boolean(chat?.isTyping));
  }

  function renderChats() {
    const countCategory = new Intl.PluralRules(localeByLanguage[appSettings.language]).select(chats.length);
    const countLabel = chatCountForms[appSettings.language][countCategory] || chatCountForms[appSettings.language].other;
    elements.chatCount.textContent = `${new Intl.NumberFormat(localeByLanguage[appSettings.language]).format(chats.length)} ${countLabel}`;
    elements.chatList.innerHTML = chats.map(chat => `
      <button type="button" class="chat-item${String(chat.conversationId) === selectedConversationId ? " active" : ""}" data-conversation="${escapeHTML(chat.conversationId)}">
        <div class="avatar mint">${avatarMarkup(chat)}</div>
        <div class="chat-copy">
          <div class="chat-title-row"><span class="chat-name">${escapeHTML([chat.firstName, chat.lastName].filter(Boolean).join(" "))}${verifiedBadgeMarkup(chat)}${proBadgeMarkup(chat)}${userStatusMarkup(chat.status)}</span>${chat.unreadCount > 0 && String(chat.conversationId) !== selectedConversationId ? `<span class="unread" aria-label="${escapeHTML(String(chat.unreadCount))} ${escapeHTML(translateText("непрочитанных сообщений"))}">${escapeHTML(new Intl.NumberFormat(localeByLanguage[appSettings.language]).format(chat.unreadCount))}</span>` : ""}<span class="chat-time">${escapeHTML(timeLabel(chat.lastMessageAt))}</span></div>
          <div class="chat-preview-row"><span class="chat-preview${chat.isTyping ? " typing" : ""}">${escapeHTML(chatPreview(chat))}</span></div>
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
    currentPinnedMessages = [];
    currentMessages = [];
    renderPinnedMessages();
    selectedPeer = null;
    elements.giftPanel.classList.remove("open");
    document.getElementById("contactName").textContent = "Новый диалог";
    document.getElementById("contactStatus").textContent = "найдите пользователя по username";
    renderContactPresence(null);
    document.getElementById("contactUserStatus").textContent = "";
    document.getElementById("contactUserStatus").hidden = true;
    document.getElementById("contactAliases").hidden = true;
    document.getElementById("contactVerifiedBadge").innerHTML = "";
    document.getElementById("contactAvatar").className = "avatar contact-avatar-button";
    document.getElementById("contactAvatar").innerHTML = "<span>💌</span>";
    document.getElementById("contactAvatar").disabled = true;
    document.getElementById("contactProfileButton").disabled = true;
    elements.messages.innerHTML = `
      <div class="welcome-card">
        <div class="welcome-emoji">💌</div>
        <h2>Найдите собеседника</h2>
        <p>Введите уникальный username в строке поиска слева, чтобы начать личный чат.</p>
        <div class="welcome-badge">❄️ &nbsp; сообщения приходят в реальном времени</div>
      </div>`;
  }

  function scrollMessagesToBottom() {
    elements.messages.scrollTop = elements.messages.scrollHeight;
  }

  function renderMessages(items, scrollToBottom = true) {
    currentMessages = items;
    const pinnedIds = new Set(currentPinnedMessages.map(message => String(message.messageId)));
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
      const gift = message.kind === "gift" ? parseGift(message.body) : null;
      const anonymousGift = Boolean(gift?.isAnonymous && !mine);
      const content = message.kind === "gift"
        ? gift
          ? `<div class="bubble gift-bubble">${giftIcon(gift, "gift-card-emoji")}<span class="gift-card-copy"><span class="gift-card-title">${escapeHTML(translateText(mine ? "Вы подарили" : gift.isAnonymous ? "Анонимный подарок" : "Вам подарили"))}: ${escapeHTML(gift.name)}</span>${gift.subtitle ? `<span class="gift-card-subtitle">${escapeHTML(gift.subtitle)}</span>` : ""}<span class="gift-card-cost">${gift.starsCost} ⭐ floxstars</span>${gift.message ? `<span class="gift-card-message">${escapeHTML(gift.message)}</span>` : ""}</span></div>`
          : `<div class="bubble gift-bubble">🎁 Подарок</div>`
        : message.kind === "sticker"
        ? `<div class="bubble sticker-bubble">${escapeHTML(message.body)}</div>`
        : message.kind === "image"
          ? image
            ? `<div class="bubble image-bubble"><img src="${image}" alt="Фото" loading="lazy"></div>`
            : `<div class="bubble">Фото недоступно</div>`
          : `<div class="bubble${!mine && selectedPeer?.isBot ? " bot-bubble" : ""}">${escapeHTML(message.body)}</div>`;
      const reactions = (message.reactions || []).map(reaction => `
        <button class="reaction-chip${reaction.reactedByMe ? " active" : ""}" type="button" data-reaction-emoji="${escapeHTML(reaction.emoji)}" aria-label="${escapeHTML(reaction.emoji)} ${reaction.count}">
            <span>${escapeHTML(reaction.emoji)}</span><span>${reaction.count}</span>
        </button>`).join("");
      const picker = reactionEmojis.map(emoji => `
        <button class="reaction-option" type="button" data-reaction-emoji="${escapeHTML(emoji)}" aria-label="${escapeHTML(emoji)}">${escapeHTML(emoji)}</button>`).join("");
      const sender = mine ? user : selectedPeer;
      return `
        <div class="message${mine ? " mine" : ""}" data-message="${escapeHTML(message.id)}">
          <div class="avatar mint message-avatar" aria-hidden="true">${avatarMarkup(sender)}</div>
          <div class="message-body">
            ${message.forwardedFrom ? `<div class="forwarded-label">Переслано от ${escapeHTML(message.forwardedFrom)}</div>` : ""}
            ${content}
            <div class="message-meta"><span>${escapeHTML(timeLabel(message.createdAt))}</span>${mine ? "<span>✓✓</span>" : ""}</div>
            <div class="message-reactions">
              ${reactions}
              <button class="reaction-add" type="button" data-reaction-toggle aria-label="Добавить реакцию" title="Реакция">＋</button>
              <div class="reaction-picker">${picker}</div>
            </div>
          <div class="message-actions">
            <button class="pin-message" type="button" data-pin-message aria-label="${pinnedIds.has(String(message.id)) ? "Открепить сообщение" : "Закрепить сообщение"}">${pinnedIds.has(String(message.id)) ? "📌 Открепить" : "📌 Закрепить"}</button>
            <button class="forward-message" type="button" data-forward-message aria-label="Переслать сообщение">Переслать</button>
            ${mine ? `<button class="delete-message" type="button" data-delete-message aria-label="Удалить сообщение" title="Удалить сообщение у всех">Удалить</button>` : ""}
          </div>
          </div>
        </div>`;
    }).join("");
    if (scrollToBottom) scrollMessagesToBottom();
  }

  function pinnedMessagePreview(message) {
    if (message.kind === "image") return "📷 Фото";
    if (message.kind === "sticker") return message.body;
    if (message.kind === "gift") return "🎁 Подарок";
    const text = String(message.body || "").replace(/\s+/g, " ").trim();
    return text.length > 120 ? `${text.slice(0, 120)}…` : text;
  }

  function renderPinnedMessages() {
    elements.pinnedMessages.hidden = currentPinnedMessages.length === 0;
    elements.pinnedMessages.innerHTML = currentPinnedMessages.length
      ? `<div class="pinned-messages-heading">📌 Закреплённые сообщения · ${currentPinnedMessages.length}</div>${currentPinnedMessages.map(message => `
        <div class="pinned-message-row">
          <button class="pinned-message-link" type="button" data-scroll-pinned="${escapeHTML(message.messageId)}">
            <span>${escapeHTML(pinnedMessagePreview(message))}</span>
          </button>
          <button class="pinned-message-remove" type="button" data-unpin-message="${escapeHTML(message.messageId)}" aria-label="Открепить сообщение" title="Открепить">×</button>
        </div>`).join("")}`
      : "";
  }

  function applyPinnedMessages(conversationId, pinnedMessages) {
    if (selectedConversationId !== String(conversationId)) return;
    currentPinnedMessages = pinnedMessages;
    renderPinnedMessages();
    renderMessages(currentMessages, false);
  }

  function syncVisualViewport() {
    const viewport = window.visualViewport;
    if (!viewport) return;
    document.documentElement.style.setProperty("--visual-viewport-height", `${viewport.height}px`);
    if (document.activeElement === elements.messageInput) {
      requestAnimationFrame(scrollMessagesToBottom);
    }
  }

  window.visualViewport?.addEventListener("resize", syncVisualViewport);
  window.addEventListener("resize", syncVisualViewport);
  syncVisualViewport();

  function renderForwardTargets(people, emptyMessage = "Чаты не найдены") {
    forwardPeopleById = new Map(people.map(person => [String(person.id), person]));
    elements.forwardTargets.innerHTML = people.map(person => `
      <button class="forward-target" type="button" data-forward-user="${escapeHTML(person.id)}">
        <span class="avatar mint">${avatarMarkup(person)}</span>
        <span class="forward-target-copy">
          <span class="forward-target-name">${escapeHTML([person.firstName, person.lastName].filter(Boolean).join(" "))}${verifiedBadgeMarkup(person)}${proBadgeMarkup(person)}</span>
          <span class="forward-target-handle">@${escapeHTML(person.username)}</span>
        </span>
      </button>`).join("") || `<div class="forward-empty">${escapeHTML(emptyMessage)}</div>`;
  }

  function openForwardDialog(messageId) {
    forwardingMessageId = String(messageId);
    elements.forwardSearch.value = "";
    renderForwardTargets(chats);
    elements.forwardOverlay.hidden = false;
    elements.forwardSearch.focus();
  }

  function closeForwardDialog() {
    elements.forwardOverlay.hidden = true;
    forwardingMessageId = null;
    forwardSearchRequest += 1;
  }

  async function searchForwardTargets() {
    const query = elements.forwardSearch.value.trim().replace(/^@/, "").toLowerCase();
    const requestId = ++forwardSearchRequest;
    if (query.length < 2) {
      renderForwardTargets(chats);
      return;
    }
    try {
      const result = await api(`/api/users?q=${encodeURIComponent(query)}`);
      if (requestId !== forwardSearchRequest) return;
      const chatMatches = chats.filter(chat =>
        chat.username.toLowerCase().includes(query) ||
        [chat.firstName, chat.lastName].filter(Boolean).join(" ").toLowerCase().includes(query)
      );
      const peopleById = new Map([...chatMatches, ...result.users].map(person => [String(person.id), person]));
      renderForwardTargets([...peopleById.values()], "Пользователи не найдены");
    } catch (error) {
      if (requestId === forwardSearchRequest) {
        elements.forwardTargets.innerHTML = `<div class="forward-empty">${escapeHTML(error.message)}</div>`;
      }
    }
  }

  async function forwardMessage(userId, target) {
    if (!forwardingMessageId) return;
    elements.forwardTargets.querySelectorAll("button").forEach(button => { button.disabled = true; });
    try {
      await api(`/api/messages/${encodeURIComponent(forwardingMessageId)}/forward`, {
        method: "POST",
        body: JSON.stringify({ userId })
      });
      closeForwardDialog();
      showToast(`Сообщение переслано: ${[target.firstName, target.lastName].filter(Boolean).join(" ") || `@${target.username}`}`);
      try {
        await loadChats();
      } catch (error) {
        showToast(`Сообщение переслано, но список чатов не обновлён: ${error.message}`);
      }
    } catch (error) {
      elements.forwardTargets.querySelectorAll("button").forEach(button => { button.disabled = false; });
      showToast(error.message);
    }
  }

  async function toggleReaction(messageId, emoji) {
    try {
      const result = await api(`/api/messages/${encodeURIComponent(messageId)}/reactions`, {
        method: "POST",
        body: JSON.stringify({ emoji })
      });
      const message = currentMessages.find(item => String(item.id) === String(messageId));
      if (message) {
        message.reactions = result.reactions;
        renderMessages(currentMessages, false);
      }
      refreshDailyTasksSoon();
    } catch (error) {
      showToast(error.message);
    }
  }

  function applyMessageDeletion(conversationId, messageId, lastMessage, pinnedMessages, unreadCount) {
    const conversation = String(conversationId);
    if (selectedConversationId === conversation) {
      currentMessages = currentMessages.filter(message => String(message.id) !== String(messageId));
      currentPinnedMessages = pinnedMessages || currentPinnedMessages.filter(message =>
        String(message.messageId) !== String(messageId)
      );
      renderPinnedMessages();
      renderMessages(currentMessages, false);
    }
    const chat = chats.find(item => String(item.conversationId) === conversation);
    if (chat) {
      chat.lastMessage = lastMessage?.body || "";
      chat.lastMessageKind = lastMessage?.kind || "text";
      chat.lastMessageAt = lastMessage?.createdAt || null;
      if (unreadCount !== undefined) chat.unreadCount = Number(unreadCount || 0);
      chats.sort((left, right) => new Date(right.lastMessageAt || 0) - new Date(left.lastMessageAt || 0));
      renderChats();
    }
  }

  async function deleteMessage(messageId, button) {
    if (!window.confirm("Удалить это сообщение у всех участников чата?")) return;
    button.disabled = true;
    try {
      const result = await api(`/api/messages/${encodeURIComponent(messageId)}`, { method: "DELETE" });
      applyMessageDeletion(result.conversationId, result.messageId, result.lastMessage, result.pinnedMessages, result.unreadCount);
    } catch (error) {
      button.disabled = false;
      showToast(error.message);
    }
  }

  async function togglePinnedMessage(messageId, pinned, button) {
    button.disabled = true;
    try {
      const result = await api(`/api/messages/${encodeURIComponent(messageId)}/pin`, {
        method: pinned ? "DELETE" : "POST"
      });
      applyPinnedMessages(result.conversationId, result.pinnedMessages);
    } catch (error) {
      button.disabled = false;
      showToast(error.message);
    }
  }

  function parseGift(body) {
    try {
      const value = JSON.parse(body);
      const gift = floxStarsGifts.find(item => item.type === value.giftType && item.starsCost === value.starsCost);
      return gift
        ? {
          ...gift,
          giftId: String(value.giftId || ""),
          message: typeof value.message === "string" ? value.message : "",
          isAnonymous: value.isAnonymous === true
        }
        : null;
    } catch {
      return null;
    }
  }

  async function selectChat(conversationId) {
    const chat = chats.find(item => String(item.conversationId) === String(conversationId));
    if (!chat) return;
    closeGiftDetail();
    stopTyping();
    clearTimeout(peerTypingTimer);
    chat.isTyping = false;
    selectedConversationId = String(conversationId);
    chat.unreadCount = 0;
    currentPinnedMessages = [];
    currentMessages = [];
    renderPinnedMessages();
    renderMessages([]);
    appShell.classList.add("chat-selected");
    appShell.classList.remove("search-open");
    selectedPeer = chat;
    document.getElementById("contactName").textContent = [chat.firstName, chat.lastName].filter(Boolean).join(" ");
    document.getElementById("contactStatus").textContent = `@${chat.username}`;
    renderContactPresence(chat);
    const contactUserStatus = document.getElementById("contactUserStatus");
    contactUserStatus.textContent = chat.status || "";
    contactUserStatus.hidden = !chat.status;
    const aliases = collectibleUsernames(chat);
    const contactAliases = document.getElementById("contactAliases");
    contactAliases.hidden = aliases.length === 0;
    contactAliases.innerHTML = aliases.length ? `а также ${collectibleUsernamesMarkup(chat)}` : "";
    document.getElementById("contactVerifiedBadge").innerHTML = verifiedBadgeMarkup(chat, true);
    document.getElementById("contactVerifiedBadge").innerHTML += proBadgeMarkup(chat);
    document.getElementById("contactAvatar").className = "avatar mint contact-avatar-button";
    document.getElementById("contactAvatar").innerHTML = avatarMarkup(chat);
    document.getElementById("contactAvatar").disabled = false;
    document.getElementById("contactProfileButton").disabled = false;
    elements.stickerPanel.classList.remove("open");
    elements.giftPanel.classList.remove("open");
    setComposerEnabled(true);
    renderChats();
    try {
      const result = await api(`/api/chats/${encodeURIComponent(conversationId)}/messages`);
      if (selectedConversationId === String(conversationId)) {
        currentPinnedMessages = result.pinnedMessages;
        renderPinnedMessages();
        renderMessages(result.messages);
      }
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
    chat.lastMessage = message.kind === "gift" ? "🎁 Подарок" : message.body;
    chat.lastMessageKind = message.kind;
    chat.lastMessageAt = message.createdAt;
    if (String(message.senderId) !== String(user.id) && String(conversationId) !== selectedConversationId) {
      chat.unreadCount = Number(chat.unreadCount || 0) + 1;
    }
    chats.sort((left, right) => new Date(right.lastMessageAt || 0) - new Date(left.lastMessageAt || 0));
    renderChats();
  }

  async function markChatRead(conversationId) {
    const chat = chats.find(item => String(item.conversationId) === String(conversationId));
    if (chat) chat.unreadCount = 0;
    renderChats();
    try {
      await api(`/api/chats/${encodeURIComponent(conversationId)}/read`, { method: "POST" });
    } catch (error) {
      showToast(error.message);
    }
  }

  function updatePeerPresence(userId, isOnline, lastSeenAt) {
    const peer = chats.find(chat => String(chat.id) === String(userId));
    if (!peer) return;
    peer.isOnline = isOnline;
    peer.lastSeenAt = lastSeenAt;
    if (selectedPeer && String(selectedPeer.id) === String(userId)) {
      selectedPeer.isOnline = isOnline;
      selectedPeer.lastSeenAt = lastSeenAt;
      renderContactPresence(selectedPeer);
    }
    renderChats();
  }

  function updatePeerTyping(conversationId, userId, isTyping) {
    const chat = chats.find(item => String(item.conversationId) === String(conversationId));
    if (!chat || String(chat.id) !== String(userId)) return;
    chat.isTyping = isTyping;
    if (selectedConversationId === String(conversationId)) {
      clearTimeout(peerTypingTimer);
      if (isTyping) {
        peerTypingTimer = setTimeout(() => updatePeerTyping(conversationId, userId, false), 5000);
      }
      renderContactPresence(chat);
    }
    renderChats();
  }

  function stopTyping() {
    clearTimeout(typingTimer);
    if (typingTargetId && socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "typing", to: typingTargetId, isTyping: false }));
    }
    typingTargetId = null;
  }

  function updateTyping() {
    clearTimeout(typingTimer);
    if (!selectedPeer || selectedPeer.isBot || !socket || socket.readyState !== WebSocket.OPEN) return;
    const peerId = String(selectedPeer.id);
    if (elements.messageInput.value.trim()) {
      if (typingTargetId !== peerId || Date.now() - lastTypingSentAt >= 1000) {
        socket.send(JSON.stringify({ type: "typing", to: peerId, isTyping: true }));
        typingTargetId = peerId;
        lastTypingSentAt = Date.now();
      }
      typingTimer = setTimeout(stopTyping, 3000);
    } else {
      stopTyping();
    }
  }

  function connectSocket() {
    if (!user) return;
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    socket = new WebSocket(`${protocol}//${location.host}/ws`);
    socket.addEventListener("open", () => {
      const reconnected = reconnectDelay > 1000;
      reconnectDelay = 1000;
      if (reconnected) {
        loadChats().then(() => {
          selectedPeer = chats.find(chat => String(chat.conversationId) === selectedConversationId) || selectedPeer;
          renderContactPresence();
        }).catch(error => showToast(error.message));
      }
    });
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
        if (String(payload.message.senderId) === String(user.id)) refreshDailyTasksSoon();
        if (selectedConversationId === String(payload.conversationId)) {
          if (!currentMessages.some(item => String(item.id) === String(payload.message.id))) {
            currentMessages.push(payload.message);
            renderMessages(currentMessages);
          }
          if (String(payload.message.senderId) !== String(user.id)) {
            markChatRead(payload.conversationId);
          }
        }
      } else if (payload.type === "presence") {
        updatePeerPresence(payload.userId, payload.isOnline, payload.lastSeenAt);
      } else if (payload.type === "typing") {
        updatePeerTyping(payload.conversationId, payload.userId, payload.isTyping);
      } else if (payload.type === "unread_count") {
        const chat = chats.find(item => String(item.conversationId) === String(payload.conversationId));
        if (chat) {
          chat.unreadCount = Number(payload.unreadCount || 0);
          renderChats();
        }
      } else if (payload.type === "reaction") {
        if (selectedConversationId === String(payload.conversationId)) {
          const message = currentMessages.find(item => String(item.id) === String(payload.messageId));
          if (message) {
            message.reactions = payload.reactions;
            renderMessages(currentMessages, false);
          }
        }
      } else if (payload.type === "message_deleted") {
        applyMessageDeletion(payload.conversationId, payload.messageId, payload.lastMessage, payload.pinnedMessages, payload.unreadCount);
      } else if (payload.type === "pinned_messages") {
        applyPinnedMessages(payload.conversationId, payload.pinnedMessages);
      } else if (payload.type === "user_status") {
        applyUserStatus(payload.userId, payload.status);
      } else if (payload.type === "user_avatar_frame") {
        applyUserAvatarFrame(payload.userId, payload.avatarFrame);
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
      elements.searchResults.innerHTML = foundUsers.map(person => {
        const aliasNames = collectibleUsernames(person);
        return `
        <button type="button" class="search-result" data-user="${escapeHTML(person.id)}">
          <div class="avatar mint">${avatarMarkup(person)}</div>
          <div class="search-result-copy">
            <div class="search-result-name">${escapeHTML([person.firstName, person.lastName].filter(Boolean).join(" "))}${verifiedBadgeMarkup(person)}${proBadgeMarkup(person)}${person.isBot ? '<span class="search-result-type">бот</span>' : ""}</div>
            <div class="search-result-handle">@${escapeHTML(person.username)}</div>
            ${aliasNames.length
              ? `<div class="search-result-usernames">а также ${collectibleUsernamesMarkup(person)}</div>`
              : ""}
          </div>
        </button>`;
      }).join("") || `<div class="chat-preview" style="padding:10px">Пользователи не найдены</div>`;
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
    const requestId = ++searchRequestId;
    if (!/^[a-z0-9_]{2,24}$/.test(query)) {
      closeSearchResults();
      return;
    }
    renderSearchResults([], "Ищем аккаунты…");
    try {
      const result = await api(`/api/users?q=${encodeURIComponent(query)}`);
      if (requestId === searchRequestId && elements.search.value.trim().replace(/^@/, "").toLowerCase() === query) {
        renderSearchResults(result.users);
      }
    } catch (error) {
      if (requestId === searchRequestId) renderSearchResults([], error.message);
    }
  }

  function setAuthMode(mode) {
    authMode = mode;
    editingProfile = false;
    const isLogin = mode === "login";
    document.querySelectorAll(".registration-only").forEach(element => { element.hidden = isLogin; });
    document.getElementById("myProfileTabs").hidden = true;
    document.getElementById("myProfileSettingsPanel").hidden = false;
    document.getElementById("myGiftsSection").hidden = true;
    document.getElementById("myStoriesSection").hidden = true;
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

  function openProfileEditor(initialTab = "settings") {
    editingProfile = true;
    document.querySelectorAll(".registration-only").forEach(element => { element.hidden = false; });
    document.getElementById("setupTitle").textContent = "Ваш профиль";
    document.getElementById("setupDescription").textContent = "Изменения профиля будут видны в поиске и чатах.";
    document.getElementById("setupSubmit").textContent = "Сохранить профиль";
    document.getElementById("authSwitch").hidden = true;
    document.querySelector(".auth-password").hidden = true;
    document.getElementById("password").required = false;
    document.getElementById("firstName").required = true;
    document.getElementById("myProfileTabs").hidden = false;
    document.getElementById("myGiftsSection").hidden = false;
    document.getElementById("myStoriesSection").hidden = false;
    setProfileTab(initialTab);
    renderProfile();
    loadProfileGifts(user.id, "myGiftsList");
    loadStories().catch(error => showToast(error.message));
    elements.overlay.hidden = false;
    setTimeout(() => {
      if (initialTab === "settings") document.getElementById("firstName").focus();
      else document.querySelector(`[data-profile-tab="${initialTab}"]`)?.focus();
    }, 0);
  }

  function showAuth(mode = "register") {
    user = null;
    clearTimeout(dailyTasksRefreshTimer);
    clearTimeout(dailyTasksExpiryTimer);
    privacySettings = { ...defaultPrivacySettings };
    privacySettingsLoaded = false;
    renderPrivacySettings();
    setAccountChatSettings({
      msgColorOwn: defaultSettings.msgColorOwn,
      msgColorOther: defaultSettings.msgColorOther,
      msgBrightnessOwn: defaultSettings.msgBrightnessOwn,
      msgBrightnessOther: defaultSettings.msgBrightnessOther
    });
    applySettings();
    storyGroups = [];
    document.getElementById("myStoriesSection").hidden = true;
    dailyTasks = [];
    dailyTasksLoading = false;
    dailyTasksLoadError = "";
    renderDailyTasks();
    document.getElementById("peerStoriesSection").hidden = true;
    renderStories();
    floxStarsBalance = "0";
    renderFloxStarsBalance();
    chats = [];
    selectedConversationId = null;
    appShell.classList.remove("chat-selected", "search-open");
    selectedPeer = null;
    setComposerEnabled(false);
    renderChats();
    renderWelcome();
    setAuthMode(mode);
    elements.overlay.hidden = false;
  }

  function applyUser(nextUser) {
    user = nextUser;
    dailyTasks = [];
    renderDailyTasks();
    clearInterval(presenceRefreshTimer);
    presenceRefreshTimer = setInterval(() => {
      renderChats();
      renderContactPresence();
    }, 60_000);
    setAccountChatSettings(user.chatSettings);
    clearTimeout(dailyClickRefreshTimer);
    elements.overlay.hidden = true;
    renderProfile();
    renderWallpaperChoices();
    applySettings();
    loadPrivacySettings().catch(error => showToast(error.message));
    loadFloxStarsBalance().catch(error => showToast(error.message));
    loadDailyClicks().catch(error => showToast(error.message));
    loadDailyTasks().catch(error => showToast(error.message));
    loadStories().catch(error => showToast(error.message));
    loadChats().then(connectSocket).catch(error => showToast(error.message));
    setComposerEnabled(false);
  }

  function applyUserStatus(userId, status) {
    const normalizedId = String(userId);
    if (user && String(user.id) === normalizedId) {
      user.status = status;
      renderProfile();
    }
    chats.forEach(chat => {
      if (String(chat.id) === normalizedId) chat.status = status;
    });
    if (selectedPeer && String(selectedPeer.id) === normalizedId) {
      selectedPeer.status = status;
      const contactUserStatus = document.getElementById("contactUserStatus");
      contactUserStatus.textContent = status;
      contactUserStatus.hidden = !status;
      const peerProfileStatus = document.getElementById("peerProfileStatus");
      peerProfileStatus.textContent = status;
      peerProfileStatus.hidden = !status;
    }
    renderChats();
  }

  function applyUserAvatarFrame(userId, avatarFrame) {
    const normalizedId = String(userId);
    if (user && String(user.id) === normalizedId) {
      user.avatarFrame = avatarFrame;
      renderProfile();
    }
    chats.forEach(chat => {
      if (String(chat.id) === normalizedId) chat.avatarFrame = avatarFrame;
    });
    if (selectedPeer && String(selectedPeer.id) === normalizedId) {
      selectedPeer.avatarFrame = avatarFrame;
      document.getElementById("contactAvatar").innerHTML = avatarMarkup(selectedPeer);
      document.getElementById("peerProfileAvatar").innerHTML = avatarMarkup(selectedPeer);
    }
    storyGroups.forEach(group => {
      if (String(group.user.id) === normalizedId) group.user.avatarFrame = avatarFrame;
    });
    currentMessages.forEach(message => {
      if (String(message.sender?.id) === normalizedId) message.sender.avatarFrame = avatarFrame;
    });
    forwardPeopleById.forEach(person => {
      if (String(person.id) === normalizedId) person.avatarFrame = avatarFrame;
    });
    renderChats();
    renderStories();
    if (selectedConversationId) renderMessages(currentMessages, false);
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
      payload.about = document.getElementById("aboutText").value;
      payload.statusEmoji = document.getElementById("statusEmoji").value;
      payload.statusText = document.getElementById("statusText").value;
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
        document.getElementById("myStoriesSection").hidden = true;
        await loadChats();
        elements.overlay.hidden = true;
        showToast("Профиль обновлён");
      } else {
        if (authMode === "register") {
          appSettings.language = "ru";
          saveSettings();
          applyLanguage();
        }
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

  async function compressStoryImage(file) {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Не удалось обработать фото");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      let blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.9));
      if (!blob) throw new Error("Не удалось обработать фото");
      while (blob.size > 10 * 1024 * 1024 && Math.max(canvas.width, canvas.height) > 320) {
        canvas.width = Math.max(1, Math.round(canvas.width * 0.75));
        canvas.height = Math.max(1, Math.round(canvas.height * 0.75));
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.75));
        if (!blob) throw new Error("Не удалось обработать фото");
      }
      if (blob.size > 10 * 1024 * 1024) throw new Error("Размер фото не должен превышать 10 МБ");
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Не удалось прочитать фото"));
        reader.readAsDataURL(blob);
      });
    } finally {
      bitmap.close();
    }
  }

  async function uploadStory(file) {
    if (!isProUser()) {
      showToast("Доступно только для Flox Pro");
      return;
    }
    if (!file.type.startsWith("image/")) {
      showToast("Выберите фото");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast("Размер исходного фото не должен превышать 10 МБ");
      return;
    }
    const button = document.getElementById("addStoryButton");
    button.disabled = true;
    try {
      const mediaUrl = await compressStoryImage(file);
      const result = await api("/api/stories", {
        method: "POST",
        body: JSON.stringify({ mediaUrl })
      });
      await loadStories();
      document.getElementById("myStoriesSection").hidden = false;
      showToast("История добавлена на 24 часа");
      openStory(user.id, currentUserStories()?.stories.findIndex(story => story.id === result.story.id) ?? 0);
    } catch (error) {
      showToast(error.message || "Не удалось загрузить историю");
    } finally {
      button.disabled = false;
      elements.storyFileInput.value = "";
    }
  }

  systemThemeQuery = window.matchMedia("(prefers-color-scheme: light)");
  systemThemeQuery.addEventListener("change", () => {
    if (appSettings.theme === "system") applyTheme();
  });
  renderWallpaperChoices();
  applySettings();
  document.getElementById("languageSelect").addEventListener("change", event => {
    appSettings.language = supportedLanguages.includes(event.target.value) ? event.target.value : "ru";
    saveSettings();
    applySettings();
    renderChats();
    if (currentMessages.length) renderMessages(currentMessages, false);
    renderPinnedMessages();
    if (user) renderFloxProStatus();
    if (user) renderProfile();
    renderDailyTasks();
  });

  document.getElementById("settingsButton").addEventListener("click", () => {
    document.getElementById("settingsMainView").hidden = false;
    document.getElementById("privacyDetailView").hidden = true;
    document.querySelector(".settings-card[role='dialog']").setAttribute("aria-labelledby", "settingsTitle");
    document.getElementById("settingsOverlay").hidden = false;
    document.getElementById("closeSettings").focus();
    renderFloxProStatus();
    document.getElementById("connectionSecurityStatus").textContent = location.protocol === "https:"
      ? translateText("Защищённое HTTPS-соединение")
      : translateText("Соединение не использует HTTPS");
    if (user && !privacySettingsLoaded) loadPrivacySettings().catch(error => showToast(error.message));
    if (user) loadDailyClicks().catch(error => showToast(error.message));
    if (user) loadDailyTasks().catch(error => showToast(error.message));
    else renderDailyClicks();
  });
  document.getElementById("claimDailyClick").addEventListener("click", claimDailyClick);
  document.getElementById("closeSettings").addEventListener("click", () => {
    document.getElementById("settingsOverlay").hidden = true;
    document.getElementById("settingsButton").focus();
  });
  document.getElementById("settingsOverlay").addEventListener("click", event => {
    if (event.target.id === "settingsOverlay") document.getElementById("settingsOverlay").hidden = true;
  });
  document.getElementById("editProfileFromSettings").addEventListener("click", () => {
    document.getElementById("settingsOverlay").hidden = true;
    openProfileEditor("settings");
  });
  document.getElementById("openProfileDetailsFromSettings").addEventListener("click", () => {
    document.getElementById("settingsOverlay").hidden = true;
    openProfileEditor("about");
  });
  document.getElementById("dailyTasksList").addEventListener("click", event => {
    if (!event.target.closest("[data-retry-daily-tasks]")) return;
    loadDailyTasks().catch(error => showToast(error.message));
  });
  document.getElementById("privacyBack").addEventListener("click", () => {
    document.getElementById("privacyDetailView").hidden = true;
    document.getElementById("settingsMainView").hidden = false;
    document.querySelector(".settings-card[role='dialog']").setAttribute("aria-labelledby", "settingsTitle");
    document.querySelector(`[data-privacy-setting="${selectedPrivacySetting}"]`)?.focus();
  });
  document.querySelectorAll("[data-privacy-setting]").forEach(button => {
    button.addEventListener("click", () => {
      const setting = button.dataset.privacySetting;
      const definition = privacySettingDefinitions[setting];
      if (!definition) return;
      selectedPrivacySetting = setting;
      document.getElementById("settingsMainView").hidden = true;
      document.getElementById("privacyDetailView").hidden = false;
      document.querySelector(".settings-card[role='dialog']").setAttribute("aria-labelledby", "privacyDetailTitle");
      document.getElementById("privacyDetailTitle").textContent = definition.title;
      document.getElementById("privacyChoices").setAttribute("aria-label", definition.title);
      renderPrivacySettings();
      document.querySelector(`[data-privacy-value="${privacySettings[setting]}"]`)?.focus();
      if (user && !privacySettingsLoaded) loadPrivacySettings().catch(error => showToast(error.message));
    });
  });
  document.querySelectorAll("[data-privacy-value]").forEach(choice => {
    choice.addEventListener("click", () => {
      if (!selectedPrivacySetting || !Object.hasOwn(privacySettingDefinitions, selectedPrivacySetting)) return;
      savePrivacySetting(selectedPrivacySetting, choice.dataset.privacyValue);
    });
  });
  document.getElementById("openFloxStars").addEventListener("click", async () => {
    document.getElementById("floxstarsOverlay").hidden = false;
    document.getElementById("closeFloxStars").focus();
    try {
      await loadFloxStarsBalance();
    } catch (error) {
      showToast(error.message);
    }
  });
  const closeFloxStars = () => {
    document.getElementById("floxstarsOverlay").hidden = true;
    document.getElementById("openFloxStars").focus();
  };
  document.getElementById("closeFloxStars").addEventListener("click", closeFloxStars);
  document.getElementById("floxstarsOverlay").addEventListener("click", event => {
    if (event.target.id === "floxstarsOverlay") closeFloxStars();
  });
  document.getElementById("openWallpapers").addEventListener("click", () => {
    document.getElementById("wallpaperOverlay").hidden = false;
    document.getElementById("closeWallpapers").focus();
  });
  document.getElementById("closeWallpapers").addEventListener("click", () => {
    document.getElementById("wallpaperOverlay").hidden = true;
    document.getElementById("openWallpapers").focus();
  });
  document.getElementById("wallpaperOverlay").addEventListener("click", event => {
    if (event.target.id === "wallpaperOverlay") document.getElementById("wallpaperOverlay").hidden = true;
  });
  document.getElementById("wallpaperGrid").addEventListener("click", event => {
    if (event.target.closest("[data-wallpaper]")) document.getElementById("wallpaperOverlay").hidden = true;
  });
  document.getElementById("purchaseFloxPro").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const result = await api("/api/flox-pro/purchase", { method: "POST" });
      floxStarsBalance = String(result.balance);
      user = result.user;
      renderFloxStarsBalance();
      renderProfile();
      renderWallpaperChoices();
      applySettings();
      await loadChats();
      showToast("Flox Pro активирован на 30 дней!");
    } catch (error) {
      showToast(error.message);
      button.disabled = isProUser();
    }
  });
  document.getElementById("avatarBgChoices").addEventListener("click", async event => {
    const button = event.target.closest("[data-avatar-bg-choice]");
    if (!button) return;
    if (!isProUser()) {
      showToast("Доступно только для Flox Pro");
      return;
    }
    avatarBgPending = true;
    renderAvatarBackgroundChoices();
    try {
      const avatarBg = button.dataset.avatarBgChoice || null;
      const result = await api("/api/me/avatar-bg", {
        method: "PUT",
        body: JSON.stringify({ avatarBg })
      });
      user = result.user;
      renderProfile();
      await loadChats();
      showToast("Фон аватарки обновлён");
    } catch (error) {
      showToast(error.message);
    } finally {
      avatarBgPending = false;
      renderAvatarBackgroundChoices();
    }
  });
  document.getElementById("avatarFrameChoices").addEventListener("click", async event => {
    const button = event.target.closest("[data-avatar-frame-choice]");
    if (!button) return;
    if (!isProUser()) {
      showToast("Доступно только для Flox Pro");
      return;
    }
    avatarFramePending = true;
    renderAvatarFrameChoices();
    try {
      const avatarFrame = button.dataset.avatarFrameChoice || null;
      const result = await api("/api/me/avatar-frame", {
        method: "PUT",
        body: JSON.stringify({ avatarFrame })
      });
      user = result.user;
      renderProfile();
      await loadChats();
      showToast("Рамка аватарки обновлена");
    } catch (error) {
      showToast(error.message);
    } finally {
      avatarFramePending = false;
      renderAvatarFrameChoices();
    }
  });
  document.getElementById("chooseWallpaperPhoto").addEventListener("click", () => {
    document.getElementById("wallpaperFile").click();
  });
  document.getElementById("wallpaperFile").addEventListener("change", () => {
    const file = document.getElementById("wallpaperFile").files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
      showToast("Выберите изображение размером до 8 МБ");
      document.getElementById("wallpaperFile").value = "";
      return;
    }
    if (wallpaperImageUrl) URL.revokeObjectURL(wallpaperImageUrl);
    wallpaperImageUrl = URL.createObjectURL(file);
    applyWallpaper("gallery");
    document.getElementById("wallpaperOverlay").hidden = true;
    document.getElementById("wallpaperFile").value = "";
    showToast("Обои чата обновлены");
  });
  document.getElementById("messageTextSize").addEventListener("input", event => {
    const maxSize = user && !isProUser() ? 24 : 30;
    appSettings.messageTextSize = Math.min(Number(event.target.value), maxSize);
    event.target.max = String(maxSize);
    event.target.value = String(appSettings.messageTextSize);
    document.getElementById("messageTextSizeValue").value = `${appSettings.messageTextSize}px`;
    document.documentElement.style.setProperty("--message-font-size", `${appSettings.messageTextSize}px`);
    saveSettings();
  });
  document.querySelectorAll("[data-msg-color-group]").forEach(palette => {
    palette.addEventListener("click", async event => {
      const button = event.target.closest("[data-msg-color]");
      if (!button || !user || chatSettingsSaving) return;
      const side = palette.dataset.msgColorGroup === "own" ? "Own" : "Other";
      appSettings[`msgColor${side}`] = button.dataset.msgColor;
      applySettings();
      await persistChatSettings();
    });
  });
  document.querySelectorAll("[data-msg-brightness]").forEach(input => {
    input.addEventListener("input", () => {
      const side = input.dataset.msgBrightness === "own" ? "Own" : "Other";
      appSettings[`msgBrightness${side}`] = Number(input.value);
      applySettings();
    });
    input.addEventListener("change", () => persistChatSettings());
  });
  document.getElementById("nameColorPalette").addEventListener("click", event => {
    const button = event.target.closest("[data-name-color]");
    if (!button) return;
    if (button.dataset.proOnly === "true" && !isProUser()) {
      showToast("Расширенная палитра доступна только с Flox Pro");
      return;
    }
    appSettings.nameColor = button.dataset.nameColor;
    document.documentElement.style.setProperty("--name-color", appSettings.nameColor);
    document.querySelectorAll("[data-name-color]").forEach(choice => {
      choice.setAttribute("aria-pressed", String(choice === button));
    });
    saveSettings();
  });
  document.getElementById("themePicker").addEventListener("click", event => {
    const button = event.target.closest("[data-theme-choice]");
    if (!button) return;
    appSettings.theme = button.dataset.themeChoice;
    applyTheme();
    saveSettings();
  });
  document.getElementById("floatingChats").addEventListener("click", event => {
    document.querySelectorAll(".floating-nav button").forEach(button => button.removeAttribute("aria-current"));
    event.currentTarget.setAttribute("aria-current", "page");
    if (selectedConversationId) {
      selectedConversationId = null;
      selectedPeer = null;
      appShell.classList.remove("chat-selected");
      renderWelcome();
      setComposerEnabled(false);
      renderChats();
    }
  });
  document.getElementById("floatingProfile").addEventListener("click", event => {
    document.querySelectorAll(".floating-nav button").forEach(button => button.removeAttribute("aria-current"));
    event.currentTarget.setAttribute("aria-current", "page");
    openProfileEditor("about");
  });
  document.getElementById("floatingSettings").addEventListener("click", event => {
    document.querySelectorAll(".floating-nav button").forEach(button => button.removeAttribute("aria-current"));
    event.currentTarget.setAttribute("aria-current", "page");
    document.getElementById("settingsButton").click();
  });
  document.getElementById("snowToggle").addEventListener("click", event => {
    appSettings.snowEnabled = event.currentTarget.getAttribute("aria-checked") !== "true";
    applySettings();
    saveSettings();
  });
  document.getElementById("cacheCleanupToggle").addEventListener("click", event => {
    appSettings.autoCleanup = event.currentTarget.getAttribute("aria-checked") !== "true";
    applySettings();
    saveSettings();
  });
  document.getElementById("cacheCleanupFrequency").addEventListener("change", event => {
    appSettings.cleanupFrequency = event.target.value;
    saveSettings();
  });
  document.getElementById("mediaRetention").addEventListener("change", event => {
    appSettings.mediaRetention = event.target.value;
    saveSettings();
  });
  document.getElementById("clearCache").addEventListener("click", () => {
    appSettings.cacheSize = 0;
    const cacheUnit = ["ru", "uk"].includes(appSettings.language) ? "МБ" : "MB";
    document.getElementById("cacheSize").textContent = `0 ${cacheUnit}`;
    saveSettings();
    showToast("Кэш Floxgram очищен");
  });
  document.getElementById("resetChatSettings").addEventListener("click", async () => {
    if (!window.confirm("Сбросить настройки чатов?")) return;
    appSettings.messageTextSize = defaultSettings.messageTextSize;
    appSettings.wallpaper = defaultSettings.wallpaper;
    appSettings.snowEnabled = defaultSettings.snowEnabled;
    appSettings.msgColorOwn = defaultSettings.msgColorOwn;
    appSettings.msgColorOther = defaultSettings.msgColorOther;
    appSettings.msgBrightnessOwn = defaultSettings.msgBrightnessOwn;
    appSettings.msgBrightnessOther = defaultSettings.msgBrightnessOther;
    appSettings.nameColor = defaultSettings.nameColor;
    appSettings.theme = defaultSettings.theme;
    if (wallpaperImageUrl) {
      URL.revokeObjectURL(wallpaperImageUrl);
      wallpaperImageUrl = "";
    }
    applySettings();
    saveSettings();
    if (await persistChatSettings(false)) showToast("Настройки чатов сброшены");
  });
  setInterval(async () => {
    if (!user?.isPro || !user.proExpiresAt || Date.parse(user.proExpiresAt) > Date.now()) return;
    try {
      const result = await api("/api/me");
      user = result.user;
      renderProfile();
      renderWallpaperChoices();
      applySettings();
      await loadChats();
      showToast("Подписка Flox Pro завершилась");
    } catch (error) {
      console.error("Не удалось обновить статус Flox Pro:", error);
    }
  }, 30_000);
  document.addEventListener("keydown", event => {
    const verifiedBadge = event.target.closest?.("[data-verified]");
    if (verifiedBadge && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      event.stopPropagation();
      showToast("Официальный аккаунт Floxgram");
      return;
    }
    if (event.key !== "Escape") return;
    if (appShell.classList.contains("search-open")) {
      appShell.classList.remove("search-open");
      closeSearchResults();
      return;
    }
    const wallpaperOverlay = document.getElementById("wallpaperOverlay");
    const settingsOverlay = document.getElementById("settingsOverlay");
    const peerProfileOverlay = document.getElementById("peerProfileOverlay");
    const floxstarsOverlay = document.getElementById("floxstarsOverlay");
    if (!elements.forwardOverlay.hidden) closeForwardDialog();
    else if (!floxstarsOverlay.hidden) closeFloxStars();
    else if (!peerProfileOverlay.hidden) peerProfileOverlay.hidden = true;
    else if (!wallpaperOverlay.hidden) wallpaperOverlay.hidden = true;
    else if (!settingsOverlay.hidden) settingsOverlay.hidden = true;
  });

  elements.forwardSearch.addEventListener("input", searchForwardTargets);
  elements.forwardTargets.addEventListener("click", event => {
    const button = event.target.closest?.("[data-forward-user]");
    if (!button) return;
    const target = forwardPeopleById.get(button.dataset.forwardUser);
    if (target) forwardMessage(button.dataset.forwardUser, target);
  });
  document.getElementById("closeForwardDialog").addEventListener("click", closeForwardDialog);
  elements.forwardOverlay.addEventListener("click", event => {
    if (event.target === elements.forwardOverlay) closeForwardDialog();
  });

  elements.setupForm.addEventListener("submit", submitAuth);
  document.getElementById("statusText").addEventListener("input", event => {
    const input = event.currentTarget;
    const characters = Array.from(input.value);
    if (characters.length > 30) input.value = characters.slice(0, 30).join("");
  });
  document.getElementById("authSwitch").addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));
  document.getElementById("editProfile").addEventListener("click", openProfileEditor);
  document.getElementById("profileButton").addEventListener("click", () => openProfileEditor("about"));
  document.getElementById("myProfileTabs").addEventListener("click", event => {
    const button = event.target.closest?.("[data-profile-tab]");
    if (button) setProfileTab(button.dataset.profileTab);
  });
  const myGiftsList = document.getElementById("myGiftsList");
  const peerGiftsList = document.getElementById("peerGiftsList");
  [myGiftsList, peerGiftsList].forEach(container => {
    container.addEventListener("click", event => {
      const button = event.target.closest?.("[data-gift-visibility]");
      if (button) changeGiftVisibility(button, container);
    });
  });
  const openPeerProfile = () => {
    if (!selectedPeer) return;
    const fullName = [selectedPeer.firstName, selectedPeer.lastName].filter(Boolean).join(" ");
    document.getElementById("peerProfileAvatar").innerHTML = avatarMarkup(selectedPeer);
    document.getElementById("peerProfileName").textContent = fullName;
    document.getElementById("peerProfileVerified").innerHTML = `${verifiedBadgeMarkup(selectedPeer, true)}${proBadgeMarkup(selectedPeer)}`;
    document.getElementById("peerProfileUsername").textContent = `@${selectedPeer.username}`;
    document.getElementById("peerProfileAbout").textContent = selectedPeer.about || "";
    const streakBadge = document.getElementById("peerStreakBadge");
    streakBadge.textContent =
      `🔥 ${Number(selectedPeer.streakDays || 0)} ${streakLabel(Number(selectedPeer.streakDays || 0))}`;
    streakBadge.hidden = false;
    const peerProfileStatus = document.getElementById("peerProfileStatus");
    peerProfileStatus.textContent = selectedPeer.status || "";
    peerProfileStatus.hidden = !selectedPeer.status;
    const aliases = collectibleUsernames(selectedPeer);
    const peerAliases = document.getElementById("peerProfileAliases");
    peerAliases.hidden = aliases.length === 0;
    peerAliases.innerHTML = aliases.length
      ? `Коллекционные юзернеймы: ${collectibleUsernamesMarkup(selectedPeer)}`
      : "";
    renderPeerStories();
    loadProfileGifts(selectedPeer.id, "peerGiftsList");
    setProfileTab("about", true);
    document.getElementById("peerProfileOverlay").hidden = false;
    document.getElementById("closePeerProfile").focus();
    api("/api/daily-tasks/profile-visit", {
      method: "POST",
      body: JSON.stringify({ userId: selectedPeer.id })
    }).then(() => loadDailyTasks()).catch(error => showToast(error.message));
  };
  document.getElementById("contactAvatar").addEventListener("click", openPeerProfile);
  document.getElementById("contactProfileButton").addEventListener("click", openPeerProfile);
  const closePeerProfile = () => {
    document.getElementById("peerProfileOverlay").hidden = true;
  };
  document.getElementById("closePeerProfile").addEventListener("click", closePeerProfile);
  document.getElementById("peerProfileOverlay").addEventListener("click", event => {
    if (event.target.id === "peerProfileOverlay") closePeerProfile();
  });
  document.getElementById("peerProfileTabs").addEventListener("click", event => {
    const button = event.target.closest?.("[data-peer-profile-tab]");
    if (button) setProfileTab(button.dataset.peerProfileTab, true);
  });
  elements.storiesStrip.addEventListener("click", event => {
    const addStory = event.target.closest?.("[data-add-story]");
    if (addStory) {
      if (!isProUser()) {
        showToast("Доступно только для Flox Pro");
        return;
      }
      elements.storyFileInput.click();
      return;
    }
    const storyButton = event.target.closest?.("[data-story-user]");
    if (storyButton) openStory(storyButton.dataset.storyUser, Number(storyButton.dataset.storyIndex || 0));
  });
  ["myStoriesList", "peerStoriesList"].forEach(id => {
    document.getElementById(id).addEventListener("click", event => {
      const storyButton = event.target.closest?.("[data-story-user]");
      if (storyButton) openStory(storyButton.dataset.storyUser, Number(storyButton.dataset.storyIndex || 0));
    });
  });
  document.getElementById("addStoryButton").addEventListener("click", () => {
    if (!isProUser()) {
      showToast("Доступно только для Flox Pro");
      return;
    }
    elements.storyFileInput.click();
  });
  document.getElementById("closeStoryViewer").addEventListener("click", closeStoryViewer);
  document.getElementById("storyViewerOverlay").addEventListener("click", event => {
    if (event.target.id === "storyViewerOverlay") closeStoryViewer();
  });
  document.getElementById("previousStory").addEventListener("click", () => {
    if (storyViewerIndex > 0) {
      storyViewerIndex -= 1;
      renderStoryViewer();
    }
  });
  document.getElementById("nextStory").addEventListener("click", () => {
    const group = storyGroups.find(item => String(item.user.id) === storyViewerUserId);
    if (group && storyViewerIndex < group.stories.length - 1) {
      storyViewerIndex += 1;
      renderStoryViewer();
    }
  });
  document.getElementById("storyViewerImage").addEventListener("error", () => {
    showToast("История истекла или фото недоступно");
    closeStoryViewer();
  });
  document.addEventListener("click", event => {
    if (!event.target.closest?.("[data-verified]")) return;
    event.preventDefault();
    event.stopPropagation();
    showToast("Официальный аккаунт Floxgram");
  }, true);
  document.getElementById("searchFocus").addEventListener("click", () => {
    if (window.matchMedia("(max-width: 700px)").matches && appShell.classList.contains("chat-selected")) {
      appShell.classList.add("search-open");
    }
    elements.search.focus();
  });
  document.getElementById("newChat").addEventListener("click", () => elements.search.focus());
  document.getElementById("playMinesweeper").addEventListener("click", async () => {
    const button = document.getElementById("playMinesweeper");
    button.disabled = true;
    try {
      const result = await api("/api/bots/minesweeper/chat", { method: "POST" });
      await loadChats();
      await selectChat(result.conversationId);
    } catch (error) {
      showToast(error.message);
    } finally {
      button.disabled = false;
    }
  });

  elements.search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(searchUsers, 250);
  });
  elements.search.addEventListener("focus", searchUsers);
  document.addEventListener("click", event => {
    if (!event.target.closest(".search-wrap")) closeSearchResults();
    if (!event.target.closest(".search-wrap, #searchFocus")) appShell.classList.remove("search-open");
    if (!event.target.closest("#stickerPanel") && !event.target.closest("#stickerButton")) {
      elements.stickerPanel.classList.remove("open");
    }
    if (!event.target.closest("#giftPanel") && !event.target.closest("#giftButton")) {
      elements.giftPanel.classList.remove("open");
    }
    if (!event.target.closest(".reaction-picker, [data-reaction-toggle]")) {
      elements.messages.querySelectorAll(".reaction-picker.open").forEach(panel => panel.classList.remove("open"));
    }
  });

  elements.messages.addEventListener("click", event => {
    const pinButton = event.target.closest?.("[data-pin-message]");
    if (pinButton) {
      const messageElement = pinButton.closest("[data-message]");
      if (!messageElement) return;
      const pinned = currentPinnedMessages.some(message =>
        String(message.messageId) === String(messageElement.dataset.message)
      );
      togglePinnedMessage(messageElement.dataset.message, pinned, pinButton);
      return;
    }
    const deleteButton = event.target.closest?.("[data-delete-message]");
    if (deleteButton) {
      const messageElement = deleteButton.closest("[data-message]");
      if (messageElement) deleteMessage(messageElement.dataset.message, deleteButton);
      return;
    }
    const forwardButton = event.target.closest?.("[data-forward-message]");
    if (forwardButton) {
      const messageElement = forwardButton.closest("[data-message]");
      if (messageElement) openForwardDialog(messageElement.dataset.message);
      return;
    }
    const target = event.target.closest?.("[data-reaction-toggle], [data-reaction-emoji]");
    if (!target) return;
    const messageElement = target.closest("[data-message]");
    if (!messageElement) return;
    if (target.hasAttribute("data-reaction-toggle")) {
      const picker = messageElement.querySelector(".reaction-picker");
      const shouldOpen = !picker.classList.contains("open");
      elements.messages.querySelectorAll(".reaction-picker.open").forEach(panel => panel.classList.remove("open"));
      if (shouldOpen) picker.classList.add("open");
      return;
    }
    const emoji = target.dataset.reactionEmoji;
    if (!reactionEmojis.includes(emoji)) return;
    messageElement.querySelector(".reaction-picker").classList.remove("open");
    toggleReaction(messageElement.dataset.message, emoji);
  });

  elements.pinnedMessages.addEventListener("click", event => {
    const unpinButton = event.target.closest?.("[data-unpin-message]");
    if (unpinButton) {
      togglePinnedMessage(unpinButton.dataset.unpinMessage, true, unpinButton);
      return;
    }
    const pinnedLink = event.target.closest?.("[data-scroll-pinned]");
    if (pinnedLink) {
      elements.messages.querySelector(`[data-message="${CSS.escape(pinnedLink.dataset.scrollPinned)}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  elements.messageInput.addEventListener("focus", () => {
    elements.stickerPanel.classList.remove("open");
    elements.giftPanel.classList.remove("open");
    requestAnimationFrame(scrollMessagesToBottom);
  });
  elements.messageInput.addEventListener("input", updateTyping);
  elements.messageInput.addEventListener("blur", stopTyping);

  document.getElementById("messageForm").addEventListener("submit", event => {
    event.preventDefault();
    const body = elements.messageInput.value.trim();
    if (!body || !selectedPeer) return;
    if (selectedPeer.isBot) {
      const conversationId = selectedConversationId;
      const submitButton = document.querySelector("#messageForm [type=submit]");
      submitButton.disabled = true;
      elements.messageInput.disabled = true;
      api("/api/bots/minesweeper/command", {
        method: "POST",
        body: JSON.stringify({ conversationId, command: body })
      }).then(result => {
        if (selectedConversationId === String(result.conversationId)) {
          for (const message of result.messages) {
            if (!currentMessages.some(item => String(item.id) === String(message.id))) {
              currentMessages.push(message);
              updateChatPreview(result.conversationId, message);
            }
          }
          renderMessages(currentMessages);
          elements.messageInput.value = "";
        }
      }).catch(error => showToast(error.message)).finally(() => {
        submitButton.disabled = !selectedPeer;
        elements.messageInput.disabled = !selectedPeer;
      });
      return;
    }
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      if (body && socket?.readyState !== WebSocket.OPEN) showToast("Нет соединения. Переподключаемся…");
      return;
    }
    stopTyping();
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
    elements.giftPanel.classList.remove("open");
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

  function renderGiftPanel() {
    const recipient = selectedPeer
      ? [selectedPeer.firstName, selectedPeer.lastName].filter(Boolean).join(" ")
      : "собеседнику";
    elements.giftPanel.innerHTML = `
      <div class="gift-panel-heading"><span>${escapeHTML(translateText("Подарок для"))} ${escapeHTML(recipient)}</span><span class="gift-panel-balance" id="giftPanelBalance">${escapeHTML(floxStarsBalance)} ⭐</span></div>
      ${floxStarsGifts.map(gift => `
        <button class="gift-option" type="button" data-gift="${gift.type}">
          ${giftIcon(gift, "gift-option-emoji")}
          <span class="gift-option-copy"><span>${escapeHTML(gift.name)}</span>${gift.subtitle ? `<span class="gift-option-subtitle">${escapeHTML(gift.subtitle)}</span>` : ""}${gift.description ? `<span class="gift-option-subtitle">${escapeHTML(gift.description)}</span>` : ""}<span class="gift-option-cost">${gift.starsCost} ⭐</span></span>
        </button>
      `).join("")}`;
  }

  function renderGiftDetail() {
    if (!giftDetailState) return;
    const { gift, recipient } = giftDetailState;
    document.getElementById("giftDetailRecipient").textContent =
      `${translateText("Подарок для")} ${[recipient.firstName, recipient.lastName].filter(Boolean).join(" ") || recipient.username}`;
    document.getElementById("giftDetailPreview").innerHTML = giftIcon(gift, "gift-detail-preview-emoji");
    document.getElementById("giftDetailName").textContent = gift.name;
    document.getElementById("giftDetailPrice").textContent = `${gift.starsCost} ${translateText("floxstars")}`;
    document.getElementById("giftDetailStatus").textContent = "";
    document.getElementById("sendGiftButton").textContent = `${translateText("Отправить подарок за")} ${gift.starsCost} ${translateText("floxstars")}`;
    document.getElementById("giftDetailMessage").value = "";
    const hideSenderSwitch = document.getElementById("giftDetailHideSender");
    hideSenderSwitch.checked = false;
    hideSenderSwitch.setAttribute("aria-checked", "false");
    const previousGift = currentMessages.find(message =>
      String(message.senderId) === String(user.id) && parseGift(message.body)?.type === gift.type
    );
    const viewButton = document.getElementById("viewSentGift");
    viewButton.hidden = !previousGift;
    viewButton.dataset.messageId = previousGift ? String(previousGift.id) : "";
  }

  function openGiftDetail(giftType) {
    const gift = floxStarsGifts.find(item => item.type === giftType);
    if (!gift || !selectedPeer) return;
    const requestId = crypto.randomUUID?.();
    if (!requestId) {
      showToast("Браузер не поддерживает безопасную отправку подарков");
      return;
    }
    giftDetailState = { gift, recipient: selectedPeer, requestId, pending: false };
    renderGiftDetail();
    elements.giftDetailOverlay.hidden = false;
    document.getElementById("sendGiftButton").focus();
  }

  function closeGiftDetail() {
    if (giftDetailState?.pending) return;
    elements.giftDetailOverlay.hidden = true;
    giftDetailState = null;
  }

  async function sendGift() {
    const detail = giftDetailState;
    if (!detail || detail.pending) return;
    if (BigInt(floxStarsBalance) < BigInt(detail.gift.starsCost)) {
      document.getElementById("giftDetailStatus").textContent = translateText("Недостаточно floxstars");
      showToast("Недостаточно floxstars");
      return;
    }

    const sendButton = document.getElementById("sendGiftButton");
    const closeButton = document.getElementById("closeGiftDetail");
    const messageInput = document.getElementById("giftDetailMessage");
    const hideSender = document.getElementById("giftDetailHideSender").checked;
    detail.pending = true;
    sendButton.disabled = true;
    sendButton.textContent = translateText("Отправляем подарок…");
    closeButton.disabled = true;
    try {
      const result = await api("/api/gifts", {
        method: "POST",
        body: JSON.stringify({
          recipientId: detail.recipient.id,
          giftType: detail.gift.type,
          message: messageInput.value.trim(),
          hideSender,
          requestId: detail.requestId
        })
      });
      if (!/^\d+$/.test(String(result.balance))) throw new Error("Сервер вернул некорректный баланс FloxStars");
      if (!result.message || result.message.kind !== "gift") throw new Error("Сервер вернул некорректное сообщение о подарке");
      floxStarsBalance = String(result.balance);
      renderFloxStarsBalance();
      if (String(selectedPeer?.id) === String(detail.recipient.id)
        && !currentMessages.some(message => String(message.id) === String(result.message.id))) {
        currentMessages.push(result.message);
        renderMessages(currentMessages);
        updateChatPreview(result.conversationId, result.message);
      }
      detail.pending = false;
      closeGiftDetail();
      showToast(`${detail.gift.name} отправлен: −${detail.gift.starsCost} ⭐`);
    } catch (error) {
      document.getElementById("giftDetailStatus").textContent = translateText(error.message);
      showToast(error.message);
    } finally {
      if (giftDetailState === detail) {
        detail.pending = false;
        sendButton.disabled = false;
        sendButton.textContent = `${translateText("Отправить подарок за")} ${detail.gift.starsCost} ${translateText("floxstars")}`;
        closeButton.disabled = false;
      }
    }
  }

  document.getElementById("giftButton").addEventListener("click", () => {
    elements.stickerPanel.classList.remove("open");
    renderGiftPanel();
    elements.giftPanel.classList.toggle("open");
  });
  elements.giftPanel.addEventListener("click", event => {
    const button = event.target.closest("[data-gift]");
    if (button) {
      elements.giftPanel.classList.remove("open");
      openGiftDetail(button.dataset.gift);
    }
  });
  document.getElementById("closeGiftDetail").addEventListener("click", closeGiftDetail);
  elements.giftDetailOverlay.addEventListener("click", event => {
    if (event.target === elements.giftDetailOverlay) closeGiftDetail();
  });
  document.getElementById("sendGiftButton").addEventListener("click", sendGift);
  document.getElementById("giftDetailHideSender").addEventListener("change", event => {
    event.currentTarget.setAttribute("aria-checked", String(event.currentTarget.checked));
  });
  document.getElementById("viewSentGift").addEventListener("click", event => {
    const messageId = event.currentTarget.dataset.messageId;
    closeGiftDetail();
    requestAnimationFrame(() => {
      const message = elements.messages.querySelector(`[data-message="${CSS.escape(messageId)}"]`);
      if (!message) return;
      message.scrollIntoView({ behavior: "smooth", block: "center" });
      message.classList.add("gift-view-highlight");
      setTimeout(() => message.classList.remove("gift-view-highlight"), 1600);
    });
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !elements.giftDetailOverlay.hidden) closeGiftDetail();
  });

  async function logoutFromAccount() {
    if (!window.confirm(translateText("Выйти из аккаунта?"))) return;
    try {
      await api("/api/auth/logout", { method: "POST" });
      user = null;
      clearTimeout(dailyClickRefreshTimer);
      clearTimeout(dailyTasksRefreshTimer);
      clearTimeout(dailyTasksExpiryTimer);
      clearTimeout(typingTimer);
      clearTimeout(peerTypingTimer);
      clearInterval(presenceRefreshTimer);
      typingTargetId = null;
      dailyClicksToday = 0;
      dailyTasks = [];
      renderDailyClicks();
      renderDailyTasks();
      socket?.close();
      socket = null;
      showAuth("login");
    } catch (error) {
      showToast(error.message);
    }
  }
  document.getElementById("logoutButton")?.addEventListener("click", logoutFromAccount);
  document.getElementById("settingsLogoutButton").addEventListener("click", logoutFromAccount);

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
