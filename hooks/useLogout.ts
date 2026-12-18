import { router } from "expo-router";
import { useCallback } from "react";
import { useDispatch } from "react-redux";

import { supabase } from "@/lib/supabase/supabase";
import { clearLastRoute, clearRequestDraft } from "@/redux/reducers/appReducer";
import { clearBuziness, clearBuzinessSearchParams } from "@/redux/reducers/buzinessReducer";
import { clearChatReadState, clearDrafts } from "@/redux/reducers/chatReducer";
import { clearEmotionLogs } from "@/redux/reducers/emotionLogsReducer";
import { clearTutorialState } from "@/redux/reducers/tutorialReducer";
import { logout } from "@/redux/reducers/userReducer";

/**
 * Signs out and clears everything the signed-in user left in the store, then
 * goes back to the start. Shared by the profile's menu and the Én side's
 * settings, so both log out exactly the same way.
 */
export function useLogout() {
  const dispatch = useDispatch();
  return useCallback(async () => {
    await supabase.auth.signOut();
    dispatch(logout());
    dispatch(clearBuziness());
    dispatch(clearTutorialState());
    dispatch(clearBuzinessSearchParams());
    dispatch(clearEmotionLogs());
    dispatch(clearDrafts());
    dispatch(clearChatReadState());
    // An unsent request is the signed-in user's words: not for whoever signs in next.
    dispatch(clearRequestDraft());
    // Where this user was is not where the next one should land.
    dispatch(clearLastRoute());
    router.navigate("/");
  }, [dispatch]);
}
