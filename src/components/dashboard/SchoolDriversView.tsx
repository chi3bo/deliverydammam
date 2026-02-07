import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  MapPin, 
  Phone, 
  Bus, 
  User,
  Navigation,
  Clock,
  Loader2
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DriverData {
  id: string;
  user_id: string;
  license_number: string;
  phone: string | null;
  status: string;
  photo_url: string | null;
  full_name: string;
  bus_plate: string | null;
  bus_id: string | null;
  current_lat: number | null;
  current_lng: number | null;
  last_location_update: string | null;
}

interface RoutePoint {
  lat: number;
  lng: number;
  recorded_at: string;
}

interface SchoolDriversViewProps {
  schoolId?: string;
}

export const SchoolDriversView = ({ schoolId }: SchoolDriversViewProps) => {
  const [drivers, setDrivers] = useState<DriverData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDriver, setSelectedDriver] = useState<DriverData | null>(null);
  const [driverRoute, setDriverRoute] = useState<RoutePoint[]>([]);
  const [showRouteDialog, setShowRouteDialog] = useState(false);
  const [loadingRoute, setLoadingRoute] = useState(false);

  useEffect(() => {
    if (!schoolId) return;
    fetchDrivers();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('school-drivers-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'buses'
      }, () => fetchDrivers())
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'drivers'
      }, () => fetchDrivers())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [schoolId]);

  const fetchDrivers = async () => {
    if (!schoolId) return;
    
    try {
      const { data: driversData, error } = await supabase
        .from('drivers')
        .select('id, user_id, license_number, phone, status, photo_url, bus_id')
        .eq('school_id', schoolId)
        .eq('approval_status', 'approved');

      if (error) throw error;

      if (driversData) {
        const enrichedDrivers = await Promise.all(
          driversData.map(async (driver) => {
            // Get profile name
            let fullName = 'غير معروف';
            if (driver.user_id) {
              const { data: profile } = await supabase
                .from('profiles')
                .select('full_name')
                .eq('id', driver.user_id)
                .single();
              fullName = profile?.full_name || 'غير معروف';
            }

            // Get bus info with location
            let busPlate = null;
            let currentLat = null;
            let currentLng = null;
            let lastLocationUpdate = null;

            if (driver.bus_id) {
              const { data: bus } = await supabase
                .from('buses')
                .select('plate_number, current_lat, current_lng, updated_at')
                .eq('id', driver.bus_id)
                .single();
              
              if (bus) {
                busPlate = bus.plate_number;
                currentLat = bus.current_lat ? Number(bus.current_lat) : null;
                currentLng = bus.current_lng ? Number(bus.current_lng) : null;
                lastLocationUpdate = bus.updated_at;
              }
            }

            return {
              ...driver,
              full_name: fullName,
              bus_plate: busPlate,
              current_lat: currentLat,
              current_lng: currentLng,
              last_location_update: lastLocationUpdate,
            };
          })
        );

        setDrivers(enrichedDrivers);
      }
    } catch (error) {
      console.error('Error fetching drivers:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDriverRoute = async (driver: DriverData) => {
    setLoadingRoute(true);
    setSelectedDriver(driver);
    setShowRouteDialog(true);

    try {
      // Get today's active trip for this driver
      const { data: trips } = await supabase
        .from('trips')
        .select('id')
        .eq('driver_id', driver.id)
        .eq('status', 'in_progress')
        .limit(1);

      if (trips && trips.length > 0) {
        const { data: routePoints } = await supabase
          .from('trip_route_points')
          .select('lat, lng, recorded_at')
          .eq('trip_id', trips[0].id)
          .order('recorded_at', { ascending: true });

        if (routePoints) {
          setDriverRoute(routePoints.map(p => ({
            lat: Number(p.lat),
            lng: Number(p.lng),
            recorded_at: p.recorded_at,
          })));
        }
      }
    } catch (error) {
      console.error('Error fetching driver route:', error);
    } finally {
      setLoadingRoute(false);
    }
  };

  const filteredDrivers = drivers.filter(driver =>
    driver.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    driver.license_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    driver.phone?.includes(searchQuery)
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20">نشط</Badge>;
      case 'on_trip':
        return <Badge className="bg-blue-500/10 text-blue-500 hover:bg-blue-500/20">في رحلة</Badge>;
      case 'inactive':
        return <Badge variant="secondary">غير نشط</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatTimeAgo = (dateString: string | null) => {
    if (!dateString) return 'غير متوفر';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'الآن';
    if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `منذ ${diffHours} ساعة`;
    return date.toLocaleDateString('ar-SA');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div>
          <h2 className="text-xl font-bold">سائقين المدرسة</h2>
          <p className="text-muted-foreground text-sm">{drivers.length} سائق مسجل</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="بحث عن سائق..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10"
          />
        </div>
      </div>

      {/* Drivers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDrivers.map((driver) => (
          <motion.div
            key={driver.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-card rounded-xl border border-border p-4 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start gap-3">
              <Avatar className="w-12 h-12">
                <AvatarImage src={driver.photo_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  {driver.full_name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold truncate">{driver.full_name}</h3>
                  {getStatusBadge(driver.status)}
                </div>
                
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {driver.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5" />
                      <span dir="ltr">{driver.phone}</span>
                    </div>
                  )}
                  {driver.bus_plate && (
                    <div className="flex items-center gap-2">
                      <Bus className="w-3.5 h-3.5" />
                      <span>حافلة: {driver.bus_plate}</span>
                    </div>
                  )}
                  {driver.current_lat && driver.current_lng && (
                    <div className="flex items-center gap-2 text-emerald-500">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>موقع متاح</span>
                      <span className="text-xs text-muted-foreground">
                        ({formatTimeAgo(driver.last_location_update)})
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              {driver.phone && (
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => window.open(`tel:${driver.phone}`)}
                >
                  <Phone className="w-4 h-4 ml-2" />
                  اتصال
                </Button>
              )}
              {driver.current_lat && driver.current_lng && (
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => fetchDriverRoute(driver)}
                >
                  <Navigation className="w-4 h-4 ml-2" />
                  خط السير
                </Button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {filteredDrivers.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>لا يوجد سائقين</p>
        </div>
      )}

      {/* Route Dialog */}
      <Dialog open={showRouteDialog} onOpenChange={setShowRouteDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>خط سير {selectedDriver?.full_name}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {loadingRoute ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : driverRoute.length > 0 ? (
              <>
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">نقاط المسار</span>
                    <Badge variant="secondary">{driverRoute.length} نقطة</Badge>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {driverRoute.map((point, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs">
                          {index + 1}
                        </div>
                        <span className="text-muted-foreground">
                          {new Date(point.recorded_at).toLocaleTimeString('ar-SA')}
                        </span>
                        <span className="text-xs text-muted-foreground/70">
                          ({point.lat.toFixed(4)}, {point.lng.toFixed(4)})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                
                {selectedDriver?.current_lat && selectedDriver?.current_lng && (
                  <div className="flex items-center gap-2 p-3 bg-emerald-500/10 rounded-lg">
                    <MapPin className="w-5 h-5 text-emerald-500" />
                    <div>
                      <p className="font-medium text-sm">الموقع الحالي</p>
                      <p className="text-xs text-muted-foreground">
                        {selectedDriver.current_lat.toFixed(6)}, {selectedDriver.current_lng.toFixed(6)}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mr-auto"
                      onClick={() => {
                        window.open(
                          `https://www.google.com/maps?q=${selectedDriver.current_lat},${selectedDriver.current_lng}`,
                          '_blank'
                        );
                      }}
                    >
                      فتح في الخرائط
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Navigation className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>لا توجد بيانات مسار متاحة</p>
                <p className="text-sm mt-1">سيتم تسجيل المسار عند بدء الرحلة</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};
