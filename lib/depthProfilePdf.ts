import type { jsPDF } from "jspdf";

export type DepthPdfPoint = {
  kind: string;
  name: string;
  distance: number;
  span: number | null;
  depth: number;
  latitude: number | null;
  longitude: number | null;
};

type PdfInput = {
  fileName: string;
  title: string;
  subtitle: string;
  note?: string;
  graph: Blob;
  points: DepthPdfPoint[];
};

const MARGIN = 28;
const PAGE_W = 841.89;
const PAGE_H = 595.28;
const GRAPH_TOP = 56;
const GRAPH_BOTTOM = 28;

/** Chart height that fills the first PDF page once the card's header is included. */
export function exportChartHeight(cardWidth: number, chrome: number) {
  const slotW = PAGE_W - MARGIN * 2;
  const slotH = PAGE_H - GRAPH_TOP - GRAPH_BOTTOM;
  const cardH = Math.max(1, cardWidth) * (slotH / slotW);
  return Math.max(440, Math.round(cardH - chrome));
}

function rgb(hex: string): [number, number, number] {
  const color = Number.parseInt(hex.slice(1), 16);
  return [(color >> 16) & 255, (color >> 8) & 255, color & 255];
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Could not read the graph."));
    reader.readAsDataURL(blob);
  });
}

function imageSize(src: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("Could not read the graph."));
    image.src = src;
  });
}

function meters(value: number | null) {
  if (value == null || !Number.isFinite(value)) return "—";
  return value.toFixed(2);
}

function coordinate(value: number | null) {
  if (value == null || !Number.isFinite(value)) return "—";
  return value.toFixed(8).replace(/\.?0+$/, "");
}

function fit(doc: jsPDF, value: string, width: number) {
  const text = value || "—";
  if (doc.getTextWidth(text) <= width - 8) return text;
  let cut = text;
  while (cut.length > 1 && doc.getTextWidth(`${cut}…`) > width - 8) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function paintBanner(doc: jsPDF, title: string, subtitle: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(...rgb("#6B5FCF"));
  doc.rect(0, 0, pageWidth, 48, "F");
  doc.setTextColor(...rgb("#FFFFFF"));
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(fit(doc, title, pageWidth - MARGIN * 2), MARGIN, 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(fit(doc, subtitle, pageWidth - MARGIN * 2), MARGIN, 36);
}

function paintPages(doc: jsPDF) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const count = doc.getNumberOfPages();
  for (let page = 1; page <= count; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...rgb("#9CA3AF"));
    doc.text("Depth profile", MARGIN, pageHeight - 16);
    doc.text(`${page} / ${count}`, pageWidth - MARGIN, pageHeight - 16, { align: "right" });
  }
}

const COLUMNS: Array<{ header: string; width: number; align: "left" | "right"; value: (point: DepthPdfPoint, index: number) => string }> = [
  { header: "#", width: 28, align: "right", value: (_point, index) => String(index + 1) },
  { header: "Point", width: 58, align: "left", value: (point) => point.kind },
  { header: "Name", width: 0, align: "left", value: (point) => point.name },
  { header: "Distance (m)", width: 72, align: "right", value: (point) => meters(point.distance) },
  { header: "Gap (m)", width: 58, align: "right", value: (point) => meters(point.span) },
  { header: "Depth (m)", width: 62, align: "right", value: (point) => meters(point.depth) },
  { header: "Latitude", width: 108, align: "right", value: (point) => coordinate(point.latitude) },
  { header: "Longitude", width: 108, align: "right", value: (point) => coordinate(point.longitude) },
];

function columnWidths(pageWidth: number) {
  const fixed = COLUMNS.reduce((sum, column) => sum + column.width, 0);
  const nameWidth = Math.max(80, pageWidth - MARGIN * 2 - fixed);
  return COLUMNS.map((column) => (column.header === "Name" ? nameWidth : column.width));
}

function drawTableHead(doc: jsPDF, y: number, widths: number[]) {
  let x = MARGIN;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  COLUMNS.forEach((column, index) => {
    const width = widths[index];
    doc.setFillColor(...rgb("#6B5FCF"));
    doc.setDrawColor(...rgb("#5A4FBF"));
    doc.rect(x, y, width, 18, "FD");
    doc.setTextColor(...rgb("#FFFFFF"));
    const label = fit(doc, column.header, width);
    const textX = column.align === "right" ? x + width - 4 - doc.getTextWidth(label) : x + 4;
    doc.text(label, textX, y + 12);
    x += width;
  });
  return y + 18;
}

function drawPoints(doc: jsPDF, points: DepthPdfPoint[], note?: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const bottom = pageHeight - 28;
  const widths = columnWidths(pageWidth);
  let y = 64;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...rgb("#1F2937"));
  doc.text("All points", MARGIN, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...rgb("#6B5FCF"));
  doc.text(`${points.length} point${points.length === 1 ? "" : "s"}`, MARGIN + 78, y);
  y += 10;
  if (note) {
    doc.setFontSize(8);
    doc.setTextColor(...rgb("#B45309"));
    doc.text(fit(doc, note, pageWidth - MARGIN * 2), MARGIN, y + 8);
    y += 14;
  }
  y += 6;
  y = drawTableHead(doc, y, widths);

  points.forEach((point, index) => {
    if (y + 16 > bottom) {
      doc.addPage();
      paintBanner(doc, "All points", "Every station and sample in this view");
      y = drawTableHead(doc, 64, widths);
    }
    let x = MARGIN;
    doc.setFillColor(...(index % 2 === 0 ? rgb("#F8F7FC") : rgb("#FFFFFF")));
    doc.rect(MARGIN, y, pageWidth - MARGIN * 2, 16, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...rgb("#1F2937"));
    COLUMNS.forEach((column, columnIndex) => {
      const width = widths[columnIndex];
      const label = fit(doc, column.value(point, index), width);
      const textX = column.align === "right" ? x + width - 4 - doc.getTextWidth(label) : x + 4;
      doc.text(label, textX, y + 11);
      x += width;
    });
    y += 16;
  });

  if (points.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...rgb("#6B7280"));
    doc.text("No points in this stretch.", MARGIN, y + 18);
  }
}

export async function downloadDepthProfilePdf(input: PdfInput) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const dataUrl = await blobToDataUrl(input.graph);
  const size = await imageSize(dataUrl);

  paintBanner(doc, input.title, input.subtitle);
  const maxW = pageWidth - MARGIN * 2;
  const maxH = pageHeight - GRAPH_TOP - GRAPH_BOTTOM;
  const imageRatio = size.width / Math.max(size.height, 1);
  const slotRatio = maxW / Math.max(maxH, 1);
  const close = imageRatio / slotRatio > 0.92 && imageRatio / slotRatio < 1.08;
  const width = close ? maxW : Math.min(maxW, maxH * imageRatio);
  const height = close ? maxH : Math.min(maxH, maxW / imageRatio);
  const x = MARGIN + (maxW - width) / 2;
  const y = GRAPH_TOP + (maxH - height) / 2;
  doc.addImage(dataUrl, "PNG", x, y, width, height);
  doc.setDrawColor(...rgb("#E6E8EE"));
  doc.setLineWidth(0.6);
  doc.rect(x, y, width, height);

  doc.addPage();
  paintBanner(doc, input.title, input.subtitle);
  drawPoints(doc, input.points, input.note);
  paintPages(doc);
  doc.save(input.fileName);
}
