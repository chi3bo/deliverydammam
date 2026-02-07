import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { 
  Eye, EyeOff, Mail, Lock, User, Phone, Loader2, Bus, 
  IdCard, Fingerprint, ScanFace, Smartphone, ChevronLeft, School, MapPin
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import logo from "@/assets/logo.png";
import { z } from "zod";
import { useBiometricAuth } from "@/hooks/useBiometricAuth";
import FaceCapture from "@/components/FaceCapture";
const loginSchema = z.object({
  email: z.string().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

const driverSignupSchema = z.object({
  fullName: z.string().min(3, "الاسم يجب أن يكون 3 أحرف على الأقل"),
  email: z.string().email("البريد الإلكتروني غير صالح"),
  phone: z.string().min(10, "رقم الهاتف مطلوب"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
  licenseNumber: z.string().min(1, "رقم الرخصة مطلوب"),
});

const schoolManagerSignupSchema = z.object({
  fullName: z.string().min(3, "الاسم يجب أن يكون 3 أحرف على الأقل"),
  email: z.string().email("البريد الإلكتروني غير صالح"),
  phone: z.string().min(10, "رقم الهاتف مطلوب"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
  schoolName: z.string().min(2, "اسم المدرسة مطلوب"),
  schoolAddress: z.string().min(5, "عنوان المدرسة مطلوب"),
  schoolPhone: z.string().optional(),
  schoolEmail: z.string().email("البريد الإلكتروني للمدرسة غير صالح").optional().or(z.literal('')),
});

type AuthMode = 'login' | 'signup' | 'biometric';
type UserType = 'driver' | 'school_manager';

const Auth = () => {
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [userType, setUserType] = useState<UserType>('driver');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [faceImageBlob, setFaceImageBlob] = useState<Blob | null>(null);
  const [facePreview, setFacePreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    licenseNumber: "",
    schoolName: "",
    schoolAddress: "",
    schoolPhone: "",
    schoolEmail: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { isSupported, checkSupport, authenticateBiometric, isLoading: biometricLoading } = useBiometricAuth();

  useEffect(() => {
    checkSupport();
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate("/dashboard");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/dashboard");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, checkSupport]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: "" }));
  };

  const handleFaceCapture = (imageBlob: Blob, previewUrl: string) => {
    setFaceImageBlob(imageBlob);
    setFacePreview(previewUrl);
  };

  const clearFaceCapture = () => {
    setFaceImageBlob(null);
    setFacePreview(null);
  };

  const uploadFacePhoto = async (userId: string): Promise<string | null> => {
    if (!faceImageBlob) return null;
    
    try {
      const fileName = `${userId}/${Date.now()}.jpg`;
      
      const { error: uploadError } = await supabase.storage
        .from('driver-photos')
        .upload(fileName, faceImageBlob, { contentType: 'image/jpeg' });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('driver-photos')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading face photo:', error);
      return null;
    }
  };

  const handleBiometricLogin = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        const storedDriverId = localStorage.getItem('driver_id');
        if (!storedDriverId) {
          toast({
            title: "تسجيل الدخول العادي مطلوب أولاً",
            description: "يرجى تسجيل الدخول بالبريد الإلكتروني أولاً لتفعيل البصمة",
            variant: "destructive"
          });
          setAuthMode('login');
          return;
        }
        
        const success = await authenticateBiometric(storedDriverId);
        if (success) {
          navigate("/dashboard");
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    try {
      if (authMode === 'login') {
        const validation = loginSchema.safeParse({
          email: formData.email,
          password: formData.password,
        });

        if (!validation.success) {
          const fieldErrors: Record<string, string> = {};
          validation.error.errors.forEach(err => {
            if (err.path[0]) {
              fieldErrors[err.path[0] as string] = err.message;
            }
          });
          setErrors(fieldErrors);
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });

        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            toast({
              title: "خطأ في تسجيل الدخول",
              description: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
              variant: "destructive",
            });
          } else {
            toast({
              title: "خطأ",
              description: error.message,
              variant: "destructive",
            });
          }
        } else if (data.user) {
          // Store driver ID for biometric login if user is a driver
          const { data: driverData } = await supabase
            .from('drivers')
            .select('id')
            .eq('user_id', data.user.id)
            .single();
          
          if (driverData) {
            localStorage.setItem('driver_id', driverData.id);
          }
        }
      } else if (authMode === 'signup') {
        if (userType === 'driver') {
          // Driver signup validation
          const validation = driverSignupSchema.safeParse(formData);

          if (!validation.success) {
            const fieldErrors: Record<string, string> = {};
            validation.error.errors.forEach(err => {
              if (err.path[0]) {
                fieldErrors[err.path[0] as string] = err.message;
              }
            });
            setErrors(fieldErrors);
            setLoading(false);
            return;
          }

          // Face capture is required for driver signup
          if (!faceImageBlob) {
            toast({
              title: "خطأ",
              description: "يرجى التقاط صورة وجهك للتسجيل",
              variant: "destructive",
            });
            setLoading(false);
            return;
          }

          const redirectUrl = `${window.location.origin}/dashboard`;
          
          const { data: authData, error } = await supabase.auth.signUp({
            email: formData.email,
            password: formData.password,
            options: {
              emailRedirectTo: redirectUrl,
              data: {
                full_name: formData.fullName,
                phone: formData.phone,
                user_type: 'driver',
              },
            },
          });

          if (error) {
            if (error.message.includes("User already registered")) {
              toast({
                title: "خطأ",
                description: "هذا البريد الإلكتروني مسجل بالفعل",
                variant: "destructive",
              });
            } else {
              toast({
                title: "خطأ",
                description: error.message,
                variant: "destructive",
              });
            }
          } else if (authData.user) {
            // Insert role
            await supabase.from('user_roles').insert([{
              user_id: authData.user.id,
              role: 'driver'
            }]);

            // Insert profile
            await supabase.from('profiles').insert([{
              id: authData.user.id,
              full_name: formData.fullName,
              phone: formData.phone,
            }]);

            // Upload face photo
            const photoUrl = await uploadFacePhoto(authData.user.id);

            // Insert driver record with face registered
            await supabase.from('drivers').insert([{
              user_id: authData.user.id,
              license_number: formData.licenseNumber,
              phone: formData.phone,
              photo_url: photoUrl,
              status: 'inactive',
              approval_status: 'pending',
              face_registered: true,
              face_verified: false
            }]);

            toast({
              title: "تم التسجيل بنجاح",
              description: "حسابك قيد المراجعة من قبل الإدارة. سيتم إشعارك عند الموافقة.",
            });
          }
        } else {
          // School Manager signup validation
          const validation = schoolManagerSignupSchema.safeParse(formData);

          if (!validation.success) {
            const fieldErrors: Record<string, string> = {};
            validation.error.errors.forEach(err => {
              if (err.path[0]) {
                fieldErrors[err.path[0] as string] = err.message;
              }
            });
            setErrors(fieldErrors);
            setLoading(false);
            return;
          }

          const redirectUrl = `${window.location.origin}/dashboard`;
          
          const { data: authData, error } = await supabase.auth.signUp({
            email: formData.email,
            password: formData.password,
            options: {
              emailRedirectTo: redirectUrl,
              data: {
                full_name: formData.fullName,
                phone: formData.phone,
                user_type: 'school_manager',
              },
            },
          });

          if (error) {
            if (error.message.includes("User already registered")) {
              toast({
                title: "خطأ",
                description: "هذا البريد الإلكتروني مسجل بالفعل",
                variant: "destructive",
              });
            } else {
              toast({
                title: "خطأ",
                description: error.message,
                variant: "destructive",
              });
            }
          } else if (authData.user) {
            // Insert role
            await supabase.from('user_roles').insert([{
              user_id: authData.user.id,
              role: 'school_manager'
            }]);

            // Insert profile
            await supabase.from('profiles').insert([{
              id: authData.user.id,
              full_name: formData.fullName,
              phone: formData.phone,
            }]);

            // Create school with the manager
            await supabase.from('schools').insert([{
              name: formData.schoolName,
              address: formData.schoolAddress,
              phone: formData.schoolPhone || null,
              email: formData.schoolEmail || null,
              manager_id: authData.user.id,
              status: 'pending'
            }]);

            toast({
              title: "تم التسجيل بنجاح",
              description: "حسابك ومدرستك قيد المراجعة من قبل الإدارة. سيتم إشعارك عند الموافقة.",
            });
          }
        }
      }
    } catch (error) {
      toast({
        title: "خطأ",
        description: "حدث خطأ غير متوقع",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      password: "",
      licenseNumber: "",
      schoolName: "",
      schoolAddress: "",
      schoolPhone: "",
      schoolEmail: "",
    });
    setFaceImageBlob(null);
    setFacePreview(null);
    setErrors({});
  };

  const handleUserTypeChange = (type: UserType) => {
    setUserType(type);
    resetForm();
  };

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | {authMode === 'login' ? "تسجيل الدخول" : authMode === 'signup' ? "إنشاء حساب" : "البصمة"}</title>
        <meta name="description" content="تسجيل الدخول إلى منصة بورصة الدمام للنقل المدرسي" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-b from-primary/10 via-background to-background flex flex-col safe-area-inset">
        {/* Mobile App Header */}
        <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50 px-4 py-3">
          <div className="flex items-center justify-between max-w-lg mx-auto">
            <div className="flex items-center gap-3">
              <img src={logo} alt="بورصة الدمام" className="h-10 w-10 object-contain" />
              <div>
                <h1 className="font-bold text-sm">بورصة الدمام</h1>
                <p className="text-[10px] text-muted-foreground">للنقل المدرسي</p>
              </div>
            </div>
            <Smartphone className="w-5 h-5 text-muted-foreground" />
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-sm"
          >
            {/* Auth Mode Tabs */}
            <div className="bg-muted/50 rounded-2xl p-1 flex gap-1 mb-6">
              <button
                onClick={() => { setAuthMode('login'); resetForm(); }}
                className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                  authMode === 'login' 
                    ? 'bg-card shadow-sm text-foreground' 
                    : 'text-muted-foreground'
                }`}
              >
                تسجيل الدخول
              </button>
              <button
                onClick={() => { setAuthMode('signup'); resetForm(); }}
                className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                  authMode === 'signup' 
                    ? 'bg-card shadow-sm text-foreground' 
                    : 'text-muted-foreground'
                }`}
              >
                حساب جديد
              </button>
              {isSupported && (
                <button
                  onClick={() => setAuthMode('biometric')}
                  className={`py-3 px-4 rounded-xl transition-all ${
                    authMode === 'biometric' 
                      ? 'bg-card shadow-sm text-foreground' 
                      : 'text-muted-foreground'
                  }`}
                >
                  <Fingerprint className="w-5 h-5" />
                </button>
              )}
            </div>

            <AnimatePresence mode="wait">
              {authMode === 'biometric' ? (
                <motion.div
                  key="biometric"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="text-center"
                >
                  <div className="bg-card rounded-3xl p-8 shadow-lg border border-border">
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="w-32 h-32 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center"
                    >
                      <ScanFace className="w-16 h-16 text-primary" />
                    </motion.div>
                    
                    <h2 className="text-xl font-bold mb-2">تسجيل الدخول بالبصمة</h2>
                    <p className="text-muted-foreground text-sm mb-6">
                      استخدم بصمة الوجه أو الإصبع للدخول بسرعة
                    </p>

                    <Button 
                      onClick={handleBiometricLogin}
                      className="w-full h-14 text-lg rounded-2xl gap-3"
                      disabled={loading || biometricLoading}
                    >
                      {loading || biometricLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <>
                          <Fingerprint className="w-6 h-6" />
                          تحقق الآن
                        </>
                      )}
                    </Button>

                    <button
                      onClick={() => setAuthMode('login')}
                      className="mt-4 text-sm text-primary flex items-center gap-2 mx-auto"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      العودة للدخول العادي
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, x: authMode === 'login' ? -20 : 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: authMode === 'login' ? 20 : -20 }}
                >
                  <div className="bg-card rounded-3xl p-6 shadow-lg border border-border">
                    {/* User Type Selector - Only for Signup */}
                    {authMode === 'signup' && (
                      <div className="mb-6">
                        <Label className="text-sm mb-3 block text-center">نوع الحساب</Label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => handleUserTypeChange('driver')}
                            className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                              userType === 'driver'
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border hover:border-primary/50'
                            }`}
                          >
                            <Bus className="w-8 h-8" />
                            <span className="text-sm font-medium">سائق</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUserTypeChange('school_manager')}
                            className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                              userType === 'school_manager'
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border hover:border-primary/50'
                            }`}
                          >
                            <School className="w-8 h-8" />
                            <span className="text-sm font-medium">مدير مدرسة</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                      <AnimatePresence mode="wait">
                        {authMode === 'signup' && (
                          <motion.div
                            key={userType}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="space-y-4"
                          >
                            {/* Common Fields for Both Types */}
                            {userType === 'driver' && (
                              <>
                                {/* Face Capture - Driver Only */}
                                <FaceCapture
                                  onCapture={handleFaceCapture}
                                  capturedPreview={facePreview}
                                  onClear={clearFaceCapture}
                                />
                              </>
                            )}

                            {/* Full Name */}
                            <div>
                              <Label htmlFor="fullName" className="text-sm">الاسم الكامل</Label>
                              <div className="relative mt-1.5">
                                <User className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input
                                  id="fullName"
                                  name="fullName"
                                  placeholder="أحمد محمد"
                                  value={formData.fullName}
                                  onChange={handleChange}
                                  className="pr-10 h-12 rounded-xl text-base"
                                />
                              </div>
                              {errors.fullName && (
                                <p className="text-destructive text-xs mt-1">{errors.fullName}</p>
                              )}
                            </div>

                            {/* Phone */}
                            <div>
                              <Label htmlFor="phone" className="text-sm">رقم الهاتف</Label>
                              <div className="relative mt-1.5">
                                <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input
                                  id="phone"
                                  name="phone"
                                  type="tel"
                                  placeholder="05xxxxxxxx"
                                  value={formData.phone}
                                  onChange={handleChange}
                                  className="pr-10 h-12 rounded-xl text-base"
                                  dir="ltr"
                                />
                              </div>
                              {errors.phone && (
                                <p className="text-destructive text-xs mt-1">{errors.phone}</p>
                              )}
                            </div>

                            {/* Driver-specific Fields */}
                            {userType === 'driver' && (
                              <div>
                                <Label htmlFor="licenseNumber" className="text-sm">رقم رخصة القيادة</Label>
                                <div className="relative mt-1.5">
                                  <IdCard className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                  <Input
                                    id="licenseNumber"
                                    name="licenseNumber"
                                    placeholder="123456789"
                                    value={formData.licenseNumber}
                                    onChange={handleChange}
                                    className="pr-10 h-12 rounded-xl text-base"
                                    dir="ltr"
                                  />
                                </div>
                                {errors.licenseNumber && (
                                  <p className="text-destructive text-xs mt-1">{errors.licenseNumber}</p>
                                )}
                              </div>
                            )}

                            {/* School Manager-specific Fields */}
                            {userType === 'school_manager' && (
                              <>
                                <div className="border-t border-border pt-4 mt-4">
                                  <p className="text-sm font-medium text-muted-foreground mb-3">بيانات المدرسة</p>
                                </div>
                                
                                <div>
                                  <Label htmlFor="schoolName" className="text-sm">اسم المدرسة</Label>
                                  <div className="relative mt-1.5">
                                    <School className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                      id="schoolName"
                                      name="schoolName"
                                      placeholder="مدرسة الأمل الابتدائية"
                                      value={formData.schoolName}
                                      onChange={handleChange}
                                      className="pr-10 h-12 rounded-xl text-base"
                                    />
                                  </div>
                                  {errors.schoolName && (
                                    <p className="text-destructive text-xs mt-1">{errors.schoolName}</p>
                                  )}
                                </div>

                                <div>
                                  <Label htmlFor="schoolAddress" className="text-sm">عنوان المدرسة</Label>
                                  <div className="relative mt-1.5">
                                    <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                      id="schoolAddress"
                                      name="schoolAddress"
                                      placeholder="الدمام، حي الفيصلية"
                                      value={formData.schoolAddress}
                                      onChange={handleChange}
                                      className="pr-10 h-12 rounded-xl text-base"
                                    />
                                  </div>
                                  {errors.schoolAddress && (
                                    <p className="text-destructive text-xs mt-1">{errors.schoolAddress}</p>
                                  )}
                                </div>

                                <div>
                                  <Label htmlFor="schoolPhone" className="text-sm">هاتف المدرسة (اختياري)</Label>
                                  <div className="relative mt-1.5">
                                    <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                      id="schoolPhone"
                                      name="schoolPhone"
                                      type="tel"
                                      placeholder="013xxxxxxx"
                                      value={formData.schoolPhone}
                                      onChange={handleChange}
                                      className="pr-10 h-12 rounded-xl text-base"
                                      dir="ltr"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <Label htmlFor="schoolEmail" className="text-sm">البريد الإلكتروني للمدرسة (اختياري)</Label>
                                  <div className="relative mt-1.5">
                                    <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                      id="schoolEmail"
                                      name="schoolEmail"
                                      type="email"
                                      placeholder="school@example.com"
                                      value={formData.schoolEmail}
                                      onChange={handleChange}
                                      className="pr-10 h-12 rounded-xl text-base"
                                      dir="ltr"
                                    />
                                  </div>
                                  {errors.schoolEmail && (
                                    <p className="text-destructive text-xs mt-1">{errors.schoolEmail}</p>
                                  )}
                                </div>
                              </>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div>
                        <Label htmlFor="email" className="text-sm">البريد الإلكتروني</Label>
                        <div className="relative mt-1.5">
                          <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="example@email.com"
                            value={formData.email}
                            onChange={handleChange}
                            className="pr-10 h-12 rounded-xl text-base"
                            dir="ltr"
                          />
                        </div>
                        {errors.email && (
                          <p className="text-destructive text-xs mt-1">{errors.email}</p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="password" className="text-sm">كلمة المرور</Label>
                        <div className="relative mt-1.5">
                          <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                          <Input
                            id="password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            value={formData.password}
                            onChange={handleChange}
                            className="pr-10 pl-10 h-12 rounded-xl text-base"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                          </button>
                        </div>
                        {errors.password && (
                          <p className="text-destructive text-xs mt-1">{errors.password}</p>
                        )}
                      </div>

                      <Button type="submit" className="w-full h-14 text-lg rounded-2xl" disabled={loading}>
                        {loading ? (
                          <Loader2 className="w-6 h-6 animate-spin" />
                        ) : authMode === 'login' ? (
                          "تسجيل الدخول"
                        ) : userType === 'driver' ? (
                          "تسجيل كسائق"
                        ) : (
                          "تسجيل كمدير مدرسة"
                        )}
                      </Button>
                    </form>

                    {/* Biometric Option for Drivers */}
                    {authMode === 'login' && isSupported && (
                      <div className="mt-4 pt-4 border-t border-border">
                        <button
                          onClick={() => setAuthMode('biometric')}
                          className="w-full flex items-center justify-center gap-3 py-3 text-primary hover:bg-primary/5 rounded-xl transition-colors"
                        >
                          <Fingerprint className="w-5 h-5" />
                          <span className="text-sm font-medium">تسجيل الدخول بالبصمة</span>
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Footer */}
            <p className="text-center text-xs text-muted-foreground mt-6">
              © 2024 بورصة الدمام للنقل المدرسي - Ahmed Elhenawy
            </p>
          </motion.div>
        </main>
      </div>
    </>
  );
};

export default Auth;
