import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";

import { useMyLocation } from "@/hooks/useMyLocation";
import { addSnack } from "@/redux/reducers/infoReducer";

export interface Coords {
  latitude: number;
  longitude: number;
}

/**
 * The "where am I" of a map's locate button: the device's own position when the system lets the
 * app ask for it, the profile's place otherwise (a phone that says no, or a simulator), and a
 * snack when neither is known. Shared by the search map and the place picker.
 */
export function useDeviceLocate() {
  const dispatch = useDispatch();
  const { myLocation } = useMyLocation();
  // Whether the device may tell where it is (asked of the system once, and after a locate).
  const [deviceLocated, setDeviceLocated] = useState(false);

  useEffect(() => {
    let alive = true;
    Location.getForegroundPermissionsAsync()
      .then((permission) => alive && setDeviceLocated(permission.granted))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  /** The position to go to, or null (and a snack) when there is none. */
  const locate = useCallback(async (): Promise<Coords | null> => {
    let coords: Coords | undefined = myLocation?.coords;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.granted) {
        const position = await Location.getCurrentPositionAsync({});
        coords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        setDeviceLocated(true);
      }
    } catch (error) {
      console.log("locate failed", error);
    }
    if (!coords) {
      dispatch(
        addSnack({
          title:
            "Nem érem el a pozíciódat. Engedélyezd a telefon beállításaiban, vagy add meg a környéked a profilodban.",
        }),
      );
      return null;
    }
    return coords;
  }, [dispatch, myLocation]);

  return { located: deviceLocated || !!myLocation, locate };
}
