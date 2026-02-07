-- Add sort_order to pages table
ALTER TABLE public.pages ADD COLUMN sort_order INTEGER DEFAULT 0;

-- Create navigation menus table
CREATE TABLE public.navigation_menus (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'header',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create navigation items table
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

-- Enable RLS
ALTER TABLE public.navigation_menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.navigation_items ENABLE ROW LEVEL SECURITY;

-- Admins can manage navigation menus
CREATE POLICY "Admins can manage navigation menus"
ON public.navigation_menus
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Anyone can view active menus
CREATE POLICY "Anyone can view active menus"
ON public.navigation_menus
FOR SELECT
USING (is_active = true);

-- Admins can manage navigation items
CREATE POLICY "Admins can manage navigation items"
ON public.navigation_items
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Anyone can view visible items
CREATE POLICY "Anyone can view visible navigation items"
ON public.navigation_items
FOR SELECT
USING (is_visible = true);

-- Create triggers for updated_at
CREATE TRIGGER update_navigation_menus_updated_at
BEFORE UPDATE ON public.navigation_menus
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default header menu
INSERT INTO public.navigation_menus (name, location, is_active)
VALUES ('القائمة الرئيسية', 'header', true);