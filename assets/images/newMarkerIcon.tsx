import Svg, { Circle } from "react-native-svg";
import type { SvgProps } from "react-native-svg";
import { useAppTheme } from "@/assets/theme";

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
  return (
    <Svg width={actualSize} height={actualSize}
    viewBox={`0 0 ${actualSize} ${actualSize}`} fill="none" {...props}>
      <Circle cx={actualSize/2} cy={actualSize/2} r={actualSize/2} fill={theme.colors.onSecondaryContainer} />
      <Circle cx={actualSize/2} cy={actualSize/2} r={actualSize/6} fill={theme.colors.secondaryContainer} />
    </Svg>
  );
};
export default SvgComponent;
