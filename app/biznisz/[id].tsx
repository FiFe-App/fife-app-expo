import MyLocationIcon from "@/assets/images/myLocationIcon";
import { useAppTheme } from "@/assets/theme";
import CollapsibleText from "@/components/CollapsibleText";
import ErrorScreen from "@/components/ErrorScreen";
import ProfileImage from "@/components/ProfileImage";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import BuzinessRecommendationsModal from "@/components/buziness/BuzinessRecommendationsModal";
import ContactsCard from "@/components/buziness/ContactsCard";
import SectionLabel from "@/components/buziness/SectionLabel";
import Comments from "@/components/comments/Comments";
import type { Comment } from "@/components/comments/comments.types";
import MediaView from "@/components/media/MediaView";
import UrlText from "@/components/UrlText";
import FiFeMap from "@/components/mapView/FiFeMap";
import { LatLng, Marker } from "@/components/mapView/mapView";
import { MyAppbar } from "@/components/MyAppBar";
import CategoryChip from "@/components/CategoryChip";
import { buzinessIcon, getCategory } from "@/constants/categories";
import { BorderRadius } from "@/constants/borderRadius";
import { Spacing } from "@/constants/spacing";
import { Tables } from "@/database.types";
import { useMyLocation } from "@/hooks/useMyLocation";
import toDistanceText from "@/lib/functions/distanceText";
import getDistance from "@/lib/functions/getDistance";
import getImagesUrlFromSupabase from "@/lib/functions/getImagesUrlFromSupabase";
import getMediaKind from "@/lib/functions/getMediaKind";
import getLinkForContact from "@/lib/functions/getLinkForContact";
import locationToCoords from "@/lib/functions/locationToCoords";
import typeToIcon from "@/lib/functions/typeToIcon";
import { shareBuziness } from "@/lib/buziness/buzinessLink";
import ReportContentModal from "@/components/user/ReportContentModal";
import {
  fetchPublicBuziness,
  PublicRecommendation,
} from "@/lib/buziness/fetchPublicBuziness";
import { getJoinHref, getLoginHref } from "@/lib/auth/loginRedirect";
import { RecommendBuzinessButton } from "@/lib/supabase/RecommendBuzinessButton";
import { SaveBuzinessButton } from "@/lib/supabase/SaveBuzinessButton";
import { supabase } from "@/lib/supabase/supabase";
import { addSnack, clearOptions, setOptions } from "@/redux/reducers/infoReducer";
import { RootState } from "@/redux/store";
import {
  BuzinessItemInterface,
  MediaDataType,
  UserState,
} from "@/redux/store.type";
import { PostgrestError } from "@supabase/supabase-js";
import {
  Link,
  router,
  Stack,
  useFocusEffect,
  useGlobalSearchParams,
} from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Platform, ScrollView, useWindowDimensions, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import openMap from "react-native-open-maps";
import {
  ActivityIndicator,
  Appbar,
  Button,
  Icon,
  IconButton,
  Portal,
  Surface,
  Text,
  TouchableRipple,
} from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { MODE_SWITCH_CLEARANCE } from "@/constants/layout";

// Stable empties for a signed-out visitor while the public data is loading.
const NO_COMMENTS: Comment[] = [];
const NO_RECOMMENDATIONS: PublicRecommendation[] = [];

const StatDivider = () => {
  const theme = useAppTheme();
  return (
    <View
      style={{
        width: 1,
        backgroundColor: theme.colors.outlineVariant,
        marginVertical: Spacing.xs,
      }}
    />
  );
};

