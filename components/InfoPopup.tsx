"use client";

import { ComponentProps } from "react";
import { Popup } from "react-leaflet";
import { useAuth } from "@/context/contextProvider";

/** Same map popup as before, but it only exists while the header info tool is on. */
export function InfoPopup(props: ComponentProps<typeof Popup>) {
  const { infoMode, depthPick } = useAuth();
  if (!infoMode || depthPick) return null;
  return <Popup {...props} />;
}
