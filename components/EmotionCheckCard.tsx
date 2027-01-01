import { Spacing } from "@/constants/spacing";
import Stitch from "@/components/Stitch";
import { useState } from "react";
import { Image, View } from "react-native";
import { Button, Card, IconButton, TextInput, TouchableRipple } from "react-native-paper";
import { ThemedText } from "@/components/ThemedText";
import { useEmotionLog } from "@/hooks/useEmotionLog";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import { emotionByRate } from "@/constants/emotions";
import EmotionPicker from "@/components/EmotionPicker";
import { Link, type Href } from "expo-router";
import type { EmotionDraft } from "@/redux/store.type";

const EMPTY_DRAFT: EmotionDraft = { rate: null, note: "" };

export default function EmotionCheckCard() {
  const { prefs, hydrated } = useNotificationPrefs();
  // Hidden until the user has explicitly turned the daily prompt on —
  // `hydrated` guards against flashing the card before we know their
  // actual preference (the default is false).
  if (!hydrated || !prefs.emotionDailyPrompt) return null;
  return <EmotionCheckCardInner />;
}

function EmotionCheckCardInner() {
  const { shouldShowCard, saveLog, logs, targetDate, drafts, setDraft } = useEmotionLog();
  const todayLog = logs.find((l) => l.log_date === targetDate);
  return (
    <EmotionCheckCardView
      todayLog={todayLog}
      showForm={shouldShowCard && !todayLog}
      onSave={saveLog}
      draft={drafts[targetDate] ?? EMPTY_DRAFT}
      onDraftChange={(draft) => setDraft(targetDate, draft)}
      historyHref="/user/emotion-history"
    />
  );
}

interface EmotionCheckCardViewProps {
  /** Today's saved entry, if there is one. */
  todayLog?: { rate: number; note?: string | null };
  /** Whether to ask "Hogy vagy ma?" (no entry yet and it is time to ask). */
  showForm: boolean;
  onSave: (rate: number, note?: string) => unknown;
  /** The unsaved entry, when the parent keeps it; otherwise the card does, until it unmounts. */
  draft?: EmotionDraft;
  onDraftChange?: (draft: EmotionDraft) => void;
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
  draft,
  onDraftChange,
  historyHref,
}: EmotionCheckCardViewProps) {
  const [localDraft, setLocalDraft] = useState(EMPTY_DRAFT);
  const { rate: selectedRate, note } = draft ?? localDraft;
  const changeDraft = onDraftChange ?? setLocalDraft;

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
            onSelect={(rate) => changeDraft({ rate, note })}
          />
          {(selectedRate !== null || note !== "") && (
            <View style={{ marginTop: Spacing.sm }}>
              <TextInput
                label="Mesélj a napodról :)"
                placeholder="Írd le milyen napod volt, ha gondolod!"
                value={note}
                onChangeText={(text) => changeDraft({ rate: selectedRate, note: text })}
                multiline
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
