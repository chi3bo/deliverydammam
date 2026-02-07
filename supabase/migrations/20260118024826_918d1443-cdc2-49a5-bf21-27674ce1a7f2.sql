-- Add RLS policy for school managers to assign drivers to their school
CREATE POLICY "School managers can assign drivers to their school"
ON public.drivers
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM schools
    WHERE schools.id = drivers.school_id 
    AND schools.manager_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM schools
    WHERE schools.id = drivers.school_id 
    AND schools.manager_id = auth.uid()
  )
);

-- Add RLS policy for school managers to manage their buses
CREATE POLICY "School managers can manage their buses"
ON public.buses
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM schools
    WHERE schools.id = buses.school_id 
    AND schools.manager_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM schools
    WHERE schools.id = buses.school_id 
    AND schools.manager_id = auth.uid()
  )
);

-- Add RLS policy for school managers to view their alerts
CREATE POLICY "School managers can view their school alerts"
ON public.alerts
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM schools
    WHERE schools.id = alerts.school_id 
    AND schools.manager_id = auth.uid()
  )
);

-- Add RLS policy for school managers to create trips
CREATE POLICY "School managers can manage their trips"
ON public.trips
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM schools
    WHERE schools.id = trips.school_id 
    AND schools.manager_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM schools
    WHERE schools.id = trips.school_id 
    AND schools.manager_id = auth.uid()
  )
);