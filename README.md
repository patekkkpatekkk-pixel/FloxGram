# Floxgram

Новогодний мессенджер с аккаунтами, поиском по username, личными сообщениями в реальном времени, стикерами и отправкой фото.

## Запуск локально

Нужны Node.js 20+ и проект Supabase. Задайте переменные окружения и запустите сервер:

```sh
export DATABASE_URL=postgresql://postgres.<project-ref>:<password>@<session-pooler-host>:5432/postgres
export SUPABASE_URL=https://<project-ref>.supabase.co
export SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
npm ci
npm start
```

`DATABASE_URL` — PostgreSQL URI из **Supabase → Connect → Session pooler** (порт `5432`; transaction pooler на порту `6543` тоже поддерживается). `SUPABASE_SERVICE_ROLE_KEY` используется только для Supabase API-клиента, не для PostgreSQL-подключения. При запуске сервер автоматически применяет [supabase/schema.sql](./supabase/schema.sql), создавая таблицы и индексы. Откройте `http://localhost:10000`. Для переписки зарегистрируйте два аккаунта в разных браузерах или профилях браузера.

## Публикация на Render

В `render.yaml` настроен Render Blueprint для Docker Web Service (сборка из корневого `Dockerfile`), использующий Supabase API.

1. В Supabase откройте **Connect**, выберите **Session pooler** и скопируйте PostgreSQL connection string (порт `5432`). Он содержит пароль базы; если пароль неизвестен, сбросьте его в настройках базы и скопируйте новую строку.
2. Откройте настройки API проекта и скопируйте **Project URL** и серверный **Secret key** (или legacy `service_role` key). Ключ используйте только на сервере — никогда не добавляйте его во frontend или репозиторий.
3. В Render выберите **New → Blueprint**, подключите GitHub-репозиторий и ветку `main`, затем подтвердите создание сервиса.
4. В Render → **Environment** задайте `DATABASE_URL`, `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY`. Сохраните переменные и выполните deploy.

Render создаст веб-сервис `floxgram-chat` и назначит ему публичный URL; обновления ветки `main` будут развёртываться автоматически. При каждом запуске сервер проверяет и автоматически применяет схему базы; WebSocket обеспечивает доставку сообщений онлайн. Если старый Static Site уже опубликован, он не заменяет backend — используйте URL нового Web Service.

Для ручного Docker-деплоя создайте на Render **Web Service**, укажите корень репозитория и файл `Dockerfile`, затем задайте все три переменные в **Environment**. Не передавайте секреты в чат или не сохраняйте их в репозитории.

**Ограничения бесплатного тарифа Render:** веб-сервис может засыпать после простоя. Условия хранения данных и приостановки проекта Supabase зависят от его тарифа; проверьте актуальные ограничения в Supabase. Не используйте бесплатный тариф для единственной копии важных данных.

Пароли хранятся как хеши, сессии — в защищённых HttpOnly-cookie. Фото профиля и сообщения видны другим пользователям сервиса. Фото в чате сжимаются в браузере до JPEG шириной или высотой не более 800 пикселей и хранятся в базе данных.