import { StyleSheet, View, type DimensionValue } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { modeTokens, useAppTheme } from "@/assets/theme";

type Placement = {
  top?: DimensionValue;
  bottom?: DimensionValue;
  left?: DimensionValue;
  right?: DimensionValue;
};

/** A soft round glow: a radial gradient that fades to nothing at its edge. */
function Blob({
  id,
  color,
  size,
  opacity,
  ...place
}: Placement & { id: string; color: string; size: number; opacity: number }) {
  return (
    <View style={{ position: "absolute", width: size, height: size, ...place }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
            <Stop offset="60%" stopColor={color} stopOpacity={opacity * 0.45} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="50" cy="50" r="50" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/**
 * Decorative layer behind the landing page: warm Én glows near the top that
 * give way to Mi's lavender and rose further down, plus a few line doodles.
 * Purely visual — it never takes touches.
 */
export function LandingBackground() {
  const theme = useAppTheme();
  const tone = theme.dark ? "dark" : "light";
  const en = modeTokens.en[tone];
  const mi = modeTokens.mi[tone];
  const k = theme.dark ? 0.55 : .07;

  return (
    <View
      pointerEvents="none"
      aria-hidden
      style={[StyleSheet.absoluteFill, { overflow: "hidden", zIndex: 0 }]}
    >
      {/* Én — warm, at the hero */}
      <Blob id="en1" color={en.switchActive} size={720} opacity={0.9 * k} top={-220} right={-200} />
      <Blob id="en2" color={en.accent} size={420} opacity={0.14 * k} top={260} left={-180} />
      {/* Mi — lavender and rose, from the modes section down */}
      <Blob id="mi1" color={mi.switchActive} size={620} opacity={0.6 * k} top="22%" right={-240} />
      <Blob id="mi2" color={mi.surface} size={760} opacity={0.9 * k} top="42%" left={-300} />
      <Blob id="mi3" color={mi.accent} size={380} opacity={0.12 * k} top="62%" right={-120} />
      <Blob id="en3" color={en.switchActive} size={640} opacity={0.7 * k} bottom={-260} left="20%" />
    </View>
  );
}
