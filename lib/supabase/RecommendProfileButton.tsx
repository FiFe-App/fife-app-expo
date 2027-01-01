import { useState } from "react";
import { Button } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { UserState } from "@/redux/store.type";
import { supabase } from "./supabase";
import { addSnack, showDialog } from "@/redux/reducers/infoReducer";
import { trackPromise } from "react-promise-tracker";
import wrapper from "../functions/wrapper";

interface RecommendProfileButtonProps {
  profileId: string;
  recommended?: boolean;
  disabled?: boolean;
  setRecommended: React.Dispatch<React.SetStateAction<boolean>>;
  style?: any;
}

export const RecommendProfileButton = ({
  profileId,
  recommended,
  disabled,
  setRecommended,
  style,
}: RecommendProfileButtonProps) => {
  const { uid: myUid }: UserState = useSelector(
    (state: RootState) => state.user,
  );
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);

  const toggleRecommendation = async () => {
    if (!myUid) return;
    if (recommended) {
      dispatch(
        showDialog({
          title: "Mégsem bízol benne?",
          text: "Visszavonhatod a támogatásod, ha meggondoltad magad.",
          onSubmit: () => {
            setLoading(true);
            trackPromise(
              wrapper<null, any>(
                supabase
                  .from("profileRecommendations")
                  .delete()
                  .eq("profile_id", profileId)
                  .eq("author", myUid)
                  .then((res) => {
                    // A failed delete leaves the recommendation in place: say so
                    // instead of showing it as withdrawn.
                    if (!res.error) setRecommended(false);
                    else dispatch(addSnack({ title: "Nem sikerült visszavonni. Próbáld újra később." }));
                    setLoading(false);
                  }),
              ),
              "deleteRecommendation",
            );
          },
          submitText: "Nem támogatom",
        }),
      );
    } else {
      dispatch(
        showDialog({
          title: "Bizotsan megbízol benne?",
          text: "Csak akkor jelöld őt megbízhatónak, ha úgy gondolod, hogy nem fog mást átverni.",
          onSubmit: () => {
            setLoading(true);
            trackPromise(
              wrapper<null, any>(
                supabase
                  .from("profileRecommendations")
                  .insert({
                    author: myUid,
                    profile_id: profileId,
                  })
                  .then((res) => {
                    if (!res.error) setRecommended(true);
                    else dispatch(addSnack({ title: "Nem sikerült elmenteni. Próbáld újra később." }));
                    setLoading(false);
                  }),
              ),
              "deleteRecommendation",
            );
          },
          submitText: "Igen!",
        }),
      );
    }
  };

  return (
    <Button
      onPress={toggleRecommendation}
      style={style}
      mode={!recommended ? "contained" : "contained-tonal"}
      loading={loading}
      disabled={disabled}
    >
      {recommended ? "Megbízom benne." : "Megbízhatónak jelölöm!"}
    </Button>
  );
};
