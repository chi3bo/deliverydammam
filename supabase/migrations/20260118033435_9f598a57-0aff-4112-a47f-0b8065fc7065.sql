-- Allow drivers to create trips for themselves
CREATE POLICY "Drivers can create their own trips"
ON public.trips
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM drivers
    WHERE drivers.id = trips.driver_id
    AND drivers.user_id = auth.uid()
  )
);

-- Allow drivers to update their own trips
CREATE POLICY "Drivers can update their own trips"
ON public.trips
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM drivers
    WHERE drivers.id = trips.driver_id
    AND drivers.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM drivers
    WHERE drivers.id = trips.driver_id
    AND drivers.user_id = auth.uid()
  )
);