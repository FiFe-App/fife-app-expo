import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { Icon, Text, ThemeProvider } from "react-native-paper";
import { Spacing } from "@/constants/spacing";
import { BorderRadius } from "@/constants/borderRadius";
import { useBreakpoint } from "@/components/layout/ResponsiveLayout";
import { Link, Redirect, useNavigation, type Href } from "expo-router";
import { DELETE_ACCOUNT_URL, LEGAL_DOCUMENTS } from "@/constants/legal";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { KeyboardScrollView } from "@/components/KeyboardScrollView";
import { EmotionCheckCardView } from "@/components/EmotionCheckCard";
import { ToDoListView } from "@/components/ToDoList";
import type { TaskItem } from "@/redux/store.type";
import { RootState } from "@/redux/store";
import { UserState } from "@/redux/store.type";
import { useDispatch, useSelector } from "react-redux";
import Smiley from "@/components/Smiley";
import { getTheme, modeTokens, useAppTheme } from "@/assets/theme";
import { MODE_COPY } from "@/components/navigation/ModeCard";
import { enModeIcon, miModeIcon } from "@/components/navigation/modeIcons";
import type { AppMode } from "@/lib/mode/appMode";
import { SvgXml } from "react-native-svg";
import { LandingBackground } from "@/components/landing/LandingBackground";
import { LandingComments } from "@/components/landing/LandingComments";
import { setStatusBarColor } from "@/redux/reducers/infoReducer";
import { Logo } from "@/components/Logo";

const HEADER_HEIGHT = 64;

/** Floating, translucent bar over the page: logo left, the two ways in on the right. */
const LandingHeader = () => {
  const theme = useAppTheme();
  const { isDesktop, screenPadding } = useBreakpoint();
  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: theme.dark ? "rgba(30, 27, 22, 0.72)" : "rgba(255, 248, 238, 1)",
          borderBottomColor: theme.colors.outlineVariant,
          paddingHorizontal: screenPadding,
        },
        Platform.OS === "web" &&
          ({ backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)" } as object),
      ]}
    >
      <View style={styles.headerInner}>
        <Link href="/" asChild>
          <Pressable style={styles.brand} accessibilityRole="link" accessibilityLabel="FiFe App">
            <Smiley style={{ width: 34, height: 34 }} />
            <Logo style={{ width: isDesktop ? 150 : 120, height: 30 }} />
          </Pressable>
        </Link>
        <View style={styles.headerActions}>
          {isDesktop && (
            <Link asChild href="https://play.google.com/store/apps/details?id=com.fife.app">
              <Button mode="outlined" compact style={styles.pill}>
                Letöltöm Androidra
              </Button>
            </Link>
          )}
          <Link asChild href="/login">
            <Button mode="contained" compact style={styles.pill}>
              Bejelentkezem
            </Button>
          </Link>
        </View>
      </View>
    </View>
  );
};

const HERO_IMAGE_RATIO = 3186 / 1628;

const TRUST_POINTS = ["Neked", "Közösség", "Ingyenesen"];

/**
 * First screen: headline, the two ways in and a short trust line on the left,
 * the big illustration on the right. On wide screens it fills the viewport,
 * with a hint to scroll on.
 */
