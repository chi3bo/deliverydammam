// ========================================
// 🚀 سكريبت النقل الكامل - مع إنشاء المستخدمين
// ========================================
// هذا السكريبت يقوم بـ:
// 1. إنشاء المستخدمين بكلمة مرور افتراضية
// 2. رفع كل البيانات
// ========================================
// الخطوات:
// 1. افتح أي صفحة في المتصفح
// 2. اضغط F12 > Console
// 3. انسخ هذا الكود كاملاً والصقه واضغط Enter
// ========================================

(async function fullMigration() {
  console.log('🚀 بدء النقل الكامل...');
  
  // تحميل Supabase SDK
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  
  // إعدادات المشروع الجديد
  const SUPABASE_URL = 'https://bvthjorwubfobnnpjevn.supabase.co';
  const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2dGhqb3J3dWJmb2JubnBqZXZuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDQ3OTk0NSwiZXhwIjoyMDg2MDU1OTQ1fQ.mp2m5ywcmzossGU080M7OTP7z3-WC9PMA0X2Ite1dj4';
  
  // ⚠️ كلمة المرور الافتراضية - أخبر المستخدمين بها
  const DEFAULT_PASSWORD = 'Dammam@2026';
  
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  console.log('✅ تم الاتصال بـ Supabase');

  // ========================================
  // بيانات المستخدمين (من المشروع القديم)
  // ========================================
  const users = [
    { id: "c9a2ab0a-fb00-4d66-b08a-d15f8d5eb645", email: "ahmed_elhenawy_admin@dammam.com", full_name: "Ahmed Elhenawy", role: "admin" },
    { id: "a969a8ef-4aca-4123-a077-158e0d7e106b", email: "ahmed_elhenawy_driver@dammam.com", full_name: "Ahmed Elhenawy", role: "driver" },
    { id: "ac98884a-8520-4795-a47a-efc678c0d147", email: "abdulrahman_albakl@dammam.com", full_name: "عبد الرحمن البكل", role: "driver" },
    { id: "6f43b09f-f56b-423f-80ba-af3a2e04c6a6", email: "borsa_dammam@dammam.com", full_name: "Borsa Al Dammam Transportation Company", role: "admin" },
    { id: "29301623-6623-4ca6-a017-f762ae9774fe", email: "ahmed_alsayed@dammam.com", full_name: "احمد السيد", role: "driver" },
    { id: "b565a02a-72c6-49e0-a7cd-4f6fc9acbf47", email: "ahmed_driver@dammam.com", full_name: "Ahmed", role: "driver" },
    { id: "db497138-0a84-4879-8be7-ddb09e25d9b2", email: "abdalrhman_mohammad@dammam.com", full_name: "Abdalrhman Mohammad", role: "driver" },
    { id: "71717dfb-6e15-42a1-8786-f312efb0a306", email: "ahmed_alwahed@dammam.com", full_name: "احمد الواحد", role: "driver" },
    { id: "86a2d494-f708-4f1f-912e-e813ab0feb82", email: "ahmed_abdal@dammam.com", full_name: "أحمد عبدال", role: "driver" }
  ];

  // ========================================
  // الخطوة 1: إنشاء المستخدمين
  // ========================================
  console.log('');
  console.log('========================================');
  console.log('👤 الخطوة 1: إنشاء المستخدمين');
  console.log('========================================');
  
  const createdUsers = [];
  const userErrors = [];

  for (const user of users) {
    try {
      console.log(`👤 إنشاء: ${user.full_name}...`);
      
      const { data, error } = await supabase.auth.admin.createUser({
        id: user.id,
        email: user.email,
        password: DEFAULT_PASSWORD,
        email_confirm: true, // تأكيد الإيميل تلقائياً
        user_metadata: {
          full_name: user.full_name
        }
      });

      if (error) {
        if (error.message.includes('already exists') || error.message.includes('duplicate')) {
          console.log(`⏭️ ${user.full_name} موجود بالفعل`);
        } else {
          console.error(`❌ خطأ: ${error.message}`);
          userErrors.push({ user: user.full_name, error: error.message });
        }
      } else {
        console.log(`✅ تم إنشاء: ${user.full_name}`);
        createdUsers.push(user);
      }
    } catch (e) {
      console.error(`❌ استثناء في ${user.full_name}:`, e.message);
      userErrors.push({ user: user.full_name, error: e.message });
    }
  }

  // انتظار قليلاً للتأكد من إنشاء المستخدمين
  await new Promise(resolve => setTimeout(resolve, 2000));

  // ========================================
  // الخطوة 2: رفع البيانات
  // ========================================
  console.log('');
  console.log('========================================');
  console.log('📤 الخطوة 2: رفع البيانات');
  console.log('========================================');

  // البيانات
  const data = {
    profiles: [
      { id: "c9a2ab0a-fb00-4d66-b08a-d15f8d5eb645", full_name: "Ahmed Elhenawy", phone: null, avatar_url: null, created_at: "2026-01-06T16:28:08.608462+00:00", updated_at: "2026-01-06T16:28:08.608462+00:00" },
      { id: "a969a8ef-4aca-4123-a077-158e0d7e106b", full_name: "Ahmed Elhenawy", phone: null, avatar_url: null, created_at: "2026-01-06T18:48:18.065064+00:00", updated_at: "2026-01-06T18:48:18.065064+00:00" },
      { id: "ac98884a-8520-4795-a47a-efc678c0d147", full_name: "عبد الرحمن البكل", phone: null, avatar_url: null, created_at: "2026-01-09T20:05:40.910802+00:00", updated_at: "2026-01-09T20:05:40.910802+00:00" },
      { id: "6f43b09f-f56b-423f-80ba-af3a2e04c6a6", full_name: "Borsa Al Dammam Transportation Company", phone: null, avatar_url: null, created_at: "2026-01-10T17:22:15.857539+00:00", updated_at: "2026-01-10T17:22:15.857539+00:00" },
      { id: "29301623-6623-4ca6-a017-f762ae9774fe", full_name: "احمد السيد", phone: null, avatar_url: null, created_at: "2026-01-15T04:49:35.398947+00:00", updated_at: "2026-01-15T04:49:35.398947+00:00" },
      { id: "b565a02a-72c6-49e0-a7cd-4f6fc9acbf47", full_name: "Ahmed", phone: null, avatar_url: null, created_at: "2026-02-03T07:30:51.303601+00:00", updated_at: "2026-02-03T07:30:51.303601+00:00" },
      { id: "db497138-0a84-4879-8be7-ddb09e25d9b2", full_name: "Abdalrhman Mohammad", phone: null, avatar_url: null, created_at: "2026-02-03T11:41:48.087927+00:00", updated_at: "2026-02-03T11:41:48.087927+00:00" },
      { id: "71717dfb-6e15-42a1-8786-f312efb0a306", full_name: "احمد الواحد", phone: null, avatar_url: null, created_at: "2026-02-06T19:19:27.9589+00:00", updated_at: "2026-02-06T19:19:27.9589+00:00" },
      { id: "86a2d494-f708-4f1f-912e-e813ab0feb82", full_name: "أحمد عبدال", phone: null, avatar_url: null, created_at: "2026-02-06T20:20:19.49876+00:00", updated_at: "2026-02-06T20:20:19.49876+00:00" }
    ],
    user_roles: [
      { id: "e84fe646-37b0-4f56-858a-34d5b4f7cedf", user_id: "c9a2ab0a-fb00-4d66-b08a-d15f8d5eb645", role: "admin" },
      { id: "feba0c90-d340-4f21-936e-64366264a574", user_id: "a969a8ef-4aca-4123-a077-158e0d7e106b", role: "driver" },
      { id: "a5c90c46-da05-46a0-aec2-6d6112f7bd1e", user_id: "6f43b09f-f56b-423f-80ba-af3a2e04c6a6", role: "admin" },
      { id: "5132d7ed-ee08-4ffd-9dd3-1af582779c6b", user_id: "29301623-6623-4ca6-a017-f762ae9774fe", role: "driver" },
      { id: "462b1342-cefb-43c0-b9b2-8bf53ce82292", user_id: "b565a02a-72c6-49e0-a7cd-4f6fc9acbf47", role: "driver" },
      { id: "d3d5789e-9049-482c-8c3f-e82382c2e530", user_id: "db497138-0a84-4879-8be7-ddb09e25d9b2", role: "driver" },
      { id: "857c83ec-26cf-42f8-8f46-88d7517a1d49", user_id: "71717dfb-6e15-42a1-8786-f312efb0a306", role: "driver" },
      { id: "3b999d3c-e4de-4255-8b63-d1022aa6dc27", user_id: "86a2d494-f708-4f1f-912e-e813ab0feb82", role: "driver" }
    ],
    schools: [
      { id: "ece096dd-fdd1-4fc3-87ae-1b98c2568ec4", name: "مجمع شموع الامل للتربيه النهاريه", address: "الدمام ,حي النور", phone: null, email: null, manager_id: null, status: "pending", created_at: "2026-02-03T08:29:42.210528+00:00", updated_at: "2026-02-03T08:29:42.210528+00:00" }
    ],
    navigation_menus: [
      { id: "445ad350-75b7-4c6b-b2ea-c8dbd1505183", name: "القائمة الرئيسية", location: "header", is_active: true, created_at: "2026-01-06T18:39:54.675427+00:00", updated_at: "2026-01-06T18:39:54.675427+00:00" }
    ],
    buses: [
      { id: "8b8ae878-725c-4bfd-b97d-a852b639d0dc", plate_number: "ABC-1234", model: "Toyota Coaster", capacity: 30, school_id: null, status: "inactive", current_lat: 26.4214088, current_lng: 50.0986452, created_at: "2026-01-07T18:11:43.772133+00:00", updated_at: "2026-02-06T22:51:21.801848+00:00", driver_id: null, current_speed: 0 },
      { id: "1d4dd37f-773a-4264-8d8e-3846ea7f6cde", plate_number: "Bvv 654", model: "Bmw", capacity: 30, school_id: null, status: "active", current_lat: 26.42401095, current_lng: 50.09654339, created_at: "2026-01-15T04:54:13.240219+00:00", updated_at: "2026-02-06T20:23:55.538415+00:00", driver_id: null, current_speed: 17 }
    ],
    drivers: [
      { id: "097a6cba-f48c-4341-8974-1e6ffbf3fa05", user_id: "86a2d494-f708-4f1f-912e-e813ab0feb82", license_number: "56788999", license_expiry: null, phone: "0555168409", photo_url: null, bus_id: null, school_id: null, status: "inactive", face_verified: false, last_verification: null, created_at: "2026-02-06T20:20:21.783064+00:00", updated_at: "2026-02-06T22:51:21.974237+00:00", biometric_registered: false, face_registered: false, approval_status: "pending" }
    ],
    trips: [
      { id: "330aab1a-3b79-46d5-bb4d-d99df4cf41b0", bus_id: "8b8ae878-725c-4bfd-b97d-a852b639d0dc", driver_id: "097a6cba-f48c-4341-8974-1e6ffbf3fa05", school_id: null, trip_type: "morning", status: "completed", start_time: "2026-02-06T20:26:16.419+00:00", end_time: "2026-02-06T20:28:59.913+00:00", route_data: null, created_at: "2026-02-06T20:26:16.847265+00:00", updated_at: "2026-02-06T20:29:00.163754+00:00", total_distance_km: 2.52, avg_speed_kmh: 79.3, max_speed_kmh: 86.9, total_stops: 1, driver_photo_url: null },
      { id: "1419b3a7-576c-4851-9572-7987547c0092", bus_id: "8b8ae878-725c-4bfd-b97d-a852b639d0dc", driver_id: "097a6cba-f48c-4341-8974-1e6ffbf3fa05", school_id: null, trip_type: "morning", status: "completed", start_time: "2026-02-06T22:49:14.917+00:00", end_time: "2026-02-06T22:51:21.412+00:00", route_data: null, created_at: "2026-02-06T22:49:15.142932+00:00", updated_at: "2026-02-06T22:51:21.62448+00:00", total_distance_km: 0.02, avg_speed_kmh: 0.1, max_speed_kmh: 0.2, total_stops: 0, driver_photo_url: null }
    ],
    face_verification_logs: [
      { id: "3a364cae-b0d8-4cad-bdd3-32089a425120", driver_id: "097a6cba-f48c-4341-8974-1e6ffbf3fa05", verified_at: "2026-02-06T20:22:24.279108+00:00", success: true, confidence: 95, reason: "Facial features match", ip_address: "5.244.236.127", user_agent: "Chrome Mobile" },
      { id: "52bfea07-9226-4bd3-903a-6ed34e306fbf", driver_id: "097a6cba-f48c-4341-8974-1e6ffbf3fa05", verified_at: "2026-02-06T20:25:29.025615+00:00", success: true, confidence: 85, reason: "Facial features match", ip_address: "5.244.236.127", user_agent: "Chrome Mobile" },
      { id: "a1429992-e4f3-449e-abba-f0ce829ef347", driver_id: "097a6cba-f48c-4341-8974-1e6ffbf3fa05", verified_at: "2026-02-06T20:26:09.190286+00:00", success: true, confidence: 95, reason: "Facial features match", ip_address: "5.244.236.127", user_agent: "Chrome Mobile" },
      { id: "2d4e04b5-ae0c-46d3-a7d6-23a7f0407ac4", driver_id: "097a6cba-f48c-4341-8974-1e6ffbf3fa05", verified_at: "2026-02-06T22:49:11.646652+00:00", success: true, confidence: 90, reason: "Facial features match", ip_address: "5.244.236.127", user_agent: "Chrome Mobile" }
    ]
  };

  // ترتيب الرفع (حسب العلاقات)
  const importOrder = [
    { table: 'schools', data: data.schools },
    { table: 'navigation_menus', data: data.navigation_menus },
    { table: 'buses', data: data.buses },
    { table: 'profiles', data: data.profiles },
    { table: 'user_roles', data: data.user_roles },
    { table: 'drivers', data: data.drivers },
    { table: 'trips', data: data.trips },
    { table: 'face_verification_logs', data: data.face_verification_logs }
  ];

  const results = [];
  const errors = [];

  for (const { table, data: tableData } of importOrder) {
    if (!tableData || tableData.length === 0) {
      console.log(`⏭️ تخطي ${table} (فارغ)`);
      continue;
    }

    try {
      console.log(`📤 رفع ${table}... (${tableData.length} سجل)`);
      const { error } = await supabase.from(table).upsert(tableData, { onConflict: 'id' });
      
      if (error) {
        console.error(`❌ ${table}: ${error.message}`);
        errors.push({ table, error: error.message });
      } else {
        console.log(`✅ ${table}: تم رفع ${tableData.length} سجل`);
        results.push({ table, count: tableData.length });
      }
    } catch (e) {
      console.error(`❌ ${table}: ${e.message}`);
      errors.push({ table, error: e.message });
    }
  }

  // ========================================
  // الملخص النهائي
  // ========================================
  console.log('');
  console.log('========================================');
  console.log('🎉 ملخص النقل الكامل');
  console.log('========================================');
  
  console.log('');
  console.log('👤 المستخدمين:');
  console.log(`   ✅ تم إنشاء: ${createdUsers.length}`);
  if (userErrors.length > 0) console.log(`   ❌ أخطاء: ${userErrors.length}`);
  
  console.log('');
  console.log('📤 البيانات:');
  results.forEach(r => console.log(`   ✅ ${r.table}: ${r.count} سجل`));
  
  if (errors.length > 0) {
    console.log('');
    console.log('⚠️ أخطاء في البيانات:');
    errors.forEach(e => console.log(`   ❌ ${e.table}: ${e.error}`));
  }

  console.log('');
  console.log('========================================');
  console.log('🔑 معلومات تسجيل الدخول:');
  console.log('========================================');
  console.log(`كلمة المرور الافتراضية: ${DEFAULT_PASSWORD}`);
  console.log('');
  console.log('الإيميلات:');
  users.forEach(u => console.log(`   ${u.email} - ${u.full_name}`));
  console.log('========================================');

  return { createdUsers, userErrors, results, errors };
})();
