/** Save a card as a PNG without moving the live layout. HTML is painted from the boxes on screen, and the chart SVG is copied on its own. */

const SVG_NS = "http://www.w3.org/2000/svg";

type Box = { x: number; y: number; w: number; h: number };
type Stop = { color: string; offset: number };
type Gradient = { angle: number; stops: Stop[] };
type Shadow = { x: number; y: number; blur: number; spread: number; color: string };
type TextRun = { x: number; y: number; w: number; h: number; text: string; font: string; color: string; spacing: string };

type DrawNode = {
  kind: "box" | "chart" | "icon";
  box: Box;
  radius: number[];
  background: string;
  gradient: Gradient | null;
  borderColor: string;
  borderWidth: number;
  shadows: Shadow[];
  clip: boolean;
  opacity: number;
  texts: TextRun[];
  xml: string;
  chart: SVGSVGElement | null;
  fontFamily: string;
  children: DrawNode[];
};

type Snapshot = {
  width: number;
  height: number;
  root: DrawNode;
};

let fontsPromise: Promise<string> | null = null;

function exportScale(width: number, height: number) {
  const ratio = 2;
  if (Math.max(width, height) * ratio <= 4096) return ratio;
  return 4096 / Math.max(width, height);
}

function parsePx(value: string) {
  const number = parseFloat(value);
  return Number.isFinite(number) ? number : 0;
}

function isClear(color: string) {
  if (!color || color === "transparent") return true;
  const match = color.match(/rgba?\(([^)]+)\)/i);
  if (!match) return false;
  const parts = match[1].split(/[\s,/]+/).filter(Boolean);
  const alpha = parts.length >= 4 ? parseFloat(parts[3]) : 1;
  return !Number.isNaN(alpha) && alpha <= 0;
}

function splitArgs(input: string) {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of input) {
    if (char === "(") depth += 1;
    if (char === ")") depth = Math.max(0, depth - 1);
    if (char === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else current += char;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function gradientAngle(token: string) {
  const value = token.trim().toLowerCase();
  if (value.endsWith("deg")) return parseFloat(value) || 180;
  if (value === "to right") return 90;
  if (value === "to left") return 270;
  if (value === "to top") return 0;
  if (value === "to bottom") return 180;
  if (value === "to top right" || value === "to right top") return 45;
  if (value === "to bottom right" || value === "to right bottom") return 135;
  if (value === "to bottom left" || value === "to left bottom") return 225;
  if (value === "to top left" || value === "to left top") return 315;
  return null;
}

function parseGradient(value: string): Gradient | null {
  const match = value.match(/linear-gradient\((.*)\)/i);
  if (!match) return null;
  const parts = splitArgs(match[1]);
  if (!parts.length) return null;
  const angle = gradientAngle(parts[0]);
  const stopParts = angle == null ? parts : parts.slice(1);
  if (!stopParts.length) return null;
  const stops = stopParts.map((part) => {
    const found = part.trim().match(/^(.*?)(?:\s+(\d+(?:\.\d+)?%))?$/);
    return {
      color: (found?.[1] || part).trim(),
      offset: found?.[2] ? parseFloat(found[2]) / 100 : -1,
    };
  });
  const missing = stops.filter((stop) => stop.offset < 0).length;
  let seen = 0;
  stops.forEach((stop, index) => {
    if (stop.offset >= 0) return;
    stop.offset = missing === stops.length ? index / Math.max(1, stops.length - 1) : seen / Math.max(1, missing - 1);
    seen += 1;
  });
  return { angle: angle == null ? 180 : angle, stops };
}

function parseShadows(value: string): Shadow[] {
  if (!value || value === "none") return [];
  return splitArgs(value).flatMap((part) => {
    if (/\binset\b/i.test(part)) return [];
    const colorMatch = part.match(/rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}/);
    const color = colorMatch?.[0] || "rgba(0,0,0,0.12)";
    const nums = (part.replace(color, "").match(/-?\d+(?:\.\d+)?px/g) || []).map(parseFloat);
    return [{ x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0, color }];
  });
}

function radiiOf(value: string, width: number, height: number) {
  const cap = Math.min(width, height) / 2;
  const parts = value.split("/")[0].trim().split(/\s+/).filter(Boolean);
  const px = parts.map((part) => {
    if (part.endsWith("%")) return (parseFloat(part) / 100) * Math.min(width, height);
    return parsePx(part);
  });
  const [a = 0, b = a, c = a, d = b] = px;
  return [a, b, c, d].map((radius) => Math.max(0, Math.min(radius, cap > 0 ? cap : radius)));
}

function canvasFont(style: CSSStyleDeclaration, scale: number) {
  const variant = style.fontVariant === "small-caps" ? "small-caps" : "normal";
  const size = parsePx(style.fontSize) * scale;
  return `${style.fontStyle} ${variant} ${style.fontWeight} ${size}px ${style.fontFamily}`;
}

function shownText(raw: string, transform: string) {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  if (transform === "uppercase") return collapsed.toUpperCase();
  if (transform === "lowercase") return collapsed.toLowerCase();
  return collapsed;
}

function textRuns(node: Text, origin: DOMRect): TextRun[] {
  const raw = node.textContent ?? "";
  if (!raw.trim()) return [];
  const parent = node.parentElement;
  if (!parent) return [];
  const style = getComputedStyle(parent);
  const range = document.createRange();
  const runs: TextRun[] = [];
  let start = -1;
  let lineTop: number | null = null;
  const commit = (end: number) => {
    if (start < 0 || end <= start) return;
    range.setStart(node, start);
    range.setEnd(node, end);
    const rect = range.getBoundingClientRect();
    const text = shownText(raw.slice(start, end), style.textTransform);
    if (!text || rect.width < 0.5 || rect.height < 0.5) return;
    runs.push({
      text,
      x: rect.left - origin.left,
      y: rect.top - origin.top,
      w: rect.width,
      h: rect.height,
      font: canvasFont(style, 1),
      color: style.color,
      spacing: style.letterSpacing,
    });
  };
  for (let index = 0; index < raw.length; index++) {
    range.setStart(node, index);
    range.setEnd(node, index + 1);
    const rect = range.getBoundingClientRect();
    if (rect.height < 0.5) continue;
    if (start < 0) start = index;
    if (lineTop != null && rect.top - lineTop > 1) {
      commit(index);
      start = index;
    }
    lineTop = rect.top;
  }
  commit(raw.length);
  return runs;
}

function emptyNode(box: Box): DrawNode {
  return {
    kind: "box",
    box,
    radius: [0, 0, 0, 0],
    background: "transparent",
    gradient: null,
    borderColor: "transparent",
    borderWidth: 0,
    shadows: [],
    clip: false,
    opacity: 1,
    texts: [],
    xml: "",
    chart: null,
    fontFamily: "sans-serif",
    children: [],
  };
}

function relativeBox(rect: DOMRect, origin: DOMRect): Box {
  return { x: rect.left - origin.left, y: rect.top - origin.top, w: rect.width, h: rect.height };
}

function iconXml(svg: SVGSVGElement) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const rect = svg.getBoundingClientRect();
  const color = getComputedStyle(svg).color;
  clone.setAttribute("xmlns", SVG_NS);
  clone.setAttribute("width", String(rect.width));
  clone.setAttribute("height", String(rect.height));
  clone.setAttribute("color", color);
  clone.style.color = color;
  clone.querySelectorAll("[stroke='currentColor']").forEach((shape) => shape.setAttribute("stroke", color));
  clone.querySelectorAll("[fill='currentColor']").forEach((shape) => shape.setAttribute("fill", color));
  clone.removeAttribute("class");
  return new XMLSerializer().serializeToString(clone);
}

