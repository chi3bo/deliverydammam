import { motion, AnimatePresence } from "framer-motion";
import { 
  LayoutDashboard, 
  Bus, 
  School, 
  Bell, 
  Settings, 
  ChevronRight,
  LogOut,
  UserCheck,
  Route,
  Fingerprint,
  Users,
  Globe,
  FileText,
  Menu
} from "lucide-react";
import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

type UserRole = 'admin' | 'school_manager' | 'driver' | null;

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
  activeItem: string;
  onItemClick: (item: string) => void;
  userRole?: UserRole;
  isMobile?: boolean;
}

const getMenuItems = (role: UserRole) => {
  const adminItems = [
    { id: "dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
    { id: "site-settings", label: "إعدادات الموقع", icon: Globe },
    { id: "pages", label: "الصفحات", icon: FileText },
    { id: "navigation", label: "قوائم التنقل", icon: Menu },
    { id: "users", label: "المستخدمين", icon: Users },
    { id: "driver-approvals", label: "موافقات السائقين", icon: UserCheck },
    { id: "schools", label: "المدارس", icon: School },
    { id: "buses", label: "الحافلات", icon: Bus },
    { id: "drivers", label: "السائقين", icon: UserCheck },
    { id: "biometrics", label: "البصمات", icon: Fingerprint },
    { id: "trips", label: "الرحلات", icon: Route },
    { id: "alerts", label: "التنبيهات", icon: Bell, badge: 3 },
    { id: "settings", label: "الإعدادات", icon: Settings },
  ];

  const schoolManagerItems = [
    { id: "dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
    { id: "buses", label: "الحافلات", icon: Bus },
    { id: "drivers", label: "السائقين", icon: UserCheck },
    { id: "trips", label: "الرحلات", icon: Route },
    { id: "alerts", label: "التنبيهات", icon: Bell },
    { id: "settings", label: "الإعدادات", icon: Settings },
  ];

  const driverItems = [
    { id: "dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
    { id: "trips", label: "رحلاتي", icon: Route },
    { id: "settings", label: "الإعدادات", icon: Settings },
  ];

  switch (role) {
    case 'school_manager':
      return schoolManagerItems;
    case 'driver':
      return driverItems;
    default:
      return adminItems;
  }
};

export const Sidebar = ({ isCollapsed, onToggle, activeItem, onItemClick, userRole = 'admin', isMobile = false }: SidebarProps) => {
  const navigate = useNavigate();
  const menuItems = getMenuItems(userRole);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  // For mobile, render just the navigation without the aside wrapper
  if (isMobile) {
    return (
      <div className="flex flex-col h-full">
        {/* Navigation */}
        <nav className="flex-1 p-3 overflow-y-auto">
          <ul className="space-y-1">
            {menuItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => onItemClick(item.id)}
                  className={cn(
                    "sidebar-item w-full relative",
                    activeItem === item.id && "active"
                  )}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <span className="flex-1 text-right">{item.label}</span>
                  {'badge' in item && (item as { badge?: number }).badge && (
                    <span className="w-5 h-5 bg-destructive text-destructive-foreground rounded-full text-xs flex items-center justify-center font-medium">
                      {(item as { badge?: number }).badge}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* User Section */}
        <div className="p-3 border-t border-sidebar-border">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-sidebar-accent">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
              م
            </div>
            <div className="flex-1">
              <p className="text-sidebar-foreground font-medium text-sm">مستخدم</p>
              <p className="text-sidebar-foreground/60 text-xs">
                {userRole === 'admin' ? 'مدير النظام' : userRole === 'school_manager' ? 'مدير مدرسة' : userRole === 'driver' ? 'سائق' : 'مستخدم'}
              </p>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 hover:bg-sidebar-border rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4 text-sidebar-foreground/60" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 80 : 280 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="fixed right-0 top-0 h-screen bg-sidebar z-50 flex flex-col shadow-xl"
    >
      {/* Logo Section */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ scale: isCollapsed ? 0.8 : 1 }}
            className="w-12 h-12 rounded-lg bg-sidebar-primary/10 flex items-center justify-center overflow-hidden"
          >
            <img src={logo} alt="Logo" className="w-10 h-10 object-contain" />
          </motion.div>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex flex-col"
              >
                <span className="text-sidebar-foreground font-bold text-sm">بورصة الدمام</span>
                <span className="text-sidebar-foreground/60 text-xs">للنقل المدرسي</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Toggle Button */}
      <button
        onClick={onToggle}
        className="absolute -left-3 top-20 w-6 h-6 bg-primary rounded-full flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors"
      >
        <motion.div animate={{ rotate: isCollapsed ? 180 : 0 }}>
          <ChevronRight className="w-4 h-4 text-primary-foreground" />
        </motion.div>
      </button>

      {/* Navigation */}
      <nav className="flex-1 p-3 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => onItemClick(item.id)}
                className={cn(
                  "sidebar-item w-full relative group",
                  activeItem === item.id && "active"
                )}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                <AnimatePresence>
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="flex-1 text-right"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {'badge' in item && (item as { badge?: number }).badge && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 bg-destructive text-destructive-foreground rounded-full text-xs flex items-center justify-center font-medium"
                  >
                    {(item as { badge?: number }).badge}
                  </motion.span>
                )}
                {/* Tooltip for collapsed state */}
                {isCollapsed && (
                  <div className="absolute right-full mr-2 px-2 py-1 bg-foreground text-background text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    {item.label}
                  </div>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* User Section */}
      <div className="p-3 border-t border-sidebar-border">
        <div className={cn(
          "flex items-center gap-3 p-3 rounded-lg bg-sidebar-accent",
          isCollapsed && "justify-center"
        )}>
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
            م
          </div>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1"
              >
                <p className="text-sidebar-foreground font-medium text-sm">مستخدم</p>
                <p className="text-sidebar-foreground/60 text-xs">
                  {userRole === 'admin' ? 'مدير النظام' : userRole === 'school_manager' ? 'مدير مدرسة' : userRole === 'driver' ? 'سائق' : 'مستخدم'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
          {!isCollapsed && (
            <button 
              onClick={handleLogout}
              className="p-2 hover:bg-sidebar-border rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4 text-sidebar-foreground/60" />
            </button>
          )}
        </div>
      </div>
    </motion.aside>
  );
};