import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Bus, Users, School, Route } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { LiveMap } from "@/components/dashboard/LiveMap";
import { FleetTable } from "@/components/dashboard/FleetTable";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { DriverCards } from "@/components/dashboard/DriverCards";
import { supabase } from "@/integrations/supabase/client";

interface DashboardStats {
  activeBuses: number;
  totalDrivers: number;
  totalSchools: number;
  todayTrips: number;
}

export const AdminDashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    activeBuses: 0,
    totalDrivers: 0,
    totalSchools: 0,
    todayTrips: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Fetch all stats in parallel
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [busesResult, driversResult, schoolsResult, tripsResult] = await Promise.all([
        supabase.from('buses').select('id, status'),
        supabase.from('drivers').select('id'),
        supabase.from('schools').select('id'),
        supabase.from('trips').select('id, created_at').gte('created_at', today.toISOString())
      ]);

      const activeBuses = (busesResult.data || []).filter(b => b.status === 'active').length;
      const totalDrivers = driversResult.data?.length || 0;
      const totalSchools = schoolsResult.data?.length || 0;
      const todayTrips = tripsResult.data?.length || 0;

      setStats({
        activeBuses,
        totalDrivers,
        totalSchools,
        todayTrips,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold">لوحة التحكم</h1>
          <p className="text-muted-foreground text-sm mt-1">إليك ملخص نشاط اليوم</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-success/10 rounded-lg">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
            <span className="text-success text-sm font-medium">النظام يعمل بشكل طبيعي</span>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="الحافلات النشطة"
          value={stats.activeBuses}
          icon={Bus}
          color="primary"
          delay={0.1}
          loading={loading}
        />
        <StatCard
          title="السائقين المسجلين"
          value={stats.totalDrivers}
          icon={Users}
          color="success"
          delay={0.15}
          loading={loading}
        />
        <StatCard
          title="المدارس المشتركة"
          value={stats.totalSchools}
          icon={School}
          color="accent"
          delay={0.2}
          loading={loading}
        />
        <StatCard
          title="الرحلات اليوم"
          value={stats.todayTrips}
          icon={Route}
          color="warning"
          delay={0.25}
          loading={loading}
        />
      </div>

      {/* Map and Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <LiveMap />
        </div>
        <div>
          <AlertsPanel />
        </div>
      </div>

      {/* Fleet Table */}
      <FleetTable />

      {/* Driver Cards */}
      <DriverCards />
    </div>
  );
};
