"use client";

import { MapContainer, TileLayer, Marker, useMap, Polyline, LayersControl } from "react-leaflet";
import { InfoPopup } from "./InfoPopup";
import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { CoordinateDisplay } from "./CoordinateDisplay";
import { Toolbar } from "./Toolbar";
import { useAuth } from "@/context/contextProvider";
import { loadView, MAP_HOME, saveView } from "@/lib/viewState";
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
import { markerPosition, withExactCoords } from "@/lib/coord";
import { PitCoordinateSummaryPopup } from "./PitCoordinateSummaryPopup";
import { PitCoordinateDetailModal } from "./PitCoordinateDetailModal";
import { pitCoordinatesService } from "@/services/pitCoordinates.service";
import { BlowingSummaryPopup } from "./BlowingSummaryPopup";
import { BlowingDetailModal } from "./BlowingDetailModal";
import { AreaFocusLayer } from "./AreaFocusLayer";
import { DepthAreaSelect } from "./DepthAreaSelect";
import type { MapArea } from "@/lib/depthArea";
import { showErrorToast } from "@/utils/toast";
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

function asList(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

function samePoint(a: [number, number], b: [number, number]) {
  return a[0] === b[0] && a[1] === b[1];
}

function refId(value: any): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || "";
}

function pointsForTrench(trenchId: string, pitCoordinates: any[]) {
  const seen = new Set<string>();
  return pitCoordinates.filter((item) => {
    const picked = refId(item?.trenchPicked) || refId(item?.trench);
    if (!item?._id || picked !== trenchId || seen.has(item._id)) return false;
    seen.add(item._id);
    return true;
  });
}

/** Start, then each saved previous point, in the order already stored in the database. */
function trenchPositions(trench: any, pitCoordinates: any[], useAllPoints = false) {
  const positions: [number, number][] = [];
  const push = (point: [number, number] | null) => {
    if (!point) return;
    const last = positions[positions.length - 1];
    if (!last || !samePoint(last, point)) positions.push(point);
  };

  const mine = useAllPoints ? pitCoordinates.filter((item) => item?._id) : pointsForTrench(trench?._id, pitCoordinates);
  const byId = new Map(mine.map((item) => [item._id, item]));
  const byTime = (a: any, b: any) => new Date(a?.createdAt || 0).getTime() - new Date(b?.createdAt || 0).getTime();
  const heads = mine
    .filter((item) => !byId.has(refId(item.prevCoordinate)))
    .sort(byTime);
  const ordered: any[] = [];
  const seen = new Set<string>();
  const visit = (point: any) => {
    let current = point;
    while (current?._id && !seen.has(current._id)) {
      seen.add(current._id);
      ordered.push(current);
      current =
        byId.get(refId(current.nextCoordinate)) ||
        mine.find((item) => refId(item.prevCoordinate) === current._id && !seen.has(item._id));
    }
  };
  (heads.length ? heads : [...mine].sort(byTime)).forEach(visit);
  mine.forEach((item) => {
    if (!seen.has(item._id)) visit(item);
  });

  push(markerPosition(trench?.startPit));
  if (ordered.length > 0) {
    const firstPrev = markerPosition(ordered[0].prevCoordinate);
    const start = markerPosition(trench?.startPit);
    if (firstPrev && (!start || !samePoint(firstPrev, start))) push(firstPrev);
    ordered.forEach((point) => push(markerPosition(point)));
  } else if (Array.isArray(trench?.coordinates)) {
    trench.coordinates.forEach((coord: any) => push(markerPosition(coord)));
  }
  push(markerPosition(trench?.endPit));
  return positions;
}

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

/** Adds the hand cursor class to the map while the info tool is on, and closes any open popup when it goes off. */
function InfoModeCursor({ active }: { active: boolean }) {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    el.classList.toggle("map-info-mode", active);
    if (!active) map.closePopup();
    return () => {
      el.classList.remove("map-info-mode");
    };
  }, [map, active]);
  return null;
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

