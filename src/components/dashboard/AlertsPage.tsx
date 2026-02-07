import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, AlertTriangle, MapPin, ShieldAlert, Clock, CheckCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface AlertData {
  id: string;
  alert_type: string;
  message: string;
  severity: string | null;
  is_read: boolean | null;
  created_at: string | null;
}

export const AlertsPage = () => {
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAlerts(data || []);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await supabase
        .from('alerts')
        .update({ is_read: true })
        .eq('id', id);
      
      fetchAlerts();
    } catch (error) {
      console.error('Error marking alert as read:', error);
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'route_deviation':
        return <MapPin className="w-5 h-5" />;
      case 'face_verification_failed':
        return <ShieldAlert className="w-5 h-5" />;
      case 'emergency':
        return <AlertTriangle className="w-5 h-5" />;
      case 'delay':
        return <Clock className="w-5 h-5" />;
      default:
        return <Bell className="w-5 h-5" />;
    }
  };

  const getSeverityColor = (severity: string | null) => {
    switch (severity) {
      case 'critical':
        return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'high':
        return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'medium':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      default:
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
    }
  };

  const getAlertTypeLabel = (type: string) => {
    switch (type) {
      case 'route_deviation':
        return 'انحراف عن المسار';
      case 'face_verification_failed':
        return 'فشل التحقق';
      case 'emergency':
        return 'طوارئ';
      case 'delay':
        return 'تأخير';
      case 'geofence_exit':
        return 'خروج من النطاق';
      default:
        return 'تنبيه';
    }
  };

  const formatTime = (time: string | null) => {
    if (!time) return '';
    const date = new Date(time);
    return date.toLocaleString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    });
  };

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | التنبيهات</title>
      </Helmet>

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="font-heading text-2xl font-bold text-foreground">التنبيهات</h1>
          <p className="text-muted-foreground mt-1">جميع التنبيهات والإشعارات</p>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : alerts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-2xl border border-border p-12 text-center"
          >
            <Bell className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-heading text-xl font-bold text-foreground mb-2">لا توجد تنبيهات</h3>
            <p className="text-muted-foreground">سيظهر هنا أي تنبيهات جديدة</p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert, index) => (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`bg-card rounded-2xl border p-6 transition-all ${
                  alert.is_read ? 'border-border opacity-60' : 'border-primary/30 shadow-lg'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl ${getSeverityColor(alert.severity)}`}>
                      {getAlertIcon(alert.alert_type)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline">{getAlertTypeLabel(alert.alert_type)}</Badge>
                        {!alert.is_read && (
                          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                        )}
                      </div>
                      <p className="font-medium text-foreground mb-1">{alert.message}</p>
                      <p className="text-sm text-muted-foreground">{formatTime(alert.created_at)}</p>
                    </div>
                  </div>
                  {!alert.is_read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markAsRead(alert.id)}
                      className="gap-1"
                    >
                      <CheckCircle className="w-4 h-4" />
                      قراءة
                    </Button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};