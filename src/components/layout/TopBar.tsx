import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ChevronDown, User, Settings, LogOut, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { NotificationsPanel } from "@/components/dashboard/NotificationsPanel";

interface TopBarProps {
  sidebarCollapsed: boolean;
  onMobileMenuToggle?: () => void;
}

export const TopBar = ({ sidebarCollapsed, onMobileMenuToggle }: TopBarProps) => {
  const navigate = useNavigate();
  const [showProfile, setShowProfile] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <header
      className={cn(
        "fixed top-0 left-0 h-16 bg-card/80 backdrop-blur-lg border-b border-border z-40 transition-all duration-300",
        "right-0 lg:right-0",
        !sidebarCollapsed && "lg:right-[280px]",
        sidebarCollapsed && "lg:right-20"
      )}
    >
      <div className="h-full px-4 sm:px-6 flex items-center justify-between">
        {/* Mobile Menu Button */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMobileMenuToggle}
        >
          <Menu className="w-5 h-5" />
        </Button>

        {/* Search */}
        <div className="flex-1 max-w-md hidden sm:block">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="البحث في النظام..."
              className="w-full pr-10 pl-4 py-2 bg-muted rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Notifications */}
          <NotificationsPanel />

          {/* Role Badge */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
            <span className="text-primary text-xs font-medium">مدير النظام</span>
          </div>

          {/* Profile */}
          <div className="relative">
            <button
              onClick={() => setShowProfile(!showProfile)}
              className="flex items-center gap-2 p-1.5 hover:bg-muted rounded-lg transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                م
              </div>
              <ChevronDown className="w-4 h-4 text-muted-foreground hidden md:block" />
            </button>

            <AnimatePresence>
              {showProfile && (
                <>
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setShowProfile(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute left-0 top-full mt-2 w-48 bg-card rounded-xl shadow-xl border border-border overflow-hidden z-50"
                  >
                    <div className="p-2">
                      <button className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors">
                        <User className="w-4 h-4" />
                        <span className="text-sm">الملف الشخصي</span>
                      </button>
                      <button className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors">
                        <Settings className="w-4 h-4" />
                        <span className="text-sm">الإعدادات</span>
                      </button>
                      <div className="border-t border-border my-1" />
                      <button 
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span className="text-sm">تسجيل الخروج</span>
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
};
