"use client";

import { useEffect, useSyncExternalStore } from "react";
import api from "@/lib/axios";
import { API_ROUTES } from "@/lib/apiRoutes";
import { parseMapFile, type KmlColorCount, type KmlFeature, type KmlIconAsset, type ParsedKml } from "./kml";
import { packForUpload, primaryUpload } from "./vectorFiles";

export type ExternalFile = {
  id: string;
  fileName: string;
  size: number;
  uploadedBy: string;
  uploadedAt: number;
  visible: boolean;
  colors: KmlColorCount[];
  featureCount: number;
  bounds: ParsedKml["bounds"];
  features: KmlFeature[];
  icons?: Record<string, KmlIconAsset>;
  fileUrl?: string;
};

type Snapshot = {
  files: ExternalFile[];
  focus: { id: string; token: number } | null;
  ready: boolean;
  panelOpen: boolean;
};

type StoredFile = {
  id: string;
  fileName: string;
  size: number;
  uploadedBy: string;
  uploadedAt: number;
  visible: boolean;
  blob: Blob;
  summary: Pick<ExternalFile, "colors" | "featureCount" | "bounds" | "features" | "icons">;
};

const DB_NAME = "gis-external-layers";
const STORE = "files";

let snapshot: Snapshot = { files: [], focus: null, ready: false, panelOpen: false };
const listeners = new Set<() => void>();
let dbPromise: Promise<IDBDatabase> | null = null;
let queue: Promise<void> = Promise.resolve();
let loadStarted = false;

function commit(patch: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

function enqueue(task: () => Promise<void>) {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("Storage is not available in this browser."));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        reject(request.error);
      };
    });
  }
  return dbPromise;
}

function transactionDone(mode: IDBTransactionMode, run: (store: IDBObjectStore) => void): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
        run(tx.objectStore(STORE));
      })
  );
}

function readAll(): Promise<StoredFile[]> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
        request.onsuccess = () => resolve(request.result as StoredFile[]);
        request.onerror = () => reject(request.error);
      })
  );
}

function stamp(fileId: string, parsed: ParsedKml): ParsedKml {
  return {
    ...parsed,
    features: parsed.features.map((feature, index) => ({ ...feature, id: `${fileId}-${index}` })),
  };
}

function fromApi(row: {
  _id: string;
  fileName: string;
  size: number;
  uploadedByName?: string;
  visible?: boolean;
  colors?: KmlColorCount[];
  featureCount?: number;
  bounds?: ParsedKml["bounds"];
  features?: KmlFeature[];
  icons?: Record<string, KmlIconAsset>;
  fileUrl?: string;
  createdAt?: string;
}): ExternalFile {
  const features = Array.isArray(row.features) ? row.features : [];
  return {
    id: String(row._id),
    fileName: row.fileName,
    size: row.size,
    uploadedBy: row.uploadedByName || "You",
    uploadedAt: row.createdAt ? new Date(row.createdAt).getTime() : Date.now(),
    visible: row.visible !== false,
    colors: row.colors || [],
    featureCount: row.featureCount || features.length,
    bounds: row.bounds || null,
    features: features.map((feature, index) => ({ ...feature, id: feature.id || `${row._id}-${index}` })),
    icons: row.icons && typeof row.icons === "object" ? row.icons : {},
    fileUrl: row.fileUrl || "",
  };
}

function apiMessage(error: unknown, fallback: string) {
  const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
  return new Error(message || fallback);
}

async function saveOnServer(file: File, summary: Omit<ParsedKml, "icons"> & { icons?: ParsedKml["icons"] }) {
  const body = new FormData();
  body.append("file", file, file.name);
  body.append(
    "summary",
    JSON.stringify({
      colors: summary.colors,
      featureCount: summary.featureCount,
      bounds: summary.bounds,
      features: summary.features,
      icons: summary.icons || {},
    })
  );
  const response = await api.post(API_ROUTES.EXTERNAL_LAYERS, body);
  return fromApi(response.data.data);
}

async function deleteLocal(id: string) {
  try {
    await transactionDone("readwrite", (store) => store.delete(id));
  } catch {
    // The browser copy is only a fallback from before files were saved on the server.
  }
}

