import { useState } from "react";
import { View } from "react-native";
import { IconButton, Text, TextInput } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { setMantra } from "@/redux/reducers/userReducer";
import { Spacing } from "@/constants/spacing";

// The size comes from the length, not adjustsFontSizeToFit: that shrinks to
// whatever box the first layout gives it (before Piazzolla loads, or with a
// lineHeight on iOS), which sometimes left the mantra tiny. It also did
// nothing on web.
const fontSizeFor = (text: string) => {
  const length = text.trim().length;
  if (length <= 30) return 34;
  if (length <= 60) return 28;
  if (length <= 100) return 24;
  return 20;
};

export default function Mantra() {
  const dispatch = useDispatch();
  const { mantra, name } = useSelector((state: RootState) => state.user);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const defaultMantra = `Szia, ${name ?? ""}`;
  const text = mantra || defaultMantra;

  const fontSize = fontSizeFor(text);

  const startEdit = () => {
    setDraft(text);
    setEditing(true);
  };

  const save = () => {
    dispatch(setMantra(draft.trim()));
    setEditing(false);
  };

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.md,
      }}
    >
      {editing ? (
        <TextInput
          value={draft}
          label="A Mantrád"
          placeholder={defaultMantra}
          onChangeText={setDraft}
          onSubmitEditing={save}
          dense
          autoFocus
          style={{ flex: 1, backgroundColor: "transparent" }}
        />
      ) : (
        <Text
          variant="headlineMedium"
          numberOfLines={4}
          style={{
            flex: 1,
            fontSize,
            lineHeight: Math.ceil(fontSize * 1.3),
            fontFamily: "Piazzolla-Medium",
          }}
        >
          {text}
        </Text>
      )}
      <IconButton
        icon={editing ? "check" : "pencil"}
        onPress={editing ? save : startEdit}
      />
    </View>
  );
}
