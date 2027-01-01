import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import EmotionPicker from "@/components/EmotionPicker";
import { useEmotionLog } from "@/hooks/useEmotionLog";
import { emotionByRate } from "@/constants/emotions";
import { Spacing } from "@/constants/spacing";
import { BorderRadius } from "@/constants/borderRadius";
import { useAppTheme } from "@/assets/theme";
import { useFocusEffect, Redirect, Link } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, View, Image } from "react-native";
import { emotionAvailable } from "@/constants/emotionTiming";
import { Calendar } from "react-native-calendars";
import { Button, Divider, Icon, IconButton, Surface, TextInput, TouchableRipple } from "react-native-paper";
import { KeyboardScrollView } from "@/components/KeyboardScrollView";
import { MODE_SWITCH_CLEARANCE } from "@/constants/layout";

type MarkedDates = Record<
  string,
  {
    customStyles: {
      container: { backgroundColor: string; borderWidth: number; borderColor: string; borderRadius: number };
      text: { color: string; marginTop?: number };
    };
  }
>;

// react-native-calendars centers the day number using a fixed marginTop (no vertical
// centering on the cell) — a border on the cell eats into that space from the top,
// so bordered days need their text nudged back up by the border width to stay aligned
// with unbordered days.
const DAY_TEXT_MARGIN_TOP = Platform.OS === "android" ? 4 : 6;
  export const getTodayDateString = (): string => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

