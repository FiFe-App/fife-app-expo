import { ProfileSearchResult } from "@/redux/store.type";
import { supabase } from "@/lib/supabase/supabase";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, FAB, List } from "react-native-paper";
import { ThemedView } from "../ThemedView";
import { useDispatch, useSelector } from "react-redux";
import { ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { ThemedText } from "../ThemedText";
import { viewFunction } from "@/redux/reducers/tutorialReducer";
import UserItem from "../user/UserItem";
import { RootState } from "@/redux/store";
import { theme } from "@/assets/theme";
import { Spacing } from "@/constants/spacing";
import { MODE_SWITCH_CLEARANCE } from "@/constants/layout";

export interface ContactListProps {
  uid: string;
  myProfile?: boolean;
  name?: string;
}

export function SavedProfiles({ uid, myProfile, name }: ContactListProps) {
  const [contacts, setContacts] = useState<ProfileSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  useFocusEffect(
    useCallback(() => {
      const loadContacts = () => {
        if (!uid) return;
        supabase
          .from("profileRecommendations")
          // Only the columns `authenticated` may read from `profiles`: a `*`
          // here asks for location and push token too, and Postgres then
          // refuses the whole query, so the list always came back empty.
          .select(
            "profile:profiles!profileRecommendations_profile_id_fkey(id, full_name, username, avatar_url, website, created_at, updated_at, viewed_functions, profileRecommendations!profileRecommendations_profile_id_fkey(count), buzinesses:buziness(title)), author",
          )
          .eq("author", uid)
          .then((res) => {
            if (res.data) {
              setContacts(
                res.data
                  .map((r) => r.profile as unknown as ProfileSearchResult | null)
                  .filter((p): p is ProfileSearchResult => !!p),
              );
            }
            setLoading(false);
          });
      };
      loadContacts();
      if (uid) dispatch(viewFunction({ key: "contactsProfile", uid }));
      return () => { };
    }, [uid]),
  );
  return (
    <>
      <ThemedView style={{ flex: 1 }}>
        {contacts.length > 0 && <ThemedText variant="labelLarge" style={{ padding: Spacing.xs, color: theme.colors.secondary, fontWeight: "bold" }}>{myProfile ? "Őket jelölted megbízhatónak" : `Őket jelölte ${name} megbízhatónak`}</ThemedText>
        }<ScrollView contentContainerStyle={{ paddingBottom: MODE_SWITCH_CLEARANCE }}>
          {loading && (
            <View
              style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
            >
              <ActivityIndicator />
            </View>
          )}
          <List.Section style={{ gap: Spacing.sm }}>
            {!loading &&
              (contacts.length ? (
                contacts.map((contact) => (
                  <UserItem key={contact.id} data={contact} />
                ))
              ) : (
                <View style={{ alignItems: "center", gap: Spacing.lg, padding: Spacing.sm }}>
                  <Image
                    source={require("@/assets/images/HeroImage.png")}
                    style={{ height: 200, width: "100%" }}
                    contentFit="contain"
                  />
                  <ThemedText type="subtitle">
                    {myProfile
                      ? "Itt fognak megjelenni a mentett profiljaid."
                      : `${name} még nem jelölt meg senkit megbízhatónak.`}
                  </ThemedText>
                </View>
              ))}
          </List.Section>
        </ScrollView>
      </ThemedView>

    </>
  );
}

const styles = StyleSheet.create({
  fabStyle: {
    bottom: Spacing.lg,
    right: Spacing.lg,
    position: "absolute",
  },
});
