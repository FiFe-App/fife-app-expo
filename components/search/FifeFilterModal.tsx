import { Spacing } from "@/constants/spacing";
import { storeUserSearchParams } from "@/redux/reducers/usersReducer";
import { RootState } from "@/redux/store";
import { Modal, Portal, Text } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { Button } from "../Button";
import { ModalCard, modalContainerStyle } from "../ModalCard";
import LocationFilter from "./LocationFilter";

interface FifeFilterModalProps {
  visible: boolean;
  onDismiss: () => void;
}

/** "Hol keresel?" for fifék: the place the FiFe Radar looks around, or "Bárhol". */
export const FifeFilterModal = ({ visible, onDismiss }: FifeFilterModalProps) => {
  const dispatch = useDispatch();
  const searchCircle = useSelector(
    (state: RootState) => state.users.userSearchParams?.searchCircle,
  );

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onDismiss} contentContainerStyle={modalContainerStyle}>
        <ModalCard testID="fife-filter-modal" style={{ gap: Spacing.sm }}>
          <Text variant="titleMedium">FiFék szűrése</Text>
          {/* The only filter here, so a change applies at once; "Kész" just closes. */}
          <LocationFilter
            value={searchCircle}
            onChange={(c) => dispatch(storeUserSearchParams({ searchCircle: c }))}
          />
          <Button onPress={onDismiss} style={{ alignSelf: "flex-end" }}>
            Kész
          </Button>
        </ModalCard>
      </Modal>
    </Portal>
  );
};

export default FifeFilterModal;
