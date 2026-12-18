import React, { useState, useMemo, useEffect } from "react";
import { View, FlatList, Pressable, TextStyle } from "react-native";
import { Portal, Modal, Appbar, Divider, Text, Button } from "react-native-paper";
import { ThemedView } from "./ThemedView";
import { ThemedText } from "./ThemedText";
import features from "./whatToDoFeatures.json";
import style from "./styles";
import { Href, Link } from "expo-router";
import { Spacing } from "@/constants/spacing";

interface FeatureItem {
  title: string;
  description: string;
  links?: { title: string; url: string }[];
}

interface WhatToDoProps {
  visible: boolean;
  onDismiss: () => void;
}

// Very lightweight markdown renderer (bold + italic + line breaks)
function renderMarkdown(md: string) {
  const paragraphs = md.split(/\n\n+/);
  return paragraphs.map((p, i) => {
    const parts: Array<{ text: string; style?: TextStyle; key: string }> = [];
    let remaining = p;
    let idx = 0;
    // Handle bold **text** and italic *text*
    const regex = /(\*\*[^*]+\*\*)|(\*[^*]+\*)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(p))) {
      const matchText = match[0];
      const start = match.index;
      const before = remaining.slice(0, start - idx);
      if (before) parts.push({ text: before, key: `${i}-b-${start}` });
      const content = matchText.replace(/^\*\*?|\*$/g, "").replace(/^\*\*|\*\*$/g, "").replace(/^\*|\*$/g, "");
      const isBold = /^\*\*.*\*\*$/.test(matchText);
      const isItalic = /^\*.*\*$/.test(matchText) && !isBold;
      parts.push({
        text: content,
        style: { fontWeight: isBold ? "bold" : undefined, fontStyle: isItalic ? "italic" : undefined },
        key: `${i}-m-${start}`,
      });
      idx = start + matchText.length;
      remaining = p.slice(idx);
    }
    if (remaining) parts.push({ text: remaining, key: `${i}-r` });

    return (
      <Text key={i} style={{ marginBottom: Spacing.sm, lineHeight: 20 }}>
        {parts.map((part) => (
          <Text key={part.key} style={part.style}>{part.text}</Text>
        ))}
      </Text>
    );
  });
}

export const WhatToDo: React.FC<WhatToDoProps> = ({ visible, onDismiss }) => {
  const [selected, setSelected] = useState<FeatureItem | null>(null);

  const data: FeatureItem[] = useMemo(() => features as FeatureItem[], []);
  useEffect(() => {
    if (!visible) setSelected(null);
  }, [visible]);

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={() => {
          setSelected(null);
          onDismiss();
        }}
        style={{ alignItems: "center", justifyContent: "center" }}
        contentContainerStyle={[{ width: "92%", maxHeight: "90%", minHeight: 300 }]}
      >
        <ThemedView style={[style.containerStyle, { padding: 0, overflow: "hidden", flex: undefined }]}>          
          <Appbar.Header elevated={false} style={{ backgroundColor: "transparent" }}>
            {selected && (
              <Appbar.BackAction onPress={() => setSelected(null)} />
            )}
            <Appbar.Content title={selected ? selected.title : "Mit tudsz itt csinálni?"} />
            <Appbar.Action icon="close" onPress={() => { setSelected(null); onDismiss(); }} />
          </Appbar.Header>
          <Divider />
          {!selected && (
            <FlatList
              data={data}
              keyExtractor={(item) => item.title}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => setSelected(item)}
                  style={({ pressed }) => ({
                    paddingHorizontal: Spacing.lg,
                    paddingVertical: 14,
                    backgroundColor: pressed ? "rgba(0,0,0,0.05)" : "transparent",
                  })}
                >
                  <ThemedText variant="titleMedium" style={{ fontWeight: "600" }}>{item.title}</ThemedText>
                </Pressable>
              )}
              ItemSeparatorComponent={() => <Divider />}
              contentContainerStyle={{ paddingBottom: Spacing.sm }}
            />
          )}
          {selected && (
            <View style={{ paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xl }}>
              <View style={{ marginBottom: Spacing.md }}>{renderMarkdown(selected.description)}</View>
              {selected.links && selected.links.length > 0 && (
                <View style={{ marginBottom: Spacing.lg, flexWrap:"wrap" }}>
                  {selected.links.map((l) => 
                    (<Link asChild key={l.url} href={l.url as Href} style={{ marginBottom: 6 }}>
                      <Button onPress={()=>onDismiss()}
                        mode="contained">{l.title}</Button>
                    </Link>
                    ))}
                </View>
              )}
            </View>
          )}
        </ThemedView>
      </Modal>
    </Portal>
  );
};

export default WhatToDo;
