"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Play,
  RotateCw,
  Video,
  X,
  ZoomIn,
  ZoomOut,
  Maximize,
} from "lucide-react";
import { showErrorToast } from "@/utils/toast";

export interface MediaItem {
  type: "image" | "video";
  src: string;
}

interface MediaLightboxProps {
  items: MediaItem[];
  index: number | null;
  onIndexChange: (index: number | null) => void;
  title?: string;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.5;

const clampZoom = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

function fileExtension(src: string, type: "image" | "video") {
  try {
    const path = new URL(src, "http://local").pathname;
    const match = path.match(/\.([a-z0-9]{2,5})$/i);
    if (match) return match[1].toLowerCase();
  } catch {
    /* keep the type default */
  }
  return type === "image" ? "jpg" : "mp4";
}

function downloadFileName(title: string | undefined, type: "image" | "video", position: number, src: string) {
  const base = (title || type)
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || type;
  return `${base}-${type}-${position}.${fileExtension(src, type)}`;
}

/** Cloudinary delivers the original file as a download when fl_attachment is set. */
function cloudinaryAttachmentUrl(src: string, filename: string) {
  try {
    const url = new URL(src);
    if (url.hostname !== "res.cloudinary.com" || !url.pathname.includes("/upload/")) return null;
    if (url.pathname.includes("/fl_attachment")) return url.toString();
    const stem = filename.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "media";
    url.pathname = url.pathname.replace("/upload/", `/upload/fl_attachment:${stem}/`);
    return url.toString();
  } catch {
    return null;
  }
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function fetchMediaBlob(src: string) {
  try {
    const direct = await fetch(src);
    if (direct.ok) return await direct.blob();
  } catch {
    /* Cross-origin hosts often block reading the file in the page. */
  }
  if (src.startsWith("blob:") || src.startsWith("data:")) {
    throw new Error("unavailable");
  }
  const proxied = await fetch(`/api/download-media?url=${encodeURIComponent(src)}`);
  if (!proxied.ok) throw new Error("unavailable");
  return proxied.blob();
}

function ToolButton({
  onClick,
  label,
  disabled,
  children,
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="w-8 h-8 inline-flex items-center justify-center rounded-[6px] text-gray-500 hover:text-gray-900 hover:bg-gray-100 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-gray-500 transition-colors"
    >
      {children}
    </button>
  );
}

export function MediaLightbox({ items, index, onIndexChange, title }: MediaLightboxProps) {
  const [mounted, setMounted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => setMounted(true), []);

  const resetView = useCallback(() => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    setFailed(false);
    setDownloading(false);
    resetView();
  }, [index, resetView]);

  const open = index !== null && index >= 0 && index < items.length;
  const count = items.length;
  const item = open ? items[index!] : null;
  const isImage = item?.type === "image" && !failed;

  const go = useCallback(
    (step: number) => {
      if (index === null || count < 2) return;
      onIndexChange((index + step + count) % count);
    },
    [index, count, onIndexChange]
  );

  const changeZoom = useCallback((next: number) => {
    const z = clampZoom(next);
    setZoom(z);
    if (z === 1) setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onIndexChange(null);
      } else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (isImage && (e.key === "+" || e.key === "=")) changeZoom(zoom + ZOOM_STEP);
      else if (isImage && e.key === "-") changeZoom(zoom - ZOOM_STEP);
      else if (isImage && e.key.toLowerCase() === "r") setRotation((r) => r + 90);
      else if (isImage && e.key === "0") resetView();
    };
    window.addEventListener("keydown", onKey, true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, go, onIndexChange, isImage, zoom, changeZoom, resetView]);

  if (!mounted || !open || !item) return null;

  const imageCount = items.filter((m) => m.type === "image").length;
  const position = items.slice(0, index! + 1).filter((m) => m.type === item.type).length;
  const typeTotal = item.type === "image" ? imageCount : count - imageCount;
  const caption = `${item.type === "image" ? "Image" : "Video"} ${position} of ${typeTotal}`;
  const transformed = zoom !== 1 || rotation % 360 !== 0;

