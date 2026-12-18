import { useState, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import { supabase } from "@/lib/supabase/supabase";
import { Dimensions } from "react-native";
import { RootState } from "@/redux/store";
import { useMyLocation } from "./useMyLocation";
import { NearestProfile } from "@/redux/store.type";

export const NO_LOCATION_ERROR = "Add meg a környéked, hogy lásd kik laknak ott";

/** Shown when the search succeeded but nobody matched — not an error state. */
export const NO_NEARBY_USERS = "Nincs még FiFe a környékeden";
export const NO_NEARBY_USERS_HINT =
  "Csak azok jelennek meg, akik megadták a környéküket a profiljukban.";

/**
 * `pageSize` defaults to what fits the screen as rows; the map view asks for more, since every
 * fife on it is a pin.
 */
export function useFifeSearch(pageSize?: number) {
  const PAGE_SIZE = pageSize ?? Math.floor(Dimensions.get("window").height / 100);

  const { myLocation } = useMyLocation();

  // Profile location as fallback when GPS is not available
  const profileLocation = useSelector(
    (state: RootState) => state.user.userData?.location,
  );

  // User-selected location from MapSelector (highest priority)
  const searchCircle = useSelector(
    (state: RootState) => state.users.userSearchParams?.searchCircle,
  );

  const [data, setData] = useState<NearestProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [skip, setSkip] = useState(0);
  // Which fetch is the latest: a fetch starts again whenever the place, the page size or the
  // reload changes, and an older answer that comes back after a newer one must not replace it
  // (nor end the newer one's loading) — its fifék would stay on the map as if they were the new.
  const requestIdRef = useRef(0);

  const getSearchLocation = useCallback(() => {
    // Priority: 1) User-selected location, 2) GPS location, 3) profile location
    if (searchCircle?.location?.latitude != null && searchCircle?.location?.longitude != null) {
      return {
        lat: searchCircle.location.latitude,
        long: searchCircle.location.longitude,
        distance: 100000,
      };
    }
    if (myLocation?.coords?.latitude != null && myLocation?.coords?.longitude != null) {
      return {
        lat: myLocation.coords.latitude,
        long: myLocation.coords.longitude,
        distance: 100000,
      };
    }
    if (profileLocation?.lat != null && profileLocation?.lng != null) {
      return {
        lat: profileLocation.lat,
        long: profileLocation.lng,
        distance: 100000,
      };
    }
    return null;
  }, [searchCircle, myLocation, profileLocation]);

  const fetch = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setSkip(0);
    setHasMore(true);

    const searchLocation = getSearchLocation();

    if (!searchLocation) {
      setError(NO_LOCATION_ERROR);
      setData([]);
      setLoading(false);
      return;
    }

    try {
      // Call nearest_profiles function with location parameters
      const { data: profiles, error } = await supabase.rpc("nearest_profiles", {
        p_lat: searchLocation.lat,
        p_long: searchLocation.long,
        p_distance: searchLocation.distance,
        skip: 0,
        take: PAGE_SIZE,
      });
      if (requestId !== requestIdRef.current) return;

      if (error) {
        console.log(error);
        setError(error.message);
        setData([]);
        setLoading(false);
        return;
      }

      setData((profiles as NearestProfile[]) || []);
      setHasMore((profiles?.length || 0) === PAGE_SIZE);
      setLoading(false);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Unknown error");
      setData([]);
      setLoading(false);
    }
  }, [getSearchLocation, PAGE_SIZE]);

  const fetchNextPage = useCallback(async () => {
    if (!hasMore || loading) return;

    // A next page belongs to the fetch it continues: a new fetch makes it stale.
    const requestId = requestIdRef.current;
    setLoading(true);
    setError(null);
    const nextSkip = skip + PAGE_SIZE;

    const searchLocation = getSearchLocation();

    if (!searchLocation) {
      setError(NO_LOCATION_ERROR);
      setLoading(false);
      return;
    }

    try {
      const { data: profiles, error } = await supabase.rpc("nearest_profiles", {
        p_lat: searchLocation.lat,
        p_long: searchLocation.long,
        p_distance: searchLocation.distance,
        skip: nextSkip,
        take: PAGE_SIZE,
      });
      if (requestId !== requestIdRef.current) return;

      if (error) {
        
        console.error(error);
        
        setError(error.message);
        setLoading(false);
        return;
      }

      setData(prevData => [...prevData, ...((profiles as NearestProfile[]) || [])]);
      setHasMore((profiles?.length || 0) === PAGE_SIZE);
      setSkip(nextSkip);
      setLoading(false);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Unknown error");
      setLoading(false);
    }
  }, [hasMore, loading, skip, PAGE_SIZE, getSearchLocation]);

  return { 
    data, 
    loading, 
    error, 
    hasMore, 
    fetch, 
    fetchNextPage 
  };
}