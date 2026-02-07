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
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
  DialogFooter, DialogDescription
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserCheck, Search, Plus, Loader2, CheckCircle, ShieldAlert, Bus, Pencil, Trash2, ScanFace, Eye, History } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { FaceVerificationLogs } from "./FaceVerificationLogs";

interface BusData {
  id: string;
  plate_number: string;
  model: string | null;
  driver_id: string | null;
  school_id: string | null;
}

interface SchoolData {
  id: string;
  name: string;
}

interface DriverData {
  id: string;
  license_number: string;
  phone: string | null;
  status: string | null;
  face_verified: boolean | null;
  face_registered: boolean | null;
  photo_url: string | null;
  last_verification: string | null;
  user_id: string | null;
  school_id: string | null;
  profile_name?: string;
  bus_id?: string | null;
  bus_plate?: string | null;
  school_name?: string;
}

export const DriversManagement = () => {
  const [drivers, setDrivers] = useState<DriverData[]>([]);
  const [buses, setBuses] = useState<BusData[]>([]);
  const [schools, setSchools] = useState<SchoolData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<DriverData | null>(null);
  const [selectedDriverForLogs, setSelectedDriverForLogs] = useState<DriverData | null>(null);
  const [newDriver, setNewDriver] = useState({
    license_number: "",
    phone: "",
  });
  const [editDriver, setEditDriver] = useState({
    license_number: "",
    phone: "",
    status: "inactive" as string,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [driversResult, busesResult, schoolsResult] = await Promise.all([
        supabase.from('drivers').select('*').order('created_at', { ascending: false }),
        supabase.from('buses').select('id, plate_number, model, driver_id, school_id'),
        supabase.from('schools').select('id, name').eq('status', 'approved')
      ]);

      if (driversResult.error) throw driversResult.error;
      if (busesResult.error) throw busesResult.error;

      const busesData = busesResult.data || [];
      const schoolsData = schoolsResult.data || [];
      setBuses(busesData);
      setSchools(schoolsData);
      setBuses(busesData);

      const driversWithDetails = await Promise.all(
        (driversResult.data || []).map(async (driver) => {
          let profile_name: string | undefined;
          if (driver.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('id', driver.user_id)
              .maybeSingle();
            profile_name = profile?.full_name || undefined;
          }
          
          const assignedBus = busesData.find(bus => bus.driver_id === driver.id);
          const school = driver.school_id ? schoolsData.find(s => s.id === driver.school_id) : null;
          
          return { 
            ...driver, 
            profile_name,
            bus_id: assignedBus?.id || null,
            bus_plate: assignedBus?.plate_number || null,
            school_name: school?.name || undefined
          };
        })
      );

      setDrivers(driversWithDetails);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignBus = async (driverId: string, busId: string | null) => {
    try {
      // Clear driver from any existing bus
      const { error: clearError } = await supabase
        .from('buses')
        .update({ driver_id: null })
        .eq('driver_id', driverId);

      if (clearError) throw clearError;

      // Also clear driver's current bus_id and school_id
      await supabase
        .from('drivers')
        .update({ bus_id: null, school_id: null })
        .eq('id', driverId);

      if (busId && busId !== 'none') {
        // Get the bus to find its school
        const selectedBus = buses.find(b => b.id === busId);
        
        // Assign bus to driver
        const { error: assignError } = await supabase
          .from('buses')
          .update({ driver_id: driverId })
          .eq('id', busId);

        if (assignError) throw assignError;

        // Update driver with bus and school (automatic linking)
        await supabase
          .from('drivers')
          .update({ 
            bus_id: busId,
            school_id: selectedBus?.school_id || null 
          })
          .eq('id', driverId);
      }

      toast({ title: "تم", description: "تم تحديث تعيين الحافلة والمدرسة بنجاح" });
      fetchData();
    } catch (error) {
      console.error('Error assigning bus:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء تعيين الحافلة", variant: "destructive" });
    }
  };

  const handleAddDriver = async () => {
    if (!newDriver.license_number) {
      toast({ title: "خطأ", description: "يرجى إدخال رقم الرخصة", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase.from('drivers').insert({
        license_number: newDriver.license_number,
        phone: newDriver.phone || null,
        status: 'inactive',
        face_verified: false,
      });

      if (error) throw error;

      toast({ title: "تم", description: "تمت إضافة السائق بنجاح" });
      setIsAddDialogOpen(false);
      setNewDriver({ license_number: "", phone: "" });
      fetchData();
    } catch (error) {
      console.error('Error adding driver:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء إضافة السائق", variant: "destructive" });
    }
  };

  const handleEditDriver = async () => {
    if (!selectedDriver || !editDriver.license_number) {
      toast({ title: "خطأ", description: "يرجى إدخال رقم الرخصة", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase
        .from('drivers')
        .update({
          license_number: editDriver.license_number,
          phone: editDriver.phone || null,
          status: editDriver.status,
        })
        .eq('id', selectedDriver.id);

      if (error) throw error;

      toast({ title: "تم", description: "تم تحديث بيانات السائق بنجاح" });
      setIsEditDialogOpen(false);
      setSelectedDriver(null);
      fetchData();
    } catch (error) {
      console.error('Error updating driver:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء تحديث السائق", variant: "destructive" });
    }
  };

  const handleDeleteDriver = async () => {
    if (!selectedDriver) return;

    try {
      // First, remove driver from any assigned bus
      await supabase
        .from('buses')
        .update({ driver_id: null })
        .eq('driver_id', selectedDriver.id);

      // Delete the driver
      const { error } = await supabase
        .from('drivers')
        .delete()
        .eq('id', selectedDriver.id);

      if (error) throw error;

      toast({ title: "تم", description: "تم حذف السائق بنجاح" });
      setIsDeleteDialogOpen(false);
      setSelectedDriver(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting driver:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء حذف السائق", variant: "destructive" });
    }
  };

  const openEditDialog = (driver: DriverData) => {
    setSelectedDriver(driver);
    setEditDriver({
      license_number: driver.license_number,
      phone: driver.phone || "",
      status: driver.status || "inactive",
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (driver: DriverData) => {
    setSelectedDriver(driver);
    setIsDeleteDialogOpen(true);
  };

  const filteredDrivers = drivers.filter(driver =>
    driver.license_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (driver.phone?.includes(searchQuery)) ||
    (driver.profile_name?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">نشط</Badge>;
      case 'suspended':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20">موقوف</Badge>;
      default:
        return <Badge className="bg-muted text-muted-foreground">غير نشط</Badge>;
    }
  };

  const getAvailableBuses = (currentDriverId: string) => {
    return buses.filter(bus => !bus.driver_id || bus.driver_id === currentDriverId);
  };

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | إدارة السائقين</title>
      </Helmet>

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground">إدارة السائقين</h1>
            <p className="text-muted-foreground mt-1">إدارة سائقي الحافلات وتعيين الحافلات</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                إضافة سائق
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>إضافة سائق جديد</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>رقم الرخصة *</Label>
                  <Input
                    value={newDriver.license_number}
                    onChange={(e) => setNewDriver(prev => ({ ...prev, license_number: e.target.value }))}
                    placeholder="123456789"
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
                <div>
                  <Label>رقم الهاتف</Label>
                  <Input
                    value={newDriver.phone}
                    onChange={(e) => setNewDriver(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="05xxxxxxxx"
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
                <Button onClick={handleAddDriver} className="w-full">
                  إضافة السائق
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </motion.div>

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

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl border border-border overflow-hidden"
        >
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
                  <TableHead className="text-right">المدرسة</TableHead>
                  <TableHead className="text-right">الحافلة المعينة</TableHead>
                  <TableHead className="text-right">التحقق</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDrivers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12">
                      <UserCheck className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                      <p className="text-muted-foreground">لا يوجد سائقين</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredDrivers.map((driver) => (
                    <TableRow key={driver.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10 border-2 border-border">
                            {driver.photo_url ? (
                              <AvatarImage src={driver.photo_url} alt={driver.profile_name || 'سائق'} />
                            ) : null}
                            <AvatarFallback className="bg-primary/10">
                              <UserCheck className="w-5 h-5 text-primary" />
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-foreground">{driver.profile_name || 'سائق'}</p>
                            {driver.face_registered && (
                              <span className="text-xs text-emerald-500 flex items-center gap-1">
                                <ScanFace className="w-3 h-3" />
                                وجه مسجل
                              </span>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground" dir="ltr">{driver.license_number}</TableCell>
                      <TableCell className="text-muted-foreground" dir="ltr">{driver.phone || '-'}</TableCell>
                      <TableCell>
                        {driver.school_name ? (
                          <Badge className="bg-primary/10 text-primary border-primary/20">
                            {driver.school_name}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">غير محدد</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={driver.bus_id || 'none'}
                          onValueChange={(value) => handleAssignBus(driver.id, value === 'none' ? null : value)}
                        >
                          <SelectTrigger className="w-[180px]">
                            <SelectValue>
                              {driver.bus_plate ? (
                                <span className="flex items-center gap-2">
                                  <Bus className="w-4 h-4 text-primary" />
                                  {driver.bus_plate}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">لا توجد حافلة</span>
                              )}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">بدون حافلة</SelectItem>
                            {getAvailableBuses(driver.id).map((bus) => (
                              <SelectItem key={bus.id} value={bus.id}>
                                <span className="flex items-center gap-2">
                                  <Bus className="w-4 h-4" />
                                  {bus.plate_number} {bus.model && `- ${bus.model}`}
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {driver.face_verified ? (
                          <span className="flex items-center gap-1 text-emerald-500">
                            <CheckCircle className="w-4 h-4" />
                            تم التحقق
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-amber-500">
                            <ShieldAlert className="w-4 h-4" />
                            غير متحقق
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(driver.status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {driver.face_registered && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setSelectedDriverForLogs(driver)}
                              className="h-8 w-8 text-primary hover:text-primary"
                              title="سجل التحقق من الوجه"
                            >
                              <History className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(driver)}
                            className="h-8 w-8"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openDeleteDialog(driver)}
                            className="h-8 w-8 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </motion.div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تعديل بيانات السائق</DialogTitle>
            <DialogDescription>قم بتعديل بيانات السائق ثم اضغط حفظ</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>رقم الرخصة *</Label>
              <Input
                value={editDriver.license_number}
                onChange={(e) => setEditDriver(prev => ({ ...prev, license_number: e.target.value }))}
                placeholder="123456789"
                className="mt-1"
                dir="ltr"
              />
            </div>
            <div>
              <Label>رقم الهاتف</Label>
              <Input
                value={editDriver.phone}
                onChange={(e) => setEditDriver(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="05xxxxxxxx"
                className="mt-1"
                dir="ltr"
              />
            </div>
            <div>
              <Label>الحالة</Label>
              <Select
                value={editDriver.status}
                onValueChange={(value) => setEditDriver(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">نشط</SelectItem>
                  <SelectItem value="inactive">غير نشط</SelectItem>
                  <SelectItem value="suspended">موقوف</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={handleEditDriver}>
              حفظ التغييرات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد من حذف السائق؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف السائق "{selectedDriver?.profile_name || selectedDriver?.license_number}" نهائياً. هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDriver}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Face Verification Logs Dialog */}
      {selectedDriverForLogs && (
        <FaceVerificationLogs
          driverId={selectedDriverForLogs.id}
          driverName={selectedDriverForLogs.profile_name || selectedDriverForLogs.license_number}
          driverPhoto={selectedDriverForLogs.photo_url}
          onClose={() => setSelectedDriverForLogs(null)}
        />
      )}
    </>
  );
};
