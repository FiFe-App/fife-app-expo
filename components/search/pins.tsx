import NewMarkerIcon from "@/assets/images/newMarkerIcon";
import { modeTokens, useAppTheme } from "@/assets/theme";
import { useAppMode } from "@/lib/mode/appMode";
import { BorderRadius } from "@/constants/borderRadius";
import { NearestProfile } from "@/redux/store.type";
import { AVATARS_BUCKET, getAvatarPath, getAvatarThumbnailPath } from "@/lib/functions/avatarPaths";
import { supabase } from "@/lib/supabase/supabase";
import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Marker, type MapMarkerProps } from "../mapView/mapView";
import { Icon, Text } from "react-native-paper";

/** The size of a fife pin (its picture), also what spreadPins keeps them apart by. */
export const FIFE_PIN = 44;

/**
 * The colour of a pin: the butter of the Mi side in a rose contour (a deeper rose when picked),
 * the app's primary pair on the Én side (no contour of its own: a picked pin is ringed in its own
 * colour there).
 */
const usePinColors = () => {
  const theme = useAppTheme();
  const mode = useAppMode();
  if (mode !== "mi") {
    return { bg: theme.colors.primary, fg: theme.colors.onPrimary, ring: theme.colors.nature, ringSelected: theme.colors.nature };
  }
  const tokens = modeTokens.mi[theme.dark ? "dark" : "light"];
  return { bg: tokens.pin, fg: tokens.onPin, ring: tokens.pinRing, ringSelected: tokens.pinRingSelected };
};

/** The contour of a pin: as thick and as big picked as not, only its colour tells it apart. */
const PIN_BORDER = 2;

/** A biznisz on the map: the app's marker, bigger when picked. */
export const BuzinessPin = ({ selected }: { selected: boolean }) => (
  <NewMarkerIcon size={selected ? 30 : 20}/>
);

const SLIMEY = require("@/assets/images/Slimey.png");

/** Where the (small) picture of a profile is: its thumbnail, else the original. */
const avatarUrls = (uid: string, avatarUrl?: string | null) => {
  if (!avatarUrl) return null;
  if (avatarUrl.startsWith("http")) return { thumbnail: avatarUrl, full: avatarUrl };
  const url = (path: string) => supabase.storage.from(AVATARS_BUCKET).getPublicUrl(path).data.publicUrl;
  return {
    thumbnail: url(getAvatarThumbnailPath(uid, avatarUrl)),
    full: url(getAvatarPath(uid, avatarUrl)),
  };
};

/** The pictures to have in the cache before the pins ask for them (thumbnails only). */
export const avatarThumbnailUrls = (profiles: Pick<NearestProfile, "id" | "avatar_url">[]) =>
  profiles.flatMap((p) => {
    const urls = avatarUrls(p.id, p.avatar_url);
    return urls ? [urls.thumbnail] : [];
  });

/**
 * A fife on the map: their profile picture, its contour in another colour when picked. A pin is
 * a picture the map takes of the view, so it has no spinner and no network wait of its own: the thumbnail (cached, see
 * avatarThumbnailUrls), the original if there is none, and the one shared smiley for the people
 * without a picture — a bundled asset, there at once. `onSettled` tells the marker when the
 * picture is final, so it can stop redrawing itself.
 */
export const FifePin = ({
  profile,
  selected,
  onSettled,
}: {
  profile: NearestProfile;
  selected: boolean;
  onSettled?: () => void;
}) => {
  const theme = useAppTheme();
  const pinColors = usePinColors();
  const urls = avatarUrls(profile.id, profile.avatar_url);
  // 0: the thumbnail, 1: the original, 2: the smiley (nothing loaded).
  const [stage, setStage] = useState(0);
  const source = !urls || stage >= 2 ? SLIMEY : stage === 0 ? urls.thumbnail : urls.full;

  useEffect(() => {
    if (source === SLIMEY) onSettled?.();
  }, [source, onSettled]);

  return (
    <View
      style={{
        width: FIFE_PIN,
        height: FIFE_PIN,
        borderRadius: BorderRadius.full,
        borderWidth: selected ? PIN_BORDER : 0,
        borderColor: theme.colors.primary,
          //: (pinColors.ring ?? theme.colors.background),
        overflow: "hidden",
        backgroundColor: theme.colors.surfaceVariant,
      }}
    >
      <Image
        source={source}
        style={{ width: "100%", height: "100%" }}
        contentFit="cover"
        cachePolicy="memory-disk"
        transition={0}
        onLoad={onSettled}
        onError={() => {
          setStage((current) => (current + 1 >= 2 || !urls || urls.full === urls.thumbnail ? 2 : current + 1));
        }}
      />
    </View>
  );
};

