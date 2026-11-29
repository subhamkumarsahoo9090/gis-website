"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Download, Eye, EyeOff, Search, Trash2, Upload, X } from "lucide-react";
import { formatWhen } from "@/utils/formatDate";
import { showErrorToast, showLoadingToast, showSuccessToast, dismissToast } from "@/utils/toast";
import {
  addExternalFile,
  downloadExternalFile,
  removeExternalFile,
  setAllExternalVisible,
  showExternalFile,
  toggleExternalFile,
  useExternalData,
  type ExternalFile,
} from "@/lib/externalData";

type ExtensionFilter = "all" | "kmz" | "kml" | "zip" | "rar";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extensionOf(name: string): ExtensionFilter | "other" {
  const match = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = match?.[1];
  if (ext === "kmz" || ext === "kml" || ext === "zip" || ext === "rar") return ext;
  return "other";
}

function matchesQuery(file: ExternalFile, query: string) {
  const q = query.trim().toLowerCase().replace(/^\./, "");
  if (!q) return true;
  const name = file.fileName.toLowerCase();
  return name.includes(q) || extensionOf(file.fileName).includes(q);
}

export function ExternalDataPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { files, ready } = useExternalData();
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [extension, setExtension] = useState<ExtensionFilter>("all");
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    document.body.classList.add("external-data-open");
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("external-data-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const shown = useMemo(
    () => files.filter((file) => (extension === "all" || extensionOf(file.fileName) === extension) && matchesQuery(file, applied)),
    [files, extension, applied]
  );

  if (!open) return null;

  const goToMap = () => {
    if (pathname !== "/") router.push("/");
  };

  const upload = async (list: File[]) => {
    const accepted = list.filter((file) => /\.(kml|kmz|zip|rar)$/i.test(file.name));
    if (!accepted.length) {
      showErrorToast("Upload a KMZ, KML, ZIP, or RAR file.");
      return;
    }
    if (accepted.some((file) => file.size > 30 * 1024 * 1024)) {
      showErrorToast("Each file needs to be under 30 MB.");
      return;
    }
    setQuery("");
    setApplied("");
    setExtension("all");
    setBusy(true);
    for (const file of accepted) {
      const toastId = showLoadingToast(`Reading ${file.name}…`);
      try {
        await addExternalFile(file);
        dismissToast(toastId);
        showSuccessToast(`${file.name} is on the map`);
        goToMap();
      } catch (error) {
        dismissToast(toastId);
        showErrorToast(error instanceof Error ? error.message : "Could not read that file.");
      }
    }
    setBusy(false);
  };

  const download = async (file: ExternalFile) => {
    try {
      await downloadExternalFile(file.id);
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "Could not download that file.");
    }
  };

  return (
    <aside
      className="fixed bottom-0 right-0 z-[1300] flex w-[min(372px,100vw)] flex-col border-l border-[#e6e8ee] bg-[#f6f7f9] shadow-[-12px_0_32px_rgba(83,70,134,0.12)]"
      style={{ top: 88 }}
      role="dialog"
      aria-label="External data"
    >
      <header className="flex items-center justify-between gap-3 border-b border-[#e6e8ee] bg-[#534686] px-4 py-3 text-white">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">Imported overlays</p>
          <h2 className="text-base font-semibold leading-tight">
            External data
            <span className="ml-2 rounded-[6px] bg-white/20 px-1.5 py-0.5 text-xs font-semibold">
              {applied ? `${shown.length} of ${files.length}` : files.length}
            </span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid h-8 w-8 place-items-center rounded-[6px] text-white/80 hover:bg-white/15 hover:text-white"
          aria-label="Close external data"
        >
          <X size={16} />
        </button>
      </header>

      <div
        className={`mx-3 mt-3 rounded-[6px] border border-dashed bg-white px-3 py-2.5 ${dragOver ? "border-[#6B5FCF] bg-[#f5f3ff]" : "border-[#d9d6ea]"}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          void upload(Array.from(event.dataTransfer.files));
        }}
      >
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex w-full items-center gap-3 text-left disabled:opacity-60"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] bg-[#6B5FCF] text-white">
            <Upload size={16} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-gray-900">{busy ? "Reading file…" : "Upload KMZ, KML, ZIP, or RAR"}</span>
            <span className="block text-xs text-gray-500">Lines and points keep the colors stored in the file</span>
          </span>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".kml,.kmz,.zip,.rar,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz,application/vnd.rar"
          multiple
          className="hidden"
          onChange={(event) => {
            const list = Array.from(event.target.files || []);
            event.target.value = "";
            void upload(list);
          }}
        />
      </div>

      <form
        className="flex gap-2 px-3 pt-3"
        onSubmit={(event) => {
          event.preventDefault();
          setApplied(query);
        }}
      >
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setApplied(event.target.value);
          }}
          placeholder="Search name or extension"
          className="min-w-0 flex-1 rounded-[6px] border border-[#e6e8ee] bg-white px-3 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#6B5FCF] focus:ring-2 focus:ring-[#6B5FCF]/20"
          aria-label="Search name or extension"
        />
        <button type="submit" className="inline-flex items-center gap-1 rounded-[6px] bg-[#6B5FCF] px-3 text-sm font-semibold text-white hover:bg-[#5D4FBF]">
          <Search size={14} />
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-1.5 px-3 py-2">
        {(["all", "kmz", "kml", "zip", "rar"] as ExtensionFilter[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setExtension(item)}
            className={`rounded-[6px] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
              extension === item ? "bg-[#6B5FCF] text-white" : "bg-white text-gray-500 ring-1 ring-[#e6e8ee] hover:text-[#534686]"
            }`}
          >
            {item}
          </button>
        ))}
        {files.length > 0 && (
          <button
            type="button"
            onClick={() => setAllExternalVisible(!files.every((file) => file.visible))}
            className="ml-auto text-[11px] font-semibold text-[#6B5FCF] hover:text-[#534686]"
          >
            {files.every((file) => file.visible) ? "Hide all" : "Show all"}
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-4">
        {!ready && <p className="px-1 py-6 text-center text-sm text-gray-500">Loading saved files…</p>}
        {ready && files.length === 0 && (
          <p className="px-2 py-8 text-center text-sm leading-5 text-gray-500">
            No files yet. Upload a KMZ, ZIP, or RAR and it will draw here with the same colors as the file.
          </p>
        )}
        {ready && files.length > 0 && shown.length === 0 && (
          <p className="px-2 py-8 text-center text-sm text-gray-500">No file matches that search.</p>
        )}
        {shown.map((file) => (
          <article
            key={file.id}
            className={`rounded-[6px] border bg-white p-2.5 ${
              file.visible ? "border-[#6B5FCF] shadow-[0_0_0_1px_#6B5FCF]" : "border-[#e6e8ee]"
            }`}
          >
            <div
              className="mb-2 flex h-1.5 overflow-hidden rounded-full bg-[#eef0f3]"
              title={file.colors.map((item) => `${item.color} (${item.count})`).join(", ")}
            >
              {file.colors.map((item) => (
                <span
                  key={item.color}
                  style={{ width: `${(item.count / Math.max(file.featureCount, 1)) * 100}%`, background: item.color }}
                />
              ))}
            </div>
            <div className="flex items-start gap-2">
              <button
                type="button"
                onClick={() => {
                  showExternalFile(file.id);
                  goToMap();
                }}
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-sm font-semibold text-gray-900" title={file.fileName}>
                  {file.fileName}
                  <span className="ml-1 font-normal text-gray-500">({formatSize(file.size)})</span>
                </p>
                <p className="mt-0.5 truncate text-[11px] text-gray-500">
                  {file.featureCount} shapes · {file.uploadedBy} · {formatWhen(file.uploadedAt)}
                </p>
              </button>
              {confirmId === file.id ? (
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      removeExternalFile(file.id);
                      setConfirmId(null);
                    }}
                    className="text-[11px] font-semibold text-red-600"
                  >
                    Remove
                  </button>
                  <button type="button" onClick={() => setConfirmId(null)} className="text-[11px] font-medium text-gray-500">
                    Keep
                  </button>
                </div>
              ) : (
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => {
                      const willShow = !file.visible;
                      toggleExternalFile(file.id);
                      if (willShow) goToMap();
                    }}
                    className={`grid h-7 w-7 place-items-center rounded-[6px] hover:bg-[#f3f0ff] ${file.visible ? "text-[#6B5FCF]" : "text-gray-400"}`}
                    aria-label={file.visible ? "Hide on map" : "Show on map"}
                    title={file.visible ? "Hide on map" : "Show on map"}
                  >
                    {file.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => download(file)}
                    className="grid h-7 w-7 place-items-center rounded-[6px] text-gray-500 hover:bg-[#f3f0ff] hover:text-[#6B5FCF]"
                    aria-label="Download"
                    title="Download"
                  >
                    <Download size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmId(file.id)}
                    className="grid h-7 w-7 place-items-center rounded-[6px] text-gray-500 hover:bg-red-50 hover:text-red-600"
                    aria-label="Delete"
                    title="Delete"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </aside>
  );
}
