"use client";

import React, { createContext, useContext, useState, ReactNode, Dispatch, SetStateAction } from "react";

// 1️⃣ Define context type
interface AppContextType {
  layers: {
    PIT: boolean;
    Manhole: boolean;
    OFC: boolean;
    Trench: boolean;
    Coupler: boolean;
    blowingManholes: boolean;
  };
  toggleLayer: (layerName: string, checked: boolean) => void;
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
    blowingManholes: false
  });
  const [pitUpdateFlag, setPitUpdateFlag] = useState(false);
  const [manholeUpdateFlag, setManholeUpdateFlag] = useState(false);
  const [ofcUpdateFlag, setOfcUpdateFlag] = useState(false);
  const [trenchUpdateFlag, setTrenchUpdateFlag] = useState(false);
  const [couplerUpdateFlag, setCouplerUpdateFlag] = useState(false);
  const [pitCoordinateUpdateFlag, setPitCoordinateUpdateFlag ] = useState(false);
  const [blowingManholesUpdateFlag, setBlowingManholesUpdateFlag] = useState(false);
  
  const toggleLayer = (layerName: string, checked: boolean) => {
    setLayers(prev => ({
      ...prev,
      [layerName]: checked,
    }));
  };

  return (
    <AppContext.Provider value={{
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
      setBlowingManholesUpdateFlag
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
