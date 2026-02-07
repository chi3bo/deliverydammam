-- Create storage bucket for driver photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('driver-photos', 'driver-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Policy: Anyone can view driver photos
CREATE POLICY "Anyone can view driver photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'driver-photos');

-- Policy: Users can upload their own driver photo
CREATE POLICY "Users can upload their own driver photo"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'driver-photos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can update their own driver photo
CREATE POLICY "Users can update their own driver photo"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'driver-photos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can delete their own driver photo
CREATE POLICY "Users can delete their own driver photo"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'driver-photos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Add approval status column to drivers table
ALTER TABLE public.drivers 
ADD COLUMN IF NOT EXISTS approval_status text DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected'));

-- Add route tracking table for trips
CREATE TABLE IF NOT EXISTS public.trip_route_points (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id uuid REFERENCES public.trips(id) ON DELETE CASCADE NOT NULL,
  lat numeric NOT NULL,
  lng numeric NOT NULL,
  speed numeric DEFAULT 0,
  heading numeric DEFAULT 0,
  recorded_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on trip_route_points
ALTER TABLE public.trip_route_points ENABLE ROW LEVEL SECURITY;

-- Admins can manage all route points
CREATE POLICY "Admins can manage all route points"
ON public.trip_route_points
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Drivers can insert their own route points
CREATE POLICY "Drivers can insert their route points"
ON public.trip_route_points
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM trips t
    JOIN drivers d ON t.driver_id = d.id
    WHERE t.id = trip_id AND d.user_id = auth.uid()
  )
);

-- Users can view relevant route points
CREATE POLICY "Users can view relevant route points"
ON public.trip_route_points
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM trips t
    JOIN drivers d ON t.driver_id = d.id
    WHERE t.id = trip_id AND d.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM trips t
    JOIN schools s ON t.school_id = s.id
    WHERE t.id = trip_id AND s.manager_id = auth.uid()
  )
);

-- Update user_roles table: Remove the policy that allows users to insert any role
DROP POLICY IF EXISTS "Users can insert their own role" ON public.user_roles;

-- Only allow users to insert driver role for themselves (not admin or school_manager)
CREATE POLICY "Users can only insert driver role for themselves"
ON public.user_roles
FOR INSERT
WITH CHECK (
  auth.uid() = user_id 
  AND role = 'driver'::app_role
);

-- Add policy for drivers to update their own driver record (for photo upload)
CREATE POLICY "Drivers can update their own driver record"
ON public.drivers
FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());