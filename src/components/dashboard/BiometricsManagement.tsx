import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, 
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, 
  AlertDialogTitle, AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { 
  Fingerprint, Search, Loader2, Trash2, RefreshCw, 
  Smartphone, CheckCircle, XCircle, Calendar, FileDown
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface BiometricData {
  id: string;
  driver_id: string;
  credential_id: string;
  credential_type: string;
  device_name: string | null;
  device_model: string | null;
  device_os: string | null;
  device_browser: string | null;
  device_uuid: string | null;
  created_at: string;
  last_used_at: string | null;
  driver?: {
    license_number: string;
    phone: string | null;
    status: string | null;
  };
}

interface DriverWithBiometrics {
  id: string;
  license_number: string;
  phone: string | null;
  status: string | null;
  biometric_registered: boolean | null;
  face_registered: boolean | null;
  biometrics_count: number;
}

export const BiometricsManagement = () => {
  const [biometrics, setBiometrics] = useState<BiometricData[]>([]);
  const [drivers, setDrivers] = useState<DriverWithBiometrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [resettingDriverId, setResettingDriverId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch all biometrics with driver info
      const { data: biometricsData, error: bioError } = await supabase
        .from('driver_biometrics')
        .select(`
          *,
          driver:drivers(license_number, phone, status)
        `)
        .order('created_at', { ascending: false });

      if (bioError) throw bioError;

      // Fetch drivers with biometric status
      const { data: driversData, error: driversError } = await supabase
        .from('drivers')
        .select('id, license_number, phone, status, biometric_registered, face_registered')
        .order('created_at', { ascending: false });

      if (driversError) throw driversError;

      // Count biometrics per driver
      const biometricsCount: Record<string, number> = {};
      (biometricsData || []).forEach(bio => {
        biometricsCount[bio.driver_id] = (biometricsCount[bio.driver_id] || 0) + 1;
      });

      const driversWithCount = (driversData || []).map(driver => ({
        ...driver,
        biometrics_count: biometricsCount[driver.id] || 0
      }));

      setBiometrics(biometricsData || []);
      setDrivers(driversWithCount);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء تحميل البيانات", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBiometric = async (biometricId: string, driverId: string) => {
    setDeletingId(biometricId);
    try {
      const { error } = await supabase
        .from('driver_biometrics')
        .delete()
        .eq('id', biometricId);

      if (error) throw error;

      // Check remaining biometrics for this driver
      const { data: remaining } = await supabase
        .from('driver_biometrics')
        .select('id')
        .eq('driver_id', driverId);

      // Update driver status if no biometrics left
      if (!remaining || remaining.length === 0) {
        await supabase
          .from('drivers')
          .update({ biometric_registered: false })
          .eq('id', driverId);
      }

      toast({ title: "تم", description: "تم حذف البصمة بنجاح" });
      fetchData();
    } catch (error) {
      console.error('Error deleting biometric:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء حذف البصمة", variant: "destructive" });
    } finally {
      setDeletingId(null);
    }
  };

  const handleResetDriverBiometrics = async (driverId: string) => {
    setResettingDriverId(driverId);
    try {
      // Delete all biometrics for this driver
      const { error: deleteError } = await supabase
        .from('driver_biometrics')
        .delete()
        .eq('driver_id', driverId);

      if (deleteError) throw deleteError;

      // Update driver status
      const { error: updateError } = await supabase
        .from('drivers')
        .update({ 
          biometric_registered: false,
          face_registered: false,
          face_verified: false
        })
        .eq('id', driverId);

      if (updateError) throw updateError;

      toast({ title: "تم", description: "تم إعادة تعيين جميع البصمات للسائق" });
      fetchData();
    } catch (error) {
      console.error('Error resetting biometrics:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء إعادة التعيين", variant: "destructive" });
    } finally {
      setResettingDriverId(null);
    }
  };

  const filteredDrivers = drivers.filter(driver =>
    driver.license_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (driver.phone?.includes(searchQuery))
  );

  const getCredentialTypeLabel = (type: string) => {
    switch (type) {
      case 'webauthn':
        return 'بصمة الإصبع / الوجه';
      case 'fingerprint':
        return 'بصمة الإصبع';
      case 'face':
        return 'بصمة الوجه';
      default:
        return type;
    }
  };

  const exportDriversPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    
    // Add Arabic font support - use Helvetica as fallback
    doc.setFont("helvetica");
    
    // Title
    doc.setFontSize(18);
    doc.text("Drivers & Biometrics Report", 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 14, 28);
    
    // Stats summary
    doc.setFontSize(12);
    doc.text(`Total Drivers: ${drivers.length}`, 14, 38);
    doc.text(`Registered: ${drivers.filter(d => d.biometric_registered).length}`, 80, 38);
    doc.text(`Not Registered: ${drivers.filter(d => !d.biometric_registered).length}`, 140, 38);
    doc.text(`Total Biometrics: ${biometrics.length}`, 200, 38);

    // Drivers table
    const driversTableData = filteredDrivers.map(driver => [
      driver.license_number,
      driver.phone || '-',
      driver.biometrics_count.toString(),
      driver.biometric_registered ? 'Registered' : 'Not Registered',
      driver.status || 'inactive'
    ]);

    autoTable(doc, {
      startY: 45,
      head: [['License Number', 'Phone', 'Biometrics Count', 'Status', 'Driver Status']],
      body: driversTableData,
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246] },
      styles: { fontSize: 9 },
    });

    // Biometrics details table
    const finalY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 15;
    
    doc.setFontSize(14);
    doc.text("Biometrics Details", 14, finalY);

    const biometricsTableData = biometrics.map(bio => [
      bio.driver?.license_number || '-',
      bio.credential_type === 'webauthn' ? 'Fingerprint/Face' : bio.credential_type,
      bio.device_name || 'Unknown',
      format(new Date(bio.created_at), 'dd/MM/yyyy'),
      bio.last_used_at ? format(new Date(bio.last_used_at), 'dd/MM/yyyy HH:mm') : 'Never used'
    ]);

    autoTable(doc, {
      startY: finalY + 5,
      head: [['Driver', 'Type', 'Device', 'Registered', 'Last Used']],
      body: biometricsTableData,
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129] },
      styles: { fontSize: 9 },
    });

    // Save
    doc.save(`drivers-biometrics-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    toast({ title: "تم", description: "تم تصدير التقرير بنجاح" });
  };

  const exportBiometricsPDF = () => {
    const doc = new jsPDF();
    
    doc.setFont("helvetica");
    
    // Title
    doc.setFontSize(18);
    doc.text("Biometrics Report", 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 14, 28);
    
    // Stats
    doc.setFontSize(12);
    doc.text(`Total Biometrics: ${biometrics.length}`, 14, 40);

    // Group by type
    const typeGroups: Record<string, number> = {};
    biometrics.forEach(bio => {
      typeGroups[bio.credential_type] = (typeGroups[bio.credential_type] || 0) + 1;
    });

    let yPos = 50;
    Object.entries(typeGroups).forEach(([type, count]) => {
      const label = type === 'webauthn' ? 'Fingerprint/Face (WebAuthn)' : type;
      doc.text(`${label}: ${count}`, 14, yPos);
      yPos += 8;
    });

    // Table
    const tableData = biometrics.map(bio => [
      bio.driver?.license_number || '-',
      bio.credential_type === 'webauthn' ? 'Fingerprint/Face' : bio.credential_type,
      bio.device_name || 'Unknown',
      format(new Date(bio.created_at), 'dd/MM/yyyy HH:mm'),
      bio.last_used_at ? format(new Date(bio.last_used_at), 'dd/MM/yyyy HH:mm') : 'Never'
    ]);

    autoTable(doc, {
      startY: yPos + 10,
      head: [['Driver License', 'Biometric Type', 'Device', 'Registration Date', 'Last Used']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [99, 102, 241] },
      styles: { fontSize: 8 },
    });

    doc.save(`biometrics-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    toast({ title: "تم", description: "تم تصدير تقرير البصمات بنجاح" });
  };

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | إدارة البصمات</title>
      </Helmet>

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground">إدارة البصمات</h1>
            <p className="text-muted-foreground mt-1">إدارة بصمات السائقين والتحقق البيومتري</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button onClick={exportDriversPDF} variant="outline" className="gap-2">
              <FileDown className="w-4 h-4" />
              تقرير السائقين
            </Button>
            <Button onClick={exportBiometricsPDF} variant="outline" className="gap-2">
              <FileDown className="w-4 h-4" />
              تقرير البصمات
            </Button>
            <Button onClick={fetchData} variant="outline" className="gap-2">
              <RefreshCw className="w-4 h-4" />
              تحديث
            </Button>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-2xl border border-border p-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Fingerprint className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{biometrics.length}</p>
                <p className="text-sm text-muted-foreground">إجمالي البصمات</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-card rounded-2xl border border-border p-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {drivers.filter(d => d.biometric_registered).length}
                </p>
                <p className="text-sm text-muted-foreground">سائقين مسجلين</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-card rounded-2xl border border-border p-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <XCircle className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {drivers.filter(d => !d.biometric_registered).length}
                </p>
                <p className="text-sm text-muted-foreground">بدون بصمة</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث عن سائق..."
            className="pr-10"
          />
        </div>

        {/* Drivers Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl border border-border overflow-hidden"
        >
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold text-foreground">السائقين والبصمات المسجلة</h3>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">السائق</TableHead>
                  <TableHead className="text-right">رقم الرخصة</TableHead>
                  <TableHead className="text-right">الهاتف</TableHead>
                  <TableHead className="text-right">عدد البصمات</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDrivers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <Fingerprint className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                      <p className="text-muted-foreground">لا يوجد سائقين</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredDrivers.map((driver) => (
                    <TableRow key={driver.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Fingerprint className="w-5 h-5 text-primary" />
                          </div>
                          <p className="font-medium text-foreground">سائق</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground" dir="ltr">
                        {driver.license_number}
                      </TableCell>
                      <TableCell className="text-muted-foreground" dir="ltr">
                        {driver.phone || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1">
                          <Fingerprint className="w-3 h-3" />
                          {driver.biometrics_count}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {driver.biometric_registered ? (
                          <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 gap-1">
                            <CheckCircle className="w-3 h-3" />
                            مسجل
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 gap-1">
                            <XCircle className="w-3 h-3" />
                            غير مسجل
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {driver.biometrics_count > 0 && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="destructive" 
                                size="sm" 
                                className="gap-1"
                                disabled={resettingDriverId === driver.id}
                              >
                                {resettingDriverId === driver.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <RefreshCw className="w-4 h-4" />
                                )}
                                إعادة تعيين
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>إعادة تعيين البصمات</AlertDialogTitle>
                                <AlertDialogDescription>
                                  سيتم حذف جميع البصمات المسجلة لهذا السائق. سيحتاج السائق لإعادة تسجيل بصمته من جديد.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter className="gap-2">
                                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleResetDriverBiometrics(driver.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  تأكيد الحذف
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </motion.div>

        {/* Biometrics Details */}
        {biometrics.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-card rounded-2xl border border-border overflow-hidden"
          >
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-foreground">تفاصيل البصمات المسجلة</h3>
            </div>
            
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">السائق</TableHead>
                    <TableHead className="text-right">نوع البصمة</TableHead>
                    <TableHead className="text-right">الجهاز</TableHead>
                    <TableHead className="text-right">نظام التشغيل</TableHead>
                    <TableHead className="text-right">المتصفح</TableHead>
                    <TableHead className="text-right">معرف الجهاز</TableHead>
                    <TableHead className="text-right">تاريخ التسجيل</TableHead>
                    <TableHead className="text-right">آخر استخدام</TableHead>
                    <TableHead className="text-right">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {biometrics.map((bio) => (
                    <TableRow key={bio.id}>
                      <TableCell className="text-muted-foreground" dir="ltr">
                        {bio.driver?.license_number || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="gap-1">
                          <Fingerprint className="w-3 h-3" />
                          {getCredentialTypeLabel(bio.credential_type)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Smartphone className="w-4 h-4" />
                          {bio.device_model || bio.device_name || 'غير معروف'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {bio.device_os || '-'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {bio.device_browser || '-'}
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-1 rounded" dir="ltr">
                          {bio.device_uuid ? `${bio.device_uuid.slice(0, 8)}...` : '-'}
                        </code>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Calendar className="w-4 h-4" />
                          {format(new Date(bio.created_at), 'dd MMM yyyy', { locale: ar })}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {bio.last_used_at 
                          ? format(new Date(bio.last_used_at), 'dd MMM yyyy HH:mm', { locale: ar })
                          : 'لم يستخدم بعد'
                        }
                      </TableCell>
                      <TableCell>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              disabled={deletingId === bio.id}
                            >
                              {deletingId === bio.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>حذف البصمة</AlertDialogTitle>
                              <AlertDialogDescription>
                                هل أنت متأكد من حذف هذه البصمة؟ لن يتمكن السائق من استخدامها للتسجيل.
                                <div className="mt-3 p-3 bg-muted rounded-lg text-sm">
                                  <p><strong>الجهاز:</strong> {bio.device_model || bio.device_name || 'غير معروف'}</p>
                                  <p><strong>النظام:</strong> {bio.device_os || '-'}</p>
                                  <p><strong>المعرف:</strong> <code dir="ltr">{bio.device_uuid || '-'}</code></p>
                                </div>
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter className="gap-2">
                              <AlertDialogCancel>إلغاء</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteBiometric(bio.id, bio.driver_id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                حذف
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </motion.div>
        )}
      </div>
    </>
  );
};
