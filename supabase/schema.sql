CREATE TABLE IF NOT EXISTS public.users (
  id BIGSERIAL PRIMARY KEY,
  username VARCHAR(24) NOT NULL UNIQUE,
  first_name VARCHAR(40) NOT NULL,
  last_name VARCHAR(40) NOT NULL DEFAULT '',
  avatar TEXT,
  password_salt VARCHAR(32) NOT NULL,
  password_hash VARCHAR(128) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS collectible_usernames TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false;

UPDATE public.users
SET collectible_usernames = ARRAY(
  SELECT DISTINCT alias
  FROM unnest(COALESCE(collectible_usernames, '{}'::text[]) || ARRAY['admin', 'bogkm']::text[]) AS alias
  ORDER BY alias
)
WHERE username = 'wnepatek';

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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (member_a < member_b),
  UNIQUE (member_a, member_b)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id BIGSERIAL PRIMARY KEY,
  conversation_id BIGINT NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  kind VARCHAR(10) NOT NULL CHECK (kind IN ('text', 'sticker', 'image')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_kind_check;
ALTER TABLE public.messages
  ADD CONSTRAINT messages_kind_check CHECK (kind IN ('text', 'sticker', 'image'));
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON public.messages (conversation_id, id DESC);

CREATE OR REPLACE VIEW public.conversation_last_messages WITH (security_invoker = true) AS
SELECT DISTINCT ON (conversation_id) conversation_id, body, kind, created_at
FROM public.messages
ORDER BY conversation_id, id DESC;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.users, public.sessions, public.conversations, public.messages TO service_role;
GRANT SELECT ON public.conversation_last_messages TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.users_id_seq, public.conversations_id_seq, public.messages_id_seq TO service_role;

NOTIFY pgrst, 'reload schema';
