import ErrorScreen from "@/components/ErrorScreen";
import { ThemedView } from "@/components/ThemedView";
import { Tables } from "@/database.types";
import { supabase } from "@/lib/supabase/supabase";
import { trackEvent } from "@/lib/analytics";
import { RootState } from "@/redux/store";
import { Link, router, useFocusEffect, useGlobalSearchParams, useNavigation } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  View,
  StyleSheet,
  Platform,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import ProfileImage from "@/components/ProfileImage";
import { ActivityIndicator, Portal, Text } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { MessageItem } from "./MessageItem";
import { MessageInput } from "./MessageInput";
import { RealtimeChannel } from "@supabase/supabase-js";
import { clearDraftMessage, setDraftMessage, setLastReadAt } from "@/redux/reducers/chatReducer";
import { addSnack } from "@/redux/reducers/infoReducer";
import getUploadData from "@/lib/functions/getUploadData";
import * as ExpoImagePicker from "expo-image-picker";
import { MyAppbar } from "../MyAppBar";
import { MessagingDisabledCard } from "./MessagingDisabledCard";
import { setMessagingEnabled } from "@/redux/reducers/userReducer";
import { fetchMessagingEnabled } from "@/lib/chat/messagingContact";
import { setOptions, clearOptions } from "@/redux/reducers/infoReducer";
import ReportContentModal from "@/components/user/ReportContentModal";
import BlockUserModal from "@/components/user/BlockUserModal";
import { MessageActionsSheet } from "./MessageActionsSheet";
import { ReplyPreview } from "./ReplyPreview";
import { DateSeparator } from "./DateSeparator";
import { isSameCalendarDay } from "@/lib/functions/formatChatDate";
import { Spacing } from "@/constants/spacing";
import { useJumpToMessage } from "@/hooks/useJumpToMessage";
import { useReplyTargets } from "@/hooks/useReplyTargets";
import { MODE_SWITCH_CLEARANCE } from "@/constants/layout";
import { useKeyboardHeight } from "@/components/KeyboardAwareModal";
import { getMessageImagePaths } from "@/lib/chat/messageImages";
import { GifResult, isGiphyUrl } from "@/lib/chat/giphy";

type Message = Tables<"messages">;

const PAGE_SIZE = 30;
const MESSAGE_IMAGES_BUCKET = "messageImages";

/** Messages further apart than this get extra breathing room between them. */
const LARGE_GAP_THRESHOLD_MS = 60 * 60 * 1000;

