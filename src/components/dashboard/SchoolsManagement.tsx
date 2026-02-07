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
import { School, Search, Plus, CheckCircle, XCircle, Clock, Loader2, UserPlus, User, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { SchoolDetails } from "./SchoolDetails";

interface SchoolData {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  status: string | null;
  manager_id: string | null;
  manager_name?: string;
  created_at: string | null;
}

interface UserProfile {
  id: string;
  full_name: string;
  email?: string;
}

export const SchoolsManagement = () => {
  const [schools, setSchools] = useState<SchoolData[]>([]);
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAssignManagerOpen, setIsAssignManagerOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<SchoolData | null>(null);
  const [selectedManagerId, setSelectedManagerId] = useState<string>("");
  const [newSchool, setNewSchool] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch schools
      const { data: schoolsData, error: schoolsError } = await supabase
        .from('schools')
        .select('*')
        .order('created_at', { ascending: false });

      if (schoolsError) throw schoolsError;

      // Get manager names for schools with managers
      const schoolsWithManagers = await Promise.all(
        (schoolsData || []).map(async (school) => {
          if (school.manager_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('id', school.manager_id)
              .single();
            return { ...school, manager_name: profile?.full_name || 'غير معروف' };
          }
          return school;
        })
      );

      setSchools(schoolsWithManagers);

      // Fetch all profiles for manager assignment
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name');

      setAvailableUsers(profiles || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSchool = async () => {
    if (!newSchool.name) {
      toast({ title: "خطأ", description: "يرجى إدخال اسم المدرسة", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase.from('schools').insert({
        name: newSchool.name,
        address: newSchool.address || null,
        phone: newSchool.phone || null,
        email: newSchool.email || null,
        status: 'pending',
      });

      if (error) throw error;

      toast({ title: "تم", description: "تمت إضافة المدرسة بنجاح" });
      setIsAddDialogOpen(false);
      setNewSchool({ name: "", address: "", phone: "", email: "" });
      fetchData();
    } catch (error) {
      console.error('Error adding school:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء إضافة المدرسة", variant: "destructive" });
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase
        .from('schools')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
      
      toast({ title: "تم", description: "تم تحديث حالة المدرسة" });
      fetchData();
    } catch (error) {
      console.error('Error updating school:', error);
    }
  };

  const handleAssignManager = async () => {
    if (!selectedSchool || !selectedManagerId) {
      toast({ title: "خطأ", description: "يرجى اختيار مدير للمدرسة", variant: "destructive" });
      return;
    }

    try {
      // Update school with manager_id
      const { error: schoolError } = await supabase
        .from('schools')
        .update({ manager_id: selectedManagerId })
        .eq('id', selectedSchool.id);

      if (schoolError) throw schoolError;

      // Check if user already has school_manager role
      const { data: existingRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', selectedManagerId)
        .eq('role', 'school_manager')
        .maybeSingle();

      if (!existingRole) {
        // Add school_manager role to the user
        const { error: roleError } = await supabase
          .from('user_roles')
          .insert({
            user_id: selectedManagerId,
            role: 'school_manager'
          });

        if (roleError) {
          console.error('Error adding role:', roleError);
          // Don't fail the whole operation if role already exists
        }
      }

      toast({ title: "تم", description: "تم تعيين مدير المدرسة بنجاح" });
      setIsAssignManagerOpen(false);
      setSelectedSchool(null);
      setSelectedManagerId("");
      fetchData();
    } catch (error) {
      console.error('Error assigning manager:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء تعيين المدير", variant: "destructive" });
    }
  };

  const handleRemoveManager = async (schoolId: string, managerId: string) => {
    try {
      // Remove manager from school
      const { error: schoolError } = await supabase
        .from('schools')
        .update({ manager_id: null })
        .eq('id', schoolId);

      if (schoolError) throw schoolError;

      // Check if manager has other schools
      const { data: otherSchools } = await supabase
        .from('schools')
        .select('id')
        .eq('manager_id', managerId);

      // If no other schools, remove school_manager role
      if (!otherSchools || otherSchools.length === 0) {
        await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', managerId)
          .eq('role', 'school_manager');
      }

      toast({ title: "تم", description: "تم إزالة مدير المدرسة" });
      fetchData();
    } catch (error) {
      console.error('Error removing manager:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء إزالة المدير", variant: "destructive" });
    }
  };

  const openAssignManagerDialog = (school: SchoolData) => {
    setSelectedSchool(school);
    setSelectedManagerId(school.manager_id || "");
    setIsAssignManagerOpen(true);
  };

  const filteredSchools = schools.filter(school =>
    school.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20"><CheckCircle className="w-3 h-3 ml-1" />معتمدة</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20"><XCircle className="w-3 h-3 ml-1" />مرفوضة</Badge>;
      default:
        return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20"><Clock className="w-3 h-3 ml-1" />قيد المراجعة</Badge>;
    }
  };

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | إدارة المدارس</title>
      </Helmet>

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground">إدارة المدارس</h1>
            <p className="text-muted-foreground mt-1">إدارة المدارس المسجلة في النظام</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                إضافة مدرسة
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>إضافة مدرسة جديدة</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>اسم المدرسة *</Label>
                  <Input
                    value={newSchool.name}
                    onChange={(e) => setNewSchool(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="مدرسة النخبة"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>العنوان</Label>
                  <Input
                    value={newSchool.address}
                    onChange={(e) => setNewSchool(prev => ({ ...prev, address: e.target.value }))}
                    placeholder="الدمام، حي الفيصلية"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>الهاتف</Label>
                  <Input
                    value={newSchool.phone}
                    onChange={(e) => setNewSchool(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="05xxxxxxxx"
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
                <div>
                  <Label>البريد الإلكتروني</Label>
                  <Input
                    value={newSchool.email}
                    onChange={(e) => setNewSchool(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="school@example.com"
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
                <Button onClick={handleAddSchool} className="w-full">
                  إضافة المدرسة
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
            placeholder="البحث عن مدرسة..."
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
                  <TableHead className="text-right">المدرسة</TableHead>
                  <TableHead className="text-right">العنوان</TableHead>
                  <TableHead className="text-right">مدير المدرسة</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSchools.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <School className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                      <p className="text-muted-foreground">لا توجد مدارس</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSchools.map((school) => (
                    <TableRow key={school.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <School className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{school.name}</p>
                            <p className="text-sm text-muted-foreground">{school.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{school.address || '-'}</TableCell>
                      <TableCell>
                        {school.manager_name ? (
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-primary" />
                            <span className="text-foreground">{school.manager_name}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive/80 h-6 px-2"
                              onClick={() => handleRemoveManager(school.id, school.manager_id!)}
                            >
                              <XCircle className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 h-7"
                            onClick={() => openAssignManagerDialog(school)}
                          >
                            <UserPlus className="w-3 h-3" />
                            تعيين مدير
                          </Button>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(school.status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-primary hover:text-primary/80"
                            onClick={() => {
                              setSelectedSchool(school);
                              setIsDetailsOpen(true);
                            }}
                            title="عرض التفاصيل"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          {school.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-emerald-500 hover:text-emerald-600"
                                onClick={() => handleUpdateStatus(school.id, 'approved')}
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive hover:text-destructive/80"
                                onClick={() => handleUpdateStatus(school.id, 'rejected')}
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </>
                          )}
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

      {/* Assign Manager Dialog */}
      <Dialog open={isAssignManagerOpen} onOpenChange={setIsAssignManagerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تعيين مدير لـ {selectedSchool?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>اختر المستخدم</Label>
              <Select value={selectedManagerId} onValueChange={setSelectedManagerId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="اختر مستخدم..." />
                </SelectTrigger>
                <SelectContent>
                  {availableUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-2">
                سيتم منح المستخدم المختار صلاحيات مدير مدرسة تلقائياً
              </p>
            </div>
            <Button onClick={handleAssignManager} className="w-full">
              تعيين المدير
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* School Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedSchool && (
            <SchoolDetails
              schoolId={selectedSchool.id}
              schoolName={selectedSchool.name}
              onClose={() => setIsDetailsOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