  const downloadCurrent = async () => {
    if (!item || downloading) return;
    const filename = downloadFileName(title, item.type, position, item.src);
    const attachmentUrl = cloudinaryAttachmentUrl(item.src, filename);
    if (attachmentUrl) {
      const link = document.createElement("a");
      link.href = attachmentUrl;
      link.rel = "noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }
    setDownloading(true);
    try {
      saveBlob(await fetchMediaBlob(item.src), filename);
    } catch {
      showErrorToast("Could not download this file.");
    } finally {
      setDownloading(false);
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!isImage || zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragStart.current) return;
    setOffset({
      x: dragStart.current.ox + (e.clientX - dragStart.current.x),
      y: dragStart.current.oy + (e.clientY - dragStart.current.y),
    });
  };
  const onPointerUp = () => {
    dragStart.current = null;
    setDragging(false);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[2500] flex items-center justify-center p-6 bg-slate-900/55 media-lightbox-backdrop"
      onClick={() => onIndexChange(null)}
      role="dialog"
      aria-modal="true"
      aria-label={caption}
    >
      <div
        className="w-full max-w-5xl h-[min(88vh,820px)] flex flex-col bg-white border border-[#e6e8ee] rounded-[6px] shadow-[0_24px_60px_-12px_rgba(15,23,42,0.35)] overflow-hidden media-lightbox-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="min-h-[52px] shrink-0 flex items-center justify-between gap-3 pl-4 pr-2 py-2 border-b border-[#eef0f3]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 shrink-0 inline-flex items-center justify-center rounded-[6px] bg-[#f3f1fd] text-[#6B5FCF]">
              {item.type === "image" ? <ImageIcon className="w-4 h-4" /> : <Video className="w-4 h-4" />}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-gray-900 truncate leading-tight">{title || "Media"}</p>
              <p className="text-[11px] text-gray-500 leading-tight mt-0.5">{caption}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 flex-wrap justify-end">
            {item.type === "image" && (
              <>
                <div className="flex items-center gap-0.5 px-1 h-9 rounded-[6px] border border-[#eef0f3] bg-[#fafbfc]">
                  <ToolButton label="Zoom out (−)" onClick={() => changeZoom(zoom - ZOOM_STEP)} disabled={!isImage || zoom <= MIN_ZOOM}>
                    <ZoomOut className="w-4 h-4" />
                  </ToolButton>
                  <span className="w-11 text-center text-[11px] font-medium tabular-nums text-gray-600">
                    {Math.round(zoom * 100)}%
                  </span>
                  <ToolButton label="Zoom in (+)" onClick={() => changeZoom(zoom + ZOOM_STEP)} disabled={!isImage || zoom >= MAX_ZOOM}>
                    <ZoomIn className="w-4 h-4" />
                  </ToolButton>
                  <span className="w-px h-4 bg-gray-200 mx-0.5" />
                  <ToolButton label="Rotate (R)" onClick={() => setRotation((r) => r + 90)} disabled={!isImage}>
                    <RotateCw className="w-4 h-4" />
                  </ToolButton>
                  <ToolButton label="Fit to screen (0)" onClick={resetView} disabled={!isImage || !transformed}>
                    <Maximize className="w-4 h-4" />
                  </ToolButton>
                </div>
                <span className="w-px h-5 bg-gray-200 mx-1" />
              </>
            )}
            <button
              type="button"
              onClick={downloadCurrent}
              disabled={downloading}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-gray-700 rounded-[6px] border border-[#e6e8ee] hover:bg-gray-50 transition-colors disabled:opacity-60"
            >
              {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              {downloading ? "Downloading…" : "Download"}
            </button>
            <a
              href={item.src}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-gray-700 rounded-[6px] border border-[#e6e8ee] hover:bg-gray-50 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open original
            </a>
            <ToolButton label="Close (Esc)" onClick={() => onIndexChange(null)}>
              <X className="w-4 h-4" />
            </ToolButton>
          </div>
        </div>

        {/* Stage */}
        <div
          className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-[#f6f7f9] media-lightbox-stage"
          onWheel={(e) => {
            if (!isImage) return;
            changeZoom(zoom + (e.deltaY < 0 ? 0.25 : -0.25));
          }}
        >
          {failed ? (
            <div className="flex flex-col items-center gap-2 text-gray-400">
              <span className="w-12 h-12 rounded-[6px] bg-white border border-[#e6e8ee] flex items-center justify-center">
                <ImageIcon className="w-5 h-5" />
              </span>
              <p className="text-[13px] text-gray-500">This file couldn&apos;t be loaded</p>
              <a href={item.src} target="_blank" rel="noreferrer" className="text-[12px] font-medium text-[#6B5FCF] hover:underline">
                Try opening the original
              </a>
            </div>
          ) : item.type === "image" ? (
            <div
              className={`w-full h-full flex items-center justify-center p-6 select-none ${
                zoom > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
              }`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onDoubleClick={() => (zoom > 1 ? resetView() : changeZoom(2))}
            >
              <img
                key={item.src}
                src={item.src}
                alt={caption}
                draggable={false}
                onError={() => setFailed(true)}
                className="max-w-full max-h-full object-contain rounded-[6px] bg-white shadow-[0_8px_30px_-8px_rgba(15,23,42,0.25)] ring-1 ring-black/5"
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                  transition: dragging ? "none" : "transform 180ms ease-out",
                }}
              />
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6">
              <video
                key={item.src}
                src={item.src}
                controls
                autoPlay
                onError={() => setFailed(true)}
                className="max-w-full max-h-full rounded-[6px] bg-black shadow-[0_8px_30px_-8px_rgba(15,23,42,0.35)]"
              />
            </div>
          )}

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-[6px] bg-white/95 border border-[#e6e8ee] text-gray-600 shadow-sm hover:text-gray-900 hover:shadow transition-all"
                aria-label="Previous"
                title="Previous (←)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-[6px] bg-white/95 border border-[#e6e8ee] text-gray-600 shadow-sm hover:text-gray-900 hover:shadow transition-all"
                aria-label="Next"
                title="Next (→)"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-[6px] bg-white/90 border border-[#e6e8ee] text-[11px] font-medium tabular-nums text-gray-600">
            {index! + 1} / {count}
          </span>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-4 px-4 py-2.5 border-t border-[#eef0f3]">
          <div className="flex items-center gap-2 overflow-x-auto py-0.5 min-w-0">
            {items.map((media, i) => (
              <button
                key={`${media.src}-${i}`}
                type="button"
                onClick={() => onIndexChange(i)}
                className={`relative shrink-0 w-12 h-12 rounded-[6px] overflow-hidden transition-all ${
                  i === index
                    ? "ring-2 ring-[#6B5FCF] ring-offset-2"
                    : "ring-1 ring-[#e6e8ee] opacity-70 hover:opacity-100"
                }`}
                aria-label={`Show ${media.type} ${i + 1}`}
              >
                {media.type === "image" ? (
                  <img src={media.src} alt="" className="w-full h-full object-cover" />
                ) : (
                  <>
                    <video src={media.src} muted preload="metadata" className="w-full h-full object-cover bg-slate-200" />
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-900/25">
                      <Play className="w-3.5 h-3.5 text-white" fill="white" />
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-3 shrink-0 text-[11px] text-gray-400">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-px rounded-[4px] border border-[#e6e8ee] bg-[#fafbfc] text-gray-500 font-sans">←</kbd>
              <kbd className="px-1.5 py-px rounded-[4px] border border-[#e6e8ee] bg-[#fafbfc] text-gray-500 font-sans">→</kbd>
              Navigate
            </span>
            {item.type === "image" && <span>Scroll or double-click to zoom</span>}
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-px rounded-[4px] border border-[#e6e8ee] bg-[#fafbfc] text-gray-500 font-sans">Esc</kbd>
              Close
            </span>
          </div>
        </div>
      </div>

      <style>{`
        .media-lightbox-backdrop { animation: media-lightbox-fade 160ms ease-out; }
        .media-lightbox-panel { animation: media-lightbox-rise 200ms cubic-bezier(0.16, 1, 0.3, 1); }
        .media-lightbox-stage {
          background-image: radial-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px);
          background-size: 14px 14px;
        }
        @keyframes media-lightbox-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes media-lightbox-rise {
          from { opacity: 0; transform: translateY(8px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>,
    document.body
  );
}
