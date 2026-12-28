import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { describeError } from "@/lib/networkError";
import { supabase } from "@/lib/supabase/supabase";
import { login, setUserData } from "@/redux/reducers/userReducer";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { makeRedirectUri } from "expo-auth-session";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { Button, TextInput } from "react-native-paper";
import { useDispatch } from "react-redux";
import { Spacing } from "@/constants/spacing";
import { BorderRadius } from "@/constants/borderRadius";

export default function Index() {
  const dispatch = useDispatch();
  // Must match the sign-up step's redirect: a hardcoded localhost URL here sent
  // every re-sent confirmation link to a host the user's device cannot reach.
  const redirectTo = makeRedirectUri({ path: "/csatlakozom/elso-lepesek" });
  const [loading, setLoading] = useState(false);
  const [edit, setEdit] = useState(false);
  const [res, setRes] = useState<null | string>(null);
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      console.log(data, error);

      if (data.session?.user.confirmed_at) {
        dispatch(setUserData({ ...data.session.user }));
        dispatch(login(data.session.user.id));
        router.push("/csatlakozom/elso-lepesek");
      }
    });
  }, [dispatch, res]);

  const send = () => {
    console.log("sending");
    update()
      .then(() => {
        supabase.auth
          .resend({
            type: "signup",
            email,
            options: {
              emailRedirectTo: redirectTo,
            },
          })
          .then((res) => {
            console.log(res);
            if (res.error) {
              const err = res.error;
              console.log(err);
              if (err.code === "over_email_send_rate_limit")
                setRes(
                  "Kérlek várj még egy kicsit mielőtt újabb email-t kérsz.",
                );
              else if (err.code === "validation_failed")
                setRes("Nem megfelelő email-cím");
              else setRes(describeError(err));
              return;
            }

            if (res.data)
              setRes("Email elküldve! Nézd meg a spam mappában is!");
          })
          .catch((err) => {
            console.error("asd", err);
            setRes("A túróba. Valami hiba történt, próbáld meg újra!");
          });
      })
      .catch((err) => {
        console.log("err", err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const update = async () => {
    if (edit) {
      return await supabase.auth
        .updateUser({
          email,
        })
        .then((res) => {
          console.log(res);

          if (res.error) {
            if (res.error?.code === "user_not_found")
              setRes("Nem létezik ez a felhasználó");
            throw new Error(res.error.message);
          }
        });
    }
    return null;
  };

  useEffect(() => {
    AsyncStorage.getItem("email").then((res) => {
      if (res) setEmail(res);
    });
  }, []);

  return (
    <ThemedView style={{ flex: 1, padding: Spacing.lg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
      >
      <View style={{ justifyContent: "center", marginBottom: Spacing.lg }}></View>
      <View
        style={{
          maxWidth: 400,
          width: "100%",
          gap: Spacing.sm,
          flex: 3,
          justifyContent: "center",
          alignSelf:"center",
          alignItems:"center"
        }}
      >
        <ThemedText type="title">
          Kérlek igazold vissza az email-címedet
        </ThemedText>
        <View style={{ gap: Spacing.lg, width:"100%" }}>
          <ThemedText>Küldtünk egy email-t erre a címre:</ThemedText>
          {!edit ? (
            <ThemedText style={{ textAlign: "center" }}>{email}</ThemedText>
          ) : (
            <>
              <TextInput
                style={{
                  textAlign: "center",
                  borderRadius: BorderRadius.md,
                  padding: 0,
                  marginBottom: Spacing.lg
                }}
                placeholder="Az új email-címed"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                keyboardType="email-address"
                returnKeyType="send"
                onSubmitEditing={() => email && send()}
              />
            </>
          )}
          <Button
            onPress={send}
            loading={loading}
            disabled={!email}
            mode={edit ? "contained" : "contained-tonal"}
          >
            Email újraküldése
          </Button>
          {res && <ThemedText type="subtitle">{res}</ThemedText>}
          {edit ? <Button onPress={()=>setEdit(false)}>Mégsem</Button> :
            <Button onPress={() => setEdit(true)}>Elírtad az email-címed?</Button>}
        </View>
      </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}
