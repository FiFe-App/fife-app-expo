import { Tables } from "@/database.types";
import { Link } from "expo-router";
import getMessagePreview from "@/lib/functions/getMessagePreview";
import { getMessageImagePaths } from "@/lib/chat/messageImages";
import { useSignedUrls } from "@/hooks/useSignedUrls";
import { RootState } from "@/redux/store";
import { Image } from "expo-image";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, View, StyleSheet } from "react-native";
import { ActivityIndicator, Card, Icon, Text, useTheme } from "react-native-paper";
import { useSelector } from "react-redux";
import ProfileImage from "../ProfileImage";
import UrlText from "../UrlText";
import { ImageViewerModal } from "./ImageViewerModal";
import { SwipeToReply } from "./SwipeToReply";

// The fields both 1:1 messages and group chat messages have.
type Message = Pick<Tables<"messages">, "id" | "author" | "created_at" | "text" | "reply_to"> & {
  image?: string | null;
  images?: string[] | null;
  gif?: string | null;
};
type AuthorProfile = Pick<Tables<"profiles">, "id" | "full_name" | "username" | "avatar_url">;

const AUTHOR_AVATAR_SIZE = 32;

/** Two taps closer than this are a double tap (the platforms' own window is ~300 ms). */
const DOUBLE_TAP_DELAY = 300;
const HEART_COLOR = "#e0245e";

const MESSAGE_IMAGES_BUCKET = "messageImages";
/** Width of the picture area in a bubble. */
const MEDIA_WIDTH = 220;
const GRID_GAP = 3;
/** A grid shows this many tiles; the last one counts the rest. */
const MAX_GRID_TILES = 4;

