import { products } from "./catalog.ts";
import type { Aesthetic, ColorFamily, Product } from "./types.ts";

export interface VisualAttributes {
  /** Dominant colours, strongest first. */
  palette: { hex: string; weight: number }[];
  aesthetics: Aesthetic[];
  /** Catalog tags or types seen in the picture. Empty when only colour is known. */
  subjects: string[];
  summary: string;
}

export interface VisualMatch {
  product: Product;
  color: string;
  score: number;
  reason: string;
}

type Lab = [number, number, number];

export function hexToLab(hex: string): Lab {
  const n = Number.parseInt(hex.slice(1), 16);
  return rgbToLab((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

/** sRGB to OKLab. */
export function rgbToLab(r: number, g: number, b: number): Lab {
  const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const distance = (a: Lab, b: Lab) => Math.hypot((a[0] - b[0]) * 0.8, (a[1] - b[1]) * 2.4, (a[2] - b[2]) * 2.4);

const FAMILY_ANCHORS: [ColorFamily, string][] = [
  ["black", "#1f1f21"], ["white", "#f3f2ef"], ["grey", "#8d8e92"], ["beige", "#d9c8ab"], ["brown", "#7a5236"],
  ["red", "#a83232"], ["orange", "#d07a45"], ["yellow", "#e2be4c"], ["green", "#4f7a5a"], ["blue", "#3b5b94"],
  ["purple", "#8a72d8"], ["pink", "#e2a9ae"],
];
export const colorFamilyOf = (hex: string): ColorFamily => {
  const lab = hexToLab(hex);
  return FAMILY_ANCHORS.reduce((best, f) => (distance(lab, hexToLab(f[1])) < distance(lab, hexToLab(best[1])) ? f : best))[0];
};

/**
 * Reads the dominant colours from raw RGBA pixels with a small k-means.
 * Runs in the browser, so an uploaded picture does not have to leave it.
 */
export function extractPalette(data: Uint8ClampedArray | Uint8Array, k = 5): { hex: string; weight: number }[] {
  const points: { lab: Lab; rgb: [number, number, number] }[] = [];
  const step = Math.max(4, Math.floor(data.length / 4 / 3000) * 4);
  for (let i = 0; i + 3 < data.length; i += step) {
    if (data[i + 3] < 128) continue;
    points.push({ lab: rgbToLab(data[i], data[i + 1], data[i + 2]), rgb: [data[i], data[i + 1], data[i + 2]] });
  }
  if (!points.length) return [];
  const centres: Lab[] = [points[0].lab];
  while (centres.length < Math.min(k, points.length)) {
    centres.push(points.reduce((far, p) => {
      const d = Math.min(...centres.map((c) => distance(c, p.lab)));
      return d > far.d ? { d, lab: p.lab } : far;
    }, { d: -1, lab: points[0].lab }).lab);
  }
  let groups: number[] = [];
  for (let round = 0; round < 8; round += 1) {
    groups = points.map((p) => centres.reduce((b, c, i) => (distance(c, p.lab) < distance(centres[b], p.lab) ? i : b), 0));
    centres.forEach((_, i) => {
      const mine = points.filter((__, j) => groups[j] === i);
      if (mine.length) centres[i] = [0, 1, 2].map((ch) => mine.reduce((s, p) => s + p.lab[ch], 0) / mine.length) as Lab;
    });
  }
  return centres
    .map((_, i) => {
      const mine = points.filter((__, j) => groups[j] === i);
      const avg = [0, 1, 2].map((ch) => Math.round(mine.reduce((s, p) => s + p.rgb[ch], 0) / Math.max(1, mine.length)));
      return { hex: `#${avg.map((v) => v.toString(16).padStart(2, "0")).join("")}`, weight: mine.length / points.length };
    })
    .filter((c) => c.weight > 0.03)
    .sort((a, b) => b.weight - a.weight);
}

/** Colour-only reading used when no vision model is configured. */
export function describePalette(palette: { hex: string; weight: number }[]): VisualAttributes {
  const labs = palette.map((c) => ({ lab: hexToLab(c.hex), weight: c.weight }));
  const total = labs.reduce((s, c) => s + c.weight, 0) || 1;
  const chroma = labs.reduce((s, c) => s + Math.hypot(c.lab[1], c.lab[2]) * c.weight, 0) / total;
  const warmth = labs.reduce((s, c) => s + (c.lab[1] + c.lab[2]) * c.weight, 0) / total;
  const light = labs.reduce((s, c) => s + c.lab[0] * c.weight, 0) / total;
  const aesthetics: Aesthetic[] = [];
  if (chroma > 0.1) aesthetics.push("bold");
  if (warmth > 0.035) aesthetics.push("warm", "natural");
  if (chroma < 0.045) aesthetics.push("minimal");
  if (light < 0.45) aesthetics.push("technical");
  if (!aesthetics.length) aesthetics.push("classic");
  const families = [...new Set(palette.slice(0, 3).map((c) => colorFamilyOf(c.hex)))];
  const tone = light > 0.72 ? "light" : light < 0.45 ? "dark" : "mid-toned";
  return {
    palette,
    aesthetics,
    subjects: [],
    summary: `A ${tone}, ${chroma > 0.1 ? "vivid" : chroma < 0.045 ? "muted" : "softly coloured"} picture led by ${families.join(" and ")}.`,
  };
}

export function matchVisual(attrs: VisualAttributes, limit = 8): VisualMatch[] {
  const palette = attrs.palette.map((c) => ({ lab: hexToLab(c.hex), weight: c.weight, hex: c.hex }));
  const matches = products.map((product) => {
    const best = product.colors
      .map((color) => {
        const lab = hexToLab(color.hex);
        const near = palette
          .map((p) => ({ v: Math.max(0, 1 - distance(lab, p.lab) / 0.28) * (0.55 + Math.min(0.45, p.weight)), hex: p.hex }))
          .sort((a, b) => b.v - a.v)[0] ?? { v: 0, hex: "" };
        // A saturated match says more than two neutrals agreeing.
        return { color, value: near.v * (0.75 + Math.min(0.5, Math.hypot(lab[1], lab[2]) * 4)) };
      })
      .sort((a, b) => b.value - a.value)[0];
    const subject = attrs.subjects.find((s) => product.type === s || product.tags.includes(s));
    const isType = attrs.subjects.includes(product.type);
    const aesthetic = attrs.aesthetics.find((a) => product.aesthetics.includes(a));
    const score = best.value * 6 + (isType ? 9 : subject ? 4 : 0) + (aesthetic ? 1.6 : 0) + product.rating * 0.1;
    const colorWords = `${best.color.name.toLowerCase()} tone`;
    const reason = isType
      ? `Same kind of piece${best.value > 0.4 ? `, close in ${colorWords}` : ""}`
      : subject
        ? `Belongs in a ${subject} scene${best.value > 0.4 ? `, with a ${colorWords}` : ""}`
        : best.value > 0.35
          ? `Its ${colorWords} is in your picture`
          : aesthetic ? `Shares the ${aesthetic} mood` : "A neutral that sits well here";
    return { product, color: best.color.image, score, reason };
  });
  const perType = new Map<string, number>();
  return matches
    .sort((a, b) => b.score - a.score)
    .filter((m) => {
      const n = perType.get(m.product.type) ?? 0;
      perType.set(m.product.type, n + 1);
      return n < 2;
    })
    .slice(0, limit);
}

export interface InspirationSample extends VisualAttributes {
  id: string;
  name: string;
  image: string;
  alt: string;
}

/** Attributes for the samples are written by hand and labelled that way in the interface. */
export const inspirationSamples: InspirationSample[] = [
  { id: "desk-evening", name: "Desk after hours", image: "/images/scenes/desk-evening.webp", alt: "A laptop on a wooden desk under a warm bulb", palette: [{ hex: "#6b3f22", weight: 0.4 }, { hex: "#2b2f33", weight: 0.35 }, { hex: "#d99a52", weight: 0.15 }], aesthetics: ["warm", "technical"], subjects: ["desk", "lamp", "work"], summary: "A working desk at night: dark tech, walnut wood and one warm bulb." },
  { id: "rail", name: "The neutral rail", image: "/images/scenes/rail.webp", alt: "Neutral clothes hanging from a branch rail", palette: [{ hex: "#eadfd3", weight: 0.5 }, { hex: "#f4f1ec", weight: 0.25 }, { hex: "#7a4a35", weight: 0.12 }], aesthetics: ["natural", "minimal"], subjects: ["casual", "layer", "poncho"], summary: "Soft whites, oat knits and a few rust layers on a simple rail." },
  { id: "green-room", name: "Sunlit living room", image: "/images/scenes/living-sun.webp", alt: "A bright living room with plants and a tan leather sofa", palette: [{ hex: "#d8cbb8", weight: 0.45 }, { hex: "#8a5a38", weight: 0.2 }, { hex: "#4a5d3f", weight: 0.15 }], aesthetics: ["warm", "natural"], subjects: ["living room", "plant", "sofa"], summary: "A daylight room with leafy plants, tan leather and pale walls." },
  { id: "shore", name: "Shoreline shades", image: "/images/scenes/sunglasses-shore.webp", alt: "Clear-framed sunglasses beside the sea", palette: [{ hex: "#c79f85", weight: 0.4 }, { hex: "#6d8494", weight: 0.3 }, { hex: "#8a4a35", weight: 0.12 }], aesthetics: ["classic", "warm"], subjects: ["sunglasses", "beach", "travel"], summary: "Beach light, sand tones and round frames beside blue water." },
  { id: "ritual", name: "Morning ritual", image: "/images/scenes/serum-leaf.webp", alt: "A dropper bottle on wood with eucalyptus", palette: [{ hex: "#e6e6e4", weight: 0.45 }, { hex: "#b98552", weight: 0.25 }, { hex: "#5f6f52", weight: 0.15 }], aesthetics: ["natural", "minimal"], subjects: ["skincare", "serum", "self care"], summary: "Clean linen, pale wood, a glass dropper and eucalyptus." },
  { id: "teal-bag", name: "One bold bag", image: "/images/scenes/teal-bag.webp", alt: "A teal leather handbag beside a plant", palette: [{ hex: "#15707a", weight: 0.4 }, { hex: "#f2f2f2", weight: 0.3 }, { hex: "#2c3a33", weight: 0.2 }], aesthetics: ["bold", "classic"], subjects: ["handbag", "leather", "bag"], summary: "A structured leather bag in saturated teal, with dark leaves around it." },
];
