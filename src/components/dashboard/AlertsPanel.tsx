import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle, Clock, XCircle, ChevronLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Alert {
  id: string;
  alert_type: string;
  message: string;
  severity: string | null;
  is_read: boolean | null;
  created_at: string | null;
}

const getAlertIcon = (type: string, severity: string | null) => {
  if (severity === 'error' || type === 'emergency') return XCircle;
  if (severity === 'warning' || type === 'deviation') return AlertTriangle;
  if (type === 'trip_complete' || type === 'success') return CheckCircle;
  return Clock;
};

const getAlertColor = (severity: string | null, type: string) => {
  if (severity === 'error' || type === 'emergency') {
    return "text-destructive bg-destructive/10 border-destructive/20";
  }
  if (severity === 'warning' || type === 'deviation') {
    return "text-warning bg-warning/10 border-warning/20";
  }
  if (type === 'trip_complete' || type === 'success') {
    return "text-success bg-success/10 border-success/20";
  }
  return "text-primary bg-primary/10 border-primary/20";
};

const formatTimeAgo = (dateStr: string | null) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) return 'الآن';
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  const diffDays = Math.floor(diffHours / 24);
  return `منذ ${diffDays} يوم`;
};

interface AlertsPanelProps {
  schoolId?: string;
}

export const AlertsPanel = ({ schoolId }: AlertsPanelProps) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        let query = supabase
          .from('alerts')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10);

        if (schoolId) {
          query = query.eq('school_id', schoolId);
        }

        const { data, error } = await query;

        if (error) throw error;
        setAlerts(data || []);
      } catch (error) {
        console.error('Error fetching alerts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('alerts-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'alerts'
      }, () => {
        fetchAlerts();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [schoolId]);

  const unreadCount = alerts.filter(a => !a.is_read).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className="bg-card rounded-xl shadow-card overflow-hidden h-full"
    >
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-warning/10 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-warning" />
          </div>
          <div>
            <h3 className="font-bold">التنبيهات الأخيرة</h3>
            <p className="text-muted-foreground text-xs">
              {loading ? 'جاري التحميل...' : `${unreadCount} تنبيهات جديدة`}
            </p>
          </div>
        </div>
        <button className="flex items-center gap-1 text-primary text-sm font-medium hover:underline">
          <span>عرض الكل</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Alerts List */}
      <div className="divide-y divide-border max-h-96 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : alerts.length === 0 ? (
          <div className="text-center p-8">
            <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">لا توجد تنبيهات</p>
          </div>
        ) : (
          <AnimatePresence>
            {alerts.map((alert, index) => {
              const Icon = getAlertIcon(alert.alert_type, alert.severity);
              const colorClass = getAlertColor(alert.severity, alert.alert_type);

              return (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + index * 0.05 }}
                  className="p-4 hover:bg-muted/30 transition-colors cursor-pointer group"
                >
                  <div className="flex items-start gap-3">
                    <div className={cn("p-2 rounded-lg border", colorClass)}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-sm truncate">{alert.alert_type}</h4>
                        {!alert.is_read && (
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="w-2 h-2 bg-destructive rounded-full flex-shrink-0"
                          />
                        )}
                      </div>
                      <p className="text-muted-foreground text-xs mt-1 line-clamp-2">{alert.message}</p>
                      <p className="text-muted-foreground/60 text-xs mt-2">{formatTimeAgo(alert.created_at)}</p>
                    </div>
                    <ChevronLeft className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </motion.div>
  );
};
