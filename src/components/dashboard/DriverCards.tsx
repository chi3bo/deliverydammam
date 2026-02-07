import { motion } from "framer-motion";
import { User, Phone, CheckCircle, AlertCircle, ChevronLeft, MoreVertical, Loader2, Bus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Driver {
  id: string;
  name: string;
  phone: string | null;
  status: string | null;
  approvalStatus: string | null;
  busPlate: string | null;
  photoUrl: string | null;
}

export const DriverCards = () => {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDrivers = async () => {
      try {
        const { data: driversData, error } = await supabase
          .from('drivers')
          .select(`
            id,
            phone,
            status,
            approval_status,
            photo_url,
            user_id,
            buses:bus_id (plate_number)
          `)
          .eq('approval_status', 'approved')
          .order('created_at', { ascending: false })
          .limit(4);

        if (error) throw error;

        // Fetch profile names
        const userIds = driversData?.map(d => d.user_id).filter(Boolean) || [];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);

        const driversWithNames = (driversData || []).map(driver => {
          const profile = profiles?.find(p => p.id === driver.user_id);
          const busInfo = driver.buses as { plate_number: string } | null;
          return {
            id: driver.id,
            name: profile?.full_name || 'سائق',
            phone: driver.phone,
            status: driver.status,
            approvalStatus: driver.approval_status,
            busPlate: busInfo?.plate_number || null,
            photoUrl: driver.photo_url
          };
        });

        setDrivers(driversWithNames);
      } catch (error) {
        console.error('Error fetching drivers:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDrivers();
  }, []);

  const activeCount = drivers.filter(d => d.status === 'active').length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.6 }}
      className="bg-card rounded-xl shadow-card overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-success/10 rounded-lg">
            <User className="w-5 h-5 text-success" />
          </div>
          <div>
            <h3 className="font-bold">السائقين</h3>
            <p className="text-muted-foreground text-xs">
              {loading ? 'جاري التحميل...' : `${activeCount} سائقين نشطين`}
            </p>
          </div>
        </div>
        <button className="flex items-center gap-1 text-primary text-sm font-medium hover:underline">
          <span>عرض الكل</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Drivers Grid */}
      <div className="p-4">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : drivers.length === 0 ? (
          <div className="text-center p-8">
            <User className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">لا يوجد سائقين معتمدين</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {drivers.map((driver, index) => (
              <motion.div
                key={driver.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + index * 0.1 }}
                className="p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition-all group cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      {driver.photoUrl ? (
                        <img 
                          src={driver.photoUrl} 
                          alt={driver.name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
                          {driver.name.charAt(0)}
                        </div>
                      )}
                      {driver.status === "active" && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute -bottom-1 -left-1 w-5 h-5 bg-success rounded-full flex items-center justify-center border-2 border-card"
                        >
                          <CheckCircle className="w-3 h-3 text-success-foreground" />
                        </motion.div>
                      )}
                      {driver.status === "inactive" && (
                        <div className="absolute -bottom-1 -left-1 w-5 h-5 bg-muted rounded-full flex items-center justify-center border-2 border-card">
                          <AlertCircle className="w-3 h-3 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">{driver.name}</h4>
                      {driver.phone && (
                        <div className="flex items-center gap-2 mt-1">
                          <Phone className="w-3 h-3 text-muted-foreground" />
                          <span className="text-muted-foreground text-xs" dir="ltr">{driver.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <button className="p-1.5 hover:bg-muted rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                    <MoreVertical className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border/50">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs">
                    <Bus className="w-4 h-4" />
                    <span>{driver.busPlate || 'غير معين'}</span>
                  </div>
                  <span className={cn(
                    "badge-status text-xs",
                    driver.status === "active" ? "badge-success" : "badge-warning"
                  )}>
                    {driver.status === "active" ? "نشط" : "غير نشط"}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};