/**
 * A marker that redraws itself only while it has to. A map marker with a custom view is a
 * snapshot of that view: left on tracking it is redrawn every frame (slow with many pins), and
 * stopped too early it keeps a half-loaded picture. So it tracks until the picture is `settled`
 * and for a moment after the selection changes (its contour changes colour), then stops.
 */
export const PinMarker = ({
  settled = true,
  selected,
  ...props
}: MapMarkerProps & { settled?: boolean; selected: boolean }) => {
  // The `selected` the snapshot has caught up with.
  const [caughtUp, setCaughtUp] = useState<boolean | null>(null);
  useEffect(() => {
    if (!settled) return;
    const timer = setTimeout(() => setCaughtUp(selected), 400);
    return () => clearTimeout(timer);
  }, [selected, settled]);

  return <Marker {...props} tracksViewChanges={!settled || caughtUp !== selected} />;
};

/**
 * The marker of a fife: tracks its view until the picture has come. It does not change when it
 * is picked (SelectionRingMarker marks that): a redraw of the picture after the pick, while the
 * map zooms and the picture reloads, was caught only now and then, and the pick hardly showed.
 */
export const FifeMarker = ({
  profile,
  ...props
}: MapMarkerProps & { profile: NearestProfile }) => {
  const [settled, setSettled] = useState(false);
  const onSettled = useCallback(() => setSettled(true), []);
  return (
    <PinMarker {...props} selected={false} settled={settled}>
      <FifePin profile={profile} selected={false} onSettled={onSettled} />
    </PinMarker>
  );
};

/** How far the ring of a picked pin stands off the pin, and how thick it is. */
const RING_GAP = 3;
const RING_WIDTH = 3;

/**
 * The mark of the picked fife (or cluster): a ring round its pin, a marker of its own. It is new
 * on every pick, so the map draws it the moment it comes, with nothing to load, instead of having
 * to catch a change in the pin's own picture.
 */
export const SelectionRingMarker = ({ size, ...props }: MapMarkerProps & { size: number }) => {
  const pinColors = usePinColors();
  const outer = size + 2 * (RING_GAP + RING_WIDTH);
  return (
    <PinMarker {...props} selected anchor={{ x: 0.5, y: 0.5 }} zIndex={11}>
      <View
        testID="map-selection-ring"
        pointerEvents="none"
        style={{
          width: outer,
          height: outer,
          borderRadius: BorderRadius.full,
          borderWidth: RING_WIDTH,
          borderColor: pinColors.ringSelected ?? pinColors.bg,
        }}
      />
    </PinMarker>
  );
};

/** The size of a cluster bubble: a little bigger than a fife pin, so it reads as many. */
export const CLUSTER_PIN = 48;

/**
 * Many fifék in one spot, too many for a ring: one bubble with how many they are. In the pin's
 * colours, its contour in another colour when picked, like the pins.
 */
export const ClusterPin = ({ count, selected }: { count: number; selected: boolean }) => {
  const theme = useAppTheme();
  const pinColors = usePinColors();
  return (
    <View
      style={{
        width: CLUSTER_PIN,
        height: CLUSTER_PIN,
        borderRadius: BorderRadius.full,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: PIN_BORDER,
        borderColor: selected
          ? (pinColors.ringSelected ?? pinColors.fg)
          : (pinColors.ring ?? theme.colors.background),
        backgroundColor: pinColors.bg,
      }}
    >
      <Text
        variant="labelLarge"
        style={{ color: pinColors.fg, fontFamily: "RedHatText-Bold" }}
        numberOfLines={1}
      >
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  );
};

/** A request on the map: a heart in a circle, its contour in another colour when picked. */
export const RequestPin = ({ selected, solved }: { selected: boolean; solved: boolean }) => {
  const theme = useAppTheme();
  const pinColors = usePinColors();
  return (
    <View
      style={{
        width: 36,
        height: 36,
        borderRadius: BorderRadius.full,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: PIN_BORDER,
        borderColor: selected
          ? (pinColors.ringSelected ?? pinColors.fg)
          : (pinColors.ring ?? theme.colors.background),
        backgroundColor: solved ? theme.colors.nature : pinColors.bg,
      }}
    >
      <Icon source="hand-heart" size={20} color={solved ? theme.colors.onNature : pinColors.fg} />
    </View>
  );
};
