// ========================================
// 📁 سكريبت نقل ملفات Storage بين مشاريع Supabase
// ========================================
// الاستخدام:
// 1. افتح Developer Tools في المتصفح (F12)
// 2. انسخ والصق هذا الكود في Console
// 3. اضغط Enter
// ========================================

(async function migrateStorage() {
  console.log('🚀 بدء نقل ملفات Storage...');
  
  // تحميل Supabase SDK
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  
  // ========================================
  // إعدادات المشروع القديم (للسحب منه)
  // ========================================
  const OLD_PROJECT = {
    url: 'https://vlvjnoeojuihfrmmwjwh.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsdmpub2VvanVpaGZybW13andoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3MDgyMzcsImV4cCI6MjA4MzI4NDIzN30.Q-WOWGyaAqnrKNyc6m382VQJmBIqUwhoWrdjnU7hWFw'
  };
  
  // ========================================
  // إعدادات المشروع الجديد (للنقل إليه)
  // ========================================
  const NEW_PROJECT = {
    url: 'https://bvthjorwubfobnnpjevn.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2dGhqb3J3dWJmb2JubnBqZXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0Nzk5NDUsImV4cCI6MjA4NjA1NTk0NX0.oXqFc54YZagDa7SPszwfywZZ6J4ni8M8nJOKLlF8f70'
  };
  
  const oldSupabase = createClient(OLD_PROJECT.url, OLD_PROJECT.key);
  const newSupabase = createClient(NEW_PROJECT.url, NEW_PROJECT.key);
  
  console.log('✅ تم الاتصال بكلا المشروعين');
  
  // ========================================
  // 1. قائمة الملفات من drivers table
  // ========================================
  console.log('📋 جاري جلب قائمة السائقين...');
  const { data: drivers, error: driversError } = await oldSupabase
    .from('drivers')
    .select('id, user_id, photo_url')
    .not('photo_url', 'is', null);
  
  if (driversError) {
    console.error('❌ خطأ في جلب السائقين:', driversError);
    return;
  }
  
  console.log(`✅ وجدنا ${drivers.length} سائق لديهم صور`);
  
  if (drivers.length === 0) {
    console.log('⚠️ لا توجد صور لنقلها!');
    return;
  }
  
  // ========================================
  // 2. نقل الملفات
  // ========================================
  const results = {
    success: [],
    failed: [],
    skipped: []
  };
  
  for (const driver of drivers) {
    try {
      console.log(`\n📸 معالجة صورة السائق: ${driver.user_id}...`);
      
      // استخراج المسار من URL
      const photoUrl = driver.photo_url;
      const urlMatch = photoUrl.match(/\/storage\/v1\/object\/public\/driver-photos\/(.*)/);
      
      if (!urlMatch) {
        console.log(`⚠️ تخطي: URL غير صحيح`);
        results.skipped.push({ driver_id: driver.id, reason: 'Invalid URL' });
        continue;
      }
      
      const filePath = urlMatch[1]; // مثل: 86a2d494-f708-4f1f-912e-e813ab0feb82/1770409220685.jpg
      console.log(`   المسار: ${filePath}`);
      
      // تحميل الملف من المشروع القديم
      console.log(`   📥 تحميل الملف...`);
      const { data: fileData, error: downloadError } = await oldSupabase
        .storage
        .from('driver-photos')
        .download(filePath);
      
      if (downloadError) {
        console.error(`   ❌ فشل التحميل:`, downloadError.message);
        results.failed.push({ driver_id: driver.id, error: downloadError.message });
        continue;
      }
      
      console.log(`   ✅ تم التحميل (${(fileData.size / 1024).toFixed(2)} KB)`);
      
      // رفع الملف للمشروع الجديد
      console.log(`   📤 رفع الملف للمشروع الجديد...`);
      const { data: uploadData, error: uploadError } = await newSupabase
        .storage
        .from('driver-photos')
        .upload(filePath, fileData, {
          contentType: fileData.type,
          upsert: true // استبدال إذا كان موجوداً
        });
      
      if (uploadError) {
        console.error(`   ❌ فشل الرفع:`, uploadError.message);
        results.failed.push({ driver_id: driver.id, error: uploadError.message });
        continue;
      }
      
      console.log(`   ✅ تم الرفع بنجاح!`);
      
      // تحديث photo_url في قاعدة البيانات الجديدة
      const newPhotoUrl = photoUrl.replace(
        OLD_PROJECT.url,
        NEW_PROJECT.url
      );
      
      const { error: updateError } = await newSupabase
        .from('drivers')
        .update({ photo_url: newPhotoUrl })
        .eq('id', driver.id);
      
      if (updateError) {
        console.warn(`   ⚠️ تحذير: فشل تحديث URL في قاعدة البيانات:`, updateError.message);
      } else {
        console.log(`   ✅ تم تحديث URL في قاعدة البيانات`);
      }
      
      results.success.push({
        driver_id: driver.id,
        file_path: filePath,
        size: fileData.size
      });
      
    } catch (error) {
      console.error(`   ❌ استثناء:`, error.message);
      results.failed.push({ driver_id: driver.id, error: error.message });
    }
  }
  
  // ========================================
  // 3. ملخص النتائج
  // ========================================
  console.log('\n========================================');
  console.log('📊 ملخص النقل:');
  console.log('========================================');
  console.log(`✅ نجح: ${results.success.length} ملف`);
  console.log(`❌ فشل: ${results.failed.length} ملف`);
  console.log(`⏭️ تم تخطي: ${results.skipped.length} ملف`);
  console.log('========================================');
  
  if (results.success.length > 0) {
    console.log('\n✅ الملفات الناجحة:');
    results.success.forEach(r => {
      console.log(`   - ${r.file_path} (${(r.size / 1024).toFixed(2)} KB)`);
    });
  }
  
  if (results.failed.length > 0) {
    console.log('\n❌ الملفات الفاشلة:');
    results.failed.forEach(r => {
      console.log(`   - ${r.driver_id}: ${r.error}`);
    });
  }
  
  if (results.skipped.length > 0) {
    console.log('\n⏭️ الملفات المتخطاة:');
    results.skipped.forEach(r => {
      console.log(`   - ${r.driver_id}: ${r.reason}`);
    });
  }
  
  console.log('\n========================================');
  console.log('✨ انتهى النقل!');
  console.log('========================================');
  
  return results;
})();
