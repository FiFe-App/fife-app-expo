import { useState } from "react";
import { Button } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { UserState } from "@/redux/store.type";
import { supabase } from "./supabase";
import { addSnack, showDialog } from "@/redux/reducers/infoReducer";
import { trackPromise } from "react-promise-tracker";
import wrapper from "../functions/wrapper";

interface RecommendBuzinessButtonProps {
  buzinessId: number;
  recommended?: boolean;
  setRecommended: React.Dispatch<React.SetStateAction<boolean>>;
  style?: any;
  /** Button mode when NOT yet recommended. Defaults to "contained". */
  mode?: React.ComponentProps<typeof Button>["mode"];
}

export const RecommendBuzinessButton = ({
  buzinessId,
  recommended,
  setRecommended,
  style,
  mode = "contained",
}: RecommendBuzinessButtonProps) => {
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
          title: "Mégsem ajánlod?",
          text: "Visszavonhatod az ajánlásod, ha meggondoltad magad.",
          onSubmit: () => {
            setLoading(true);
            trackPromise(
              wrapper<null, any>(
                supabase
                  .from("buzinessRecommendations")
                  .delete()
                  .eq("buziness_id", buzinessId)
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
          submitText: "Törlés",
        }),
      );
    } else {
      dispatch(
        showDialog({
          title: "Bizotsan ajánlod?",
          text: "Csak akkor jelöld a bizniszt ajánlottnak, ha tudod, hogy valós és hasznos.",
          onSubmit: () => {
            setLoading(true);
            trackPromise(
              wrapper<null, any>(
                supabase
                  .from("buzinessRecommendations")
                  .insert({
                    author: myUid,
                    buziness_id: buzinessId,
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
          submitText: "Ajánlom",
        }),
      );
    }
  };

  return (
    <Button
      onPress={toggleRecommendation}
      style={style}
      mode={!recommended ? mode : "contained-tonal"}
      loading={loading}
    >
      {recommended ? "Már ajánlottam." : "Ajánlom"}
    </Button>
  );
};
