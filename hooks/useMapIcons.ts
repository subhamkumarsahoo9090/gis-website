"use client";

import { useEffect, useState } from "react";
import { IconUrlMap, loadIconUrls, subscribeIconUrls } from "@/services/icon.service";

/** Backend map icons as a key → image URL map (empty until loaded). */
export function useMapIcons(): IconUrlMap {
  const [urls, setUrls] = useState<IconUrlMap>({});

  useEffect(() => {
    let cancelled = false;
    loadIconUrls()
      .then((loaded) => {
        if (!cancelled) setUrls(loaded);
      })
      .catch((error) => console.error("Failed to load map icons:", error));
    const unsubscribe = subscribeIconUrls((next) => setUrls(next));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return urls;
}