function snapshotNode(el: Element, origin: DOMRect): DrawNode | null {
  if (!(el instanceof HTMLElement || el instanceof SVGElement)) return null;
  if (el.dataset.exportIgnore === "true") return null;
  const style = getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return null;
  const rect = el.getBoundingClientRect();
  const node = emptyNode(relativeBox(rect, origin));
  node.opacity = Math.max(0, Math.min(1, parseFloat(style.opacity) || 1));

  if (el instanceof SVGSVGElement && el.dataset.exportChart === "true") {
    const clone = el.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", SVG_NS);
    clone.removeAttribute("class");
    clone.removeAttribute("style");
    if (!clone.getAttribute("viewBox")) clone.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
    node.kind = "chart";
    node.chart = clone;
    node.fontFamily = style.fontFamily || "sans-serif";
    return node;
  }

  if (el instanceof SVGSVGElement) {
    node.kind = "icon";
    node.xml = iconXml(el);
    return node;
  }

  node.radius = radiiOf(style.borderRadius, rect.width, rect.height);
  node.background = style.backgroundColor;
  node.gradient = parseGradient(style.backgroundImage);
  node.borderColor = style.borderTopColor;
  node.borderWidth = parsePx(style.borderTopWidth);
  node.shadows = parseShadows(style.boxShadow);
  node.clip = /hidden|auto|scroll/.test(`${style.overflowX} ${style.overflowY}`);
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) node.texts.push(...textRuns(child as Text, origin));
    else if (child.nodeType === Node.ELEMENT_NODE) {
      const next = snapshotNode(child as Element, origin);
      if (next) node.children.push(next);
    }
  }
  return node;
}

function stretch(node: DrawNode): number {
  let bottom = node.box.y + node.box.h;
  for (const text of node.texts) bottom = Math.max(bottom, text.y + text.h);
  for (const child of node.children) bottom = Math.max(bottom, stretch(child));
  if (bottom > node.box.y + node.box.h + 1) {
    node.box.h = bottom - node.box.y;
    node.clip = false;
  }
  return node.box.y + node.box.h;
}

