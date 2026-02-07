-- Create face verification logs table
CREATE TABLE public.face_verification_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  verified_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  success BOOLEAN NOT NULL,
  confidence NUMERIC(5,2),
  reason TEXT,
  ip_address TEXT,
  user_agent TEXT
);

-- Enable RLS
ALTER TABLE public.face_verification_logs ENABLE ROW LEVEL SECURITY;

-- Admin can view all logs
CREATE POLICY "Admins can view all face verification logs"
ON public.face_verification_logs
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Edge function can insert logs (using service role)
CREATE POLICY "Service role can insert logs"
ON public.face_verification_logs
FOR INSERT
WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX idx_face_verification_logs_driver_id ON public.face_verification_logs(driver_id);
CREATE INDEX idx_face_verification_logs_verified_at ON public.face_verification_logs(verified_at DESC);