async function migrateLocalFiles(files: ExternalFile[]) {
  let local: StoredFile[] = [];
  try {
    local = await readAll();
  } catch {
    return files;
  }
  const next = [...files];
  for (const row of local) {
    const already = next.some((file) => file.fileName === row.fileName && file.size === row.size);
    if (already) {
      await deleteLocal(row.id);
      continue;
    }
    try {
      let summary = row.summary;
      if (!summary?.features) summary = stamp(row.id, await parseMapFile(new File([row.blob], row.fileName)));
      const saved = await saveOnServer(new File([row.blob], row.fileName), summary);
      next.unshift(saved);
      await deleteLocal(row.id);
    } catch (error) {
      console.error("Could not move a saved file to the server", row.fileName, error);
    }
  }
  return next;
}

function needsIconRefresh(file: ExternalFile) {
  if (!/\.(kmz|zip|rar)$/i.test(file.fileName)) return false;
  const points = file.features.filter((feature) => feature.kind === "point" && feature.iconHref);
  if (!points.length) return false;
  const icons = file.icons || {};
  return points.some((feature) => feature.iconHref && !icons[feature.iconHref]);
}

async function sourceBlob(file: ExternalFile): Promise<Blob | null> {
  const storedUrl = cloudinaryFileUrl(file);
  if (storedUrl) {
    try {
      const direct = await fetch(storedUrl);
      if (direct.ok) return await direct.blob();
    } catch {
      // The API download below still covers files that are only on the server.
    }
  }
  try {
    const response = await api.get(API_ROUTES.EXTERNAL_LAYER_FILE(file.id), { responseType: "blob" });
    return response.data as Blob;
  } catch {
    return null;
  }
}

async function enrichWithPoints(file: ExternalFile): Promise<ExternalFile> {
  const blob = await sourceBlob(file);
  if (!blob) return file;
  try {
    const parsed = stamp(file.id, await parseMapFile(new File([blob], file.fileName)));
    const next = withParsed(file, parsed);
    return next.features.length >= file.features.length ? next : file;
  } catch (error) {
    console.error("Could not read points from", file.fileName, error);
    return file;
  }
}

const refreshed = new Set<string>();

async function enrichFiles(files: ExternalFile[]) {
  for (const file of files) {
    if (refreshed.has(file.id) || !needsIconRefresh(file)) {
      refreshed.add(file.id);
      continue;
    }
    refreshed.add(file.id);
    const richer = await enrichWithPoints(file);
    if (richer === file) continue;
    commit({ files: snapshot.files.map((item) => (item.id === file.id ? { ...richer, visible: item.visible } : item)) });
  }
}

async function load() {
  try {
    const response = await api.get(API_ROUTES.EXTERNAL_LAYERS);
    const files = await migrateLocalFiles((response.data.data || []).map(fromApi));
    files.sort((a, b) => b.uploadedAt - a.uploadedAt);
    commit({ files, ready: true });
    void enrichFiles(files);
  } catch (error) {
    console.error("Could not load external files", error);
    commit({ ready: true });
  }
}

export function ensureExternalDataLoaded() {
  if (loadStarted) return queue;
  loadStarted = true;
  return enqueue(load);
}

export function useExternalData() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  useEffect(() => {
    void ensureExternalDataLoaded();
  }, []);
  return current;
}

function pointScore(file: Pick<ExternalFile, "features" | "icons">) {
  const icons = file.icons || {};
  return file.features.reduce((score, feature) => {
    if (feature.kind !== "point") return score;
    const iconReady = !feature.iconHref || Boolean(icons[feature.iconHref]);
    return score + (iconReady ? 2 : 1);
  }, 0);
}

function withParsed(saved: ExternalFile, parsed: ParsedKml): ExternalFile {
  const localFeatures = parsed.features.map((feature, index) => ({ ...feature, id: `${saved.id}-${index}` }));
  const local = { features: localFeatures, icons: parsed.icons || {} };
  const server = { features: saved.features, icons: saved.icons || {} };
  if (pointScore(local) < pointScore(server)) return saved;
  return {
    ...saved,
    colors: parsed.colors,
    featureCount: parsed.featureCount,
    bounds: parsed.bounds || saved.bounds,
    features: localFeatures,
    icons: local.icons,
  };
}

