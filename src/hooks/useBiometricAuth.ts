import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface BiometricCredential {
  id: string;
  rawId: ArrayBuffer;
  response: AuthenticatorAttestationResponse | AuthenticatorAssertionResponse;
  type: 'public-key';
}

interface DeviceInfo {
  deviceModel: string;
  deviceOS: string;
  deviceBrowser: string;
  deviceUUID: string;
}

// Parse device info from userAgent
const getDeviceInfo = (): DeviceInfo => {
  const ua = navigator.userAgent;
  let deviceModel = 'Unknown';
  let deviceOS = 'Unknown';
  let deviceBrowser = 'Unknown';
  
  // Detect OS
  if (/iPhone/.test(ua)) {
    deviceOS = 'iOS';
    const match = ua.match(/iPhone OS (\d+_\d+)/);
    if (match) deviceOS = `iOS ${match[1].replace('_', '.')}`;
  } else if (/iPad/.test(ua)) {
    deviceOS = 'iPadOS';
  } else if (/Android/.test(ua)) {
    deviceOS = 'Android';
    const match = ua.match(/Android (\d+\.?\d*)/);
    if (match) deviceOS = `Android ${match[1]}`;
  } else if (/Windows/.test(ua)) {
    deviceOS = 'Windows';
  } else if (/Mac OS/.test(ua)) {
    deviceOS = 'macOS';
  } else if (/Linux/.test(ua)) {
    deviceOS = 'Linux';
  }

  // Detect Device Model
  if (/iPhone/.test(ua)) {
    deviceModel = 'iPhone';
  } else if (/iPad/.test(ua)) {
    deviceModel = 'iPad';
  } else if (/Android/.test(ua)) {
    // Try to extract device model from Android UA
    const match = ua.match(/\(Linux;[^)]*;\s*([^;)]+)\s*Build/);
    if (match) {
      deviceModel = match[1].trim();
    } else {
      deviceModel = 'Android Device';
    }
  } else if (/Macintosh/.test(ua)) {
    deviceModel = 'Mac';
  } else if (/Windows/.test(ua)) {
    deviceModel = 'Windows PC';
  } else {
    deviceModel = 'Desktop';
  }

  // Detect Browser
  if (/Chrome/.test(ua) && !/Edg/.test(ua)) {
    const match = ua.match(/Chrome\/(\d+)/);
    deviceBrowser = match ? `Chrome ${match[1]}` : 'Chrome';
  } else if (/Safari/.test(ua) && !/Chrome/.test(ua)) {
    const match = ua.match(/Version\/(\d+)/);
    deviceBrowser = match ? `Safari ${match[1]}` : 'Safari';
  } else if (/Firefox/.test(ua)) {
    const match = ua.match(/Firefox\/(\d+)/);
    deviceBrowser = match ? `Firefox ${match[1]}` : 'Firefox';
  } else if (/Edg/.test(ua)) {
    const match = ua.match(/Edg\/(\d+)/);
    deviceBrowser = match ? `Edge ${match[1]}` : 'Edge';
  }

  // Generate a unique device UUID based on available info
  const deviceUUID = generateDeviceUUID();

  return { deviceModel, deviceOS, deviceBrowser, deviceUUID };
};

// Generate a pseudo-unique device identifier
const generateDeviceUUID = (): string => {
  // Try to get or create a persistent device ID from localStorage
  const storageKey = 'device_uuid';
  let deviceId = localStorage.getItem(storageKey);
  
  if (!deviceId) {
    // Generate a new UUID
    deviceId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
    localStorage.setItem(storageKey, deviceId);
  }
  
  return deviceId;
};

