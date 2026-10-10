-- =============================================================================
-- NEST — ID DOCUMENTS STORAGE BUCKET POLICIES
-- Run in Supabase SQL Editor: Project → SQL Editor → New Query
-- IMPORTANT: First create the 'id-documents' bucket in Storage → New Bucket
--   - Name: id-documents
--   - Public: OFF (keep Private)
-- =============================================================================

-- 1. Allow authenticated users to upload their own ID photo
--    (path must start with their user ID, e.g. <uid>/id-document-12345.jpg)
DROP POLICY IF EXISTS "Users can upload own ID document" ON storage.objects;
CREATE POLICY "Users can upload own ID document"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'id-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 2. Allow users to view/read their own uploaded document
DROP POLICY IF EXISTS "Users can view own ID document" ON storage.objects;
CREATE POLICY "Users can view own ID document"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'id-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 3. Allow users to overwrite / replace their own document
DROP POLICY IF EXISTS "Users can update own ID document" ON storage.objects;
CREATE POLICY "Users can update own ID document"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'id-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 4. Allow users to INSERT their own id_verifications row
DROP POLICY IF EXISTS "Users can insert own id_verifications" ON public.id_verifications;
CREATE POLICY "Users can insert own id_verifications"
  ON public.id_verifications FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 5. Allow users to UPDATE their own id_verifications row
DROP POLICY IF EXISTS "Users can update own id_verifications" ON public.id_verifications;
CREATE POLICY "Users can update own id_verifications"
  ON public.id_verifications FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- 6. Add storage_path column to id_verifications (tracks where the uploaded doc lives)
ALTER TABLE public.id_verifications
  ADD COLUMN IF NOT EXISTS storage_path TEXT;

-- Done! Reminder:
-- After a user uploads their ID photo, their status will be 'pending'.
-- To approve: go to Table Editor → profiles → find the user → set verification_status = 'verified'
-- The app will update in real-time via the Realtime subscription.
