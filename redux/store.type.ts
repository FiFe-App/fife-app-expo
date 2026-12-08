import { Comment } from "@/components/comments/comments.types";
import { Tables } from "@/database.types";
import { ImagePickerAsset } from "expo-image-picker";

export interface EmotionLogLocal {
  log_date: string;
  rate: number;
  note?: string;
  synced: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmotionLogsState {
  logs: EmotionLogLocal[];
}

export type ReminderPreset = "hour" | "evening" | "tomorrow" | "weekend" | "minute";

export interface SubTask {
  id: string;
  title: string;
  checked: boolean;
}

/**
 * Tasks live inside the encrypted user_settings blob, so every field added
 * after the first release is optional: older clients rewrite the blob without
 * it, and rehydrated state from before it existed has none.
 */
export interface TaskItem {
  id: string;
  title: string;
  checked: boolean;
  subtasks?: SubTask[];
  /** ISO time of the reminder notification, if one is set. */
  remindAt?: string;
  /** Which quick-pick set the reminder, so its chip can show as chosen. */
  remindPreset?: ReminderPreset;
  /** How many times the reminder was pushed back. */
  snoozeCount?: number;
}

export interface NotificationPrefs {
  notifyPush: boolean;
  notifyEmail: boolean;
  newsletter: boolean;
  emotionDailyPrompt: boolean;
  /**
   * "AI-s megtalálhatóság": may the user's biznisz text and search queries be
   * sent to OpenAI. Not a notification, but it lives here because it is asked
   * by the same prompt card queue and written the same way — immediately,
   * column by column. See hooks/useNotificationPrefs.ts.
   */
  aiEnhance: boolean;
  /** null = the user has never been asked this question. */
  pushAskedAt: string | null;
  emotionPromptAskedAt: string | null;
  newsletterAskedAt: string | null;
  aiAskedAt: string | null;
}

export interface UserState {
  uid?: string;
  name?: string;
  mantra?: string;
  messagingEnabled?: boolean;
  tasks?: TaskItem[];
  isItSafeDismissed?: boolean;
  inviteCardDismissed?: boolean;
  notificationPrefs?: NotificationPrefs;
  userData?: {
    authorization: string;
    email: string;
    emailVerified: boolean;
    providerData: unknown;
    createdAt: Date;
    lastLoginAt: Date;
    avatar_url?: string | null;
    location?: {
      lng: number;
      lat: number;
      radius?: number;
    };
  } | null;
  locationError: string | null;
  themePreference: "light" | "dark" | "auto";
  savedBuzinesses: number[];
  /**
   * Interest tags, in the same shape a biznisz gives its own: a plain string list.
   * They steer the opening biznisz list on the community screen. Optional like its
   * neighbours below because redux-persist rehydrates this slice without a migration,
   * so an older persisted blob simply has no key here.
   */
  interests?: string[];
  previousSearches: string[];
  /**
   * Recent fifék searches, kept apart from `previousSearches` so a name never
   * surfaces as a biznisz suggestion. Optional unlike its neighbour on purpose:
   * redux-persist rehydrates the whole slice (autoMergeLevel1, no migration), so
   * on an install that predates this field it really is absent at runtime.
   */
  previousProfileSearches?: string[];
  /**
   * `updated_at` of the user_settings row this state was last hydrated from or
   * pushed to. Undefined means "never synced with the server on this device".
   */
  settingsSyncedAt?: string;
}

/**
 * The preference set that useUserSettings mirrors to public.user_settings.
 * `mantra`, `tasks`, `previousSearches` and `previousProfileSearches` travel
 * inside the row's encrypted blob; the rest are plain columns. See
 * lib/crypto/settingsEncryption.ts.
 *
 * The notification columns of that same row are deliberately absent here:
 * useNotificationPrefs owns them, writing each one as the user answers it. The
 * two hooks touch disjoint columns, so neither can clobber the other.
 *
 * `chatLastRead` mirrors redux's `chat.lastReadAt` (not `user` state) and is
 * applied on hydrate via chatReducer's `hydrateLastReadAt`, not `hydrateSettings`
 * — same disjoint-slice pattern as `homeAddBuzinessCardDismissed` below.
 */
export interface UserSettingsPayload {
  mantra?: string;
  tasks: TaskItem[];
  previousSearches: string[];
  previousProfileSearches: string[];
  themePreference: "light" | "dark" | "auto";
  savedBuzinesses: number[];
  interests: string[];
  isItSafeDismissed: boolean;
  inviteCardDismissed: boolean;
  homeAddBuzinessCardDismissed: boolean;
  homeMessagingCardDismissed: boolean;
  chatLastRead: Record<string, string>;
}

export type User = Tables<"profiles"> & {
    buzinesses: { title: string }[];
    profileRecommendations?: { count: number }[];
  };

/** Which of the searches the search screen is currently driving. */
export type SearchMode = "biznisz" | "fife" | "kerelem";

/**
 * A profile row as returned by the name/username search.
 *
 * Deliberately not `Tables<"profiles">`: `authenticated` holds column-level
 * SELECT on only these columns (migration 20260304120000), so the row really
 * does lack `location`, `bad_boy` and the rest.
 */
export interface ProfileSearchResult {
  id: string;
  full_name: string;
  username: string | null;
  avatar_url: string | null;
  website: string | null;
  created_at: string | null;
  updated_at: string | null;
  viewed_functions: string[] | null;
  profileRecommendations: { count: number }[];
  buzinesses: { title: string }[];
}

/** Return type of the nearest_profiles RPC */
export interface NearestProfile {
  id: string;
  full_name: string;
  username: string | null;
  avatar_url: string | null;
  website: string | null;
  created_at: string | null;
  recommendations: number;
  lat: number;
  long: number;
  distance: number;
  buzinesses: { title: string }[];
}

export interface UsersState {
  users: User[];
  userSearchParams?: SearchParams;
}


export interface CommentsState {
  comments: Comment[];
}

export type Buziness = Tables<"buziness">;

export interface BuzinessSearchItemInterface {
  id: number;
  title: string;
  description: string;
  author: string;
  recommendations: number;
  radius: number;
  location?: string;
  authorName?: string;
  distance?: number;
  relevance: number;
  buzinessRecommendations: { author: string }[];
  /** Only on the interest feed: whether the listing matches the user's interests. */
  is_match?: boolean;
  category?: string | null;
  icon?: string | null;
}
export interface BuzinessItemInterface {
  id: number;
  title: string;
  lat?: number;
  long?: number;
  location?: unknown;
  distance?: number;
  description: string;
  author: string;
  authorName?: string;
  avatarUrl?: string | null;
  images?: MediaDataType[];
  recommendations: number | { count: number }[];
  created_at?: string;
  ingyen?: boolean;
  /** One of constants/categories.ts, or null when the author has not picked one. */
  category?: string | null;
  /** The author's own icon; when null the category's default is drawn (buzinessIcon). */
  icon?: string | null;
  /** The author let anyone open this biznisz with a link, without an account. */
  public?: boolean;
}
export interface EventItemInterface extends Tables<"events"> {
  lat: number | null;
  long: number | null;
  authorName?: string;
  avatarUrl?: string | null;
  eventResponses: Tables<"eventResponses">[];
}

export interface CircleType {
    location: {
      latitude: number;
      longitude: number;
    };
    radius: number;
  }
export interface SearchParams {
  searchCircle?: CircleType;
  loading?: boolean;
  searchType?: string;
  skip?: number;
  ingyen?: boolean;
  /** Only bizniszek of this category; null or missing lists every category. */
  category?: string | null;
}
export interface BuzinessState {
  buzinesses: BuzinessSearchItemInterface[];
  searchParams?: SearchParams;
  hasMore?: boolean;
}

export interface DialogProps {
  title: string;
  text: string;
  onSubmit: () => void;
  onCancel?: () => void;
  submitText?: string;
  dismissable?: boolean;
}
export interface OptionProps {
  icon: string;
  title: string;
  disabled?: boolean;
  onPress: () => void;
}
export interface LoadingProps {
  title: string;
  dismissable: boolean;
}

export interface SnackProps {
  title: string;
  onPress?: () => void;
  buttonText?: string;
}
export interface InfoState {
  dialogs: DialogProps[];
  options: OptionProps[];
  snacks: SnackProps[];
  loading?: LoadingProps;
  notificationToken: null | undefined | string;
  policiesAccepted: boolean;
  statusBarColor: string | null;
  bottomBarColor: string | null;
  /** The server-driven feedback dialog (components/InAppMessageDialog.tsx). */
  inAppMessageVisible: boolean;
  /** Icon of the menu item that opens it, from the newest in_app_messages row. */
  inAppMessageOpenIcon: string | null;
}

export interface LayoutRectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TutorialState {
  functions: string[];
  isTutorialActive: boolean;
  isTutorialStarted?: boolean;
  tutorialStep: number;
  tutorialLayouts: { [key: string]: LayoutRectangle };
}

export interface ChatState {
  drafts: Record<string, string>;
  lastReadAt: Record<string, string>;
  unreadCounts: Record<string, number>;
}

export type MediaKindType = "image" | "video" | "audio";

export interface MediaDataType extends ImagePickerAsset {
  description?: string;
  path: string;
  url: string;
  status: "toUpload" | "uploaded" | "toDelete";
  /**
   * Only images were supported at first, so this can be missing on older
   * records — use `getMediaKind` instead of reading it directly.
   */
  mediaType?: MediaKindType;
}