export default function EmotionHistoryScreen() {

  const theme = useAppTheme();
  const { logs, drafts, setDraft, clearDraft, updateLog, loadFromServer } = useEmotionLog();

  const [selectedDate, setSelectedDate] = useState<string | null>(getTodayDateString());

  const [editMode, setEditMode] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadFromServer();
      setSelectedDate(getTodayDateString());
      setEditMode(false);
    }, [loadFromServer])
  );
  if (!emotionAvailable) return <Redirect href="/user" />;

  const markedDates: MarkedDates = logs.reduce<MarkedDates>((acc, log) => {
    const emotion = emotionByRate(log.rate);
    acc[log.log_date] = {
      customStyles: {
        container: {
          backgroundColor: emotion?.color ?? "#9e9e9e",
          borderWidth: 0,
          borderColor: "transparent",
          borderRadius: 20,
        },
        text: { color: "#000" },
      },
    };
    return acc;
  }, {});

  // A day with unsaved text gets an outline, so the draft can be found again.
  for (const date of Object.keys(drafts)) {
    const draftBorderWidth = 1;
    markedDates[date] = {
      customStyles: {
        container: {
          backgroundColor: markedDates[date]?.customStyles.container.backgroundColor ?? "transparent",
          borderWidth: draftBorderWidth,
          borderColor: theme.colors.outline,
          borderRadius: 20,
        },
        text: {
          color: markedDates[date]?.customStyles.text.color ?? theme.colors.onSurface,
          marginTop: DAY_TEXT_MARGIN_TOP - draftBorderWidth,
        },
      },
    };
  }

  if (selectedDate) {
    const hasLog = logs.some((l) => l.log_date === selectedDate);
    const selectedBorderWidth = 2;
    markedDates[selectedDate] = {
      customStyles: {
        container: {
          backgroundColor: hasLog ? markedDates[selectedDate].customStyles.container.backgroundColor : "transparent",
          borderWidth: selectedBorderWidth,
          borderColor: theme.colors.primary,
          borderRadius: 20,
        },
        text: {
          color: hasLog ? "#000" : theme.colors.onSurface,
          marginTop: DAY_TEXT_MARGIN_TOP - selectedBorderWidth,
        },
      },
    };
  }

  const selectedLog = selectedDate ? logs.find((l) => l.log_date === selectedDate) : null;
  const draft = selectedDate ? drafts[selectedDate] : undefined;
  // An unsaved draft opens straight in the editor, where it was left.
  const editing = editMode || !!draft;
  const editRate = draft ? draft.rate : selectedLog?.rate ?? null;
  const editNote = draft ? draft.note : selectedLog?.note ?? "";

  const changeDraft = (rate: number | null, note: string) => {
    if (!selectedDate) return;
    // Emptying the draft removes it; that must not close the editor.
    setEditMode(true);
    setDraft(selectedDate, { rate, note });
  };

  const handleDiscardDraft = () => {
    if (selectedDate) clearDraft(selectedDate);
    setEditMode(false);
  };

  const handleDayPress = (day: { dateString: string }) => {
    setSelectedDate(day.dateString);
    setEditMode(false);
  };

  const handleSaveEdit = async () => {
    if (!selectedDate || editRate === null) return;
    await updateLog(selectedDate, editRate, editNote.trim() || undefined);
    setEditMode(false);
  };

  const isFutureDate = selectedDate ? selectedDate > getTodayDateString() : false;

  return (
    <ThemedView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <KeyboardScrollView
        contentContainerStyle={{ padding: Spacing.md, paddingBottom: Spacing.md + MODE_SWITCH_CLEARANCE }}
      >
        <Calendar
          markedDates={markedDates}
          markingType="custom"
          onDayPress={handleDayPress}
          theme={{
            backgroundColor: theme.colors.background,
            calendarBackground: theme.colors.background,
            textSectionTitleColor: theme.colors.onSurface,
            dayTextColor: theme.colors.onSurface,
            todayTextColor: theme.colors.primary,
            monthTextColor: theme.colors.onSurface,
            arrowColor: theme.colors.primary,
          }}
          firstDay={1}
        />

        {selectedDate && (
          <Surface elevation={0} style={{ marginTop: Spacing.lg, borderRadius: BorderRadius.lg, padding: Spacing.md }}>
            {editing ? (
              <View>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: Spacing.sm }}>
                  <ThemedText variant="titleSmall" type="bold">{new Date(selectedDate).toLocaleDateString("hu-HU")}</ThemedText>
                  <IconButton icon="check" onPress={handleSaveEdit} />
                </View>
                <EmotionPicker value={editRate} onSelect={(rate) => changeDraft(rate, editNote)} />
                <View style={{ marginTop: Spacing.sm }}>
                  <TextInput
                    label="Jegyzet"
                    value={editNote}
                    onChangeText={(text) => changeDraft(editRate, text)}
                    multiline
                  />
                </View>
                {draft && (
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <ThemedText variant="labelMedium">Piszkozatként elmentve</ThemedText>
                    <Button onPress={handleDiscardDraft}>Piszkozat elvetése</Button>
                  </View>
                )}
              </View>
            ) : selectedLog ? (
              <View>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <ThemedText variant="labelLarge">{new Date(selectedDate).toLocaleDateString("hu-HU")}</ThemedText>
                  <IconButton icon="pencil" onPress={() => setEditMode(true)} />
                </View>
                <Divider style={{ marginVertical: Spacing.sm }} />
                <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.md }}>
                  <Image
                    source={emotionByRate(selectedLog.rate)?.image}
                    style={{ width: 48, height: 48 }}
                  />
                </View>
                {selectedLog.note ? (
                  <ThemedText style={{ marginTop: Spacing.sm }}>{selectedLog.note}</ThemedText>
                ) : (
                  <ThemedText style={{ marginTop: Spacing.sm }}>Nincs jegyzet.</ThemedText>
                )}
              </View>
            ) : (
              <View>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <ThemedText variant="labelLarge">{new Date(selectedDate).toLocaleDateString("hu-HU")}</ThemedText>
                  {!isFutureDate && <IconButton icon="plus" onPress={() => setEditMode(true)} />}
                </View>
                <Divider style={{ marginVertical: Spacing.sm }} />
                <ThemedText>Ezen a napon nincs bejegyzés.</ThemedText>
              </View>
            )}
          </Surface>
        )}

      </KeyboardScrollView>
    </ThemedView>
  );
}
