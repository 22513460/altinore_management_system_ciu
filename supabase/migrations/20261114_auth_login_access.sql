-- Apply in Supabase SQL Editor before testing the login screen.
-- This migration ONLY grants users access to their own profile/role.
-- It does NOT yet replace the old public RLS policies for restaurant data.
BEGIN;
GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.roles TO authenticated;
DROP POLICY IF EXISTS profiles_read_self ON public.profiles;
CREATE POLICY profiles_read_self ON public.profiles FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS user_roles_read_self ON public.user_roles;
CREATE POLICY user_roles_read_self ON public.user_roles FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS roles_read_assigned ON public.roles;
CREATE POLICY roles_read_assigned ON public.roles FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.role_id = roles.id AND ur.user_id = (SELECT auth.uid())));
CREATE OR REPLACE FUNCTION public.complete_password_change(p_new_password TEXT)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
 IF NOT EXISTS (
  SELECT 1 FROM auth.users
  WHERE id = auth.uid()
    AND encrypted_password = extensions.crypt(p_new_password, encrypted_password)
 ) THEN RAISE EXCEPTION 'Password verification failed'; END IF;
 UPDATE public.profiles SET must_change_password = false, updated_at = now()
 WHERE user_id = auth.uid() AND is_active = true;
 IF NOT FOUND THEN RAISE EXCEPTION 'Inactive or missing profile'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.complete_password_change() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_password_change() TO authenticated;
COMMIT;
-- Verifies that the submitted new password matches the current Auth password hash.
-- Production should also enforce password history and session reauthentication.
