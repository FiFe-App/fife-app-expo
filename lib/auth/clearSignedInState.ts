import type { Dispatch } from "@reduxjs/toolkit";

import { clearLastRoute, clearRequestDraft } from "@/redux/reducers/appReducer";
import { clearBuziness, clearBuzinessSearchParams } from "@/redux/reducers/buzinessReducer";
import { clearChatReadState, clearDrafts } from "@/redux/reducers/chatReducer";
import { clearComments } from "@/redux/reducers/commentsReducer";
import { clearEmotionLogs } from "@/redux/reducers/emotionLogsReducer";
import { clearTutorialState } from "@/redux/reducers/tutorialReducer";
import { logout } from "@/redux/reducers/userReducer";

/**
 * Drops everything the signed-in user left in the persisted store: their
 * profile, mood log, unsent drafts, read state, last screen. Every way out of
 * an account — the logout button, deleting the account, an expired or revoked
 * session, another account signing in on the same device — runs this same
 * list, so none of them leaves one user's data behind for the next.
 */
export function clearSignedInState(dispatch: Dispatch) {
  dispatch(logout());
  dispatch(clearBuziness());
  dispatch(clearTutorialState());
  dispatch(clearBuzinessSearchParams());
  dispatch(clearEmotionLogs());
  dispatch(clearDrafts());
  dispatch(clearChatReadState());
  dispatch(clearComments());
  dispatch(clearRequestDraft());
  dispatch(clearLastRoute());
}
