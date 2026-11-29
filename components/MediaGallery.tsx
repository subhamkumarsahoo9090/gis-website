"use client";

import { useMemo, useState } from "react";
import { Image as ImageIcon, Maximize2, Play, Video } from "lucide-react";
import { MediaItem, MediaLightbox } from "./MediaLightbox";

interface MediaGalleryProps {
  images?: string[] | null;
  videos?: string[] | null;
  /** Shown in the viewer header, e.g. "Pit01 media". */
  title?: string;
  /** Smaller headings for galleries nested inside another section. */
  compact?: boolean;
}

/** Image grid and video tiles that open in the shared full-screen viewer. */
export function MediaGallery({ images, videos, title, compact = false }: MediaGalleryProps) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const imageList = useMemo(() => (images || []).filter(Boolean), [images]);
  const videoList = useMemo(() => (videos || []).filter(Boolean), [videos]);
  const items = useMemo<MediaItem[]>(
    () => [
      ...imageList.map((src) => ({ type: "image" as const, src })),
      ...videoList.map((src) => ({ type: "video" as const, src })),
    ],
    [imageList, videoList]
  );

  if (items.length === 0) return null;

  const headingClass = compact
    ? "flex items-center gap-1.5 text-[13px] font-semibold text-gray-700"
    : "flex items-center gap-2 font-bold text-lg text-gray-800";
  const iconClass = compact ? "w-3.5 h-3.5 text-gray-500" : "w-5 h-5";

  return (
    <div className={compact ? "space-y-3" : "space-y-5"}>
      {imageList.length > 0 && (
        <div className={compact ? "space-y-2" : "space-y-3"}>
          <h4 className={headingClass}>
            <ImageIcon className={iconClass} />
            Images ({imageList.length})
          </h4>
          <div className="grid grid-cols-4 gap-2">
            {imageList.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setViewerIndex(idx)}
                title="Click to view"
                className="group relative aspect-square rounded-[6px] overflow-hidden border border-gray-200 bg-slate-50 hover:border-[#6B5FCF] transition-colors"
              >
                <img
                  src={src}
                  alt={`Image ${idx + 1}`}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                  onError={(e) => {
                    e.currentTarget.style.visibility = "hidden";
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 group-hover:bg-slate-900/35 transition-colors">
                  <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {videoList.length > 0 && (
        <div className={compact ? "space-y-2" : "space-y-3"}>
          <h4 className={headingClass}>
            <Video className={iconClass} />
            Videos ({videoList.length})
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {videoList.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setViewerIndex(imageList.length + idx)}
                title="Click to play"
                className="group relative aspect-video rounded-[6px] overflow-hidden border border-gray-200 bg-slate-100 hover:border-[#6B5FCF] transition-colors"
              >
                <video src={src} muted preload="metadata" className="w-full h-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-slate-900/20 group-hover:bg-slate-900/40 transition-colors">
                  <span className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow">
                    <Play className="w-4 h-4 text-[#6B5FCF] ml-0.5" fill="#6B5FCF" />
                  </span>
                </span>
                <span className="absolute top-1.5 right-1.5 bg-white/90 text-gray-700 px-1.5 py-0.5 rounded-[6px] text-[11px] font-medium">
                  Video {idx + 1}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <MediaLightbox items={items} index={viewerIndex} onIndexChange={setViewerIndex} title={title} />
    </div>
  );
}
