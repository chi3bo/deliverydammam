-- ========================================
-- إنشاء Storage Bucket و Policies للمشروع الجديد
-- ========================================
-- الاستخدام:
-- 1. افتح SQL Editor في Supabase Dashboard
-- 2. انسخ والصق هذا الكود
-- 3. اضغط Run
-- ========================================

-- 1. إنشاء bucket للصور (إذا لم يكن موجوداً)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'driver-photos',
  'driver-photos',
  true,  -- public bucket
  5242880,  -- 5MB max file size
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- 2. حذف الـ policies القديمة إذا كانت موجودة (لتجنب الأخطاء)
DROP POLICY IF EXISTS "Public Read Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Upload" ON storage.objects;
DROP POLICY IF EXISTS "Owner Update" ON storage.objects;
DROP POLICY IF EXISTS "Owner Delete" ON storage.objects;
DROP POLICY IF EXISTS "Allow Upload During Migration" ON storage.objects;
DROP POLICY IF EXISTS "Allow all operations" ON storage.objects;

-- 3. إنشاء سياسة واحدة شاملة (الأسهل للنقل)
CREATE POLICY "Allow all operations"
ON storage.objects
FOR ALL
TO public
USING (bucket_id = 'driver-photos')
WITH CHECK (bucket_id = 'driver-photos');

-- التحقق من الـ policies
SELECT * FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage';
