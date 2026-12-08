import MapSelector from "@/components/MapSelector/MapSelector";
import containerStyle from "@/components/styles";
import TagInput from "@/components/TagInput";
import { useMyLocation } from "@/hooks/useMyLocation";
import locationToCoords from "@/lib/functions/locationToCoords";
import {
  showDialog,
  addSnack,
  hideLoading,
  showLoading,
} from "@/redux/reducers/infoReducer";
import { RootState } from "@/redux/store";
import { CircleType, MediaDataType, UserState } from "@/redux/store.type";
import { supabase } from "@/lib/supabase/supabase";
import { invokeFunction } from "@/lib/supabase/invokeFunction";
import { countBucket, trackEvent } from "@/lib/analytics";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { KeyboardAvoidingView, KeyboardAwareScrollView } from "react-native-keyboard-controller";
import {
  Dialog,
  HelperText,
  Icon,
  IconButton,
  Modal,
  Portal,
  SegmentedButtons,
  Surface,
  Switch,
  Text,
  TextInput,
} from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { Marker } from "../mapView/mapView";
import FiFeMap from "../mapView/FiFeMap";
import { ThemedView } from "../ThemedView";
import BuzinessMediaUpload, {
  BuzinessMediaUploadHandle,
} from "./BuzinessMediaUpload";
import {
  AI_ENHANCE_DESCRIPTION,
  AI_ENHANCE_GLOBAL_NOTE,
  AI_ENHANCE_ICON,
  AI_ENHANCE_LABEL,
} from "@/constants/aiEnhance";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import {
  BuzinessDraftValues,
  draftMatches,
  useBuzinessDraft,
} from "@/hooks/useBuzinessDraft";
import getImagesUrlFromSupabase from "@/lib/functions/getImagesUrlFromSupabase";
import getMediaKind from "@/lib/functions/getMediaKind";
import NewMarkerIcon from "@/assets/images/newMarkerIcon";
import BuzinessItem from "./BuzinessItem";
import { Button } from "../Button";
import ContactEditScreen from "./ContactEditScreen";
import { PostgrestSingleResponse } from "@supabase/supabase-js";
import { Tables } from "@/database.types";
import { useAppTheme } from "@/assets/theme";
import { Spacing } from "@/constants/spacing";
import { BorderRadius } from "@/constants/borderRadius";
import SectionLabel from "./SectionLabel";
import CategoryGrid from "./CategoryGrid";
import IconPickerModal from "./IconPickerModal";
import { buzinessIcon, getCategory } from "@/constants/categories";
import { ThemedText } from "../ThemedText";

interface NewBuzinessInterface {
  title: string;
  description: string;
}
interface BuzinessEditScreenProps {
  editId?: number;
}

type Optional<T, K extends keyof T> = Pick<Partial<T>, K> & Omit<T, K>;
const DEFAULT_RADIUS = 20;

