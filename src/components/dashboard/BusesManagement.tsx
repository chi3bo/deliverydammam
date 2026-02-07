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
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Bus, Search, Plus, Loader2, Wrench, School, UserCheck, Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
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

interface BusData {
  id: string;
  plate_number: string;
  model: string | null;
  capacity: number | null;
  status: string | null;
  school_id: string | null;
  school_name?: string;
  driver_id: string | null;
  driver_name?: string;
}

interface SchoolData {
  id: string;
  name: string;
}

interface DriverData {
  id: string;
  full_name: string;
  user_id: string | null;
}

export const BusesManagement = () => {
  const [buses, setBuses] = useState<BusData[]>([]);
  const [schools, setSchools] = useState<SchoolData[]>([]);
  const [drivers, setDrivers] = useState<DriverData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedBus, setSelectedBus] = useState<BusData | null>(null);
  const [newBus, setNewBus] = useState({
    plate_number: "",
    model: "",
    capacity: "30",
    school_id: "",
  });
  const [editBus, setEditBus] = useState({
    plate_number: "",
    model: "",
    capacity: "30",
    school_id: "",
    status: "inactive",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch schools
      const { data: schoolsData } = await supabase
        .from('schools')
        .select('id, name')
        .eq('status', 'approved');
      
      setSchools(schoolsData || []);

      // Fetch drivers with profiles
      const { data: driversData } = await supabase
        .from('drivers')
        .select('id, user_id')
        .eq('approval_status', 'approved');

      const driversWithNames = await Promise.all(
        (driversData || []).map(async (driver) => {
          if (driver.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('id', driver.user_id)
              .single();
            return { ...driver, full_name: profile?.full_name || 'سائق' };
          }
          return { ...driver, full_name: 'سائق' };
        })
      );
      setDrivers(driversWithNames);

      // Fetch buses with school and driver info
      const { data: busesData, error } = await supabase
        .from('buses')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const busesWithDetails = await Promise.all(
        (busesData || []).map(async (bus) => {
          let school_name: string | undefined;
          let driver_name: string | undefined;

          if (bus.school_id) {
            const school = schoolsData?.find(s => s.id === bus.school_id);
            school_name = school?.name;
          }

          if (bus.driver_id) {
            const driver = driversWithNames.find(d => d.id === bus.driver_id);
            driver_name = driver?.full_name;
          }

          return { ...bus, school_name, driver_name };
        })
      );

      setBuses(busesWithDetails);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddBus = async () => {
    if (!newBus.plate_number) {
      toast({ title: "خطأ", description: "يرجى إدخال رقم اللوحة", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase.from('buses').insert({
        plate_number: newBus.plate_number,
        model: newBus.model || null,
        capacity: parseInt(newBus.capacity) || 30,
        school_id: newBus.school_id || null,
        status: 'inactive',
      });

      if (error) throw error;

      toast({ title: "تم", description: "تمت إضافة الحافلة بنجاح" });
      setIsAddDialogOpen(false);
      setNewBus({ plate_number: "", model: "", capacity: "30", school_id: "" });
      fetchData();
    } catch (error: any) {
      console.error('Error adding bus:', error);
      if (error.code === '23505') {
        toast({ title: "خطأ", description: "رقم اللوحة مسجل مسبقاً", variant: "destructive" });
      } else {
        toast({ title: "خطأ", description: "حدث خطأ أثناء إضافة الحافلة", variant: "destructive" });
      }
    }
  };

  const handleEditBus = async () => {
    if (!selectedBus || !editBus.plate_number) {
      toast({ title: "خطأ", description: "يرجى إدخال رقم اللوحة", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase
        .from('buses')
        .update({
          plate_number: editBus.plate_number,
          model: editBus.model || null,
          capacity: parseInt(editBus.capacity) || 30,
          school_id: editBus.school_id || null,
          status: editBus.status,
        })
        .eq('id', selectedBus.id);

      if (error) throw error;

      // If school changed and bus has a driver, update driver's school_id
      if (selectedBus.driver_id && editBus.school_id !== selectedBus.school_id) {
        await supabase
          .from('drivers')
          .update({ school_id: editBus.school_id || null })
          .eq('id', selectedBus.driver_id);
      }

      toast({ title: "تم", description: "تم تحديث بيانات الحافلة بنجاح" });
      setIsEditDialogOpen(false);
      setSelectedBus(null);
      fetchData();
    } catch (error) {
      console.error('Error updating bus:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء تحديث الحافلة", variant: "destructive" });
    }
  };

  const handleDeleteBus = async () => {
    if (!selectedBus) return;

    try {
      // Remove driver assignment first
      if (selectedBus.driver_id) {
        await supabase
          .from('drivers')
          .update({ bus_id: null, school_id: null })
          .eq('id', selectedBus.driver_id);
      }

      const { error } = await supabase
        .from('buses')
        .delete()
        .eq('id', selectedBus.id);

      if (error) throw error;

      toast({ title: "تم", description: "تم حذف الحافلة بنجاح" });
      setIsDeleteDialogOpen(false);
      setSelectedBus(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting bus:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء حذف الحافلة", variant: "destructive" });
    }
  };

  const handleAssignDriver = async (busId: string, driverId: string | null, busSchoolId: string | null) => {
    try {
      // First, clear any existing driver from this bus
      const bus = buses.find(b => b.id === busId);
      if (bus?.driver_id) {
        await supabase
          .from('drivers')
          .update({ bus_id: null, school_id: null })
          .eq('id', bus.driver_id);
      }

      // Update bus with new driver
      await supabase
        .from('buses')
        .update({ driver_id: driverId || null })
        .eq('id', busId);

      // If assigning a driver, update driver's bus_id and school_id
      if (driverId && driverId !== 'none') {
        // Clear driver from any other bus
        await supabase
          .from('buses')
          .update({ driver_id: null })
          .neq('id', busId)
          .eq('driver_id', driverId);

        // Update driver with bus and school
        await supabase
          .from('drivers')
          .update({ 
            bus_id: busId,
            school_id: busSchoolId || null 
          })
          .eq('id', driverId);
      }

      toast({ title: "تم", description: "تم تحديث تعيين السائق بنجاح" });
      fetchData();
    } catch (error) {
      console.error('Error assigning driver:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء تعيين السائق", variant: "destructive" });
    }
  };

  const handleAssignSchool = async (busId: string, schoolId: string | null) => {
    try {
      await supabase
        .from('buses')
        .update({ school_id: schoolId || null })
        .eq('id', busId);

      // Update driver's school_id if bus has a driver
      const bus = buses.find(b => b.id === busId);
      if (bus?.driver_id) {
        await supabase
          .from('drivers')
          .update({ school_id: schoolId || null })
          .eq('id', bus.driver_id);
      }

      toast({ title: "تم", description: "تم تحديث تعيين المدرسة بنجاح" });
      fetchData();
    } catch (error) {
      console.error('Error assigning school:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء تعيين المدرسة", variant: "destructive" });
    }
  };

  const openEditDialog = (bus: BusData) => {
    setSelectedBus(bus);
    setEditBus({
      plate_number: bus.plate_number,
      model: bus.model || "",
      capacity: String(bus.capacity || 30),
      school_id: bus.school_id || "",
      status: bus.status || "inactive",
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (bus: BusData) => {
    setSelectedBus(bus);
    setIsDeleteDialogOpen(true);
  };

  const filteredBuses = buses.filter(bus =>
    bus.plate_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (bus.model?.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (bus.school_name?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">نشطة</Badge>;
      case 'maintenance':
        return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20"><Wrench className="w-3 h-3 ml-1" />صيانة</Badge>;
      default:
        return <Badge className="bg-muted text-muted-foreground">غير نشطة</Badge>;
    }
  };

  const getAvailableDrivers = (currentDriverId: string | null) => {
    const assignedDriverIds = buses
      .filter(b => b.driver_id && b.driver_id !== currentDriverId)
      .map(b => b.driver_id);
    return drivers.filter(d => !assignedDriverIds.includes(d.id));
  };

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | إدارة الحافلات</title>
      </Helmet>

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground">إدارة الحافلات</h1>
            <p className="text-muted-foreground mt-1">إدارة أسطول الحافلات وربطها بالمدارس والسائقين</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                إضافة حافلة
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>إضافة حافلة جديدة</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>رقم اللوحة *</Label>
                  <Input
                    value={newBus.plate_number}
                    onChange={(e) => setNewBus(prev => ({ ...prev, plate_number: e.target.value }))}
                    placeholder="ABC 1234"
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
                <div>
                  <Label>الموديل</Label>
                  <Input
                    value={newBus.model}
                    onChange={(e) => setNewBus(prev => ({ ...prev, model: e.target.value }))}
                    placeholder="Toyota Coaster"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>السعة</Label>
                  <Input
                    type="number"
                    value={newBus.capacity}
                    onChange={(e) => setNewBus(prev => ({ ...prev, capacity: e.target.value }))}
                    placeholder="30"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>المدرسة</Label>
                  <Select 
                    value={newBus.school_id} 
                    onValueChange={(value) => setNewBus(prev => ({ ...prev, school_id: value === 'none' ? '' : value }))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="اختر مدرسة..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">بدون مدرسة</SelectItem>
                      {schools.map((school) => (
                        <SelectItem key={school.id} value={school.id}>
                          {school.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleAddBus} className="w-full">
                  إضافة الحافلة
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
            placeholder="البحث عن حافلة..."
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
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">الحافلة</TableHead>
                    <TableHead className="text-right">الموديل</TableHead>
                    <TableHead className="text-right">المدرسة</TableHead>
                    <TableHead className="text-right">السائق</TableHead>
                    <TableHead className="text-right">السعة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBuses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12">
                        <Bus className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                        <p className="text-muted-foreground">لا توجد حافلات</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredBuses.map((bus) => (
                      <TableRow key={bus.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                              <Bus className="w-5 h-5 text-primary" />
                            </div>
                            <p className="font-medium text-foreground" dir="ltr">{bus.plate_number}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{bus.model || '-'}</TableCell>
                        <TableCell>
                          <Select
                            value={bus.school_id || 'none'}
                            onValueChange={(value) => handleAssignSchool(bus.id, value === 'none' ? null : value)}
                          >
                            <SelectTrigger className="w-[160px]">
                              <SelectValue>
                                {bus.school_name ? (
                                  <span className="flex items-center gap-2">
                                    <School className="w-4 h-4 text-primary" />
                                    <span className="truncate">{bus.school_name}</span>
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">بدون مدرسة</span>
                                )}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">بدون مدرسة</SelectItem>
                              {schools.map((school) => (
                                <SelectItem key={school.id} value={school.id}>
                                  {school.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={bus.driver_id || 'none'}
                            onValueChange={(value) => handleAssignDriver(bus.id, value === 'none' ? null : value, bus.school_id)}
                          >
                            <SelectTrigger className="w-[160px]">
                              <SelectValue>
                                {bus.driver_name ? (
                                  <span className="flex items-center gap-2">
                                    <UserCheck className="w-4 h-4 text-primary" />
                                    <span className="truncate">{bus.driver_name}</span>
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">بدون سائق</span>
                                )}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">بدون سائق</SelectItem>
                              {getAvailableDrivers(bus.driver_id).map((driver) => (
                                <SelectItem key={driver.id} value={driver.id}>
                                  {driver.full_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{bus.capacity} راكب</TableCell>
                        <TableCell>{getStatusBadge(bus.status)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(bus)}
                              className="h-8 w-8"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openDeleteDialog(bus)}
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
            </div>
          )}
        </motion.div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تعديل بيانات الحافلة</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>رقم اللوحة *</Label>
              <Input
                value={editBus.plate_number}
                onChange={(e) => setEditBus(prev => ({ ...prev, plate_number: e.target.value }))}
                className="mt-1"
                dir="ltr"
              />
            </div>
            <div>
              <Label>الموديل</Label>
              <Input
                value={editBus.model}
                onChange={(e) => setEditBus(prev => ({ ...prev, model: e.target.value }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label>السعة</Label>
              <Input
                type="number"
                value={editBus.capacity}
                onChange={(e) => setEditBus(prev => ({ ...prev, capacity: e.target.value }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label>المدرسة</Label>
              <Select 
                value={editBus.school_id || 'none'} 
                onValueChange={(value) => setEditBus(prev => ({ ...prev, school_id: value === 'none' ? '' : value }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="اختر مدرسة..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">بدون مدرسة</SelectItem>
                  {schools.map((school) => (
                    <SelectItem key={school.id} value={school.id}>
                      {school.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>الحالة</Label>
              <Select 
                value={editBus.status} 
                onValueChange={(value) => setEditBus(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="inactive">غير نشطة</SelectItem>
                  <SelectItem value="active">نشطة</SelectItem>
                  <SelectItem value="maintenance">صيانة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleEditBus} className="w-full">
              حفظ التعديلات
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف الحافلة {selectedBus?.plate_number} نهائياً. لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteBus} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