export const useBiometricAuth = () => {
  const [isSupported, setIsSupported] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(false);

  // Check if WebAuthn is supported
  const checkSupport = useCallback(() => {
    const supported = typeof window !== 'undefined' && 
      window.PublicKeyCredential !== undefined &&
      typeof window.PublicKeyCredential === 'function';
    setIsSupported(supported);
    return supported;
  }, []);

  // Convert ArrayBuffer to Base64
  const bufferToBase64 = (buffer: ArrayBuffer): string => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  // Convert Base64 to ArrayBuffer
  const base64ToBuffer = (base64: string): ArrayBuffer => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  };

  // Register biometric credential
  const registerBiometric = useCallback(async (userId: string, driverId: string) => {
    if (!checkSupport()) {
      toast({
        title: "غير مدعوم",
        description: "المصادقة البيومترية غير مدعومة في هذا المتصفح",
        variant: "destructive"
      });
      return false;
    }

    setIsLoading(true);
    try {
      // Get device info
      const deviceInfo = getDeviceInfo();

      // Generate challenge
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
        challenge,
        rp: {
          name: "بورصة الدمام للنقل المدرسي",
          id: window.location.hostname
        },
        user: {
          id: new TextEncoder().encode(userId),
          name: `driver-${driverId}`,
          displayName: "سائق"
        },
        pubKeyCredParams: [
          { alg: -7, type: "public-key" },  // ES256
          { alg: -257, type: "public-key" } // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
          residentKey: "preferred"
        },
        timeout: 60000,
        attestation: "none"
      };

      const credential = await navigator.credentials.create({
        publicKey: publicKeyCredentialCreationOptions
      }) as PublicKeyCredential;

      if (!credential) {
        throw new Error("فشل في إنشاء بيانات الاعتماد");
      }

      const attestationResponse = credential.response as AuthenticatorAttestationResponse;
      
      // Store credential in database with device info
      const { error } = await supabase.from('driver_biometrics').insert({
        driver_id: driverId,
        credential_id: bufferToBase64(credential.rawId),
        public_key: bufferToBase64(attestationResponse.getPublicKey() || new ArrayBuffer(0)),
        credential_type: 'webauthn',
        device_name: deviceInfo.deviceModel,
        device_model: deviceInfo.deviceModel,
        device_os: deviceInfo.deviceOS,
        device_browser: deviceInfo.deviceBrowser,
        device_uuid: deviceInfo.deviceUUID
      });

      if (error) throw error;

      // Update driver record
      await supabase.from('drivers')
        .update({ biometric_registered: true })
        .eq('id', driverId);

      toast({
        title: "تم التسجيل بنجاح",
        description: `تم تسجيل البصمة من جهاز ${deviceInfo.deviceModel} (${deviceInfo.deviceOS})`
      });

      return true;
    } catch (error: any) {
      console.error('Biometric registration error:', error);
      toast({
        title: "فشل التسجيل",
        description: error.message || "حدث خطأ أثناء تسجيل البصمة",
        variant: "destructive"
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [checkSupport]);

  // Authenticate with biometric
  const authenticateBiometric = useCallback(async (driverId: string) => {
    if (!checkSupport()) {
      toast({
        title: "غير مدعوم",
        description: "المصادقة البيومترية غير مدعومة في هذا المتصفح",
        variant: "destructive"
      });
      return false;
    }

    setIsLoading(true);
    try {
      // Get stored credentials
      const { data: credentials, error: fetchError } = await supabase
        .from('driver_biometrics')
        .select('credential_id')
        .eq('driver_id', driverId);

      if (fetchError) throw fetchError;
      if (!credentials || credentials.length === 0) {
        throw new Error("لم يتم تسجيل أي بصمة");
      }

      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
        challenge,
        allowCredentials: credentials.map(cred => ({
          id: base64ToBuffer(cred.credential_id),
          type: 'public-key' as const,
          transports: ['internal'] as AuthenticatorTransport[]
        })),
        userVerification: "required",
        timeout: 60000
      };

      const assertion = await navigator.credentials.get({
        publicKey: publicKeyCredentialRequestOptions
      }) as PublicKeyCredential;

      if (!assertion) {
        throw new Error("فشل التحقق");
      }

      // Update last used
      await supabase.from('driver_biometrics')
        .update({ last_used_at: new Date().toISOString() })
        .eq('credential_id', bufferToBase64(assertion.rawId));

      // Update driver verification
      await supabase.from('drivers')
        .update({ 
          face_verified: true,
          last_verification: new Date().toISOString()
        })
        .eq('id', driverId);

      toast({
        title: "تم التحقق بنجاح",
        description: "مرحباً بك، تم التحقق من هويتك"
      });

      return true;
    } catch (error: any) {
      console.error('Biometric auth error:', error);
      toast({
        title: "فشل التحقق",
        description: error.message || "حدث خطأ أثناء التحقق",
        variant: "destructive"
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [checkSupport]);

  // Get current device info (for display purposes)
  const getCurrentDeviceInfo = useCallback(() => {
    return getDeviceInfo();
  }, []);

  return {
    isSupported,
    isLoading,
    checkSupport,
    registerBiometric,
    authenticateBiometric,
    getCurrentDeviceInfo
  };
};
