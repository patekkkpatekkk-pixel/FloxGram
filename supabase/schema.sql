CREATE TABLE IF NOT EXISTS public.users (
  id BIGSERIAL PRIMARY KEY,
  username VARCHAR(24) NOT NULL UNIQUE,
  first_name VARCHAR(40) NOT NULL,
  last_name VARCHAR(40) NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  about VARCHAR(200) NOT NULL DEFAULT '',
  streak_days INTEGER NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  last_login_date DATE,
  avatar TEXT,
  avatar_bg VARCHAR(24),
  avatar_frame VARCHAR(24),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  password_salt VARCHAR(32) NOT NULL,
  password_hash VARCHAR(128) NOT NULL,
  is_pro BOOLEAN NOT NULL DEFAULT false,
  pro_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique_idx ON public.users (username);

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_pro BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS pro_expires_at TIMESTAMPTZ;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS avatar_bg VARCHAR(24);

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS avatar_frame VARCHAR(24);

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT '';

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS about VARCHAR(200) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS streak_days INTEGER NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  ADD COLUMN IF NOT EXISTS last_login_date DATE;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS collectible_usernames TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_bot BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS msg_color_own VARCHAR(7) NOT NULL DEFAULT '#3974ad'
    CHECK (msg_color_own IN ('#243447', '#3b4c63', '#b85c38', '#4b8c68', '#3974ad', '#7654a5', '#d9e2ec', '#616b78', '#f0e8db', '#e48a4a', '#bd5c55', '#536b84'));

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS msg_color_other VARCHAR(7) NOT NULL DEFAULT '#536b84'
    CHECK (msg_color_other IN ('#243447', '#3b4c63', '#b85c38', '#4b8c68', '#3974ad', '#7654a5', '#d9e2ec', '#616b78', '#f0e8db', '#e48a4a', '#bd5c55', '#536b84'));

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS msg_brightness_own SMALLINT NOT NULL DEFAULT 100
    CHECK (msg_brightness_own BETWEEN 50 AND 150);

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS msg_brightness_other SMALLINT NOT NULL DEFAULT 100
    CHECK (msg_brightness_other BETWEEN 50 AND 150);

CREATE TABLE IF NOT EXISTS public.user_privacy_settings (
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  setting VARCHAR(32) NOT NULL CHECK (setting IN (
    'phone', 'last_seen', 'profile_photos', 'forwarding', 'calls',
    'voice_messages', 'messages', 'birthday', 'gifts', 'about'
  )),
  visibility VARCHAR(16) NOT NULL CHECK (visibility IN ('everyone', 'contacts', 'nobody')),
  PRIMARY KEY (user_id, setting)
);

CREATE TABLE IF NOT EXISTS public.floxstars (
  user_id BIGINT PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  balance BIGINT NOT NULL DEFAULT 500 CHECK (balance >= 0)
);

CREATE TABLE IF NOT EXISTS public.daily_clicks (
  user_id BIGINT PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  clicks_today INTEGER NOT NULL DEFAULT 0 CHECK (clicks_today BETWEEN 0 AND 100),
  last_click_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS public.daily_tasks (
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  task_id VARCHAR(32) NOT NULL CHECK (task_id IN ('messages', 'reactions', 'profile_visit')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0),
  completed BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (user_id, task_id)
);
CREATE INDEX IF NOT EXISTS daily_tasks_expiry_idx ON public.daily_tasks (expires_at);

INSERT INTO public.floxstars (user_id, balance)
SELECT id, 500 FROM public.users
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.record_user_activity(p_user_id BIGINT)
RETURNS VOID
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.users
  SET last_seen_at = NOW(),
      streak_days = CASE
        WHEN last_login_date = (NOW() AT TIME ZONE 'UTC')::date THEN streak_days
        WHEN last_login_date = (NOW() AT TIME ZONE 'UTC')::date - 1 THEN streak_days + 1
        ELSE 1
      END,
      last_login_date = (NOW() AT TIME ZONE 'UTC')::date
  WHERE id = p_user_id;
$$;
REVOKE ALL ON FUNCTION public.record_user_activity(BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_user_activity(BIGINT) TO service_role;

CREATE OR REPLACE FUNCTION public.ensure_daily_tasks(p_user_id BIGINT)
RETURNS SETOF public.daily_tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  task_expiration TIMESTAMPTZ := (
    date_trunc('day', NOW() AT TIME ZONE 'UTC') +
    CASE WHEN EXTRACT(HOUR FROM NOW() AT TIME ZONE 'UTC') < 12
      THEN INTERVAL '12 hours' ELSE INTERVAL '24 hours' END
  ) AT TIME ZONE 'UTC';
BEGIN
  INSERT INTO public.daily_tasks (user_id, task_id, progress, completed, expires_at)
  VALUES
    (p_user_id, 'messages', 0, false, task_expiration),
    (p_user_id, 'reactions', 0, false, task_expiration),
    (p_user_id, 'profile_visit', 0, false, task_expiration)
  ON CONFLICT (user_id, task_id) DO UPDATE
    SET progress = 0, completed = false, expires_at = EXCLUDED.expires_at
    WHERE daily_tasks.expires_at <= NOW();

  RETURN QUERY
    SELECT * FROM public.daily_tasks
    WHERE user_id = p_user_id AND expires_at > NOW()
    ORDER BY task_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_daily_task_progress(p_user_id BIGINT, p_task_id TEXT)
RETURNS TABLE (progress INTEGER, completed BOOLEAN, balance BIGINT, reward INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  task_target INTEGER;
  task_reward INTEGER;
  next_progress INTEGER;
  task_completed BOOLEAN;
  task_rewarded BOOLEAN := false;
  new_balance BIGINT;
BEGIN
  CASE p_task_id
    WHEN 'messages' THEN task_target := 3; task_reward := 15;
    WHEN 'reactions' THEN task_target := 2; task_reward := 10;
    WHEN 'profile_visit' THEN task_target := 1; task_reward := 10;
    ELSE RAISE EXCEPTION 'INVALID_DAILY_TASK' USING ERRCODE = 'P0001';
  END CASE;

  PERFORM * FROM public.ensure_daily_tasks(p_user_id);
  UPDATE public.daily_tasks AS task
  SET progress = LEAST(task.progress + 1, task_target),
      completed = task.progress + 1 >= task_target
  WHERE task.user_id = p_user_id
    AND task.task_id = p_task_id
    AND NOT task.completed
    AND task.expires_at > NOW()
  RETURNING task.progress, task.completed INTO next_progress, task_completed;

  IF NOT FOUND THEN
    SELECT task.progress, task.completed
    INTO next_progress, task_completed
    FROM public.daily_tasks AS task
    WHERE task.user_id = p_user_id AND task.task_id = p_task_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'DAILY_TASK_NOT_FOUND' USING ERRCODE = 'P0001';
    END IF;
  ELSIF task_completed THEN
    UPDATE public.floxstars
    SET balance = floxstars.balance + task_reward
    WHERE user_id = p_user_id
    RETURNING floxstars.balance INTO new_balance;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'FLOXSTARS_ACCOUNT_NOT_FOUND' USING ERRCODE = 'P0001';
    END IF;
    task_rewarded := true;
  END IF;

  IF NOT task_rewarded THEN
    SELECT floxstars.balance INTO new_balance
    FROM public.floxstars WHERE user_id = p_user_id;
  END IF;
  IF new_balance IS NULL THEN
    RAISE EXCEPTION 'FLOXSTARS_ACCOUNT_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;
  RETURN QUERY SELECT next_progress, task_completed, new_balance,
    CASE WHEN task_rewarded THEN task_reward ELSE 0 END;
END;
$$;
REVOKE ALL ON FUNCTION public.ensure_daily_tasks(BIGINT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_daily_task_progress(BIGINT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_daily_tasks(BIGINT) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_daily_task_progress(BIGINT, TEXT) TO service_role;

CREATE OR REPLACE FUNCTION public.get_daily_click_status(p_user_id BIGINT)
RETURNS INTEGER
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE((
    SELECT clicks_today
    FROM public.daily_clicks
    WHERE user_id = p_user_id
      AND last_click_date = (NOW() AT TIME ZONE 'Europe/Moscow')::date
  ), 0);
$$;

CREATE OR REPLACE FUNCTION public.claim_daily_click(p_user_id BIGINT)
RETURNS TABLE (clicks_today INTEGER, balance BIGINT, claimed BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  click_date DATE := (NOW() AT TIME ZONE 'Europe/Moscow')::date;
  new_click_count INTEGER;
  new_balance BIGINT;
BEGIN
  INSERT INTO public.daily_clicks AS daily_clicks (user_id, clicks_today, last_click_date)
  VALUES (p_user_id, 1, click_date)
  ON CONFLICT (user_id) DO UPDATE
  SET clicks_today = CASE
        WHEN daily_clicks.last_click_date <> click_date THEN 1
        ELSE daily_clicks.clicks_today + 1
      END,
      last_click_date = click_date
  WHERE daily_clicks.last_click_date <> click_date
     OR daily_clicks.clicks_today < 100
  RETURNING daily_clicks.clicks_today INTO new_click_count;

  IF NOT FOUND THEN
    SELECT daily_clicks.clicks_today
    INTO new_click_count
    FROM public.daily_clicks
    WHERE daily_clicks.user_id = p_user_id;
    RETURN QUERY SELECT new_click_count, NULL::BIGINT, false;
    RETURN;
  END IF;

  UPDATE public.floxstars
  SET balance = floxstars.balance + 10
  WHERE user_id = p_user_id
  RETURNING floxstars.balance INTO new_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'FLOXSTARS_ACCOUNT_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  RETURN QUERY SELECT new_click_count, new_balance, true;
END;
$$;

REVOKE ALL ON FUNCTION public.get_daily_click_status(BIGINT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_daily_click(BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_daily_click_status(BIGINT) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_daily_click(BIGINT) TO service_role;

CREATE OR REPLACE FUNCTION public.initialize_floxstars_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.floxstars (user_id, balance)
  VALUES (NEW.id, 500)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS users_initialize_floxstars_balance ON public.users;
CREATE TRIGGER users_initialize_floxstars_balance
AFTER INSERT ON public.users
FOR EACH ROW EXECUTE FUNCTION public.initialize_floxstars_balance();

CREATE OR REPLACE FUNCTION public.purchase_flox_pro(p_user_id BIGINT)
RETURNS TABLE (balance BIGINT, pro_expires_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  new_balance BIGINT;
  new_expiration TIMESTAMPTZ;
BEGIN
  PERFORM 1 FROM public.users AS account WHERE account.id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.users AS account
    WHERE account.id = p_user_id AND account.is_pro AND account.pro_expires_at > NOW()
  ) THEN
    RAISE EXCEPTION 'FLOX_PRO_ALREADY_ACTIVE' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.floxstars
  SET balance = floxstars.balance - 300
  WHERE user_id = p_user_id AND floxstars.balance >= 300
  RETURNING floxstars.balance INTO new_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'INSUFFICIENT_FLOXSTARS' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.users AS account
  SET is_pro = true, pro_expires_at = NOW() + INTERVAL '30 days'
  WHERE account.id = p_user_id
  RETURNING account.pro_expires_at INTO new_expiration;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;

  RETURN QUERY SELECT new_balance, new_expiration;
END;
$$;

REVOKE ALL ON FUNCTION public.purchase_flox_pro(BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_flox_pro(BIGINT) TO service_role;

UPDATE public.users
SET collectible_usernames = ARRAY(
  SELECT DISTINCT alias
  FROM unnest(COALESCE(collectible_usernames, '{}'::text[]) || ARRAY['admin', 'bogkm']::text[]) AS alias
  ORDER BY alias
)
WHERE username = 'wnepatek';

UPDATE public.users
SET collectible_usernames = '{}'
WHERE username <> 'wnepatek'
  AND cardinality(collectible_usernames) > 0;

UPDATE public.users
SET is_verified = true
WHERE username = 'wnepatek';

CREATE TABLE IF NOT EXISTS public.sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON public.sessions (expires_at);

CREATE TABLE IF NOT EXISTS public.conversations (
  id BIGSERIAL PRIMARY KEY,
  member_a BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  member_b BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  last_read_a_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_read_b_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unread_a_count INTEGER NOT NULL DEFAULT 0 CHECK (unread_a_count >= 0),
  unread_b_count INTEGER NOT NULL DEFAULT 0 CHECK (unread_b_count >= 0),
  is_typing_a BOOLEAN NOT NULL DEFAULT false,
  is_typing_b BOOLEAN NOT NULL DEFAULT false,
  typing_a_until TIMESTAMPTZ,
  typing_b_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (member_a < member_b),
  UNIQUE (member_a, member_b)
);
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS last_read_a_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS last_read_b_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS unread_a_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unread_b_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_typing_a BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_typing_b BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS typing_a_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS typing_b_until TIMESTAMPTZ;
ALTER TABLE public.conversations DROP CONSTRAINT IF EXISTS conversations_unread_a_count_check;
ALTER TABLE public.conversations
  ADD CONSTRAINT conversations_unread_a_count_check CHECK (unread_a_count >= 0);
ALTER TABLE public.conversations DROP CONSTRAINT IF EXISTS conversations_unread_b_count_check;
ALTER TABLE public.conversations
  ADD CONSTRAINT conversations_unread_b_count_check CHECK (unread_b_count >= 0);

CREATE TABLE IF NOT EXISTS public.messages (
  id BIGSERIAL PRIMARY KEY,
  conversation_id BIGINT NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  kind VARCHAR(10) NOT NULL CHECK (kind IN ('text', 'sticker', 'image', 'gift')),
  body TEXT NOT NULL,
  forwarded_from TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS forwarded_from TEXT;
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_kind_check;
ALTER TABLE public.messages
  ADD CONSTRAINT messages_kind_check CHECK (kind IN ('text', 'sticker', 'image', 'gift'));
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON public.messages (conversation_id, id DESC);

CREATE OR REPLACE FUNCTION public.track_conversation_unread_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.conversations
    SET unread_a_count = unread_a_count + CASE
          WHEN NEW.sender_id <> member_a AND NEW.created_at > last_read_a_at THEN 1 ELSE 0
        END,
        unread_b_count = unread_b_count + CASE
          WHEN NEW.sender_id <> member_b AND NEW.created_at > last_read_b_at THEN 1 ELSE 0
        END
    WHERE id = NEW.conversation_id;
    RETURN NEW;
  END IF;

  UPDATE public.conversations
  SET unread_a_count = GREATEST(0, unread_a_count - CASE
        WHEN OLD.sender_id <> member_a AND OLD.created_at > last_read_a_at THEN 1 ELSE 0
      END),
      unread_b_count = GREATEST(0, unread_b_count - CASE
        WHEN OLD.sender_id <> member_b AND OLD.created_at > last_read_b_at THEN 1 ELSE 0
      END)
  WHERE id = OLD.conversation_id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS messages_track_unread_count ON public.messages;
CREATE TRIGGER messages_track_unread_count
AFTER INSERT OR DELETE ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.track_conversation_unread_count();

CREATE OR REPLACE FUNCTION public.mark_conversation_read(p_conversation_id BIGINT, p_user_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.conversations
  SET unread_a_count = CASE WHEN member_a = p_user_id THEN 0 ELSE unread_a_count END,
      unread_b_count = CASE WHEN member_b = p_user_id THEN 0 ELSE unread_b_count END,
      last_read_a_at = CASE WHEN member_a = p_user_id THEN clock_timestamp() ELSE last_read_a_at END,
      last_read_b_at = CASE WHEN member_b = p_user_id THEN clock_timestamp() ELSE last_read_b_at END
  WHERE id = p_conversation_id
    AND (member_a = p_user_id OR member_b = p_user_id);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CONVERSATION_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_conversation_read(BIGINT, BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_conversation_read(BIGINT, BIGINT) TO service_role;

CREATE TABLE IF NOT EXISTS public.pinned_messages (
  id BIGSERIAL PRIMARY KEY,
  chat_id BIGINT NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  message_id BIGINT NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  pinned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (chat_id, message_id)
);
CREATE INDEX IF NOT EXISTS pinned_messages_chat_idx ON public.pinned_messages (chat_id, pinned_at);

CREATE TABLE IF NOT EXISTS public.reactions (
  message_id BIGINT NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  emoji VARCHAR(8) NOT NULL CHECK (emoji IN ('👍', '❤️', '😂', '🔥', '😮', '😢')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (message_id, user_id)
);
CREATE INDEX IF NOT EXISTS reactions_message_idx ON public.reactions (message_id);

CREATE OR REPLACE FUNCTION public.track_daily_message_task()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.kind IN ('text', 'sticker', 'image') AND NOT EXISTS (
    SELECT 1 FROM public.users WHERE id = NEW.sender_id AND is_bot
  ) THEN
    PERFORM * FROM public.record_daily_task_progress(NEW.sender_id, 'messages');
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS messages_track_daily_task ON public.messages;
CREATE TRIGGER messages_track_daily_task
AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.track_daily_message_task();

CREATE OR REPLACE FUNCTION public.track_daily_reaction_task()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM * FROM public.record_daily_task_progress(NEW.user_id, 'reactions');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS reactions_track_daily_task ON public.reactions;
CREATE TRIGGER reactions_track_daily_task
AFTER INSERT OR UPDATE ON public.reactions
FOR EACH ROW EXECUTE FUNCTION public.track_daily_reaction_task();
REVOKE ALL ON FUNCTION public.track_daily_message_task() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.track_daily_reaction_task() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_daily_message_task() TO service_role;
GRANT EXECUTE ON FUNCTION public.track_daily_reaction_task() TO service_role;

CREATE TABLE IF NOT EXISTS public.gifts (
  id BIGSERIAL PRIMARY KEY,
  sender_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recipient_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  gift_type VARCHAR(24) NOT NULL,
  stars_cost INTEGER NOT NULL,
  gift_message TEXT NOT NULL DEFAULT '',
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  request_id UUID,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (sender_id <> recipient_id)
);
ALTER TABLE public.gifts
  ADD COLUMN IF NOT EXISTS gift_message TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS request_id UUID,
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.gifts DROP CONSTRAINT IF EXISTS gifts_check1;
ALTER TABLE public.gifts DROP CONSTRAINT IF EXISTS gifts_type_cost_check;
ALTER TABLE public.gifts
  ADD CONSTRAINT gifts_type_cost_check CHECK (
    (gift_type, stars_cost) IN (
      ('rose', 15), ('heart', 25), ('diamond', 100),
      ('christmas_tree', 50), ('santa', 60), ('snowman', 80), ('reindeer', 90)
    )
  ) NOT VALID;
CREATE INDEX IF NOT EXISTS gifts_recipient_idx ON public.gifts (recipient_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS gifts_sender_request_idx
  ON public.gifts (sender_id, request_id)
  WHERE request_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.stories (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  media_type VARCHAR(32) NOT NULL CHECK (media_type LIKE 'image/%'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS stories_expiry_idx ON public.stories (expires_at);
CREATE INDEX IF NOT EXISTS stories_user_created_idx ON public.stories (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.bot_games (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  bot_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  game_type VARCHAR(32) NOT NULL CHECK (game_type IN ('minesweeper')),
  state JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS bot_games_user_latest_idx ON public.bot_games (user_id, bot_id, id DESC);

CREATE OR REPLACE FUNCTION public.send_floxstars_gift(
  p_sender_id BIGINT,
  p_recipient_id BIGINT,
  p_gift_type TEXT,
  p_stars_cost INTEGER,
  p_message TEXT,
  p_hide_sender BOOLEAN,
  p_request_id UUID
)
RETURNS TABLE (
  gift_id BIGINT,
  conversation_id BIGINT,
  message_id BIGINT,
  created_at TIMESTAMPTZ,
  balance BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  new_gift_id BIGINT;
  new_conversation_id BIGINT;
  new_message_id BIGINT;
  new_created_at TIMESTAMPTZ;
  new_balance BIGINT;
  existing_recipient_id BIGINT;
  existing_gift_type TEXT;
  existing_stars_cost INTEGER;
  existing_message TEXT;
  existing_is_anonymous BOOLEAN;
BEGIN
  IF p_sender_id = p_recipient_id THEN
    RAISE EXCEPTION 'CANNOT_GIFT_SELF' USING ERRCODE = 'P0001';
  END IF;
  IF (p_gift_type, p_stars_cost) NOT IN (
    ('rose', 15), ('heart', 25), ('diamond', 100),
    ('christmas_tree', 50), ('santa', 60), ('snowman', 80), ('reindeer', 90)
  ) THEN
    RAISE EXCEPTION 'INVALID_GIFT' USING ERRCODE = 'P0001';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = p_recipient_id) THEN
    RAISE EXCEPTION 'RECIPIENT_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;
  IF p_request_id IS NULL OR char_length(COALESCE(p_message, '')) > 500 THEN
    RAISE EXCEPTION 'INVALID_GIFT_REQUEST' USING ERRCODE = 'P0001';
  END IF;

  SELECT floxstars.balance INTO new_balance
  FROM public.floxstars AS floxstars
  WHERE floxstars.user_id = p_sender_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'INSUFFICIENT_FLOXSTARS' USING ERRCODE = 'P0001';
  END IF;

  SELECT gifts.id, gifts.recipient_id, gifts.gift_type, gifts.stars_cost,
         gifts.gift_message, gifts.is_anonymous, gifts.created_at
  INTO new_gift_id, existing_recipient_id, existing_gift_type, existing_stars_cost,
       existing_message, existing_is_anonymous, new_created_at
  FROM public.gifts AS gifts
  WHERE gifts.sender_id = p_sender_id AND gifts.request_id = p_request_id;
  IF FOUND THEN
    IF existing_recipient_id <> p_recipient_id
      OR existing_gift_type <> p_gift_type
      OR existing_stars_cost <> p_stars_cost
      OR existing_message <> COALESCE(p_message, '')
      OR existing_is_anonymous <> COALESCE(p_hide_sender, false) THEN
      RAISE EXCEPTION 'GIFT_REQUEST_ID_CONFLICT' USING ERRCODE = 'P0001';
    END IF;
    SELECT messages.conversation_id, messages.id INTO new_conversation_id, new_message_id
    FROM public.messages AS messages
    WHERE messages.kind = 'gift' AND messages.body::jsonb ->> 'giftId' = new_gift_id::TEXT;
    RETURN QUERY SELECT new_gift_id, new_conversation_id, new_message_id, new_created_at, new_balance;
    RETURN;
  END IF;

  UPDATE public.floxstars
  SET balance = floxstars.balance - p_stars_cost
  WHERE user_id = p_sender_id AND floxstars.balance >= p_stars_cost
  RETURNING floxstars.balance INTO new_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'INSUFFICIENT_FLOXSTARS' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.conversations (member_a, member_b)
  VALUES (LEAST(p_sender_id, p_recipient_id), GREATEST(p_sender_id, p_recipient_id))
  ON CONFLICT (member_a, member_b) DO UPDATE SET member_a = EXCLUDED.member_a
  RETURNING id INTO new_conversation_id;

  INSERT INTO public.gifts (
    sender_id, recipient_id, gift_type, stars_cost, gift_message, is_anonymous, request_id
  )
  VALUES (
    p_sender_id, p_recipient_id, p_gift_type, p_stars_cost, COALESCE(p_message, ''),
    COALESCE(p_hide_sender, false), p_request_id
  )
  RETURNING id, gifts.created_at INTO new_gift_id, new_created_at;

  INSERT INTO public.messages (conversation_id, sender_id, kind, body, created_at)
  VALUES (
    new_conversation_id,
    p_sender_id,
    'gift',
    jsonb_build_object(
      'giftId', new_gift_id,
      'giftType', p_gift_type,
      'starsCost', p_stars_cost,
      'message', COALESCE(p_message, ''),
      'isAnonymous', COALESCE(p_hide_sender, false)
    )::TEXT,
    new_created_at
  )
  RETURNING id INTO new_message_id;

  RETURN QUERY SELECT new_gift_id, new_conversation_id, new_message_id, new_created_at, new_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.send_floxstars_gift(BIGINT, BIGINT, TEXT, INTEGER, TEXT, BOOLEAN, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.send_floxstars_gift(BIGINT, BIGINT, TEXT, INTEGER, TEXT, BOOLEAN, UUID) TO service_role;

CREATE OR REPLACE VIEW public.conversation_last_messages WITH (security_invoker = true) AS
SELECT DISTINCT ON (conversation_id) conversation_id, body, kind, created_at
FROM public.messages
ORDER BY conversation_id, id DESC;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_privacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pinned_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.floxstars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_games ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.users, public.sessions, public.conversations, public.messages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_privacy_settings TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pinned_messages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reactions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.floxstars, public.gifts TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_clicks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_tasks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stories TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bot_games TO service_role;
GRANT SELECT ON public.conversation_last_messages TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.users_id_seq, public.conversations_id_seq, public.messages_id_seq, public.pinned_messages_id_seq, public.gifts_id_seq, public.stories_id_seq, public.bot_games_id_seq TO service_role;

NOTIFY pgrst, 'reload schema';
