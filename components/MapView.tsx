"use client";

import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Circle, useMap, Polyline, LayersControl } from "react-leaflet";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { CoordinateDisplay } from "./CoordinateDisplay";
import { Toolbar } from "./Toolbar";
import { useAuth } from "@/context/contextProvider";
import { loadView, saveView } from "@/lib/viewState";
import { PitSummaryPopup } from "./PitSummaryPopup";
import { StackedPitsPopup } from "./StackedPitsPopup";
import { RackSummaryPopup } from "./RackSummaryPopup";
import { RackDetailModal } from "./RackDetailModal";
import type { Rack } from "@/services/rack.service";
import { PointMarkers, SpanLines } from "./GeoLayers";
import { AssetDetailDrawer, AssetSummaryPopup, describeAsset } from "./AssetDetail";
import { LANDBASE_LAYERS } from "./LandbaseLayerList";
import { PitDetailModal } from "./PitDetailModal";
import ManholeSummaryPopup from "./ManholeSummaryPopup";
import { ManholeDetailModal } from "./ManholeDetailModal";
import OFCSummaryPopup from "./OFCSummaryPopup";
import { OfcDetailModal } from "./OfcDetailModal";
import TrenchSummaryPopup from "./TrenchSummaryPopup";
import TrenchPitSummaryPopup from "./TrenchPitSummaryPopup";
import TrenchLineSummaryPopup from "./TrenchLineSummaryPopup";
import { TrenchDetailModal } from "./TrenchDetailModal";
import CouplerSummaryPopup from "./CouplerSummaryPopup";
import { CouplerDetailModal } from "./CouplerDetailModal";
import PitCoordinateMarker from "./markers/PitCoordinateMarker";
import { PitCoordinateSummaryPopup } from "./PitCoordinateSummaryPopup";
import { PitCoordinateDetailModal } from "./PitCoordinateDetailModal";
import { pitCoordinatesService } from "@/services/pitCoordinates.service";
import { BlowingSummaryPopup } from "./BlowingSummaryPopup";
import { BlowingDetailModal } from "./BlowingDetailModal";
import { AreaFocusLayer } from "./AreaFocusLayer";
import { ExternalDataLayer } from "./ExternalDataLayer";
import { useMapIcons } from "@/hooks/useMapIcons";

