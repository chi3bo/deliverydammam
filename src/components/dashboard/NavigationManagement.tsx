import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Menu, Plus, Search, Edit, Trash2, Eye, EyeOff,
  Loader2, Save, GripVertical, ExternalLink, Link2, ChevronDown, ChevronUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface NavigationMenu {
  id: string;
  name: string;
  location: string;
  is_active: boolean | null;
  created_at: string | null;
}

interface NavigationItem {
  id: string;
  menu_id: string;
  title: string;
  url: string;
  target: string | null;
  icon: string | null;
  parent_id: string | null;
  sort_order: number | null;
  is_visible: boolean | null;
}

interface PageOption {
  id: string;
  title: string;
  slug: string;
}

export const NavigationManagement = () => {
  const [menus, setMenus] = useState<NavigationMenu[]>([]);
  const [items, setItems] = useState<NavigationItem[]>([]);
  const [pages, setPages] = useState<PageOption[]>([]);
  const [selectedMenu, setSelectedMenu] = useState<NavigationMenu | null>(null);
  const [loading, setLoading] = useState(true);
  const [isItemDialogOpen, setIsItemDialogOpen] = useState(false);
  const [isMenuDialogOpen, setIsMenuDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NavigationItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [itemForm, setItemForm] = useState({
    title: "",
    url: "",
    target: "_self",
    is_visible: true,
  });

  const [menuForm, setMenuForm] = useState({
    name: "",
    location: "header",
    is_active: true,
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedMenu) {
      fetchItems(selectedMenu.id);
    }
  }, [selectedMenu]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [menusRes, pagesRes] = await Promise.all([
        supabase.from('navigation_menus').select('*').order('created_at'),
        supabase.from('pages').select('id, title, slug').eq('is_published', true)
      ]);

      if (menusRes.error) throw menusRes.error;
      if (pagesRes.error) throw pagesRes.error;

      setMenus(menusRes.data || []);
      setPages(pagesRes.data || []);

      if (menusRes.data && menusRes.data.length > 0) {
        setSelectedMenu(menusRes.data[0]);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('حدث خطأ في جلب البيانات');
    } finally {
      setLoading(false);
    }
  };

  const fetchItems = async (menuId: string) => {
    try {
      const { data, error } = await supabase
        .from('navigation_items')
        .select('*')
        .eq('menu_id', menuId)
        .order('sort_order');

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error fetching items:', error);
    }
  };

  const openCreateItemDialog = () => {
    setEditingItem(null);
    setItemForm({
      title: "",
      url: "",
      target: "_self",
      is_visible: true,
    });
    setIsItemDialogOpen(true);
  };

  const openEditItemDialog = (item: NavigationItem) => {
    setEditingItem(item);
    setItemForm({
      title: item.title,
      url: item.url,
      target: item.target || "_self",
      is_visible: item.is_visible ?? true,
    });
    setIsItemDialogOpen(true);
  };

  const handleSaveItem = async () => {
    if (!itemForm.title.trim() || !itemForm.url.trim() || !selectedMenu) {
      toast.error('يرجى إدخال العنوان والرابط');
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        const { error } = await supabase
          .from('navigation_items')
          .update({
            title: itemForm.title,
            url: itemForm.url,
            target: itemForm.target,
            is_visible: itemForm.is_visible,
          })
          .eq('id', editingItem.id);

        if (error) throw error;
        toast.success('تم تحديث العنصر بنجاح');
      } else {
        const maxOrder = items.length > 0 ? Math.max(...items.map(i => i.sort_order || 0)) : -1;
        const { error } = await supabase
          .from('navigation_items')
          .insert({
            menu_id: selectedMenu.id,
            title: itemForm.title,
            url: itemForm.url,
            target: itemForm.target,
            is_visible: itemForm.is_visible,
            sort_order: maxOrder + 1,
          });

        if (error) throw error;
        toast.success('تم إضافة العنصر بنجاح');
      }

      setIsItemDialogOpen(false);
      fetchItems(selectedMenu.id);
    } catch (error) {
      console.error('Error saving item:', error);
      toast.error('حدث خطأ في حفظ العنصر');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا العنصر؟')) return;

    try {
      const { error } = await supabase
        .from('navigation_items')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('تم حذف العنصر');
      if (selectedMenu) fetchItems(selectedMenu.id);
    } catch (error) {
      console.error('Error deleting item:', error);
      toast.error('حدث خطأ في الحذف');
    }
  };

  const moveItem = async (item: NavigationItem, direction: 'up' | 'down') => {
    const currentIndex = items.findIndex(i => i.id === item.id);
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

    if (newIndex < 0 || newIndex >= items.length) return;

    const otherItem = items[newIndex];

    try {
      await Promise.all([
        supabase.from('navigation_items').update({ sort_order: newIndex }).eq('id', item.id),
        supabase.from('navigation_items').update({ sort_order: currentIndex }).eq('id', otherItem.id)
      ]);

      if (selectedMenu) fetchItems(selectedMenu.id);
    } catch (error) {
      console.error('Error reordering:', error);
      toast.error('حدث خطأ في الترتيب');
    }
  };

  const handleSaveMenu = async () => {
    if (!menuForm.name.trim()) {
      toast.error('يرجى إدخال اسم القائمة');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('navigation_menus')
        .insert({
          name: menuForm.name,
          location: menuForm.location,
          is_active: menuForm.is_active,
        });

      if (error) throw error;
      toast.success('تم إنشاء القائمة بنجاح');
      setIsMenuDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error('Error saving menu:', error);
      toast.error('حدث خطأ في حفظ القائمة');
    } finally {
      setSaving(false);
    }
  };

  const selectPageAsLink = (page: PageOption) => {
    setItemForm(prev => ({
      ...prev,
      title: prev.title || page.title,
      url: `/page/${page.slug}`,
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Menu className="w-6 h-6 text-primary" />
            إدارة قوائم التنقل
          </h1>
          <p className="text-muted-foreground text-sm mt-1">إنشاء وتعديل قوائم التنقل في الموقع</p>
        </div>
        <Button onClick={() => setIsMenuDialogOpen(true)} variant="outline" className="gap-2">
          <Plus className="w-4 h-4" />
          قائمة جديدة
        </Button>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Menus List */}
          <div className="lg:col-span-1">
            <div className="bg-card rounded-xl border border-border p-4">
              <h3 className="font-bold mb-4">القوائم</h3>
              <div className="space-y-2">
                {menus.map((menu) => (
                  <button
                    key={menu.id}
                    onClick={() => setSelectedMenu(menu)}
                    className={`w-full p-3 rounded-lg text-right transition-colors ${
                      selectedMenu?.id === menu.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/50 hover:bg-muted'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{menu.name}</span>
                      {menu.is_active ? (
                        <Badge variant="secondary" className="text-xs">نشط</Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs">معطل</Badge>
                      )}
                    </div>
                    <p className="text-xs opacity-70 mt-1">{menu.location === 'header' ? 'الهيدر' : menu.location === 'footer' ? 'الفوتر' : menu.location}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="lg:col-span-2">
            {selectedMenu ? (
              <div className="bg-card rounded-xl border border-border">
                <div className="p-4 border-b border-border flex items-center justify-between">
                  <h3 className="font-bold">{selectedMenu.name}</h3>
                  <Button onClick={openCreateItemDialog} size="sm" className="gap-2">
                    <Plus className="w-4 h-4" />
                    إضافة عنصر
                  </Button>
                </div>
                {items.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <Link2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>لا توجد عناصر في هذه القائمة</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {items.map((item, index) => (
                      <div
                        key={item.id}
                        className="p-4 flex items-center gap-3 hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => moveItem(item, 'up')}
                            disabled={index === 0}
                            className="p-1 hover:bg-muted rounded disabled:opacity-30"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => moveItem(item, 'down')}
                            disabled={index === items.length - 1}
                            className="p-1 hover:bg-muted rounded disabled:opacity-30"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{item.title}</span>
                            {!item.is_visible && (
                              <Badge variant="secondary" className="text-xs">
                                <EyeOff className="w-3 h-3" />
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground truncate" dir="ltr">{item.url}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEditItemDialog(item)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleDeleteItem(item.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-card rounded-xl border border-border p-8 text-center text-muted-foreground">
                <Menu className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>اختر قائمة لتعديل عناصرها</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add/Edit Item Dialog */}
      <Dialog open={isItemDialogOpen} onOpenChange={setIsItemDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'تعديل العنصر' : 'إضافة عنصر جديد'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {pages.length > 0 && !editingItem && (
              <div>
                <Label>اختر من الصفحات الموجودة</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {pages.map(page => (
                    <Button
                      key={page.id}
                      variant="outline"
                      size="sm"
                      onClick={() => selectPageAsLink(page)}
                    >
                      {page.title}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <Label>العنوان *</Label>
              <Input
                value={itemForm.title}
                onChange={(e) => setItemForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="مثال: من نحن"
                className="mt-1"
              />
            </div>
            <div>
              <Label>الرابط *</Label>
              <Input
                value={itemForm.url}
                onChange={(e) => setItemForm(prev => ({ ...prev, url: e.target.value }))}
                placeholder="/page/about أو https://example.com"
                className="mt-1"
                dir="ltr"
              />
            </div>
            <div>
              <Label>فتح الرابط</Label>
              <Select
                value={itemForm.target}
                onValueChange={(value) => setItemForm(prev => ({ ...prev, target: value }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_self">في نفس النافذة</SelectItem>
                  <SelectItem value="_blank">في نافذة جديدة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div>
                <p className="font-medium">إظهار العنصر</p>
                <p className="text-sm text-muted-foreground">جعل العنصر مرئياً في القائمة</p>
              </div>
              <Switch
                checked={itemForm.is_visible}
                onCheckedChange={(checked) => setItemForm(prev => ({ ...prev, is_visible: checked }))}
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button onClick={handleSaveItem} disabled={saving} className="flex-1 gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                حفظ
              </Button>
              <Button variant="outline" onClick={() => setIsItemDialogOpen(false)}>
                إلغاء
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Menu Dialog */}
      <Dialog open={isMenuDialogOpen} onOpenChange={setIsMenuDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إنشاء قائمة جديدة</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>اسم القائمة *</Label>
              <Input
                value={menuForm.name}
                onChange={(e) => setMenuForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="مثال: القائمة الرئيسية"
                className="mt-1"
              />
            </div>
            <div>
              <Label>موقع القائمة</Label>
              <Select
                value={menuForm.location}
                onValueChange={(value) => setMenuForm(prev => ({ ...prev, location: value }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="header">الهيدر (أعلى الصفحة)</SelectItem>
                  <SelectItem value="footer">الفوتر (أسفل الصفحة)</SelectItem>
                  <SelectItem value="sidebar">الشريط الجانبي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div>
                <p className="font-medium">تفعيل القائمة</p>
              </div>
              <Switch
                checked={menuForm.is_active}
                onCheckedChange={(checked) => setMenuForm(prev => ({ ...prev, is_active: checked }))}
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button onClick={handleSaveMenu} disabled={saving} className="flex-1 gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                إنشاء
              </Button>
              <Button variant="outline" onClick={() => setIsMenuDialogOpen(false)}>
                إلغاء
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
