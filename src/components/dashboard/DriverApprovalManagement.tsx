import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { 
  User, Check, X, Clock, Loader2, Phone, IdCard, Image as ImageIcon,
  AlertTriangle, UserCheck, UserX
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DriverData {
  id: string;
  license_number: string;
  phone: string | null;
  status: string | null;
  photo_url: string | null;
  approval_status: string | null;
  user_id: string | null;
  created_at: string | null;
  profile_name?: string | null;
  profile_email?: string | null;
}

export const DriverApprovalManagement = () => {
  const [drivers, setDrivers] = useState<DriverData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDriver, setSelectedDriver] = useState<DriverData | null>(null);
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    action: 'approve' | 'reject';
    driverId: string;
  }>({ open: false, action: 'approve', driverId: '' });
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchPendingDrivers();
  }, []);

  const fetchPendingDrivers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch profile info for each driver
      const driversWithProfiles = await Promise.all(
        (data || []).map(async (driver) => {
          if (driver.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('id', driver.user_id)
              .maybeSingle();
            
            return {
              ...driver,
              profile_name: profile?.full_name || null,
            };
          }
          return driver;
        })
      );

      setDrivers(driversWithProfiles);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      toast({
        title: "خطأ",
        description: "فشل في تحميل بيانات السائقين",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (driverId: string, approve: boolean) => {
    setActionLoading(true);
    try {
      const { error } = await supabase
        .from('drivers')
        .update({ 
          approval_status: approve ? 'approved' : 'rejected',
          status: approve ? 'active' : 'inactive'
        })
        .eq('id', driverId);

      if (error) throw error;

      toast({
        title: approve ? "تم قبول السائق" : "تم رفض السائق",
        description: approve 
          ? "تم قبول السائق بنجاح ويمكنه الآن استخدام التطبيق"
          : "تم رفض السائق ولن يتمكن من استخدام التطبيق",
      });

      fetchPendingDrivers();
    } catch (error) {
      console.error('Error updating driver:', error);
      toast({
        title: "خطأ",
        description: "فشل في تحديث حالة السائق",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
      setConfirmDialog({ open: false, action: 'approve', driverId: '' });
    }
  };

  const getApprovalBadge = (status: string | null) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/30"><UserCheck className="w-3 h-3 ml-1" />مقبول</Badge>;
      case 'rejected':
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/30"><UserX className="w-3 h-3 ml-1" />مرفوض</Badge>;
      default:
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30"><Clock className="w-3 h-3 ml-1" />قيد الانتظار</Badge>;
    }
  };

  const filteredDrivers = drivers.filter(driver => 
    driver.license_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    driver.phone?.includes(searchQuery) ||
    driver.profile_name?.includes(searchQuery)
  );

  const pendingCount = drivers.filter(d => d.approval_status === 'pending' || !d.approval_status).length;
  const approvedCount = drivers.filter(d => d.approval_status === 'approved').length;
  const rejectedCount = drivers.filter(d => d.approval_status === 'rejected').length;

  return (
    <>
      <Helmet>
        <title>موافقات السائقين | بورصة الدمام</title>
      </Helmet>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">موافقات السائقين</h1>
            <p className="text-muted-foreground mt-1">مراجعة وقبول أو رفض طلبات السائقين</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-card p-4 rounded-xl border border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <p className="text-muted-foreground text-sm">قيد الانتظار</p>
                <p className="text-2xl font-bold">{pendingCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-card p-4 rounded-xl border border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <p className="text-muted-foreground text-sm">مقبول</p>
                <p className="text-2xl font-bold">{approvedCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-card p-4 rounded-xl border border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                <UserX className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <p className="text-muted-foreground text-sm">مرفوض</p>
                <p className="text-2xl font-bold">{rejectedCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Input
              placeholder="بحث بالاسم أو رقم الرخصة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10"
            />
            <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          </div>
        </div>

        {/* Drivers Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right">الصورة</TableHead>
                <TableHead className="text-right">الاسم</TableHead>
                <TableHead className="text-right">رقم الرخصة</TableHead>
                <TableHead className="text-right">الهاتف</TableHead>
                <TableHead className="text-right">حالة الموافقة</TableHead>
                <TableHead className="text-right">تاريخ التسجيل</TableHead>
                <TableHead className="text-right">إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : filteredDrivers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10">
                    <User className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">لا يوجد سائقين</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredDrivers.map((driver) => (
                  <TableRow key={driver.id}>
                    <TableCell>
                      {driver.photo_url ? (
                        <button
                          onClick={() => {
                            setSelectedDriver(driver);
                            setPhotoDialogOpen(true);
                          }}
                          className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary/20 hover:border-primary transition-colors"
                        >
                          <img 
                            src={driver.photo_url} 
                            alt="صورة السائق" 
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                          <User className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      {driver.profile_name || 'غير معروف'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <IdCard className="w-4 h-4 text-muted-foreground" />
                        {driver.license_number}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        {driver.phone || '-'}
                      </div>
                    </TableCell>
                    <TableCell>{getApprovalBadge(driver.approval_status)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {driver.created_at 
                        ? new Date(driver.created_at).toLocaleDateString('ar-SA')
                        : '-'}
                    </TableCell>
                    <TableCell>
                      {(!driver.approval_status || driver.approval_status === 'pending') && (
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-400 border-green-500/30 hover:bg-green-500/20"
                            onClick={() => setConfirmDialog({ 
                              open: true, 
                              action: 'approve', 
                              driverId: driver.id 
                            })}
                          >
                            <Check className="w-4 h-4 ml-1" />
                            قبول
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-400 border-red-500/30 hover:bg-red-500/20"
                            onClick={() => setConfirmDialog({ 
                              open: true, 
                              action: 'reject', 
                              driverId: driver.id 
                            })}
                          >
                            <X className="w-4 h-4 ml-1" />
                            رفض
                          </Button>
                        </div>
                      )}
                      {driver.approval_status === 'approved' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-400 border-red-500/30 hover:bg-red-500/20"
                          onClick={() => setConfirmDialog({ 
                            open: true, 
                            action: 'reject', 
                            driverId: driver.id 
                          })}
                        >
                          <UserX className="w-4 h-4 ml-1" />
                          إلغاء الموافقة
                        </Button>
                      )}
                      {driver.approval_status === 'rejected' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-green-400 border-green-500/30 hover:bg-green-500/20"
                          onClick={() => setConfirmDialog({ 
                            open: true, 
                            action: 'approve', 
                            driverId: driver.id 
                          })}
                        >
                          <UserCheck className="w-4 h-4 ml-1" />
                          إعادة القبول
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </motion.div>

      {/* Photo Dialog */}
      <Dialog open={photoDialogOpen} onOpenChange={setPhotoDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>صورة السائق</DialogTitle>
          </DialogHeader>
          {selectedDriver?.photo_url ? (
            <div className="aspect-square rounded-lg overflow-hidden">
              <img 
                src={selectedDriver.photo_url} 
                alt="صورة السائق" 
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="aspect-square rounded-lg bg-muted flex items-center justify-center">
              <div className="text-center">
                <ImageIcon className="w-16 h-16 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">لم يتم رفع صورة</p>
              </div>
            </div>
          )}
          <div className="space-y-2 text-sm">
            <p><strong>الاسم:</strong> {selectedDriver?.profile_name || 'غير معروف'}</p>
            <p><strong>رقم الرخصة:</strong> {selectedDriver?.license_number}</p>
            <p><strong>الهاتف:</strong> {selectedDriver?.phone || '-'}</p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog 
        open={confirmDialog.open} 
        onOpenChange={(open) => setConfirmDialog(prev => ({ ...prev, open }))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-400" />
              تأكيد {confirmDialog.action === 'approve' ? 'القبول' : 'الرفض'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog.action === 'approve' 
                ? 'هل أنت متأكد من قبول هذا السائق؟ سيتمكن من استخدام التطبيق فوراً.'
                : 'هل أنت متأكد من رفض هذا السائق؟ لن يتمكن من استخدام التطبيق.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex gap-2">
            <AlertDialogCancel disabled={actionLoading}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleApproval(confirmDialog.driverId, confirmDialog.action === 'approve')}
              disabled={actionLoading}
              className={confirmDialog.action === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
            >
              {actionLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                confirmDialog.action === 'approve' ? 'قبول' : 'رفض'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
