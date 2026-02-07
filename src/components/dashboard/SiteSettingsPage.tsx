import { useState } from "react";
import { motion } from "framer-motion";
import { 
  Globe, Image, Search, Mail, Palette, FileText, 
  Save, Loader2, Upload, Eye, Link, Settings2,
  Phone, MapPin, Facebook, Twitter, Instagram
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export const SiteSettingsPage = () => {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("general");

  // General Settings
  const [generalSettings, setGeneralSettings] = useState({
    siteName: "بورصة الدمام للنقل المدرسي",
    siteDescription: "منصة ذكية لإدارة النقل المدرسي في الدمام",
    siteEmail: "info@dammambus.com",
    sitePhone: "+966 50 000 0000",
    siteAddress: "الدمام، المملكة العربية السعودية",
    logoUrl: "/logo.png",
    faviconUrl: "/favicon.ico",
  });

  // SEO Settings
  const [seoSettings, setSeoSettings] = useState({
    metaTitle: "بورصة الدمام للنقل المدرسي | الصفحة الرئيسية",
    metaDescription: "منصة ذكية لإدارة النقل المدرسي في الدمام - تتبع مباشر، تحقق بالوجه، إدارة متكاملة",
    metaKeywords: "نقل مدرسي، الدمام، تتبع حافلات، سلامة الطلاب",
    ogImage: "",
    googleAnalyticsId: "",
    enableIndexing: true,
  });

  // Email Settings
  const [emailSettings, setEmailSettings] = useState({
    smtpHost: "",
    smtpPort: "587",
    smtpUser: "",
    smtpPassword: "",
    senderName: "بورصة الدمام",
    senderEmail: "noreply@dammambus.com",
    enableEmailNotifications: true,
  });

  // Social Media
  const [socialSettings, setSocialSettings] = useState({
    facebook: "",
    twitter: "",
    instagram: "",
    linkedin: "",
    whatsapp: "+966500000000",
  });

  // Landing Page Content
  const [landingContent, setLandingContent] = useState({
    heroTitle: "إدارة النقل المدرسي بذكاء وأمان",
    heroSubtitle: "منصة متكاملة لإدارة أسطول النقل المدرسي مع تتبع مباشر، تحقق بالوجه للسائقين، وإشعارات فورية لضمان سلامة الطلاب",
    ctaButtonText: "ابدأ مجاناً",
    ctaSecondaryText: "تواصل معنا",
    statsSchools: "500+",
    statsBuses: "2000+",
    statsStudents: "50,000+",
    statsAccuracy: "99.9%",
  });

  const handleSave = async () => {
    setLoading(true);
    try {
      // In a real app, save to database
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast.success("تم حفظ الإعدادات بنجاح");
    } catch (error) {
      toast.error("حدث خطأ في حفظ الإعدادات");
    } finally {
      setLoading(false);
    }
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
            <Settings2 className="w-6 h-6 text-primary" />
            إعدادات الموقع
          </h1>
          <p className="text-muted-foreground text-sm mt-1">تحكم كامل في إعدادات الموقع والمحتوى</p>
        </div>
        <Button onClick={handleSave} disabled={loading} className="gap-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          حفظ جميع الإعدادات
        </Button>
      </motion.div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto gap-2 bg-muted/50 p-2">
          <TabsTrigger value="general" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Globe className="w-4 h-4" />
            <span className="hidden sm:inline">عام</span>
          </TabsTrigger>
          <TabsTrigger value="seo" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline">SEO</span>
          </TabsTrigger>
          <TabsTrigger value="email" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Mail className="w-4 h-4" />
            <span className="hidden sm:inline">البريد</span>
          </TabsTrigger>
          <TabsTrigger value="social" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Link className="w-4 h-4" />
            <span className="hidden sm:inline">التواصل</span>
          </TabsTrigger>
          <TabsTrigger value="landing" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">الصفحة الرئيسية</span>
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Globe className="w-5 h-5 text-primary" />
                المعلومات الأساسية
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Label>اسم الموقع</Label>
                  <Input
                    value={generalSettings.siteName}
                    onChange={(e) => setGeneralSettings(prev => ({ ...prev, siteName: e.target.value }))}
                    className="mt-1"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>وصف الموقع</Label>
                  <Textarea
                    value={generalSettings.siteDescription}
                    onChange={(e) => setGeneralSettings(prev => ({ ...prev, siteDescription: e.target.value }))}
                    className="mt-1"
                    rows={2}
                  />
                </div>
                <div>
                  <Label>البريد الإلكتروني</Label>
                  <Input
                    type="email"
                    value={generalSettings.siteEmail}
                    onChange={(e) => setGeneralSettings(prev => ({ ...prev, siteEmail: e.target.value }))}
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
                <div>
                  <Label>رقم الهاتف</Label>
                  <Input
                    value={generalSettings.sitePhone}
                    onChange={(e) => setGeneralSettings(prev => ({ ...prev, sitePhone: e.target.value }))}
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>العنوان</Label>
                  <Input
                    value={generalSettings.siteAddress}
                    onChange={(e) => setGeneralSettings(prev => ({ ...prev, siteAddress: e.target.value }))}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Image className="w-5 h-5 text-primary" />
                الشعار والأيقونة
              </h3>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <Label>شعار الموقع (Logo)</Label>
                  <div className="mt-2 border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/50 transition-colors">
                    <div className="w-20 h-20 mx-auto mb-3 rounded-lg bg-muted flex items-center justify-center">
                      <Image className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <Button variant="outline" size="sm" className="gap-2">
                      <Upload className="w-4 h-4" />
                      رفع شعار جديد
                    </Button>
                    <p className="text-xs text-muted-foreground mt-2">PNG, JPG, SVG - حد أقصى 2MB</p>
                  </div>
                </div>
                <div>
                  <Label>أيقونة المتصفح (Favicon)</Label>
                  <div className="mt-2 border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/50 transition-colors">
                    <div className="w-20 h-20 mx-auto mb-3 rounded-lg bg-muted flex items-center justify-center">
                      <Globe className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <Button variant="outline" size="sm" className="gap-2">
                      <Upload className="w-4 h-4" />
                      رفع أيقونة جديدة
                    </Button>
                    <p className="text-xs text-muted-foreground mt-2">ICO, PNG - 32x32 أو 64x64</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* SEO Settings */}
        <TabsContent value="seo" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Search className="w-5 h-5 text-primary" />
                إعدادات محركات البحث (SEO)
              </h3>
              <div className="space-y-4">
                <div>
                  <Label>عنوان الصفحة (Meta Title)</Label>
                  <Input
                    value={seoSettings.metaTitle}
                    onChange={(e) => setSeoSettings(prev => ({ ...prev, metaTitle: e.target.value }))}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">يُفضل أن يكون أقل من 60 حرف</p>
                </div>
                <div>
                  <Label>وصف الصفحة (Meta Description)</Label>
                  <Textarea
                    value={seoSettings.metaDescription}
                    onChange={(e) => setSeoSettings(prev => ({ ...prev, metaDescription: e.target.value }))}
                    className="mt-1"
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-1">يُفضل أن يكون أقل من 160 حرف</p>
                </div>
                <div>
                  <Label>الكلمات المفتاحية</Label>
                  <Input
                    value={seoSettings.metaKeywords}
                    onChange={(e) => setSeoSettings(prev => ({ ...prev, metaKeywords: e.target.value }))}
                    className="mt-1"
                    placeholder="كلمة1، كلمة2، كلمة3"
                  />
                </div>
                <div>
                  <Label>معرف Google Analytics</Label>
                  <Input
                    value={seoSettings.googleAnalyticsId}
                    onChange={(e) => setSeoSettings(prev => ({ ...prev, googleAnalyticsId: e.target.value }))}
                    className="mt-1"
                    dir="ltr"
                    placeholder="G-XXXXXXXXXX"
                  />
                </div>
                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="font-medium">السماح بالفهرسة</p>
                    <p className="text-sm text-muted-foreground">السماح لمحركات البحث بفهرسة الموقع</p>
                  </div>
                  <Switch
                    checked={seoSettings.enableIndexing}
                    onCheckedChange={(checked) => setSeoSettings(prev => ({ ...prev, enableIndexing: checked }))}
                  />
                </div>
              </div>
            </div>

            {/* SEO Preview */}
            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Eye className="w-5 h-5 text-primary" />
                معاينة نتائج البحث
              </h3>
              <div className="bg-white p-4 rounded-lg border">
                <p className="text-blue-600 text-lg hover:underline cursor-pointer">{seoSettings.metaTitle}</p>
                <p className="text-green-700 text-sm">https://dammambus.com</p>
                <p className="text-gray-600 text-sm mt-1">{seoSettings.metaDescription}</p>
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* Email Settings */}
        <TabsContent value="email" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Mail className="w-5 h-5 text-primary" />
                إعدادات SMTP
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>خادم SMTP</Label>
                  <Input
                    value={emailSettings.smtpHost}
                    onChange={(e) => setEmailSettings(prev => ({ ...prev, smtpHost: e.target.value }))}
                    className="mt-1"
                    dir="ltr"
                    placeholder="smtp.example.com"
                  />
                </div>
                <div>
                  <Label>المنفذ (Port)</Label>
                  <Input
                    value={emailSettings.smtpPort}
                    onChange={(e) => setEmailSettings(prev => ({ ...prev, smtpPort: e.target.value }))}
                    className="mt-1"
                    dir="ltr"
                    placeholder="587"
                  />
                </div>
                <div>
                  <Label>اسم المستخدم</Label>
                  <Input
                    value={emailSettings.smtpUser}
                    onChange={(e) => setEmailSettings(prev => ({ ...prev, smtpUser: e.target.value }))}
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
                <div>
                  <Label>كلمة المرور</Label>
                  <Input
                    type="password"
                    value={emailSettings.smtpPassword}
                    onChange={(e) => setEmailSettings(prev => ({ ...prev, smtpPassword: e.target.value }))}
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
                <div>
                  <Label>اسم المرسل</Label>
                  <Input
                    value={emailSettings.senderName}
                    onChange={(e) => setEmailSettings(prev => ({ ...prev, senderName: e.target.value }))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>بريد المرسل</Label>
                  <Input
                    type="email"
                    value={emailSettings.senderEmail}
                    onChange={(e) => setEmailSettings(prev => ({ ...prev, senderEmail: e.target.value }))}
                    className="mt-1"
                    dir="ltr"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg mt-4">
                <div>
                  <p className="font-medium">تفعيل إشعارات البريد</p>
                  <p className="text-sm text-muted-foreground">إرسال إشعارات البريد الإلكتروني للمستخدمين</p>
                </div>
                <Switch
                  checked={emailSettings.enableEmailNotifications}
                  onCheckedChange={(checked) => setEmailSettings(prev => ({ ...prev, enableEmailNotifications: checked }))}
                />
              </div>
              <Button variant="outline" className="mt-4 gap-2">
                <Mail className="w-4 h-4" />
                إرسال بريد تجريبي
              </Button>
            </div>
          </motion.div>
        </TabsContent>

        {/* Social Media Settings */}
        <TabsContent value="social" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-xl border border-border p-6"
          >
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Link className="w-5 h-5 text-primary" />
              روابط التواصل الاجتماعي
            </h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Facebook className="w-5 h-5 text-blue-500" />
                </div>
                <Input
                  value={socialSettings.facebook}
                  onChange={(e) => setSocialSettings(prev => ({ ...prev, facebook: e.target.value }))}
                  placeholder="https://facebook.com/yourpage"
                  className="flex-1"
                  dir="ltr"
                />
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center">
                  <Twitter className="w-5 h-5 text-sky-500" />
                </div>
                <Input
                  value={socialSettings.twitter}
                  onChange={(e) => setSocialSettings(prev => ({ ...prev, twitter: e.target.value }))}
                  placeholder="https://twitter.com/yourhandle"
                  className="flex-1"
                  dir="ltr"
                />
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-pink-500/10 flex items-center justify-center">
                  <Instagram className="w-5 h-5 text-pink-500" />
                </div>
                <Input
                  value={socialSettings.instagram}
                  onChange={(e) => setSocialSettings(prev => ({ ...prev, instagram: e.target.value }))}
                  placeholder="https://instagram.com/yourprofile"
                  className="flex-1"
                  dir="ltr"
                />
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <Phone className="w-5 h-5 text-green-500" />
                </div>
                <Input
                  value={socialSettings.whatsapp}
                  onChange={(e) => setSocialSettings(prev => ({ ...prev, whatsapp: e.target.value }))}
                  placeholder="+966500000000"
                  className="flex-1"
                  dir="ltr"
                />
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* Landing Page Content */}
        <TabsContent value="landing" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                محتوى الصفحة الرئيسية
              </h3>
              <div className="space-y-4">
                <div>
                  <Label>العنوان الرئيسي</Label>
                  <Input
                    value={landingContent.heroTitle}
                    onChange={(e) => setLandingContent(prev => ({ ...prev, heroTitle: e.target.value }))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>النص الفرعي</Label>
                  <Textarea
                    value={landingContent.heroSubtitle}
                    onChange={(e) => setLandingContent(prev => ({ ...prev, heroSubtitle: e.target.value }))}
                    className="mt-1"
                    rows={3}
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>نص الزر الرئيسي</Label>
                    <Input
                      value={landingContent.ctaButtonText}
                      onChange={(e) => setLandingContent(prev => ({ ...prev, ctaButtonText: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>نص الزر الثانوي</Label>
                    <Input
                      value={landingContent.ctaSecondaryText}
                      onChange={(e) => setLandingContent(prev => ({ ...prev, ctaSecondaryText: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="font-bold text-lg mb-4">الإحصائيات</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div>
                  <Label>عدد المدارس</Label>
                  <Input
                    value={landingContent.statsSchools}
                    onChange={(e) => setLandingContent(prev => ({ ...prev, statsSchools: e.target.value }))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>عدد الحافلات</Label>
                  <Input
                    value={landingContent.statsBuses}
                    onChange={(e) => setLandingContent(prev => ({ ...prev, statsBuses: e.target.value }))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>عدد الطلاب</Label>
                  <Input
                    value={landingContent.statsStudents}
                    onChange={(e) => setLandingContent(prev => ({ ...prev, statsStudents: e.target.value }))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>دقة التتبع</Label>
                  <Input
                    value={landingContent.statsAccuracy}
                    onChange={(e) => setLandingContent(prev => ({ ...prev, statsAccuracy: e.target.value }))}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="gap-2">
                <Eye className="w-4 h-4" />
                معاينة التغييرات
              </Button>
            </div>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
