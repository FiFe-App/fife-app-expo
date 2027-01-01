import { EMOTIONS } from "@/constants/emotions";
import { Spacing } from "@/constants/spacing";
import { BorderRadius } from "@/constants/borderRadius";
import { Image, Pressable, View } from "react-native";

interface EmotionPickerProps {
  value: number | null;
  onSelect: (rate: number) => void;
  disabled?: boolean;
}

export default function EmotionPicker({ value, onSelect, disabled }: EmotionPickerProps) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-around", paddingVertical: Spacing.sm }}>
      {EMOTIONS.map((emotion) => {
        const selected = value === emotion.rate;
        return (
          <Pressable
            key={emotion.rate}
            onPress={() => !disabled && onSelect(emotion.rate)}
            accessibilityRole="button"
            accessibilityLabel={emotion.label}
            style={{
              // Shrinks on a narrow card, so the five faces always fit.
              flexShrink: 1,
              width: 62,
              padding: Spacing.xs,
              borderRadius: BorderRadius.sm,
              borderWidth: 2,
              borderColor: selected ? emotion.color : "transparent",
              opacity: disabled ? 0.5 : 1,
            }}
          >
            {/* The box keeps the face square; the image alone would take its file's own height on web. */}
            <View style={{ width: "100%", aspectRatio: 1 }}>
              <Image source={emotion.image} style={{ width: "100%", height: "100%" }} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
