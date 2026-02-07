import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Bus, Shield, MapPin, Bell, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import confetti from "canvas-confetti";

interface WelcomeModalProps {
  userName: string;
  userRole: 'admin' | 'school_manager' | 'driver' | null;
  onClose: () => void;
}

export const WelcomeModal = ({ userName, userRole, onClose }: WelcomeModalProps) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    // Trigger confetti on mount
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  }, []);

  const getRoleInfo = () => {
    switch (userRole) {
      case 'admin':
        return {
          title: 'مدير النظام',
          description: 'لديك صلاحيات كاملة لإدارة جميع جوانب المنصة',
          features: [
            { icon: Shield, text: 'إدارة المستخدمين والصلاحيات' },
            { icon: Bus, text: 'إدارة الأسطول والحافلات' },
            { icon: MapPin, text: 'تتبع الرحلات مباشرة' },
            { icon: Bell, text: 'إدارة التنبيهات والإشعارات' },
          ]
        };
      case 'school_manager':
        return {
          title: 'مدير مدرسة',
          description: 'يمكنك إدارة حافلات وسائقي مدرستك',
          features: [
            { icon: Bus, text: 'إدارة حافلات المدرسة' },
            { icon: MapPin, text: 'تتبع رحلات الطلاب' },
            { icon: Bell, text: 'استلام التنبيهات الفورية' },
          ]
        };
      case 'driver':
        return {
          title: 'سائق',
          description: 'يمكنك إدارة رحلاتك وتسجيل البصمة',
          features: [
            { icon: MapPin, text: 'عرض الرحلات المجدولة' },
            { icon: Shield, text: 'تسجيل البصمة للتحقق' },
            { icon: Bell, text: 'استلام تنبيهات الرحلات' },
          ]
        };
      default:
        return {
          title: 'مستخدم',
          description: 'مرحباً بك في المنصة',
          features: []
        };
    }
  };

  const roleInfo = getRoleInfo();

  const handleClose = () => {
    localStorage.setItem('welcome_shown', 'true');
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="bg-card border border-border rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
        >
          {/* Header */}
          <div className="relative bg-gradient-to-br from-primary to-primary/80 p-6 text-primary-foreground">
            <button
              onClick={handleClose}
              className="absolute top-4 left-4 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring" }}
              className="w-20 h-20 mx-auto mb-4 rounded-full bg-white/20 flex items-center justify-center"
            >
              <Sparkles className="w-10 h-10" />
            </motion.div>
            
            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl font-bold text-center"
            >
              مرحباً بك، {userName}! 🎉
            </motion.h2>
            
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-center text-white/80 mt-2"
            >
              تم تسجيلك بنجاح كـ <strong>{roleInfo.title}</strong>
            </motion.p>
          </div>

          {/* Content */}
          <div className="p-6">
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-center text-muted-foreground mb-6"
            >
              {roleInfo.description}
            </motion.p>

            {roleInfo.features.length > 0 && (
              <div className="space-y-3 mb-6">
                {roleInfo.features.map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 + index * 0.1 }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <feature.icon className="w-5 h-5 text-primary" />
                    </div>
                    <span className="text-sm font-medium">{feature.text}</span>
                  </motion.div>
                ))}
              </div>
            )}

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 }}
            >
              <Button onClick={handleClose} className="w-full h-12 text-lg rounded-xl gap-2">
                ابدأ الآن
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="text-center text-xs text-muted-foreground mt-4"
            >
              بورصة الدمام للنقل المدرسي - منصتك الذكية
            </motion.p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