function sameCamera(
  current: { lat: number; lng: number; zoom: number },
  lat: number,
  lng: number,
  zoom: number
) {
  return current.zoom === zoom && Math.abs(current.lat - lat) < 1e-6 && Math.abs(current.lng - lng) < 1e-6;
}

/** Tracks the camera without re-rendering the markers. A parent setState on moveend rebuilds every popup and Leaflet pans again. */
const GOOGLE_SUBDOMAINS = ["mt0", "mt1", "mt2", "mt3"];

function MapCamera() {
  const map = useMap();
  const { mapFocus } = useAuth();
  const ephemeral = useRef(false);
  ephemeral.current = Boolean(mapFocus?.ephemeral);
  const [coordinates, setCoordinates] = useState(() => {
    const center = map.getCenter();
    return { lat: center.lat, lng: center.lng, zoom: map.getZoom() };
  });

  useEffect(() => {
    const onMove = () => {
      const size = map.getSize();
      if (size.x < 80 || size.y < 80) return;
      const center = map.getCenter();
      const zoom = map.getZoom();
      setCoordinates((current) =>
        sameCamera(current, center.lat, center.lng, zoom)
          ? current
          : { lat: center.lat, lng: center.lng, zoom }
      );
      const saved = loadView().map;
      const layer = saved?.layer || "default";
      if (ephemeral.current) return;
      if (!saved || !sameCamera(saved, center.lat, center.lng, zoom)) {
        saveView({ map: { lat: center.lat, lng: center.lng, zoom, layer } });
      }
    };
    const onBase = (event: L.LayersControlEvent) => {
      const layer = event.name === "Satellite" ? "satellite" : event.name === "Terrain" ? "terrain" : "default";
      const current = loadView().map;
      if (current) saveView({ map: { ...current, layer } });
    };
    map.on("moveend", onMove);
    map.on("baselayerchange", onBase);
    onMove();
    return () => {
      map.off("moveend", onMove);
      map.off("baselayerchange", onBase);
    };
  }, [map]);

  const parent = map.getContainer().parentElement;
  if (!parent) return null;
  return createPortal(
    <CoordinateDisplay lat={coordinates.lat} lng={coordinates.lng} zoom={coordinates.zoom} />,
    parent
  );
}

const DEFAULT_CENTER: [number, number] = [MAP_HOME.lat, MAP_HOME.lng];
const DEFAULT_ZOOM = MAP_HOME.zoom;

interface MapViewProps {
  pitData: any[];
}

