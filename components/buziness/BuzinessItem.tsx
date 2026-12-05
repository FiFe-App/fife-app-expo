import toDistanceText from "@/lib/functions/distanceText";
import getMediaKind from "@/lib/functions/getMediaKind";
import wrapper from "@/lib/functions/wrapper";
import { supabase } from "@/lib/supabase/supabase";
import { showDialog } from "@/redux/reducers/infoReducer";
import { RootState } from "@/redux/store";
import { BuzinessItemInterface } from "@/redux/store.type";
import { Link, router } from "expo-router";
import React, { memo } from "react";
import {
  GestureResponderEvent,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Button, Icon, Surface, Text } from "react-native-paper";
import { trackPromise } from "react-promise-tracker";
import { useDispatch, useSelector } from "react-redux";
import CategoryChip from "../CategoryChip";
import MetaStat from "../MetaStat";
import { Spacing } from "@/constants/spacing";
import { BorderRadius } from "@/constants/borderRadius";
import { useAppTheme } from "@/assets/theme";
import { buzinessIcon, getCategory } from "@/constants/categories";

interface BuzinessItemProps {
  data: BuzinessItemInterface;
  showOptions?: boolean;
  preview?: boolean;
}

const BuzinessItem = memo(({ data, showOptions, preview }: BuzinessItemProps) => {
  const { author, title: titleAndCats, description, id } = data;

  const recommendations = typeof data?.recommendations?.[0]?.count === "number" ? data?.recommendations?.[0]?.count : data.recommendations;
  const uid = useSelector((state: RootState) => state.user.uid);
  const theme = useAppTheme();
  
  const myBuziness = author === uid;
  const dispatch = useDispatch();

  const distance = data.distance ? Math.round(data?.distance * 10) / 10 : null;
  const distanceText =
    distance !== null
      ? distance !== 0
        ? toDistanceText(distance / 1000) + " távolságra"
        : "közel hozzád"
      : "";
  // A biznisz saved as "Bárhol" has no location at all, so there is no distance
  // to show. Without this it would simply have no location line, which reads as
  // missing data rather than as the deliberate choice it is.
  const anywhere = !data.location;

  const isNew = data?.created_at && new Date().getTime() - new Date(data.created_at).getTime() < 1000 * 60 * 60 * 24 * 10;

  const mediaCounts = (
    [
      { kind: "image", icon: "image", label: "kép" },
      { kind: "video", icon: "video", label: "videó" },
      { kind: "audio", icon: "music-note", label: "hang" },
    ] as const
  )
    .map((type) => ({
      ...type,
      count:
        data.images?.filter((i) => getMediaKind(i) === type.kind).length || 0,
    }))
    .filter((type) => type.count > 0);

  const splitted = titleAndCats?.split(" $ ");
  const title = splitted?.[0] || "";
  const categories = splitted.splice(1);
  const category = getCategory(data.category);

  const showDelete = (e: GestureResponderEvent) => {
    e.stopPropagation();
    e.preventDefault();
    dispatch(
      showDialog({
        title: title + " törlése?",
        text: "Nem fogod tudni visszavonni!",
        onSubmit: () => {
          trackPromise(
            wrapper<null, any>(
              supabase
                .from("buziness")
                .delete()
                .eq("id", id)
                .then((res) => {
                  router.navigate({ pathname: "/user", params: { uid } });
                })
            ),
            "dialog"
          );
        },
        submitText: "Törlés",
      })
    );
  };

  const card = (
    <Surface style={styles.container} elevation={2} mode="flat">
          <View style={{ flexDirection: "row", gap: Spacing.sm }}>
            {(!!data.icon || !!category) && (
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: theme.colors.secondaryContainer,
                }}
              >
                <Icon testID="buziness-item-icon" source={buzinessIcon(data)} size={22} color={theme.colors.onSecondaryContainer} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text variant="titleLarge" style={{ fontSize: 18, lineHeight: 24 }}>{title}</Text>
              <View style={{ flexWrap: "wrap", flexDirection: "row", gap: Spacing.xs, marginTop: Spacing.xs, maxHeight: 52, overflow:"hidden" }}>
                {!!category && (
                  <CategoryChip
                    key="category-main"
                    icon={category.defaultIcon}
                    iconColor={theme.colors.onSecondaryContainer}
                    style={{ backgroundColor: theme.colors.secondaryContainer }}
                    textStyle={{ color: theme.colors.onSecondaryContainer }}
                  >
                    {category.name}
                  </CategoryChip>
                )}
                {!!isNew && <CategoryChip key="category-new" style={{ backgroundColor: theme.colors.tertiary }} textStyle={{ color: theme.colors.onTertiary }}>új</CategoryChip>}
                {!!data.ingyen && <CategoryChip key="category-ingyen" style={{ backgroundColor: theme.colors.nature }} textStyle={{ color: theme.colors.onNature }}>ingyenes</CategoryChip>}
                {categories?.map((e, i) => {
                  if (e.trim())
                    return (
                      <CategoryChip key={"category" + i}>{e}</CategoryChip>
                    );
                })}
              </View>
            </View>
          </View>
          <View style={{ flexWrap: "wrap", flexDirection: "row", gap: Spacing.sm }}>
            {!!data.authorName && <MetaStat icon="account">{data.authorName}</MetaStat>}
            {recommendations > 0 && <MetaStat icon="account-group">{recommendations} ember ajánlja</MetaStat>}
            {anywhere ? (
              <MetaStat icon="wifi">Bárhol elérhető</MetaStat>
            ) : (
              !!distanceText && <MetaStat icon="map-marker">{distanceText}</MetaStat>
            )}
            {mediaCounts.map((stat) => (
              <MetaStat key={stat.label} icon={stat.icon}>
                {stat.count} {stat.label}
              </MetaStat>
            ))}
          </View>
          <Text variant="bodyMedium" numberOfLines={4} ellipsizeMode="tail" style={{ flex: 1 }}>
            {description}
          </Text>

          {showOptions && myBuziness && (
            <View style={{ flexDirection: "row", alignItems:"flex-end", gap: 4 }}>
              <Button
                icon="pencil-circle"
                mode="text"
                onPress={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  router.navigate({
                    pathname: "/biznisz/edit/[editId]",
                    params: { editId: id },
                  });
                }}
              >Szerkesztés</Button>
              <Button textColor={theme.colors.error} mode="text" icon="delete-circle" onPress={showDelete} >
                Törlés
              </Button>
            </View>
          )}
        </Surface>
  );

  if (preview) return card;

  return (
    <Link href={{ pathname: "/biznisz/[id]", params: { id: id } }} asChild>
      <Pressable>{card}</Pressable>
    </Link>
  );
});

BuzinessItem.displayName = "BuzinessItem";

export default BuzinessItem;

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
});