const Hero = () => {
  const theme = useAppTheme();
  const { screenPadding } = useBreakpoint();
  const { width, height } = useWindowDimensions();
  const wide = width > 860;

  return (
    <View
      style={{
        marginHorizontal: screenPadding + (wide ? 0 : Spacing.sm),
        minHeight: wide ? Math.max(height, 640) : undefined,
        paddingTop: HEADER_HEIGHT + (wide ? Spacing.xxxl : Spacing.xl),
        paddingBottom: wide ? 72 : Spacing.xxxl,
        justifyContent: "center",
      }}
    >
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          alignItems: "center",
          gap: wide ? 48 : Spacing.xxl,
        }}
      >
        <View
          style={{
            flex: wide ? 1 : undefined,
            minWidth: 0,
            width: "100%",
            gap: Spacing.lg,
            zIndex: 2,
            alignItems: wide ? "stretch" : "center",
          }}
        >
          <Text
            variant={wide ? "displayLarge" : "displaySmall"}
            style={{ fontWeight: "700", textAlign: wide ? "left" : "center" }}
          >
            Közösségi oldal, ami törődik veled.
          </Text>
          <Text
            variant="headlineSmall"
            style={{ color: theme.colors.onSurfaceVariant, textAlign: wide ? "left" : "center" }}
          >
            Segítség a zsebedben
          </Text>
          <View
            style={[
              // Wrapping only when in a row: a wrapping column shrinks to its content and leaves the buttons off-centre.
              { flexDirection: wide ? "row" : "column", flexWrap: wide ? "wrap" : "nowrap", gap: Spacing.md, marginTop: Spacing.sm },
              !wide && styles.narrowActions,
            ]}
          >
            <Link asChild href="https://play.google.com/store/apps/details?id=com.fife.app">
              <Button type="secondary" big style={styles.pill}>
                Letöltöm Androidra
              </Button>
            </Link>
            <Link asChild href="/csatlakozom">
              <Button mode="contained" big style={styles.pill}>
                Regisztrálok weben
              </Button>
            </Link>
            <Link asChild href="/login">
              <Button mode="outlined" big style={styles.pill}>
                Bejelentkezem weben
              </Button>
            </Link>
          </View>
          <View style={[styles.trustRow, !wide && { justifyContent: "center" }]}>
            {TRUST_POINTS.map((p, i) => (
              <Fragment key={p}>
                {i > 0 && (
                  <Text aria-hidden variant="labelLarge" style={{ color: theme.colors.secondary }}>
                    •
                  </Text>
                )}
                <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }}>
                  {p}
                </Text>
              </Fragment>
            ))}
          </View>
        </View>
        <View style={{ flex: wide ? 1.1 : undefined, width: "100%" }}>
          {/* Wider than its column on big screens, reaching left into the gap, so it stays whole. */}
          <Image
            source={require("@/assets/images/HeroImage.png")}
            contentFit="contain"
            style={{
              width: wide ? "120%" : "100%",
              marginLeft: wide ? "-20%" : 0,
              aspectRatio: HERO_IMAGE_RATIO,
            }}
          />
        </View>
      </View>
      {wide && (
        <View pointerEvents="none" style={styles.scrollHint}>
          <Icon source="chevron-down" size={28} color={theme.colors.onSurfaceVariant} />
        </View>
      )}
    </View>
  );
};

const Trust = () => {
  const { isDesktop, screenPadding } = useBreakpoint();
  return (
    <View style={{ marginHorizontal: screenPadding }}>
      <ThemedView
        style={[{ paddingVertical: Spacing.lg, alignItems: "flex-start" }, styles.clear]}
        responsive={800}
      >
        <View
          style={[
            isDesktop && [styles.flex1, {}],
            { gap: Spacing.lg, width: "100%", alignItems: "center" },
          ]}
        >
          <Text variant="displayMedium">
            Bizalom és biztonság
          </Text>
          <Text variant="bodyLarge">
            A FiFe App bizalmi láncot épít fel. Ha valakiben megbíznak a
            barátaid, te is bízhatsz benne. Így épül fel a közösség, amelyre
            számíthatsz.
          </Text>
        </View>
        <View
          style={[
            styles.flex1,
            styles.rightSide,
            { width: "100%", justifyContent: "center" },
          ]}
        >
          <Image
            source={require("@/assets/images/trust-connections.png")}
            contentFit="contain"
            style={{
              width: "100%",
              minHeight: 150,
              zIndex: 20,
            }}
          />
        </View>
      </ThemedView>
    </View>
  );
};
type ModeSectionProps = {
  mode: AppMode;
  title: string;
  body: string;
  features: string[];
  visual: ReactNode;
  /** Put the visual on the left on wide screens. */
  visualFirst?: boolean;
};

/**
 * One side of the app as a full-width chapter in that side's own colours:
 * a chip like the Én / Mi switch, a headline, a short text, what you can do
 * there, and a picture. On narrow screens the picture goes on top.
 */
