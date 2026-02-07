-- ========================================
-- 🗄️ Complete Database Schema for Supabase
-- بورصة الدمام للنقل المدرسي
-- ========================================
-- Run this in Supabase SQL Editor
-- https://supabase.com/dashboard/project/bvthjorwubfobnnpjevn/sql
-- ========================================

-- ==========================================
-- PART 1: Core Tables & Enums
-- ==========================================

-- Create app roles enum
CREATE TYPE public.app_role AS ENUM ('admin', 'school_manager', 'driver');

-- Create profiles table
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user_roles table
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    UNIQUE (user_id, role)
);

-- Create schools table
CREATE TABLE public.schools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT,
    phone TEXT,
    email TEXT,
    manager_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create buses table
CREATE TABLE public.buses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plate_number TEXT NOT NULL UNIQUE,
    model TEXT,
    capacity INTEGER DEFAULT 30,
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    driver_id UUID,
    status TEXT DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'maintenance')),
    current_lat DECIMAL(10, 8),
    current_lng DECIMAL(11, 8),
    current_speed NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create drivers table
CREATE TABLE public.drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    license_number TEXT NOT NULL,
    license_expiry DATE,
    phone TEXT,
    photo_url TEXT,
    bus_id UUID REFERENCES public.buses(id) ON DELETE SET NULL,
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'suspended')),
    face_verified BOOLEAN DEFAULT FALSE,
    last_verification TIMESTAMP WITH TIME ZONE,
    biometric_registered BOOLEAN DEFAULT false,
    face_registered BOOLEAN DEFAULT false,
    approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add foreign key for buses.driver_id after drivers table exists
ALTER TABLE public.buses ADD CONSTRAINT buses_driver_id_fkey 
    FOREIGN KEY (driver_id) REFERENCES public.drivers(id) ON DELETE SET NULL;

-- Create trips table
CREATE TABLE public.trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bus_id UUID REFERENCES public.buses(id) ON DELETE CASCADE,
    driver_id UUID REFERENCES public.drivers(id) ON DELETE CASCADE,
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    trip_type TEXT CHECK (trip_type IN ('morning', 'afternoon')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    start_time TIMESTAMP WITH TIME ZONE,
    end_time TIMESTAMP WITH TIME ZONE,
    route_data JSONB,
    total_distance_km NUMERIC DEFAULT 0,
    avg_speed_kmh NUMERIC DEFAULT 0,
    max_speed_kmh NUMERIC DEFAULT 0,
    total_stops INTEGER DEFAULT 0,
    driver_photo_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create alerts table
CREATE TABLE public.alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID REFERENCES public.trips(id) ON DELETE CASCADE,
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    alert_type TEXT NOT NULL CHECK (alert_type IN ('route_deviation', 'face_verification_failed', 'emergency', 'delay', 'geofence_exit')),
    message TEXT NOT NULL,
    severity TEXT DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create trip_stops table
CREATE TABLE public.trip_stops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID REFERENCES public.trips(id) ON DELETE CASCADE,
    stop_name TEXT NOT NULL,
    lat DECIMAL(10, 8),
    lng DECIMAL(11, 8),
    order_index INTEGER,
    arrival_time TIMESTAMP WITH TIME ZONE,
    departure_time TIMESTAMP WITH TIME ZONE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'arrived', 'departed', 'skipped'))
);

