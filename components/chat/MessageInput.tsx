import { BorderRadius } from "@/constants/borderRadius";
import { Spacing } from "@/constants/spacing";
import { GifResult, isGifSearchAvailable } from "@/lib/chat/giphy";
import { MAX_MESSAGE_IMAGES } from "@/lib/chat/messageImages";
import { Image } from "expo-image";
import * as ExpoImagePicker from "expo-image-picker";
import React, { useState } from "react";
import { ScrollView, View, StyleSheet } from "react-native";
import { IconButton, TextInput, useTheme } from "react-native-paper";
import { GifPickerModal } from "./GifPickerModal";

interface MessageInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: (text: string) => void;
  images: ExpoImagePicker.ImagePickerAsset[];
  onImagesChange: (images: ExpoImagePicker.ImagePickerAsset[]) => void;
  /** Sends a GIF straight away; leave it out to hide the GIF button. */
  onSendGif?: (gif: GifResult) => void;
  disabled?: boolean;
  /** Hides the attach-image button (group chats don't take images yet). */
  allowImage?: boolean;
}

export function MessageInput({
  value,
  onChangeText,
  onSend,
  images,
  onImagesChange,
  onSendGif,
  disabled = false,
  allowImage = true,
}: MessageInputProps) {
  const theme = useTheme();
  const [showGifs, setShowGifs] = useState(false);
  const canSend = !!value.trim() || images.length > 0;
  const remaining = MAX_MESSAGE_IMAGES - images.length;
  const showGifButton = !!onSendGif && isGifSearchAvailable();

  const handleSend = () => {
    if (canSend) {
      onSend(value.trim());
    }
  };

  const pickImages = async () => {
    if (remaining <= 0) return;
    const result = await ExpoImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      base64: true,
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      orderedSelection: true,
    }).catch((error) => {
      console.log(error);
    });

    if (result && !result.canceled)
      onImagesChange([...images, ...result.assets].slice(0, MAX_MESSAGE_IMAGES));
  };

  const removeImage = (index: number) =>
    onImagesChange(images.filter((_, i) => i !== index));

  return (
    <View style={styles.container}>
      {images.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.previews}
          keyboardShouldPersistTaps="handled"
        >
          {images.map((image, index) => (
            <View key={`${image.uri}-${index}`} style={styles.preview}>
              <Image
                source={image.uri}
                style={styles.previewImage}
                contentFit="cover"
              />
              <IconButton
                icon="close"
                size={14}
                mode="contained"
                containerColor={theme.colors.backdrop}
                iconColor="white"
                onPress={() => removeImage(index)}
                accessibilityLabel="Kép eltávolítása"
                style={styles.previewRemove}
              />
            </View>
          ))}
          {remaining > 0 && (
            <IconButton
              icon="plus"
              mode="outlined"
              size={24}
              onPress={pickImages}
              disabled={disabled}
              accessibilityLabel="További kép csatolása"
              style={styles.previewAdd}
            />
          )}
        </ScrollView>
      )}
      <TextInput
        mode="outlined"
        placeholder="Írj üzenetet..."
        value={value}
        onChangeText={onChangeText}
        submitBehavior="submit"
        returnKeyType="send"
        onSubmitEditing={handleSend}
        disabled={disabled}
        multiline={false}
        maxLength={1000}
        style={styles.input}
        left={
          allowImage ? (
            <TextInput.Icon
              icon="image-plus"
              color={theme.colors.secondary}
              onPress={pickImages}
              disabled={disabled || remaining <= 0}
              accessibilityLabel="Képek csatolása"
            />
          ) : undefined
        }
        right={
          showGifButton && !canSend ? (
            <TextInput.Icon
              icon="file-gif-box"
              color={theme.colors.secondary}
              onPress={() => setShowGifs(true)}
              disabled={disabled}
              accessibilityLabel="GIF küldése"
            />
          ) : (
            <TextInput.Icon
              icon="send-variant"
              color={theme.colors.secondary}
              onPress={handleSend}
              disabled={disabled || !canSend}
              accessibilityLabel="Küldés"
            />
          )
        }
      />
      {showGifButton && (
        <GifPickerModal
          visible={showGifs}
          onDismiss={() => setShowGifs(false)}
          onPick={(gif) => {
            setShowGifs(false);
            onSendGif?.(gif);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.sm
  },
  input: {
    backgroundColor: "transparent",
  },
  previews: {
    alignItems: "center",
    gap: Spacing.md,
    paddingTop: Spacing.sm,
    paddingRight: Spacing.md,
    paddingBottom: Spacing.xs,
    paddingLeft: Spacing.xs,
  },
  preview: {},
  previewAdd: {
    width: 72,
    height: 72,
    margin: 0,
    borderRadius: BorderRadius.md,
  },
  previewImage: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.md,
  },
  previewRemove: {
    position: "absolute",
    top: -8,
    right: -8,
    margin: 0,
  },
});
