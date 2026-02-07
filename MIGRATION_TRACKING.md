# 🔄 خطة نقل مشروع Supabase - متابعة التنفيذ

> آخر تحديث: 2026-02-07

## 📊 الحالة العامة
- [x] **المرحلة 1**: سحب البيانات من المشروع القديم ✅
- [x] **المرحلة 2**: إنشاء الهيكل في المشروع الجديد ✅
- [x] **المرحلة 3**: رفع البيانات للمشروع الجديد ✅
- [x] **المرحلة 4**: نقل الملفات (Storage) ✅
- [x] **المرحلة 5**: إعداد Edge Functions ✅
- [x] **المرحلة 6**: تحديث الكود ✅
- [ ] **المرحلة 7**: الاختبار النهائي (جاهز للتنفيذ)

---

## 📦 المرحلة 1: سحب البيانات من المشروع القديم
**الحالة**: ✅ مكتملة

### الجداول المسحوبة (15 جدول):
- [x] `profiles` - 9 سجلات
- [x] `user_roles` - 8 سجلات
- [x] `schools` - 1 سجل
- [x] `navigation_menus` - 1 سجل
- [x] `navigation_items` - 0 سجل
- [x] `pages` - 0 سجل
- [x] `drivers` - 1 سجل
- [x] `buses` - 2 سجل
- [x] `trips` - 2 سجل
- [x] `trip_stops` - 0 سجل
- [x] `trip_route_points` - 41 سجل
- [x] `driver_biometrics` - 0 سجل
- [x] `face_verification_logs` - 4 سجلات
- [x] `alerts` - 0 سجل
- [x] `notifications` - 0 سجل

### ملف البيانات:
`docs/supabase_backup_2026-02-07.json`

---

## 🏗️ المرحلة 2: إنشاء الهيكل في المشروع الجديد
**الحالة**: ✅ مكتملة

### ملفات Migrations (17 ملف):
- [ ] `20260106161719_8c1a8c7b-3eca-4b0d-90e2-0d73180701bf.sql`
- [ ] `20260106161747_851a2863-6ff0-4620-b8d9-f77abf4d0de1.sql`
- [ ] `20260106173253_80c83c2f-dbfc-4875-b551-cadb9463e120.sql`
- [ ] `20260106183250_d1bb8a7a-2b34-45ed-8fd5-e08c4c4a3770.sql`
- [ ] `20260106183955_fbb5f306-f0e5-4f43-8141-9bc828eea0e7.sql`
- [ ] `20260106184433_03a9aedc-93e5-44af-b08f-cbd35bf541d0.sql`
- [ ] `20260106185049_c3fcc99f-6584-4a61-bc5d-e451012cf387.sql`
- [ ] `20260106185130_bfc94663-642e-4dd3-a7bd-03c503ca1b61.sql`
- [ ] `20260107181116_1dca3af4-640b-4709-ac06-80889cbf2c84.sql`
- [ ] `20260107181213_293d3dd3-31e4-461d-abac-fcd2834a92c1.sql`
- [ ] `20260107181839_316f626f-d7b3-4dfa-9b06-e31a058f7439.sql`
- [ ] `20260115043920_d1f69056-8066-4769-9042-949fc3ae9361.sql`
- [ ] `20260118024826_918d1443-cdc2-49a5-bf21-27674ce1a7f2.sql`
- [ ] `20260118031121_d50690d1-b85b-4b99-807f-cc78c1940390.sql`
- [ ] `20260118031412_8fc74093-f7a0-4443-872d-d3425fd40a5a.sql`
- [ ] `20260118031905_9e3f4a4a-d842-49b2-93d6-7c912f098a37.sql`
- [ ] `20260118033435_9f598a57-0aff-4112-a47f-0b8065fc7065.sql`

---

## 📤 المرحلة 3: رفع البيانات للمشروع الجديد
**الحالة**: ✅ مكتملة