const StatItem = ({
  value,
  label,
  onPress,
  avatar,
  avatars,
}: {
  value?: string | number | null;
  label: string;
  onPress?: () => void;
  avatar?: { uid: string; url?: string | null };
  avatars?: { uid: string; url?: string | null }[];
}) => {
  const theme = useAppTheme();
  const inner = (
    <View
      style={{
        alignItems: "center",
        paddingVertical: Spacing.xs,
        paddingHorizontal: Spacing.xs,
        // minWidth:0 lets the label ellipsise instead of stretching its column
        // and squeezing the neighbours out of the card.
        minWidth: 0,
      }}
    >
      {avatar ? (
        <ProfileImage
          uid={avatar.uid}
          avatar_url={avatar.url}
          style={{ width: 28, height: 28, borderRadius: BorderRadius.full, marginBottom: 2 }}
        />
      ) : avatars?.length ? (
        // Overlapping stack of the first few faces, same as the profile page's
        // "Megbíznak benne" stat.
        <View style={{ flexDirection: "row", height: 30, alignItems: "center" }}>
          {avatars.slice(0, 3).map((rec, i) => (
            <View
              key={rec.uid}
              style={{
                marginLeft: i === 0 ? 0 : -Spacing.sm,
                borderRadius: BorderRadius.full,
                borderWidth: 2,
                borderColor: theme.colors.surface,
                zIndex: 3 - i,
              }}
            >
              <ProfileImage
                uid={rec.uid}
                avatar_url={rec.url}
                style={{ width: 26, height: 26, borderRadius: BorderRadius.full }}
              />
            </View>
          ))}
        </View>
      ) : (
        <View style={{height:28,justifyContent:"center"}}>
          <Text variant="headlineSmall" style={{ fontWeight: "700", color: theme.colors.primary }}>
            {value}
          </Text>
        </View>
      )}
      <Text
        variant="labelSmall"
        numberOfLines={1}
        ellipsizeMode="tail"
        style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}
      >
        {label}
      </Text>
    </View>
  );
  return onPress ? (
    <TouchableRipple
      onPress={onPress}
      style={{
        flex: 1,
        minWidth: 0,
        alignItems: "center",
        borderRadius: BorderRadius.md,
      }}
    >
      {inner}
    </TouchableRipple>
  ) : (
    <View style={{ flex: 1, minWidth: 0 }}>{inner}</View>
  );
};

