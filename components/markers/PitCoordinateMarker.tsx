import React from 'react'
import { Marker } from 'react-leaflet'
import { InfoPopup } from "../InfoPopup";
import L from "leaflet";
import { markerPosition } from "@/lib/coord";

interface PitCoordinateProps {
  children: React.ReactNode;
  pitCoordinate: {
    _id: string;
    latitude: number;
    longitude: number;
  };
}

const PitCoordinateMarker: React.FC<PitCoordinateProps> = ({children, pitCoordinate}) => {
  const position = markerPosition(pitCoordinate);
  if (!position) return null;
  return (
    <Marker 
  position={position}
  icon={L.divIcon({
    html: `
      <div class="marker-wrapper" style="position: relative; display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; cursor: pointer;">
        <div class="coupler-dot" style="
          width: 20px;
          height: 20px;
          background: #f59e0b;
          border: 2px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
          z-index: 10;
          transition: all 0.3s ease;
        ">
          <span style="color: white; font-size: 10px; font-weight: 700;">D</span>
        </div>
        <div class="sub-point" style="
          position: absolute;
          width: 8px;
          height: 8px;
          background: #3b82f6;
          border-radius: 50%;
          border: 1.5px solid white;
          opacity: 0;
          transform: scale(0);
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          z-index: 5;
        "></div>
      </div>
    `,
    className: "coupler-marker",
    iconSize: [48, 48],
    iconAnchor: [24, 24],
  })}
>
  <InfoPopup maxWidth={320}>
    {children}
  </InfoPopup>
</Marker>
  )
}

export default PitCoordinateMarker