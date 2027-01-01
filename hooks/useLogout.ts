import { router } from "expo-router";
import { useCallback } from "react";
import { useDispatch } from "react-redux";

import { supabase } from "@/lib/supabase/supabase";
import { clearSignedInState } from "@/lib/auth/clearSignedInState";

/**
 * Signs out and clears everything the signed-in user left in the store, then
 * goes back to the start. Shared by the profile's menu and the Én side's
 * settings, so both log out exactly the same way.
 */
export function useLogout() {
  const dispatch = useDispatch();
  return useCallback(async () => {
    await supabase.auth.signOut();
    clearSignedInState(dispatch);
    router.navigate("/");
  }, [dispatch]);
}
