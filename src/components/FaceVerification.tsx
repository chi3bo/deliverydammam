import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Check, X, Loader2, ScanFace, AlertCircle, ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface FaceVerificationProps {
  registeredPhotoUrl: string;
  driverId?: string;
  onVerified: () => void;
  onCancel: () => void;
}

type VerificationStatus = 'idle' | 'capturing' | 'verifying' | 'success' | 'failed';

const FaceVerification = ({ registeredPhotoUrl, driverId, onVerified, onCancel }: FaceVerificationProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<VerificationStatus>('idle');
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [verificationResult, setVerificationResult] = useState<{ confidence: number; reason: string } | null>(null);

  const startCamera = useCallback(async () => {
    setError(null);
    setStatus('capturing');
    setIsCameraReady(false);

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      setStream(mediaStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setIsCameraReady(true);
        };
      }
    } catch (err) {
      console.error("Camera error:", err);
      setError("لا يمكن الوصول للكاميرا. تأكد من إعطاء الإذن للكاميرا.");
      setStatus('idle');
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraReady(false);
    setCountdown(null);
  }, [stream]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const captureAndVerify = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isCameraReady) return;

    // Start countdown
    setCountdown(3);
    
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(countdownInterval);
          
          // Capture the photo
          const video = videoRef.current!;
          const canvas = canvasRef.current!;
          const context = canvas.getContext("2d");

          if (context) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            
            // Mirror the image for selfie view
            context.translate(canvas.width, 0);
            context.scale(-1, 1);
            context.drawImage(video, 0, 0);

            const capturedBase64 = canvas.toDataURL("image/jpeg", 0.9);
            
            // Stop camera and start verification
            stopCamera();
            verifyFace(capturedBase64);
          }
          
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  }, [isCameraReady, stopCamera]);

  const verifyFace = async (capturedPhotoBase64: string) => {
    setStatus('verifying');

    try {
      const { data, error } = await supabase.functions.invoke('verify-face', {
        body: {
          registeredPhotoUrl,
          capturedPhotoBase64,
          driverId
        }
      });

      if (error) throw error;

      setVerificationResult({
        confidence: data.confidence || 0,
        reason: data.reason || ""
      });

      if (data.match) {
        setStatus('success');
        toast({
          title: "تم التحقق بنجاح ✓",
          description: `نسبة التطابق: ${data.confidence}%`,
        });
        
        // Wait a moment before calling onVerified
        setTimeout(() => {
          onVerified();
        }, 1500);
      } else {
        setStatus('failed');
        toast({
          title: "فشل التحقق",
          description: data.reason || "الوجه لا يتطابق مع الصورة المسجلة",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      console.error("Verification error:", err);
      setStatus('failed');
      
      let errorMessage = "حدث خطأ أثناء التحقق";
      if (err.message?.includes("429") || err.message?.includes("rate limit")) {
        errorMessage = "تم تجاوز حد الطلبات، حاول مرة أخرى لاحقاً";
      } else if (err.message?.includes("402")) {
        errorMessage = "رصيد غير كافي للخدمة";
      }
      
      toast({
        title: "خطأ في التحقق",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const retry = () => {
    setStatus('idle');
    setVerificationResult(null);
    setError(null);
  };

  // Render based on status
  if (status === 'success') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-4 p-6"
      >
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 0.5 }}
          className="w-24 h-24 rounded-full bg-emerald-500/20 flex items-center justify-center"
        >
          <ShieldCheck className="w-12 h-12 text-emerald-500" />
        </motion.div>
        <h3 className="text-xl font-bold text-emerald-500">تم التحقق بنجاح</h3>
        <p className="text-muted-foreground text-center">
          نسبة التطابق: {verificationResult?.confidence}%
        </p>
      </motion.div>
    );
  }

  if (status === 'failed') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-4 p-6"
      >
        <div className="w-24 h-24 rounded-full bg-destructive/20 flex items-center justify-center">
          <X className="w-12 h-12 text-destructive" />
        </div>
        <h3 className="text-xl font-bold text-destructive">فشل التحقق</h3>
        <p className="text-muted-foreground text-center text-sm">
          {verificationResult?.reason || "الوجه لا يتطابق مع الصورة المسجلة"}
        </p>
        <div className="flex gap-3 mt-4">
          <Button variant="outline" onClick={onCancel}>
            إلغاء
          </Button>
          <Button onClick={retry} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            إعادة المحاولة
          </Button>
        </div>
      </motion.div>
    );
  }

  if (status === 'verifying') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center gap-4 p-6"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center"
        >
          <ScanFace className="w-12 h-12 text-primary" />
        </motion.div>
        <h3 className="text-lg font-bold">جاري التحقق من الوجه...</h3>
        <p className="text-muted-foreground text-sm">يرجى الانتظار</p>
      </motion.div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 p-6">
        <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center">
          <AlertCircle className="w-10 h-10 text-destructive" />
        </div>
        <p className="text-sm text-destructive text-center">{error}</p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={onCancel}>إلغاء</Button>
          <Button onClick={startCamera}>حاول مرة أخرى</Button>
        </div>
      </div>
    );
  }

  if (status === 'idle') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center gap-4 p-6"
      >
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
          <ScanFace className="w-10 h-10 text-primary" />
        </div>
        <h3 className="text-lg font-bold">التحقق من الهوية</h3>
        <p className="text-muted-foreground text-sm text-center">
          يجب التقاط صورة وجهك للتحقق من هويتك قبل بدء الرحلة
        </p>
        <div className="flex gap-3 mt-4">
          <Button variant="outline" onClick={onCancel}>إلغاء</Button>
          <Button onClick={startCamera} className="gap-2">
            <Camera className="w-4 h-4" />
            فتح الكاميرا
          </Button>
        </div>
      </motion.div>
    );
  }

  // Capturing mode
  return (
    <div className="flex flex-col items-center gap-4 p-4">
      <div className="relative w-56 h-56 rounded-full overflow-hidden border-4 border-primary/30 shadow-lg">
        {/* Video Feed */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1]"
        />
        
        {/* Face Guide Overlay */}
        <div className="absolute inset-0 pointer-events-none">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <ellipse
              cx="50"
              cy="50"
              rx="35"
              ry="45"
              fill="none"
              stroke={isCameraReady ? "hsl(var(--primary))" : "white"}
              strokeWidth="2"
              strokeDasharray={isCameraReady ? "0" : "5 5"}
              className="transition-all duration-300"
            />
          </svg>
        </div>

        {/* Countdown Overlay */}
        <AnimatePresence>
          {countdown !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              className="absolute inset-0 bg-black/50 flex items-center justify-center"
            >
              <motion.span
                key={countdown}
                initial={{ scale: 1.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                className="text-5xl font-bold text-white"
              >
                {countdown}
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading Overlay */}
        {!isCameraReady && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          </div>
        )}
      </div>

      {/* Status Text */}
      <div className="text-center">
        {!isCameraReady ? (
          <p className="text-sm text-muted-foreground">جاري تشغيل الكاميرا...</p>
        ) : (
          <p className="text-sm text-primary font-medium">ضع وجهك داخل الإطار</p>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            stopCamera();
            setStatus('idle');
          }}
          className="gap-2"
        >
          <X className="w-4 h-4" />
          إلغاء
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={captureAndVerify}
          disabled={!isCameraReady || countdown !== null}
          className="gap-2"
        >
          <Camera className="w-4 h-4" />
          التقاط والتحقق
        </Button>
      </div>

      {/* Hidden Canvas for Capture */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default FaceVerification;