-- Create trip_route_points table
CREATE TABLE public.trip_route_points (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    trip_id UUID REFERENCES public.trips(id) ON DELETE CASCADE NOT NULL,
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    speed NUMERIC DEFAULT 0,
    heading NUMERIC DEFAULT 0,
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create driver_biometrics table
CREATE TABLE public.driver_biometrics (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
    credential_id TEXT NOT NULL UNIQUE,
    public_key TEXT NOT NULL,
    credential_type TEXT NOT NULL DEFAULT 'webauthn',
    device_name TEXT,
    device_model TEXT,
    device_os TEXT,
    device_browser TEXT,
    device_uuid TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    last_used_at TIMESTAMP WITH TIME ZONE
);

-- Create face_verification_logs table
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

-- Create pages table
CREATE TABLE public.pages (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    content TEXT,
    meta_title TEXT,
    meta_description TEXT,
    is_published BOOLEAN DEFAULT false,
    sort_order INTEGER DEFAULT 0,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create navigation_menus table
CREATE TABLE public.navigation_menus (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT 'header',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create navigation_items table
CREATE TABLE public.navigation_items (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    menu_id UUID REFERENCES public.navigation_menus(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    target TEXT DEFAULT '_self',
    icon TEXT,
    parent_id UUID REFERENCES public.navigation_items(id) ON DELETE CASCADE,
    sort_order INTEGER DEFAULT 0,
    is_visible BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create notifications table
CREATE TABLE public.notifications (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info',
    read BOOLEAN NOT NULL DEFAULT false,
    data JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ==========================================
-- PART 2: Enable RLS on all tables
-- ==========================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_stops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_route_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_biometrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.face_verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.navigation_menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.navigation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- PART 3: Functions
-- ==========================================

-- Create has_role function
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email));
  RETURN NEW;
END;
$$;

-- Create update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ==========================================
-- PART 4: Triggers
-- ==========================================

-- Trigger for new user profile creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_schools_updated_at BEFORE UPDATE ON public.schools FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_buses_updated_at BEFORE UPDATE ON public.buses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_drivers_updated_at BEFORE UPDATE ON public.drivers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_trips_updated_at BEFORE UPDATE ON public.trips FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pages_updated_at BEFORE UPDATE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_navigation_menus_updated_at BEFORE UPDATE ON public.navigation_menus FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==========================================
-- PART 5: Indexes
-- ==========================================

CREATE INDEX idx_face_verification_logs_driver_id ON public.face_verification_logs(driver_id);
CREATE INDEX idx_face_verification_logs_verified_at ON public.face_verification_logs(verified_at DESC);
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX idx_notifications_read ON public.notifications(user_id, read);

-- ==========================================
-- PART 6: RLS Policies
-- ==========================================

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- User roles policies
CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can only insert driver role for themselves" ON public.user_roles FOR INSERT WITH CHECK (auth.uid() = user_id AND role = 'driver'::app_role);

-- Schools policies
CREATE POLICY "Anyone can view approved schools" ON public.schools FOR SELECT USING (status = 'approved' OR public.has_role(auth.uid(), 'admin') OR manager_id = auth.uid());
CREATE POLICY "Admins can manage all schools" ON public.schools FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "School managers can update their school" ON public.schools FOR UPDATE USING (manager_id = auth.uid());

-- Buses policies
CREATE POLICY "School staff can view their buses" ON public.buses FOR SELECT USING (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.schools WHERE id = school_id AND manager_id = auth.uid()));
CREATE POLICY "Admins can manage all buses" ON public.buses FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Drivers can view their bus" ON public.buses FOR SELECT USING (EXISTS (SELECT 1 FROM drivers WHERE drivers.bus_id = buses.id AND drivers.user_id = auth.uid()));
CREATE POLICY "Drivers can update their bus location" ON public.buses FOR UPDATE USING (EXISTS (SELECT 1 FROM drivers WHERE drivers.bus_id = buses.id AND drivers.user_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM drivers WHERE drivers.bus_id = buses.id AND drivers.user_id = auth.uid()));
CREATE POLICY "School managers can manage their buses" ON public.buses FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = buses.school_id AND schools.manager_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = buses.school_id AND schools.manager_id = auth.uid()));

-- Drivers policies
CREATE POLICY "Drivers can view their own profile" ON public.drivers FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "School managers can view their drivers" ON public.drivers FOR SELECT USING (EXISTS (SELECT 1 FROM public.schools WHERE id = school_id AND manager_id = auth.uid()));
CREATE POLICY "Admins can manage all drivers" ON public.drivers FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can insert their own driver record" ON public.drivers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Drivers can update their own driver record" ON public.drivers FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "School managers can assign drivers to their school" ON public.drivers FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = drivers.school_id AND schools.manager_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = drivers.school_id AND schools.manager_id = auth.uid()));