export default function Index() {
  const theme = useAppTheme();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const { id: paramId } = useGlobalSearchParams();
  const dispatch = useDispatch();
  const { uid: myUid, userData }: UserState = useSelector(
    (state: RootState) => state.user
  );
  const myAvatarUrl = userData?.avatar_url ?? null;
  const id: number = Number(paramId);
  const [data, setData] = useState<BuzinessItemInterface | undefined>();
  const [defaultContact, setDefaultContact] =
    useState<Tables<"contacts"> | null>();
  const [contacts, setContacts] = useState<Tables<"contacts">[]>([]);

  const [error, setError] = useState<null | Partial<PostgrestError>>(null);
  const [recommendations, setRecommendations] = useState<
    { author: string; avatar_url: string | null }[]
  >([]);
  const [showRecommendsModal, setShowRecommendsModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  // Signed-out visitors only: what get_public_buziness returned, handed to the
  // comments and recommendations views instead of letting them query.
  const [publicComments, setPublicComments] = useState<Comment[] | null>(null);
  const [publicRecommendations, setPublicRecommendations] =
    useState<PublicRecommendation[] | null>(null);
  const iRecommended = recommendations.some((r) => r.author === myUid);
  const location: LatLng | null =
    data?.lat && data?.long
      ? { latitude: data.lat, longitude: data.long }
      : null;
  const categories = data?.title?.split(" $ ");
  const title = categories?.[0];
  const [media, setMedia] = useState<MediaDataType[]>([]);
  // Audio players need the full row width for their controls, so they get
  // their own column below the image/video carousel instead of sharing it.
  const visualMedia = media.filter((item) => getMediaKind(item) !== "audio");
  const audioMedia = media.filter((item) => getMediaKind(item) === "audio");
  const audioItemWidth = windowWidth - Spacing.md * 2;

  const myBuziness = myUid === data?.author;
  // A visitor with no account cannot open a chat, so the in-app message
  // contact is left out for them; every other kind (phone, e-mail, web) works
  // just as well from a shared link.
  // "Rám írhatsz" is a personal offer of support, not a way to reach the
  // biznisz, so it stays on the profile only.
  const visibleContacts = (myUid
    ? contacts
    : contacts.filter((c) => c.type !== "MESSAGE")
  ).filter((c) => c.type !== "I-HELP-YOU");
  const visibleDefaultContact =
    myUid || defaultContact?.type !== "MESSAGE" ? defaultContact : null;
  const { myLocation } = useMyLocation();
  const [commentsCount, setCommentsCount] = useState<number>();
  const isNew = data?.created_at && new Date().getTime() - new Date(data.created_at).getTime() < 1000 * 60 * 60 * 24 * 10;

  const scrollRef = useRef<ScrollView>(null);
  const [tab, setTab] = useState<"overview" | "reviews">("overview");
  // Height of the (non-sticky) header block. Since it sits at y=0, its height
  // equals the sticky tab bar's scroll offset. Measuring the header instead of
  // the sticky tab bar avoids reading a translated/stale Y from the sticky node.
  const [headerHeight, setHeaderHeight] = useState(0);
  const tabBarY = headerHeight + Spacing.xl; // header block has marginBottom: Spacing.xl

  const goToTab = (next: "overview" | "reviews") => {
    setTab(next);
    // allow the new tab content to mount/lay out before scrolling to the tab bar
    setTimeout(() => scrollRef.current?.scrollTo({ y: tabBarY, animated: true }), 50);
  };

  const onShare = async () => {
    const result = await shareBuziness(id, title);
    if (result === "copied") dispatch(addSnack({ title: "Link a vágólapon" }));
    else if (result === "failed")
      dispatch(addSnack({ title: "Nem sikerült megosztani a linket" }));
  };

  const goToMap = () => {
    setTab("overview");
    // allow the overview tab to mount/lay out before scrolling to the map (last element)
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  };

  const distanceMeters =
    myLocation && location
      ? getDistance(
          myLocation.coords.latitude,
          myLocation.coords.longitude,
          location.latitude,
          location.longitude
        )
      : null;
  const distanceText =
    distanceMeters != null ? toDistanceText(distanceMeters / 1000) : null;

  useFocusEffect(
    useCallback(() => {
      if (myBuziness) {
        dispatch(
          setOptions([
            {
              title: "Mentés",
              icon: "pencil",
              onPress: async () => {
                router.push({ pathname: "/biznisz/edit/[editId]", params: { editId: id } });
              },
            },
          ]),
        );
      } else if (myUid) {
        dispatch(
          setOptions([
            {
              title: "Jelentés",
              icon: "alert-octagon",
              onPress: () => setShowReportModal(true),
            },
          ]),
        );
      } else {
        dispatch(clearOptions());
      }

      return () => {
        dispatch(clearOptions());
      };
    }, [dispatch, id, myBuziness, myUid]),
  );

  useFocusEffect(
    useCallback(() => {
      const load = () => {
        setShowRecommendsModal(false);

        if (!id) return;

        // A signed-out visitor has no table access; everything a public
        // biznisz shows comes from one function instead.
        if (!myUid) {
          fetchPublicBuziness(id).then(({ data: pub, error }) => {
            if (error) {
              console.log(error);
              setError(error);
              return;
            }
            if (!pub) {
              setError({
                code: "Lépj be hogy lásd ezt a bizniszt.",
                message:
                  "Ez a biznisz nem található, vagy a gazdája nem osztotta meg nyilvánosan.",
              });
              return;
            }
            const cords = pub.location ? locationToCoords(pub.location) : null;
            setData({
              ...pub,
              images: undefined,
              recommendations: pub.recommendations.length,
              lat: cords?.[1],
              long: cords?.[0],
              distance: 0,
              authorName: pub.profiles.full_name || "???",
              avatarUrl: pub.profiles.avatar_url,
            });
            setRecommendations(
              pub.recommendations.map((r) => ({
                author: r.author,
                avatar_url: r.profiles?.avatar_url ?? null,
              })),
            );
            setPublicRecommendations(pub.recommendations);
            setPublicComments(pub.comments);
            setCommentsCount(pub.comments.length);
            setDefaultContact(pub.contacts.find((c) => c.id == pub.defaultContact));
            setContacts(pub.contacts);
            try {
              if (pub.images) setMedia(getImagesUrlFromSupabase(pub.images));
            } catch {
              console.log("image error");
            }
          });
          return;
        }

        supabase
          .from("buziness")
          .select(
            "*, profiles ( full_name, avatar_url ), buzinessRecommendations!buzinessRecommendations_buziness_id_fkey(author, profiles!buzinessRecommendations_author_fkey(avatar_url))"
          )
          .eq("id", id)
          .maybeSingle()
          .then(({ data, error }) => {
            if (error) {
              console.log(error);
              setError(error);
              return;
            }

            console.log(data);
            
            if (data) {
              const cords = data?.location
                ? locationToCoords(String(data.location))
                : null;
              setData({
                ...data,
                lat: cords?.[1],
                long: cords?.[0],
                distance: 0,
                recommendations: data.buzinessRecommendations?.length ?? 0,
                // Raw JSON strings; parsed into `media` below.
                images: undefined,
                authorName: data?.profiles?.full_name || "???",
                avatarUrl: data?.profiles?.avatar_url,
              });



              setRecommendations(
                data?.buzinessRecommendations?.map((pr) => ({
                  author: pr.author,
                  avatar_url: pr.profiles?.avatar_url ?? null,
                })) ?? []
              );

              if (data.author){
                supabase
                  .from("contacts")
                  .select("*")
                  .eq("author", data.author)
                  .then((res) => {
                    console.log("contact res",res);
                    
                    const fetched = res.data ?? [];
                    
                    setDefaultContact(fetched.find(c=>c.id==data.defaultContact));
                    if (fetched.length > 0) {
                      setContacts(fetched);
                    }
                  });
              }} else{
                setError(
                  myUid
                    ? {
                        code: "jaj basszus",
                        message: "Ez a biznisz nem található",
                      }
                    : {
                        code: "Lépj be hogy lásd ezt a bizniszt.",
                        message:
                          "Ez a biznisz nem található, vagy a gazdája nem osztotta meg nyilvánosan.",
                      },
                );}

              try {
                if (data?.images) setMedia(getImagesUrlFromSupabase(data.images));
              } catch (error) {
                console.log("image error");
                
              }
              
          });

        supabase
          .from("comments")
          .select("count")
          .eq("key", "buziness/" + id)
          .single()
          .then((res) => {
            setCommentsCount(res.data?.count);
          });
      };
      load();
      return () => {
        setShowRecommendsModal(false);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, myUid])
  );

  return (
    <>
      <Stack.Screen options={{
        header: () => <MyAppbar
          title="Biznisz"
          actions={
            data?.public ? (
              <Appbar.Action
                icon="share-variant"
                accessibilityLabel="Biznisz megosztása"
                onPress={onShare}
              />
            ) : undefined
          }
          style={{ elevation: 0, shadowOpacity: 0, borderBottomWidth: 0 }} />
      }} />
      {/* iOS keyboard handling comes from the ScrollView's
          automaticallyAdjustKeyboardInsets (below); this app is edge-to-edge on
          Android where that prop is a no-op and the window does not resize, so
          Android needs an active KeyboardAvoidingView instead. enabled per-OS so
          neither platform double-compensates. */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        enabled={Platform.OS === "android"}
      >
      <ThemedView style={{ flex: 1 }}>
        {!data && !error && (
          <View style={{ paddingTop: Spacing.xxxl, alignItems: "center" }}>
            <ActivityIndicator />
          </View>
        )}
        {!!error && (
          <ErrorScreen
            icon="alert"
            title={error.code}
            text={error.message}
            action={
              myUid ? undefined : (
                <View style={{ gap: Spacing.sm, alignItems: "stretch" }}>
                  {/* Belépés után ide tér vissza, nem a főoldalra. */}
                  <Link asChild href={getLoginHref(`/biznisz/${id}`)}>
                    <Button mode="contained">Belépek</Button>
                  </Link>
                  <Link asChild href={getJoinHref(`/biznisz/${id}`)}>
                    <Button mode="outlined">Csatlakozom</Button>
                  </Link>
                </View>
              )
            }
          />
        )}
        {!!id && !!data && (
          <ScrollView
            ref={scrollRef}
            stickyHeaderIndices={[1]}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: Spacing.xxl + MODE_SWITCH_CLEARANCE, minHeight: windowHeight+ 100 }}
          >
            {/* HEADER (index 0) */}
            <View
              style={{ marginBottom: Spacing.xl }}
              onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
            >
              {/* HERO */}
              <ThemedView
                style={{
                  paddingHorizontal: Spacing.md,
                  paddingTop: Spacing.xxl,
                  gap: Spacing.xl,
                }}
              >
                {/* Title + chips + byline */}
                <View style={{ gap: Spacing.sm }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.md }}>
                    {(!!data.icon || !!getCategory(data.category)) && (
                      <View
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: 26,
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: theme.colors.secondaryContainer,
                        }}
                      >
                        <Icon
                          testID="buziness-detail-icon"
                          source={buzinessIcon(data)}
                          size={30}
                          color={theme.colors.onSecondaryContainer}
                        />
                      </View>
                    )}
                    <ThemedText variant="headlineLarge" style={{ flex: 1 }}>{title}</ThemedText>
                  </View>

                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: Spacing.xs,
                    }}
                  >
                    {!!getCategory(data.category) && (
                      <CategoryChip
                        key="category-main"
                        icon={getCategory(data.category)?.defaultIcon}
                        iconColor={theme.colors.onSecondaryContainer}
                        style={{ backgroundColor: theme.colors.secondaryContainer }}
                        textStyle={{ color: theme.colors.onSecondaryContainer }}
                      >
                        {getCategory(data.category)?.name ?? ""}
                      </CategoryChip>
                    )}
                    {!!isNew && (
                      <CategoryChip key="category-new" style={{ backgroundColor: theme.colors.tertiary }} textStyle={{ color: theme.colors.onTertiary }}>új</CategoryChip>
                    )}
                    {!!data.ingyen && (
                      <CategoryChip key="category-ingyen" style={{ backgroundColor: theme.colors.nature }} textStyle={{ color: theme.colors.onNature }}>ingyenes</CategoryChip>
                    )}
                    {categories?.slice(1).map((e, i) => {
                      if (e.trim())
                        return (
                          <CategoryChip key={"category" + i}>{e}</CategoryChip>
                        );
                    })}
                  </View>

                </View>

                {/* Description */}
                {!!data.description && (
                  <CollapsibleText style={{ paddingHorizontal: 0, paddingVertical: Spacing.xs }}>
                    <UrlText text={data.description} style={{ fontSize: 15, lineHeight: 22 }} />
                  </CollapsibleText>
                )}

                {/* Stats card */}
                <Surface
                  style={{
                    flexDirection: "row",
                    borderRadius: BorderRadius.lg,
                    paddingVertical: Spacing.md,
                    // Room for four columns on a narrow phone: the author, the
                    // recommendations, the reviews and the distance.
                    paddingHorizontal: Spacing.sm,
                    width: "100%",
                  }}
                  elevation={1}
                >
                  {/* Whose biznisz this is comes first and always: it used to
                      give up its place to the distance whenever the viewer's
                      location was known, which is most of the time — so the
                      one thing every reader wants was the one thing missing. */}
                  <StatItem
                    avatar={{ uid: data.author, url: data.avatarUrl }}
                    label={data.authorName ?? ""}
                    onPress={() =>
                      router.push(
                        myUid
                          ? {
                              pathname: "/user/[uid]",
                              params: { uid: data.author },
                            }
                          : getLoginHref(`/user/${data.author}`),
                      )
                    }
                  />

                    {recommendations.length > 0 &&<>
                    
                    <StatDivider />
                    <StatItem
                      value={recommendations.length}
                      avatars={recommendations.map((rec) => ({
                        uid: rec.author,
                        url: rec.avatar_url,
                      }))}
                      label="Ajánlás"
                      onPress={
                        recommendations.length
                          ? () => setShowRecommendsModal(true)
                          : undefined
                      }
                    />
                    </>}

                  
                  {!!commentsCount && commentsCount > 0 && <>
                    <StatItem
                      value={commentsCount ?? 0}
                      label="Vélemény"
                      onPress={() => goToTab("reviews")}
                    />
                    <StatDivider />
                  </>}

                  {!!distanceText && (
                    <>
                      <StatDivider />
                      <StatItem
                        value={distanceText}
                        label="Távolság"
                        onPress={data.location ? goToMap : undefined}
                      />
                    </>
                  )}
                </Surface>

                {/* Primary CTA + secondary actions */}
                <View style={{ gap: Spacing.sm }}>
                  {myBuziness ? (
                    <Link asChild href={{ pathname: "/biznisz/edit/[editId]", params: { editId: id } }}>
                      <Button
                        mode="contained-tonal"
                        icon="pencil"
                        style={{ borderRadius: BorderRadius.pill, width: "100%" }}
                      >
                        Biznisz szerkesztése
                      </Button>
                    </Link>
                  ) : visibleDefaultContact ? (
                    <Link asChild href={getLinkForContact(visibleDefaultContact)}>
                      <Button
                        mode="contained"
                        icon={typeToIcon(visibleDefaultContact.type)}
                        contentStyle={{ height: 50 }}
                        labelStyle={{ fontSize: 16 }}
                        style={{ borderRadius: BorderRadius.pill, width: "100%" }}
                      >
                        {visibleDefaultContact.title || (visibleDefaultContact.type=="MESSAGE" ? "Üzenet" : visibleDefaultContact?.data)}
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      mode="contained"
                      icon="card-account-phone"
                      contentStyle={{ height: 50 }}
                      labelStyle={{ fontSize: 16 }}
                      style={{ borderRadius: BorderRadius.pill, width: "100%" }}
                      disabled={visibleContacts.length === 0}
                      onPress={() => goToTab("overview")}
                    >
                      Kapcsolat
                    </Button>
                  )}

                  {!myBuziness && !myUid && (
                    <Link asChild href={getJoinHref(`/biznisz/${id}`)}>
                      <Button
                        mode="outlined"
                        icon="account-plus"
                        style={{ borderRadius: BorderRadius.pill, width: "100%" }}
                      >
                        Csatlakozz, hogy ajánlhasd
                      </Button>
                    </Link>
                  )}

                  {!myBuziness && !!myUid && (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm }}>
                      <RecommendBuzinessButton
                        buzinessId={id}
                        mode="outlined"
                        style={{ flex: 1, borderRadius: BorderRadius.pill }}
                        recommended={iRecommended}
                        setRecommended={(recommendedByMe) => {
                          if (myUid) {
                            if (recommendedByMe)
                              setRecommendations([
                                ...recommendations,
                                { author: myUid, avatar_url: myAvatarUrl },
                              ]);
                            else
                              setRecommendations(
                                recommendations.filter((r) => r.author !== myUid)
                              );
                          }
                        }}
                      />
                      <SaveBuzinessButton buzinessId={id} />
                    </View>
                  )}
                </View>
              </ThemedView>

              {/* MEDIA — horizontal carousel of images and videos */}
              {visualMedia.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginTop: Spacing.xl }}
                  contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: Spacing.sm }}
                >
                  {visualMedia.map((item, ind) => (
                    <View key={"media-" + ind} style={{ width: 160 }}>
                      <MediaView media={item} width={160} height={160} />
                      {!!item.description && (
                        <Text
                          variant="labelSmall"
                          numberOfLines={1}
                          style={{ color: theme.colors.onSurfaceVariant, paddingTop: Spacing.xs }}
                        >
                          {item.description}
                        </Text>
                      )}
                    </View>
                  ))}
                </ScrollView>
              )}

              {/* Other media (audio) — stacked in a column below */}
              {audioMedia.length > 0 && (
                <View style={{ marginTop: Spacing.xs, paddingHorizontal: Spacing.md, gap: Spacing.sm }}>
                  {audioMedia.map((item, ind) => (
                    <View key={"audio-" + ind}>
                      <MediaView media={item} width={audioItemWidth} />
                      {!!item.description && (
                        <Text
                          variant="labelSmall"
                          numberOfLines={1}
                          style={{ color: theme.colors.onSurfaceVariant, paddingTop: Spacing.xs }}
                        >
                          {item.description}
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              )}

            </View>

            {/* TAB BAR (sticky index 1) */}
            <View>
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: theme.colors.background,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.colors.outlineVariant,
                }}
              >
                {(
                  [
                    { key: "overview", label: "Áttekintés" },
                    {
                      key: "reviews",
                      label: commentsCount
                        ? `Vélemények (${commentsCount})`
                        : "Vélemények",
                    },
                  ] as const
                ).map((t) => {
                  const active = tab === t.key;
                  return (
                    <TouchableRipple key={t.key} style={{ flex: 1 }} onPress={() => setTab(t.key)}>
                      <View
                        style={{
                          alignItems: "center",
                          paddingVertical: Spacing.md,
                          borderBottomWidth: 2,
                          borderBottomColor: active ? theme.colors.primary : "transparent",
                        }}
                      >
                        <Text
                          variant="labelLarge"
                          style={{ color: active ? theme.colors.onSurface : theme.colors.onSurfaceVariant }}
                        >
                          {t.label}
                        </Text>
                      </View>
                    </TouchableRipple>
                  );
                })}
              </View>
            </View>

            {/* TAB CONTENT (index 2) */}
            {/* minHeight keeps the content below the sticky tab bar at least a
                screenful tall, so jumping to a tab can always scroll the tab
                bar up to the top even when a tab's content is short. */}
            <View style={{ paddingTop: Spacing.xl, minHeight: windowHeight/2, flex:1 }}>
              {tab === "overview" ? (
                <View style={{ gap: Spacing.xl }}>
                  {visibleContacts.length > 0 && (
                    <View style={{ paddingHorizontal: Spacing.md, gap: Spacing.sm }}>
                      <SectionLabel label="Elérhetőségek" />
                      <ContactsCard contacts={visibleContacts} />
                    </View>
                  )}

                  {!!data.location && (
                    <View style={{ paddingHorizontal: Spacing.md, gap: Spacing.sm }}>
                      <SectionLabel label="Helyzete" />
                      <View
                        style={{
                          height: 240,
                          borderRadius: BorderRadius.lg,
                          overflow: "hidden",
                        }}
                      >
                        <FiFeMap
                          style={{ width: "100%", height: "100%" }}
                          initialCamera={location ? { center: location } : undefined}
                        >
                          {location && <Marker coordinate={location} />}
                          {myLocation && (
                            <Marker
                              centerOffset={{ x: 10, y: 10 }}
                              coordinate={myLocation?.coords}
                              style={{ justifyContent: "center", alignItems: "center" }}
                            >
                              <MyLocationIcon style={{ width: 20, height: 20 }} />
                            </Marker>
                          )}
                        </FiFeMap>
                        {location && (
                          <IconButton
                            icon="directions"
                            containerColor={theme.colors.tertiary}
                            iconColor={theme.colors.onTertiary}
                            mode="contained"
                            onPress={() =>
                              openMap({
                                latitude: location.latitude,
                                longitude: location.longitude,
                                navigate: true,
                                start: "My Location",
                                travelType: "public_transport",
                                end: location.latitude + "," + location.longitude,
                              })
                            }
                            style={{ right: Spacing.xs, bottom: Spacing.xs, position: "absolute" }}
                          />
                        )}
                      </View>
                    </View>
                  )}

                  {visibleContacts.length === 0 && !data.location && (
                    <ThemedText
                      style={{
                        textAlign: "center",
                        color: theme.colors.onSurfaceVariant,
                        padding: Spacing.lg,
                      }}
                    >
                      Nincs megadva elérhetőség vagy helyszín.
                    </ThemedText>
                  )}
                </View>
              ) : (
                <View style={{ paddingHorizontal: Spacing.md}}>
                  <Comments
                    path={"buziness/" + id}
                    placeholder="Mondd el a véleményed"
                    publicComments={myUid ? undefined : publicComments ?? NO_COMMENTS}
                  />
                </View>
              )}
            </View>
          </ScrollView>
        )}
        {!!myUid && !myBuziness && !!data && (
          <Portal>
            <ReportContentModal
              show={showReportModal}
              setShow={setShowReportModal}
              targetType="biznisz"
              targetId={id}
              reportedUserId={data.author}
              label={title ?? ""}
              excerpt={[title, data.description].filter(Boolean).join("\n")}
            />
          </Portal>
        )}
        {!!title && (
          <Portal>
            <BuzinessRecommendationsModal
              show={showRecommendsModal}
              setShow={setShowRecommendsModal}
              id={id}
              name={title}
              preloaded={myUid ? undefined : publicRecommendations ?? NO_RECOMMENDATIONS}
            />
          </Portal>
        )}
      </ThemedView>
      </KeyboardAvoidingView>
    </>
  );
}
