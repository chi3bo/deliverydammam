-- Add device info columns to driver_biometrics
ALTER TABLE public.driver_biometrics 
ADD COLUMN device_model TEXT,
ADD COLUMN device_os TEXT,
ADD COLUMN device_browser TEXT,
ADD COLUMN device_uuid TEXT;