import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { AdminDashboard } from "@/components/dashboard/AdminDashboard";
import { SchoolDashboard } from "@/components/dashboard/SchoolDashboard";
import { DriverDashboard } from "@/components/dashboard/DriverDashboard";
import { SchoolsManagement } from "@/components/dashboard/SchoolsManagement";
import { BusesManagement } from "@/components/dashboard/BusesManagement";
import { DriversManagement } from "@/components/dashboard/DriversManagement";
import { DriverApprovalManagement } from "@/components/dashboard/DriverApprovalManagement";
import { BiometricsManagement } from "@/components/dashboard/BiometricsManagement";
import { TripsManagement } from "@/components/dashboard/TripsManagement";
import { AlertsPage } from "@/components/dashboard/AlertsPage";
import { SettingsPage } from "@/components/dashboard/SettingsPage";
import { UsersManagement } from "@/components/dashboard/UsersManagement";
import { SiteSettingsPage } from "@/components/dashboard/SiteSettingsPage";
import { PagesManagement } from "@/components/dashboard/PagesManagement";
import { NavigationManagement } from "@/components/dashboard/NavigationManagement";
import { WelcomeModal } from "@/components/dashboard/WelcomeModal";
import { cn } from "@/lib/utils";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Menu, X, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import type { User, Session } from "@supabase/supabase-js";

type UserRole = 'admin' | 'school_manager' | 'driver' | null;

const Dashboard = () => {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeItem, setActiveItem] = useState("dashboard");
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  const [userName, setUserName] = useState("");
  const [driverApprovalStatus, setDriverApprovalStatus] = useState<string | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (!session) {
        navigate("/auth");
      } else if (session?.user) {
        setTimeout(() => {
          fetchUserRole(session.user.id);
        }, 0);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (!session) {
        navigate("/auth");
      } else if (session?.user) {
        fetchUserRole(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Close mobile menu on resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fetchUserRole = async (userId: string) => {
    try {
      // Fetch user profile for name
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', userId)
        .maybeSingle();
      
      if (profile?.full_name) {
        setUserName(profile.full_name);
      }

      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching user role:', error);
        setUserRole('driver');
      } else if (data?.role) {
        setUserRole(data.role as UserRole);
      } else {
        console.log('No role found for user, defaulting to driver');
        setUserRole('driver');
      }

      // Check driver approval status if user is a driver
      const { data: driverData } = await supabase
        .from('drivers')
        .select('approval_status')
        .eq('user_id', userId)
        .maybeSingle();
      
      if (driverData) {
        setDriverApprovalStatus(driverData.approval_status);
        
        // If driver is not approved, show message
        if (driverData.approval_status !== 'approved') {
          toast({
            title: "حسابك قيد المراجعة",
            description: driverData.approval_status === 'rejected' 
              ? "تم رفض حسابك. يرجى التواصل مع الإدارة."
              : "حسابك قيد المراجعة من قبل الإدارة. سيتم إشعارك عند الموافقة.",
          });
        }
      }

      // Check if should show welcome modal
      const welcomeShown = localStorage.getItem('welcome_shown');
      if (!welcomeShown) {
        setShowWelcome(true);
      }
    } catch (error) {
      console.error('Error fetching user role:', error);
      setUserRole('driver');
    } finally {
      setLoading(false);
    }
  };

  const handleItemClick = (item: string) => {
    setActiveItem(item);
    setMobileMenuOpen(false);
  };

  const AccessDenied = () => (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
      <ShieldAlert className="w-16 h-16 text-destructive mb-4" />
      <h2 className="text-2xl font-bold mb-2">غير مصرح</h2>
      <p className="text-muted-foreground">ليس لديك صلاحية للوصول لهذه الصفحة</p>
    </div>
  );

  const renderContent = () => {
    switch (activeItem) {
      case "dashboard":
        if (userRole === 'school_manager') return <SchoolDashboard />;
        if (userRole === 'driver') return <DriverDashboard />;
        return <AdminDashboard />;
      case "site-settings":
        return userRole === 'admin' ? <SiteSettingsPage /> : <AccessDenied />;
      case "pages":
        return userRole === 'admin' ? <PagesManagement /> : <AccessDenied />;
      case "navigation":
        return userRole === 'admin' ? <NavigationManagement /> : <AccessDenied />;
      case "users":
        return userRole === 'admin' ? <UsersManagement /> : <AccessDenied />;
      case "schools":
        return userRole === 'admin' ? <SchoolsManagement /> : <AccessDenied />;
      case "buses":
        return userRole === 'admin' ? <BusesManagement /> : <AccessDenied />;
      case "drivers":
        return userRole === 'admin' ? <DriversManagement /> : <AccessDenied />;
      case "driver-approvals":
        return userRole === 'admin' ? <DriverApprovalManagement /> : <AccessDenied />;
      case "biometrics":
        return userRole === 'admin' ? <BiometricsManagement /> : <AccessDenied />;
      case "trips":
        return <TripsManagement />;
      case "alerts":
        return <AlertsPage />;
      case "settings":
        return <SettingsPage />;
      default:
        return <AdminDashboard />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | لوحة التحكم</title>
        <meta name="description" content="منصة ذكية لإدارة النقل المدرسي في الدمام" />
      </Helmet>
      
      {/* Welcome Modal for new users */}
      {showWelcome && (
        <WelcomeModal
          userName={userName || user?.user_metadata?.full_name || 'مستخدم'}
          userRole={userRole}
          onClose={() => setShowWelcome(false)}
        />
      )}
      
      <div className="min-h-screen bg-background">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <Sidebar
            isCollapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
            activeItem={activeItem}
            onItemClick={handleItemClick}
            userRole={userRole}
          />
        </div>

        {/* Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Mobile Sidebar */}
        <div className={cn(
          "fixed inset-y-0 right-0 z-50 w-[280px] bg-sidebar transform transition-transform duration-300 lg:hidden",
          mobileMenuOpen ? "translate-x-0" : "translate-x-full"
        )}>
          <div className="p-4 flex items-center justify-between border-b border-sidebar-border">
            <span className="font-bold text-sidebar-foreground">القائمة</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(false)}
              className="text-sidebar-foreground"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          <Sidebar
            isCollapsed={false}
            onToggle={() => {}}
            activeItem={activeItem}
            onItemClick={handleItemClick}
            userRole={userRole}
            isMobile
          />
        </div>

        {/* Top Bar */}
        <TopBar 
          sidebarCollapsed={sidebarCollapsed} 
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
        />

        {/* Main Content */}
        <main
          className={cn(
            "pt-20 pb-8 px-4 sm:px-6 transition-all duration-300",
            "lg:mr-0",
            !sidebarCollapsed && "lg:mr-[280px]",
            sidebarCollapsed && "lg:mr-20"
          )}
        >
          {renderContent()}
        </main>
      </div>
    </>
  );
};

export default Dashboard;