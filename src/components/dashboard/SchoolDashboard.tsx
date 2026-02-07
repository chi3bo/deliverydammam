import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { StatCard } from "./StatCard";
import { LiveMap } from "./LiveMap";
import { AlertsPanel } from "./AlertsPanel";
import { SchoolDriversView } from "./SchoolDriversView";
import { Bus, Users, Route, AlertTriangle, Clock, CheckCircle, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface SchoolInfo {
  id: string;
  name: string;
}

interface TripData {
  id: string;
  bus_plate: string;
  driver_name: string;
  status: string;
  start_time: string | null;
  stops_count: number;
  completed_stops: number;
}

export const SchoolDashboard = () => {
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  const [stats, setStats] = useState({
    activeBuses: 0,
    totalTrips: 0,
    totalDrivers: 0,
    newAlerts: 0,
  });
  const [todayTrips, setTodayTrips] = useState<TripData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSchoolData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Get school info for this manager
        const { data: school, error: schoolError } = await supabase
          .from('schools')
          .select('id, name')
          .eq('manager_id', user.id)
          .maybeSingle();

        if (schoolError) {
          console.error('Error fetching school:', schoolError);
          return;
        }

        if (school) {
          setSchoolInfo(school);

          // Fetch stats for this school
          const [busesRes, driversRes, alertsRes, tripsRes] = await Promise.all([
            supabase
              .from('buses')
              .select('id, status')
              .eq('school_id', school.id),
            supabase
              .from('drivers')
              .select('id')
              .eq('school_id', school.id)
              .eq('approval_status', 'approved'),
            supabase
              .from('alerts')
              .select('id')
              .eq('school_id', school.id)
              .eq('is_read', false),
            supabase
              .from('trips')
              .select('*')
              .eq('school_id', school.id)
              .gte('created_at', new Date().toISOString().split('T')[0])
          ]);

          const activeBuses = busesRes.data?.filter(b => b.status === 'active').length || 0;
          const totalDrivers = driversRes.data?.length || 0;
          const newAlerts = alertsRes.data?.length || 0;
          const totalTrips = tripsRes.data?.length || 0;

          setStats({ activeBuses, totalTrips, totalDrivers, newAlerts });

          // Fetch today's trips with details
          if (tripsRes.data && tripsRes.data.length > 0) {
            const tripsWithDetails = await Promise.all(
              tripsRes.data.map(async (trip) => {
                // Get bus plate
                let busPlate = 'غير محدد';
                if (trip.bus_id) {
                  const { data: bus } = await supabase
                    .from('buses')
                    .select('plate_number')
                    .eq('id', trip.bus_id)
                    .single();
                  busPlate = bus?.plate_number || 'غير محدد';
                }

                // Get driver name
                let driverName = 'غير محدد';
                if (trip.driver_id) {
                  const { data: driver } = await supabase
                    .from('drivers')
                    .select('user_id')
                    .eq('id', trip.driver_id)
                    .single();
                  
                  if (driver?.user_id) {
                    const { data: profile } = await supabase
                      .from('profiles')
                      .select('full_name')
                      .eq('id', driver.user_id)
                      .single();
                    driverName = profile?.full_name || 'غير محدد';
                  }
                }

                // Get stops count
                const { data: stops } = await supabase
                  .from('trip_stops')
                  .select('id, status')
                  .eq('trip_id', trip.id);

                const stopsCount = stops?.length || 0;
                const completedStops = stops?.filter(s => s.status === 'completed').length || 0;

                return {
                  id: trip.id,
                  bus_plate: busPlate,
                  driver_name: driverName,
                  status: trip.status || 'pending',
                  start_time: trip.start_time,
                  stops_count: stopsCount,
                  completed_stops: completedStops,
                };
              })
            );
            setTodayTrips(tripsWithDetails);
          }
        }
      } catch (error) {
        console.error('Error fetching school data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSchoolData();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('school-dashboard-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'buses'
      }, () => fetchSchoolData())
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'trips'
      }, () => fetchSchoolData())
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'alerts'
      }, () => fetchSchoolData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const statCards = [
    { title: "الحافلات النشطة", value: stats.activeBuses, icon: Bus, color: "success" as const },
    { title: "الرحلات اليوم", value: stats.totalTrips, icon: Route, color: "primary" as const },
    { title: "السائقين", value: stats.totalDrivers, icon: Users, color: "accent" as const },
    { title: "تنبيهات جديدة", value: stats.newAlerts, icon: AlertTriangle, color: "warning" as const },
  ];

  const formatTime = (timeString: string | null) => {
    if (!timeString) return '--:--';
    const date = new Date(timeString);
    return date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-6 h-6" />;
      case 'in_progress':
        return <Route className="w-6 h-6" />;
      default:
        return <Clock className="w-6 h-6" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-500/10 text-emerald-500';
      case 'in_progress':
        return 'bg-blue-500/10 text-blue-500';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | لوحة تحكم المدرسة</title>
      </Helmet>

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="font-heading text-2xl font-bold text-foreground">
            مرحباً، {schoolInfo?.name || 'مدير المدرسة'}
          </h1>
          <p className="text-muted-foreground mt-1">لوحة تحكم إدارة النقل المدرسي</p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat, index) => (
            <StatCard key={stat.title} {...stat} delay={index * 0.1} />
          ))}
        </div>

        {/* Tabs for different views */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid grid-cols-3 w-full max-w-md">
            <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
            <TabsTrigger value="drivers">السائقين</TabsTrigger>
            <TabsTrigger value="map">الخريطة</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Main Content */}
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <LiveMap schoolId={schoolInfo?.id} />
              </div>
              <div>
                <AlertsPanel schoolId={schoolInfo?.id} />
              </div>
            </div>

            {/* Today's Trips */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-card rounded-2xl border border-border p-6"
            >
              <h2 className="font-heading text-xl font-bold text-foreground mb-4">رحلات اليوم</h2>
              {todayTrips.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">لا توجد رحلات اليوم</p>
              ) : (
                <div className="space-y-4">
                  {todayTrips.map((trip) => (
                    <div key={trip.id} className="flex items-center justify-between p-4 bg-muted/50 rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getStatusColor(trip.status)}`}>
                          {getStatusIcon(trip.status)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">حافلة {trip.bus_plate}</p>
                          <p className="text-sm text-muted-foreground">{trip.driver_name}</p>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="text-sm text-muted-foreground">{formatTime(trip.start_time)}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="h-2 w-20 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-primary transition-all duration-500"
                              style={{ width: trip.stops_count > 0 ? `${(trip.completed_stops / trip.stops_count) * 100}%` : '0%' }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">{trip.completed_stops}/{trip.stops_count}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </TabsContent>

          <TabsContent value="drivers">
            <SchoolDriversView schoolId={schoolInfo?.id} />
          </TabsContent>

          <TabsContent value="map">
            <div className="h-[600px]">
              <LiveMap schoolId={schoolInfo?.id} fullHeight />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
};
