// Google Maps custom styles derived from the app's light/dark theme palettes.
// Light theme palette refs: background #FFFCF5, surface #ffedc8, surfaceVariant #FFF5E0,
//   secondary #DF442E, tertiary #644fab, onSurfaceVariant #4d4639
// Dark theme palette refs: background #1e1b16, surfaceVariant #3d3a33,
//   secondary #FF5C42, tertiary #9b7fff, onSurfaceVariant #cdc5b4

export const lightMapStyle = [
  // ── Base geometry ──────────────────────────────────────────────────────────
  { elementType: "geometry", stylers: [{ color: "#FFF5E0" }] },           // surfaceVariant warm cream
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#4d4639" }] },   // onSurfaceVariant
  { elementType: "labels.text.stroke", stylers: [{ color: "#FFFCF5" }] }, // background

  // ── Administrative ─────────────────────────────────────────────────────────
  {
    featureType: "administrative.land_parcel",
    elementType: "labels.text.fill",
    stylers: [{ color: "#968e7e" }],
  },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#7e7667" }],
  },

  // ── POI ────────────────────────────────────────────────────────────────────
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#e8d5b5" }],                                       // warm tan
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#644fab" }],                                       // tertiary purple
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#c8e6c9" }],                                       // soft green
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{ color: "#388e3c" }],
  },

  // ── Roads ──────────────────────────────────────────────────────────────────
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#ffffff" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#4d4639" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{ color: "#ffdab5" }],                                       // warm peach
  },
  {
    featureType: "road.arterial",
    elementType: "labels.text.fill",
    stylers: [{ color: "#7e7667" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#DF442E" }],                                       // secondary red
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#b03020" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.fill",
    stylers: [{ color: "#ffffff" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#DF442E" }],
  },
  {
    featureType: "road.local",
    elementType: "labels.text.fill",
    stylers: [{ color: "#968e7e" }],
  },

  // ── Transit ────────────────────────────────────────────────────────────────
  {
    featureType: "transit.line",
    elementType: "geometry",
    stylers: [{ color: "#d0c5b4" }],
  },
  {
    featureType: "transit.station",
    elementType: "geometry",
    stylers: [{ color: "#FADEBC" }],                                       // secondaryContainer
  },
  {
    featureType: "transit.station",
    elementType: "labels.text.fill",
    stylers: [{ color: "#644fab" }],                                       // tertiary
  },

  // ── Water ──────────────────────────────────────────────────────────────────
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#90caf9" }],                                       // sky blue
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#1565c0" }],
  },
];

export const darkMapStyle = [
  // ── Base geometry ──────────────────────────────────────────────────────────
  { elementType: "geometry", stylers: [{ color: "#1e1b16" }] },           // background
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#cdc5b4" }] },   // onSurfaceVariant
  { elementType: "labels.text.stroke", stylers: [{ color: "#1e1b16" }] }, // background

  // ── Administrative ─────────────────────────────────────────────────────────
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ color: "#4d4639" }],
  },
  {
    featureType: "administrative.country",
    elementType: "labels.text.fill",
    stylers: [{ color: "#968e7e" }],
  },
  {
    featureType: "administrative.land_parcel",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#cdc5b4" }],
  },

  // ── POI ────────────────────────────────────────────────────────────────────
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#2d2a23" }],                                       // surface
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#9b7fff" }],                                       // tertiary purple
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#1a2e1a" }],                                       // dark green
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{ color: "#4caf50" }],
  },

  // ── Roads ──────────────────────────────────────────────────────────────────
  {
    featureType: "road",
    elementType: "geometry.fill",
    stylers: [{ color: "#3d3a33" }],                                       // surfaceVariant
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#cdc5b4" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{ color: "#56442A" }],                                       // secondaryContainer dark
  },
  {
    featureType: "road.arterial",
    elementType: "labels.text.fill",
    stylers: [{ color: "#FADEBC" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#FF5C42" }],                                       // secondary
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#c03020" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.fill",
    stylers: [{ color: "#1e1b16" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#FF5C42" }],
  },
  {
    featureType: "road.local",
    elementType: "labels.text.fill",
    stylers: [{ color: "#968e7e" }],
  },

  // ── Transit ────────────────────────────────────────────────────────────────
  {
    featureType: "transit",
    elementType: "labels.text.fill",
    stylers: [{ color: "#9b7fff" }],                                       // tertiary
  },
  {
    featureType: "transit.line",
    elementType: "geometry",
    stylers: [{ color: "#4d4639" }],
  },
  {
    featureType: "transit.station",
    elementType: "geometry",
    stylers: [{ color: "#2d2a23" }],                                       // surface
  },

  // ── Water ──────────────────────────────────────────────────────────────────
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0d2744" }],                                       // deep navy
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#4fc3f7" }],                                       // light blue
  },
];


// ── Mi side (the lavender community side, see modeTokens.mi in assets/theme.ts) ─────────────────
interface MapPalette {
  base: string;       // land
  background: string; // label halo
  text: string;
  textMuted: string;
  accent: string;     // POI / station labels
  poi: string;
  park: string;
  road: string;
  arterial: string;
  highway: string;
  highwayStroke: string;
  transit: string;
  water: string;
  waterText: string;
}

const buildMapStyle = (p: MapPalette) => [
  { elementType: "geometry", stylers: [{ color: p.base }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: p.text }] },
  { elementType: "labels.text.stroke", stylers: [{ color: p.background }] },
  { featureType: "administrative.land_parcel", elementType: "labels.text.fill", stylers: [{ color: p.textMuted }] },
  { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: p.textMuted }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: p.poi }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: p.accent }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: p.park }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: p.road }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: p.arterial }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: p.highway }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: p.text }] },
  { featureType: "road.highway", elementType: "labels.text.stroke", stylers: [{ color: p.highwayStroke }] },
  { featureType: "road.local", elementType: "labels.text.fill", stylers: [{ color: p.textMuted }] },
  { featureType: "transit.line", elementType: "geometry", stylers: [{ color: p.transit }] },
  { featureType: "transit.station", elementType: "geometry", stylers: [{ color: p.poi }] },
  { featureType: "transit.station", elementType: "labels.text.fill", stylers: [{ color: p.accent }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: p.water }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: p.waterText }] },
];