const ModeSection = ({ mode, title, body, features, visual, visualFirst }: ModeSectionProps) => {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const { screenPadding } = useBreakpoint();
  const wide = width > 860;
  const tone = theme.dark ? "dark" : "light";
  const { accent, switchActive } = modeTokens[mode][tone];
  const copy = MODE_COPY[mode];
  const bandColor = mode === "en" ? `${switchActive}${theme.dark ? "66" : "73"}` : theme.colors.background;

  const align = wide ? "left" : "center";
  const text = (
    <View
      style={{
        flex: wide ? 1 : undefined,
        gap: Spacing.lg,
        maxWidth: wide ? 460 : undefined,
        alignItems: wide ? "stretch" : "center",
      }}
    >
      <View style={[styles.modeChip, { backgroundColor: switchActive }, !wide && { alignSelf: "center" }]}>
        <SvgXml xml={mode === "en" ? enModeIcon : miModeIcon} width={mode === "en" ? 20 : 24} height={20} />
        <Text variant="labelLarge" style={{ color: accent, fontWeight: "700" }}>
          {copy.name}
        </Text>
        <Text variant="labelLarge" style={{ color: theme.colors.onSurface }}>
          · {copy.title}
        </Text>
      </View>
      <Text variant={wide ? "displaySmall" : "headlineLarge"} style={{ textAlign: align }}>
        {title}
      </Text>
      <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, textAlign: align }}>
        {body}
      </Text>
      {/* Centred as a block on phones; the bullets themselves stay in a straight line. */}
      <View style={{ gap: Spacing.sm, alignSelf: wide ? "stretch" : "center" }}>
        {features.map((f) => (
          <View key={f} style={styles.featureRow}>
            <View style={[styles.featureDot, { backgroundColor: theme.colors.onSurface }]} />
            <Text variant="bodyLarge">{f}</Text>
          </View>
        ))}
      </View>
    </View>
  );
  const picture = (
    <View style={{ flex: wide ? 1 : undefined, width: "100%", alignItems: "center" }}>{visual}</View>
  );

  return (
    <View
      style={{
        width: "100%",
        alignItems: "center",
        backgroundColor: bandColor,
        paddingVertical: wide ? 88 : 48,
        paddingHorizontal: screenPadding + Spacing.lg,
        zIndex: 1,
      }}
    >
      <View
        style={{
          width: "100%",
          maxWidth: 1000,
          flexDirection: wide ? "row" : "column",
          alignItems: "center",
          justifyContent: "space-between",
          gap: wide ? 64 : Spacing.xxxl,
        }}
      >
        {wide && !visualFirst ? (
          <>
            {text}
            {picture}
          </>
        ) : (
          <>
            {picture}
            {text}
          </>
        )}
      </View>
    </View>
  );
};

const DEMO_TASKS: TaskItem[] = [
  { id: "demo-1", title: "Sétálni egyet a parkban", checked: false },
  { id: "demo-2", title: "Felhívni anyát", checked: false },
  { id: "demo-3", title: "Kitakarítani az erkélyt", checked: false },
];

/**
 * A live taste of the Én side, made of the app's own mood card and to-do
 * list. Everything stays in this component's state: nothing is saved.
 */
const EnPreview = () => {
  const theme = useAppTheme();
  const [log, setLog] = useState<{ rate: number; note?: string } | undefined>();
  const [tasks, setTasks] = useState<TaskItem[]>(DEMO_TASKS);
  // Remounting the pieces restarts the demo from scratch.
  const [round, setRound] = useState(0);
  const touched = !!log || tasks !== DEMO_TASKS;

  const reset = () => {
    setLog(undefined);
    setTasks(DEMO_TASKS);
    setRound((r) => r + 1);
  };

  return (
    <View
      key={round}
      style={[styles.preview, { backgroundColor: theme.colors.background }]}
    >
      <EmotionCheckCardView
        todayLog={log}
        showForm={!log}
        onSave={(rate, note) => setLog({ rate, note })}
      />
      <ToDoListView
        tasks={tasks}
        onToggle={(task) =>
          setTasks((all) => all.map((t) => (t.id === task.id ? { ...t, checked: !t.checked } : t)))
        }
        onAdd={(task) => setTasks((all) => [task, ...all])}
      />
    </View>
  );
};

