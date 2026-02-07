-- Allow drivers to view their assigned bus
CREATE POLICY "Drivers can view their bus" 
ON public.buses 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM drivers 
    WHERE drivers.bus_id = buses.id 
    AND drivers.user_id = auth.uid()
  )
);