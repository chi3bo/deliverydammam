# 🔐 إعداد المفاتيح السرية (Secrets) للمشروع الجديد

> آخر تحديث: 2026-02-07

## 📋 المفاتيح المستخرجة

### ✅ MAPBOX_PUBLIC_TOKEN
```
pk.eyJ1IjoiZGx3ZWIiLCJhIjoiY21rNGJwZXFoMDZjdTNmcW1zZWhqMHk2NSJ9.tWVDvxnNG5gHADhGWXHUaw
```
**الحالة**: تم استخراجه من المشروع القديم ✅

### ❓ LOVABLE_API_KEY
**الحالة**: لم يتم استخراجه - يحتاج الحصول عليه من حساب Lovable.dev

---

## 📝 خطوات إضافة المفاتيح للمشروع الجديد

### الطريقة 1: عبر Supabase Dashboard (الأسهل)

1. اذهب إلى: https://supabase.com/dashboard/project/bvthjorwubfobnnpjevn
2. من القائمة الجانبية، اختر **Project Settings** ⚙️
3. اضغط على **Edge Functions**
4. اضغط على **Manage secrets**
5. أضف المفاتيح التالية:

#### إضافة MAPBOX_PUBLIC_TOKEN:
- **Name**: `MAPBOX_PUBLIC_TOKEN`
- **Value**: `pk.eyJ1IjoiZGx3ZWIiLCJhIjoiY21rNGJwZXFoMDZjdTNmcW1zZWhqMHk2NSJ9.tWVDvxnNG5gHADhGWXHUaw`
- اضغط **Add secret**

#### إضافة LOVABLE_API_KEY (عندما تحصل عليه):
- **Name**: `LOVABLE_API_KEY`
- **Value**: `[قيمة المفتاح من Lovable.dev]`
- اضغط **Add secret**

---

### الطريقة 2: عبر Supabase CLI (بعد تثبيته)

```powershell
# تثبيت Supabase CLI (إذا لم يكن مثبتاً)
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# تسجيل الدخول
supabase login

# إضافة MAPBOX_PUBLIC_TOKEN
supabase secrets set MAPBOX_PUBLIC_TOKEN=pk.eyJ1IjoiZGx3ZWIiLCJhIjoiY21rNGJwZXFoMDZjdTNmcW1zZWhqMHk2NSJ9.tWVDvxnNG5gHADhGWXHUaw --project-ref bvthjorwubfobnnpjevn

# إضافة LOVABLE_API_KEY
supabase secrets set LOVABLE_API_KEY=[قيمة_المفتاح] --project-ref bvthjorwubfobnnpjevn
```

---

## 🔗 روابط مفيدة

### الحصول على LOVABLE_API_KEY:
1. اذهب إلى: https://lovable.dev/
2. سجل الدخول بحسابك
3. اذهب إلى **Settings** → **API Keys**
4. أنشئ API Key جديد أو انسخ الموجود

### معلومات المشروع الجديد:
- **Project URL**: https://bvthjorwubfobnnpjevn.supabase.co
- **Project ID**: bvthjorwubfobnnpjevn
- **Dashboard**: https://supabase.com/dashboard/project/bvthjorwubfobnnpjevn

---

## ✅ التحقق من إضافة المفاتيح

بعد إضافة المفاتيح، يمكنك التحقق من عملها:

### اختبار MAPBOX_PUBLIC_TOKEN:
```powershell
Invoke-RestMethod -Uri "https://bvthjorwubfobnnpjevn.supabase.co/functions/v1/get-mapbox-token" -Method POST -Headers @{ "Authorization" = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2dGhqb3J3dWJmb2JubnBqZXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0Nzk5NDUsImV4cCI6MjA4NjA1NTk0NX0.oXqFc54YZagDa7SPszwfywZZ6J4ni8M8nJOKLlF8f70"; "apikey" = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2dGhqb3J3dWJmb2JubnBqZXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0Nzk5NDUsImV4cCI6MjA4NjA1NTk0NX0.oXqFc54YZagDa7SPszwfywZZ6J4ni8M8nJOKLlF8f70" } | ConvertTo-Json
```

**النتيجة المتوقعة**: يجب أن تحصل على JSON يحتوي على `token`

---

## 📊 حالة المفاتيح

- [ ] MAPBOX_PUBLIC_TOKEN - جاهز للإضافة
- [ ] LOVABLE_API_KEY - يحتاج الحصول عليه من Lovable.dev

---

## 🚨 ملاحظات مهمة

1. **لا تشارك هذه المفاتيح** مع أي شخص أو تضعها في Git
2. **MAPBOX_PUBLIC_TOKEN** هو public token ويمكن استخدامه في Frontend
3. **LOVABLE_API_KEY** هو private key ويجب حمايته
4. بعد إضافة المفاتيح، قد تحتاج **إعادة نشر Edge Functions** لتفعيلها
