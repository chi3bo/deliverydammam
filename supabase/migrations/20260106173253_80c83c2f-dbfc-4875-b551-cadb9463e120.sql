-- Create table for storing biometric credentials (WebAuthn)
CREATE TABLE public.driver_biometrics (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
    credential_id TEXT NOT NULL UNIQUE,
    public_key TEXT NOT NULL,
    credential_type TEXT NOT NULL DEFAULT 'webauthn',
    device_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    last_used_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.driver_biometrics ENABLE ROW LEVEL SECURITY;

-- Policies for driver_biometrics
CREATE POLICY "Drivers can view their own biometrics"
ON public.driver_biometrics
FOR SELECT
USING (
    driver_id IN (SELECT id FROM public.drivers WHERE user_id = auth.uid())
);

CREATE POLICY "Drivers can insert their own biometrics"
ON public.driver_biometrics
FOR INSERT
WITH CHECK (
    driver_id IN (SELECT id FROM public.drivers WHERE user_id = auth.uid())
);

CREATE POLICY "Drivers can delete their own biometrics"
ON public.driver_biometrics
FOR DELETE
USING (
    driver_id IN (SELECT id FROM public.drivers WHERE user_id = auth.uid())
);

-- Admins can manage all biometrics
CREATE POLICY "Admins can manage all biometrics"
ON public.driver_biometrics
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Add biometric_registered column to drivers table
ALTER TABLE public.drivers ADD COLUMN IF NOT EXISTS biometric_registered BOOLEAN DEFAULT false;
ALTER TABLE public.drivers ADD COLUMN IF NOT EXISTS face_registered BOOLEAN DEFAULT false;