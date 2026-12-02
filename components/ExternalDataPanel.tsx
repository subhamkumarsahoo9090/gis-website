"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Download, Eye, EyeOff, Search, Trash2, Upload } from "lucide-react";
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
import { groupUploadFiles, primaryUpload, UPLOAD_ACCEPT, UPLOAD_PATTERN } from "@/lib/vectorFiles";

type ExtensionFilter = "all" | "kmz" | "kml" | "tab" | "shp" | "dbf" | "zip" | "rar";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extensionOf(name: string): ExtensionFilter | "other" {
  const packed = name.toLowerCase().match(/\.(shp|tab|dbf|map|dat)\.zip$/);
  if (packed) return extensionOf(`x.${packed[1]}`);
  const match = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = match?.[1];
  if (ext === "kmz" || ext === "kml" || ext === "zip" || ext === "rar" || ext === "tab" || ext === "shp" || ext === "dbf") return ext;
  if (ext === "map" || ext === "mif") return "tab";
  if (ext === "dat") return "dbf";
  return "other";
}

function matchesQuery(file: ExternalFile, query: string) {
  const q = query.trim().toLowerCase().replace(/^\./, "");
  if (!q) return true;
  const name = file.fileName.toLowerCase();
  return name.includes(q) || extensionOf(file.fileName).includes(q);
}

const FILTERS: ExtensionFilter[] = ["all", "kmz", "kml", "tab", "shp", "dbf", "zip", "rar"];

