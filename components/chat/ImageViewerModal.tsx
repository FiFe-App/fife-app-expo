import { Image } from "expo-image";
import React, { useRef, useState } from "react";
import {
  FlatList,
  Modal,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { IconButton, Text } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ImageViewerModalProps {
  visible: boolean;
  urls: (string | null)[];
  initialIndex?: number;
  onDismiss: () => void;
}

/** Full-screen pictures of a message; swipe sideways between them. */
export function ImageViewerModal({
  visible,
  urls,
  initialIndex = 0,
  onDismiss,
}: ImageViewerModalProps) {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const [index, setIndex] = useState(initialIndex);
  const listRef = useRef<FlatList<string | null>>(null);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
      onShow={() => setIndex(initialIndex)}
      supportedOrientations={["portrait", "landscape"]}
    >
      <View style={styles.backdrop}>
        <FlatList
          ref={listRef}
          data={urls}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={initialIndex}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          keyExtractor={(item, i) => `${i}-${item ?? ""}`}
          onMomentumScrollEnd={(e) =>
            setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
          }
          renderItem={({ item }) => (
            <View style={{ width, height, justifyContent: "center" }}>
              {!!item && (
                <Image
                  source={item}
                  style={{ width, height: height * 0.85 }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              )}
            </View>
          )}
        />
        <View style={[styles.topBar, { top: top + 8 }]} pointerEvents="box-none">
          {urls.length > 1 ? (
            <Text style={styles.counter}>
              {index + 1} / {urls.length}
            </Text>
          ) : (
            <View />
          )}
          <IconButton
            icon="close"
            iconColor="white"
            containerColor="rgba(0,0,0,0.4)"
            mode="contained"
            onPress={onDismiss}
            accessibilityLabel="Bezárás"
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
  },
  topBar: {
    position: "absolute",
    left: 16,
    right: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  counter: {
    color: "white",
  },
});
