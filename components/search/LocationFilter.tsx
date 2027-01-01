import LocationPicker from "@/components/MapSelector/LocationPicker";
import { ThemedText } from "@/components/ThemedText";
import { Spacing } from "@/constants/spacing";
import { CircleType } from "@/redux/store.type";
import { View } from "react-native";

interface LocationFilterProps {
  /** The place the search looks around; undefined is "Bárhol". */
  value: CircleType | undefined;
  onChange: (circle: CircleType | undefined) => void;
}

/** "Hol keresel?" in the search filters: the app's place picker under a title. */
export const LocationFilter = ({ value, onChange }: LocationFilterProps) => (
  <View style={{ gap: Spacing.sm }}>
    <ThemedText type="bold">Hol keresel?</ThemedText>
    <LocationPicker value={value} onChange={onChange} testID="location-filter" />
  </View>
);

export default LocationFilter;
