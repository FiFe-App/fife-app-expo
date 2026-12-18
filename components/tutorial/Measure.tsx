import type { ReactElement } from "react";
import type { ViewProps } from "react-native";

interface MeasureProps extends ViewProps {
  children: ReactElement;
  name: string | null;
  onPress?: () => void;
}

/**
 * Was the tutorial's spotlight: it measured its child and reported the layout
 * so the overlay could cut a hole around it. The measuring has been switched
 * off (it returned the child before doing anything), so all that is left is a
 * pass-through that keeps the call sites — and their tutorial step names —
 * ready for when the spotlight comes back.
 */
const Measure = ({ children }: MeasureProps) => children;

export default Measure;