export default function MapView({ pitData, manholeData, ofcData, trenchData, couplerData, pitCoordinate, blowingManholes, rackData = [], poleData = [], spanData = [], fdpaData = [], networkAssets = [], landbaseData = [] }: { pitData: any[]; manholeData: any[]; ofcData: any[]; trenchData: any[]; couplerData: any[]; pitCoordinate: any[]; blowingManholes: any[]; rackData?: Rack[]; poleData?: any[]; spanData?: any[]; fdpaData?: any[]; networkAssets?: any[]; landbaseData?: any[] }) {
  const { layers, mapFocus, showMapHome, landbaseVisible, depthPick, setDepthPick, infoMode } = useAuth();
  const inspect = infoMode && !depthPick;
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
    for (const pit of asList(pitData)) {
      const position = markerPosition(pit);
      if (!position) continue;
      const key = `${pit.latitudeExact ?? position[0]},${pit.longitudeExact ?? position[1]}`;
      const group = groups.get(key);
      if (group) group.push(pit);
      else groups.set(key, [pit]);
    }
    return Array.from(groups.values());
  }, [pitData]);
  const [mounted, setMounted] = useState(false);
  const mapStart = useRef<{ center: [number, number]; zoom: number }>({
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
  });
  const [selectedPit, setSelectedPit] = useState<any>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedManhole, setSelectedManhole] = useState<any>(null);
  const [showManholeDetailModal, setShowManholeDetailModal] = useState(false);
  const [selectedOfc, setSelectedOfc] = useState<any>(null);
  const [showOfcDetailModal, setShowOfcDetailModal] = useState(false);
  const [selectedTrench, setSelectedTrench] = useState<any>(null);
  const [selectedTrenchPit, setSelectedTrenchPit] = useState<any>(null);
  const [showTrenchDetailModal, setShowTrenchDetailModal] = useState(false);
  const router = useRouter();
  const [showTrenchDetailModal1, setShowTrenchDetailModal1] = useState(false);
  const [selectedCoupler, setSelectedCoupler] = useState<any>(null);
  const [showCouplerDetailModal, setShowCouplerDetailModal] = useState(false);
  const [startEndIdentifer, setStartEndIdentifier] = useState<"start" | "end">("start");
  const [selectedPitCoordinate, setSelectedPitCoordinate] = useState<any>(null);
  const [showPitCoordinateDetailModal, setShowPitCoordinateDetailModal] = useState(false);
  const [selectedTrenchId, setSelectedTrenchId] = useState<string | null>(null);
  const [trenchPitCoordinates, setTrenchPitCoordinates] = useState<{ id: string; points: any[] }>({ id: "", points: [] });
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
      url: "https://{s}.google.com/vt/lyrs=m&hl=en&gl=IN&x={x}&y={y}&z={z}",
      attribution: "&copy; Google",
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
      if (saved.layer === "satellite" || saved.layer === "terrain" || saved.layer === "default") {
        setActiveLayer(saved.layer);
      }
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedTrenchId) {
      setTrenchPitCoordinates({ id: "", points: [] });
      return;
    }
    let cancelled = false;
    pitCoordinatesService.getPitCoordinateByTrenchId(selectedTrenchId)
      .then((response) => {
        if (cancelled || !response.data.success) return;
        setTrenchPitCoordinates({
          id: selectedTrenchId,
          points: response.data.data.map((item: any) => {
            const prev = item.prevCoordinate && typeof item.prevCoordinate === "object" ? item.prevCoordinate : null;
            const next = item.nextCoordinate && typeof item.nextCoordinate === "object" ? item.nextCoordinate : null;
            return {
              ...withExactCoords(item),
              prevCoordinate: prev ? withExactCoords(prev) : null,
              nextCoordinate: next ? withExactCoords(next) : null,
            };
          }),
        });
      })
      .catch((error) => {
        console.error('Error fetching pit coordinates:', error);
      });
    return () => {
      cancelled = true;
    };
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
  const handleTrenchGraph = (trench: any) => {
    if (!trench?._id) return;
    router.push(`/trench/${trench._id}/depth`);
  };
  const depthLines = useMemo(
    () =>
      asList(trenchData)
        .map((trench) => {
          const fromSelection = trenchPitCoordinates.id === trench._id && trenchPitCoordinates.points.length > 0;
          const saved = fromSelection ? trenchPitCoordinates.points : pointsForTrench(trench._id, pitCoordinate);
          return { id: String(trench._id), coords: trenchPositions(trench, saved, true) };
        })
        .filter((line) => line.coords.length >= 2),
    [trenchData, pitCoordinate, trenchPitCoordinates]
  );
  const openAreaGraph = (trenchId: string, area: MapArea) => {
    setDepthPick(false);
    const query = new URLSearchParams({
      south: area.south.toFixed(7),
      west: area.west.toFixed(7),
      north: area.north.toFixed(7),
      east: area.east.toFixed(7),
    });
    router.push(`/trench/${trenchId}/depth?${query}`);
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
          pitCoordinates={pitCoordinate}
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

      {mapFocus && (
        <div className="map-focus-chip absolute top-3 left-1/2 -translate-x-1/2 z-[1001] flex items-center gap-2 pl-3 pr-1 py-1 bg-white border border-[#e6e8ee] rounded-[6px] shadow-md">
          <span className="w-2 h-2 rounded-full bg-[#6B5FCF]" />
          <span className="text-[12px] text-gray-500">
            {mapFocus.showBoundary ? "Boundary" : "Zoomed to"}
          </span>
          <span className="map-focus-label text-[12px] font-semibold text-gray-900 max-w-[220px] truncate">{mapFocus.label}</span>
          <button
            type="button"
            onClick={() => showMapHome()}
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

      {depthPick && (
        <div className="pointer-events-none absolute left-1/2 top-14 z-[1100] -translate-x-1/2 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-medium text-gray-700 shadow-md">
          Drag a square over the trench. The graph uses the points inside it.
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
              subdomains={GOOGLE_SUBDOMAINS}
              maxZoom={28}
              maxNativeZoom={21}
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
        <MapCamera />
        <InfoModeCursor active={inspect} />
        <PopupMemory />
        <AreaFocusLayer />
        <DepthAreaSelect
          active={depthPick}
          lines={depthLines}
          onPick={openAreaGraph}
          onEmpty={() => showErrorToast("No trench falls inside that square.")}
        />
        <ExternalDataLayer />

        {/* <Marker position={DEFAULT_CENTER}>
          <InfoPopup>
            <div className="text-sm">
              <strong>Sample Location</strong>
              <br />
              Coordinates: {DEFAULT_CENTER[0]}, {DEFAULT_CENTER[1]}
            </div>
          </InfoPopup>
        </Marker> */}

        {/* Pit Markers with Summary Popups */}
        {layers.PIT && pitGroups.map((group) => (
          <Marker
            key={group[0]._id}
            position={markerPosition(group[0])!}
            icon={group.length > 1 ? stackedIcon(iconUrls.pit, group.length) : markerIcons.pit}
            {...remember("pit", group[0]._id)}
          >
            <InfoPopup maxWidth={320}>
              {group.length > 1 ? (
                <StackedPitsPopup pits={group} onMoreClick={handleMoreClick} />
              ) : (
                <PitSummaryPopup pit={group[0]} onMoreClick={handleMoreClick} />
              )}
            </InfoPopup>
          </Marker>
        ))}
        {layers.Rack && asList(rackData)
          .filter((rack) => markerPosition(rack))
          .map((rack) => (
            <Marker key={rack._id} position={markerPosition(rack)!} icon={markerIcons.rack} {...remember("rack", rack._id)}>
              <InfoPopup maxWidth={320}>
                <RackSummaryPopup rack={rack} onMoreClick={setSelectedRack} />
              </InfoPopup>
            </Marker>
          ))}

        {layers.Pole && <PointMarkers kind="pole" items={poleData} icon={markerIcons.pole} popup={(item) => assetPopup("pole", item)} />}
        {layers.Span && <SpanLines kind="span" spans={spanData} popup={(item) => assetPopup("span", item)} />}
        {layers.FDP && <PointMarkers kind="fdpa" items={fdpaData} icon={markerIcons.fdpa} popup={(item) => assetPopup("fdpa", item)} />}
        {layers["Route Indicator"] && (
          <PointMarkers kind="route-indicator" items={asList(networkAssets).filter((asset) => asset.assetType === "Route Indicator")} icon={markerIcons.routeIndicator} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers.Splitter && (
          <PointMarkers kind="splitter" items={asList(networkAssets).filter((asset) => asset.assetType === "Splitter")} icon={markerIcons.splitter} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers.FDP && (
          <PointMarkers kind="fdp" items={asList(networkAssets).filter((asset) => asset.assetType === "FDP")} icon={markerIcons.fdp} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers.CPE && (
          <PointMarkers kind="cpe" items={asList(networkAssets).filter((asset) => asset.assetType === "CPE")} icon={markerIcons.cpe} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers.FPOI && (
          <PointMarkers kind="fpoi" items={asList(networkAssets).filter((asset) => asset.assetType === "FPOI")} icon={markerIcons.fpoi} popup={(item) => assetPopup("asset", item)} />
        )}
        {layers.Depth && (
          <PointMarkers kind="depth-point" items={pitCoordinate} icon={markerIcons.depthPoint} popup={(item) => assetPopup("depthPoint", item)} />
        )}
        {asList(landbaseData).map((item) => {
          const layerId = landbaseLayerId(item.layerName);
          const position = markerPosition(item);
          if (!layerId || !landbaseVisible[layerId] || !position) {
            return null;
          }
          return (
            <Marker
              key={item._id}
              position={position}
              icon={iconUrls[layerId] ? backendIcon(iconUrls[layerId]) : letterIcon("L", "#6B5FCF", "rgba(107, 95, 207, 0.6)")}
              {...remember("landbase", item._id)}
            >
              <InfoPopup maxWidth={320}>{assetPopup("landbase", item)}</InfoPopup>
            </Marker>
          );
        })}

        {/* Manhole Markers with Summary Popups */}
        {layers.Manhole && asList(manholeData).map((manhole) => (
          markerPosition(manhole?.pit) && <Marker
            key={manhole._id}
            position={markerPosition(manhole.pit)!}
            icon={markerIcons.manhole}
            {...remember("manhole", manhole._id)}
          >
            <InfoPopup maxWidth={320}>
              <ManholeSummaryPopup manhole={manhole} onMoreClick={handleManholeMoreClick} />
            </InfoPopup>
          </Marker>
        ))}

        {/* OFC Polylines and Markers */}
        {layers.OFC && asList(ofcData).map((ofc) => {
          // Only render OFC if both start and end points exist
          const start = markerPosition(ofc.startManholePit);
          const end = markerPosition(ofc.endManholePit);
          if (!start || !end) return null;

          return (
            <div key={ofc._id}>
              {/* Polyline connecting start and end points */}
              <Polyline
                positions={[start, end]}
                pathOptions={{
                  color: OFC_LINE_COLOR,
                  weight: 3,
                  opacity: 0.8,
                  dashArray: '5, 10'
                }}
              />

              {/* Start Point Marker */}
              <Marker
                position={start}
                icon={markerIcons.ofcStart}
                {...remember("ofc-start", ofc._id)}
              >
                <InfoPopup maxWidth={320}>
                  <div className="text-sm">
                    <strong className="text-green-600">Start Point</strong>
                    <br />
                    <span className="text-gray-600">Pit: {ofc.startManholePit.name}</span>
                    <br />
                    <OFCSummaryPopup ofc={ofc} onMoreClick={handleOfcMoreClick} pointStatus="start" />
                  </div>
                </InfoPopup>
              </Marker>

              {/* End Point Marker */}
              <Marker
                position={end}
                icon={markerIcons.ofcEnd}
                {...remember("ofc-end", ofc._id)}
              >
                <InfoPopup maxWidth={320}>
                  <div className="text-sm">
                    <strong className="text-red-600">End Point</strong>
                    <br />
                    <span className="text-gray-600">Pit: {ofc.endManholePit.name}</span>
                    <br />
                    <OFCSummaryPopup ofc={ofc} onMoreClick={handleOfcMoreClick} pointStatus="end" />
                  </div>
                </InfoPopup>
              </Marker>
            </div>
          );
        })}

        {/* Trench Polylines and Markers */}
        {layers.Trench && asList(trenchData).map((trench) => {
          const fromSelection = trenchPitCoordinates.id === trench._id && trenchPitCoordinates.points.length > 0;
          const savedPoints = fromSelection ? trenchPitCoordinates.points : pointsForTrench(trench._id, pitCoordinate);
          const positions = trenchPositions(trench, savedPoints, true);
          const start = markerPosition(trench.startPit);
          const end = markerPosition(trench.endPit);
          if (positions.length < 2 && !start && !end) return null;
          return (
            <div key={trench._id}>
              {positions.length >= 2 && (
                <Polyline
                  positions={positions}
                  smoothFactor={1}
                  pathOptions={{
                    color: TRENCH_LINE_COLOR,
                    weight: 6,
                    opacity: 0.95,
                  }}
                  eventHandlers={{
                    add: (event) => {
                      const target = event.target as L.Layer & { options: Record<string, unknown> };
                      target.options.gisKind = "trench";
                      target.options.gisId = trench._id;
                    },
                    click: (event) => {
                      if (!inspect) return;
                      const line = event.target as L.Polyline;
                      const at = (event as L.LeafletMouseEvent).latlng;
                      if (selectedTrenchId !== trench._id) setSelectedTrenchId(trench._id);
                      const open = () => line.openPopup(at);
                      open();
                      window.setTimeout(open, 0);
                      window.setTimeout(open, 350);
                    }
                  }}
                >
                  <InfoPopup maxWidth={320}>
                    <TrenchLineSummaryPopup
                      trench={trench}
                      onMoreClick={handleTrenchMoreClick}
                      onGraph={handleTrenchGraph}
                    />
                  </InfoPopup>
                </Polyline>
              )}

              {start && (
                <Marker
                  position={start}
                  icon={markerIcons.trenchStart}
                  {...remember("trench-start", trench._id)}
                >
                  <InfoPopup maxWidth={320}>
                    <PitSummaryPopup
                      pit={trench.startPit}
                      caption="Trench Start"
                      onMoreClick={handleTrenchMoreClick1}
                    />
                  </InfoPopup>
                </Marker>
              )}

              {end && (
                <Marker
                  position={end}
                  icon={markerIcons.trenchEnd}
                  {...remember("trench-end", trench._id)}
                >
                  <InfoPopup maxWidth={320}>
                    <PitSummaryPopup
                      pit={trench.endPit}
                      caption="Trench End"
                      onMoreClick={handleTrenchMoreClick1}
                    />
                  </InfoPopup>
                </Marker>
              )}

              {savedPoints.filter((pitCoord) => markerPosition(pitCoord)).map((pitCoord) => (
                <PitCoordinateMarker key={pitCoord._id} pitCoordinate={pitCoord}>
                  <PitCoordinateSummaryPopup pitCoordinate={pitCoord} onMoreClick={handlePitCoordinateMoreClick} />
                </PitCoordinateMarker>
              ))}
            </div>
          )
        }

        )}

        {/* Coupler Markers with Summary Popups */}
        {layers.Coupler && asList(couplerData).map((coupler) => (
          markerPosition(coupler?.pit) && <Marker
            key={coupler._id}
            position={markerPosition(coupler.pit)!}
            icon={markerIcons.coupler}
            {...remember("coupler", coupler._id)}
          >
            <InfoPopup maxWidth={320}>
              <CouplerSummaryPopup coupler={coupler} onMoreClick={handleCouplerMoreClick} />
            </InfoPopup>
          </Marker>
        ))}

        {/* Blowing Manhole Markers with Summary Popups */}
        {layers.blowingManholes && asList(blowingManholes).map((blowingManhole) => (
          markerPosition(blowingManhole) && (
          <Marker
            key={blowingManhole._id}
            position={markerPosition(blowingManhole)!}
            icon={markerIcons.blowingManhole}
            {...remember("blowing", blowingManhole._id)}
          >
            <InfoPopup maxWidth={320}>
              <BlowingSummaryPopup blowingManhole={blowingManhole} onMoreClick={handleBlowingManholeMoreClick} />
            </InfoPopup>
          </Marker>
          )
        ))}
        {/* {layers.Trench && pitCoordinate.map((pitCoordinates) => (
          <PitCoordinateMarker key={pitCoordinates._id} pitCoordinate={pitCoordinates}>
            <PitCoordinateSummaryPopup pitCoordinate={pitCoordinates} onMoreClick={handlePitCoordinateMoreClick} />
            
          </PitCoordinateMarker>
        ))} */}



      </MapContainer>
    </div>
  );
}