import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { 
  MapPin, CheckCircle, AlertTriangle, Route, Clock, 
  Navigation, Phone, Bus, User, Shield, ShieldCheck, Play, 
  Pause, MapPinned, Bell, Fingerprint, ScanFace, Loader2, Camera
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { toast } from "@/hooks/use-toast";
import { useBiometricAuth } from "@/hooks/useBiometricAuth";
import { supabase } from "@/integrations/supabase/client";
import FaceVerification from "@/components/FaceVerification";
import FaceCapture from "@/components/FaceCapture";

interface DriverInfo {
  name: string;
  phone: string;
  bus: string;
  busId: string | null;
  school: string;
  licenseNumber: string;
}

interface TripStop {
  id: string;
  name: string;
  time: string;
  students: number;
  status: "completed" | "current" | "pending";
}

interface TripInfo {
  id: string | null;
  type: string;
  school: string;
  bus: string;
  totalStudents: number;
  stops: TripStop[];
}

export const DriverDashboard = () => {
  const [verificationStatus, setVerificationStatus] = useState<'pending' | 'verifying' | 'success' | 'failed'>('pending');
  const [endVerificationStatus, setEndVerificationStatus] = useState<'idle' | 'verifying' | 'failed'>('idle');
  const [tripStatus, setTripStatus] = useState<'not_started' | 'in_progress' | 'paused' | 'completed'>('not_started');
  const [currentStopIndex, setCurrentStopIndex] = useState(0);
  const [gpsActive, setGpsActive] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [driverId, setDriverId] = useState<string | null>(null);
  const [biometricRegistered, setBiometricRegistered] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTripId, setCurrentTripId] = useState<string | null>(null);
  const [showFaceVerification, setShowFaceVerification] = useState(false);
  const [showFaceRegistration, setShowFaceRegistration] = useState(false);
  const [registeredPhotoUrl, setRegisteredPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [pendingEndTrip, setPendingEndTrip] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  
  const [driverInfo, setDriverInfo] = useState<DriverInfo>({
    name: "",
    phone: "",
    bus: "",
    busId: null,
    school: "",
    licenseNumber: ""
  });
  const [currentTrip, setCurrentTrip] = useState<TripInfo>({
    id: null,
    type: "صباحي",
    school: "",
    bus: "",
    totalStudents: 0,
    stops: []
  });

  const { isSupported, isLoading, registerBiometric, authenticateBiometric } = useBiometricAuth();

  // Check GPS permission
  const checkGpsPermission = async (): Promise<boolean> => {
    console.log('🔍 GPS: Checking permission...');
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        console.log('🚫 GPS: Not supported');
        resolve(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        () => {
          console.log('✅ GPS: Permission granted');
          resolve(true);
        },
        (error) => {
          console.log('🚫 GPS: Permission denied or error:', error.message);
          resolve(false);
        },
        { timeout: 10000 }
      );
    });
  };

  // Get driver info on mount
  useEffect(() => {
    const fetchDriverInfo = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setUserId(session.user.id);
          
          // Fetch user profile for name
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name, phone')
            .eq('id', session.user.id)
            .single();
          
          // Fetch driver info
          const { data: driver } = await supabase
            .from('drivers')
            .select(`
              id, 
              biometric_registered, 
              license_number, 
              phone,
              bus_id,
              school_id,
              photo_url,
              face_registered,
              buses:bus_id (id, plate_number, model),
              schools:school_id (name)
            `)
            .eq('user_id', session.user.id)
            .single();
          
          if (driver) {
            setDriverId(driver.id);
            setBiometricRegistered(driver.biometric_registered || false);
            setRegisteredPhotoUrl(driver.photo_url || null);
            localStorage.setItem('driver_id', driver.id);
            
            const busInfo = driver.buses as { id: string; plate_number: string; model: string } | null;
            const schoolInfo = driver.schools as { name: string } | null;
            
            setDriverInfo({
              name: profile?.full_name || 'سائق',
              phone: driver.phone || profile?.phone || '',
              bus: busInfo?.plate_number || 'غير معين',
              busId: busInfo?.id || null,
              school: schoolInfo?.name || 'غير معين',
              licenseNumber: driver.license_number || ''
            });

            // Check for existing active trip
            const { data: activeTrip } = await supabase
              .from('trips')
              .select('id, status')
              .eq('driver_id', driver.id)
              .eq('status', 'in_progress')
              .single();

            if (activeTrip) {
              setCurrentTripId(activeTrip.id);
              setTripStatus('in_progress');
              setVerificationStatus('success');
            }
          } else {
            // Driver record doesn't exist, show profile info only
            setDriverInfo({
              name: profile?.full_name || 'سائق',
              phone: profile?.phone || '',
              bus: 'غير معين',
              busId: null,
              school: 'غير معين',
              licenseNumber: ''
            });
          }
        }
      } catch (error) {
        console.error('Error fetching driver info:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDriverInfo();
  }, []);

  // Real GPS tracking and route recording
  useEffect(() => {
    if (tripStatus !== 'in_progress' || !driverId || !currentTripId) return;

    const saveRoutePoint = async (position: GeolocationPosition) => {
      const { latitude, longitude, speed, heading } = position.coords;
      setLastUpdate(new Date());
      setGpsActive(true);
      
      try {
        // Convert speed from m/s to km/h
        const speedKmh = speed ? Math.round(speed * 3.6) : 0;
        
        // Update bus location and speed
        if (driverInfo.busId) {
          await supabase
            .from('buses')
            .update({
              current_lat: latitude,
              current_lng: longitude,
              current_speed: speedKmh,
              status: 'active',
              updated_at: new Date().toISOString()
            })
            .eq('id', driverInfo.busId);
        }

        // Save route point to trip_route_points
        await supabase
          .from('trip_route_points')
          .insert({
            trip_id: currentTripId,
            lat: latitude,
            lng: longitude,
            speed: speed || null,
            heading: heading || null,
            recorded_at: new Date().toISOString()
          });

        console.log('Route point saved:', latitude, longitude);
      } catch (err) {
        console.error('Error saving route point:', err);
      }
    };

    const handleError = (error: GeolocationPositionError) => {
      console.error('Geolocation error:', error.message);
      setGpsActive(false);
      let errorMsg = 'حدث خطأ في تحديد الموقع';
      if (error.code === 1) {
        errorMsg = 'يرجى السماح بالوصول للموقع في المتصفح';
      } else if (error.code === 2) {
        errorMsg = 'لا يمكن تحديد الموقع حالياً';
      } else if (error.code === 3) {
        errorMsg = 'انتهت مهلة تحديد الموقع';
      }
      toast({
        title: "خطأ في تحديد الموقع",
        description: errorMsg,
        variant: "destructive",
      });
    };

    if (navigator.geolocation) {
      toast({
        title: "جاري تفعيل التتبع...",
        description: "يرجى السماح بالوصول للموقع",
      });

      // Get initial position
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          saveRoutePoint(pos);
          toast({
            title: "تم تفعيل تتبع الموقع",
            description: "يتم الآن تسجيل خط السير",
          });
        },
        handleError,
        { enableHighAccuracy: true, timeout: 15000 }
      );

      // Watch position continuously - save every update
      watchIdRef.current = navigator.geolocation.watchPosition(
        saveRoutePoint,
        handleError,
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
      );

      return () => {
        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
      };
    } else {
      toast({
        title: "المتصفح لا يدعم الموقع",
        description: "يرجى استخدام متصفح حديث يدعم GPS",
        variant: "destructive",
      });
    }
  }, [tripStatus, driverId, currentTripId, driverInfo.busId]);

  const handleBiometricVerification = async () => {
    if (!driverId) return;
    
    setVerificationStatus('verifying');
    
    if (!biometricRegistered) {
      const success = await registerBiometric(userId!, driverId);
      if (success) {
        setBiometricRegistered(true);
        setVerificationStatus('success');
        toast({
          title: "تم التسجيل بنجاح",
          description: "تم تسجيل البصمة البيومترية، يمكنك الآن بدء الرحلة",
        });
      } else {
        setVerificationStatus('failed');
      }
    } else {
      const success = await authenticateBiometric(driverId);
      if (success) {
        setVerificationStatus('success');
        toast({
          title: "تم التحقق بنجاح",
          description: "يمكنك الآن بدء الرحلة",
        });
      } else {
        setVerificationStatus('failed');
      }
    }
  };

  const handleVerification = () => {
    if (isSupported && driverId) {
      handleBiometricVerification();
    } else if (registeredPhotoUrl) {
      // Use face verification
      setShowFaceVerification(true);
    } else {
      // No face photo registered - show registration form
      setShowFaceRegistration(true);
    }
  };

  const handleBiometricVerificationForEnd = async () => {
    if (!driverId) return false;

    setEndVerificationStatus('verifying');

    try {
      if (!biometricRegistered) {
        const success = await registerBiometric(userId!, driverId);
        if (success) {
          setBiometricRegistered(true);
          setEndVerificationStatus('idle');
          toast({
            title: "تم التسجيل بنجاح",
            description: "تم تسجيل البصمة البيومترية",
          });
          return true;
        }
        setEndVerificationStatus('failed');
        return false;
      }

      const success = await authenticateBiometric(driverId);
      if (success) {
        setEndVerificationStatus('idle');
        toast({
          title: "تم التحقق بنجاح",
          description: "جاري إنهاء الرحلة...",
        });
        return true;
      }

      setEndVerificationStatus('failed');
      return false;
    } catch (e) {
      setEndVerificationStatus('failed');
      return false;
    }
  };

  const handleRequestEndTrip = async () => {
    if (!currentTripId) return;

    // Always require verification before ending the trip
    if (isSupported) {
      const ok = await handleBiometricVerificationForEnd();
      if (ok) {
        await handleEndTrip();
      } else {
        toast({
          title: "فشل التحقق",
          description: "لم يتم إنهاء الرحلة",
          variant: "destructive",
        });
      }
      return;
    }

    if (!registeredPhotoUrl) {
      toast({
        title: "يتطلب تسجيل الوجه",
        description: "يرجى تسجيل صورة الوجه أولاً ثم المحاولة مرة أخرى",
        variant: "destructive",
      });
      setShowFaceRegistration(true);
      return;
    }

    setPendingEndTrip(true);
    setShowFaceVerification(true);
  };

  const handleFaceVerificationSuccess = async () => {
    setShowFaceVerification(false);
    setVerificationStatus('success');
    
    // Update driver's face_verified status
    if (driverId) {
      await supabase
        .from('drivers')
        .update({ 
          face_verified: true,
          last_verification: new Date().toISOString()
        })
        .eq('id', driverId);
    }

    if (pendingEndTrip) {
      setPendingEndTrip(false);
      await handleEndTrip();
    }
  };

  const handleFaceVerificationCancel = () => {
    setShowFaceVerification(false);
    setPendingEndTrip(false);
  };

  const handleFaceRegistrationCapture = async (blob: Blob, previewUrl: string) => {
    if (!driverId || !userId) return;

    setUploadingPhoto(true);
    try {
      // Upload to Supabase Storage
      const fileName = `${userId}/${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('driver-photos')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
          upsert: true
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('driver-photos')
        .getPublicUrl(fileName);

      // Update driver record
      const { error: updateError } = await supabase
        .from('drivers')
        .update({ 
          photo_url: publicUrl,
          face_registered: true
        })
        .eq('id', driverId);

      if (updateError) throw updateError;

      setRegisteredPhotoUrl(publicUrl);
      setShowFaceRegistration(false);
      
      toast({
        title: "تم تسجيل الوجه بنجاح ✓",
        description: "الآن يمكنك التحقق من هويتك باستخدام وجهك",
      });

      // Automatically start face verification
      setTimeout(() => {
        setShowFaceVerification(true);
      }, 500);

    } catch (err: any) {
      console.error("Upload error:", err);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء حفظ الصورة",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleFaceRegistrationCancel = () => {
    setShowFaceRegistration(false);
  };

  const handleStartTrip = async () => {
    if (!driverId) {
      toast({
        title: "خطأ",
        description: "لم يتم العثور على بيانات السائق",
        variant: "destructive",
      });
      return;
    }

    if (!driverInfo.busId) {
      toast({
        title: "لا توجد حافلة مخصصة",
        description: "يرجى التواصل مع الإدارة لربط حافلة بحسابك",
        variant: "destructive",
      });
      return;
    }

    // Check GPS permission first
    console.log('🚀 handleStartTrip: Checking GPS permission...');
    const gpsAllowed = await checkGpsPermission();
    
    if (!gpsAllowed) {
      console.log('🚫 handleStartTrip: GPS not allowed, showing message');
      toast({
        title: "يجب السماح بالوصول للموقع",
        description: "يرجى السماح بالوصول للموقع ثم المحاولة مرة أخرى",
        variant: "destructive",
      });
      return;
    }

    console.log('✅ handleStartTrip: GPS allowed, starting trip...');
    try {
      // Create new trip in database with driver photo
      const { data: trip, error } = await supabase
        .from('trips')
        .insert({
          driver_id: driverId,
          bus_id: driverInfo.busId,
          trip_type: 'morning',
          status: 'in_progress',
          start_time: new Date().toISOString(),
          driver_photo_url: registeredPhotoUrl
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentTripId(trip.id);
      setTripStatus('in_progress');
      
      // Update driver status
      await supabase
        .from('drivers')
        .update({ status: 'active' })
        .eq('id', driverId);

      toast({
        title: "بدأت الرحلة",
        description: "حظاً موفقاً! يتم الآن تسجيل خط السير",
      });
    } catch (error: any) {
      console.error('❌ Error starting trip:', error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء بدء الرحلة",
        variant: "destructive",
      });
    }
  };

  const handlePauseTrip = async () => {
    const newStatus = tripStatus === 'paused' ? 'in_progress' : 'paused';
    setTripStatus(newStatus);

    if (newStatus === 'paused' && watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setGpsActive(false);
    }

    toast({
      title: newStatus === 'paused' ? "تم إيقاف الرحلة مؤقتاً" : "تم استئناف الرحلة",
    });
  };

  const handleEndTrip = async () => {
    if (!currentTripId) return;

    try {
      // Fetch route points to calculate trip stats
      const { data: routePoints } = await supabase
        .from('trip_route_points')
        .select('lat, lng, speed, recorded_at')
        .eq('trip_id', currentTripId)
        .order('recorded_at', { ascending: true });

      let totalDistance = 0;
      let maxSpeed = 0;
      let totalSpeed = 0;
      let speedCount = 0;
      let totalStops = 0;
      let lastSpeed = 0;

      if (routePoints && routePoints.length > 1) {
        for (let i = 1; i < routePoints.length; i++) {
          const prev = routePoints[i - 1];
          const curr = routePoints[i];
          
          // Calculate distance using Haversine formula
          const R = 6371; // Earth's radius in km
          const dLat = (Number(curr.lat) - Number(prev.lat)) * Math.PI / 180;
          const dLng = (Number(curr.lng) - Number(prev.lng)) * Math.PI / 180;
          const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                    Math.cos(Number(prev.lat) * Math.PI / 180) * Math.cos(Number(curr.lat) * Math.PI / 180) *
                    Math.sin(dLng/2) * Math.sin(dLng/2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
          totalDistance += R * c;

          // Track speed stats (convert m/s to km/h)
          const speedKmh = (curr.speed || 0) * 3.6;
          if (speedKmh > 0) {
            totalSpeed += speedKmh;
            speedCount++;
            if (speedKmh > maxSpeed) maxSpeed = speedKmh;
          }

          // Count stops (speed dropped to near zero)
          if (lastSpeed > 5 && speedKmh < 2) {
            totalStops++;
          }
          lastSpeed = speedKmh;
        }
      }

      const avgSpeed = speedCount > 0 ? totalSpeed / speedCount : 0;

      // Update trip with calculated stats
      await supabase
        .from('trips')
        .update({
          status: 'completed',
          end_time: new Date().toISOString(),
          total_distance_km: Math.round(totalDistance * 100) / 100,
          avg_speed_kmh: Math.round(avgSpeed * 10) / 10,
          max_speed_kmh: Math.round(maxSpeed * 10) / 10,
          total_stops: totalStops
        })
        .eq('id', currentTripId);

      // Update bus status and reset speed
      if (driverInfo.busId) {
        await supabase
          .from('buses')
          .update({ status: 'inactive', current_speed: 0 })
          .eq('id', driverInfo.busId);
      }

      // Update driver status
      if (driverId) {
        await supabase
          .from('drivers')
          .update({ status: 'inactive' })
          .eq('id', driverId);

        // Get driver's school and notify school manager
        const { data: driver } = await supabase
          .from('drivers')
          .select('school_id, user_id')
          .eq('id', driverId)
          .single();

        if (driver?.school_id) {
          const { data: school } = await supabase
            .from('schools')
            .select('manager_id, name')
            .eq('id', driver.school_id)
            .single();

          if (school?.manager_id) {
            await supabase.from('notifications').insert({
              user_id: school.manager_id,
              title: '🏁 انتهاء رحلة',
              message: `اكتملت رحلة السائق "${driverInfo.name}" - المسافة: ${Math.round(totalDistance * 100) / 100} كم، المدة: ${Math.round((new Date().getTime() - new Date(routePoints[0]?.recorded_at || new Date()).getTime()) / 60000)} دقيقة`,
              type: 'info',
              data: {
                trip_id: currentTripId,
                driver_name: driverInfo.name,
                total_distance: Math.round(totalDistance * 100) / 100,
                avg_speed: Math.round(avgSpeed * 10) / 10,
                max_speed: Math.round(maxSpeed * 10) / 10
              }
            });
          }
        }
      }

      // Clear watch
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      setTripStatus('completed');
      setGpsActive(false);

      toast({
        title: "اكتملت الرحلة",
        description: "شكراً لك! تم تسجيل الرحلة بنجاح",
      });
    } catch (error) {
      console.error('Error ending trip:', error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء إنهاء الرحلة",
        variant: "destructive",
      });
    }
  };

  const handleEmergency = () => {
    toast({
      title: "تم إرسال إشارة الطوارئ",
      description: "سيتم التواصل معك قريباً",
      variant: "destructive",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>بورصة الدمام للنقل المدرسي | لوحة السائق</title>
      </Helmet>

      <div className="space-y-4">
        {/* Header Card */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-3xl border border-border p-5"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center">
              <User className="w-8 h-8 text-primary" />
            </div>
            <div className="flex-1">
              <h1 className="font-bold text-lg">مرحباً، {driverInfo.name}</h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Bus className="w-4 h-4" />
                  {driverInfo.bus}
                </span>
                {driverInfo.school !== 'غير معين' && (
                  <span className="flex items-center gap-1">
                    • {driverInfo.school}
                  </span>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Route, value: tripStatus === 'in_progress' ? 'جارية' : tripStatus === 'completed' ? 'مكتملة' : '—', label: "الرحلة" },
            { icon: Navigation, value: gpsActive ? 'نشط' : 'متوقف', label: "GPS" },
            { icon: Clock, value: lastUpdate.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }), label: "آخر تحديث" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * index }}
              className="bg-card rounded-2xl border border-border p-4 text-center"
            >
              <stat.icon className={`w-6 h-6 mx-auto mb-2 ${stat.label === 'GPS' && gpsActive ? 'text-success' : 'text-primary'}`} />
              <p className="text-lg font-bold">{stat.value}</p>
              <p className="text-[11px] text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Face Registration Modal */}
        {showFaceRegistration && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-3xl border border-border p-5"
          >
            <h2 className="font-bold text-base mb-4 flex items-center gap-2 justify-center">
              <Camera className="w-5 h-5 text-primary" />
              تسجيل الوجه
            </h2>
            <p className="text-sm text-muted-foreground text-center mb-4">
              التقط صورة لوجهك لاستخدامها في التحقق من هويتك
            </p>
            {uploadingPhoto ? (
              <div className="flex flex-col items-center gap-4 py-8">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">جاري حفظ الصورة...</p>
              </div>
            ) : (
              <FaceCapture
                onCapture={handleFaceRegistrationCapture}
                onCancel={handleFaceRegistrationCancel}
              />
            )}
          </motion.div>
        )}

        {/* Face Verification Modal */}
        {showFaceVerification && registeredPhotoUrl && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-3xl border border-border overflow-hidden"
          >
            <FaceVerification
              registeredPhotoUrl={registeredPhotoUrl}
              driverId={driverId || undefined}
              onVerified={handleFaceVerificationSuccess}
              onCancel={handleFaceVerificationCancel}
            />
          </motion.div>
        )}

        {/* Biometric Verification */}
        {verificationStatus !== 'success' && !showFaceVerification && !showFaceRegistration && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-3xl border border-border p-5"
          >
            <h2 className="font-bold text-base mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              التحقق من الهوية
              {isSupported && (
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-full">
                  بصمة مدعومة
                </span>
              )}
              {registeredPhotoUrl && !isSupported && (
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-full">
                  تحقق بالوجه
                </span>
              )}
              {!registeredPhotoUrl && !isSupported && (
                <span className="text-[10px] bg-amber-500/10 text-amber-600 px-2 py-1 rounded-full">
                  يتطلب تسجيل الوجه
                </span>
              )}
            </h2>
            
            <div className="flex flex-col items-center gap-4">
              <motion.div 
                className={`w-28 h-28 rounded-full flex items-center justify-center transition-all duration-500 ${
                  verificationStatus === 'failed' ? 'bg-destructive/10 ring-4 ring-destructive' :
                  verificationStatus === 'verifying' ? 'bg-primary/10 ring-4 ring-primary' :
                  'bg-muted ring-4 ring-muted-foreground/20'
                }`}
                animate={verificationStatus === 'verifying' ? { scale: [1, 1.05, 1] } : {}}
                transition={{ duration: 1.5, repeat: verificationStatus === 'verifying' ? Infinity : 0 }}
              >
                {verificationStatus === 'failed' ? (
                  <AlertTriangle className="w-14 h-14 text-destructive" />
                ) : verificationStatus === 'verifying' ? (
                  isLoading ? (
                    <Loader2 className="w-14 h-14 text-primary animate-spin" />
                  ) : (
                    <ScanFace className="w-14 h-14 text-primary" />
                  )
                ) : isSupported ? (
                  <Fingerprint className="w-14 h-14 text-muted-foreground" />
                ) : (
                  <ScanFace className="w-14 h-14 text-muted-foreground" />
                )}
              </motion.div>

              <p className={`text-sm font-medium text-center ${
                verificationStatus === 'failed' ? 'text-destructive' :
                verificationStatus === 'verifying' ? 'text-primary' :
                'text-muted-foreground'
              }`}>
                {verificationStatus === 'failed' ? 'فشل التحقق - حاول مرة أخرى' :
                 verificationStatus === 'verifying' ? 'جاري التحقق...' :
                 isSupported 
                   ? (biometricRegistered ? 'اضغط للتحقق بالبصمة' : 'اضغط لتسجيل البصمة')
                   : (registeredPhotoUrl ? 'اضغط للتحقق من وجهك بالذكاء الاصطناعي' : 'اضغط لتسجيل صورة وجهك أولاً')}
              </p>

              {(verificationStatus === 'pending' || verificationStatus === 'failed') && (
                <Button 
                  size="lg" 
                  onClick={handleVerification} 
                  className="gap-2 w-full h-14 text-base rounded-2xl"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isSupported ? (
                    <>
                      <Fingerprint className="w-5 h-5" />
                      {biometricRegistered ? 'التحقق بالبصمة' : 'تسجيل البصمة'}
                    </>
                  ) : (
                    <>
                      {registeredPhotoUrl ? (
                        <>
                          <ScanFace className="w-5 h-5" />
                          {verificationStatus === 'failed' ? 'إعادة المحاولة' : 'التحقق من الوجه'}
                        </>
                      ) : (
                        <>
                          <Camera className="w-5 h-5" />
                          تسجيل صورة الوجه
                        </>
                      )}
                    </>
                  )}
                </Button>
              )}
            </div>
          </motion.div>
        )}

        {/* Trip Control */}
        {verificationStatus === 'success' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-3xl border border-border p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Route className="w-5 h-5 text-primary" />
                الرحلة الحالية
              </h2>
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
                <div className={`w-2 h-2 rounded-full ${gpsActive ? 'bg-success animate-pulse' : 'bg-destructive'}`} />
                <Navigation className="w-3 h-3" />
                <span>GPS</span>
              </div>
            </div>

            {tripStatus === 'not_started' ? (
              <div className="space-y-4">
                {!driverInfo.busId && (
                  <div className="p-4 bg-warning/10 border border-warning/20 rounded-xl text-center">
                    <AlertTriangle className="w-8 h-8 mx-auto text-warning mb-2" />
                    <p className="text-sm text-warning font-medium">لا توجد حافلة مخصصة لك</p>
                    <p className="text-xs text-muted-foreground mt-1">يرجى التواصل مع الإدارة</p>
                  </div>
                )}
                <Button 
                  size="lg" 
                  className="w-full gap-2 h-14 text-lg rounded-2xl" 
                  onClick={handleStartTrip}
                  disabled={!driverInfo.busId}
                >
                  <Play className="w-6 h-6" />
                  بدء الرحلة
                </Button>
              </div>
            ) : tripStatus === 'completed' ? (
              <div className="text-center py-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", bounce: 0.5 }}
                >
                  <CheckCircle className="w-16 h-16 mx-auto text-success mb-4" />
                </motion.div>
                <h3 className="text-xl font-bold mb-2">اكتملت الرحلة بنجاح!</h3>
                <p className="text-muted-foreground text-sm">شكراً لك على جهودك</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => {
                    setTripStatus('not_started');
                    setCurrentTripId(null);
                  }}
                >
                  رحلة جديدة
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Trip Info */}
                <div className="p-4 bg-primary/5 rounded-2xl border border-primary/20">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center">
                      <MapPinned className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-primary font-medium">الرحلة جارية</p>
                      <p className="font-bold text-lg">{driverInfo.bus}</p>
                      <p className="text-xs text-muted-foreground">
                        يتم تسجيل خط السير تلقائياً
                      </p>
                    </div>
                    <div className={`w-4 h-4 rounded-full ${gpsActive ? 'bg-success animate-pulse' : 'bg-warning'}`} />
                  </div>
                </div>

                {/* GPS Status */}
                <div className="p-3 bg-muted/50 rounded-xl">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">حالة التتبع:</span>
                    <span className={gpsActive ? 'text-success font-medium' : 'text-warning'}>
                      {gpsActive ? 'نشط - يتم التسجيل' : 'متوقف'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-2">
                    <span className="text-muted-foreground">آخر تحديث:</span>
                    <span className="font-medium">{lastUpdate.toLocaleTimeString('ar-SA')}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <Button 
                    size="lg" 
                    onClick={handleRequestEndTrip}
                    className="gap-2 h-12 rounded-xl bg-success hover:bg-success/90"
                    disabled={endVerificationStatus === 'verifying'}
                  >
                    <CheckCircle className="w-5 h-5" />
                    إنهاء الرحلة
                  </Button>
                  <Button 
                    size="lg" 
                    variant="outline"
                    onClick={handlePauseTrip}
                    className="gap-2 h-12 rounded-xl"
                  >
                    {tripStatus === 'paused' ? (
                      <>
                        <Play className="w-5 h-5" />
                        استئناف
                      </>
                    ) : (
                      <>
                        <Pause className="w-5 h-5" />
                        إيقاف
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Emergency & GPS Status */}
        <div className="grid grid-cols-2 gap-3">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-card rounded-2xl border border-border p-4"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">حالة GPS</span>
              <div className={`w-3 h-3 rounded-full ${gpsActive ? 'bg-success animate-pulse' : 'bg-destructive'}`} />
            </div>
            <p className="text-[11px] text-muted-foreground">
              آخر تحديث: {lastUpdate.toLocaleTimeString('ar-SA')}
            </p>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            onClick={handleEmergency}
            className="bg-destructive/10 hover:bg-destructive/20 rounded-2xl border border-destructive/30 p-4 transition-colors text-right active:scale-95"
          >
            <div className="flex items-center justify-between mb-2">
              <Bell className="w-5 h-5 text-destructive" />
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <p className="text-sm font-bold text-destructive">طوارئ</p>
          </motion.button>
        </div>
      </div>
    </>
  );
};
