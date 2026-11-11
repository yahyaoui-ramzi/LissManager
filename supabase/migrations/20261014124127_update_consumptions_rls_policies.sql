DROP POLICY IF EXISTS "insert_own_consumptions" ON public.consumptions;
DROP POLICY IF EXISTS "update_own_consumptions" ON public.consumptions;
DROP POLICY IF EXISTS "select_own_consumptions" ON public.consumptions;
DROP POLICY IF EXISTS "delete_own_consumptions" ON public.consumptions;

CREATE POLICY "select_own_consumptions" ON public.consumptions FOR SELECT
  TO authenticated USING (salon_id IN (
    SELECT p.salon_id FROM public.profiles p WHERE p.id = auth.uid()
  ));
CREATE POLICY "insert_own_consumptions" ON public.consumptions FOR INSERT
  TO authenticated WITH CHECK (salon_id IN (
    SELECT p.salon_id FROM public.profiles p WHERE p.id = auth.uid()
  ));
CREATE POLICY "delete_own_consumptions" ON public.consumptions FOR DELETE
  TO authenticated USING (salon_id IN (
    SELECT p.salon_id FROM public.profiles p WHERE p.id = auth.uid()
  ));