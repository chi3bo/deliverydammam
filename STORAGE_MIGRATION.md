# 📁 المرحلة 4: نقل ملفات Storage

> آخر تحديث: 2026-02-07

## 📊 الوضع الحالي

حسب backup البيانات:
- **عدد السائقين الذين لديهم صور**: 1 سائق
- **الملف**: `86a2d494-f708-4f1f-912e-e813ab0feb82/1770409220685.jpg`
- **URL القديم**: `https://vlvjnoeojuihfrmmwjwh.supabase.co/storage/v1/object/public/driver-photos/...`

---

## 🎯 طريقة النقل

### الخيار 1: باستخدام السكريبت (الأسهل) ✅

#### الخطوات:
1. **افتح المتصفح** (أي صفحة، حتى Google)
2. **اضغط F12** لفتح Developer Tools
3. **اذهب إلى Console**
4. **انسخ محتوى الملف** `migrate_storage.js` كاملاً
5. **الصقه في Console** واضغط Enter
6. **انتظر** حتى ينتهي النقل

#### ما يفعله السكريبت:
1. يتصل بالمشروع القديم والجديد
2. يجلب قائمة السائقين الذين لديهم صور
3. لكل صورة:
   - يحملها من المشروع القديم
   - يرفعها للمشروع الجديد
   - يحدث `photo_url` في قاعدة البيانات
4. يعرض ملخص بالنتائج

---

### الخيار 2: إنشاء bucket يدوياً ثم نقل الملفات

#### 1. إنشاء bucket في المشروع الجديد:
1. افتح: https://supabase.com/dashboard/project/bvthjorwubfobnnpjevn/storage
2. اضغط **Create bucket**
3. الاسم: `driver-photos`
4. **Public bucket**: نعم ✅
5. اضغط **Create bucket**

#### 2. ضبط سياسات الوصول (RLS):
```sql
-- سماح للقراءة العامة
CREATE POLICY "Public Read Access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'driver-photos');

-- سماح للرفع للمستخدمين المصرح لهم
CREATE POLICY "Authenticated Upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'driver-photos');
```

#### 3. تحميل الملفات يدوياً:
1. حمل الصورة من المشروع القديم
2. ارفعها للمشروع الجديد عبر Dashboard

---

### الخيار 3: استخدام Supabase CLI

```powershell
# سحب الملفات من المشروع القديم
supabase storage download driver-photos --project-ref vlvjnoeojuihfrmmwjwh --recursive

# رفع الملفات للمشروع الجديد
supabase storage upload driver-photos --project-ref bvthjorwubfobnnpjevn --recursive
```

---

## ✅ التحقق من النقل

بعد النقل، تحقق من:

### 1. وجود الملفات:
افتح: https://supabase.com/dashboard/project/bvthjorwubfobnnpjevn/storage/buckets/driver-photos

### 2. تحديث URLs في قاعدة البيانات:
```sql
SELECT id, photo_url 
FROM drivers 
WHERE photo_url IS NOT NULL;
```

يجب أن تكون URLs بهذا الشكل:
```
https://bvthjorwubfobnnpjevn.supabase.co/storage/v1/object/public/driver-photos/...
```

### 3. اختبار الوصول:
افتح URL الصورة في المتصفح مباشرة - يجب أن تظهر الصورة.

---

## 📝 ملاحظات مهمة

1. **Bucket يجب أن يكون Public** - لأن الصور تُستخدم في التطبيق
2. **المسارات يجب أن تبقى كما هي** - حافظ على نفس هيكل المجلدات
3. **تحديث URLs** - تأكد من تحديث قاعدة البيانات بعد النقل
4. **النسخ الاحتياطي** - الملفات الأصلية لا تزال في المشروع القديم

---

## 🚨 مشاكل محتملة وحلولها

### المشكلة: "Bucket not found"
**الحل**: أنشئ bucket `driver-photos` في المشروع الجديد أولاً

### المشكلة: "Permission denied"
**الحل**: تأكد من سياسات RLS للـ bucket

### المشكلة: "File already exists"
**الحل**: السكريبت يستخدم `upsert: true` للاستبدال التلقائي

---

## 📊 النتيجة المتوقعة

بعد تنفيذ السكريبت:
```
========================================
📊 ملخص النقل:
========================================
✅ نجح: 1 ملف
❌ فشل: 0 ملف
⏭️ تم تخطي: 0 ملف
========================================

✅ الملفات الناجحة:
   - 86a2d494-f708-4f1f-912e-e813ab0feb82/1770409220685.jpg (XX.XX KB)

========================================
✨ انتهى النقل!
========================================
```

---

## 🔗 روابط مفيدة

- **Storage Dashboard (القديم)**: https://supabase.com/dashboard/project/vlvjnoeojuihfrmmwjwh/storage
- **Storage Dashboard (الجديد)**: https://supabase.com/dashboard/project/bvthjorwubfobnnpjevn/storage
- **Supabase Storage Docs**: https://supabase.com/docs/guides/storage
