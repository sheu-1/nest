-- =============================================================================
-- Migration: In-App Messaging System
-- Run this in your Supabase SQL Editor
-- Safe to re-run (uses IF NOT EXISTS / IF EXISTS guards throughout)
-- =============================================================================

-- 1. Conversations table
CREATE TABLE IF NOT EXISTS conversations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      uuid REFERENCES listings(id) ON DELETE CASCADE,
  tenant_id       uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  landlord_id     uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_title   text,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

-- 1b. Add extra columns if table already existed without them
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS listing_title text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS listing_image text;

-- Unique constraint (idempotent approach via DO block)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'conversations_listing_tenant_landlord_unique'
  ) THEN
    ALTER TABLE conversations
      ADD CONSTRAINT conversations_listing_tenant_landlord_unique
      UNIQUE (listing_id, tenant_id, landlord_id);
  END IF;
END $$;

-- 2. Messages table
CREATE TABLE IF NOT EXISTS messages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  sender_id       uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  body            text NOT NULL,
  read_at         timestamptz,
  created_at      timestamptz DEFAULT now()
);

-- 3. Push tokens table
CREATE TABLE IF NOT EXISTS push_tokens (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  token      text NOT NULL,
  updated_at timestamptz DEFAULT now()
);

-- 4. Auto-update conversations.updated_at on new message
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations SET updated_at = now() WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_conversation ON messages;
CREATE TRIGGER trg_update_conversation
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION update_conversation_timestamp();

-- 5. Row Level Security
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages      ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_tokens   ENABLE ROW LEVEL SECURITY;

-- Drop old policies if they exist, then recreate cleanly
DROP POLICY IF EXISTS conv_select ON conversations;
DROP POLICY IF EXISTS conv_insert ON conversations;
DROP POLICY IF EXISTS msg_select  ON messages;
DROP POLICY IF EXISTS msg_insert  ON messages;
DROP POLICY IF EXISTS msg_update  ON messages;
DROP POLICY IF EXISTS token_select ON push_tokens;
DROP POLICY IF EXISTS token_upsert ON push_tokens;
DROP POLICY IF EXISTS token_update ON push_tokens;

-- Conversations: participants only
CREATE POLICY conv_select ON conversations FOR SELECT
  USING (auth.uid() = tenant_id OR auth.uid() = landlord_id);

CREATE POLICY conv_insert ON conversations FOR INSERT
  WITH CHECK (auth.uid() = tenant_id OR auth.uid() = landlord_id);

-- Messages: participants only
CREATE POLICY msg_select ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.tenant_id = auth.uid() OR c.landlord_id = auth.uid())
    )
  );

CREATE POLICY msg_insert ON messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.tenant_id = auth.uid() OR c.landlord_id = auth.uid())
    )
  );

CREATE POLICY msg_update ON messages FOR UPDATE
  USING (auth.uid() = sender_id);

-- Push tokens: own only
CREATE POLICY token_select ON push_tokens FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY token_upsert ON push_tokens FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY token_update ON push_tokens FOR UPDATE USING (auth.uid() = user_id);

-- 6. Enable Realtime (safe to re-run)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE messages;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
  END IF;
END $$;