export function addExternalFile(input: File | File[]) {
  const files = Array.isArray(input) ? input : [input];
  return enqueue(async () => {
    const file = primaryUpload(files);
    const parsed = await parseMapFile(file, files.filter((item) => item !== file));
    const summary = stamp("pending", parsed);
    let saved: ExternalFile;
    try {
      saved = await saveOnServer(await packForUpload(files, file), summary);
    } catch (error) {
      throw apiMessage(error, "Could not save that file.");
    }
    const next = withParsed(saved, stamp(saved.id, parsed));
    commit({
      files: [next, ...snapshot.files.filter((item) => item.id !== next.id)],
      focus: { id: next.id, token: Date.now() },
      ready: true,
    });
  });
}

async function persistVisible(id: string, visible: boolean) {
  try {
    await api.patch(API_ROUTES.EXTERNAL_LAYER(id), { visible });
  } catch (error) {
    console.error("Could not update external file", error);
  }
}

export function setExternalPanelOpen(open: boolean) {
  if (snapshot.panelOpen === open) return;
  commit({ panelOpen: open });
}

export function showExternalFile(id: string) {
  if (!snapshot.files.some((file) => file.id === id)) return;
  commit({
    files: snapshot.files.map((file) => (file.id === id ? { ...file, visible: true } : file)),
    focus: { id, token: Date.now() },
  });
  void persistVisible(id, true);
}

export function toggleExternalFile(id: string) {
  const current = snapshot.files.find((file) => file.id === id);
  if (!current) return;
  const visible = !current.visible;
  commit({
    files: snapshot.files.map((file) => (file.id === id ? { ...file, visible } : file)),
    focus: visible ? { id, token: Date.now() } : snapshot.focus,
  });
  void persistVisible(id, visible);
}

export function setAllExternalVisible(visible: boolean) {
  const ids = snapshot.files.map((file) => file.id);
  commit({
    files: snapshot.files.map((file) => ({ ...file, visible })),
    focus: visible ? snapshot.focus : null,
  });
  void Promise.all(ids.map((id) => persistVisible(id, visible))).catch((error) => {
    console.error("Could not update external files", error);
  });
}

export function removeExternalFile(id: string) {
  const previous = snapshot.files;
  commit({
    files: snapshot.files.filter((file) => file.id !== id),
    focus: snapshot.focus?.id === id ? null : snapshot.focus,
  });
  void api.delete(API_ROUTES.EXTERNAL_LAYER(id)).catch((error) => {
    console.error("Could not delete external file", error);
    commit({ files: previous });
  });
}

async function readDownloadError(error: unknown, fallback: string) {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text()) as { message?: string };
      if (parsed?.message) return new Error(parsed.message);
    } catch {
      return new Error(fallback);
    }
  }
  return apiMessage(error, fallback);
}

function saveDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function cloudinaryFileUrl(file: ExternalFile) {
  if (file.fileUrl) return file.fileUrl;
  const ext = file.fileName.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] || "";
  if (!ext) return "";
  return `https://res.cloudinary.com/dunw7w1ye/raw/upload/external-layers/${file.id}${ext}`;
}

export async function downloadExternalFile(id: string) {
  const file = snapshot.files.find((item) => item.id === id);
  if (!file) throw new Error("That file is no longer available to download.");
  const storedUrl = cloudinaryFileUrl(file);
  if (storedUrl) {
    try {
      const direct = await fetch(storedUrl);
      if (direct.ok) {
        saveDownload(await direct.blob(), file.fileName);
        return;
      }
    } catch {
      // The API download below still covers files that are only on the server.
    }
  }
  try {
    const response = await api.get(API_ROUTES.EXTERNAL_LAYER_FILE(id), { responseType: "blob" });
    const type = String(response.headers?.["content-type"] || response.data?.type || "");
    const name = /kml|xml/i.test(type) ? `${file.fileName.replace(/\.[^.]+$/, "")}.kml` : file.fileName;
    saveDownload(response.data, name);
  } catch (error) {
    throw await readDownloadError(error, "Could not download that file.");
  }
}
