import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { User, Bell, Shield, Palette, Save, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export const SettingsPage = () => {
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    fullName: "",
    phone: "",
  });
  const [notifications, setNotifications] = useState({
    tripAlerts: true,
    verificationAlerts: true,
    systemUpdates: false,
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('full_name, phone')
          .eq('id', user.id)
          .maybeSingle();
        
        if (data) {
          setProfile({
            fullName: data.full_name || "",
            phone: data.phone || "",
          });
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase
          .from('profiles')
          .update({
            full_name: profile.fullName,
            phone: profile.phone,
          })
          .eq('id', user.id);

        if (error) throw error;
        toast({ title: "تم", description: "تم حفظ الإعدادات بنجاح" });
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({ title: "خطأ", description: "حدث خطأ أثناء الحفظ", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | الإعدادات</title>
      </Helmet>

      <div className="max-w-2xl space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="font-heading text-2xl font-bold text-foreground">الإعدادات</h1>
          <p className="text-muted-foreground mt-1">إدارة إعدادات حسابك</p>
        </motion.div>

        {/* Profile Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl border border-border p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-primary/10">
              <User className="w-5 h-5 text-primary" />
            </div>
            <h2 className="font-heading text-lg font-bold text-foreground">الملف الشخصي</h2>
          </div>

          <div className="space-y-4">
            <div>
              <Label>الاسم الكامل</Label>
              <Input
                value={profile.fullName}
                onChange={(e) => setProfile(prev => ({ ...prev, fullName: e.target.value }))}
                placeholder="أحمد محمد"
                className="mt-1"
              />
            </div>
            <div>
              <Label>رقم الهاتف</Label>
              <Input
                value={profile.phone}
                onChange={(e) => setProfile(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="05xxxxxxxx"
                className="mt-1"
                dir="ltr"
              />
            </div>
          </div>
        </motion.div>

        {/* Notification Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl border border-border p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-primary/10">
              <Bell className="w-5 h-5 text-primary" />
            </div>
            <h2 className="font-heading text-lg font-bold text-foreground">الإشعارات</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">تنبيهات الرحلات</p>
                <p className="text-sm text-muted-foreground">إشعارات عند بدء أو انتهاء الرحلات</p>
              </div>
              <Switch
                checked={notifications.tripAlerts}
                onCheckedChange={(checked) => setNotifications(prev => ({ ...prev, tripAlerts: checked }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">تنبيهات التحقق</p>
                <p className="text-sm text-muted-foreground">إشعارات فشل التحقق من الوجه</p>
              </div>
              <Switch
                checked={notifications.verificationAlerts}
                onCheckedChange={(checked) => setNotifications(prev => ({ ...prev, verificationAlerts: checked }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">تحديثات النظام</p>
                <p className="text-sm text-muted-foreground">إشعارات التحديثات والصيانة</p>
              </div>
              <Switch
                checked={notifications.systemUpdates}
                onCheckedChange={(checked) => setNotifications(prev => ({ ...prev, systemUpdates: checked }))}
              />
            </div>
          </div>
        </motion.div>

        {/* Security Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl border border-border p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-primary/10">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <h2 className="font-heading text-lg font-bold text-foreground">الأمان</h2>
          </div>

          <Button variant="outline" className="w-full">
            تغيير كلمة المرور
          </Button>
        </motion.div>

        {/* Save Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Button onClick={handleSave} className="w-full gap-2" size="lg" disabled={loading}>
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Save className="w-5 h-5" />
                حفظ الإعدادات
              </>
            )}
          </Button>
        </motion.div>
      </div>
    </>
  );
};