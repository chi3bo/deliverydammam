-- Allow authenticated users to insert their own driver record (during signup)
CREATE POLICY "Users can insert their own driver record"
ON public.drivers
FOR INSERT
WITH CHECK (auth.uid() = user_id);