function snapshot(card: HTMLElement): Snapshot {
  const rect = card.getBoundingClientRect();
  if (!(rect.width > 1) || !(rect.height > 1)) throw new Error("The graph is not ready to download.");
  const root = snapshotNode(card, rect);
  if (!root) throw new Error("The graph is not ready to download.");
  const height = Math.max(rect.height, stretch(root) - root.box.y + 16);
  root.box.h = height;
  root.clip = false;
  return { width: rect.width, height, root };
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Could not read a font."));
    reader.readAsDataURL(blob);
  });
}

async function inlineFontUrls(css: string) {
  let next = css;
  const matches = Array.from(css.matchAll(/url\(\s*(['"]?)([^"')]+)\1\s*\)/g));
  for (const match of matches) {
    const raw = match[2];
    if (!raw || raw.startsWith("data:")) continue;
    try {
      const response = await fetch(new URL(raw, document.baseURI).href);
      if (!response.ok) continue;
      const blob = await response.blob();
      if (blob.size > 2_500_000) continue;
      next = next.split(match[0]).join(`url("${await blobToDataUrl(blob)}")`);
    } catch {
      // A face that cannot be inlined is dropped below.
    }
  }
  return next;
}

async function collectFontCss(fontFamily: string) {
  const wanted = new Set(
    fontFamily
      .split(",")
      .map((part) => part.trim().replace(/^["']|["']$/g, "").toLowerCase())
      .filter(Boolean)
  );
  const css: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of Array.from(rules)) {
      if (rule.type !== CSSRule.FONT_FACE_RULE) continue;
      const face = rule as CSSFontFaceRule;
      const family = face.style.getPropertyValue("font-family").replace(/^["']|["']$/g, "").trim().toLowerCase();
      if (wanted.size > 0 && !wanted.has(family)) continue;
      const inlined = await inlineFontUrls(face.cssText);
      if (/url\(\s*(['"]?)(?!data:)/i.test(inlined)) continue;
      css.push(inlined);
    }
  }
  return css.join("\n");
}

function exportFonts(fontFamily: string) {
  if (!fontsPromise) {
    const pending = collectFontCss(fontFamily).catch(() => "");
    const timed = new Promise<string>((resolve) => window.setTimeout(() => resolve(""), 4000));
    fontsPromise = Promise.race([pending, timed]).then((css) => {
      if (!css) fontsPromise = null;
      return css;
    });
  }
  return fontsPromise;
}

function drawSvg(xml: string, width: number, height: number) {
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width));
      canvas.height = Math.max(1, Math.round(height));
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error("Could not draw the graph."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not draw the graph."));
    };
    image.src = url;
  });
}

function isClean(canvas: HTMLCanvasElement) {
  try {
    canvas.getContext("2d")?.getImageData(0, 0, 1, 1);
    return true;
  } catch {
    return false;
  }
}

async function safeSvg(xml: string, width: number, height: number) {
  try {
    const canvas = await drawSvg(xml, width, height);
    return isClean(canvas) ? canvas : null;
  } catch {
    return null;
  }
}

async function rasterChart(node: DrawNode, scale: number) {
  const chart = node.chart;
  if (!chart) return null;
  const width = Math.max(1, Math.round(node.box.w * scale));
  const height = Math.max(1, Math.round(node.box.h * scale));
  const bare = chart.cloneNode(true) as SVGSVGElement;
  bare.setAttribute("xmlns", SVG_NS);
  bare.setAttribute("width", String(width));
  bare.setAttribute("height", String(height));
  const fontCss = await exportFonts(node.fontFamily);
  if (fontCss) {
    const styled = bare.cloneNode(true) as SVGSVGElement;
    const style = document.createElementNS(SVG_NS, "style");
    style.textContent = `${fontCss}\ntext,tspan{font-family:${node.fontFamily};}`;
    styled.insertBefore(style, styled.firstChild);
    const withFont = await safeSvg(new XMLSerializer().serializeToString(styled), width, height);
    if (withFont) return withFont;
  }
  return safeSvg(new XMLSerializer().serializeToString(bare), width, height);
}

function traceRound(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number[]) {
  const [tl, tr, br, bl] = radius;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.arcTo(x + w, y, x + w, y + h, tr);
  ctx.arcTo(x + w, y + h, x, y + h, br);
  ctx.arcTo(x, y + h, x, y, bl);
  ctx.arcTo(x, y, x + w, y, tl);
  ctx.closePath();
}

function gradientFill(ctx: CanvasRenderingContext2D, gradient: Gradient, x: number, y: number, w: number, h: number) {
  const rad = (gradient.angle * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const half = (Math.abs(dx) * w) / 2 + (Math.abs(dy) * h) / 2;
  const paint = ctx.createLinearGradient(x + w / 2 - dx * half, y + h / 2 - dy * half, x + w / 2 + dx * half, y + h / 2 + dy * half);
  gradient.stops.forEach((stop) => paint.addColorStop(Math.max(0, Math.min(1, stop.offset)), stop.color));
  return paint;
}

function paint(ctx: CanvasRenderingContext2D, node: DrawNode, scale: number, images: Map<DrawNode, HTMLCanvasElement | null>) {
  const x = node.box.x * scale;
  const y = node.box.y * scale;
  const w = node.box.w * scale;
  const h = node.box.h * scale;
  ctx.save();
  ctx.globalAlpha *= node.opacity;
  if (node.kind === "chart" || node.kind === "icon") {
    const image = images.get(node);
    if (image && w > 0.5 && h > 0.5) ctx.drawImage(image, x, y, w, h);
    ctx.restore();
    return;
  }
  if (w > 0.5 && h > 0.5) {
    const radius = node.radius.map((value) => value * scale);
    node.shadows.forEach((shadow) => {
      if (shadow.spread > 0 && shadow.blur === 0) {
        ctx.save();
        ctx.strokeStyle = shadow.color;
        ctx.lineWidth = shadow.spread * 2 * scale;
        traceRound(ctx, x, y, w, h, radius);
        ctx.stroke();
        ctx.restore();
        return;
      }
      ctx.save();
      ctx.shadowColor = shadow.color;
      ctx.shadowBlur = shadow.blur * scale;
      ctx.shadowOffsetX = shadow.x * scale;
      ctx.shadowOffsetY = shadow.y * scale;
      ctx.fillStyle = isClear(node.background) ? "#ffffff" : node.background;
      traceRound(ctx, x, y, w, h, radius);
      ctx.fill();
      ctx.restore();
    });
    if (!isClear(node.background)) {
      ctx.fillStyle = node.background;
      traceRound(ctx, x, y, w, h, radius);
      ctx.fill();
    }
    if (node.gradient && node.gradient.stops.length) {
      ctx.fillStyle = gradientFill(ctx, node.gradient, x, y, w, h);
      traceRound(ctx, x, y, w, h, radius);
      ctx.fill();
    }
    if (node.borderWidth > 0 && !isClear(node.borderColor)) {
      const width = node.borderWidth * scale;
      ctx.strokeStyle = node.borderColor;
      ctx.lineWidth = width;
      traceRound(ctx, x + width / 2, y + width / 2, Math.max(0, w - width), Math.max(0, h - width), radius);
      ctx.stroke();
    }
    if (node.clip) {
      traceRound(ctx, x, y, w, h, radius);
      ctx.clip();
    }
  }
  node.texts.forEach((run) => {
    ctx.save();
    ctx.font = run.font.replace(/(\d+(?:\.\d+)?)px/, (_, size: string) => `${parseFloat(size) * scale}px`);
    ctx.fillStyle = run.color;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const typed = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if (run.spacing && run.spacing !== "normal" && run.spacing.endsWith("px")) typed.letterSpacing = `${parseFloat(run.spacing) * scale}px`;
    ctx.fillText(run.text, run.x * scale, (run.y + run.h / 2) * scale);
    ctx.restore();
  });
  node.children.forEach((child) => paint(ctx, child, scale, images));
  ctx.restore();
}

async function collectImages(node: DrawNode, scale: number, images: Map<DrawNode, HTMLCanvasElement | null>) {
  if (node.kind === "chart") {
    images.set(node, await rasterChart(node, scale));
    return;
  }
  if (node.kind === "icon") {
    images.set(node, await safeSvg(node.xml, Math.max(1, node.box.w * scale), Math.max(1, node.box.h * scale)));
    return;
  }
  for (const child of node.children) await collectImages(child, scale, images);
}

async function render(snap: Snapshot) {
  const scale = exportScale(snap.width, snap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(snap.width * scale));
  canvas.height = Math.max(1, Math.round(snap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not draw the graph.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  const images = new Map<DrawNode, HTMLCanvasElement | null>();
  await collectImages(snap.root, scale, images);
  paint(context, snap.root, scale, images);
  return canvas;
}

function canvasBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) reject(new Error("Could not download the graph."));
        else resolve(blob);
      }, "image/png");
    } catch {
      reject(new Error("Could not download the graph."));
    }
  });
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  link.style.position = "fixed";
  link.style.left = "-9999px";
  link.style.top = "0";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function cardToPngBlob(card: HTMLElement) {
  const snap = snapshot(card);
  return render(snap).then(canvasBlob);
}

export function downloadCardPng(card: HTMLElement, fileName: string) {
  return cardToPngBlob(card).then((blob) => saveBlob(blob, fileName));
}
