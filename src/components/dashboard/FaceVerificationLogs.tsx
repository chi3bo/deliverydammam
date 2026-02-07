import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle 
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  ScanFace, CheckCircle, XCircle, Clock, Loader2, 
  ChevronLeft, Monitor, Smartphone, User
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface VerificationLog {
  id: string;
  driver_id: string;
  verified_at: string;
  success: boolean;
  confidence: number | null;
  reason: string | null;
  ip_address: string | null;
  user_agent: string | null;
}

interface DriverInfo {
  id: string;
  license_number: string;
  photo_url: string | null;
  profile_name?: string;
}

interface FaceVerificationLogsProps {
  driverId: string;
  driverName: string;
  driverPhoto?: string | null;
  onClose: () => void;
}

export const FaceVerificationLogs = ({ 
  driverId, 
  driverName, 
  driverPhoto,
  onClose 
}: FaceVerificationLogsProps) => {
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, [driverId]);

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase
        .from("face_verification_logs")
        .select("*")
        .eq("driver_id", driverId)
        .order("verified_at", { ascending: false });

      if (error) throw error;
      setLogs(data || []);
    } catch (error) {
      console.error("Error fetching verification logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const getDeviceIcon = (userAgent: string | null) => {
    if (!userAgent) return <Monitor className="w-4 h-4" />;
    const isMobile = /mobile|android|iphone|ipad/i.test(userAgent);
    return isMobile ? <Smartphone className="w-4 h-4" /> : <Monitor className="w-4 h-4" />;
  };

  const getDeviceName = (userAgent: string | null) => {
    if (!userAgent) return "غير معروف";
    if (/iphone/i.test(userAgent)) return "iPhone";
    if (/ipad/i.test(userAgent)) return "iPad";
    if (/android/i.test(userAgent)) return "Android";
    if (/mac/i.test(userAgent)) return "Mac";
    if (/windows/i.test(userAgent)) return "Windows";
    if (/linux/i.test(userAgent)) return "Linux";
    return "متصفح";
  };

  const successCount = logs.filter(l => l.success).length;
  const failCount = logs.filter(l => !l.success).length;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Avatar className="w-10 h-10 border-2 border-border">
              {driverPhoto ? (
                <AvatarImage src={driverPhoto} alt={driverName} />
              ) : null}
              <AvatarFallback className="bg-primary/10">
                <User className="w-5 h-5 text-primary" />
              </AvatarFallback>
            </Avatar>
            <div>
              <span>سجل التحقق من الوجه</span>
              <p className="text-sm font-normal text-muted-foreground">{driverName}</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div className="bg-muted/50 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{logs.length}</p>
            <p className="text-sm text-muted-foreground">إجمالي المحاولات</p>
          </div>
          <div className="bg-emerald-500/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-emerald-500">{successCount}</p>
            <p className="text-sm text-muted-foreground">ناجحة</p>
          </div>
          <div className="bg-destructive/10 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-destructive">{failCount}</p>
            <p className="text-sm text-muted-foreground">فاشلة</p>
          </div>
        </div>

        <ScrollArea className="h-[400px] mt-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12">
              <ScanFace className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">لا توجد سجلات تحقق</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">التاريخ والوقت</TableHead>
                  <TableHead className="text-right">النتيجة</TableHead>
                  <TableHead className="text-right">نسبة الثقة</TableHead>
                  <TableHead className="text-right">السبب</TableHead>
                  <TableHead className="text-right">الجهاز</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {logs.map((log, index) => (
                    <motion.tr
                      key={log.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="border-b transition-colors hover:bg-muted/50"
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <p className="text-sm font-medium">
                              {format(new Date(log.verified_at), "dd MMM yyyy", { locale: ar })}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(log.verified_at), "hh:mm:ss a", { locale: ar })}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {log.success ? (
                          <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 gap-1">
                            <CheckCircle className="w-3 h-3" />
                            ناجح
                          </Badge>
                        ) : (
                          <Badge className="bg-destructive/10 text-destructive border-destructive/20 gap-1">
                            <XCircle className="w-3 h-3" />
                            فاشل
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all ${
                                (log.confidence || 0) >= 70 
                                  ? "bg-emerald-500" 
                                  : (log.confidence || 0) >= 50 
                                    ? "bg-amber-500" 
                                    : "bg-destructive"
                              }`}
                              style={{ width: `${log.confidence || 0}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">{log.confidence || 0}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-muted-foreground max-w-[200px] truncate" title={log.reason || ""}>
                          {log.reason || "-"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          {getDeviceIcon(log.user_agent)}
                          <span className="text-sm">{getDeviceName(log.user_agent)}</span>
                        </div>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          )}
        </ScrollArea>

        <div className="flex justify-end mt-4">
          <Button variant="outline" onClick={onClose} className="gap-2">
            <ChevronLeft className="w-4 h-4" />
            إغلاق
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
