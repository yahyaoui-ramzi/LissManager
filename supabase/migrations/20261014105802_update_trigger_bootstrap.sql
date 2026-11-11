/*
# Update trigger for admin bootstrap + salon_id support

## Changes
1. The first user to sign up automatically becomes the admin (bootstrap).
2. The trigger now reads first_name/last_name from both raw_user_meta_data (client signUp) 
   and raw_app_meta_data (admin-created users via edge function).
3. The trigger reads salon_id from raw_app_meta_data so edge function can assign salon during creation.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_count integer;
  v_role text;
  v_first_name text;
  v_last_name text;
  v_salon_id text;
BEGIN
  SELECT COUNT(*) INTO admin_count FROM public.profiles WHERE role = 'admin';
  
  v_role := CASE 
    WHEN admin_count = 0 THEN 'admin'
    ELSE COALESCE(NEW.raw_app_meta_data->>'role', 'salon_manager')
  END;
  
  v_first_name := COALESCE(
    NEW.raw_app_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'first_name'
  );
  
  v_last_name := COALESCE(
    NEW.raw_app_meta_data->>'last_name',
    NEW.raw_user_meta_data->>'last_name'
  );
  
  v_salon_id := NEW.raw_app_meta_data->>'salon_id';
  
  INSERT INTO public.profiles (id, role, salon_id, first_name, last_name)
  VALUES (
    NEW.id,
    v_role,
    CASE WHEN v_salon_id IS NOT NULL AND v_salon_id != '' THEN v_salon_id::uuid ELSE NULL END,
    v_first_name,
    v_last_name
  );
  RETURN NEW;
END;
$$;