const letterIcon = (letter: string, background: string, glow: string) =>
  L.divIcon({
    html: `<div style="width: 28px; height: 28px; background: ${background}; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 15px ${glow}; display: flex; align-items: center; justify-content: center; font-size: 12px; color: white; font-weight: bold;">${letter}</div>`,
    className: "pit-marker",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

/** Point assets are pin-shaped; the pin's tip sits at 84% of the image height. */
const backendIcon = (url: string) =>
  L.icon({ iconUrl: url, iconSize: [32, 32], iconAnchor: [16, 27], popupAnchor: [0, -24] });

/** Asset icon inside a ring marking which end of a line it is. */
const endpointIcon = (url: string | undefined, ring: string, fallbackLetter: string) =>
  L.divIcon({
    html: `<div style="width: 26px; height: 26px; background: white; border: 2.5px solid ${ring}; border-radius: 50%; box-shadow: 0 1px 4px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; color: ${ring};">${
      url ? `<img src="${url}" alt="" style="width: 16px; height: 16px; object-fit: contain;" />` : fallbackLetter
    }</div>`,
    className: "endpoint-marker",
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
  });

/** Pin icon with a count badge for several pits saved at the same coordinates. */
const stackedIcon = (url: string | undefined, count: number) =>
  L.divIcon({
    html: `<div style="position: relative; width: 32px; height: 32px;">${
      url
        ? `<img src="${url}" alt="" style="width: 32px; height: 32px; object-fit: contain;" />`
        : `<div style="width: 28px; height: 28px; background: #ff6b35; border: 3px solid white; border-radius: 50%;"></div>`
    }<span style="position: absolute; top: -4px; right: -6px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; background: #6B5FCF; border: 2px solid white; color: white; font: 600 10px/14px Arial, sans-serif; text-align: center; box-sizing: border-box;">${count}</span></div>`,
    className: "stacked-pit-marker",
    iconSize: [32, 32],
    iconAnchor: [16, 27],
    popupAnchor: [0, -24],
  });

const compactName = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Matches a stored landbase layer name ("3d ref") to its sidebar layer id. */
const landbaseLayerId = (layerName?: string) =>
  LANDBASE_LAYERS.find(
    (layer) => compactName(layer.id.replace(/^landbase-/, "")) === compactName(layerName || "")
  )?.id;

const START_RING = "#16a34a";
const END_RING = "#dc2626";
const OFC_LINE_COLOR = "#0d47a1";
const TRENCH_LINE_COLOR = "#fbc02d";

// Fix for default marker icons in React-Leaflet
if (typeof window !== "undefined") {
  const DefaultIcon = L.icon({
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  });
  L.Marker.prototype.options.icon = DefaultIcon;
}

// Custom icon for current location
const CurrentLocationIcon = typeof window !== "undefined" ? L.divIcon({
  html: `<div style="width: 20px; height: 20px; background: #6B5FCF; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 10px rgba(107, 95, 207, 0.5);"></div>`,
  className: "current-location-marker",
  iconSize: [20, 20],
  iconAnchor: [10, 10],
}) : null;

interface MapEventsProps {
  onCoordinateChange: (lat: number, lng: number, zoom: number) => void;
}

function remember(kind: string, id: string) {
  return {
    eventHandlers: {
      add: (event: L.LeafletEvent) => {
        const target = event.target as L.Layer & { options: Record<string, unknown> };
        target.options.gisKind = kind;
        target.options.gisId = id;
      },
    },
  };
}

function PopupMemory() {
  const map = useMap();
  useEffect(() => {
    let opened = false;
    const openSaved = () => {
      if (opened) return;
      const saved = loadView().popup;
      if (!saved) return;
      map.eachLayer((layer) => {
        const marker = layer as L.Layer & { options?: { gisKind?: string; gisId?: string }; openPopup?: () => void };
        if (marker.options?.gisKind === saved.kind && marker.options?.gisId === saved.id && marker.openPopup) {
          opened = true;
          marker.openPopup();
        }
      });
    };
    const sourceOf = (event: L.PopupEvent) =>
      (event.popup as L.Popup & { _source?: { options?: { gisKind?: string; gisId?: string } } })._source;
    const onOpen = (event: L.PopupEvent) => {
      const source = sourceOf(event);
      if (source?.options?.gisKind && source.options.gisId) {
        saveView({ popup: { kind: source.options.gisKind, id: source.options.gisId } });
      }
    };
    const onClose = (event: L.PopupEvent) => {
      const source = sourceOf(event);
      const saved = loadView().popup;
      if (!saved || source?.options?.gisId !== saved.id || source?.options?.gisKind !== saved.kind) return;
      opened = false;
      if (source && map.hasLayer(source as unknown as L.Layer)) saveView({ popup: null });
    };
    map.on("popupopen", onOpen);
    map.on("popupclose", onClose);
    map.on("layeradd", openSaved);
    openSaved();
    return () => {
      map.off("popupopen", onOpen);
      map.off("popupclose", onClose);
      map.off("layeradd", openSaved);
    };
  }, [map]);
  return null;
}

function MapEvents({ onCoordinateChange }: MapEventsProps) {
  const map = useMapEvents({
    moveend: () => {
      const size = map.getSize();
      if (size.x < 80 || size.y < 80) return;
      const center = map.getCenter();
      const zoom = map.getZoom();
      onCoordinateChange(center.lat, center.lng, zoom);
    },
    baselayerchange: (event) => {
      const name = event.name;
      const layer = name === "Satellite" ? "satellite" : name === "Terrain" ? "terrain" : "default";
      const current = loadView().map;
      if (current) saveView({ map: { ...current, layer } });
    },
  });

  return null;
}

MapEvents.displayName = 'MapEvents';

interface CenterMapProps {
  center: [number, number] | null;
  zoom: number;
}

function CenterMap({ center, zoom }: CenterMapProps) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.setView(center, 16);
    }
  }, [center, zoom, map]);

  return null;
}

const DEFAULT_CENTER: [number, number] = [28.5899, 77.3121];
const DEFAULT_ZOOM = 12;

interface LocationButtonProps {
  onClick: () => void;
  isLoading: boolean;
}

function LocationButton({ onClick, isLoading }: LocationButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={isLoading}
      className="map-locate-btn absolute bottom-32 right-4 z-[1000] bg-white p-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 border-2 border-purple-200 hover:border-purple-400 disabled:opacity-50"
      title="Find my location"
    >
      {isLoading ? (
        <svg className="w-6 h-6 text-purple-600 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : (
        <svg className="w-6 h-6 text-purple-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0013 3.06V1h-2v2.06A8.994 8.994 0 003.06 11H1v2h2.06A8.994 8.994 0 0011 20.94V23h2v-2.06A8.994 8.994 0 0020.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z" />
        </svg>
      )}
    </button>
  );
}

interface MapViewProps {
  pitData: any[];
}