export default function BuzinessEditScreen({
  editId,
}: BuzinessEditScreenProps) {
  const theme = useAppTheme();
  const { uid }: UserState = useSelector((state: RootState) => state.user);
  const dispatch = useDispatch();
  const { prefs, setPref, hydrated: prefsHydrated } = useNotificationPrefs();
  const [categories, setCategories] = useState<string[]>([]);
  const [newBuziness, setNewBuziness] = useState<NewBuzinessInterface>({
    title: "",
    description: "",
  });
  const [contacts, setContacts] = useState<Optional<Tables<"contacts">, "id">[]>(
    [],
  );
  const [defaultContact, setDefaultContact] = useState<number | undefined>();

  // The category, and the icon as a setting of its own: picking a category
  // brings its default icon, which the author can then swap for another.
  const [category, setCategory] = useState<string | null>(null);
  const [icon, setIcon] = useState<string | null>(null);
  const [iconPickerVisible, setIconPickerVisible] = useState(false);
  const [ingyen, setIngyen] = useState(false);
  // Off by default: a listing only leaves the members-only app once its author
  // says so. See the buziness "public" column.
  const [isPublic, setIsPublic] = useState(false);
  const [media, setMedia] = useState<MediaDataType[]>([]);
  const mediaUploadRef = useRef<BuzinessMediaUploadHandle | null>(null);
  const contactEditRef = useRef<{
    saveContacts: () => Promise<
      | PostgrestSingleResponse<unknown>
      | {
          error: string;
        }
      | undefined
    >;
    getContacts: () => Optional<Tables<"contacts">, "id">[];
  }>(null);
  const { myLocation } = useMyLocation();
  const [circle, setCircle] = useState<CircleType | undefined>(undefined);
  const selectedLocation = circle?.location || myLocation?.coords;
  const [loading, setLoading] = useState(false);

  // Everything typed here is kept across an app restart: Android reclaims a
  // backgrounded app whenever it wants the memory, and a form that only lived
  // in this component went with it. See hooks/useBuzinessDraft.ts.
  const { pendingDraft, saveDraft, clearDraft } = useBuzinessDraft(editId);
  // Writes start only once the screen has decided what to show — otherwise the
  // empty first render would save itself over the draft it is about to restore.
  const [draftReady, setDraftReady] = useState(false);
  const draftSettled = useRef(false);

  const currentValues: BuzinessDraftValues = {
    title: newBuziness.title,
    description: newBuziness.description,
    categories,
    category,
    icon,
    ingyen,
    isPublic,
    circle: circle ?? null,
    defaultContact: defaultContact ?? null,
  };

  const applyValues = useCallback((values: BuzinessDraftValues) => {
    setNewBuziness({ title: values.title, description: values.description });
    setCategories(values.categories);
    setCategory(values.category ?? null);
    setIcon(values.icon ?? null);
    setIngyen(values.ingyen);
    setIsPublic(values.isPublic);
    setCircle(values.circle ?? undefined);
    setDefaultContact(values.defaultContact ?? undefined);
  }, []);

  /**
   * A new category brings its default icon — unless the author already picked an
   * icon of their own, which a change of category should not throw away.
   */
  const pickCategory = useCallback(
    (next: string) => {
      const ownIcon = !!icon && icon !== getCategory(category)?.defaultIcon;
      setCategory(next);
      if (!ownIcon) setIcon(getCategory(next)?.defaultIcon ?? null);
    },
    [icon, category],
  );

  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);

  const title = [newBuziness.title, ...categories].join(" $ ");
  const hasContact = contacts.some(
    (c) => !!c && !!c.data && c.data.length > 0,
  );
  const canSubmit = !!(
    newBuziness.title &&
    categories.length > 0 &&
    !!category &&
    newBuziness.description &&
    hasContact
  );

  const save = useCallback(async () => {
    setLoading(true);
    if (!uid) return;

    const contactResponse = await contactEditRef.current?.saveContacts();

    if (contactResponse?.error) {
      dispatch(
        addSnack({
          title:
            "Hiba az elérhetőségek mentése során. Ellenőrizd a mezőket.",
        }),
      );
      setLoading(false);
      return;
    }

    const contactsCheck = await supabase
      .from("contacts")
      .select("id")
      .eq("author", uid);

    if (!contactsCheck.data || contactsCheck.data.length === 0) {
      dispatch(
        addSnack({
          title:
            "Legalább egy elérhetőséget kötelező megadni a biznisz létrehozásához.",
        }),
      );
      setLoading(false);
      return;
    }

    await invokeFunction("create-buziness", {
        body: {
          id: editId,
          ...newBuziness,
          title,
          category,
          icon,
          ingyen,
          public: isPublic,
          author: uid,
          // The chosen circle alone, never `selectedLocation`: that one falls
          // back to the device's GPS so the map preview has something to
          // centre on, and saving through it pinned every "Bárhol" biznisz to
          // wherever its author happened to be standing.
          location: circle?.location
            ? `POINT(${circle.location.longitude} ${circle.location.latitude})`
            : null,
          defaultContact,
        },
      })
      .then(async (res) => {
        const buzinessId = editId ?? res.data?.id;
        if (media.length && buzinessId) {
          const newMedia = await mediaUploadRef.current?.uploadMedia(
            buzinessId,
          );
          if (uid && newMedia)
            await supabase
              .from("buziness")
              .update({
                author: uid,
                images: newMedia
                  .filter((i) => i.status !== "toDelete" && !!i.path)
                  .map((i) =>
                    JSON.stringify({
                      description: i.description,
                      path: i.path,
                      mediaType: getMediaKind(i),
                      fileName: i.fileName,
                      mimeType: i.mimeType,
                    }),
                  ) as string[],
              })
              .eq("id", buzinessId);
        }
        setLoading(false);
        if (res.error) {
          dispatch(
            addSnack({ title: "Hiba történt a biznisz mentése során." }),
          );
          return;
        }
        trackEvent(editId ? "buziness_updated" : "buziness_created", {
          free: ingyen,
          category: category ?? "none",
          customIcon: !!icon && icon !== getCategory(category)?.defaultIcon,
          public: isPublic,
          hasLocation: !!circle?.location,
          media: countBucket(media.length),
        });
        // It is on the server now; the draft would only offer it back.
        clearDraft();
        router.navigate("/user");
      });
  }, [
    defaultContact,
    dispatch,
    editId,
    media.length,
    category,
    icon,
    ingyen,
    isPublic,
    newBuziness,
    circle,
    title,
    uid,
    clearDraft,
  ]);

  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const loadContacts = useCallback(() => {
    if (!uid) return;
    supabase
      .from("contacts")
      .select("*")
      .eq("author", uid)
      .then((res) => {
        if (res.data) {
          setContacts(res.data as Optional<Tables<"contacts">, "id">[]);
        }
      });
  }, [uid]);

  const handleSavePress = useCallback(async () => {
    dispatch(
      showLoading({
        dismissable: false,
        title: "Kérlek várj, amíg a bizniszed feltöltődik",
      }),
    );
    await saveRef.current();
    dispatch(hideLoading());
    loadContacts();
  }, [dispatch, loadContacts]);

  /**
   * Reads the biznisz being edited and puts it in the form. `keepDraft` is
   * what separates opening the screen (where an unsaved draft wins) from
   * throwing that draft away (where the stored row must win).
   */
  const loadBuziness = useCallback(
    async (keepDraft: boolean) => {
      if (!editId || !uid) return;

      const res = await supabase
        .from("buziness")
        .select("*")
        .eq("id", editId);
      const editingBuziness = res?.data?.[0];
      if (!editingBuziness || editingBuziness.author !== uid) {
        setDraftReady(true);
        return;
      }

      const stored: BuzinessDraftValues = {
        title: editingBuziness.title.split(" $ ")[0],
        description: editingBuziness.description,
        categories: editingBuziness.title.split(" $ ").slice(1).filter(Boolean),
        category: editingBuziness.category ?? null,
        icon: editingBuziness.icon ?? null,
        ingyen: !!editingBuziness.ingyen,
        isPublic: !!editingBuziness.public,
        defaultContact: editingBuziness.defaultContact ?? null,
        circle: editingBuziness.location
          ? (() => {
              const cords = locationToCoords(String(editingBuziness.location));
              return {
                location: { latitude: cords[1], longitude: cords[0] },
                radius: editingBuziness.radius || DEFAULT_RADIUS,
              };
            })()
          : null,
      };

      applyValues(stored);
      if (editingBuziness.images)
        setMedia(getImagesUrlFromSupabase(editingBuziness.images));

      if (keepDraft && !draftSettled.current) {
        draftSettled.current = true;
        // A draft that only repeats the stored row is not an unsaved change —
        // restoring it would announce something that never went missing.
        if (pendingDraft && !draftMatches(pendingDraft, stored)) {
          applyValues(pendingDraft);
          announceRestoredDraft();
        } else if (pendingDraft) {
          clearDraft();
        }
      }
      setDraftReady(true);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editId, uid, applyValues, pendingDraft, clearDraft],
  );

  /**
   * Offers the draft back, with a way out: whoever came here to start over
   * should not have to delete a form they did not write.
   */
  const announceRestoredDraft = useCallback(() => {
    dispatch(
      addSnack({
        title: "Folytathatod, ahol abbahagytad.",
        buttonText: "Elvetem",
        onPress: () => {
          clearDraft();
          draftSettled.current = true;
          if (editId) loadBuzinessRef.current?.(false);
          else
            applyValues({
              title: "",
              description: "",
              categories: [],
              category: null,
              icon: null,
              ingyen: false,
              isPublic: false,
              circle: null,
              defaultContact: null,
            });
        },
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, clearDraft, editId, applyValues]);

  // The snack's "Elvetem" outlives the render that created it, and the loader
  // it calls is defined above it.
  const loadBuzinessRef = useRef(loadBuziness);
  useEffect(() => {
    loadBuzinessRef.current = loadBuziness;
  }, [loadBuziness]);

  // A brand new biznisz has nothing to read from the server, so the draft is
  // all there is to restore.
  useEffect(() => {
    if (editId || draftSettled.current) return;
    draftSettled.current = true;
    if (pendingDraft) {
      applyValues(pendingDraft);
      announceRestoredDraft();
    }
    setDraftReady(true);
  }, [editId, pendingDraft, applyValues, announceRestoredDraft]);

  // Keep the draft up to date with the form. Debounced inside the hook, so
  // this runs on every keystroke without touching the disk on every keystroke.
  useEffect(() => {
    if (!draftReady) return;
    saveDraft(currentValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    draftReady,
    newBuziness.title,
    newBuziness.description,
    categories,
    category,
    icon,
    ingyen,
    isPublic,
    circle,
    defaultContact,
  ]);

  useFocusEffect(
    useCallback(() => {
      loadBuzinessRef.current?.(true);
      loadContacts();
    }, [loadContacts]),
  );

  const handleOpenDialog = () => {
    dispatch(showDialog({
      title: "Mihez értesz?",
      text: `Ezen az oldalon fel tudsz venni egy új bizniszt a profilodba.
A te bizniszeid azon hobbijaid, képességeid vagy szakmáid listája, amelyeket meg szeretnél osztani másokkal is.
Ha, mondjuk, futószalagon gyártod a sütiket, és ezt felveszed a bizniszeid közé, a Biznisz oldalon megtalálható leszel a süti kulcsszóval.`,
      onSubmit: ()=>{},
      submitText: "Okés",
    }));
  };

  const surfaceStyle = {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  };

  return (
    <>
      <Stack.Screen
        options={{ title: editId ? "Biznisz szerkesztése" : "Új Biznisz" }}
      />
      <ThemedView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior="padding"
        >
        {/* KeyboardAwareScrollView follows the focused input as it grows while typing (the
            description is multiline), so its last line stays above the keyboard. The Mentés
            bar below the list also covers part of the visible area, hence the larger offset. */}
        <KeyboardAwareScrollView
          bottomOffset={140}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: Spacing.md,
            paddingTop: Spacing.lg,
            paddingBottom: Spacing.xxl,
            gap: Spacing.lg,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: Spacing.sm,
              paddingHorizontal: Spacing.xs,
            }}
          >
            <Text
              variant="bodyMedium"
              style={{ flex: 1, color: theme.colors.onSurfaceVariant }}
            >
              Oszd meg, miben tudsz másoknak segíteni.
            </Text>
            <IconButton
              icon="help-circle-outline"
              size={22}
              onPress={handleOpenDialog}
              accessibilityLabel="Mi ez az oldal?"
            />
          </View>

          <View style={{ gap: Spacing.sm }}>
            <SectionLabel label="Alapadatok" />
            <Surface elevation={1} style={surfaceStyle}>
              <TextInput
                mode="outlined"
                label="Biznisz neve *"
                value={newBuziness.title}
                onChangeText={(t) =>
                  setNewBuziness({ ...newBuziness, title: t })
                }
              />
              <TextInput
                mode="outlined"
                label="Leírás *"
                value={newBuziness.description}
                multiline
                numberOfLines={4}
                onChangeText={(t) =>
                  setNewBuziness({ ...newBuziness, description: t })
                }
              />
            </Surface>
          </View>

          <View style={{ gap: Spacing.sm }}>
            <SectionLabel label="Kategória" required />
            <Surface elevation={1} style={surfaceStyle}>
              <CategoryGrid value={category} onChange={pickCategory} />
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: Spacing.md,
                }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: theme.colors.secondaryContainer,
                  }}
                >
                  <Icon
                    testID="buziness-icon-preview"
                    source={buzinessIcon({ icon, category })}
                    size={28}
                    color={theme.colors.onSecondaryContainer}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText variant="bodyMedium">Ikon</ThemedText>
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {category
                      ? "Ez látszik a térképen és a listában."
                      : "Válassz kategóriát, az ad egy alapértelmezett ikont."}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: Spacing.sm, flexWrap: "wrap" }}>
                <Button
                  testID="buziness-icon-change"
                  mode="contained-tonal"
                  icon="shape-outline"
                  disabled={!category}
                  onPress={() => setIconPickerVisible(true)}
                >
                  Másik ikon
                </Button>
                {!!category && icon !== getCategory(category)?.defaultIcon && (
                  <Button
                    testID="buziness-icon-reset"
                    mode="text"
                    onPress={() => setIcon(getCategory(category)?.defaultIcon ?? null)}
                  >
                    Alapértelmezett
                  </Button>
                )}
              </View>
            </Surface>
          </View>

          <View style={{ gap: Spacing.sm }}>
            <SectionLabel label="Kulcsszavak" required />
            <Surface elevation={1} style={surfaceStyle}>
              <TagInput
                placeholder="Új kulcsszó…"
                onChange={setCategories}
                value={categories}
                suggest
              />
              <HelperText type="info" visible style={{ paddingLeft: 0 }}>
                Pl. süti, kerékpár, programozás
              </HelperText>
            </Surface>
          </View>

          <View style={{ gap: Spacing.sm }}>
            <SectionLabel label="Elérhetőségek" required />
            <Surface elevation={1} style={surfaceStyle}>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Töltsd ki azt, ahol elérhetnek. A csillaggal jelölheted a
                legfontosabbat.
              </Text>
              <ContactEditScreen
                ref={contactEditRef}
                onContactsChange={(newContacts) => setContacts(newContacts)}
                defaultContactId={defaultContact}
                onDefaultContactChange={setDefaultContact}
                showFeaturedToggle
              />
            </Surface>
            {!hasContact && (
              <HelperText
                type="error"
                visible
                style={{ paddingLeft: Spacing.xs }}
              >
                Legalább egy elérhetőség megadása kötelező.
              </HelperText>
            )}
          </View>

          <View style={{ gap: Spacing.sm }}>
            <SectionLabel label="Hol érhető el a bizniszed?" />
            <Surface elevation={1} style={surfaceStyle}>
              <SegmentedButtons
                value={!circle ? "net" : "map"}
                onValueChange={(v) => {
                  if (v === "net") setCircle(undefined);
                  else setMapModalVisible(true);
                }}
                buttons={[
                  { value: "net", label: "Bárhol", icon: "wifi" },
                  { value: "map", label: "Térképen", icon: "map-marker" },
                ]}
              />
              {circle ? (
                <View
                  style={{
                    borderRadius: BorderRadius.md,
                    overflow: "hidden",
                    height: 200,
                  }}
                >
                  <FiFeMap
                    zoomControlEnabled={false}
                    initialCamera={{
                      center:
                        selectedLocation || myLocation?.coords || undefined,
                    }}
                    style={{ width: "100%", height: 200 }}
                    moveOnMarkerPress
                  >
                    {(!!selectedLocation || !!myLocation) && (
                      <Marker
                        coordinate={
                          selectedLocation ||
                          myLocation?.coords || {
                            latitude: 47.4979,
                            longitude: 19.0402,
                          }
                        }
                        anchor={{ x: 0.5, y: 0.5 }}
                      >
                        <NewMarkerIcon width={24} height={24} />
                      </Marker>
                    )}
                  </FiFeMap>
                </View>
              ) : (
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  A bizniszed interneten elérhető vagyis nincs földrajzi helyhez
                  kötve.
                </Text>
              )}
              {circle && (
                <Button
                  mode="contained-tonal"
                  onPress={() => setMapModalVisible(true)}
                >
                  Környék módosítása
                </Button>
              )}
            </Surface>
          </View>

          <View style={{ gap: Spacing.sm }}>
            <SectionLabel label="Képek, videó, zene" optional />
            <Surface elevation={1} style={surfaceStyle}>
              <BuzinessMediaUpload
                media={media}
                setMedia={setMedia}
                buzinessId={editId}
                ref={mediaUploadRef}
              />
            </Surface>
          </View>

          <View style={{ gap: Spacing.sm }}>
            <SectionLabel label="Beállítások" />
            <Surface elevation={1} style={surfaceStyle}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: Spacing.md,
                }}
              >
                <Icon
                  source="charity"
                  size={24}
                  color={theme.colors.primary}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText variant="bodyMedium">Ingyenes / önkéntes biznisz</ThemedText>
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    Jelöld be, ha ingyenesen vagy önkéntesen végzed.
                  </Text>
                </View>
                <Switch
                  value={ingyen}
                  onValueChange={setIngyen}
                  color={theme.colors.nature}
                />
              </View>
              {/* Sharing outside the app: with this on, the biznisz page opens
                  for anybody who has the link — no account, no login — and a
                  link posted on Facebook shows its title and description. */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: Spacing.md,
                }}
              >
                <Icon
                  source="share-variant"
                  size={24}
                  color={theme.colors.primary}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText variant="bodyMedium">Megosztható link</ThemedText>
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    Ha bekapcsolod, bárki megnézheti ezt a bizniszt a linkkel,
                    fiók nélkül is. Megoszthatod közösségi oldalakon.
                  </Text>
                </View>
                <Switch value={isPublic} onValueChange={setIsPublic} />
              </View>
              {/* Global preference, not a property of this biznisz: the same
                  switch is on the search screen and in the profile settings,
                  and the edge function reads it from user_settings when it
                  decides whether to send this text to OpenAI at all. */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: Spacing.md,
                }}
              >
                <Icon
                  source={AI_ENHANCE_ICON}
                  size={24}
                  color={theme.colors.primary}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText variant="bodyMedium">{AI_ENHANCE_LABEL}</ThemedText>
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {AI_ENHANCE_DESCRIPTION} {AI_ENHANCE_GLOBAL_NOTE}
                  </Text>
                </View>
                {/* Until the stored value is in, the hook serves the
                    default (off) — tapping then would write that default over
                    the user's real setting. */}
                <Switch
                  value={prefs.aiEnhance}
                  disabled={!prefsHydrated}
                  onValueChange={(v) => { setPref("aiEnhance", v); }}
                />
              </View>
            </Surface>
          </View>

          <View style={{ gap: Spacing.sm }}>
            <SectionLabel label="Így látják majd mások a bizniszed" />
            <BuzinessItem
              preview
              data={{
                id: editId || 0,
                author: uid || "",
                title:
                  (newBuziness.title || "A biznisz címe") +
                  (categories.length
                    ? " $ " + categories.join(" $ ")
                    : " $ Egy kategória $ Egy másik kategória"),
                description:
                  newBuziness.description ||
                  "Hosszabb leírás hogy miről szól a bizniszed.",
                images: media,
                location: circle
                  ? `POINT(${circle.location.longitude} ${circle.location.latitude})`
                  : null,
                recommendations: 0,
                category,
                icon,
              }}
            />
          </View>
        </KeyboardAwareScrollView>

        <Surface
          elevation={2}
          style={{
            paddingHorizontal: Spacing.lg,
            paddingVertical: Spacing.md,
            borderTopWidth: 1,
            borderTopColor: theme.colors.outlineVariant,
            flexDirection: "row",
          }}
        >
          <Button
            mode="contained"
            icon="check-bold"
            disabled={!canSubmit || loading}
            onPress={handleSavePress}
            style={{ flex: 1, borderRadius: BorderRadius.lg }}
            contentStyle={{ height: 56 }}
            labelStyle={{ fontFamily: "RedHatText-Bold" }}
          >
            Mentés
          </Button>
        </Surface>
        </KeyboardAvoidingView>

        <IconPickerModal
          visible={iconPickerVisible}
          onDismiss={() => setIconPickerVisible(false)}
          category={category}
          value={buzinessIcon({ icon, category })}
          onSelect={setIcon}
        />

        <Portal>
          <Modal
            visible={mapModalVisible}
            onDismiss={() => setMapModalVisible(false)}
            style={{ alignItems: "center" }}
            contentContainerStyle={[
              {
                width: "90%",
                height: "90%",
              },
            ]}
            dismissableBackButton
          >
            <ThemedView style={containerStyle.containerStyle}>
              <MapSelector
                data={circle}
                setData={setCircle}
                setOpen={setMapModalVisible}
                searchEnabled
                markerOnly
              />
            </ThemedView>
          </Modal>
        </Portal>
      </ThemedView>
    </>
  );
}
