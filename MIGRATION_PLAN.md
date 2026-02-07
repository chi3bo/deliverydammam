# 🚨 خطة الطوارئ لنقل مشروع Supabase

## 📋 ملخص المشكلة
- المطور لديه SERVICE ROLE KEY كامل التحكم في قاعدة البيانات
- يستخدم مفتاح Lovable API خاص به للتحقق من الوجه
- يمكنه حذف كل البيانات وإيقاف المشروع في أي وقت
- يطلب فلوس إضافية تحت threat
- ليس لدينا أي وصول مباشر لحساب Supabase

## 🎯 الهدف
نقل المشروع بالكامل إلى حساب Supabase جديد مع الاستقلالية الكاملة

---

## 📦 المرحلة الأولى: النسخ الاحتياطي العاجل (15 دقيقة)

### 1.1 نسخ البيانات من التطبيق الحالي
```javascript
// افتح Console في المتصفح على موقعك
const backupData = {
  schools: await supabase.from('schools').select('*'),
  drivers: await supabase.from('drivers').select('*'),
  buses: await supabase.from('buses').select('*'),
  trips: await supabase.from('trips').select('*'),
  trip_stops: await supabase.from('trip_stops').select('*'),
  trip_route_points: await supabase.from('trip_route_points').select('*'),
  students: await supabase.from('students').select('*'),
  alerts: await supabase.from('alerts').select('*'),
  notifications: await supabase.from('notifications').select('*'),
  profiles: await supabase.from('profiles').select('*'),
  user_roles: await supabase.from('user_roles').select('*'),
  driver_biometrics: await supabase.from('driver_biometrics').select('*'),
  face_verification_logs: await supabase.from('face_verification_logs').select('*'),
  navigation_menus: await supabase.from('navigation_menus').select('*'),
  navigation_items: await supabase.from('navigation_items').select('*'),
  pages: await supabase.from('pages').select('*')
};

// حفظ البيانات
localStorage.setItem('project_backup', JSON.stringify(backupData));
console.log('Backup saved to localStorage');
```

### 1.2 نسخ الصور من Storage
```javascript
// الحصول على قائمة الصور
const { data: files } = await supabase.storage
  .from('driver-photos')
  .list();

// تحميل كل الصور
for (const file of files) {
  const { data } = await supabase.storage
    .from('driver-photos')
    .download(file.name);
  // حفظ الصور (تحتاج لتنزيلها يدوياً)
}
```

### 1.3 حفظ النسخة
- نسخ البيانات من localStorage
- حفظها في ملف JSON آمن
- تنزيل الصور يدوياً من الموقع

---

## 🏗️ المرحلة الثانية: إنشاء المشروع الجديد (30 دقيقة)

### 2.1 حساب Supabase جديد
1. اذهب إلى [supabase.com](https://supabase.com)
2. سجل حساب جديد بإيميل جديد
3. أنشئ مشروع جديد
4. احصل على:
   - Project URL
   - Anon Key (Publishable Key)
   - Service Role Key

### 2.2 إعداد المشروع الجديد
```sql
-- إنشاء الجداول باستخدام ملفات الميجرشن الموجودة
-- استخدم ملفات migrations من المشروع الحالي
```

### 2.3 حساب Lovable AI جديد
1. اذهب إلى [lovable.dev](https://lovable.dev)
2. سجل حساب جديد
3. احصل على API Key جديد
4. أضف رصيد للحساب

---

## 🔄 المرحلة الثالثة: نقل البيانات (45 دقيقة)

### 3.1 إنشاء الهيكل
```bash
# استخدام Supabase CLI
supabase link --project-ref new-project-ref
supabase db push
```

### 3.2 نقل البيانات
```javascript
// في المشروع الجديد
const backupData = JSON.parse(localStorage.getItem('project_backup'));

// رفع البيانات جدول بجدول
for (const [table, data] of Object.entries(backupData)) {
  if (data && data.length > 0) {
    await supabase.from(table).insert(data);
    console.log(`Uploaded ${data.length} records to ${table}`);
  }
}
```

### 3.3 نقل الصور
```javascript
// رفع الصور إلى Storage الجديد
for (const file of downloadedImages) {
  await supabase.storage
    .from('driver-photos')
    .upload(file.name, file.data);
}
```

---

## 🔧 المرحلة الرابعة: تحديث الكود (20 دقيقة)

### 4.1 تحديث متغيرات البيئة
```env
# .env جديد
VITE_SUPABASE_URL="https://new-project.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="new-anon-key"
VITE_SUPABASE_PROJECT_ID="new-project-id"
```

### 4.2 تحديث Edge Functions
```typescript
// تحديث supabase/functions/verify-face/index.ts
const LOVABLE_API_KEY = Deno.env.get("NEW_LOVABLE_API_KEY");
const supabaseUrl = Deno.env.get("NEW_SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("NEW_SUPABASE_SERVICE_ROLE_KEY")!;
```

### 4.3 تحديث إعدادات المشروع
```toml
# supabase/config.toml جديد
project_id = "new-project-id"
```

---

## 🚀 المرحلة الخامسة: النشر والاختبار (30 دقيقة)

### 5.1 بناء المشروع
```bash
npm run build
```

### 5.2 النشر على Hostinger
1. رفع مجلد dist إلى public_html
2. رفع ملف .htaccess محدث
3. التأكد من متغيرات البيئة

### 5.3 الاختبار الشامل
- [ ] تسجيل الدخول يعمل
- [ ] عرض المدارس
- [ ] عرض السائقين
- [ ] عرض الرحلات
- [ ] التحقق من الوجه يعمل
- [ ] رفع الصور يعمل
- [ ] الإشعارات تعمل
- [ ] GPS والخرائط تعمل

---

## 🛡️ الإجراءات الأمنية

### بعد النقل الناجح:
1. تغيير كلمات المرور القديمة
2. تفعيل Two-Factor Authentication
3. مراجعة صلاحيات المستخدمين
4. عمل نسخ احتياطية دورية

### إجراءات قانونية (اختياري):
- حفظ كل الرسائل والمحادثات
- التواصل مع محامٍ إذا استمر الابتزاز
- الإبلاغ عن الابتزاز الإلكتروني

---

## ⏱️ الجدول الزمني الإجمالي: 2.5 ساعة

- المرحلة الأولى: 15 دقيقة
- المرحلة الثانية: 30 دقيقة
- المرحلة الثالثة: 45 دقيقة
- المرحلة الرابعة: 20 دقيقة
- المرحلة الخامسة: 30 دقيقة

---

## 🎯 النتيجة النهائية
- مشروع مستقل 100%
- تحكم كامل في البيانات
- استقلالية عن المطور القديم
- أمان كامل للنظام

---

## 📞 خطوات الطوارئ
إذا واجهت أي مشكلة:
1. توقف فوراً
2. تواصل معي
3. لا تكمل بدون استشارة

---

## ✅ قائمة التحقق النهائية
- [ ] تم نسخ كل البيانات بنجاح
- [ ] تم إنشاء المشروع الجديد
- [ ] تم نقل كل البيانات
- [ ] تم تحديث الكود
- [ ] تم النشر بنجاح
- [ ] كل الوظائف تعمل
- [ ] المشروع آمن ومستقل
