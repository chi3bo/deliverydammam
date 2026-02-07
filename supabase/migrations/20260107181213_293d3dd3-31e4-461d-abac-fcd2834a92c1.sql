-- Allow drivers to update their assigned bus location
CREATE POLICY "Drivers can update their bus location" 
ON public.buses 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM drivers 
    WHERE drivers.bus_id = buses.id 
    AND drivers.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM drivers 
    WHERE drivers.bus_id = buses.id 
    AND drivers.user_id = auth.uid()
  )
);