### ترتيب الرفع (حسب العلاقات):
1. [x] `profiles` ✅
2. [x] `user_roles` ✅
3. [x] `schools` ✅
4. [x] `navigation_menus` ✅
5. [x] `navigation_items` ✅
6. [x] `pages` ✅
7. [x] `drivers` ✅
8. [x] `buses` ✅
9. [x] `trips` ✅
10. [x] `trip_stops` ✅
11. [x] `trip_route_points` ✅
12. [x] `driver_biometrics` ✅
13. [x] `face_verification_logs` ✅
14. [x] `alerts` ✅
15. [x] `notifications` ✅

---

## 📁 المرحلة 4: نقل الملفات (Storage)
**الحالة**: ✅ مكتملة

### Buckets:
- [x] `driver-photos` - صور السائقين ✅

### الملفات المنقولة:
- [x] 1 ملف (50.85 KB)
- [x] تم تحديث photo_url في قاعدة البيانات

---

## ⚡ المرحلة 5: إعداد Edge Functions
**الحالة**: ✅ مكتملة (فقط LOVABLE_API_KEY متبقي)

### Functions:
- [x] `verify-face` - التحقق من الوجه ✅ (تم نشره)
- [x] `get-mapbox-token` - مفتاح الخرائط ✅ (تم نشره واختباره)

### Secrets المطلوبة:
- [ ] `LOVABLE_API_KEY` - مفتاح Lovable AI (يحتاج إضافة يدوياً عند الحاجة)
- [x] `MAPBOX_PUBLIC_TOKEN` - مفتاح Mapbox ✅ (تم إضافته واختباره)

**ملاحظة**: راجع ملف `SECRETS_SETUP.md` للتعليمات التفصيلية

---

## 🔧 المرحلة 6: تحديث الكود
**الحالة**: ⏸️ في الانتظار

### الملفات المطلوب تحديثها:
- [ ] `.env` - المتغيرات البيئية
  - [ ] `VITE_SUPABASE_URL`
  - [ ] `VITE_SUPABASE_PUBLISHABLE_KEY`
- [ ] `supabase/config.toml` - معرف المشروع

---

## ✅ المرحلة 7: الاختبار النهائي
**الحالة**: 👉 جاهز للتنفيذ

### اختبارات مطلوبة:
- [ ] تسجيل الدخول يعمل
- [ ] عرض المدارس
- [ ] عرض السائقين + الصور ✅
- [ ] عرض الرحلات والمسارات
- [ ] التحقق من الوجه (يحتاج LOVABLE_API_KEY)
- [ ] رفع الصور ✅
- [ ] الإشعارات
- [x] GPS والخرائط ✅ (Mapbox يعمل)

**ملاحظة**: راجع ملف `FINAL_TESTING.md` للتفاصيل الكاملة

---

## 📝 سجل التغييرات

### 2026-02-07
- ✅ إنشاء ملف خطة النقل
- ✅ المرحلة 1: تم سحب كل البيانات (69 سجل)
- ✅ المرحلة 2: تم إنشاء الهيكل (15 جدول + RLS + Functions)
- ✅ المرحلة 3: تم رفع جميع الجداول (15 جدول)
- ✅ تم استخراج MAPBOX_PUBLIC_TOKEN من المشروع القديم
- 📝 إنشاء ملف SECRETS_SETUP.md للتعليمات
- ✅ المرحلة 5: تم إضافة MAPBOX_PUBLIC_TOKEN ونشر Edge Functions
- ✅ تم اختبار get-mapbox-token function - يعمل بنجاح!
- ✅ المرحلة 4: تم نقل ملفات Storage (1 ملف بنجاح)

---

## 🔑 معلومات المشاريع

### المشروع القديم (للسحب منه):
```
PROJECT_ID=vlvjnoeojuihfrmmwjwh
VITE_SUPABASE_URL=https://vlvjnoeojuihfrmmwjwh.supabase.co
```

### المشروع الجديد (للنقل إليه):
```
PROJECT_ID=bvthjorwubfobnnpjevn
VITE_SUPABASE_URL=https://bvthjorwubfobnnpjevn.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2dGhqb3J3dWJmb2JubnBqZXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0Nzk5NDUsImV4cCI6MjA4NjA1NTk0NX0.oXqFc54YZagDa7SPszwfywZZ6J4ni8M8nJOKLlF8f70
```