interface MessageItemProps {
  message: Message;
  selected: boolean;
  onPress: () => void;
  hearted: boolean;
  /** How many people hearted it; shown next to the heart when more than one. */
  heartCount?: number;
  /** Whether my own heart is on it: a double tap then takes it back, without the heart pop. */
  heartedByMe?: boolean;
  onToggleHeart: () => void;
  /** Opens the message's actions; leave it out when there are none to offer. */
  onLongPress?: () => void;
  /** Swiping the message right starts a reply to it; leave it out where replying is not possible. */
  onSwipeReply?: () => void;
  replyToMessage?: Message | null;
  replyToDeleted?: boolean;
  /** Tapping the quoted message jumps to it. */
  onReplyPress?: () => void;
  /** Briefly marks the message a jump landed on. */
  highlighted?: boolean;
  otherUserName?: string;
  /**
   * Group chats: the message's author. When given, other people's messages get
   * the author's profile picture next to them.
   */
  author?: AuthorProfile | null;
  /**
   * Group chats: first message of a run from the same author — shows the
   * name and picture; the rest of the run only keeps the picture's space.
   */
  showAuthor?: boolean;
}
export function MessageItem({
  message,
  selected,
  onPress,
  hearted,
  heartCount,
  heartedByMe = hearted,
  onToggleHeart,
  onLongPress,
  onSwipeReply,
  replyToMessage,
  replyToDeleted,
  onReplyPress,
  highlighted = false,
  otherUserName,
  author,
  showAuthor = false,
}: MessageItemProps) {
  const theme = useTheme();
  const { uid } = useSelector((state: RootState) => state.user);
  const isMyMessage = message.author === uid;
  const withAuthor = author !== undefined && !isMyMessage;
  const authorName = author?.full_name || author?.username || "Ismeretlen";

  const tapTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The big heart that pops over the bubble when a double tap hearts it.
  const [heartPop] = useState(() => new Animated.Value(0));
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const imagePaths = getMessageImagePaths(message);
  const imageUrls = useSignedUrls(MESSAGE_IMAGES_BUCKET, imagePaths);
  const hasMedia = imagePaths.length > 0 || !!message.gif;

  useEffect(() => {
    return () => {
      if (tapTimeout.current) clearTimeout(tapTimeout.current);
    };
  }, []);

  // A double tap hearts the message wherever it lands, pictures included; a
  // single tap does `onSingleTap` (show the time, or open the picture).
  // (No press follows a long press: the platforms leave it out themselves. A
  // guard here for it used to stay set and swallow the next tap, so the
  // double tap after a long press never came through.)
  const handlePress = (onSingleTap: () => void = onPress) => {
    if (tapTimeout.current) {
      clearTimeout(tapTimeout.current);
      tapTimeout.current = null;
      if (!heartedByMe) {
        heartPop.setValue(0);
        Animated.timing(heartPop, { toValue: 1, duration: 700, useNativeDriver: true }).start();
      }
      onToggleHeart();
    } else {
      tapTimeout.current = setTimeout(() => {
        tapTimeout.current = null;
        onSingleTap();
      }, DOUBLE_TAP_DELAY);
    }
  };

  const handleLongPress = () => {
    if (tapTimeout.current) {
      clearTimeout(tapTimeout.current);
      tapTimeout.current = null;
    }
    onLongPress?.();
  };

  // Show short time if not selected, full timestamp if selected
  const fullTime = new Date(message.created_at).toLocaleString("hu-HU", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const colors = {
    my:    {
      color: theme.colors.onPrimaryContainer,
      backgroundColor: theme.colors.primaryContainer
    },
    their: {
      color: theme.colors.onSurface,
      backgroundColor: theme.colors.elevation.level3
    }
  };

  const content = (
    <View
      style={[
        styles.container,
        isMyMessage ? styles.myMessageContainer : styles.theirMessageContainer,
        withAuthor && styles.withAuthorContainer,
        highlighted && { backgroundColor: theme.colors.secondaryContainer },
        highlighted && styles.highlighted,
      ]}
    >
      {withAuthor && showAuthor && (
        <Text
          variant="labelSmall"
          numberOfLines={1}
          style={[styles.authorName, { color: theme.colors.onSurfaceVariant }]}
        >
          {authorName}
        </Text>
      )}
      {(replyToMessage || replyToDeleted) && (
        <Pressable
          style={styles.replyContainer}
          onPress={onReplyPress}
          disabled={!replyToMessage || !onReplyPress}
          accessibilityRole={replyToMessage && onReplyPress ? "button" : undefined}
          accessibilityHint={replyToMessage && onReplyPress ? "Ugrás az eredeti üzenethez" : undefined}
        >
          <View style={[styles.replyBar, { backgroundColor: theme.colors.primary }]} />
          {replyToMessage ? (
            <View style={{ flex: 1 }}>

              <Text
                variant="bodySmall"
                numberOfLines={1}
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {getMessagePreview(replyToMessage)}
              </Text>
            </View>
          ) : (
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant, fontStyle: "italic" }}
            >
              Törölt üzenetre válaszolt
            </Text>
          )}
        </Pressable>
      )}
      {/* The width cap lives here, not on the Card: on iOS Paper's Surface
          passes it to its inner view too, which then caps the content at 80%
          of the already capped bubble and clips the end of the text. */}
      <View style={styles.bubble}>
        <Card
          mode="contained"
          style={[
            {
              backgroundColor: colors[isMyMessage ? "my" : "their"].backgroundColor
            },
          ]}
          onPress={() => handlePress()}
          onLongPress={handleLongPress}
        >
          <Card.Content style={[styles.content, hasMedia && styles.mediaContent]}>
            {imagePaths.length > 0 && (
              <ImageGrid
                urls={imageUrls}
                withText={!!message.text || !!message.gif}
                onTilePress={(index) => handlePress(() => setViewerIndex(index))}
                onLongPress={handleLongPress}
              />
            )}
            {!!message.gif && (
              <GifView
                url={message.gif}
                withText={!!message.text}
                onPress={() => handlePress()}
                onLongPress={handleLongPress}
              />
            )}
            {!!message.text && (
              <UrlText
                text={message.text}
                style={[
                  { color: colors[isMyMessage ? "my" : "their"].color },
                  hasMedia && styles.textUnderMedia,
                ]}
              />
            )}
          </Card.Content>
        </Card>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.heartPop,
            {
              opacity: heartPop.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                {
                  scale: heartPop.interpolate({
                    inputRange: [0, 0.25, 0.4, 1],
                    outputRange: [0.3, 1.25, 1, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Icon source="heart" size={48} color={HEART_COLOR} />
        </Animated.View>
        {hearted && (
          <View
            testID="message-heart"
            style={[
              styles.heartBadge,
              isMyMessage ? { right: 4 } : { left: 4 },
              { backgroundColor: theme.colors.surface },
            ]}
          >
            <Icon source="heart" size={14} color={HEART_COLOR} />
            {!!heartCount && heartCount > 1 && (
              <Text variant="labelSmall" style={[styles.heartCount, { color: theme.colors.onSurface }]}>
                {heartCount}
              </Text>
            )}
          </View>
        )}
      </View>
      {selected && (
        <Text
          variant="labelSmall"
          style={[styles.time, { color: theme.colors.onSurfaceVariant }]}
        >
          {fullTime}
        </Text>
      )}
    </View>
  );

  const row = !withAuthor ? content : (
    <View style={styles.authorRow}>
      {showAuthor && author ? (
        <Link href={`/user/${author.id}`} asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={authorName}>
            <ProfileImage
              uid={author.id}
              avatar_url={author.avatar_url}
              size={AUTHOR_AVATAR_SIZE}
              style={styles.authorAvatar}
            />
          </Pressable>
        </Link>
      ) : (
        <View style={styles.authorAvatarPlaceholder} />
      )}
      {content}
    </View>
  );

  return (
    <>
      <SwipeToReply enabled={!!onSwipeReply} onReply={() => onSwipeReply?.()}>
        {row}
      </SwipeToReply>
      {imagePaths.length > 0 && (
        <ImageViewerModal
          visible={viewerIndex !== null}
          urls={imageUrls}
          initialIndex={viewerIndex ?? 0}
          onDismiss={() => setViewerIndex(null)}
        />
      )}
    </>
  );
}

interface ImageGridProps {
  urls: (string | null)[];
  withText: boolean;
  onTilePress: (index: number) => void;
  onLongPress: () => void;
}

/** One picture on its own, two side by side, more in a 2×2 grid with a "+N" tile. */
function ImageGrid({ urls, withText, onTilePress, onLongPress }: ImageGridProps) {
  const theme = useTheme();
  const count = urls.length;
  const shown = urls.slice(0, MAX_GRID_TILES);
  const hidden = count - shown.length;

  const tileSize = (index: number) => {
    if (count === 1) return { width: MEDIA_WIDTH, height: MEDIA_WIDTH };
    const half = (MEDIA_WIDTH - GRID_GAP) / 2;
    if (count === 2) return { width: half, height: MEDIA_WIDTH * 0.75 };
    // Three pictures: the first spans the top row.
    if (count === 3 && index === 0) return { width: MEDIA_WIDTH, height: half };
    return { width: half, height: half };
  };

  return (
    <View style={[styles.grid, withText && styles.mediaWithText]}>
      {shown.map((url, index) => {
        const isLast = index === shown.length - 1 && hidden > 0;
        return (
          <Pressable
            key={index}
            onPress={() => onTilePress(index)}
            onLongPress={onLongPress}
            accessibilityRole="imagebutton"
            accessibilityLabel={`Kép ${index + 1} / ${count}`}
            accessibilityHint="Koppints duplán a szívecskéhez"
            style={[tileSize(index), styles.tile, { backgroundColor: theme.colors.surfaceVariant }]}
          >
            {url ? (
              <Image
                source={url}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
            ) : (
              <ActivityIndicator style={StyleSheet.absoluteFill} />
            )}
            {isLast && (
              <View style={styles.moreOverlay}>
                <Text variant="titleLarge" style={styles.moreText}>
                  +{hidden}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

interface GifViewProps {
  url: string;
  withText: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

function GifView({ url, withText, onPress, onLongPress }: GifViewProps) {
  const theme = useTheme();
  const [aspectRatio, setAspectRatio] = useState(1);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="image"
      accessibilityLabel="GIF"
      accessibilityHint="Koppints duplán a szívecskéhez"
      style={[
        styles.tile,
        withText && styles.mediaWithText,
        { width: MEDIA_WIDTH, aspectRatio, backgroundColor: theme.colors.surfaceVariant },
      ]}
    >
      <Image
        source={url}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        autoplay
        cachePolicy="memory-disk"
        onLoad={(e) => {
          const { width, height } = e.source;
          if (width && height) setAspectRatio(Math.max(0.5, Math.min(2, width / height)));
        }}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    marginHorizontal: 8,
  },
  withAuthorContainer: {
    flex: 1,
    marginLeft: 4,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginLeft: 8,
  },
  authorAvatar: {
    width: AUTHOR_AVATAR_SIZE,
    height: AUTHOR_AVATAR_SIZE,
    borderRadius: 8,
    marginTop: 4,
  },
  authorAvatarPlaceholder: {
    width: AUTHOR_AVATAR_SIZE,
  },
  authorName: {
    marginLeft: 4,
    marginBottom: 2,
  },
  myMessageContainer: {
    alignItems: "flex-end",
  },
  theirMessageContainer: {
    alignItems: "flex-start",
  },
  bubble: {
    maxWidth: "80%",
  },
  content: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  mediaContent: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  grid: {
    width: MEDIA_WIDTH,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GRID_GAP,
  },
  tile: {
    borderRadius: 8,
    overflow: "hidden",
  },
  mediaWithText: {
    marginBottom: 6,
  },
  textUnderMedia: {
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  moreOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  moreText: {
    color: "white",
  },
  time: {
    marginLeft: 4,
    marginTop: 4,
  },
  replyContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    maxWidth: "80%",
    marginBottom: 2,
    paddingHorizontal: 4,
  },
  replyBar: {
    width: 3,
    alignSelf: "stretch",
    borderRadius: 2,
  },
  heartBadge: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    bottom: -8,
    borderRadius: 10,
    padding: 2,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  heartPop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  heartCount: {
    marginLeft: 2,
    marginRight: 2,
  },
  highlighted: {
    borderRadius: 12,
  },
});