// Messages are kept newest-first and rendered in an *inverted* FlatList — the
// standard chat pattern. This means the list starts pinned to the bottom for
// free (no scrollToEnd juggling), stays pinned to the bottom as the keyboard
// resizes the viewport, and "load more" naturally becomes onEndReached
// (which fires when scrolling toward the array's end, i.e. the oldest
// messages, since the list is flipped).
//
// VirtualizedList flips the whole list and then un-flips every cell *and* the
// header/footer/empty components itself, so none of them need a manual
// correction. Adding one overrides RN's own inversion style, which on Android
// is `scale: -1` (both axes) rather than `scaleY: -1` — the mismatch leaves the
// content horizontally mirrored.
export default function ChatScreen() {
  const dispatch = useDispatch();
  const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);
  const { uid: otherUid } = useGlobalSearchParams<{ uid: string }>();
  const { uid: myUid, messagingEnabled: myMessagingEnabledFromRedux } = useSelector((state: RootState) => state.user);
  const draft = useSelector((state: RootState) =>
    otherUid ? state.chat.drafts[otherUid] ?? "" : ""
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [otherUser, setOtherUser] = useState<Pick<
    Tables<"profiles">,
    "id" | "full_name" | "username" | "avatar_url"
  > | null>(null);
  const [otherUserNotFound, setOtherUserNotFound] = useState(false);
  const hasMessagingEnabled = myMessagingEnabledFromRedux ?? false;
  const [otherHasMessagingEnabled, setOtherHasMessagingEnabled] = useState(false);
  const [checkingMessaging, setCheckingMessaging] = useState(true);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [oldestLoadedCreatedAt, setOldestLoadedCreatedAt] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [pendingImages, setPendingImages] =
    useState<ExpoImagePicker.ImagePickerAsset[]>([]);
  const [actionsMessage, setActionsMessage] = useState<Message | null>(null);
  const [reportedMessage, setReportedMessage] = useState<Message | null>(null);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const mountId = useRef(Date.now()).current;
  const navigation = useNavigation();
  const listRef = useRef<FlatList<Message>>(null);
  const keyboardHeight = useKeyboardHeight();

  useFocusEffect(
    useCallback(() => {
      if (!otherUid || !myUid) return;
      const currentMyUid = myUid;
      const currentOtherUid = otherUid;

      // Check if both users have MESSAGE contact enabled
      const checkMessaging = async () => {
        const [myMessagingEnabled, otherMessagingEnabled] = await Promise.all([
          fetchMessagingEnabled(currentMyUid),
          fetchMessagingEnabled(currentOtherUid),
        ]);

        // A failed check says nothing about the account, so leave the previous
        // answer standing rather than claiming messaging is switched off.
        if (myMessagingEnabled !== null)
          dispatch(setMessagingEnabled(myMessagingEnabled));
        if (otherMessagingEnabled !== null)
          setOtherHasMessagingEnabled(otherMessagingEnabled);
        setCheckingMessaging(false);
      };

      checkMessaging();

      setOtherUserNotFound(false);
      supabase
        .from("profiles")
        .select("id, full_name, username, avatar_url")
        .eq("id", currentOtherUid)
        .single()
        .then(({ data, error }) => {
          if (error) {
            // .single() errors (PGRST116) when the id matches no row — a
            // stale link or a deleted account — which otherwise fell through
            // to the generic "messaging disabled" card below, since a
            // nonexistent uid also reads as "no MESSAGE contact enabled".
            console.error("Error loading profile:", error);
            setOtherUserNotFound(true);
            return;
          }
          setOtherUser(data);
        });
      navigation.setOptions({ header: () => <MyAppbar center={
        otherUser && currentOtherUid && (
          <Link href={`/user/${currentOtherUid}`} style={{width:"100%",textAlign:"center"}}>
            <View style={styles.profileHeaderContent}>
              <ProfileImage
                uid={otherUser.id}
                avatar_url={otherUser.avatar_url}
                size={36}
                style={styles.profileImage}
              />
              <Text variant="titleLarge" style={styles.profileName} numberOfLines={1}>
                {otherUser.full_name || otherUser.username}
              </Text>
            </View>
          </Link>
        )} style={{ elevation: 0, shadowOpacity: 0, borderBottomWidth: 0 }} /> });

      dispatch(
        setOptions([
          {
            icon: "alert-octagon",
            onPress: () => setShowReportModal(true),
            title: "Jelentés",
          },
        ]),
      );

      return () => {
        dispatch(clearOptions());
      };
    }, [otherUid, myUid, otherUser, navigation, dispatch]),
  );

  // Load the latest page of messages (newest first)
  const loadMessages = useCallback(async () => {
    if (!myUid || !otherUid) return;

    // Note: myUid and otherUid are safe to interpolate as they come from authenticated
    // Redux state and route params. Supabase's query builder handles the escaping.
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(`and(author.eq.${myUid},to.eq.${otherUid}),and(author.eq.${otherUid},to.eq.${myUid})`)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);

    if (error) {
      console.error("Error loading messages:", error);
      return;
    }

    const page = data || [];
    setMessages(page);
    setHasMoreOlder(page.length === PAGE_SIZE);
    setOldestLoadedCreatedAt(page.length > 0 ? page[page.length - 1].created_at : null);

    if (otherUid) {
      const realMessages = page.filter((m) => !m.text.startsWith("heart-"));
      const lastReadAt = realMessages.length > 0
        ? realMessages[0].created_at
        : new Date().toISOString();
      dispatch(setLastReadAt({ chatId: otherUid, lastReadAt }));
    }
    setLoading(false);
  }, [myUid, otherUid, dispatch]);

  // Load an older page of messages when scrolling toward the top
  const loadOlderMessages = useCallback(async () => {
    if (!myUid || !otherUid || loadingOlder || !hasMoreOlder || !oldestLoadedCreatedAt) return;
    setLoadingOlder(true);

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(`and(author.eq.${myUid},to.eq.${otherUid}),and(author.eq.${otherUid},to.eq.${myUid})`)
      .lt("created_at", oldestLoadedCreatedAt)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);

    if (error) {
      console.error("Error loading older messages:", error);
      setLoadingOlder(false);
      return;
    }

    const olderPage = data || [];
    setMessages((prev) => [...prev, ...olderPage]);
    setHasMoreOlder(olderPage.length === PAGE_SIZE);
    if (olderPage.length > 0) setOldestLoadedCreatedAt(olderPage[olderPage.length - 1].created_at);
    setLoadingOlder(false);
  }, [myUid, otherUid, loadingOlder, hasMoreOlder, oldestLoadedCreatedAt]);

  // Everything between the oldest loaded message and `createdAt`, so a quoted
  // message further back can be scrolled to.
  const loadThrough = useCallback(async (createdAt: string) => {
    if (!myUid || !otherUid || !oldestLoadedCreatedAt) return;

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(`and(author.eq.${myUid},to.eq.${otherUid}),and(author.eq.${otherUid},to.eq.${myUid})`)
      .gte("created_at", createdAt)
      .lt("created_at", oldestLoadedCreatedAt)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading messages up to the quoted one:", error);
      return;
    }

    const olderPage = data || [];
    setMessages((prev) => {
      const ids = new Set(prev.map((m) => m.id));
      return [...prev, ...olderPage.filter((m) => !ids.has(m.id))];
    });
    if (olderPage.length > 0) setOldestLoadedCreatedAt(olderPage[olderPage.length - 1].created_at);
  }, [myUid, otherUid, oldestLoadedCreatedAt]);

  // Set up realtime subscription
  useEffect(() => {
    if (!myUid || !otherUid || !hasMessagingEnabled || !otherHasMessagingEnabled) return;

    loadMessages();

    // Subscribe to new messages - listen to all messages and filter client-side
    // because Supabase realtime filters don't support complex OR conditions well
    const channel = supabase
      .channel(`messages:${myUid}:${otherUid}:${mountId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const newMessage = payload.new as Message;
          // Only add if it's relevant to this conversation
          if (
            (newMessage.author === myUid && newMessage.to === otherUid) ||
            (newMessage.author === otherUid && newMessage.to === myUid)
          ) {
            const isHeart = newMessage.text.startsWith("heart-");

            setMessages((prev) => {
              if (prev.some((m) => m.id === newMessage.id)) return prev;
              // My own heart coming back: it replaces its stand-in.
              const rest = prev.filter(
                (m) => !(m.id < 0 && m.author === newMessage.author && m.text === newMessage.text),
              );
              return [newMessage, ...rest];
            });

            if (!isHeart && newMessage.author === otherUid && newMessage.to === myUid && otherUid) {
              dispatch(setLastReadAt({ chatId: otherUid, lastReadAt: newMessage.created_at }));
            }
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const oldId = (payload.old as { id?: number } | null)?.id;
          if (oldId == null) return;
          setMessages((prev) => prev.filter((m) => m.id !== oldId));
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [myUid, otherUid, hasMessagingEnabled, otherHasMessagingEnabled, loadMessages, dispatch, mountId]);

  // Drafts are kept per chat in redux, the attached images are not — drop them
  // when the screen is reused for another conversation.
  useEffect(() => {
    setPendingImages([]);
  }, [otherUid]);

  const setDraft = useCallback(
    (text: string) => {
      if (!otherUid) return;
      dispatch(setDraftMessage({ chatId: otherUid, draft: text }));
    },
    [dispatch, otherUid],
  );

  const clearDraft = useCallback(() => {
    if (!otherUid) return;
    dispatch(clearDraftMessage({ chatId: otherUid }));
  }, [dispatch, otherUid]);

  // The image is uploaded before the row is inserted so that the recipient gets
  // the complete message from the realtime INSERT event.
  const uploadImage = async (
    image: ExpoImagePicker.ImagePickerAsset,
  ): Promise<string | null> => {
    if (!myUid) return null;

    const name = image.fileName || image.uri.split("?")[0].split("/").pop() || "";
    const extension = name.includes(".") ? name.split(".").pop() : "jpg";
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const path = `${myUid}/${unique}.${extension}`;

    const uploadData = await getUploadData(image).catch((error) => {
      console.error("Error reading image:", error);
      return null;
    });
    if (!uploadData) return null;

    const { data, error } = await supabase.storage
      .from(MESSAGE_IMAGES_BUCKET)
      .upload(path, uploadData, {
        contentType: image.mimeType || "image/jpeg",
        upsert: false,
      });

    if (error) {
      console.error("Error uploading image:", error);
      return null;
    }
    return data?.path ?? null;
  };

  const insertMessage = async (
    fields: { text: string; image?: string | null; images?: string[] | null; gif?: string | null },
  ) => {
    if (!myUid || !otherUid) return null;
    const { data, error } = await supabase.from("messages").insert({
      author: myUid,
      to: otherUid,
      reply_to: replyingTo?.id ?? null,
      ...fields,
    }).select().single();

    if (error || !data) {
      console.error("Error sending message:", error);
      dispatch(addSnack({ title: "Az üzenet küldése nem sikerült." }));
      return null;
    }
    setMessages((prev) => {
      if (prev.some((m) => m.id === data.id)) return prev;
      return [data, ...prev];
    });
    setReplyingTo(null);
    return data;
  };

  const sendMessage = async (text: string) => {
    if (!myUid || !otherUid || sending || !hasMessagingEnabled || !otherHasMessagingEnabled) return;
    if (!text && pendingImages.length === 0) return;

    setSending(true);

    let imagePaths: string[] = [];
    if (pendingImages.length > 0) {
      const uploaded = await Promise.all(pendingImages.map(uploadImage));
      imagePaths = uploaded.filter((p): p is string => !!p);
      if (imagePaths.length !== uploaded.length) {
        dispatch(addSnack({ title: "A képek feltöltése nem sikerült." }));
        if (imagePaths.length)
          await supabase.storage.from(MESSAGE_IMAGES_BUCKET).remove(imagePaths);
        setSending(false);
        return;
      }
    }

    // Older app versions only read `image`, so the first picture goes there too.
    const data = await insertMessage({
      text,
      image: imagePaths[0] ?? null,
      images: imagePaths.length > 1 ? imagePaths : null,
    });

    if (!data) {
      // Nothing points at the uploaded files anymore, so don't leave them behind.
      if (imagePaths.length)
        await supabase.storage.from(MESSAGE_IMAGES_BUCKET).remove(imagePaths);
    } else {
      trackEvent("message_sent", {
        hasImage: imagePaths.length > 0,
        imageCount: imagePaths.length,
        isReply: !!data.reply_to,
      });
      clearDraft();
      setPendingImages([]);
    }

    setSending(false);
  };

  const sendGif = async (gif: GifResult) => {
    if (!myUid || !otherUid || sending || !hasMessagingEnabled || !otherHasMessagingEnabled) return;
    if (!isGiphyUrl(gif.url)) return;
    setSending(true);
    const data = await insertMessage({ text: "", gif: gif.url });
    if (data) trackEvent("message_sent", { hasGif: true, isReply: !!data.reply_to });
    setSending(false);
  };

  // Hearts show at once and are put back if the server says no. One change per
  // message at a time, so quick repeated double taps cannot race each other.
  const heartsInFlight = useRef(new Set<number>());
  const toggleHeart = useCallback(
    async (message: Message) => {
      if (!myUid || !otherUid) return;
      if (heartsInFlight.current.has(message.id)) return;
      heartsInFlight.current.add(message.id);
      const heartText = `heart-${message.id}`;
      const myHeartRow = messages.find((m) => m.author === myUid && m.text === heartText);

      try {
        if (myHeartRow) {
          setMessages((prev) => prev.filter((m) => m.id !== myHeartRow.id));
          const { error } = await supabase.from("messages").delete().eq("id", myHeartRow.id);
          if (error) {
            console.error("Error removing heart:", error);
            setMessages((prev) =>
              prev.some((m) => m.id === myHeartRow.id) ? prev : [myHeartRow, ...prev],
            );
          }
        } else {
          // A stand-in row (negative id) until the real one comes back.
          const placeholder: Message = {
            id: -Date.now(),
            author: myUid,
            to: otherUid,
            text: heartText,
            created_at: message.created_at,
            image: null,
            images: null,
            gif: null,
            reply_to: null,
          };
          setMessages((prev) => [placeholder, ...prev]);
          const { data, error } = await supabase
            .from("messages")
            .insert({
              author: myUid,
              to: otherUid,
              text: heartText,
              created_at: message.created_at,
            })
            .select()
            .single();

          setMessages((prev) => {
            const rest = prev.filter((m) => m.id !== placeholder.id);
            if (error || !data) return rest;
            return rest.some((m) => m.id === data.id) ? rest : [data, ...rest];
          });
          if (error) {
            console.error("Error adding heart:", error);
            dispatch(addSnack({ title: "A szívecske nem sikerült." }));
          }
        }
      } finally {
        heartsInFlight.current.delete(message.id);
      }
    },
    [myUid, otherUid, messages, dispatch],
  );

  const deleteMessage = useCallback(async (message: Message) => {
    const { error } = await supabase.from("messages").delete().eq("id", message.id);
    if (error) {
      console.error("Error deleting message:", error);
      return;
    }
    const imagePaths = Array.from(new Set(getMessageImagePaths(message)));
    if (imagePaths.length)
      await supabase.storage.from(MESSAGE_IMAGES_BUCKET).remove(imagePaths);
    setMessages((prev) => prev.filter((m) => m.id !== message.id));
  }, []);

  const displayMessages = useMemo(
    () => messages.filter((m) => !m.text.startsWith("heart-")),
    [messages],
  );

  // Per heart text ("heart-<id>"): how many hearted it, and whether I did.
  const { heartCounts, myHeartTexts } = useMemo(() => {
    const counts = new Map<string, number>();
    const mine = new Set<string>();
    messages.forEach((m) => {
      if (!m.text.startsWith("heart-")) return;
      counts.set(m.text, (counts.get(m.text) ?? 0) + 1);
      if (m.author === myUid) mine.add(m.text);
    });
    return { heartCounts: counts, myHeartTexts: mine };
  }, [messages, myUid]);

  const replyTarget = useReplyTargets("messages", displayMessages);
  const { highlightedId, jumpTo, onScrollToIndexFailed } = useJumpToMessage({
    listRef,
    items: displayMessages,
    loadThrough,
  });

  const otherUserLabel = otherUser?.full_name || otherUser?.username || "";

  if (otherUserNotFound) {
    return (
      <ErrorScreen
        icon="account-off"
        title="Nem található"
        text="Ez a felhasználó nem létezik vagy törölte fiókját."
      />
    );
  }

  if (checkingMessaging) {
    return (
      <ThemedView style={styles.centerContainer}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  if (!hasMessagingEnabled || !otherHasMessagingEnabled) {
    return (
      <ThemedView style={styles.container}>
        <MessagingDisabledCard
          myMessagingEnabled={hasMessagingEnabled}
          otherMessagingEnabled={otherHasMessagingEnabled}
          onEnabled={() => {
            // Re-check both users' messaging status
            (async () => {
              if (!myUid || !otherUid) return;

              const [myMessagingEnabled, otherMessagingEnabled] =
                await Promise.all([
                  fetchMessagingEnabled(myUid),
                  fetchMessagingEnabled(otherUid),
                ]);

              if (myMessagingEnabled !== null)
                dispatch(setMessagingEnabled(myMessagingEnabled));
              if (otherMessagingEnabled !== null)
                setOtherHasMessagingEnabled(otherMessagingEnabled);

              if (myMessagingEnabled && otherMessagingEnabled) {
                loadMessages();
              }
            })();
          }}
        />
      </ThemedView>
    );
  }

  if (loading) {
    return (
      <ThemedView style={styles.centerContainer}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoiding}
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 34}
    >
      <ThemedView style={styles.container}>
        <FlatList
          ref={listRef}
          data={displayMessages}
          inverted
          keyExtractor={(item) => item.id.toString()}
          onScrollToIndexFailed={onScrollToIndexFailed}
          renderItem={({ item, index }) => {
            const { message: replyToMessage, deleted: replyToDeleted } = replyTarget(item.reply_to);

            // displayMessages is newest-first, so the message *older* than this
            // one — the one rendered directly above it — is the next entry in
            // the array, not the previous one. Cells in an inverted FlatList are
            // flip-corrected individually, so within a cell anything rendered
            // before the message still appears above it.
            const older = displayMessages[index + 1] ?? null;

            // No older message means this is the start of the conversation as
            // far as the list knows, so it always gets a timestamp.
            const showDateSeparator =
              !older || !isSameCalendarDay(item.created_at, older.created_at);

            // The separator already provides a visual break, so only add the
            // extra gap when there isn't one.
            const showLargeGap =
              !showDateSeparator &&
              !!older &&
              new Date(item.created_at).getTime() - new Date(older.created_at).getTime() >
                LARGE_GAP_THRESHOLD_MS;

            return (
              <View style={showLargeGap ? styles.largeGap : undefined}>
                {showDateSeparator && <DateSeparator date={item.created_at} />}
                <MessageItem
                  message={item}
                  selected={selectedMessageId === item.id}
                  onPress={() =>
                    setSelectedMessageId((prev) => (prev === item.id ? null : item.id))
                  }
                  hearted={heartCounts.has(`heart-${item.id}`)}
                  heartCount={heartCounts.get(`heart-${item.id}`)}
                  heartedByMe={myHeartTexts.has(`heart-${item.id}`)}
                  onToggleHeart={() => toggleHeart(item)}
                  onLongPress={() => setActionsMessage(item)}
                  onSwipeReply={() => setReplyingTo(item)}
                  replyToMessage={replyToMessage}
                  replyToDeleted={replyToDeleted}
                  onReplyPress={replyToMessage ? () => jumpTo(replyToMessage) : undefined}
                  highlighted={highlightedId === item.id}
                  otherUserName={otherUserLabel || undefined}
                />
              </View>
            );
          }}
          contentContainerStyle={styles.messagesList}
          keyboardShouldPersistTaps="handled"
          onEndReached={loadOlderMessages}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            loadingOlder ? <ActivityIndicator style={styles.loadingOlder} /> : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text variant="bodyLarge" style={{textAlign:"center"}}>
                {otherUser
                  ? `Te és ${otherUser.full_name} még nem beszélgettetek az appon belül!`
                  : "Nincs még üzenet"}
              </Text>
            </View>
          }
        />

        {replyingTo && (
          <ReplyPreview
            message={replyingTo}
            authorLabel={replyingTo.author === myUid ? "magadnak" : otherUserLabel}
            onCancel={() => setReplyingTo(null)}
          />
        )}

        <MessageInput
          value={draft}
          onChangeText={setDraft}
          onSend={sendMessage}
          images={pendingImages}
          onImagesChange={setPendingImages}
          onSendGif={sendGif}
          disabled={sending || !hasMessagingEnabled || !otherHasMessagingEnabled}
        />
        {/* Room for the Én/Mi switch over the bottom bar; the keyboard covers the bar. */}
        <View style={{ height: keyboardHeight > 0 ? 0 : MODE_SWITCH_CLEARANCE }} />
      </ThemedView>

      {!!otherUid && (
        <Portal>
          <ReportContentModal
            show={showReportModal}
            setShow={setShowReportModal}
            reportedUserId={otherUid}
            label={otherUserLabel}
          />
        </Portal>
      )}

      {!!otherUid && (
        <Portal>
          <ReportContentModal
            show={!!reportedMessage}
            setShow={(show) => {
              if (!show) setReportedMessage(null);
            }}
            targetType="message"
            targetId={reportedMessage?.id}
            reportedUserId={otherUid}
            label={otherUserLabel}
            excerpt={reportedMessage?.text}
          />
          <BlockUserModal
            show={showBlockModal}
            setShow={setShowBlockModal}
            profileId={otherUid}
            profileName={otherUserLabel}
            onBlocked={() => router.back()}
          />
        </Portal>
      )}

      <MessageActionsSheet
        visible={!!actionsMessage}
        onDismiss={() => setActionsMessage(null)}
        hearted={!!actionsMessage && myHeartTexts.has(`heart-${actionsMessage.id}`)}
        onToggleHeart={
          actionsMessage
            ? () => {
                toggleHeart(actionsMessage);
                setActionsMessage(null);
              }
            : undefined
        }
        onDelete={
          actionsMessage && actionsMessage.author === myUid
            ? () => {
                deleteMessage(actionsMessage);
                setActionsMessage(null);
              }
            : undefined
        }
        onReport={
          actionsMessage && actionsMessage.author !== myUid
            ? () => {
                setReportedMessage(actionsMessage);
                setActionsMessage(null);
              }
            : undefined
        }
        onBlock={
          actionsMessage && actionsMessage.author !== myUid
            ? () => {
                setShowBlockModal(true);
                setActionsMessage(null);
              }
            : undefined
        }
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 0.5,
    borderBottomColor: "#eee",
    elevation: 2,
    zIndex: 10,
  },
  profileHeaderContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flex:1,
    width:"100%",
    marginLeft: 8,
  },
  profileImage: {
    marginRight: 10,
    width: 35,
    height:35,
    borderRadius: 8
  },
  profileName: {
    flexShrink: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  messagesList: {
    flexGrow: 1,
    paddingVertical: 8,
  },
  largeGap: {
    marginTop: Spacing.lg,
  },
  loadingOlder: {
    paddingVertical: 8,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
});
