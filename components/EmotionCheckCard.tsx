import { Spacing } from "@/constants/spacing";
import Stitch from "@/components/Stitch";
import { useRef, useState } from "react";
import { Image, View } from "react-native";
import { Button, Card, IconButton, TextInput, TouchableRipple } from "react-native-paper";
import { ThemedText } from "@/components/ThemedText";
import { useEmotionLog } from "@/hooks/useEmotionLog";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import { emotionByRate } from "@/constants/emotions";
import EmotionPicker from "@/components/EmotionPicker";
import { Link, type Href } from "expo-router";

interface EmotionCheckCardProps {
  // Called with the note input's container ref when it's focused, so a
  // parent ScrollView can scroll it above the keyboard. See ToDoList's
  // onInputFocus for the same need on "Új feladat".
  onNoteFocus?: (containerRef: React.RefObject<View | null>) => void;
}

export default function EmotionCheckCard({ onNoteFocus }: EmotionCheckCardProps) {
  const { prefs, hydrated } = useNotificationPrefs();
  // Hidden until the user has explicitly turned the daily prompt on —
  // `hydrated` guards against flashing the card before we know their
  // actual preference (the default is false).
  if (!hydrated || !prefs.emotionDailyPrompt) return null;
  return <EmotionCheckCardInner onNoteFocus={onNoteFocus} />;
}

function EmotionCheckCardInner({ onNoteFocus }: EmotionCheckCardProps) {
  const { shouldShowCard, saveLog, logs, targetDate } = useEmotionLog();
  const todayLog = logs.find((l) => l.log_date === targetDate);
  return (
    <EmotionCheckCardView
      todayLog={todayLog}
      showForm={shouldShowCard && !todayLog}
      onSave={saveLog}
      onNoteFocus={onNoteFocus}
      historyHref="/user/emotion-history"
    />
  );
}

interface EmotionCheckCardViewProps extends EmotionCheckCardProps {
  /** Today's saved entry, if there is one. */
  todayLog?: { rate: number; note?: string | null };
  /** Whether to ask "Hogy vagy ma?" (no entry yet and it is time to ask). */
  showForm: boolean;
  onSave: (rate: number, note?: string) => unknown;
  /** Where the header leads (the history); without it the header is plain. */
  historyHref?: Href;
}

/**
 * The card itself, with no storage of its own: it shows the entry it is given
 * or the picker, and hands a new entry to onSave. The landing page drives it
 * with local state as a live demo.
 */
export function EmotionCheckCardView({
  todayLog,
  showForm,
  onSave,
  onNoteFocus,
  historyHref,
}: EmotionCheckCardViewProps) {
  const [selectedRate, setSelectedRate] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const noteContainerRef = useRef<View>(null);

  const handleSave = async () => {
    if (selectedRate === null) return;
    await onSave(selectedRate, note.trim() || undefined);
  };

  const header = (
    <View style={{ flex:1,flexDirection:"row",alignItems:"center", paddingHorizontal:Spacing.md }}>
      <ThemedText style={{flex:1}} type="subtitle">{showForm ? "Hogy vagy ma?" : ("Napló - "+ new Date().toLocaleDateString("hu-HU"))}</ThemedText>
      <IconButton
        icon="calendar-month"
      />
    </View>
  );

  return (
    <Card style={{ marginVertical: Spacing.sm }} elevation={1}>
      <Stitch/>
      {historyHref ? (
        <Link asChild href={historyHref}>
          <TouchableRipple>{header}</TouchableRipple>
        </Link>
      ) : (
        header
      )}
      {todayLog ? (
        <Card.Content>
          <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.md }}>
            <Image source={emotionByRate(todayLog.rate)?.image} style={{ width: 48, height: 48 }} />
          </View>
          {todayLog.note ? (
            <ThemedText style={{ marginTop: Spacing.sm }}>{todayLog.note}</ThemedText>
          ) : null}
        </Card.Content>
      ) : showForm ? (
        <Card.Content>
          <EmotionPicker
            value={selectedRate}
            onSelect={setSelectedRate}
          />
          {selectedRate !== null && (
            <View ref={noteContainerRef} style={{ marginTop: Spacing.sm }}>
              <TextInput
                label="Mesélj a napodról :)"
                placeholder="Írd le milyen napod volt, ha gondolod!"
                value={note}
                onChangeText={setNote}
                onFocus={() => onNoteFocus?.(noteContainerRef)}
                multiline
                numberOfLines={6}
              />
            </View>
          )}
          <Button
            mode="contained"
            onPress={handleSave}
            disabled={selectedRate === null}
            style={{ marginTop: Spacing.md }}
          >
            Mentés
          </Button>
        </Card.Content>
      ) : null}
    </Card>
  );
}
