import * as React from "react";
import Svg, { Circle, SvgProps } from "react-native-svg";
import { modeTokens, useAppTheme } from "@/assets/theme";
import { useAppMode } from "@/lib/mode/appMode";
/* SVGR has dropped some elements not supported by react-native-svg: title */
const SvgComponent = (props: SvgProps) => {
  // The colours follow the side of the app (Én / Mi) and the light / dark theme.
  const theme = useAppTheme();
  // Én: the cream/orange container pair; Mi: the rose pin.
  const mode = useAppMode();
  const pin = mode === "mi" ? modeTokens.mi[theme.dark ? "dark" : "light"] : null;
  const fill = pin ? pin.pin : theme.colors.secondaryContainer;
  const dot = pin ? pin.onPin : theme.colors.onSecondaryContainer;
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" {...props} onPress={props.onPress}>
      <Circle cx={10} cy={10} r={10} fill={dot} />
      <Circle cx={10} cy={10} r={3} fill={fill} />
    </Svg>
  );
};
export default SvgComponent;
