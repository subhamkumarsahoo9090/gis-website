"use client";

import React, { createContext, useContext, useEffect, useRef, useState, ReactNode, Dispatch, SetStateAction } from "react";
import { isSavedMapFocus, loadView, saveMapHome, saveView } from "@/lib/viewState";

export interface MapFocus {
  id: string;
  label: string;
  bounds: [[number, number], [number, number]];
  geojson: any | null;
  showBoundary: boolean;
  requestedAt: number;
  /** Place pin from the header search. Not saved, so a refresh returns to the previous map. */
  point?: [number, number];
  ephemeral?: boolean;
  /** Set only when this focus was restored from the last visit, so the map keeps its saved zoom. */
  restoreView?: boolean;
}

// 1️⃣ Define context type
interface AppContextType {
  mapFocus: MapFocus | null;
  setMapFocus: Dispatch<SetStateAction<MapFocus | null>>;
  mapHome: number;
  showMapHome: () => void;
  depthPick: boolean;
  setDepthPick: Dispatch<SetStateAction<boolean>>;
  /** When on, a click or tap on a map item opens its detail panel. */
  infoMode: boolean;
  setInfoMode: Dispatch<SetStateAction<boolean>>;
  layers: {
    PIT: boolean;
    Manhole: boolean;
    OFC: boolean;
    Trench: boolean;
    Coupler: boolean;
    blowingManholes: boolean;
    Rack: boolean;
    "Geo Tagged Video": boolean;
    Splitter: boolean;
    Pole: boolean;
    Span: boolean;
    GP: boolean;
    "Route Indicator": boolean;
    CPE: boolean;
    FDP: boolean;
    FDC: boolean;
    FPOI: boolean;
    Depth: boolean;
    Equipment: boolean;
    Loop: boolean;
    P2P: boolean;
  };
  toggleLayer: (layerName: string, checked: boolean) => void;
  landbaseVisible: Record<string, boolean>;
  setLandbaseVisible: Dispatch<SetStateAction<Record<string, boolean>>>;
  pitUpdateFlag: boolean;
  manholeUpdateFlag: boolean;
  ofcUpdateFlag: boolean;
  trenchUpdateFlag: boolean;
  couplerUpdateFlag: boolean;
  pitCoordinateUpdateFlag: boolean;
  setPitUpdateFlag: Dispatch<SetStateAction<boolean>>;
  setManholeUpdateFlag: Dispatch<SetStateAction<boolean>>;
  setOfcUpdateFlag: Dispatch<SetStateAction<boolean>>;
  setTrenchUpdateFlag: Dispatch<SetStateAction<boolean>>;
  setCouplerUpdateFlag: Dispatch<SetStateAction<boolean>>;
  setPitCoordinateUpdateFlag: Dispatch<SetStateAction<boolean>>;
  blowingManholesUpdateFlag: boolean;
  setBlowingManholesUpdateFlag: Dispatch<SetStateAction<boolean>>;
}

// 2️⃣ Create context
const AppContext = createContext<AppContextType | undefined>(undefined);

// 3️⃣ Provider component
export const AppContextProvider = ({ children }: { children: ReactNode }) => {
  const [layers, setLayers] = useState({
    PIT: false,
    Manhole: false,
    OFC: false,
    Trench: false,
    Coupler: false,
    blowingManholes: false,
    Rack: false,
    "Geo Tagged Video": false,
    Splitter: false,
    Pole: false,
    Span: false,
    GP: false,
    "Route Indicator": false,
    CPE: false,
    FDP: false,
    FDC: false,
    FPOI: false,
    Depth: false,
    Equipment: false,
    Loop: false,
    P2P: false,
  });
  const [pitUpdateFlag, setPitUpdateFlag] = useState(false);
  const [manholeUpdateFlag, setManholeUpdateFlag] = useState(false);
  const [ofcUpdateFlag, setOfcUpdateFlag] = useState(false);
  const [trenchUpdateFlag, setTrenchUpdateFlag] = useState(false);
  const [couplerUpdateFlag, setCouplerUpdateFlag] = useState(false);
  const [pitCoordinateUpdateFlag, setPitCoordinateUpdateFlag ] = useState(false);
  const [blowingManholesUpdateFlag, setBlowingManholesUpdateFlag] = useState(false);
  const [mapFocus, setMapFocus] = useState<MapFocus | null>(null);
  const [mapHome, setMapHome] = useState(0);
  const [depthPick, setDepthPick] = useState(false);
  const [infoMode, setInfoMode] = useState(false);
  const [landbaseVisible, setLandbaseVisible] = useState<Record<string, boolean>>({});
  const [viewReady, setViewReady] = useState(false);

  useEffect(() => {
    const saved = loadView();
    if (saved.layers) {
      setLayers((prev) => {
        const next = { ...prev };
        (Object.keys(prev) as (keyof typeof prev)[]).forEach((key) => {
          if (typeof saved.layers?.[key] === "boolean") next[key] = Boolean(saved.layers[key]);
        });
        return next;
      });
    }
    if (saved.landbaseVisible && typeof saved.landbaseVisible === "object") {
      setLandbaseVisible(saved.landbaseVisible);
    }
    if (isSavedMapFocus(saved.mapFocus) && !saved.mapFocus.id.startsWith("search:")) {
      setMapFocus({ ...saved.mapFocus, geojson: saved.mapFocus.geojson ?? null, restoreView: true });
    }
    setViewReady(true);
  }, []);

  const searchWasOpen = useRef(false);
  useEffect(() => {
    if (!viewReady) return;
    if (mapFocus?.ephemeral) {
      searchWasOpen.current = true;
      saveView({ layers, landbaseVisible });
      return;
    }
    const keepSavedFocus = !mapFocus && searchWasOpen.current;
    searchWasOpen.current = false;
    if (keepSavedFocus) {
      saveView({ layers, landbaseVisible });
      return;
    }
    saveView({
      layers,
      landbaseVisible,
      mapFocus: mapFocus
        ? {
            id: mapFocus.id,
            label: mapFocus.label,
            bounds: mapFocus.bounds,
            geojson: mapFocus.geojson,
            showBoundary: mapFocus.showBoundary,
            requestedAt: mapFocus.requestedAt,
          }
        : null,
    });
  }, [viewReady, layers, landbaseVisible, mapFocus]);

  const showMapHome = () => {
    saveMapHome();
    setMapFocus(null);
    setMapHome((n) => n + 1);
  };

  const toggleLayer = (layerName: string, checked: boolean) => {
    setLayers(prev => ({
      ...prev,
      [layerName]: checked,
    }));
  };

  return (
    <AppContext.Provider value={{
      mapFocus,
      setMapFocus,
      mapHome,
      showMapHome,
      depthPick,
      setDepthPick,
      infoMode,
      setInfoMode,
      layers,
      toggleLayer,
      pitUpdateFlag,
      manholeUpdateFlag,
      ofcUpdateFlag,
      trenchUpdateFlag,
      couplerUpdateFlag,
      setPitUpdateFlag,
      setManholeUpdateFlag,
      setOfcUpdateFlag,
      setTrenchUpdateFlag,
      setCouplerUpdateFlag,
      pitCoordinateUpdateFlag,
      setPitCoordinateUpdateFlag,
      blowingManholesUpdateFlag,
      setBlowingManholesUpdateFlag,
      landbaseVisible,
      setLandbaseVisible,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAuth must be used within AppContextProvider');
  }
  return context;
};
