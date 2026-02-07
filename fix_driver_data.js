// ========================================
// 🔧 سكريبت تصحيح بيانات السائقين
// ========================================
// يحدث photo_url, face_verified, face_registered
// ========================================

(async function fixDriverData() {
  console.log('🔧 بدء تصحيح بيانات السائقين...');
  
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  
  const NEW_PROJECT = {
    url: 'https://bvthjorwubfobnnpjevn.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2dGhqb3J3dWJmb2JubnBqZXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0Nzk5NDUsImV4cCI6MjA4NjA1NTk0NX0.oXqFc54YZagDa7SPszwfywZZ6J4ni8M8nJOKLlF8f70'
  };
  
  const supabase = createClient(NEW_PROJECT.url, NEW_PROJECT.key);
  
  // 1. جلب السائق
  console.log('📋 جاري جلب بيانات السائق...');
  const driverId = '097a6cba-f48c-4341-8974-1e6ffbf3fa05';
  const userId = '86a2d494-f708-4f1f-912e-e813ab0feb82';
  
  const { data: driver, error: driverError } = await supabase
    .from('drivers')
    .select('*')
    .eq('id', driverId)
    .single();
  
  if (driverError) {
    console.error('❌ خطأ في جلب السائق:', driverError);
    return;
  }
  
  console.log('✅ تم جلب بيانات السائق');
  console.log('البيانات الحالية:', driver);
  
  // 2. التحقق من وجود الصورة في Storage
  console.log('\n📁 التحقق من Storage...');
  const { data: files, error: filesError } = await supabase
    .storage
    .from('driver-photos')
    .list(userId);
  
  if (filesError) {
    console.error('❌ خطأ في Storage:', filesError);
    return;
  }
  
  console.log(`✅ وجدنا ${files.length} ملف في المجلد ${userId}`);
  
  if (files.length === 0) {
    console.log('⚠️ لا توجد ملفات للتحديث!');
    return;
  }
  
  // 3. بناء URL الصورة
  const imageFile = files[0]; // نأخذ أول ملف
  const photoUrl = `${NEW_PROJECT.url}/storage/v1/object/public/driver-photos/${userId}/${imageFile.name}`;
  
  console.log('\n📸 الصورة الموجودة:');
  console.log(`   اسم الملف: ${imageFile.name}`);
  console.log(`   الرابط الجديد: ${photoUrl}`);
  
  // 4. اختبار الوصول للصورة
  console.log('\n🔍 اختبار الوصول للصورة...');
  try {
    const response = await fetch(photoUrl, { method: 'HEAD' });
    if (response.ok) {
      console.log('✅ الصورة متاحة!');
      console.log(`   الحجم: ${response.headers.get('content-length')} bytes`);
      console.log(`   النوع: ${response.headers.get('content-type')}`);
    } else {
      console.log(`❌ الصورة غير متاحة! (${response.status})`);
      return;
    }
  } catch (err) {
    console.error('❌ خطأ في الوصول للصورة:', err);
    return;
  }
  
  // 5. تحديث بيانات السائق
  console.log('\n💾 تحديث بيانات السائق...');
  
  const updateData = {
    photo_url: photoUrl,
    face_registered: true,
    face_verified: true,
    last_verification: new Date().toISOString()
  };
  
  console.log('البيانات الجديدة:', updateData);
  
  const { data: updatedDriver, error: updateError } = await supabase
    .from('drivers')
    .update(updateData)
    .eq('id', driverId)
    .select()
    .single();
  
  if (updateError) {
    console.error('❌ خطأ في التحديث:', updateError);
    return;
  }
  
  console.log('\n✅ تم التحديث بنجاح!');
  console.log('البيانات المحدثة:', updatedDriver);
  
  // 6. التحقق النهائي
  console.log('\n========================================');
  console.log('✨ الملخص النهائي:');
  console.log('========================================');
  console.log(`✅ photo_url: ${updatedDriver.photo_url ? 'تم التحديث' : 'فشل'}`);
  console.log(`✅ face_registered: ${updatedDriver.face_registered ? 'true' : 'false'}`);
  console.log(`✅ face_verified: ${updatedDriver.face_verified ? 'true' : 'false'}`);
  console.log(`✅ last_verification: ${updatedDriver.last_verification}`);
  console.log('========================================');
  console.log('\n🎉 تم إصلاح البيانات! يمكنك الآن رؤية الصورة في التطبيق.');
  
  return updatedDriver;
})();
