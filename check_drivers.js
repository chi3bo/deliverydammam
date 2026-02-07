// ========================================
// 🔍 سكريبت التحقق من بيانات السائقين
// ========================================
// الاستخدام: افتح Console في المتصفح والصق هذا الكود
// ========================================

(async function checkDrivers() {
  console.log('🔍 جاري التحقق من بيانات السائقين...');
  
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  
  // المشروع الجديد
  const NEW_PROJECT = {
    url: 'https://bvthjorwubfobnnpjevn.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2dGhqb3J3dWJmb2JubnBqZXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0Nzk5NDUsImV4cCI6MjA4NjA1NTk0NX0.oXqFc54YZagDa7SPszwfywZZ6J4ni8M8nJOKLlF8f70'
  };
  
  const supabase = createClient(NEW_PROJECT.url, NEW_PROJECT.key);
  
  // 1. جلب السائقين
  console.log('\n📋 جاري جلب السائقين...');
  const { data: drivers, error } = await supabase
    .from('drivers')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('❌ خطأ:', error);
    return;
  }
  
  console.log(`✅ وجدنا ${drivers.length} سائق`);
  
  // 2. عرض تفاصيل كل سائق
  console.log('\n========================================');
  console.log('📊 تفاصيل السائقين:');
  console.log('========================================\n');
  
  for (const driver of drivers) {
    console.log(`🚗 السائق: ${driver.id}`);
    console.log(`   User ID: ${driver.user_id || 'غير موجود'}`);
    console.log(`   رقم الرخصة: ${driver.license_number || 'غير موجود'}`);
    console.log(`   الهاتف: ${driver.phone || 'غير موجود'}`);
    console.log(`   الصورة: ${driver.photo_url ? '✅ موجود' : '❌ غير موجود'}`);
    if (driver.photo_url) {
      console.log(`   رابط الصورة: ${driver.photo_url}`);
    }
    console.log(`   Face Verified: ${driver.face_verified ? '✅ نعم' : '❌ لا'}`);
    console.log(`   Face Registered: ${driver.face_registered ? '✅ نعم' : '❌ لا'}`);
    console.log(`   الحالة: ${driver.status || 'غير محدد'}`);
    console.log('');
  }
  
  // 3. التحقق من الصور في Storage
  console.log('\n========================================');
  console.log('📁 التحقق من Storage:');
  console.log('========================================\n');
  
  const driversWithPhotos = drivers.filter(d => d.photo_url);
  
  if (driversWithPhotos.length === 0) {
    console.log('⚠️ لا يوجد سائقين لديهم صور في قاعدة البيانات!');
  } else {
    console.log(`📸 عدد السائقين الذين لديهم صور في DB: ${driversWithPhotos.length}`);
    
    for (const driver of driversWithPhotos) {
      console.log(`\n🔍 اختبار صورة السائق: ${driver.user_id}`);
      console.log(`   URL: ${driver.photo_url}`);
      
      // محاولة الوصول للصورة
      try {
        const response = await fetch(driver.photo_url, { method: 'HEAD' });
        if (response.ok) {
          console.log(`   ✅ الصورة متاحة! (${response.status})`);
          console.log(`   الحجم: ${response.headers.get('content-length')} bytes`);
          console.log(`   النوع: ${response.headers.get('content-type')}`);
        } else {
          console.log(`   ❌ الصورة غير متاحة! (${response.status})`);
        }
      } catch (err) {
        console.log(`   ❌ خطأ في الوصول للصورة: ${err.message}`);
      }
    }
  }
  
  // 4. قائمة الملفات في Storage
  console.log('\n========================================');
  console.log('📂 قائمة الملفات في driver-photos bucket:');
  console.log('========================================\n');
  
  const { data: files, error: filesError } = await supabase
    .storage
    .from('driver-photos')
    .list();
  
  if (filesError) {
    console.error('❌ خطأ في جلب الملفات:', filesError);
  } else {
    console.log(`📁 عدد المجلدات/الملفات: ${files.length}`);
    files.forEach(file => {
      console.log(`   - ${file.name} (${file.id || 'folder'})`);
    });
  }
  
  // 5. الملخص
  console.log('\n========================================');
  console.log('📊 الملخص:');
  console.log('========================================');
  console.log(`👥 إجمالي السائقين: ${drivers.length}`);
  console.log(`📸 سائقين لديهم photo_url: ${driversWithPhotos.length}`);
  console.log(`✅ سائقين face_verified: ${drivers.filter(d => d.face_verified).length}`);
  console.log(`✅ سائقين face_registered: ${drivers.filter(d => d.face_registered).length}`);
  console.log('========================================');
  
  return {
    drivers,
    driversWithPhotos,
    files
  };
})();
