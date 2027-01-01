import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { RequestDraft, clearRequestDraft, setRequestDraft } from "@/redux/reducers/appReducer";
import { RootState } from "@/redux/store";

/**
 * Keeps what is typed into the "Új kérés" modal, as useBuzinessDraft does for the biznisz
 * editor: closing the modal (Back, a tap on the backdrop) or losing the app to the OS no longer
 * throws the request away. There is one request being written at a time, so one draft.
 */

/** What the user typed, without the bookkeeping the store adds. */
export type RequestDraftValues = Omit<RequestDraft, "savedAt">;

/** Debounced like the biznisz draft: the whole store goes to disk on every action. */
const WRITE_DELAY_MS = 600;

export const isRequestDraftWorthKeeping = (values: RequestDraftValues): boolean =>
  !!values.title.trim() || !!values.description.trim() || values.tags.length > 0 || !!values.circle;

/**
 * A draft comes back off the disk, maybe written by an older version of the app or half-written
 * when the process died: anything that does not make sense is dropped, not handed to the form.
 */
export const sanitizeRequestDraft = (value: unknown): RequestDraft | undefined => {
  if (!value || typeof value !== "object") return undefined;
  const draft = value as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const circle = draft.circle as
    | { location?: { latitude?: unknown; longitude?: unknown }; radius?: unknown }
    | null
    | undefined;
  const lat = circle?.location?.latitude;
  const long = circle?.location?.longitude;
  const validCircle =
    typeof lat === "number" && typeof long === "number" && Number.isFinite(lat) && Number.isFinite(long)
      ? {
          location: { latitude: lat, longitude: long },
          radius: typeof circle?.radius === "number" ? circle.radius : 0,
        }
      : null;
  return {
    title: text(draft.title),
    description: text(draft.description),
    tags: Array.isArray(draft.tags) ? draft.tags.filter((t): t is string => typeof t === "string") : [],
    circle: validCircle,
    savedAt: text(draft.savedAt) || new Date(0).toISOString(),
  };
};

export function useRequestDraft() {
  const dispatch = useDispatch();
  const stored = useSelector((state: RootState) => state.app.requestDraft);

  // Read once, as the form opens: read live, it would hand the form its own writes back.
  const [pendingDraft] = useState<RequestDraft | undefined>(() => {
    const draft = sanitizeRequestDraft(stored);
    return draft && isRequestDraftWorthKeeping(draft) ? draft : undefined;
  });

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<RequestDraftValues | null>(null);

  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const values = latest.current;
    latest.current = null;
    if (!values) return;
    if (!isRequestDraftWorthKeeping(values)) dispatch(clearRequestDraft());
    else dispatch(setRequestDraft({ ...values, savedAt: new Date().toISOString() }));
  }, [dispatch]);

  const saveDraft = useCallback(
    (values: RequestDraftValues) => {
      latest.current = values;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, WRITE_DELAY_MS);
    },
    [flush],
  );

  const clearDraft = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    latest.current = null;
    dispatch(clearRequestDraft());
  }, [dispatch]);

  // Closing the modal unmounts the form: the moment the pending write matters most.
  useEffect(() => flush, [flush]);

  return { pendingDraft, saveDraft, clearDraft };
}