export function ExternalDataPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { files, ready, focus } = useExternalData();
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
      if (event.key !== "Escape") return;
      if (confirmId) {
        setConfirmId(null);
        return;
      }
      onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("external-data-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [open, confirmId]);

  const shown = useMemo(
    () => files.filter((file) => (extension === "all" || extensionOf(file.fileName) === extension) && matchesQuery(file, applied)),
    [files, extension, applied]
  );

  const counts = useMemo(() => {
    const matched = files.filter((file) => matchesQuery(file, applied));
    return {
      all: matched.length,
      kmz: matched.filter((file) => extensionOf(file.fileName) === "kmz").length,
      kml: matched.filter((file) => extensionOf(file.fileName) === "kml").length,
      tab: matched.filter((file) => extensionOf(file.fileName) === "tab").length,
      shp: matched.filter((file) => extensionOf(file.fileName) === "shp").length,
      dbf: matched.filter((file) => extensionOf(file.fileName) === "dbf").length,
      zip: matched.filter((file) => extensionOf(file.fileName) === "zip").length,
      rar: matched.filter((file) => extensionOf(file.fileName) === "rar").length,
    };
  }, [files, applied]);

  if (!open) return null;

  const goToMap = () => {
    if (pathname !== "/") router.push("/");
  };

  const upload = async (list: File[]) => {
    const accepted = groupUploadFiles(list).filter((group) => group.some((file) => UPLOAD_PATTERN.test(file.name)));
    if (!accepted.length) {
      showErrorToast("Upload a KMZ, KML, TAB, SHP, DBF, ZIP, or RAR file.");
      return;
    }
    if (accepted.some((group) => group.some((file) => file.size > 30 * 1024 * 1024))) {
      showErrorToast("Each file needs to be under 30 MB.");
      return;
    }
    setQuery("");
    setApplied("");
    setExtension("all");
    setBusy(true);
    for (const group of accepted) {
      const file = primaryUpload(group);
      const toastId = showLoadingToast(`Reading ${file.name}…`);
      try {
        await addExternalFile(group);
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

  const confirmFile = files.find((file) => file.id === confirmId) || null;
  const visibleCount = files.filter((file) => file.visible).length;
  const allVisible = files.length > 0 && visibleCount === files.length;
  const countLabel = applied || extension !== "all" ? `${shown.length} of ${files.length}` : String(files.length);

  return (
    <div className="pointer-events-none fixed inset-0 z-[2000]">
      <aside
        className="external-data-drawer pointer-events-auto absolute bottom-0 right-0 z-10 flex flex-col border-l border-[#e6e8ee] bg-white shadow-2xl outline-none"
        style={{ top: 0, width: "min(360px, 100vw)" }}
        role="dialog"
        aria-label="External data"
      >
        <style>{`
          @keyframes external-data-in {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
          .external-data-drawer { animation: external-data-in 0.28s ease-out; }
        `}</style>
        <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
        <div className="border-b border-[#eef0f3] bg-gradient-to-b from-[#f5f3ff] to-white px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-semibold text-gray-900">External data</h2>
                <span className="shrink-0 rounded-[6px] bg-[#6B5FCF]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6B5FCF]">
                  {countLabel}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-gray-500">Upload KMZ, KML, TAB, SHP, DBF, ZIP, or RAR</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-[6px] p-1.5 text-gray-500 transition-all duration-200 hover:rotate-90 hover:bg-white hover:text-gray-800 hover:shadow-sm"
              aria-label="Close"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-3 border-b border-[#eef0f3] px-4 py-3">
            <div
              className={`rounded-[6px] border border-dashed px-3 py-2.5 ${dragOver ? "border-[#6B5FCF] bg-[#f5f3ff]" : "border-[#d9d6ea] bg-white"}`}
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
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-gray-900">
                    {busy ? "Reading file…" : dragOver ? "Drop to import" : "Upload KMZ, KML, TAB, SHP, or DBF"}
                  </span>
                  <span className="block text-xs text-gray-500">Select a TAB or SHP set together, or zip the files</span>
                </span>
              </button>
              <input
                ref={inputRef}
                type="file"
                accept={UPLOAD_ACCEPT}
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
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setApplied(query);
              }}
            >
              <div className="relative min-w-0 flex-1">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setApplied(event.target.value);
                  }}
                  placeholder="Search name or extension"
                  className="w-full rounded-[6px] border border-[#e6e8ee] bg-white py-2 pl-8 pr-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#6B5FCF] focus:ring-2 focus:ring-[#6B5FCF]/20"
                  aria-label="Search name or extension"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center rounded-[6px] bg-gradient-to-r from-[#6B5FCF] to-indigo-500 px-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 hover:from-[#5a4fbf] hover:to-indigo-600"
              >
                Search
              </button>
            </form>

            <div className="flex flex-nowrap items-center gap-1 overflow-x-auto hide-scrollbar">
              {FILTERS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setExtension(item)}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] px-1.5 py-1 text-[11px] font-semibold uppercase ${
                    extension === item ? "bg-[#6B5FCF] text-white" : "bg-white text-gray-500 ring-1 ring-[#e6e8ee] hover:text-[#534686]"
                  }`}
                >
                  {item}
                  <span className={extension === item ? "text-white/80" : "text-gray-400"}>{counts[item]}</span>
                </button>
              ))}
              {files.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAllExternalVisible(!allVisible)}
                  className="ml-auto shrink-0 whitespace-nowrap pl-1 text-[11px] font-semibold text-[#6B5FCF] hover:text-[#534686]"
                >
                  {allVisible ? "Hide all" : "Show all"}
                </button>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
            {!ready && <p className="px-1 py-8 text-center text-sm text-gray-500">Loading saved files…</p>}
            {ready && files.length === 0 && (
              <p className="px-2 py-8 text-center text-sm leading-5 text-gray-500">
                No files yet. Upload a KMZ, TAB, SHP, DBF, ZIP, or RAR and it will draw here.
              </p>
            )}
            {ready && files.length > 0 && shown.length === 0 && (
              <p className="px-2 py-8 text-center text-sm text-gray-500">No file matches that search.</p>
            )}
            {shown.map((file) => {
              const ext = extensionOf(file.fileName);
              const selected = focus?.id === file.id;
              return (
                <article
                  key={file.id}
                  className={`rounded-[6px] border bg-white px-3 py-2.5 transition-colors ${
                    selected ? "border-[#c5c8d4] bg-[#f8fafc] ring-1 ring-[#e6e8ee]" : "border-[#e6e8ee] hover:border-[#d5d8e2] hover:bg-[#f8fafc]"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        showExternalFile(file.id);
                        goToMap();
                      }}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <p className="truncate text-sm font-semibold text-gray-900" title={file.fileName}>
                        {file.fileName}
                        <span className="ml-1.5 font-normal text-gray-400">{formatSize(file.size)}</span>
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-gray-500">
                        {ext === "other" ? "file" : ext.toUpperCase()} · {file.featureCount} shapes · {file.uploadedBy} · {formatWhen(file.uploadedAt)}
                        {file.visible ? " · On map" : ""}
                      </p>
                    </button>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            const willShow = !file.visible;
                            toggleExternalFile(file.id);
                            if (willShow) goToMap();
                          }}
                          className={`grid h-7 w-7 place-items-center rounded-[6px] hover:bg-[#f6f7f9] ${file.visible ? "text-gray-700" : "text-gray-400"}`}
                          aria-label={file.visible ? "Hide on map" : "Show on map"}
                          title={file.visible ? "Hide on map" : "Show on map"}
                        >
                          {file.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => download(file)}
                          className="grid h-7 w-7 place-items-center rounded-[6px] text-gray-400 hover:bg-[#f6f7f9] hover:text-gray-700"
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
                        {file.colors.length > 0 && (
                          <div
                            className="flex h-1 w-14 overflow-hidden rounded-full"
                            title={file.colors.map((item) => `${item.color} (${item.count})`).join(", ")}
                          >
                            {file.colors.map((item) => (
                              <span
                                key={item.color}
                                className="h-full"
                                style={{ width: `${(item.count / Math.max(file.featureCount, 1)) * 100}%`, background: item.color }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#eef0f3] bg-[#f6f7f9] px-4 py-2.5 text-[11px] text-gray-500">
          <span>{visibleCount} on the map</span>
          <span>{files.length} saved</span>
        </div>
      </aside>
      {confirmFile && (
        <div className="pointer-events-auto fixed inset-0 z-[2100] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Cancel delete"
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setConfirmId(null)}
          />
          <div
            role="alertdialog"
            aria-label="Delete file"
            className="relative w-full max-w-[340px] overflow-hidden rounded-[8px] border border-[#e6e8ee] bg-white shadow-2xl"
          >
            <div className="h-1 bg-gradient-to-r from-red-500 to-rose-400" />
            <div className="px-4 py-4">
              <h3 className="text-sm font-semibold text-gray-900">Delete this file?</h3>
              <p className="mt-1.5 break-all text-[13px] leading-5 text-gray-600">
                <span className="font-medium text-gray-900">{confirmFile.fileName}</span> will be removed from the list and from the map.
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmId(null)}
                  className="h-8 rounded-[6px] border border-[#e6e8ee] bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-[#f6f7f9]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeExternalFile(confirmFile.id);
                    setConfirmId(null);
                  }}
                  className="h-8 rounded-[6px] bg-red-600 px-3 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
