import { useAppTheme } from "@/assets/theme";
import {
  AI_ENHANCE_DESCRIPTION,
  AI_ENHANCE_ICON,
} from "@/constants/aiEnhance";
import { Spacing } from "@/constants/spacing";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import { RootState } from "@/redux/store";
import { CircleType } from "@/redux/store.type";
import { useState } from "react";
import { List, Modal, Portal, Switch, Text } from "react-native-paper";
import { useSelector } from "react-redux";
import { Button } from "../Button";
import { ModalCard, modalContainerStyle } from "../ModalCard";
import LocationFilter from "./LocationFilter";

interface BuzinessFilterModalProps {
  visible: boolean;
  onDismiss: () => void;
  /** The user confirmed the place (or cleared it) and the free-only switch. */
  onApply: (searchCircle: CircleType | undefined, ingyen: boolean) => void;
}

/**
 * "Szűrés" for bizniszek: where to look and free-only. Used by the biznisz results page and
 * by the search screen, so both refine the same search parameters.
 */
export const BuzinessFilterModal = ({ visible, onDismiss, onApply }: BuzinessFilterModalProps) => {
  const theme = useAppTheme();
  const searchParams = useSelector((state: RootState) => state.buziness.searchParams);
  const [circleLocal, setCircleLocal] = useState<CircleType | undefined>(searchParams?.searchCircle);
  const [ingyenLocal, setIngyenLocal] = useState(searchParams?.ingyen || false);
  const { prefs, setPref, hydrated: prefsHydrated } = useNotificationPrefs();

  // Each opening starts from the search on screen, not from what was left unapplied last time.
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) {
      setCircleLocal(searchParams?.searchCircle);
      setIngyenLocal(searchParams?.ingyen || false);
    }
  }

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onDismiss} contentContainerStyle={modalContainerStyle}>
        <ModalCard testID="buziness-filter-modal" style={{ gap: Spacing.sm }}>
          <Text variant="titleMedium">Bizniszek szűrése</Text>
          <LocationFilter value={circleLocal} onChange={setCircleLocal} />
          <List.Item
            title="Csak ingyenes bizniszek"
            description="Ingyenes vagy önkéntes bizniszeket mutass"
            titleStyle={{ fontFamily: "Piazzolla-ExtraBold" }}
            style={{ paddingHorizontal: 0 }}
            left={(props) => <List.Icon {...props} color={theme.colors.primary} icon="charity" />}
            right={() => (
              <Switch
                color={theme.colors.nature}
                value={ingyenLocal}
                onValueChange={setIngyenLocal}
              />
            )}
          />
          {/* Unlike the filters above, this one is not part of the search parameters: it is
              the global user_settings.ai_enhance flag, written straight away and read
              server-side by the search function. It takes effect on the next search. */}
          <List.Item
            title={"AI Keresés"}
            description={`${AI_ENHANCE_DESCRIPTION}`}
            descriptionNumberOfLines={4}
            titleStyle={{ fontFamily: "Piazzolla-ExtraBold" }}
            style={{ paddingHorizontal: 0 }}
            left={(props) => <List.Icon {...props} color={theme.colors.primary} icon={AI_ENHANCE_ICON} />}
            right={() => (
              <Switch
                value={prefs.aiEnhance}
                disabled={!prefsHydrated}
                onValueChange={(v) => {
                  setPref("aiEnhance", v);
                }}
              />
            )}
          />
          <Button
            mode="contained"
            testID="buziness-filter-apply"
            onPress={() => onApply(circleLocal, ingyenLocal)}
            style={{ alignSelf: "flex-end" }}
          >
            Kész
          </Button>
        </ModalCard>
      </Modal>
    </Portal>
  );
};

export default BuzinessFilterModal;
