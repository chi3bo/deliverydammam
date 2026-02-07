import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import { 
  Route, Loader2, Clock, CheckCircle, PlayCircle, XCircle, 
  MapPin, Gauge, StopCircle, User, Bus, Eye, Calendar, Map
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { TripRouteMap } from "./TripRouteMap";

interface TripData {
  id: string;
  trip_type: string | null;
  status: string | null;
  start_time: string | null;
  end_time: string | null;
  created_at: string | null;
  total_distance_km: number | null;
  avg_speed_kmh: number | null;
  max_speed_kmh: number | null;
  total_stops: number | null;
  driver_photo_url: string | null;
  driver_id: string | null;
  bus_id: string | null;
  driver_name?: string;
  bus_plate?: string;
}

export const TripsManagement = () => {
  const [trips, setTrips] = useState<TripData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState<TripData | null>(null);

  useEffect(() => {
    fetchTrips();

    // Subscribe to trip updates for realtime notifications
    const channel = supabase
      .channel('trips-realtime')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'trips'
      }, (payload) => {
        fetchTrips();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchTrips = async () => {
    try {
      const { data: tripsData, error } = await supabase
        .from('trips')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get driver and bus info
      const driverIds = [...new Set(tripsData?.map(t => t.driver_id).filter(Boolean))];
      const busIds = [...new Set(tripsData?.map(t => t.bus_id).filter(Boolean))];

      const [driversResult, busesResult] = await Promise.all([
        supabase.from('drivers').select('id, user_id').in('id', driverIds),
        supabase.from('buses').select('id, plate_number').in('id', busIds)
      ]);

      // Get profile names
      const userIds = driversResult.data?.map(d => d.user_id).filter(Boolean) || [];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);

      const driverNameMap: { [id: string]: string } = {};
      driversResult.data?.forEach(driver => {
        const profile = profilesData?.find(p => p.id === driver.user_id);
        if (profile) driverNameMap[driver.id] = profile.full_name;
      });

      const busPlateMap: { [id: string]: string } = {};
      busesResult.data?.forEach(bus => {
        busPlateMap[bus.id] = bus.plate_number;
      });

      const enrichedTrips = (tripsData || []).map(trip => ({
        ...trip,
        driver_name: trip.driver_id ? driverNameMap[trip.driver_id] : undefined,
        bus_plate: trip.bus_id ? busPlateMap[trip.bus_id] : undefined,
      }));

      setTrips(enrichedTrips);
    } catch (error) {
      console.error('Error fetching trips:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 gap-1"><CheckCircle className="w-3 h-3" />مكتملة</Badge>;
      case 'in_progress':
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 gap-1"><PlayCircle className="w-3 h-3" />جارية</Badge>;
      case 'cancelled':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20 gap-1"><XCircle className="w-3 h-3" />ملغاة</Badge>;
      default:
        return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 gap-1"><Clock className="w-3 h-3" />قيد الانتظار</Badge>;
    }
  };

  const getTripType = (type: string | null) => {
    return type === 'morning' ? 'صباحية' : type === 'afternoon' ? 'مسائية' : '-';
  };

  const formatTime = (time: string | null) => {
    if (!time) return '-';
    return format(new Date(time), 'hh:mm a', { locale: ar });
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return format(new Date(date), 'dd MMM yyyy', { locale: ar });
  };

  const calculateDuration = (start: string | null, end: string | null) => {
    if (!start || !end) return '-';
    const diff = new Date(end).getTime() - new Date(start).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours} ساعة ${mins} دقيقة`;
    }
    return `${mins} دقيقة`;
  };

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | إدارة الرحلات</title>
      </Helmet>

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="font-heading text-2xl font-bold text-foreground">إدارة الرحلات</h1>
          <p className="text-muted-foreground mt-1">متابعة وإدارة الرحلات مع تفاصيل كاملة</p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Route className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{trips.length}</p>
                <p className="text-xs text-muted-foreground">إجمالي الرحلات</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <PlayCircle className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{trips.filter(t => t.status === 'in_progress').length}</p>
                <p className="text-xs text-muted-foreground">رحلات جارية</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <CheckCircle className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{trips.filter(t => t.status === 'completed').length}</p>
                <p className="text-xs text-muted-foreground">رحلات مكتملة</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/10 rounded-lg">
                <MapPin className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {Math.round(trips.reduce((acc, t) => acc + (t.total_distance_km || 0), 0))}
                </p>
                <p className="text-xs text-muted-foreground">كم إجمالي</p>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl border border-border overflow-hidden"
        >
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">السائق</TableHead>
                  <TableHead className="text-right">الحافلة</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">المدة</TableHead>
                  <TableHead className="text-right">المسافة</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">التفاصيل</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trips.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12">
                      <Route className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                      <p className="text-muted-foreground">لا توجد رحلات</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  trips.map((trip) => (
                    <TableRow key={trip.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10 border-2 border-border">
                            {trip.driver_photo_url ? (
                              <AvatarImage src={trip.driver_photo_url} alt={trip.driver_name} />
                            ) : null}
                            <AvatarFallback className="bg-primary/10">
                              <User className="w-5 h-5 text-primary" />
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{trip.driver_name || '-'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Bus className="w-4 h-4 text-muted-foreground" />
                          <span>{trip.bus_plate || '-'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{getTripType(trip.trip_type)}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(trip.created_at)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {calculateDuration(trip.start_time, trip.end_time)}
                      </TableCell>
                      <TableCell>
                        {trip.total_distance_km ? (
                          <span className="font-medium">{trip.total_distance_km} كم</span>
                        ) : '-'}
                      </TableCell>
                      <TableCell>{getStatusBadge(trip.status)}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedTrip(trip)}
                          className="h-8 w-8"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </motion.div>
      </div>

      {/* Trip Details Dialog */}
      <Dialog open={!!selectedTrip} onOpenChange={() => setSelectedTrip(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Route className="w-5 h-5 text-primary" />
              تفاصيل الرحلة
            </DialogTitle>
          </DialogHeader>

          {selectedTrip && (
            <div className="space-y-6 mt-4">
              {/* Driver Info */}
              <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-xl">
                <Avatar className="w-16 h-16 border-2 border-primary">
                  {selectedTrip.driver_photo_url ? (
                    <AvatarImage src={selectedTrip.driver_photo_url} alt={selectedTrip.driver_name} />
                  ) : null}
                  <AvatarFallback className="bg-primary/10 text-lg">
                    <User className="w-8 h-8 text-primary" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-bold text-lg">{selectedTrip.driver_name || 'سائق'}</p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Bus className="w-4 h-4" />
                    <span>{selectedTrip.bus_plate || '-'}</span>
                  </div>
                </div>
              </div>

              {/* Trip Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/30 rounded-xl p-4 text-center">
                  <MapPin className="w-6 h-6 mx-auto text-primary mb-2" />
                  <p className="text-xl font-bold">{selectedTrip.total_distance_km || 0} كم</p>
                  <p className="text-xs text-muted-foreground">المسافة الكلية</p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4 text-center">
                  <Clock className="w-6 h-6 mx-auto text-primary mb-2" />
                  <p className="text-xl font-bold">{calculateDuration(selectedTrip.start_time, selectedTrip.end_time)}</p>
                  <p className="text-xs text-muted-foreground">المدة</p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4 text-center">
                  <Gauge className="w-6 h-6 mx-auto text-amber-500 mb-2" />
                  <p className="text-xl font-bold">{selectedTrip.avg_speed_kmh || 0} كم/س</p>
                  <p className="text-xs text-muted-foreground">متوسط السرعة</p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4 text-center">
                  <Gauge className="w-6 h-6 mx-auto text-destructive mb-2" />
                  <p className="text-xl font-bold">{selectedTrip.max_speed_kmh || 0} كم/س</p>
                  <p className="text-xs text-muted-foreground">أعلى سرعة</p>
                </div>
              </div>

              {/* Route Map for Completed Trips */}
              {selectedTrip.status === 'completed' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Map className="w-4 h-4 text-primary" />
                    <span>مسار الرحلة</span>
                  </div>
                  <TripRouteMap tripId={selectedTrip.id} />
                </div>
              )}

              {/* Additional Info */}
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="text-muted-foreground">عدد التوقفات</span>
                  <div className="flex items-center gap-2">
                    <StopCircle className="w-4 h-4 text-amber-500" />
                    <span className="font-medium">{selectedTrip.total_stops || 0}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="text-muted-foreground">نوع الرحلة</span>
                  <Badge variant="outline">{getTripType(selectedTrip.trip_type)}</Badge>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="text-muted-foreground">وقت البدء</span>
                  <span className="font-medium">{formatTime(selectedTrip.start_time)}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="text-muted-foreground">وقت الانتهاء</span>
                  <span className="font-medium">{formatTime(selectedTrip.end_time)}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-muted-foreground">الحالة</span>
                  {getStatusBadge(selectedTrip.status)}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
