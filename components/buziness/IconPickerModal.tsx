import { useAppTheme } from "@/assets/theme";
import { BorderRadius } from "@/constants/borderRadius";
import { getCategory, iconsForCategory } from "@/constants/categories";
import { Spacing } from "@/constants/spacing";
import { ScrollView, View } from "react-native";
import { IconButton, Modal, Portal, Text } from "react-native-paper";
import { Button } from "../Button";
import { ModalCard, modalContainerStyle } from "../ModalCard";

interface IconPickerModalProps {
  visible: boolean;
  onDismiss: () => void;
  /** Its own icons are offered first. */
  category?: string | null;
  value?: string | null;
  onSelect: (icon: string) => void;
}

/** The list the biznisz's icon is picked from, the category's own icons leading. */
export const IconPickerModal = ({ visible, onDismiss, category, value, onSelect }: IconPickerModalProps) => {
  const theme = useAppTheme();
  const defaultIcon = getCategory(category)?.defaultIcon;

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={modalContainerStyle}
        dismissableBackButton
      >
        <ModalCard style={{ gap: Spacing.md, maxHeight: 560 }}>
          <Text variant="titleMedium">Válassz ikont</Text>
          <ScrollView>
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
              {iconsForCategory(category).map((icon) => {
                const selected = icon === value;
                return (
                  <IconButton
                    key={icon}
                    testID={`icon-option-${icon}`}
                    icon={icon}
                    size={26}
                    mode={selected ? "contained" : undefined}
                    selected={selected}
                    accessibilityLabel={icon === defaultIcon ? `${icon} (alapértelmezett)` : icon}
                    containerColor={selected ? theme.colors.secondaryContainer : undefined}
                    iconColor={selected ? theme.colors.onSecondaryContainer : theme.colors.primary}
                    style={{ borderRadius: BorderRadius.md }}
                    onPress={() => {
                      onSelect(icon);
                      onDismiss();
                    }}
                  />
                );
              })}
            </View>
          </ScrollView>
          <Button mode="text" onPress={onDismiss}>
            Mégse
          </Button>
        </ModalCard>
      </Modal>
    </Portal>
  );
};

export default IconPickerModal;
