import Svg, { Circle } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
import { modeTokens, useAppTheme } from "@/assets/theme";
import { useAppMode } from "@/lib/mode/appMode";
interface MySvgProps extends SvgProps {
  size?: number;
}
/* SVGR has dropped some elements not supported by react-native-svg: title */
// TypeScript props are validated by the interface, so runtime prop-types are unnecessary.
// eslint-disable-next-line react/prop-types
const SvgComponent = ({ size = 20, ...props }: MySvgProps) => {

  // The colours follow the side of the app (Én / Mi) and the light / dark theme.
  const actualSize = size;
  const theme = useAppTheme();
  // Én: the cream/orange container pair; Mi: the rose pin.
  const mode = useAppMode();
  const pin = mode === "mi" ? modeTokens.mi[theme.dark ? "dark" : "light"] : null;
  const fill = pin ? pin.pin : theme.colors.secondaryContainer;
  const dot = pin ? pin.onPin : theme.colors.onSecondaryContainer;
  return (
    <Svg width={actualSize} height={actualSize}
    viewBox={`0 0 ${actualSize} ${actualSize}`} fill="none" {...props}>
      <Circle cx={actualSize/2} cy={actualSize/2} r={actualSize/2} fill={dot} />
      <Circle cx={actualSize/2} cy={actualSize/2} r={actualSize/6} fill={fill} />
    </Svg>
  );
};
export default SvgComponent;