export default function MapView({ pitData, manholeData, ofcData, trenchData, couplerData, pitCoordinate, blowingManholes, rackData = [], poleData = [], spanData = [], fdpaData = [], networkAssets = [], landbaseData = [] }: { pitData: any[]; manholeData: any[]; ofcData: any[]; trenchData: any[]; couplerData: any[]; pitCoordinate: any[]; blowingManholes: any[]; rackData?: Rack[]; poleData?: any[]; spanData?: any[]; fdpaData?: any[]; networkAssets?: any[]; landbaseData?: any[] }) {
  const { layers, mapFocus, setMapFocus, landbaseVisible } = useAuth();
  const iconUrls = useMapIcons();
  const markerIcons = useMemo(() => {
    const pick = (key: string, fallback: L.DivIcon) => (iconUrls[key] ? backendIcon(iconUrls[key]) : fallback);
    return {
      pit: pick("pit", letterIcon("P", "#ff6b35", "rgba(255, 107, 53, 0.7)")),
      manhole: pick("manhole", letterIcon("M", "#35f5ff", "rgba(53, 245, 255, 0.7)")),
      coupler: pick("coupler", letterIcon("C", "#f59e0b", "rgba(245, 158, 11, 0.7)")),
      blowingManhole: pick("blowing-manhole", letterIcon("B", "linear-gradient(135deg, #ff6b35, #f7931e)", "rgba(255, 107, 53, 0.8)")),
      rack: pick("rack", letterIcon("R", "#546e7a", "rgba(84, 110, 122, 0.6)")),
      pole: pick("pole", letterIcon("P", "#6d4c41", "rgba(109, 76, 65, 0.6)")),
      fdpa: pick("fdp", letterIcon("F", "#6a1b9a", "rgba(106, 27, 154, 0.6)")),
      routeIndicator: pick("route-indicator", letterIcon("R", "#f5a623", "rgba(245, 166, 35, 0.6)")),
      splitter: pick("splitter", letterIcon("S", "#ef6c00", "rgba(239, 108, 0, 0.6)")),
      fdp: pick("fdp", letterIcon("F", "#6a1b9a", "rgba(106, 27, 154, 0.6)")),
      cpe: pick("cpe", letterIcon("C", "#1e88e5", "rgba(30, 136, 229, 0.6)")),
      fpoi: pick("fpoi", letterIcon("F", "#8d6e63", "rgba(141, 110, 99, 0.6)")),
      depthPoint: pick("depth-point", letterIcon("D", "#66bb6a", "rgba(102, 187, 106, 0.6)")),
      ofcStart: endpointIcon(iconUrls.manhole, START_RING, "S"),
      ofcEnd: endpointIcon(iconUrls.manhole, END_RING, "E"),
      trenchStart: endpointIcon(iconUrls.pit, START_RING, "P"),
      trenchEnd: endpointIcon(iconUrls.pit, END_RING, "P"),
    };
  }, [iconUrls]);

  const pitGroups = useMemo(() => {
    const groups = new Map<string, any[]>();
    for (const pit of pitData) {
      if (!Number.isFinite(pit.latitude) || !Number.isFinite(pit.longitude)) continue;
      const key = `${pit.latitude.toFixed(6)},${pit.longitude.toFixed(6)}`;
      const group = groups.get(key);
      if (group) group.push(pit);
      else groups.set(key, [pit]);
    }
    return Array.from(groups.values());
  }, [pitData]);
  const [coordinates, setCoordinates] = useState({
    lat: DEFAULT_CENTER[0],
    lng: DEFAULT_CENTER[1],
    zoom: DEFAULT_ZOOM,
  });
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const mapStart = useRef<{ center: [number, number]; zoom: number }>({
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
  });
  const [centerTo, setCenterTo] = useState<[number, number] | null>(null);
  const [isZooming, setIsZooming] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(DEFAULT_ZOOM);
  const [locationPermission, setLocationPermission] = useState<string>("prompt");
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);
  const [selectedPit, setSelectedPit] = useState<any>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedManhole, setSelectedManhole] = useState<any>(null);
  const [showManholeDetailModal, setShowManholeDetailModal] = useState(false);
  const [selectedOfc, setSelectedOfc] = useState<any>(null);
  const [showOfcDetailModal, setShowOfcDetailModal] = useState(false);
  const [selectedTrench, setSelectedTrench] = useState<any>(null);
  const [selectedTrenchPit, setSelectedTrenchPit] = useState<any>(null);
  const [showTrenchDetailModal, setShowTrenchDetailModal] = useState(false);
  const [showTrenchDetailModal1, setShowTrenchDetailModal1] = useState(false);
  const [selectedCoupler, setSelectedCoupler] = useState<any>(null);
  const [showCouplerDetailModal, setShowCouplerDetailModal] = useState(false);
  const [startEndIdentifer, setStartEndIdentifier] = useState<"start" | "end">("start");
  const [selectedPitCoordinate, setSelectedPitCoordinate] = useState<any>(null);
  const [showPitCoordinateDetailModal, setShowPitCoordinateDetailModal] = useState(false);
  const [selectedTrenchId, setSelectedTrenchId] = useState<string | null>(null);
  const [trenchPitCoordinates, setTrenchPitCoordinates] = useState<any[]>([]);
  const [selectedBlowingManhole, setSelectedBlowingManhole] = useState<any>(null);
  const [showBlowingDetailModal, setShowBlowingDetailModal] = useState(false);
  const [activeLayer, setActiveLayer] = useState<'default' | 'satellite' | 'terrain'>('default');
  const [selectedRack, setSelectedRack] = useState<Rack | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<{ kind: string; item: any } | null>(null);
  const assetPopup = (kind: string, item: any) => (
    <AssetSummaryPopup view={describeAsset(kind, item)} onMore={() => setSelectedAsset({ kind, item })} />
  );

  const tileLayers = useMemo(() => ({
    default: {
      url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      name: "Default",
    },
    satellite: {
      url: "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
      attribution: '&copy; Google',
      name: "Satellite",
    },
    terrain: {
      url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
      attribution: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)',
      name: "Terrain",
    },
  }), []);

  useEffect(() => {
    const saved = loadView().map;
    if (
      saved &&
      Number.isFinite(saved.lat) &&
      Number.isFinite(saved.lng) &&
      Number.isFinite(saved.zoom)
    ) {
      mapStart.current = { center: [saved.lat, saved.lng], zoom: saved.zoom };
      setZoomLevel(saved.zoom);
      setCoordinates({ lat: saved.lat, lng: saved.lng, zoom: saved.zoom });
      if (saved.layer === "satellite" || saved.layer === "terrain" || saved.layer === "default") {
        setActiveLayer(saved.layer);
      }
    }
    setMounted(true);

    // Check if we've already shown the permission prompt in this session
    const hasShownPrompt = sessionStorage.getItem('locationPromptShown');

    if ('permissions' in navigator) {
      navigator.permissions.query({ name: 'geolocation' }).then((result) => {
        setLocationPermission(result.state);

        if (result.state === 'granted') {
          requestLocationSilently();
        } else if (result.state === 'prompt' && !hasShownPrompt) {
          setShowPermissionPrompt(true);
          sessionStorage.setItem('locationPromptShown', 'true');
        }

        result.addEventListener('change', () => {
          setLocationPermission(result.state);
          if (result.state === 'granted') {
            requestLocationSilently();
          }
        });
      });
    } else if (!hasShownPrompt) {
      setShowPermissionPrompt(true);
      sessionStorage.setItem('locationPromptShown', 'true');
    }
  }, []);

  useEffect(() => {
    if (selectedTrenchId) {
      pitCoordinatesService.getPitCoordinateByTrenchId(selectedTrenchId)
        .then((response) => {
          if (response.data.success) {
            console.log(response.data.data, "response.data.data");
            setTrenchPitCoordinates(response.data.data.map((item: any) => {
              return {
                ...item,
                latitude: parseFloat(item.latitude.$numberDecimal),
                longitude: parseFloat(item.longitude.$numberDecimal),
                prevCoordinate: item.prevCoordinate && item.prevCoordinate.latitude && item.prevCoordinate.latitude.$numberDecimal ? {
                  ...item.prevCoordinate,
                  latitude: parseFloat(item.prevCoordinate.latitude.$numberDecimal),
                  longitude: parseFloat(item.prevCoordinate.longitude.$numberDecimal)
                } : null,
                nextCoordinate: item.nextCoordinate && item.nextCoordinate.latitude && item.nextCoordinate.latitude.$numberDecimal ? {
                  ...item.nextCoordinate,
                  latitude: parseFloat(item.nextCoordinate.latitude.$numberDecimal),
                  longitude: parseFloat(item.nextCoordinate.longitude.$numberDecimal)
                } : null,
              }
            }));
          }
        })
        .catch((error) => {
          console.error('Error fetching pit coordinates:', error);
        });
    } else {
      setTrenchPitCoordinates([]);
    }
  }, [selectedTrenchId]);

  const handleMoreClick = (pit: any) => {
    setSelectedPit(pit);
    setShowDetailModal(true);
  };
  const handleManholeMoreClick = (manhole: any) => {
    setSelectedManhole(manhole);
    setShowManholeDetailModal(true);
  };

  const handleOfcMoreClick = (ofc: any, pointStatus: any) => {
    setStartEndIdentifier(pointStatus);
    setSelectedOfc(ofc);
    setShowOfcDetailModal(true);
  };

  const handleTrenchMoreClick = (trench: any) => {
    setSelectedTrench(trench);
    setShowTrenchDetailModal(true);
  };
  const handleTrenchMoreClick1 = (pit: any) => {
    setSelectedTrenchPit(pit);
    setShowTrenchDetailModal1(true);
  };
  const handleCouplerMoreClick = (coupler: any) => {
    setSelectedCoupler(coupler);
    setShowCouplerDetailModal(true);
  };
  const handlePitCoordinateMoreClick = (pitCoordinate: any) => {
    setSelectedPitCoordinate(pitCoordinate);
    setShowPitCoordinateDetailModal(true);
  };
  const handleBlowingManholeMoreClick = (blowingManhole: any) => {
    setSelectedBlowingManhole(blowingManhole);
    setShowBlowingDetailModal(true);
  };

  const handleSavePit = (updatedPit: any) => {
    alert(`Updated successfully!`);
    setShowDetailModal(false);
  };

  const requestLocationSilently = () => {
    if (navigator.geolocation) {
      setIsLoadingLocation(true);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCurrentLocation([latitude, longitude]);
          setCenterTo([latitude, longitude]);
          setIsLoadingLocation(false);
          setShowPermissionPrompt(false);

          setTimeout(() => {
            setIsZooming(true);
            animateZoom(latitude, longitude);
          }, 500);
        },
        (error) => {
          console.log("Geolocation error:", error.code, error.message);
          setIsLoadingLocation(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000
        }
      );
    }
  };

  const handleAllowLocation = () => {
    setShowPermissionPrompt(false);
    requestLocationSilently();
  };

  const animateZoom = (lat: number, lng: number) => {
    const targetZoom = 16;
    const steps = 20;
    const zoomIncrement = (targetZoom - DEFAULT_ZOOM) / steps;
    let currentStep = 0;

    const interval = setInterval(() => {
      currentStep++;
      const newZoom = DEFAULT_ZOOM + (zoomIncrement * currentStep);
      setZoomLevel(newZoom);
      setCoordinates({ lat, lng, zoom: newZoom });
      setCenterTo([lat, lng]);

      if (currentStep >= steps) {
        clearInterval(interval);
        setIsZooming(false);
        setZoomLevel(targetZoom);
        setCoordinates({ lat, lng, zoom: targetZoom });
      }
    }, 50);
  };

  const requestUserLocation = () => {
    if (!navigator.geolocation) {
      return;
    }

    setIsLoadingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCurrentLocation([latitude, longitude]);
        setIsLoadingLocation(false);

        setIsZooming(true);
        animateZoom(latitude, longitude);
      },
      (error) => {
        setIsLoadingLocation(false);
        if (error.code === 1) {
          setLocationError("Location access denied");
          setTimeout(() => setLocationError(null), 3000);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const handleCoordinateChange = (lat: number, lng: number, zoom: number) => {
    setCoordinates({ lat, lng, zoom });
    const layer = loadView().map?.layer || "default";
    saveView({ map: { lat, lng, zoom, layer } });
  };

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <p>Loading map...</p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {/* Pit Detail Modal */}
      {showDetailModal && selectedPit && (
        <PitDetailModal
          pit={selectedPit}
          isOpen={showDetailModal}
          onClose={() => setShowDetailModal(false)}
          onSave={handleSavePit}
        />
      )}
      {/* Manhole Detail Modal */}
      {showManholeDetailModal && selectedManhole && (
        <ManholeDetailModal
          manhole={selectedManhole}
          isOpen={showManholeDetailModal}
          onClose={() => setShowManholeDetailModal(false)}
          onSave={handleSavePit}
        />
      )}

      {/* OFC Detail Modal */}
      {showOfcDetailModal && selectedOfc && (
        <OfcDetailModal
          ofc={selectedOfc}
          isOpen={showOfcDetailModal}
          onClose={() => setShowOfcDetailModal(false)}
          onSave={handleSavePit}
          startEndIdentifer={startEndIdentifer}
        />
      )}

      {/* Trench Detail Modal */}
      {showTrenchDetailModal && selectedTrench && (
        <TrenchDetailModal
          trench={selectedTrench}
          isOpen={showTrenchDetailModal}
          onClose={() => setShowTrenchDetailModal(false)}
          onSave={handleSavePit}
        />
      )}
      {/* Trench Detail Modal */}
      {showTrenchDetailModal1 && selectedTrenchPit && (

        <PitDetailModal
          pit={selectedTrenchPit}
          isOpen={showTrenchDetailModal1}
          onClose={() => setShowTrenchDetailModal1(false)}
          onSave={handleSavePit}
        />
      )}
      {/* Coupler Detail Modal */}
      {showCouplerDetailModal && selectedCoupler && (
        <CouplerDetailModal
          coupler={selectedCoupler}
          isOpen={showCouplerDetailModal}
          onClose={() => setShowCouplerDetailModal(false)}
          onSave={handleSavePit}
        />
      )}


      {/* Pit Coordinate Detail Modal */}
      {showPitCoordinateDetailModal && selectedPitCoordinate && (
        <PitCoordinateDetailModal
          pitCoordinate={selectedPitCoordinate}
          isOpen={showPitCoordinateDetailModal}
          onClose={() => setShowPitCoordinateDetailModal(false)}
          onSave={handleSavePit}
        />
      )}

      {/* Blowing Manhole Detail Modal */}
      {showBlowingDetailModal && selectedBlowingManhole && (
        <BlowingDetailModal
          blowingManhole={selectedBlowingManhole}
          isOpen={showBlowingDetailModal}
          onClose={() => setShowBlowingDetailModal(false)}
          onSave={handleSavePit}
        />
      )}
      {selectedRack && <RackDetailModal rack={selectedRack} onClose={() => setSelectedRack(null)} />}
      {selectedAsset && (
        <AssetDetailDrawer view={describeAsset(selectedAsset.kind, selectedAsset.item)} onClose={() => setSelectedAsset(null)} />
      )}

      {/* Location Permission Prompt */}
      {showPermissionPrompt && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[1002] bg-white rounded-2xl shadow-2xl p-8 max-w-md">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="bg-purple-100 p-4 rounded-full">
                <svg className="w-12 h-12 text-purple-600" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900">Enable Location Access</h3>
            <p className="text-gray-600">
              Survey Map needs your location to show where you are on the map and provide personalized results.
            </p>
            <div className="flex gap-3 pt-4">
              <button
                onClick={() => setShowPermissionPrompt(false)}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-all"
              >
                Not Now
              </button>
              <button
                onClick={handleAllowLocation}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg"
              >
                Allow Location
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Location loading indicator */}
      {isLoadingLocation && !currentLocation && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1001] bg-purple-600 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>Getting your location...</span>
        </div>
      )}

      {locationError && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1001] bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg">
          {locationError}
        </div>
      )}

      {mapFocus && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1001] flex items-center gap-2 pl-3 pr-1 py-1 bg-white border border-[#e6e8ee] rounded-[6px] shadow-md">
          <span className="w-2 h-2 rounded-full bg-[#6B5FCF]" />
          <span className="text-[12px] text-gray-500">
            {mapFocus.showBoundary ? "Boundary" : "Zoomed to"}
          </span>
          <span className="text-[12px] font-semibold text-gray-900 max-w-[220px] truncate">{mapFocus.label}</span>
          <button
            type="button"
            onClick={() => setMapFocus(null)}
            className="w-6 h-6 flex items-center justify-center rounded-[6px] text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            aria-label="Clear area focus"
            title="Clear"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <MapContainer
        center={mapStart.current.center}
        zoom={mapStart.current.zoom}
        minZoom={1}
        maxZoom={28}
        className="h-full w-full z-0"
        scrollWheelZoom={true}
        zoomControl={true}
        attributionControl={true}
        zoomAnimation={false}
        fadeAnimation={false}
        markerZoomAnimation={false}
        transform3DLimit={262144}
      >
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked={activeLayer === 'default'} name="Default">
            <TileLayer
              attribution={tileLayers.default.attribution}
              url={tileLayers.default.url}
              maxZoom={28}
              maxNativeZoom={19}
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer checked={activeLayer === 'satellite'} name="Satellite">
            <TileLayer
              attribution={tileLayers.satellite.attribution}
              url={tileLayers.satellite.url}
              maxZoom={28}
              maxNativeZoom={20}
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer checked={activeLayer === 'terrain'} name="Terrain">
            <TileLayer
              attribution={tileLayers.terrain.attribution}
              url={tileLayers.terrain.url}
              maxZoom={28}
              maxNativeZoom={17}
            />
          </LayersControl.BaseLayer>
        </LayersControl>
        <MapEvents onCoordinateChange={handleCoordinateChange} />
        <PopupMemory />
        <CenterMap center={centerTo} zoom={zoomLevel} />
        <AreaFocusLayer />
        <ExternalDataLayer />

        {currentLocation && CurrentLocationIcon && (
          <>
            <Circle
              center={currentLocation}
              radius={100}
              pathOptions={{
                fillColor: '#6B5FCF',
                fillOpacity: 0.2,
                color: '#6B5FCF',
                weight: 2,
              }}
            />
            <Marker position={currentLocation} icon={CurrentLocationIcon}>
              <Popup>
                <div className="text-sm">
                  <strong className="text-purple-600">📍 Your Location</strong>
                  <br />
                  <span className="text-gray-600">Lat: {currentLocation[0].toFixed(4)}</span>
                  <br />
                  <span className="text-gray-600">Lng: {currentLocation[1].toFixed(4)}</span>
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {/* <Marker position={DEFAULT_CENTER}>
          <Popup>
            <div className="text-sm">
              <strong>Sample Location</strong>
              <br />
              Coordinates: {DEFAULT_CENTER[0]}, {DEFAULT_CENTER[1]}
            </div>
          </Popup>
        </Marker> */}

        {/* Pit Markers with Summary Popups */}
        {layers.PIT && pitGroups.map((group) => (
          <Marker
            key={group[0]._id}
            position={[group[0].latitude, group[0].longitude]}
            icon={group.length > 1 ? stackedIcon(iconUrls.pit, group.length) : markerIcons.pit}
            {...remember("pit", group[0]._id)}
          >
            <Popup maxWidth={320}>
              {group.length > 1 ? (
                <StackedPitsPopup pits={group} onMoreClick={handleMoreClick} />
              ) : (
                <PitSummaryPopup pit={group[0]} onMoreClick={handleMoreClick} />
              )}
            </Popup>
          </Marker>
        ))}
        {layers.Rack && rackData
          .filter((rack) => Number.isFinite(rack.latitude) && Number.isFinite(rack.longitude))
          .map((rack) => (
            <Marker key={rack._id} position={[rack.latitude, rack.longitude]} icon={markerIcons.rack} {...remember("rack", rack._id)}>
              <Popup maxWidth={320}>
                <RackSummaryPopup rack={rack} onMoreClick={setSelectedRack} />
              </Popup>
            </Marker>
          ))}

        {layers.Pole && <PointMarkers kind="pole" items={poleData} icon={markerIcons.pole} popup={(item) => assetPopup("pole", item)} />}
        {layers.Span && <SpanLines kind="span" spans={spanData} popup={(item) => assetPopup("span", item)} />}
        {layers.FDP && <PointMarkers kind="fdpa" items={fdpaData} icon={markerIcons.fdpa} popup={(item) => assetPopup("fdpa", item)} />}
        {layers["Route Indicator"] && (
          <PointMarkers kind="route-indicator" items={networkAssets.filter((asset) => asset.assetType === "Route Indicator")} icon={markerIcons.routeIndicator} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers.Splitter && (
          <PointMarkers kind="splitter" items={networkAssets.filter((asset) => asset.assetType === "Splitter")} icon={markerIcons.splitter} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers.FDP && (
          <PointMarkers kind="fdp" items={networkAssets.filter((asset) => asset.assetType === "FDP")} icon={markerIcons.fdp} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers.CPE && (
          <PointMarkers kind="cpe" items={networkAssets.filter((asset) => asset.assetType === "CPE")} icon={markerIcons.cpe} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers.FPOI && (
          <PointMarkers kind="fpoi" items={networkAssets.filter((asset) => asset.assetType === "FPOI")} icon={markerIcons.fpoi} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers["Depth Point"] && (
          <PointMarkers kind="depth-point" items={pitCoordinate} icon={markerIcons.depthPoint} popup={(item) => assetPopup("depthPoint", item)} />
        )}
        {landbaseData.map((item) => {
          const layerId = landbaseLayerId(item.layerName);
          if (!layerId || !landbaseVisible[layerId] || !Number.isFinite(item.latitude) || !Number.isFinite(item.longitude)) {
            return null;
          }
          return (
            <Marker
              key={item._id}
              position={[item.latitude, item.longitude]}
              icon={iconUrls[layerId] ? backendIcon(iconUrls[layerId]) : letterIcon("L", "#6B5FCF", "rgba(107, 95, 207, 0.6)")}
              {...remember("landbase", item._id)}
            >
              <Popup maxWidth={320}>{assetPopup("landbase", item)}</Popup>
            </Marker>
          );
        })}

        {/* Manhole Markers with Summary Popups */}
        {layers.Manhole && manholeData.map((manhole) => (
          <Marker
            key={manhole._id}
            position={[manhole.pit.latitude, manhole.pit.longitude]}
            icon={markerIcons.manhole}
            {...remember("manhole", manhole._id)}
          >
            <Popup maxWidth={320}>
              <ManholeSummaryPopup manhole={manhole} onMoreClick={handleManholeMoreClick} />
            </Popup>
          </Marker>
        ))}

        {/* OFC Polylines and Markers */}
        {layers.OFC && ofcData.map((ofc) => {
          // Only render OFC if both start and end points exist
          if (!ofc.startManholePit || !ofc.endManholePit) {
            return null;
          }

          return (
            <div key={ofc._id}>
              {/* Polyline connecting start and end points */}
              <Polyline
                positions={[
                  [ofc.startManholePit.latitude, ofc.startManholePit.longitude],
                  [ofc.endManholePit.latitude, ofc.endManholePit.longitude]
                ]}
                pathOptions={{
                  color: OFC_LINE_COLOR,
                  weight: 3,
                  opacity: 0.8,
                  dashArray: '5, 10'
                }}
              />

              {/* Start Point Marker */}
              <Marker
                position={[ofc.startManholePit.latitude, ofc.startManholePit.longitude]}
                icon={markerIcons.ofcStart}
                {...remember("ofc-start", ofc._id)}
              >
                <Popup maxWidth={320}>
                  <div className="text-sm">
                    <strong className="text-green-600">Start Point</strong>
                    <br />
                    <span className="text-gray-600">Pit: {ofc.startManholePit.name}</span>
                    <br />
                    <OFCSummaryPopup ofc={ofc} onMoreClick={handleOfcMoreClick} pointStatus="start" />
                  </div>
                </Popup>
              </Marker>

              {/* End Point Marker */}
              <Marker
                position={[ofc.endManholePit.latitude, ofc.endManholePit.longitude]}
                icon={markerIcons.ofcEnd}
                {...remember("ofc-end", ofc._id)}
              >
                <Popup maxWidth={320}>
                  <div className="text-sm">
                    <strong className="text-red-600">End Point</strong>
                    <br />
                    <span className="text-gray-600">Pit: {ofc.endManholePit.name}</span>
                    <br />
                    <OFCSummaryPopup ofc={ofc} onMoreClick={handleOfcMoreClick} pointStatus="end" />
                  </div>
                </Popup>
              </Marker>
            </div>
          );
        })}

        {/* Trench Polylines and Markers */}
        {layers.Trench && trenchData.map((trench) => {
          let coordinates = trench.coordinates.map((coord: any) => [coord?.latitude, coord?.longitude]);
          let coord = [
            [trench.startPit.latitude, trench.startPit.longitude],
            ...coordinates,
            [trench.endPit.latitude, trench.endPit.longitude],
          ]
          if (coordinates.length === 0) {
            coord = [
              [trench.startPit.latitude, trench.startPit.longitude],
              [trench.endPit.latitude, trench.endPit.longitude],
            ]
          }
          return (
            <div key={trench._id}>
              <Polyline
                positions={[
                  ...coord
                ]}
                pathOptions={{
                  color: selectedTrenchId === trench._id ? '#dc2626' : TRENCH_LINE_COLOR,
                  weight: 4,
                  opacity: 0.9,
                  dashArray: '10, 5'
                }}
                eventHandlers={{
                  add: (event) => {
                    const target = event.target as L.Layer & { options: Record<string, unknown> };
                    target.options.gisKind = "trench";
                    target.options.gisId = trench._id;
                  },
                  click: () => {
                    setSelectedTrenchId(selectedTrenchId === trench._id ? null : trench._id);
                  }
                }}
              >
                <Popup maxWidth={320}>
                  <TrenchLineSummaryPopup trench={trench} onMoreClick={handleTrenchMoreClick} />
                </Popup>
              </Polyline>


              <Marker
                position={[trench.startPit.latitude, trench.startPit.longitude]}
                icon={markerIcons.trenchStart}
                {...remember("trench-start", trench._id)}
              >
                <Popup maxWidth={320}>
                  <PitSummaryPopup
                    pit={trench.startPit}
                    caption="Trench Start"
                    onMoreClick={handleTrenchMoreClick1}
                  />
                </Popup>
              </Marker>

              <Marker
                position={[trench.endPit.latitude, trench.endPit.longitude]}
                icon={markerIcons.trenchEnd}
                {...remember("trench-end", trench._id)}
              >
                <Popup maxWidth={320}>
                  <PitSummaryPopup
                    pit={trench.endPit}
                    caption="Trench End"
                    onMoreClick={handleTrenchMoreClick1}
                  />
                </Popup>
              </Marker>
            </div>
          )
        }

        )}

        {layers.Trench && selectedTrenchId && trenchPitCoordinates.length > 0 && (
          <>
            <Polyline
              positions={trenchPitCoordinates.map(coord => [coord.latitude, coord.longitude])}
              pathOptions={{
                color: '#10b981',
                weight: 3,
                opacity: 0.8,
                dashArray: '5, 5'
              }}
            />
            {trenchPitCoordinates.map((pitCoord) => (
              <PitCoordinateMarker key={pitCoord._id} pitCoordinate={pitCoord}>
                <PitCoordinateSummaryPopup pitCoordinate={pitCoord} onMoreClick={handlePitCoordinateMoreClick} />
              </PitCoordinateMarker>
            ))}
          </>
        )}

        {/* Coupler Markers with Summary Popups */}
        {layers.Coupler && couplerData.map((coupler) => (
          <Marker
            key={coupler._id}
            position={[coupler.pit.latitude, coupler.pit.longitude]}
            icon={markerIcons.coupler}
            {...remember("coupler", coupler._id)}
          >
            <Popup maxWidth={320}>
              <CouplerSummaryPopup coupler={coupler} onMoreClick={handleCouplerMoreClick} />
            </Popup>
          </Marker>
        ))}

        {/* Blowing Manhole Markers with Summary Popups */}
        {layers.blowingManholes && blowingManholes.map((blowingManhole) => (
          <Marker
            key={blowingManhole._id}
            position={[blowingManhole.latitude, blowingManhole.longitude]}
            icon={markerIcons.blowingManhole}
            {...remember("blowing", blowingManhole._id)}
          >
            <Popup maxWidth={320}>
              <BlowingSummaryPopup blowingManhole={blowingManhole} onMoreClick={handleBlowingManholeMoreClick} />
            </Popup>
          </Marker>
        ))}
        {/* {layers.Trench && pitCoordinate.map((pitCoordinates) => (
          <PitCoordinateMarker key={pitCoordinates._id} pitCoordinate={pitCoordinates}>
            <PitCoordinateSummaryPopup pitCoordinate={pitCoordinates} onMoreClick={handlePitCoordinateMoreClick} />
            
          </PitCoordinateMarker>
        ))} */}



      </MapContainer>

      <LocationButton onClick={requestUserLocation} isLoading={isLoadingLocation} />

      <CoordinateDisplay
        lat={coordinates.lat}
        lng={coordinates.lng}
        zoom={coordinates.zoom}
      />
    </div>
  );
}