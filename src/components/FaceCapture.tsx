import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, RefreshCw, Check, X, Loader2, ScanFace, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FaceCaptureProps {
  onCapture: (imageBlob: Blob, previewUrl: string) => void;
  onCancel?: () => void;
  capturedPreview?: string | null;
  onClear?: () => void;
}

const FaceCapture = ({ onCapture, onCancel, capturedPreview, onClear }: FaceCaptureProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);

  const startCamera = useCallback(async () => {
    setError(null);
    setIsCapturing(true);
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
      setIsCapturing(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCapturing(false);
    setIsCameraReady(false);
    setFaceDetected(false);
    setCountdown(null);
  }, [stream]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  // Simulate face detection (in production, use a real face detection API)
  useEffect(() => {
    if (!isCameraReady) return;

    const checkForFace = setInterval(() => {
      // In production, you would use a face detection library here
      // For now, we'll simulate it by assuming face is detected after 1.5 seconds
      setFaceDetected(true);
    }, 1500);

    return () => clearInterval(checkForFace);
  }, [isCameraReady]);

  const capturePhoto = useCallback(() => {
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

            canvas.toBlob((blob) => {
              if (blob) {
                const previewUrl = canvas.toDataURL("image/jpeg", 0.9);
                onCapture(blob, previewUrl);
                stopCamera();
              }
            }, "image/jpeg", 0.9);
          }
          
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  }, [isCameraReady, onCapture, stopCamera]);

  if (capturedPreview) {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-primary shadow-lg">
          <img 
            src={capturedPreview} 
            alt="صورة الوجه" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
            <Check className="w-12 h-12 text-primary-foreground" />
          </div>
        </div>
        <p className="text-sm text-primary font-medium">تم التقاط صورة الوجه ✓</p>
        {onClear && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClear}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            إعادة الالتقاط
          </Button>
        )}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 p-4">
        <div className="w-24 h-24 rounded-full bg-destructive/10 flex items-center justify-center">
          <AlertCircle className="w-10 h-10 text-destructive" />
        </div>
        <p className="text-sm text-destructive text-center">{error}</p>
        <Button type="button" variant="outline" size="sm" onClick={startCamera}>
          حاول مرة أخرى
        </Button>
      </div>
    );
  }

  if (!isCapturing) {
    return (
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={startCamera}
          className="w-28 h-28 rounded-full border-2 border-dashed border-primary/50 flex items-center justify-center overflow-hidden hover:border-primary hover:bg-primary/5 transition-all group"
        >
          <div className="text-center">
            <ScanFace className="w-10 h-10 text-muted-foreground group-hover:text-primary mx-auto transition-colors" />
            <span className="text-xs text-muted-foreground group-hover:text-primary mt-1 block transition-colors">
              التقاط الوجه
            </span>
          </div>
        </button>
        <p className="text-xs text-muted-foreground">اضغط لفتح الكاميرا والتقاط صورة وجهك</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-48 h-48 rounded-full overflow-hidden border-4 border-primary/30 shadow-lg">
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
              stroke={faceDetected ? "hsl(var(--primary))" : "white"}
              strokeWidth="2"
              strokeDasharray={faceDetected ? "0" : "5 5"}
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
        ) : faceDetected ? (
          <p className="text-sm text-primary font-medium">تم اكتشاف الوجه ✓</p>
        ) : (
          <p className="text-sm text-muted-foreground">ضع وجهك داخل الإطار</p>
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
            onCancel?.();
          }}
          className="gap-2"
        >
          <X className="w-4 h-4" />
          إلغاء
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={capturePhoto}
          disabled={!isCameraReady || !faceDetected || countdown !== null}
          className="gap-2"
        >
          <Camera className="w-4 h-4" />
          التقاط
        </Button>
      </div>

      {/* Hidden Canvas for Capture */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default FaceCapture;