const EnMode = () => (
  <ModeSection
    mode="en"
    title="Adj magadnak teret és időt!"
    body="Itt vár egy csendes, offline sarok, ahol magaddal tudsz foglalkozni. Amit itt csinálsz, azt senki más nem látja."
    features={["Napló a gondolataidnak", "Hangulatkövetés napról napra", "Lusta lista"]}
    visual={<EnPreview />}
  />
);

const MiMode = () => {
  const theme = useAppTheme();
  return (
    <ThemeProvider theme={getTheme(theme.dark, "mi")}>
      <ModeSection
        mode="mi"
        visualFirst
        title="Kérjünk egymástól segítséget!"
        body="Célunk, hogy a nagyvárosokban is megteremtsük a kisközösségek biztonságát, közelségét. Egy levegőt szívunk, tartsunk össze!"
        features={["A környékeden élők", "Kérdések és kérések", "Helyi bizniszek"]}
        visual={
          <Image
            source={require("@/assets/images/Community.png")}
            contentFit="contain"
            style={{ width: "100%", aspectRatio: 2364 / 1865 }}
          />
        }
      />
    </ThemeProvider>
  );
};

/** Full-bleed strip between the story and the "about me" part. */
const Banner = () => {
  const theme = useAppTheme();
  const { screenPadding } = useBreakpoint();
  const { width } = useWindowDimensions();
  // The headline and the big button only fit side by side from here up.
  const wide = width > 860;

  return (
    <View
      style={{
        width: "100%",
        alignItems: "center",
        backgroundColor: theme.colors.surface,
        paddingVertical: wide ? 56 : Spacing.xxxl,
        paddingHorizontal: screenPadding + Spacing.lg,
        overflow: "hidden",
        zIndex: 1,
      }}
    >
      <View
        style={{
          width: "100%",
          maxWidth: 1000,
          flexDirection: wide ? "row" : "column",
          alignItems: "center",
          justifyContent: "space-between",
          gap: Spacing.xl,
        }}
      >
        <View
          style={{
            flexDirection: wide ? "row" : "column",
            alignItems: "center",
            gap: Spacing.lg,
            flexShrink: 1,
          }}
        >
          <Image
            source={require("@/assets/images/Slimey.png")}
            style={{ width: 56, height: 56 }}
            contentFit="contain"
          />
          <Text
            variant={wide ? "headlineLarge" : "headlineMedium"}
            style={{ flexShrink: 1, textAlign: wide ? "left" : "center" }}
          >
            Csatlakozz egy innovatív közösséghez!
          </Text>
        </View>
        <Link href="https://play.google.com/store/apps/details?id=com.fife.app" asChild>
          <Button mode="contained" big style={styles.pill}>
            Letöltöm Androidra
          </Button>
        </Link>
      </View>
    </View>
  );
};
const AboutMe = () => {
  const { isDesktop, screenPadding } = useBreakpoint();
  const { width } = useWindowDimensions();
  // Matches the ThemedView below, which stacks into a column at 800px.
  const stacked = width <= 800;
  const align = stacked ? "center" : "left";
  return (
    <View style={{ marginHorizontal: stacked ? screenPadding + Spacing.lg : Spacing.xxxl }}>
      <ThemedView
        style={[{ paddingVertical: Spacing.lg, alignItems: stacked ? "center" : "flex-start" }, styles.clear]}
        responsive={800}
      >
        <View
          style={[
            isDesktop && [styles.flex1, {}],
            { gap: Spacing.lg, width: "100%", alignItems: stacked ? "center" : "flex-start", zIndex: 10 },
          ]}
        >
          <Text variant={stacked ? "headlineLarge" : "displayMedium"} style={{ textAlign: align }}>
            A FiFe App mögött
          </Text>
          <Text variant="bodyLarge" style={{ textAlign: align }}>
            Szia, én Kristóf Ákos vagyok, néhány éve lett egy elképzelésem, hogy
            létrehozok egy valóban hasznos és biztonságos közösségi oldalt.
            Azóta sok idő eltelt, de a lelkesedésem nem tűnt el! Én a magyar
            közösségért és egy szebb jövőért dolgozom. Ha neked is fontosak
            ezek, kérlek, támogasd a FiFe Appot!
          </Text>
          <ThemedView
            responsive={1000}
            style={[{ gap: Spacing.lg, zIndex: 10 }, styles.clear, stacked && styles.narrowActions]}
          >
            <Link href="/projekt" asChild>
              <Button type="secondary">
                Beszállnál a projektbe?
              </Button>
            </Link>
            <Link href="https://www.patreon.com/c/fifeapp" asChild>
              <Button mode="contained">
                Patreon
              </Button>
            </Link>
          </ThemedView>
        </View>
        <View
          style={[
            styles.flex1,
            styles.rightSide,
            stacked && { alignItems: "center", alignSelf: "center" },
            {
              width: "100%",
              maxWidth: 350,
              justifyContent: "center",
              zIndex: 5,
            },
          ]}
        >
          <Image
            source={require("@/assets/images/Trust.png")}
            contentFit="contain"
            style={{ width: "100%", minHeight: 350, zIndex: 5 }}
          />
        </View>
      </ThemedView>
    </View>
  );
};

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.fife.app";

