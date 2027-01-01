import React, { useCallback, useRef } from "react";
import { ScrollView, TextInput, type ScrollViewProps, type View } from "react-native";

import { Spacing } from "@/constants/spacing";

/**
 * The ScrollView for the content of a KeyboardAwareModal. The modal already
 * sits above the keyboard and shrinks with it, so all that is left is to keep
 * the focused input's bottom inside this view: when the keyboard shrinks it
 * (layout) and when the text grows by a line (content size).
 */
export function ModalScrollView({
  onLayout,
  onContentSizeChange,
  onScroll,
  ...props
}: ScrollViewProps) {
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);

  const keepInputVisible = useCallback(() => {
    // The ref type lacks measureInWindow, which every host view has.
    const scroll = scrollRef.current as (ScrollView & View) | null;
    const input = TextInput.State.currentlyFocusedInput();
    if (!scroll || !input?.measureInWindow) return;
    input.measureInWindow((_x, inputY, _w, inputHeight) => {
      scroll.measureInWindow((_sx, viewY, _sw, viewHeight) => {
        const below = inputY + inputHeight + Spacing.md - (viewY + viewHeight);
        if (below > 0) scroll.scrollTo({ y: scrollY.current + below, animated: false });
      });
    });
  }, []);

  return (
    <ScrollView
      ref={scrollRef}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      {...props}
      onLayout={(e) => {
        onLayout?.(e);
        keepInputVisible();
      }}
      onContentSizeChange={(w, h) => {
        onContentSizeChange?.(w, h);
        keepInputVisible();
      }}
      onScroll={(e) => {
        scrollY.current = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      }}
    />
  );
}
