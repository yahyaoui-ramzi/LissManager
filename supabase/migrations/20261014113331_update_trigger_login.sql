/*
# Update trigger to set login from app_metadata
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
  v_login text;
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
  v_login := NEW.raw_app_meta_data->>'login';
  
  INSERT INTO public.profiles (id, role, salon_id, first_name, last_name, login)
  VALUES (
    NEW.id,
    v_role,
    CASE WHEN v_salon_id IS NOT NULL AND v_salon_id != '' THEN v_salon_id::uuid ELSE NULL END,
    v_first_name,
    v_last_name,
    v_login
  );
  RETURN NEW;
END;
$$;
