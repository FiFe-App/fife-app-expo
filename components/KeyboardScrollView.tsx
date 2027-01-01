import React, { forwardRef } from "react";
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewProps,
  type KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";

import { Spacing } from "@/constants/spacing";

/**
 * How far the line being typed stays above the keyboard. It is measured from
 * the caret, so it covers a field's own bottom padding plus a small gap.
 */
export const INPUT_KEYBOARD_GAP = Spacing.xxxl;

/**
 * The ScrollView for every screen with a text input. It follows the focused
 * input as the keyboard opens and as the text grows line by line, on both
 * platforms. Do not wrap it in a KeyboardAvoidingView or give it
 * automaticallyAdjustKeyboardInsets: it makes its own room for the keyboard.
 *
 * Inside a modal use ModalScrollView instead.
 */
export const KeyboardScrollView = forwardRef<
  KeyboardAwareScrollViewRef,
  React.PropsWithChildren<KeyboardAwareScrollViewProps>
>(function KeyboardScrollView(props, ref) {
  return (
    <KeyboardAwareScrollView
      ref={ref}
      bottomOffset={INPUT_KEYBOARD_GAP}
      keyboardShouldPersistTaps="handled"
      {...props}
    />
  );
});
