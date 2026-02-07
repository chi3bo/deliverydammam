import { motion, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { 
  Bus, Shield, MapPin, Users, Clock, CheckCircle, 
  Smartphone, Bell, Camera, Route, Star, ArrowLeft,
  Phone, Mail, Globe
} from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.png";

const features = [
  {
    icon: Bus,
    title: "تتبع مباشر للحافلات",
    description: "راقب موقع جميع الحافلات في الوقت الفعلي على خريطة تفاعلية مع تحديثات كل ثانية"
  },
  {
    icon: Camera,
    title: "التحقق بالوجه",
    description: "نظام تحقق ذكي للسائقين باستخدام تقنية التعرف على الوجه لضمان أمان الطلاب"
  },
  {
    icon: MapPin,
    title: "تنبيهات الانحراف",
    description: "إشعارات فورية عند خروج الحافلة عن المسار المحدد أو النطاق الجغرافي"
  },
  {
    icon: Users,
    title: "إدارة المدارس",
    description: "نظام متكامل لإدارة المدارس والسائقين والحافلات بلوحة تحكم سهلة"
  },
  {
    icon: Route,
    title: "جدولة الرحلات",
    description: "تنظيم رحلات الصباح والمساء بكفاءة عالية مع تتبع المحطات"
  },
  {
    icon: Bell,
    title: "إشعارات فورية",
    description: "تنبيهات لحظية لأولياء الأمور والمدارس عن حالة الرحلات"
  }
];

const stats = [
  { value: "500+", label: "مدرسة مسجلة", icon: Users },
  { value: "2000+", label: "حافلة نشطة", icon: Bus },
  { value: "50,000+", label: "طالب يومياً", icon: Star },
  { value: "99.9%", label: "دقة التتبع", icon: CheckCircle }
];

const workflowSteps = [
  { step: "01", title: "تسجيل المدرسة", description: "سجل مدرستك في المنصة بخطوات بسيطة" },
  { step: "02", title: "إضافة الأسطول", description: "أضف الحافلات والسائقين إلى النظام" },
  { step: "03", title: "تحديد المسارات", description: "حدد مسارات الرحلات والمحطات" },
  { step: "04", title: "ابدأ التتبع", description: "تتبع الحافلات وتلقى الإشعارات" }
];

const Landing = () => {
  const { scrollYProgress } = useScroll();
  const opacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | الصفحة الرئيسية</title>
        <meta name="description" content="منصة ذكية لإدارة النقل المدرسي في الدمام - تتبع مباشر، تحقق بالوجه، إدارة متكاملة" />
        <meta name="keywords" content="نقل مدرسي، الدمام، تتبع حافلات، سلامة الطلاب" />
      </Helmet>

      <div className="min-h-screen bg-background overflow-x-hidden">
        {/* Header */}
        <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50">
          <div className="container mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <motion.div
                initial={{ rotate: -10, scale: 0.9 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ duration: 0.5 }}
              >
                <img src={logo} alt="بورصة الدمام" className="h-14 w-14 object-contain" />
              </motion.div>
              <div>
                <h1 className="font-heading font-bold text-xl text-foreground">بورصة الدمام</h1>
                <p className="text-xs text-muted-foreground">للنقل المدرسي</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="sm" className="hidden md:flex gap-2 text-primary">
                  <Shield className="w-4 h-4" />
                  لوحة التحكم
                </Button>
              </Link>
              <Link to="/auth">
                <Button variant="outline" className="hidden sm:flex gap-2">
                  تسجيل الدخول
                </Button>
              </Link>
              <Link to="/auth">
                <Button className="gap-2">
                  ابدأ الآن
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="pt-32 pb-24 px-6 relative overflow-hidden min-h-[90vh] flex items-center">
          {/* Background Effects */}
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
          <div className="absolute top-40 right-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 left-20 w-64 h-64 bg-primary/5 rounded-full blur-2xl" />
          
          <div className="container mx-auto relative">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7 }}
              >
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full mb-6"
                >
                  <Shield className="w-4 h-4" />
                  <span className="text-sm font-medium">منصة معتمدة وموثوقة</span>
                </motion.div>
                
                <h1 className="font-heading text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6 leading-tight">
                  إدارة النقل المدرسي
                  <span className="text-primary block mt-2">بذكاء وأمان</span>
                </h1>
                
                <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-xl leading-relaxed">
                  منصة متكاملة لإدارة أسطول النقل المدرسي مع تتبع مباشر، 
                  تحقق بالوجه للسائقين، وإشعارات فورية لضمان سلامة الطلاب
                </p>
                
                <div className="flex flex-wrap gap-4">
                  <Link to="/auth">
                    <Button size="lg" className="gap-2 text-lg px-8 h-14 shadow-lg shadow-primary/25">
                      ابدأ مجاناً
                      <Bus className="w-5 h-5" />
                    </Button>
                  </Link>
                  <Button size="lg" variant="outline" className="gap-2 text-lg px-8 h-14">
                    <Phone className="w-5 h-5" />
                    تواصل معنا
                  </Button>
                </div>

                {/* Trust badges */}
                <div className="flex items-center gap-6 mt-10 pt-10 border-t border-border/50">
                  <div className="flex -space-x-3 space-x-reverse">
                    {[1,2,3,4].map((i) => (
                      <div key={i} className="w-10 h-10 rounded-full bg-primary/20 border-2 border-background flex items-center justify-center text-xs font-bold text-primary">
                        {i}
                      </div>
                    ))}
                  </div>
                  <div>
                    <p className="font-bold text-foreground">+500 مدرسة</p>
                    <p className="text-sm text-muted-foreground">تستخدم منصتنا يومياً</p>
                  </div>
                </div>
              </motion.div>

              {/* Hero Visual */}
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.2 }}
                className="relative hidden lg:block"
              >
                <div className="relative w-full aspect-square max-w-lg mx-auto">
                  {/* Main circle */}
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full" />
                  
                  {/* Center logo */}
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 3, repeat: Infinity }}
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    <img src={logo} alt="Logo" className="w-48 h-48 object-contain" />
                  </motion.div>

                  {/* Floating elements */}
                  {[Bus, MapPin, Shield, Bell].map((Icon, i) => (
                    <motion.div
                      key={i}
                      animate={{ 
                        y: [0, -10, 0],
                        rotate: [0, 5, 0]
                      }}
                      transition={{ 
                        duration: 3, 
                        repeat: Infinity,
                        delay: i * 0.5
                      }}
                      className="absolute p-4 bg-card rounded-2xl shadow-lg border border-border"
                      style={{
                        top: `${20 + i * 20}%`,
                        left: i % 2 === 0 ? '-10%' : 'auto',
                        right: i % 2 === 1 ? '-10%' : 'auto'
                      }}
                    >
                      <Icon className="w-8 h-8 text-primary" />
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-20 bg-primary/5 relative">
          <div className="container mx-auto px-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="text-center group"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <stat.icon className="w-8 h-8 text-primary" />
                  </div>
                  <div className="text-4xl md:text-5xl font-bold text-primary mb-2">{stat.value}</div>
                  <div className="text-muted-foreground">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-24 px-6">
          <div className="container mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <span className="text-primary font-medium mb-4 block">المميزات</span>
              <h2 className="font-heading text-3xl md:text-5xl font-bold text-foreground mb-4">
                كل ما تحتاجه في منصة واحدة
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                نقدم لك أحدث التقنيات لإدارة النقل المدرسي بكفاءة وأمان
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  whileHover={{ y: -5 }}
                  className="p-8 rounded-3xl bg-card border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 group"
                >
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    <feature.icon className="w-8 h-8 text-primary group-hover:text-primary-foreground transition-colors" />
                  </div>
                  <h3 className="font-heading font-bold text-xl text-foreground mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-24 px-6 bg-muted/30">
          <div className="container mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <span className="text-primary font-medium mb-4 block">كيف يعمل</span>
              <h2 className="font-heading text-3xl md:text-5xl font-bold text-foreground mb-4">
                ابدأ في 4 خطوات بسيطة
              </h2>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {workflowSteps.map((item, index) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.15 }}
                  viewport={{ once: true }}
                  className="relative text-center"
                >
                  <div className="text-7xl font-bold text-primary/10 mb-4">{item.step}</div>
                  <h3 className="font-heading font-bold text-xl text-foreground mb-2">{item.title}</h3>
                  <p className="text-muted-foreground">{item.description}</p>
                  
                  {index < workflowSteps.length - 1 && (
                    <div className="hidden lg:block absolute top-10 left-0 w-full h-0.5 bg-gradient-to-l from-primary/20 to-transparent" />
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* App Preview */}
        <section className="py-24 px-6">
          <div className="container mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true }}
              >
                <span className="text-primary font-medium mb-4 block">تطبيق السائق</span>
                <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground mb-6">
                  واجهة بسيطة وسهلة للسائقين
                </h2>
                <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
                  تطبيق مخصص للسائقين يتيح لهم التحقق من الهوية بالوجه، 
                  تتبع الرحلات، وتحديد المحطات بسهولة تامة
                </p>
                
                <div className="space-y-4">
                  {[
                    "التحقق من الوجه تلقائياً كل ساعة",
                    "تتبع GPS دقيق ومباشر",
                    "واجهة عربية سهلة الاستخدام",
                    "إشعارات صوتية للمحطات"
                  ].map((item, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      viewport={{ once: true }}
                      className="flex items-center gap-3"
                    >
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                        <CheckCircle className="w-4 h-4 text-primary" />
                      </div>
                      <span className="text-foreground">{item}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                viewport={{ once: true }}
                className="relative"
              >
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-3xl p-8">
                  <div className="bg-card rounded-2xl p-6 shadow-2xl border border-border">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <Camera className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground">التحقق من الوجه</p>
                          <p className="text-sm text-emerald-500">تم التحقق ✓</p>
                        </div>
                      </div>
                      <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                    </div>
                    
                    <div className="space-y-4">
                      <div className="p-4 bg-muted/50 rounded-xl">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">الرحلة الحالية</span>
                          <span className="text-primary font-bold">صباحية</span>
                        </div>
                      </div>
                      <div className="p-4 bg-muted/50 rounded-xl">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">المحطة التالية</span>
                          <span className="text-foreground font-medium">محطة النهضة</span>
                        </div>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: "60%" }}
                          transition={{ duration: 1, delay: 0.5 }}
                          className="h-full bg-primary"
                        />
                      </div>
                      <p className="text-center text-sm text-muted-foreground">3 من 5 محطات</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-24 px-6 bg-primary/5">
          <div className="container mx-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
              className="bg-card rounded-3xl p-10 md:p-16 text-center border border-border relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
              <div className="absolute bottom-0 right-0 w-48 h-48 bg-primary/5 rounded-full blur-2xl" />
              
              <div className="relative">
                <h2 className="font-heading text-3xl md:text-5xl font-bold text-foreground mb-4">
                  جاهز للبدء؟
                </h2>
                <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
                  انضم إلى مئات المدارس التي تستخدم منصتنا لإدارة النقل المدرسي بكفاءة وأمان
                </p>
                <div className="flex flex-wrap gap-4 justify-center">
                  <Link to="/auth">
                    <Button size="lg" className="gap-2 text-lg px-10 h-14 shadow-lg shadow-primary/25">
                      سجل مدرستك الآن
                      <ArrowLeft className="w-5 h-5" />
                    </Button>
                  </Link>
                  <Button size="lg" variant="outline" className="gap-2 text-lg px-10 h-14">
                    <Mail className="w-5 h-5" />
                    تواصل معنا
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-12 px-6 border-t border-border bg-card">
          <div className="container mx-auto">
            <div className="grid md:grid-cols-4 gap-8 mb-10">
              <div className="md:col-span-2">
                <div className="flex items-center gap-3 mb-4">
                  <img src={logo} alt="بورصة الدمام" className="h-12 w-12 object-contain" />
                  <div>
                    <span className="font-heading font-bold text-xl text-foreground block">بورصة الدمام</span>
                    <span className="text-sm text-muted-foreground">للنقل المدرسي</span>
                  </div>
                </div>
                <p className="text-muted-foreground max-w-sm leading-relaxed">
                  منصة ذكية ومتكاملة لإدارة النقل المدرسي بأعلى معايير الأمان والجودة في المملكة العربية السعودية
                </p>
              </div>
              
              <div>
                <h4 className="font-bold text-foreground mb-4">روابط سريعة</h4>
                <ul className="space-y-2 text-muted-foreground">
                  <li><Link to="/auth" className="hover:text-primary transition-colors">تسجيل الدخول</Link></li>
                  <li><a href="#" className="hover:text-primary transition-colors">عن المنصة</a></li>
                  <li><a href="#" className="hover:text-primary transition-colors">الأسعار</a></li>
                  <li><a href="#" className="hover:text-primary transition-colors">الدعم الفني</a></li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-bold text-foreground mb-4">تواصل معنا</h4>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    <span dir="ltr">+966 50 000 0000</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    <span>info@dammam-transport.sa</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    <span>الدمام، المملكة العربية السعودية</span>
                  </li>
                </ul>
              </div>
            </div>
            
            <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
              <p className="text-muted-foreground text-sm">
                © {new Date().getFullYear()} بورصة الدمام للنقل المدرسي. جميع الحقوق محفوظة
              </p>
              <p className="text-muted-foreground text-sm">
                تطوير وبرمجة: <span className="text-primary font-medium">Ahmed Elhenawy</span>
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
};

export default Landing;