type FooterLink = { label: string; href: Href; external?: boolean };

const FOOTER_COLUMNS: { title: string; links: FooterLink[] }[] = [

  {
    title: "Vegyél részt!",
    links: [
      { label: "Beszállnál a projektbe?", href: "/projekt" },
      { label: "Támogass Patreonon", href: "https://www.patreon.com/c/fifeapp", external: true },
      { label: "Forráskód (GitHub)", href: "https://github.com/FiFe-App/fife-app-expo", external: true },
    ],
  },
  {
    title: "Jogi doksik",
    links: [
      ...LEGAL_DOCUMENTS.map((d) => ({ label: d.label, href: d.url as Href, external: true })),
      { label: "Fiók törlése", href: DELETE_ACCOUNT_URL, external: true },
    ],
  },
];

/**
 * Site footer: the brand and a line about it, link columns (the app, the
 * project, the legal pages) and a bottom line. Always in the dark Én theme,
 * so it closes the page the same way in light and dark mode.
 */
export const Footer = () => {
  const base = useAppTheme();
  const theme = getTheme(true, "en");
  const { width } = useWindowDimensions();
  const { screenPadding } = useBreakpoint();
  const wide = width > 860;

  return (
    <ThemeProvider theme={theme}>
      <View
        style={{
          width: "100%",
          alignItems: "center",
          backgroundColor: theme.colors.surface,
          paddingTop: wide ? 64 : 48,
          paddingBottom: Spacing.xxxl,
          paddingHorizontal: screenPadding + Spacing.lg,
          borderTopWidth: base.dark ? StyleSheet.hairlineWidth : 0,
          borderTopColor: theme.colors.outlineVariant,
          zIndex: 1,
        }}
      >
        <View style={{ width: "100%", maxWidth: 1000, gap: Spacing.xxxl }}>
          <View
            style={{
              flexDirection: wide ? "row" : "column",
              gap: wide ? 48 : Spacing.xxxl,
            }}
          >
            <View style={{ flex: wide ? 1.3 : undefined, gap: Spacing.md, alignItems: wide ? "stretch" : "center" }}>
              <View style={styles.brand}>
                <Smiley style={{ width: 36, height: 36, borderRadius: BorderRadius.sm }} />
                <Logo style={{ width: 150, height: 30 }} />
              </View>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant, maxWidth: 300, textAlign: wide ? "left" : "center" }}
              >
                Közösségi oldal, ami törődik veled.
              </Text>
              <Link asChild href={PLAY_STORE_URL} target="_blank">
                <Button
                  mode="contained"
                  icon="google-play"
                  style={StyleSheet.flatten([styles.footerButton, !wide && { alignSelf: "center" }])}
                >
                  Letöltöm Androidra
                </Button>
              </Link>
            </View>
            {FOOTER_COLUMNS.map((col) => (
              <View
                key={col.title}
                style={{ flex: wide ? 1 : undefined, gap: Spacing.sm, alignItems: wide ? "stretch" : "center" }}
              >
                <Text variant="titleMedium" style={{ fontWeight: "700", color: theme.colors.onSurface }}>
                  {col.title}
                </Text>
                {col.links.map((l) => (
                  <Link
                    key={l.label}
                    href={l.href}
                    target={l.external ? "_blank" : undefined}
                    style={{
                      color: theme.colors.onSurfaceVariant,
                      fontSize: 15,
                      lineHeight: 24,
                      textAlign: wide ? "left" : "center",
                    }}
                  >
                    {l.label}
                  </Link>
                ))}
              </View>
            ))}
          </View>
          <View
            style={{
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: theme.colors.outlineVariant,
              paddingTop: Spacing.lg,
              flexDirection: wide ? "row" : "column",
              justifyContent: "space-between",
              alignItems: "center",
              gap: Spacing.sm,
            }}
          >
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              © {new Date().getFullYear()} FiFe App
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              :3
            </Text>
          </View>
        </View>
      </View>
    </ThemeProvider>
  );
};

