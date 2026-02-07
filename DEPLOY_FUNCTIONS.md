# 🚀 نشر Edge Functions للمشروع الجديد

> آخر تحديث: 2026-02-07

## 📋 Functions المطلوب نشرها

1. ✅ `get-mapbox-token` - للخرائط
2. ✅ `verify-face` - للتحقق من الوجه

---

## 🎯 طريقة النشر عبر Dashboard (الأسهل)

### الخطوات:

#### 1. افتح Dashboard
https://supabase.com/dashboard/project/bvthjorwubfobnnpjevn/functions

#### 2. نشر `get-mapbox-token`:
1. اضغط **Deploy a new function**
2. املأ البيانات:
   - **Function name**: `get-mapbox-token`
   - **Import from file**: اختر الملف أو الصق الكود أدناه
   
```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const mapboxToken = Deno.env.get('MAPBOX_PUBLIC_TOKEN');
    
    if (!mapboxToken) {
      throw new Error('MAPBOX_PUBLIC_TOKEN not configured');
    }

    return new Response(
      JSON.stringify({ token: mapboxToken }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );
  }
});
```

3. اضغط **Deploy function**

#### 3. نشر `verify-face`:
1. اضغط **Deploy a new function**
2. املأ البيانات:
   - **Function name**: `verify-face`
   - **Import from file**: اختر الملف من `supabase/functions/verify-face/index.ts`

---

## 🔧 طريقة بديلة: تصحيح Execution Policy ثم استخدام CLI

### إصلاح Execution Policy:
```powershell
# تشغيل PowerShell كمسؤول (Run as Administrator)
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### ثم تثبيت ونشر:
```powershell
# تثبيت Supabase CLI عبر npm
npm install -g supabase

# أو عبر Scoop (إذا كان مثبتاً)
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# تسجيل الدخول
supabase login

# نشر كل Functions
supabase functions deploy --project-ref bvthjorwubfobnnpjevn

# أو نشر function واحدة
supabase functions deploy get-mapbox-token --project-ref bvthjorwubfobnnpjevn
supabase functions deploy verify-face --project-ref bvthjorwubfobnnpjevn
```

---

## ✅ التحقق من النشر

بعد النشر، اختبر Functions:

### اختبار get-mapbox-token:
```powershell
Invoke-RestMethod -Uri "https://bvthjorwubfobnnpjevn.supabase.co/functions/v1/get-mapbox-token" -Method POST -Headers @{ "Authorization" = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2dGhqb3J3dWJmb2JubnBqZXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0Nzk5NDUsImV4cCI6MjA4NjA1NTk0NX0.oXqFc54YZagDa7SPszwfywZZ6J4ni8M8nJOKLlF8f70"; "apikey" = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2dGhqb3J3dWJmb2JubnBqZXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0Nzk5NDUsImV4cCI6MjA4NjA1NTk0NX0.oXqFc54YZagDa7SPszwfywZZ6J4ni8M8nJOKLlF8f70" } | ConvertTo-Json
```

**النتيجة المتوقعة**:
```json
{
    "token": "pk.eyJ1IjoiZGx3ZWIiLCJhIjoiY21rNGJwZXFoMDZjdTNmcW1zZWhqMHk2NSJ9.tWVDvxnNG5gHADhGWXHUaw"
}
```

---

## 📝 ملاحظات

1. **verify-face** يحتاج `LOVABLE_API_KEY` - تأكد من إضافته قبل اختبار هذه Function
2. بعد النشر، قد يستغرق دقيقة أو دقيقتين حتى تصبح Functions جاهزة
3. يمكنك رؤية Logs في Dashboard تحت **Functions** → **Logs**

---

## 🔗 روابط مفيدة

- **Functions Dashboard**: https://supabase.com/dashboard/project/bvthjorwubfobnnpjevn/functions
- **Function Logs**: https://supabase.com/dashboard/project/bvthjorwubfobnnpjevn/logs/functions
- **Supabase CLI Docs**: https://supabase.com/docs/guides/cli
