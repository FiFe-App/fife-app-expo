import { useAppTheme } from "@/assets/theme";
import { BorderRadius } from "@/constants/borderRadius";
import { View } from "react-native";

interface StitchProps {
  /** The corner radius of the card it sits in. */
  radius?: number;
  /** How far in from the card's edge the seam runs. */
  inset?: number;
}

/**
 * The seam of a card: a fine dashed line just inside its edge, as if the card were stitched
 * onto the page. Put it as the last child of the card (a Surface or a Card); it draws over the
 * content's background but takes no touches and no room. Its thread is the theme's neutral
 * outline, softened, so it follows the side of the app (Én / Mi) and the light / dark theme.
 */
export const Stitch = ({ radius = BorderRadius.lg, inset = 5 }: StitchProps) => {
  const theme = useAppTheme();
  return (
    <View
      testID="card-stitch"
      pointerEvents="none"
      style={{
        position: "absolute",
        top: inset,
        left: inset,
        right: inset,
        bottom: inset,
        borderRadius: Math.max(radius - inset, 2),
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: theme.colors.outline,
        opacity: 0.45,
      }}
    />
  );
};

export default Stitch;
