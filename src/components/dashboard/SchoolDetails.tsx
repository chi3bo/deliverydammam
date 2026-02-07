import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  School, Bus, UserCheck, Route, X, MapPin, Phone, Mail, 
  User, Loader2, CheckCircle, Clock, PlayCircle, ScanFace,
  Calendar, Gauge, ArrowRight
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface SchoolDetailsProps {
  schoolId: string;
  schoolName: string;
  onClose: () => void;
}

interface DriverData {
  id: string;
  license_number: string;
  phone: string | null;
  status: string | null;
  photo_url: string | null;
  face_registered: boolean | null;
  profile_name?: string;
  bus_plate?: string;
}

interface BusData {
  id: string;
  plate_number: string;
  model: string | null;
  capacity: number | null;
  status: string | null;
  driver_name?: string;
}

interface TripData {
  id: string;
  trip_type: string | null;
  status: string | null;
  start_time: string | null;
  end_time: string | null;
  total_distance_km: number | null;
  avg_speed_kmh: number | null;
  driver_name?: string;
  bus_plate?: string;
  created_at: string | null;
}

interface SchoolInfo {
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  manager_name?: string;
}

export const SchoolDetails = ({ schoolId, schoolName, onClose }: SchoolDetailsProps) => {
  const [loading, setLoading] = useState(true);
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  const [drivers, setDrivers] = useState<DriverData[]>([]);
  const [buses, setBuses] = useState<BusData[]>([]);
  const [trips, setTrips] = useState<TripData[]>([]);

  useEffect(() => {
    fetchSchoolData();
  }, [schoolId]);

  const fetchSchoolData = async () => {
    try {
      // Fetch school info with manager
      const { data: school } = await supabase
        .from('schools')
        .select('name, address, phone, email, manager_id')
        .eq('id', schoolId)
        .single();

      let managerName: string | undefined;
      if (school?.manager_id) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', school.manager_id)
          .single();
        managerName = profile?.full_name;
      }

      setSchoolInfo({
        ...school!,
        manager_name: managerName
      });

      // Fetch drivers
      const { data: driversData } = await supabase
        .from('drivers')
        .select('id, license_number, phone, status, photo_url, face_registered, user_id, bus_id')
        .eq('school_id', schoolId);

      // Fetch buses for this school
      const { data: busesData } = await supabase
        .from('buses')
        .select('id, plate_number, model, capacity, status, driver_id')
        .eq('school_id', schoolId);

      // Fetch trips for this school
      const { data: tripsData } = await supabase
        .from('trips')
        .select('id, trip_type, status, start_time, end_time, total_distance_km, avg_speed_kmh, driver_id, bus_id, created_at')
        .eq('school_id', schoolId)
        .order('created_at', { ascending: false })
        .limit(50);

      // Enrich drivers with profile names and bus info
      const enrichedDrivers = await Promise.all(
        (driversData || []).map(async (driver) => {
          let profile_name: string | undefined;
          if (driver.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('id', driver.user_id)
              .maybeSingle();
            profile_name = profile?.full_name;
          }
          const bus = busesData?.find(b => b.driver_id === driver.id);
          return {
            ...driver,
            profile_name,
            bus_plate: bus?.plate_number
          };
        })
      );

      // Enrich buses with driver names
      const driverUserIds = driversData?.map(d => d.user_id).filter(Boolean) || [];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', driverUserIds);

      const enrichedBuses = (busesData || []).map(bus => {
        const driver = driversData?.find(d => d.id === bus.driver_id);
        const profile = profiles?.find(p => p.id === driver?.user_id);
        return {
          ...bus,
          driver_name: profile?.full_name
        };
      });

      // Enrich trips
      const enrichedTrips = (tripsData || []).map(trip => {
        const bus = busesData?.find(b => b.id === trip.bus_id);
        const driver = driversData?.find(d => d.id === trip.driver_id);
        const profile = profiles?.find(p => p.id === driver?.user_id);
        return {
          ...trip,
          driver_name: profile?.full_name,
          bus_plate: bus?.plate_number
        };
      });

      setDrivers(enrichedDrivers);
      setBuses(enrichedBuses);
      setTrips(enrichedTrips);
    } catch (error) {
      console.error('Error fetching school data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string | null, type: 'driver' | 'bus' | 'trip') => {
    if (type === 'trip') {
      switch (status) {
        case 'completed':
          return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 gap-1"><CheckCircle className="w-3 h-3" />مكتملة</Badge>;
        case 'in_progress':
          return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 gap-1"><PlayCircle className="w-3 h-3" />جارية</Badge>;
        default:
          return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 gap-1"><Clock className="w-3 h-3" />قيد الانتظار</Badge>;
      }
    }
    
    switch (status) {
      case 'active':
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">نشط</Badge>;
      case 'inactive':
        return <Badge className="bg-muted text-muted-foreground">غير نشط</Badge>;
      default:
        return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20">غير محدد</Badge>;
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return format(new Date(date), 'dd MMM yyyy', { locale: ar });
  };

  const formatTime = (time: string | null) => {
    if (!time) return '-';
    return format(new Date(time), 'hh:mm a', { locale: ar });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <School className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">{schoolInfo?.name}</h2>
            {schoolInfo?.manager_name && (
              <p className="text-muted-foreground flex items-center gap-2 mt-1">
                <User className="w-4 h-4" />
                مدير المدرسة: {schoolInfo.manager_name}
              </p>
            )}
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* School Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {schoolInfo?.address && (
          <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-xl">
            <MapPin className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">العنوان</p>
              <p className="font-medium">{schoolInfo.address}</p>
            </div>
          </div>
        )}
        {schoolInfo?.phone && (
          <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-xl">
            <Phone className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">الهاتف</p>
              <p className="font-medium" dir="ltr">{schoolInfo.phone}</p>
            </div>
          </div>
        )}
        {schoolInfo?.email && (
          <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-xl">
            <Mail className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">البريد الإلكتروني</p>
              <p className="font-medium" dir="ltr">{schoolInfo.email}</p>
            </div>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card rounded-xl border p-4 text-center">
          <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-blue-500/10 flex items-center justify-center">
            <UserCheck className="w-6 h-6 text-blue-500" />
          </div>
          <p className="text-2xl font-bold">{drivers.length}</p>
          <p className="text-xs text-muted-foreground">سائق</p>
        </div>
        <div className="bg-card rounded-xl border p-4 text-center">
          <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-amber-500/10 flex items-center justify-center">
            <Bus className="w-6 h-6 text-amber-500" />
          </div>
          <p className="text-2xl font-bold">{buses.length}</p>
          <p className="text-xs text-muted-foreground">حافلة</p>
        </div>
        <div className="bg-card rounded-xl border p-4 text-center">
          <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <Route className="w-6 h-6 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold">{trips.length}</p>
          <p className="text-xs text-muted-foreground">رحلة</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="drivers" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="drivers" className="gap-2">
            <UserCheck className="w-4 h-4" />
            السائقين
          </TabsTrigger>
          <TabsTrigger value="buses" className="gap-2">
            <Bus className="w-4 h-4" />
            الحافلات
          </TabsTrigger>
          <TabsTrigger value="trips" className="gap-2">
            <Route className="w-4 h-4" />
            الرحلات
          </TabsTrigger>
        </TabsList>

        {/* Drivers Tab */}
        <TabsContent value="drivers" className="mt-4">
          <ScrollArea className="h-[300px]">
            {drivers.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <UserCheck className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>لا يوجد سائقين مسجلين لهذه المدرسة</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">السائق</TableHead>
                    <TableHead className="text-right">رقم الرخصة</TableHead>
                    <TableHead className="text-right">الحافلة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drivers.map((driver) => (
                    <TableRow key={driver.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10 border-2 border-border">
                            {driver.photo_url ? (
                              <AvatarImage src={driver.photo_url} />
                            ) : null}
                            <AvatarFallback className="bg-primary/10">
                              <UserCheck className="w-5 h-5 text-primary" />
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{driver.profile_name || 'سائق'}</p>
                            {driver.face_registered && (
                              <span className="text-xs text-emerald-500 flex items-center gap-1">
                                <ScanFace className="w-3 h-3" />
                                وجه مسجل
                              </span>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell dir="ltr" className="text-muted-foreground">{driver.license_number}</TableCell>
                      <TableCell>
                        {driver.bus_plate ? (
                          <Badge variant="outline" className="gap-1">
                            <Bus className="w-3 h-3" />
                            {driver.bus_plate}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(driver.status, 'driver')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </ScrollArea>
        </TabsContent>

        {/* Buses Tab */}
        <TabsContent value="buses" className="mt-4">
          <ScrollArea className="h-[300px]">
            {buses.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Bus className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>لا توجد حافلات مسجلة لهذه المدرسة</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">رقم اللوحة</TableHead>
                    <TableHead className="text-right">الموديل</TableHead>
                    <TableHead className="text-right">السعة</TableHead>
                    <TableHead className="text-right">السائق</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {buses.map((bus) => (
                    <TableRow key={bus.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Bus className="w-4 h-4 text-primary" />
                          <span className="font-medium">{bus.plate_number}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{bus.model || '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{bus.capacity || '-'} راكب</TableCell>
                      <TableCell>
                        {bus.driver_name ? (
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {bus.driver_name}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">غير معين</span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(bus.status, 'bus')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </ScrollArea>
        </TabsContent>

        {/* Trips Tab */}
        <TabsContent value="trips" className="mt-4">
          <ScrollArea className="h-[300px]">
            {trips.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Route className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>لا توجد رحلات مسجلة لهذه المدرسة</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">السائق</TableHead>
                    <TableHead className="text-right">الحافلة</TableHead>
                    <TableHead className="text-right">المسافة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trips.map((trip) => (
                    <TableRow key={trip.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span>{formatDate(trip.created_at)}</span>
                        </div>
                      </TableCell>
                      <TableCell>{trip.driver_name || '-'}</TableCell>
                      <TableCell>
                        {trip.bus_plate ? (
                          <Badge variant="outline" className="gap-1">
                            <Bus className="w-3 h-3" />
                            {trip.bus_plate}
                          </Badge>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        {trip.total_distance_km ? (
                          <span className="flex items-center gap-1">
                            <Gauge className="w-3 h-3 text-muted-foreground" />
                            {trip.total_distance_km} كم
                          </span>
                        ) : '-'}
                      </TableCell>
                      <TableCell>{getStatusBadge(trip.status, 'trip')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};