export default function App() {
  const { uid }: UserState = useSelector((state: RootState) => state.user);
  const theme = useAppTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const { screenPadding } = useBreakpoint();
  const commentsMargin = width <= 800 ? screenPadding + Spacing.lg : Spacing.xxxl;

  useEffect(() => {
    dispatch(setStatusBarColor("red"));
    // The page draws its own floating header, so the content can scroll under it.
    navigation.setOptions({ headerShown: false });
  }, []);

  if (uid) return <Redirect href="/me" />;
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <KeyboardScrollView style={{ flex: 1 }}>
        <View style={{ overflow: "hidden" }}>
          <LandingBackground />
          <View style={[styles.column, { maxWidth: 1200 }]}>
            <Hero />
          </View>
          <EnMode />
          <MiMode />
          {false&&<View style={[styles.column, { paddingTop: Spacing.xxxl }]}>
            <Trust />
          </View>}
          <Banner />
          <View style={[styles.column, { paddingTop: 72, paddingBottom: 48 }]}>
            <AboutMe />
          </View>
          <View style={[styles.column, { paddingBottom: 96 }]}>
            <View style={{ marginHorizontal: commentsMargin, paddingTop: Spacing.lg }}>
              <LandingComments />
            </View>
          </View>
          <Footer />
        </View>
      </KeyboardScrollView>
      <LandingHeader />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: HEADER_HEIGHT,
    zIndex: 100,
    alignItems: "center",
    justifyContent: "center",
    //borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerInner: {
    width: "100%",
    maxWidth: 1000,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  pill: {
    borderRadius: BorderRadius.full,
  },
  clear: {
    backgroundColor: "transparent",
  },
  modeChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.full,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  featureDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  preview: {
    width: "100%",
    maxWidth: 360,
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 32,
    // A little smaller and tilted, so it reads as a peek into the app.
    transform: [{ rotate: "3deg" }, { scale: 0.9 } ],
  },
  /** Phone layout of a pair of calls to action: one under the other, equally wide, centred. */
  narrowActions: {
    flexDirection: "column",
    alignSelf: "center",
    alignItems: "stretch",
    width: "100%",
    maxWidth: 340,
  },
  footerButton: {
    borderRadius: BorderRadius.full,
    alignSelf: "flex-start",
  },
  trustRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: Spacing.md,
    rowGap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  scrollHint: {
    position: "absolute",
    bottom: Spacing.xl,
    left: 0,
    right: 0,
    alignItems: "center",
    opacity: 0.6,
  },
  column: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 1000,
    gap: Spacing.lg,
    zIndex: 1,
  },
  flex1: { flex: 1 },
  centerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  rightSide: {
    flex: 1,
    alignItems: "flex-end",
  },
  loginButton: {
    borderRadius: BorderRadius.lg,
    width: "100%",
  },
  rowWrap: {
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "space-between",
  },
  colStack: {
    flexDirection: "column",
  },
  stepCard: {
    flex: 1,
    borderRadius: BorderRadius.xl,
    gap: Spacing.sm,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.xs,
  },
  stepCol: {
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
  },
});