/** Calm Mi map: greyish-lavender ground, rose labels, soft blue water (the Mi tokens). */
export const miLightMapStyle = buildMapStyle({
  base: "#F0EBF9",
  background: "#F8F5FC",
  text: "#2A2438",
  textMuted: "#6A5F80",
  accent: "#8F4F6E",
  poi: "#E8E1F6",
  park: "#DCE6D8",
  road: "#FFFFFF",
  arterial: "#F7F3FC",
  highway: "#D6CBEA",
  highwayStroke: "#E8E1F6",
  transit: "#D6CBEA",
  water: "#C7CFE6",
  waterText: "#4A5680",
});

/** The dark one: deep violet-grey ground, light rose labels. */
export const miDarkMapStyle = buildMapStyle({
  base: "#1E1A2C",
  background: "#1E1A2C",
  text: "#E8E0F4",
  textMuted: "#A89FC4",
  accent: "#E0A6BE",
  poi: "#2B2640",
  park: "#223632",
  road: "#362F4D",
  arterial: "#40385A",
  highway: "#4A4268",
  highwayStroke: "#1E1A2C",
  transit: "#4A4268",
  water: "#12121F",
  waterText: "#A9B4E0",
});

/**
 * The map style that goes with a side of the app and the light / dark theme. A dark theme always
 * gets a dark map; the light Mi map is Google's own (undefined).
 */
export const mapStyleFor = (mode: "en" | "mi", isDark: boolean) =>
  mode === "mi"
    ? isDark
      ? miDarkMapStyle
      : undefined
    : isDark
      ? darkMapStyle
      : lightMapStyle;
