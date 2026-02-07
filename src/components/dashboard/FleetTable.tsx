import { motion } from "framer-motion";
import { Bus, Eye, Edit, Trash2, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

interface BusData {
  id: string;
  plateNumber: string;
  model: string | null;
  driver: string | null;
  school: string | null;
  status: string | null;
}

export const FleetTable = () => {
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const [buses, setBuses] = useState<BusData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBuses = async () => {
      try {
        const { data: busesData, error } = await supabase
          .from('buses')
          .select('id, plate_number, model, status, school_id')
          .order('created_at', { ascending: false })
          .limit(5);

        if (error) throw error;

        // Fetch drivers for these buses
        const busIds = busesData?.map(b => b.id) || [];
        const { data: driversData } = await supabase
          .from('drivers')
          .select('bus_id, user_id')
          .in('bus_id', busIds);

        // Fetch profile names
        const userIds = driversData?.map(d => d.user_id).filter(Boolean) || [];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);

        // Fetch school names
        const schoolIds = busesData?.map(b => b.school_id).filter(Boolean) || [];
        const { data: schools } = await supabase
          .from('schools')
          .select('id, name')
          .in('id', schoolIds);

        const busesWithDetails = (busesData || []).map(bus => {
          const driver = driversData?.find(d => d.bus_id === bus.id);
          const profile = driver ? profiles?.find(p => p.id === driver.user_id) : null;
          const school = bus.school_id ? schools?.find(s => s.id === bus.school_id) : null;

          return {
            id: bus.id,
            plateNumber: bus.plate_number,
            model: bus.model,
            driver: profile?.full_name || null,
            school: school?.name || null,
            status: bus.status
          };
        });

        setBuses(busesWithDetails);
      } catch (error) {
        console.error('Error fetching buses:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBuses();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="bg-card rounded-xl shadow-card overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Bus className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-bold">إدارة الأسطول</h3>
            <p className="text-muted-foreground text-xs">
              {loading ? 'جاري التحميل...' : `${buses.length} حافلات مسجلة`}
            </p>
          </div>
        </div>
        <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
          + إضافة حافلة
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : buses.length === 0 ? (
          <div className="text-center p-12">
            <Bus className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">لا توجد حافلات</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-muted/50">
                <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground">الحافلة</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground">الموديل</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground">السائق</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground">المدرسة</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground">الحالة</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {buses.map((bus, index) => (
                <motion.tr
                  key={bus.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + index * 0.05 }}
                  onMouseEnter={() => setHoveredRow(bus.id)}
                  onMouseLeave={() => setHoveredRow(null)}
                  className={cn(
                    "border-b border-border last:border-0 transition-colors",
                    hoveredRow === bus.id && "bg-muted/30"
                  )}
                >
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <Bus className="w-5 h-5 text-primary" />
                      </div>
                      <span className="font-medium" dir="ltr">{bus.plateNumber}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-sm text-muted-foreground">{bus.model || '-'}</td>
                  <td className="py-4 px-4 text-sm">{bus.driver || '-'}</td>
                  <td className="py-4 px-4 text-sm">{bus.school || '-'}</td>
                  <td className="py-4 px-4">
                    <span className={cn(
                      "badge-status",
                      bus.status === "active" && "badge-success",
                      bus.status === "maintenance" && "badge-warning",
                      bus.status === "inactive" && "badge-danger"
                    )}>
                      {bus.status === "active" && "نشط"}
                      {bus.status === "maintenance" && "صيانة"}
                      {(!bus.status || bus.status === "inactive") && "متوقف"}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-1">
                      <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                        <Eye className="w-4 h-4 text-muted-foreground" />
                      </button>
                      <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                        <Edit className="w-4 h-4 text-muted-foreground" />
                      </button>
                      <button className="p-2 hover:bg-destructive/10 rounded-lg transition-colors group">
                        <Trash2 className="w-4 h-4 text-muted-foreground group-hover:text-destructive" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </motion.div>
  );
};
