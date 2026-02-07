// ========================================
// 🔄 سكريبت سحب البيانات من Supabase القديم
// ========================================
// الخطوات:
// 1. افتح أي صفحة في المتصفح (حتى لو Google)
// 2. اضغط F12 لفتح Developer Tools
// 3. اذهب إلى Console
// 4. انسخ هذا الكود كاملاً والصقه واضغط Enter
// ========================================

(async function exportAllData() {
  console.log('🚀 بدء سحب البيانات...');
  
  // تحميل Supabase SDK
  console.log('📦 جاري تحميل Supabase SDK...');
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  
  // إعدادات المشروع القديم
  const SUPABASE_URL = 'https://vlvjnoeojuihfrmmwjwh.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsdmpub2VvanVpaGZybW13andoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3MDgyMzcsImV4cCI6MjA4MzI4NDIzN30.Q-WOWGyaAqnrKNyc6m382VQJmBIqUwhoWrdjnU7hWFw';
  
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
  console.log('✅ تم الاتصال بـ Supabase');
  
  // قائمة الجداول
  const tables = [
    'profiles',
    'user_roles', 
    'schools',
    'navigation_menus',
    'navigation_items',
    'pages',
    'drivers',
    'buses',
    'trips',
    'trip_stops',
    'trip_route_points',
    'driver_biometrics',
    'face_verification_logs',
    'alerts',
    'notifications'
  ];
  
  const exportData = {};
  const errors = [];
  
  for (const table of tables) {
    try {
      console.log(`📥 سحب جدول: ${table}...`);
      const { data, error } = await supabase.from(table).select('*');
      
      if (error) {
        console.error(`❌ خطأ في ${table}:`, error.message);
        errors.push({ table, error: error.message });
        exportData[table] = [];
      } else {
        exportData[table] = data || [];
        console.log(`✅ ${table}: ${data?.length || 0} سجل`);
      }
    } catch (e) {
      console.error(`❌ استثناء في ${table}:`, e.message);
      errors.push({ table, error: e.message });
      exportData[table] = [];
    }
  }
  
  // إنشاء ملخص
  const summary = {
    exportDate: new Date().toISOString(),
    totalTables: tables.length,
    successfulTables: tables.length - errors.length,
    errors: errors,
    recordCounts: {}
  };
  
  for (const table of tables) {
    summary.recordCounts[table] = exportData[table].length;
  }
  
  // الحزمة النهائية
  const finalExport = {
    summary: summary,
    data: exportData
  };
  
  // تحويل لـ JSON
  const jsonString = JSON.stringify(finalExport, null, 2);
  
  // حفظ في localStorage كنسخة احتياطية
  localStorage.setItem('supabase_backup', jsonString);
  console.log('💾 تم حفظ نسخة في localStorage');
  
  // تحميل كملف
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `supabase_backup_${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  console.log('');
  console.log('========================================');
  console.log('📊 ملخص السحب:');
  console.log('========================================');
  console.log(`📅 التاريخ: ${summary.exportDate}`);
  console.log(`📋 الجداول: ${summary.successfulTables}/${summary.totalTables}`);
  console.log('');
  console.log('📈 عدد السجلات:');
  for (const [table, count] of Object.entries(summary.recordCounts)) {
    console.log(`   ${table}: ${count}`);
  }
  
  if (errors.length > 0) {
    console.log('');
    console.log('⚠️ أخطاء:');
    errors.forEach(e => console.log(`   ${e.table}: ${e.error}`));
  }
  
  console.log('');
  console.log('✅ تم تحميل الملف! تحقق من مجلد Downloads');
  console.log('========================================');
  
  return finalExport;
})();
