import { useState, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loadBuzinesses, removeTrailingDivider, storeBuzinesses, storeBuzinessLoading, storeBuzinessSearchParams, storeBuzinessHasMore } from "@/redux/reducers/buzinessReducer";
import { invokeFunction } from "@/lib/supabase/invokeFunction";
import { countBucket, trackEvent } from "@/lib/analytics";
import { RootState } from "@/redux/store";
import { CircleType } from "@/redux/store.type";
import { useMyLocation } from "./useMyLocation";
import locationToCoords from "@/lib/functions/locationToCoords";

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function enrichWithDistance<T extends { distance?: number; location?: unknown }>(
  items: T[],
  myLocation: { coords: { latitude: number; longitude: number } } | null,
): T[] {
  if (!myLocation) return items;
  return items.map((item) => {
    if (item.distance != null || !item.location) return item;
    try {
      const [lon, lat] = locationToCoords(String(item.location));
      return { ...item, distance: haversineMeters(myLocation.coords.latitude, myLocation.coords.longitude, lat, lon) };
    } catch {
      return item;
    }
  });
}

export function useBuzinessSearch() {
  const PAGE_SIZE = 10;

  const { myLocation } = useMyLocation();

  const searchParams = useSelector((state: RootState) => state.buziness.searchParams);
  const searchCircle = searchParams?.searchCircle;
  const loading = searchParams?.loading ?? false;

  // Refs so that stale useCallback closures (e.g. search passed to the nav header
  // via useFocusEffect with empty deps) always read the latest values.
  const searchParamsRef = useRef(searchParams);
  searchParamsRef.current = searchParams;
  // The text being searched is the one for every kind of search, see redux/reducers/searchReducer.
  const searchText = useSelector((state: RootState) => state.search.text);
  const searchTextRef = useRef(searchText);
  searchTextRef.current = searchText;
  const searchView = useSelector((state: RootState) => state.search.view);
  const searchViewRef = useRef(searchView);
  searchViewRef.current = searchView;
  const searchCircleRef = useRef(searchCircle);
  searchCircleRef.current = searchCircle;
  const myLocationRef = useRef(myLocation);
  myLocationRef.current = myLocation;

  const [error, setError] = useState<string | null>(null);
  const hasMore = useSelector((state: RootState) => state.buziness.hasMore ?? true);
  const dispatch = useDispatch();

  const search = useCallback(async (query?: string, overrides?: { ingyen?: boolean; searchCircle?: CircleType; category?: string | null }) => {
    console.log("searching for", query);
    const params = searchParamsRef.current;

    dispatch(storeBuzinesses([]));
    dispatch(storeBuzinessLoading(true));
    setError(null);
    dispatch(storeBuzinessSearchParams({ skip: 0 }));
    dispatch(storeBuzinessHasMore(true));

    const effectiveSearchCircle = overrides?.searchCircle ?? searchCircleRef.current;
    const loc = myLocationRef.current;
    const searchLocation = effectiveSearchCircle
      ? {
        lat: effectiveSearchCircle.location.latitude,
        long: effectiveSearchCircle.location.longitude,
        maxdistance: effectiveSearchCircle.radius,
      }
      : loc
        ? {
          lat: loc.coords.latitude,
          long: loc.coords.longitude,
          maxdistance: 100000,
        }
        : {
          lat: 47.4979,
          long: 19.0402,
          maxdistance: 100000,
        };

    try {
      const effectiveQuery = query ?? searchTextRef.current;
      const { data, error } = await invokeFunction("business-search", {
        body: {
          query: effectiveQuery,
          take: searchViewRef.current === "map" ? -1 : PAGE_SIZE,
          skip: 0,
          ingyen: overrides?.ingyen ?? params?.ingyen ?? false,
          // null in the overrides clears the category, so `??` would not do here.
          category: overrides?.category !== undefined ? overrides.category : params?.category ?? null,
          ...searchLocation,
        },
      });

      if (error) {
        setError(error.message);
        dispatch(storeBuzinesses([]));
        dispatch(storeBuzinessLoading(false));
        return;
      }

      // Never the query itself — only whether there was one.
      trackEvent("search", {
        hasQuery: !!effectiveQuery.trim(),
        type: searchViewRef.current,
        free: overrides?.ingyen ?? params?.ingyen ?? false,
        category: (overrides?.category !== undefined ? overrides.category : params?.category) ?? "none",
        customArea: !!effectiveSearchCircle,
        results: countBucket(data?.length || 0),
      });
      dispatch(storeBuzinesses(enrichWithDistance(data || [], myLocationRef.current)));
      dispatch(storeBuzinessHasMore(searchViewRef.current !== "map" && (data?.length || 0) === PAGE_SIZE));
      dispatch(storeBuzinessLoading(false));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      dispatch(storeBuzinesses([]));
      dispatch(storeBuzinessLoading(false));
    }
  }, [dispatch]);

  const loadNext = useCallback(async () => {
    const params = searchParamsRef.current;
    const circle = searchCircleRef.current;
    const loc = myLocationRef.current;
    if (!hasMore || loading || searchViewRef.current === "map") return;
    
    dispatch(storeBuzinessLoading(true));
    setError(null);
    const currentSkip = params?.skip || 0;
    const nextSkip = currentSkip + PAGE_SIZE;

    const searchLocation = circle
      ? {
        lat: circle.location.latitude,
        long: circle.location.longitude,
        maxdistance: circle.radius,
      }
      : loc
        ? {
          lat: loc.coords.latitude,
          long: loc.coords.longitude,
          maxdistance: 100000,
        }
        : {
          lat: 47.4979,
          long: 19.0402,
          maxdistance: 100000,
        };

    try {
      const { data, error } = await invokeFunction("business-search", {
        body: {
          query: searchTextRef.current,
          take: PAGE_SIZE,
          skip: nextSkip,
          ingyen: params?.ingyen || false,
          category: params?.category ?? null,
          ...searchLocation,
        },
      });

      if (error) {
        setError(error.message);
        dispatch(removeTrailingDivider());
        dispatch(storeBuzinessLoading(false));
        return;
      }

      if (!data || data.length === 0) {
        dispatch(removeTrailingDivider());
      } else {
        dispatch(loadBuzinesses(enrichWithDistance(data, myLocationRef.current)));
      }
      dispatch(storeBuzinessHasMore((data?.length || 0) === PAGE_SIZE));
      dispatch(storeBuzinessSearchParams({ skip: nextSkip }));
      dispatch(storeBuzinessLoading(false));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      dispatch(storeBuzinessLoading(false));
    }
  }, [hasMore, loading, dispatch]);

  return { error, canLoadMore: hasMore, search, loadNext };
}