-- Trips policies
CREATE POLICY "Users can view relevant trips" ON public.trips FOR SELECT USING (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.schools WHERE id = school_id AND manager_id = auth.uid()) OR EXISTS (SELECT 1 FROM public.drivers WHERE id = driver_id AND user_id = auth.uid()));
CREATE POLICY "Admins can manage all trips" ON public.trips FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "School managers can manage their trips" ON public.trips FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = trips.school_id AND schools.manager_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM schools WHERE schools.id = trips.school_id AND schools.manager_id = auth.uid()));
CREATE POLICY "Drivers can create their own trips" ON public.trips FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM drivers WHERE drivers.id = trips.driver_id AND drivers.user_id = auth.uid()));
CREATE POLICY "Drivers can update their own trips" ON public.trips FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM drivers WHERE drivers.id = trips.driver_id AND drivers.user_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM drivers WHERE drivers.id = trips.driver_id AND drivers.user_id = auth.uid()));

-- Alerts policies
CREATE POLICY "Users can view relevant alerts" ON public.alerts FOR SELECT USING (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.schools WHERE id = school_id AND manager_id = auth.uid()));
CREATE POLICY "Admins can manage all alerts" ON public.alerts FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "School managers can view their school alerts" ON public.alerts FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM schools WHERE schools.id = alerts.school_id AND schools.manager_id = auth.uid()));

-- Trip stops policies
CREATE POLICY "Users can view relevant trip stops" ON public.trip_stops FOR SELECT USING (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.schools WHERE id = t.school_id AND manager_id = auth.uid()) OR EXISTS (SELECT 1 FROM public.drivers WHERE id = t.driver_id AND user_id = auth.uid()))));

-- Trip route points policies
CREATE POLICY "Admins can manage all route points" ON public.trip_route_points FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Drivers can insert their route points" ON public.trip_route_points FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM trips t JOIN drivers d ON t.driver_id = d.id WHERE t.id = trip_id AND d.user_id = auth.uid()));
CREATE POLICY "Users can view relevant route points" ON public.trip_route_points FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role) OR EXISTS (SELECT 1 FROM trips t JOIN drivers d ON t.driver_id = d.id WHERE t.id = trip_id AND d.user_id = auth.uid()) OR EXISTS (SELECT 1 FROM trips t JOIN schools s ON t.school_id = s.id WHERE t.id = trip_id AND s.manager_id = auth.uid()));

-- Driver biometrics policies
CREATE POLICY "Drivers can view their own biometrics" ON public.driver_biometrics FOR SELECT USING (driver_id IN (SELECT id FROM public.drivers WHERE user_id = auth.uid()));
CREATE POLICY "Drivers can insert their own biometrics" ON public.driver_biometrics FOR INSERT WITH CHECK (driver_id IN (SELECT id FROM public.drivers WHERE user_id = auth.uid()));
CREATE POLICY "Drivers can delete their own biometrics" ON public.driver_biometrics FOR DELETE USING (driver_id IN (SELECT id FROM public.drivers WHERE user_id = auth.uid()));
CREATE POLICY "Admins can manage all biometrics" ON public.driver_biometrics FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Face verification logs policies
CREATE POLICY "Admins can view all face verification logs" ON public.face_verification_logs FOR SELECT USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Service role can insert logs" ON public.face_verification_logs FOR INSERT WITH CHECK (true);

-- Pages policies
CREATE POLICY "Admins can manage all pages" ON public.pages FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Anyone can view published pages" ON public.pages FOR SELECT USING (is_published = true);

-- Navigation menus policies
CREATE POLICY "Admins can manage navigation menus" ON public.navigation_menus FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Anyone can view active menus" ON public.navigation_menus FOR SELECT USING (is_active = true);

-- Navigation items policies
CREATE POLICY "Admins can manage navigation items" ON public.navigation_items FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Anyone can view visible navigation items" ON public.navigation_items FOR SELECT USING (is_visible = true);

-- Notifications policies
CREATE POLICY "Users can view their own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Service role can insert notifications" ON public.notifications FOR INSERT WITH CHECK (true);

-- ==========================================
-- PART 7: Storage Bucket
-- ==========================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('driver-photos', 'driver-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Anyone can view driver photos" ON storage.objects FOR SELECT USING (bucket_id = 'driver-photos');
CREATE POLICY "Users can upload their own driver photo" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'driver-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can update their own driver photo" ON storage.objects FOR UPDATE USING (bucket_id = 'driver-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete their own driver photo" ON storage.objects FOR DELETE USING (bucket_id = 'driver-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ==========================================
-- PART 8: Realtime
-- ==========================================

ALTER PUBLICATION supabase_realtime ADD TABLE public.buses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- ========================================
-- ✅ Schema creation complete!
-- ========================================
