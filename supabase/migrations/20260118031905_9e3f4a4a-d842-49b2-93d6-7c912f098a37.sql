-- Add additional trip details columns
ALTER TABLE public.trips 
ADD COLUMN IF NOT EXISTS total_distance_km NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS avg_speed_kmh NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS max_speed_kmh NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_stops INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS driver_photo_url TEXT;

-- Add speed to buses table for real-time display
ALTER TABLE public.buses
ADD COLUMN IF NOT EXISTS current_speed NUMERIC DEFAULT 0;