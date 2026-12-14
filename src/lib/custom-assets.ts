import type {
  BuiltInDeckId,
  CustomDeckId,
  CustomThemeId,
  DeckDefinition,
  ThemePreset,
} from "@/types/tarot";
import { TAROT_CARDS } from "@/data/tarot-cards";
import { readZipEntries } from "@/lib/zip-reader";

export interface CustomDeckManifestInput {
  name?: string;
  nameZh?: string;
  nameEn?: string;
  nameJa?: string;
  subtitle?: string;
  description?: string;
  frameStyle?: "classic-gold" | "art-nouveau";
  fallbackDeckId?: BuiltInDeckId;
}

export interface DeckImportProgress {
  phase: "reading" | "matching" | "processing" | "saving";
  current: number;
  total: number;
  currentFile?: string;
}

export interface DeckImportSummary {
  deck: DeckDefinition;
  matchedCount: number;
  hasCustomBack: boolean;
  unmatchedFiles: string[];
}

export interface CustomClothInput {
  name: string;
  tagline?: string;
  file: File | Blob;
  isLight: boolean;
  accentPreset: "gold" | "emerald" | "amethyst" | "rose" | "silver";
  overlayOpacity?: number; // 10..80, default 40
}

interface StoredCustomDeckRecord {
  id: CustomDeckId;
  nameZh: string;
  nameEn: string;
  nameJa?: string;
  subtitle: string;
  description: string;
  frameStyle: "classic-gold" | "art-nouveau";
  fallbackDeckId: BuiltInDeckId;
  aspectClass: string;
  aspectRatio: number;
  availableSlugs: string[];
  hasCustomBack: boolean;
  createdAt: string;
  cards: Record<string, Blob>;
  thumbs: Record<string, Blob>;
  backBlob?: Blob;
  backThumbBlob?: Blob;
}

interface StoredCustomClothRecord {
  id: CustomThemeId;
  name: string;
  tagline: string;
  isLight: boolean;
  accentPreset: CustomClothInput["accentPreset"];
  overlayOpacity: number;
  createdAt: string;
  imageBlob: Blob;
}

interface CachedDeckEntry {
  recordKey: string;
  definition: DeckDefinition;
  cardUrls: Map<string, string>;
  thumbUrls: Map<string, string>;
  backUrl: string | null;
  backThumbUrl: string | null;
  ownedUrls: string[];
}

interface CachedClothEntry {
  recordKey: string;
  createdAt: string;
  preset: ThemePreset;
  imageUrl: string;
}

const DB_NAME = "uranai_custom_assets_v1";
const DB_VERSION = 1;
const STORE_DECKS = "decks";
const STORE_CLOTHS = "cloths";

const IMAGE_EXTENSIONS = new Set([
  "webp",
  "png",
  "jpg",
  "jpeg",
  "avif",
  "gif",
  "bmp",
]);

// Static Tailwind aspect utility presets so Tailwind's compiler always includes every class
const ASPECT_CLASS_PRESETS: ReadonlyArray<{
  ratio: number;
  aspectClass: string;
}> = [
  { ratio: 1 / 2, aspectClass: "aspect-[1/2]" },
  { ratio: 6 / 11, aspectClass: "aspect-[6/11]" },
  { ratio: 7 / 12, aspectClass: "aspect-[7/12]" },
  { ratio: 5 / 8, aspectClass: "aspect-[5/8]" },
  { ratio: 848 / 1264, aspectClass: "aspect-[848/1264]" },
  { ratio: 3 / 4, aspectClass: "aspect-[3/4]" },
  { ratio: 4 / 5, aspectClass: "aspect-[4/5]" },
  { ratio: 1, aspectClass: "aspect-square" },
];

// Canonical 78-card lookup maps
const SLUGS_BY_INDEX = new Map<number, string>();
const VALID_SLUGS = new Set<string>();
const SLUG_BY_NORMALIZED_NAME = new Map<string, string>();
const INDEX_BY_SLUG = new Map<string, number>();

for (const card of TAROT_CARDS) {
  SLUGS_BY_INDEX.set(card.index, card.slug);
  VALID_SLUGS.add(card.slug);
  INDEX_BY_SLUG.set(card.slug, card.index);

  const withoutNum = card.slug.replace(/^\d+-/, "");
  SLUG_BY_NORMALIZED_NAME.set(card.slug, card.slug);
  SLUG_BY_NORMALIZED_NAME.set(withoutNum, card.slug);

  if (withoutNum.startsWith("the-")) {
    SLUG_BY_NORMALIZED_NAME.set(withoutNum.slice(4), card.slug);
  }

  const enNorm = card.nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (enNorm) {
    SLUG_BY_NORMALIZED_NAME.set(enNorm, card.slug);
    if (enNorm.startsWith("the-")) {
      SLUG_BY_NORMALIZED_NAME.set(enNorm.slice(4), card.slug);
    }
  }
}

// Synchronous in-memory ObjectURL caches
const deckCache = new Map<string, CachedDeckEntry>();
const clothCache = new Map<string, CachedClothEntry>();
const listeners = new Set<() => void>();

let dbPromise: Promise<IDBDatabase> | null = null;
let hydrationInFlight: Promise<void> | null = null;
let hasHydratedOnce = false;

function isBrowserWithIdb(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof indexedDB !== "undefined" &&
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function"
  );
}

function notifySubscribers(): void {
  for (const listener of Array.from(listeners)) {
    try {
      listener();
    } catch {
      // Isolate subscriber errors so other listeners still update
    }
  }
}

function openDatabase(): Promise<IDBDatabase> {
  if (!isBrowserWithIdb()) {
    return Promise.reject(
      new Error("IndexedDB is not available in this environment.")
    );
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DECKS)) {
        db.createObjectStore(STORE_DECKS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_CLOTHS)) {
        db.createObjectStore(STORE_CLOTHS, { keyPath: "id" });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onclose = () => {
        dbPromise = null;
      };
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(
        request.error ?? new Error("Failed to open custom assets database.")
      );
    };
  });

  return dbPromise;
}

function idbGetAll<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () =>
      reject(req.error ?? new Error(`Failed to read ${storeName}.`));
  });
}

function idbPut<T>(
  db: IDBDatabase,
  storeName: string,
  value: T
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error(`Failed to save to ${storeName}.`));
    tx.onabort = () =>
      reject(tx.error ?? new Error(`Transaction aborted on ${storeName}.`));
  });
}

function idbDelete(
  db: IDBDatabase,
  storeName: string,
  key: string
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error(`Failed to delete from ${storeName}.`));
    tx.onabort = () =>
      reject(tx.error ?? new Error(`Delete aborted on ${storeName}.`));
  });
}

function revokeDeckUrls(entry: CachedDeckEntry | undefined): void {
  if (!entry) return;
  for (const url of entry.ownedUrls) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore already revoked URLs
    }
  }
}

function revokeClothUrls(entry: CachedClothEntry | undefined): void {
  if (!entry) return;
  try {
    URL.revokeObjectURL(entry.imageUrl);
  } catch {
    // Ignore already revoked URLs
  }
}

function detectAspectClass(aspectRatio: number): string {
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    return "aspect-[7/12]";
  }
  let best = ASPECT_CLASS_PRESETS[2]; // 7/12 default
  let minDiff = Number.POSITIVE_INFINITY;
  for (const preset of ASPECT_CLASS_PRESETS) {
    const diff = Math.abs(preset.ratio - aspectRatio);
    if (diff < minDiff) {
      minDiff = diff;
      best = preset;
    }
  }
  return best.aspectClass;
}

function createUniqueSuffix(): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${rand}`;
}

function guessMimeType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  switch (ext) {
    case "webp":
      return "image/webp";
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "avif":
      return "image/avif";
    case "gif":
      return "image/gif";
    case "bmp":
      return "image/bmp";
    default:
      return "application/octet-stream";
  }
}

function decodeImageElement(blob: Blob): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const tempUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (width <= 0 || height <= 0) {
        URL.revokeObjectURL(tempUrl);
        reject(new Error("Decoded image has zero dimensions."));
        return;
      }
      resolve({
        source: img,
        width,
        height,
        cleanup: () => {
          URL.revokeObjectURL(tempUrl);
        },
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      reject(new Error("Failed to decode image file."));
    };
    img.src = tempUrl;
  });
}

async function decodeImageSource(blob: Blob): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob);
      if (bitmap.width > 0 && bitmap.height > 0) {
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => {
            try {
              bitmap.close();
            } catch {
              // Ignore close errors
            }
          },
        };
      }
      bitmap.close();
    } catch {
      // Fall back to HTMLImageElement decoding
    }
  }
  return decodeImageElement(blob);
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

async function renderScaledWebp(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  maxHeight: number,
  quality: number,
  fallbackBlob: Blob
): Promise<{ blob: Blob; width: number; height: number }> {
  if (typeof document === "undefined") {
    return { blob: fallbackBlob, width: srcWidth, height: srcHeight };
  }

  const scale = Math.min(1, maxWidth / srcWidth, maxHeight / srcHeight);
  const dstWidth = Math.max(1, Math.round(srcWidth * scale));
  const dstHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = dstWidth;
  canvas.height = dstHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { blob: fallbackBlob, width: dstWidth, height: dstHeight };
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, dstWidth, dstHeight);

  let outBlob = await canvasToBlob(canvas, "image/webp", quality);
  if (!outBlob || outBlob.size === 0) {
    outBlob = await canvasToBlob(canvas, "image/jpeg", quality);
  }
  if (!outBlob || outBlob.size === 0) {
    outBlob = await canvasToBlob(canvas, "image/png", 0.92);
  }

  // Release backing canvas buffer promptly for mobile Safari / low-RAM devices
  canvas.width = 0;
  canvas.height = 0;

  return {
    blob: outBlob && outBlob.size > 0 ? outBlob : fallbackBlob,
    width: dstWidth,
    height: dstHeight,
  };
}

async function transcodeCardPair(
  inputBlob: Blob,
  isBack: boolean
): Promise<{
  fullBlob: Blob;
  thumbBlob: Blob;
  width: number;
  height: number;
}> {
  const decoded = await decodeImageSource(inputBlob);
  try {
    const full = await renderScaledWebp(
      decoded.source,
      decoded.width,
      decoded.height,
      900,
      1575,
      0.86,
      inputBlob
    );
    const thumb = await renderScaledWebp(
      decoded.source,
      decoded.width,
      decoded.height,
      isBack ? 260 : 360,
      isBack ? 460 : 640,
      0.8,
      full.blob
    );
    return {
      fullBlob: full.blob,
      thumbBlob: thumb.blob,
      width: decoded.width,
      height: decoded.height,
    };
  } finally {
    decoded.cleanup();
  }
}

async function transcodeClothImage(inputBlob: Blob): Promise<Blob> {
  const decoded = await decodeImageSource(inputBlob);
  try {
    const result = await renderScaledWebp(
      decoded.source,
      decoded.width,
      decoded.height,
      1920,
      1200,
      0.86,
      inputBlob
    );
    return result.blob;
  } finally {
    decoded.cleanup();
  }
}

interface AccentPalette {
  accent: string;
  accentStrong: string;
  accentSoft: string;
  borderAccent: string;
  clothGlow: string;
  particleColor: string;
  particleSecondary: string;
  particleStyle: ThemePreset["particleStyle"];
  cardEdgeColor: string;
  foilGradient: string;
  swatchPrimary: string;
  swatchSecondary: string;
}

function getClothAccentPalette(
  preset: CustomClothInput["accentPreset"],
  isLight: boolean
): AccentPalette {
  if (isLight) {
    switch (preset) {
      case "emerald":
        return {
          accent: "#147a63",
          accentStrong: "#0d5c4a",
          accentSoft: "rgba(20, 122, 99, 0.14)",
          borderAccent: "rgba(20, 122, 99, 0.38)",
          clothGlow: "rgba(20, 122, 99, 0.14)",
          particleColor: "#2e8f77",
          particleSecondary: "#c4a35a",
          particleStyle: "linen-motes",
          cardEdgeColor: "#247d67",
          foilGradient:
            "linear-gradient(135deg, #136854 0%, #52b89d 42%, #1d7e66 74%, #a8dfcf 100%)",
          swatchPrimary: "#147a63",
          swatchSecondary: "#3ea68c",
        };
      case "amethyst":
        return {
          accent: "#6d42b8",
          accentStrong: "#512c94",
          accentSoft: "rgba(109, 66, 184, 0.14)",
          borderAccent: "rgba(109, 66, 184, 0.36)",
          clothGlow: "rgba(109, 66, 184, 0.14)",
          particleColor: "#805ad5",
          particleSecondary: "#b794f4",
          particleStyle: "linen-motes",
          cardEdgeColor: "#7548bf",
          foilGradient:
            "linear-gradient(135deg, #5b34a3 0%, #a78bfa 42%, #6d42b8 74%, #ddd6fe 100%)",
          swatchPrimary: "#6d42b8",
          swatchSecondary: "#9f7aea",
        };
      case "rose":
        return {
          accent: "#b54266",
          accentStrong: "#8f2c4c",
          accentSoft: "rgba(181, 66, 102, 0.14)",
          borderAccent: "rgba(181, 66, 102, 0.38)",
          clothGlow: "rgba(181, 66, 102, 0.14)",
          particleColor: "#c85b7c",
          particleSecondary: "#e6a8b8",
          particleStyle: "linen-motes",
          cardEdgeColor: "#b54a6b",
          foilGradient:
            "linear-gradient(135deg, #983353 0%, #e48fa8 42%, #b54266 74%, #f5c6d4 100%)",
          swatchPrimary: "#b54266",
          swatchSecondary: "#df809d",
        };
      case "silver":
        return {
          accent: "#4a5d75",
          accentStrong: "#324257",
          accentSoft: "rgba(74, 93, 117, 0.14)",
          borderAccent: "rgba(74, 93, 117, 0.36)",
          clothGlow: "rgba(74, 93, 117, 0.13)",
          particleColor: "#64748b",
          particleSecondary: "#94a3b8",
          particleStyle: "linen-motes",
          cardEdgeColor: "#5b6d85",
          foilGradient:
            "linear-gradient(135deg, #475569 0%, #94a3b8 42%, #64748b 74%, #cbd5e1 100%)",
          swatchPrimary: "#4a5d75",
          swatchSecondary: "#8a9cb3",
        };
      case "gold":
      default:
        return {
          accent: "#9e6f2c",
          accentStrong: "#7d5218",
          accentSoft: "rgba(158, 111, 44, 0.14)",
          borderAccent: "rgba(158, 111, 44, 0.38)",
          clothGlow: "rgba(181, 134, 62, 0.15)",
          particleColor: "#b5863e",
          particleSecondary: "#d4b685",
          particleStyle: "linen-motes",
          cardEdgeColor: "#a67a36",
          foilGradient:
            "linear-gradient(135deg, #8b5e20 0%, #d4ab62 42%, #9e6f2c 74%, #e8cc93 100%)",
          swatchPrimary: "#9e6f2c",
          swatchSecondary: "#cfa45b",
        };
    }
  }

  switch (preset) {
    case "emerald":
      return {
        accent: "#4ec99b",
        accentStrong: "#8ef0c9",
        accentSoft: "rgba(78, 201, 155, 0.17)",
        borderAccent: "rgba(78, 201, 155, 0.42)",
        clothGlow: "rgba(61, 184, 140, 0.18)",
        particleColor: "#78e0b8",
        particleSecondary: "#e8cc7c",
        particleStyle: "firefly",
        cardEdgeColor: "#48b68c",
        foilGradient:
          "linear-gradient(135deg, #2b8a68 0%, #86e6c0 40%, #4ec99b 70%, #f0da95 100%)",
        swatchPrimary: "#4ec99b",
        swatchSecondary: "#e8cc7c",
      };
    case "amethyst":
      return {
        accent: "#b292ff",
        accentStrong: "#d8c4ff",
        accentSoft: "rgba(178, 146, 255, 0.18)",
        borderAccent: "rgba(178, 146, 255, 0.42)",
        clothGlow: "rgba(139, 92, 246, 0.22)",
        particleColor: "#c4b5fd",
        particleSecondary: "#7ee8fa",
        particleStyle: "aurora",
        cardEdgeColor: "#9f85f7",
        foilGradient:
          "linear-gradient(135deg, #7c5dfa 0%, #c4b5fd 40%, #8b5cf6 70%, #99f6e4 100%)",
        swatchPrimary: "#b292ff",
        swatchSecondary: "#7ee8fa",
      };
    case "rose":
      return {
        accent: "#e592a9",
        accentStrong: "#f8cad7",
        accentSoft: "rgba(229, 146, 169, 0.18)",
        borderAccent: "rgba(229, 146, 169, 0.42)",
        clothGlow: "rgba(229, 146, 169, 0.18)",
        particleColor: "#f3b3c4",
        particleSecondary: "#f2d694",
        particleStyle: "stardust",
        cardEdgeColor: "#d9829b",
        foilGradient:
          "linear-gradient(135deg, #b85c78 0%, #f7c5d3 40%, #e592a9 70%, #fae4b2 100%)",
        swatchPrimary: "#e592a9",
        swatchSecondary: "#f2d694",
      };
    case "silver":
      return {
        accent: "#c5d2e3",
        accentStrong: "#edf3fa",
        accentSoft: "rgba(197, 210, 227, 0.16)",
        borderAccent: "rgba(197, 210, 227, 0.4)",
        clothGlow: "rgba(186, 204, 228, 0.16)",
        particleColor: "#dbe4f0",
        particleSecondary: "#93b4dc",
        particleStyle: "ink-mist",
        cardEdgeColor: "#b4c3d6",
        foilGradient:
          "linear-gradient(135deg, #8695a8 0%, #eef4fc 40%, #b8c6d8 70%, #ffffff 100%)",
        swatchPrimary: "#c5d2e3",
        swatchSecondary: "#93b4dc",
      };
    case "gold":
    default:
      return {
        accent: "#d8b44c",
        accentStrong: "#f4da88",
        accentSoft: "rgba(216, 180, 76, 0.17)",
        borderAccent: "rgba(216, 180, 76, 0.42)",
        clothGlow: "rgba(212, 175, 55, 0.17)",
        particleColor: "#e8cb72",
        particleSecondary: "#b8a0e6",
        particleStyle: "stardust",
        cardEdgeColor: "#c9a242",
        foilGradient:
          "linear-gradient(135deg, #b88a28 0%, #f5df94 38%, #c99b32 68%, #fae8a8 100%)",
        swatchPrimary: "#d8b44c",
        swatchSecondary: "#f4da88",
      };
  }
}

function buildThemePresetFromRecord(
  record: StoredCustomClothRecord,
  imageUrl: string
): ThemePreset {
  const palette = getClothAccentPalette(record.accentPreset, record.isLight);
  const clampedOpacity = Math.max(
    0,
    Math.min(85, Math.round(record.overlayOpacity))
  );

  const cssVars: Record<string, string> = record.isLight
    ? {
        "--bg-base": "#f4efe5",
        "--bg-surface": "#fbf7ef",
        "--bg-elevated": "#efe6d7",
        "--bg-glass": "rgba(251, 247, 239, 0.84)",
        "--text-primary": "#261e16",
        "--text-secondary": "#564737",
        "--text-muted": "#82715e",
        "--accent": palette.accent,
        "--accent-strong": palette.accentStrong,
        "--accent-soft": palette.accentSoft,
        "--border-subtle": "rgba(38, 30, 22, 0.11)",
        "--border-accent": palette.borderAccent,
        "--cloth-gradient":
          "radial-gradient(ellipse at 50% 24%, #faf5ea 0%, #efe6d5 58%, #e4d7c1 100%)",
        "--cloth-glow": palette.clothGlow,
      }
    : {
        "--bg-base": "#090a10",
        "--bg-surface": "#12131d",
        "--bg-elevated": "#1a1c2b",
        "--bg-glass": "rgba(15, 16, 26, 0.78)",
        "--text-primary": "#f5f0e6",
        "--text-secondary": "#cbc3b4",
        "--text-muted": "#8f887c",
        "--accent": palette.accent,
        "--accent-strong": palette.accentStrong,
        "--accent-soft": palette.accentSoft,
        "--border-subtle": "rgba(245, 240, 230, 0.11)",
        "--border-accent": palette.borderAccent,
        "--cloth-gradient":
          "radial-gradient(ellipse at 50% 24%, #1d1c2e 0%, #10111c 54%, #07080d 100%)",
        "--cloth-glow": palette.clothGlow,
      };

  const swatches: [string, string, string, string] = record.isLight
    ? ["#f4efe5", "#e5d9c5", palette.swatchPrimary, "#261e16"]
    : ["#090a10", "#1a1c2b", palette.swatchPrimary, palette.swatchSecondary];

  return {
    id: record.id,
    nameZh: record.name,
    nameEn: record.name,
    clothNameZh: record.name,
    tagline:
      record.tagline ||
      (record.isLight
        ? "本地上传自定义浅色占卜桌布"
        : "本地上传自定义暗夜占卜桌布"),
    isLight: record.isLight,
    swatches,
    cssVars,
    particleColor: palette.particleColor,
    particleSecondary: palette.particleSecondary,
    particleStyle: palette.particleStyle,
    cardEdgeColor: palette.cardEdgeColor,
    foilGradient: palette.foilGradient,
    isCustom: true,
    customBackgroundImage: imageUrl,
    customOverlayOpacity: clampedOpacity,
  };
}

function buildCachedDeckEntry(record: StoredCustomDeckRecord): CachedDeckEntry {
  const ownedUrls: string[] = [];
  const cardUrls = new Map<string, string>();
  const thumbUrls = new Map<string, string>();

  for (const [slug, blob] of Object.entries(record.cards)) {
    if (blob instanceof Blob) {
      const url = URL.createObjectURL(blob);
      cardUrls.set(slug, url);
      ownedUrls.push(url);
    }
  }

  for (const [slug, blob] of Object.entries(record.thumbs)) {
    if (blob instanceof Blob) {
      const url = URL.createObjectURL(blob);
      thumbUrls.set(slug, url);
      ownedUrls.push(url);
    }
  }

  let backUrl: string | null = null;
  if (record.backBlob instanceof Blob) {
    backUrl = URL.createObjectURL(record.backBlob);
    ownedUrls.push(backUrl);
  }

  let backThumbUrl: string | null = null;
  if (record.backThumbBlob instanceof Blob) {
    backThumbUrl = URL.createObjectURL(record.backThumbBlob);
    ownedUrls.push(backThumbUrl);
  }

  const matchedCount = record.availableSlugs.length;
  const badge = `${matchedCount}/78`;

  const definition: DeckDefinition = {
    id: record.id,
    nameZh: record.nameZh,
    nameEn: record.nameEn,
    nameJa: record.nameJa,
    subtitle: record.subtitle,
    description: record.description,
    totalCards: 78,
    basePath: `custom://${record.id}`,
    backImage: backUrl ?? undefined,
    availableSlugs: [...record.availableSlugs],
    badge,
    frameStyle: record.frameStyle,
    aspectClass: record.aspectClass || detectAspectClass(record.aspectRatio),
    isCustom: true,
    fallbackDeckId: record.fallbackDeckId ?? "rider-waite",
    aspectRatio: record.aspectRatio,
    createdAt: record.createdAt,
  };

  return {
    recordKey: `${record.id}:${record.createdAt}:${matchedCount}:${record.hasCustomBack ? 1 : 0}`,
    definition,
    cardUrls,
    thumbUrls,
    backUrl,
    backThumbUrl,
    ownedUrls,
  };
}

function buildCachedClothEntry(
  record: StoredCustomClothRecord
): CachedClothEntry {
  const imageUrl = URL.createObjectURL(record.imageBlob);
  const preset = buildThemePresetFromRecord(record, imageUrl);
  return {
    recordKey: `${record.id}:${record.createdAt}:${record.overlayOpacity}:${record.accentPreset}:${record.isLight ? 1 : 0}`,
    createdAt: record.createdAt,
    preset,
    imageUrl,
  };
}

/**
 * Matches a Tarot card canonical slug (e.g. "00-the-fool" .. "77-king-of-pentacles")
 * or "card-back" from any filename or nested folder path.
 */
export function matchCardSlugFromFilename(
  filename: string
): string | "card-back" | null {
  if (!filename || typeof filename !== "string") return null;

  const normalizedPath = filename.replace(/\\/g, "/").trim();
  if (!normalizedPath || normalizedPath.endsWith("/")) return null;

  const segments = normalizedPath.split("/").filter(Boolean);
  if (segments.length === 0) return null;
  if (segments.some((seg) => seg === "__MACOSX")) return null;

  const basename = segments[segments.length - 1];
  if (!basename || basename.startsWith(".")) return null;

  const dotIdx = basename.lastIndexOf(".");
  let stem = basename;
  if (dotIdx > 0) {
    const ext = basename.slice(dotIdx + 1).toLowerCase();
    if (!IMAGE_EXTENSIONS.has(ext)) {
      return null;
    }
    stem = basename.slice(0, dotIdx);
  }

  const normalized = stem
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]+/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!normalized) return null;

  if (
    normalized === "card-back" ||
    normalized === "cardback" ||
    normalized === "back" ||
    normalized === "deck-back"
  ) {
    return "card-back";
  }

  if (VALID_SLUGS.has(normalized)) {
    return normalized;
  }

  const directNameMatch = SLUG_BY_NORMALIZED_NAME.get(normalized);
  if (directNameMatch) {
    return directNameMatch;
  }

  // Match pure numeric index ("0", "00", "17", "77")
  const pureNumeric = /^0*(\d{1,2})$/.exec(normalized);
  if (pureNumeric) {
    const idx = Number.parseInt(pureNumeric[1], 10);
    if (idx >= 0 && idx <= 77) {
      return SLUGS_BY_INDEX.get(idx) ?? null;
    }
    return null;
  }

  // Match numeric prefix ("00-fool", "0-the-fool", "17-star-v2", "77-king")
  const prefixedNumeric = /^0*(\d{1,2})-(.+)$/.exec(normalized);
  if (prefixedNumeric) {
    const idx = Number.parseInt(prefixedNumeric[1], 10);
    const rest = prefixedNumeric[2];
    if (idx >= 0 && idx <= 77) {
      const paddedCandidate = `${String(idx).padStart(2, "0")}-${rest}`;
      if (VALID_SLUGS.has(paddedCandidate)) {
        return paddedCandidate;
      }
      return SLUGS_BY_INDEX.get(idx) ?? null;
    }
  }

  return null;
}

export function buildCustomDeckManifestTemplate(): string {
  return JSON.stringify(
    {
      name: "My Custom Tarot",
      nameZh: "我的自定义塔罗",
      nameEn: "My Custom Tarot",
      nameJa: "マイカスタムタロット",
      subtitle: "Custom Collector's Edition · Local Deck",
      description:
        "Personal custom Tarot deck imported locally in the browser.",
      frameStyle: "classic-gold",
      fallbackDeckId: "rider-waite",
    },
    null,
    2
  );
}

interface RawImportCandidate {
  path: string;
  name: string;
  depth: number;
  blob: Blob;
}

function getFilePath(file: File): string {
  const withRel = file as File & { webkitRelativePath?: string };
  if (withRel.webkitRelativePath && withRel.webkitRelativePath.trim()) {
    return withRel.webkitRelativePath.replace(/\\/g, "/");
  }
  return file.name.replace(/\\/g, "/");
}

function isZipFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return (
    lower.endsWith(".zip") ||
    file.type === "application/zip" ||
    file.type === "application/x-zip-compressed"
  );
}

function parseManifestJson(text: string): CustomDeckManifestInput | null {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;

    const result: CustomDeckManifestInput = {};
    if (typeof parsed.name === "string" && parsed.name.trim()) {
      result.name = parsed.name.trim();
    }
    if (typeof parsed.nameZh === "string" && parsed.nameZh.trim()) {
      result.nameZh = parsed.nameZh.trim();
    }
    if (typeof parsed.nameEn === "string" && parsed.nameEn.trim()) {
      result.nameEn = parsed.nameEn.trim();
    }
    if (typeof parsed.nameJa === "string" && parsed.nameJa.trim()) {
      result.nameJa = parsed.nameJa.trim();
    }
    if (typeof parsed.subtitle === "string" && parsed.subtitle.trim()) {
      result.subtitle = parsed.subtitle.trim();
    }
    if (typeof parsed.description === "string" && parsed.description.trim()) {
      result.description = parsed.description.trim();
    }
    if (
      parsed.frameStyle === "classic-gold" ||
      parsed.frameStyle === "art-nouveau"
    ) {
      result.frameStyle = parsed.frameStyle;
    }
    if (
      parsed.fallbackDeckId === "rider-waite" ||
      parsed.fallbackDeckId === "mucha-hamster"
    ) {
      result.fallbackDeckId = parsed.fallbackDeckId;
    }
    return result;
  } catch {
    return null;
  }
}

function deriveDefaultDeckName(files: File[]): string {
  if (files.length === 1 && isZipFile(files[0])) {
    const stem = files[0].name.replace(/\.zip$/i, "").trim();
    if (stem) return stem;
  }
  const firstPath = getFilePath(files[0]);
  if (firstPath.includes("/")) {
    const topFolder = firstPath.split("/")[0]?.trim();
    if (topFolder && topFolder !== "." && topFolder !== "..") {
      return topFolder;
    }
  }
  return "Custom Tarot";
}

function isInsideThumbsDir(path: string): boolean {
  return /(?:^|\/)thumbs\//i.test(path);
}

export async function importCustomDeckFromFiles(params: {
  files: File[];
  metadata?: CustomDeckManifestInput;
  onProgress?: (p: DeckImportProgress) => void;
}): Promise<DeckImportSummary> {
  const { files, metadata, onProgress } = params;
  if (!isBrowserWithIdb()) {
    throw new Error("Custom deck import is only available in the browser.");
  }
  if (!files || files.length === 0) {
    throw new Error("Please select a .zip package or Tarot card images.");
  }

  onProgress?.({
    phase: "reading",
    current: 0,
    total: files.length,
    currentFile: files[0]?.name,
  });

  const candidates: RawImportCandidate[] = [];
  let parsedManifest: CustomDeckManifestInput | null = null;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.({
      phase: "reading",
      current: i + 1,
      total: files.length,
      currentFile: file.name,
    });

    if (isZipFile(file)) {
      const buffer = await file.arrayBuffer();
      const entries = await readZipEntries(buffer);
      for (const entry of entries) {
        const cleanPath = entry.name.replace(/\\/g, "/");
        const baseName = cleanPath.split("/").pop() ?? cleanPath;
        const depth = cleanPath.split("/").length;

        if (baseName.toLowerCase() === "manifest.json" && !parsedManifest) {
          const manifestText = new TextDecoder("utf-8").decode(entry.data);
          parsedManifest = parseManifestJson(manifestText);
          continue;
        }

        const safeBytes = new Uint8Array(entry.data);
        candidates.push({
          path: cleanPath,
          name: baseName,
          depth,
          blob: new Blob([safeBytes], { type: guessMimeType(baseName) }),
        });
      }
      continue;
    }

    const relPath = getFilePath(file);
    const baseName = relPath.split("/").pop() ?? file.name;
    const depth = relPath.split("/").length;

    if (baseName.toLowerCase() === "manifest.json" && !parsedManifest) {
      const manifestText = await file.text();
      parsedManifest = parseManifestJson(manifestText);
      continue;
    }

    candidates.push({
      path: relPath,
      name: baseName,
      depth,
      blob: file,
    });
  }

  // Phase 2: Match filenames to canonical 78 slugs + card-back
  onProgress?.({
    phase: "matching",
    current: 0,
    total: candidates.length,
  });

  const matchedCards = new Map<string, RawImportCandidate>();
  let backCandidate: RawImportCandidate | null = null;
  const unmatchedFiles: string[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    onProgress?.({
      phase: "matching",
      current: i + 1,
      total: candidates.length,
      currentFile: candidate.name,
    });

    // Skip pre-generated thumbnail subdirectories & hidden metadata files
    if (isInsideThumbsDir(candidate.path)) {
      continue;
    }
    if (
      candidate.name.startsWith(".") ||
      candidate.name.toLowerCase() === "thumbs.db" ||
      candidate.name.toLowerCase() === "manifest.json"
    ) {
      continue;
    }

    const matched = matchCardSlugFromFilename(candidate.path);
    if (matched === "card-back") {
      if (!backCandidate || candidate.depth < backCandidate.depth) {
        backCandidate = candidate;
      }
      continue;
    }

    if (matched) {
      const existing = matchedCards.get(matched);
      if (!existing || candidate.depth < existing.depth) {
        matchedCards.set(matched, candidate);
      }
      continue;
    }

    unmatchedFiles.push(candidate.name);
  }

  if (matchedCards.size === 0 && !backCandidate) {
    throw new Error(
      "No valid Tarot card images were matched. Name images like 00-the-fool.webp or 00.png–77.png (and optional card-back.webp)."
    );
  }

  // Sort matched slugs by canonical Tarot index (00..77)
  const orderedEntries = Array.from(matchedCards.entries()).sort(
    ([slugA], [slugB]) =>
      (INDEX_BY_SLUG.get(slugA) ?? 999) - (INDEX_BY_SLUG.get(slugB) ?? 999)
  );

  // Phase 3: Transcode card faces + thumbnails to WebP
  const totalToProcess = orderedEntries.length + (backCandidate ? 1 : 0);
  let processed = 0;

  const cardsMap: Record<string, Blob> = {};
  const thumbsMap: Record<string, Blob> = {};
  let detectedAspectRatio: number | null = null;

  for (const [slug, candidate] of orderedEntries) {
    processed += 1;
    onProgress?.({
      phase: "processing",
      current: processed,
      total: totalToProcess,
      currentFile: candidate.name,
    });

    const transcoded = await transcodeCardPair(candidate.blob, false);
    cardsMap[slug] = transcoded.fullBlob;
    thumbsMap[slug] = transcoded.thumbBlob;

    if (detectedAspectRatio === null && transcoded.height > 0) {
      detectedAspectRatio = transcoded.width / transcoded.height;
    }
  }

  let backBlob: Blob | undefined;
  let backThumbBlob: Blob | undefined;

  if (backCandidate) {
    processed += 1;
    onProgress?.({
      phase: "processing",
      current: processed,
      total: totalToProcess,
      currentFile: backCandidate.name,
    });

    const transcodedBack = await transcodeCardPair(backCandidate.blob, true);
    backBlob = transcodedBack.fullBlob;
    backThumbBlob = transcodedBack.thumbBlob;

    if (detectedAspectRatio === null && transcodedBack.height > 0) {
      detectedAspectRatio = transcodedBack.width / transcodedBack.height;
    }
  }

  // Phase 4: Build metadata, persist to IndexedDB, update memory cache
  onProgress?.({
    phase: "saving",
    current: totalToProcess,
    total: totalToProcess,
  });

  const defaultName = deriveDefaultDeckName(files);
  const resolvedName =
    metadata?.name?.trim() ||
    metadata?.nameZh?.trim() ||
    parsedManifest?.name?.trim() ||
    parsedManifest?.nameZh?.trim() ||
    defaultName;

  const nameZh =
    metadata?.nameZh?.trim() ||
    metadata?.name?.trim() ||
    parsedManifest?.nameZh?.trim() ||
    parsedManifest?.name?.trim() ||
    resolvedName;

  const nameEn =
    metadata?.nameEn?.trim() ||
    metadata?.name?.trim() ||
    parsedManifest?.nameEn?.trim() ||
    parsedManifest?.name?.trim() ||
    resolvedName;

  const nameJa =
    metadata?.nameJa?.trim() ||
    parsedManifest?.nameJa?.trim() ||
    metadata?.name?.trim() ||
    parsedManifest?.name?.trim() ||
    undefined;

  const availableSlugs = orderedEntries.map(([slug]) => slug);
  const matchedCount = availableSlugs.length;

  const frameStyle =
    metadata?.frameStyle ?? parsedManifest?.frameStyle ?? "classic-gold";
  const fallbackDeckId: BuiltInDeckId =
    metadata?.fallbackDeckId ??
    parsedManifest?.fallbackDeckId ??
    "rider-waite";

  const subtitle =
    metadata?.subtitle?.trim() ||
    parsedManifest?.subtitle?.trim() ||
    `Custom Deck · ${matchedCount}/78`;

  const description =
    metadata?.description?.trim() ||
    parsedManifest?.description?.trim() ||
    (matchedCount >= 78
      ? "Local custom Tarot deck stored privately in your browser (78/78 cards)."
      : `Local custom Tarot deck stored privately in your browser (${matchedCount}/78 custom artworks, remaining cards use fallback deck).`);

  const aspectRatio = detectedAspectRatio ?? 7 / 12;
  const aspectClass = detectAspectClass(aspectRatio);
  const deckId: CustomDeckId = `custom-deck-${createUniqueSuffix()}`;
  const createdAt = new Date().toISOString();

  const record: StoredCustomDeckRecord = {
    id: deckId,
    nameZh,
    nameEn,
    nameJa,
    subtitle,
    description,
    frameStyle,
    fallbackDeckId,
    aspectClass,
    aspectRatio,
    availableSlugs,
    hasCustomBack: Boolean(backBlob),
    createdAt,
    cards: cardsMap,
    thumbs: thumbsMap,
    backBlob,
    backThumbBlob,
  };

  const db = await openDatabase();
  await idbPut(db, STORE_DECKS, record);

  const cachedEntry = buildCachedDeckEntry(record);
  const previous = deckCache.get(deckId);
  deckCache.set(deckId, cachedEntry);
  revokeDeckUrls(previous);
  hasHydratedOnce = true;

  notifySubscribers();

  return {
    deck: cachedEntry.definition,
    matchedCount,
    hasCustomBack: Boolean(backBlob),
    unmatchedFiles,
  };
}

export async function saveCustomCloth(
  input: CustomClothInput
): Promise<ThemePreset> {
  if (!isBrowserWithIdb()) {
    throw new Error("Custom cloth upload is only available in the browser.");
  }

  const trimmedName = input.name.trim() || "Custom Cloth";
  const trimmedTagline = input.tagline?.trim() ?? "";
  const overlayOpacity = Math.max(
    10,
    Math.min(80, Math.round(input.overlayOpacity ?? 40))
  );

  const webpBlob = await transcodeClothImage(input.file);
  const themeId: CustomThemeId = `custom-cloth-${createUniqueSuffix()}`;
  const createdAt = new Date().toISOString();

  const record: StoredCustomClothRecord = {
    id: themeId,
    name: trimmedName,
    tagline: trimmedTagline,
    isLight: Boolean(input.isLight),
    accentPreset: input.accentPreset,
    overlayOpacity,
    createdAt,
    imageBlob: webpBlob,
  };

  const db = await openDatabase();
  await idbPut(db, STORE_CLOTHS, record);

  const cachedEntry = buildCachedClothEntry(record);
  const previous = clothCache.get(themeId);
  clothCache.set(themeId, cachedEntry);
  revokeClothUrls(previous);
  hasHydratedOnce = true;

  notifySubscribers();

  return cachedEntry.preset;
}

export async function deleteCustomDeck(deckId: CustomDeckId): Promise<void> {
  if (!isBrowserWithIdb()) return;
  const db = await openDatabase();
  await idbDelete(db, STORE_DECKS, deckId);

  const existing = deckCache.get(deckId);
  deckCache.delete(deckId);
  revokeDeckUrls(existing);

  notifySubscribers();
}

export async function deleteCustomCloth(themeId: CustomThemeId): Promise<void> {
  if (!isBrowserWithIdb()) return;
  const db = await openDatabase();
  await idbDelete(db, STORE_CLOTHS, themeId);

  const existing = clothCache.get(themeId);
  clothCache.delete(themeId);
  revokeClothUrls(existing);

  notifySubscribers();
}

export async function hydrateCustomAssets(): Promise<void> {
  if (!isBrowserWithIdb()) return;
  if (hydrationInFlight) return hydrationInFlight;

  hydrationInFlight = (async () => {
    try {
      const db = await openDatabase();
      const [deckRecords, clothRecords] = await Promise.all([
        idbGetAll<StoredCustomDeckRecord>(db, STORE_DECKS),
        idbGetAll<StoredCustomClothRecord>(db, STORE_CLOTHS),
      ]);

      // Reconcile decks while reusing unchanged ObjectURLs to prevent flicker
      const seenDeckIds = new Set<string>();
      for (const record of deckRecords) {
        if (!record || typeof record.id !== "string") continue;
        seenDeckIds.add(record.id);
        const expectedKey = `${record.id}:${record.createdAt}:${record.availableSlugs?.length ?? 0}:${record.hasCustomBack ? 1 : 0}`;
        const existing = deckCache.get(record.id);
        if (existing && existing.recordKey === expectedKey) {
          continue;
        }
        const nextEntry = buildCachedDeckEntry(record);
        deckCache.set(record.id, nextEntry);
        revokeDeckUrls(existing);
      }

      for (const [id, entry] of Array.from(deckCache.entries())) {
        if (!seenDeckIds.has(id)) {
          deckCache.delete(id);
          revokeDeckUrls(entry);
        }
      }

      // Reconcile cloths while reusing unchanged ObjectURLs
      const seenClothIds = new Set<string>();
      for (const record of clothRecords) {
        if (!record || typeof record.id !== "string") continue;
        seenClothIds.add(record.id);
        const expectedKey = `${record.id}:${record.createdAt}:${record.overlayOpacity}:${record.accentPreset}:${record.isLight ? 1 : 0}`;
        const existing = clothCache.get(record.id);
        if (existing && existing.recordKey === expectedKey) {
          continue;
        }
        const nextEntry = buildCachedClothEntry(record);
        clothCache.set(record.id, nextEntry);
        revokeClothUrls(existing);
      }

      for (const [id, entry] of Array.from(clothCache.entries())) {
        if (!seenClothIds.has(id)) {
          clothCache.delete(id);
          revokeClothUrls(entry);
        }
      }

      hasHydratedOnce = true;
      notifySubscribers();
    } catch {
      // Gracefully tolerate private browsing modes with restricted IndexedDB
      hasHydratedOnce = true;
    } finally {
      hydrationInFlight = null;
    }
  })();

  return hydrationInFlight;
}

export function isCustomAssetsHydrated(): boolean {
  return hasHydratedOnce;
}

export function subscribeCustomAssets(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCustomDecks(): DeckDefinition[] {
  return Array.from(deckCache.values())
    .map((entry) => entry.definition)
    .sort((a, b) =>
      (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
    );
}

export function getCustomCloths(): ThemePreset[] {
  return Array.from(clothCache.values())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((entry) => entry.preset);
}

export function getCustomDeckById(id: string): DeckDefinition | undefined {
  return deckCache.get(id)?.definition;
}

export function getCustomClothById(id: string): ThemePreset | undefined {
  return clothCache.get(id)?.preset;
}

export function getCustomCardImageUrl(
  deckId: string,
  slug: string
): string | null {
  return deckCache.get(deckId)?.cardUrls.get(slug) ?? null;
}

export function getCustomCardThumbUrl(
  deckId: string,
  slug: string
): string | null {
  const entry = deckCache.get(deckId);
  if (!entry) return null;
  return entry.thumbUrls.get(slug) ?? entry.cardUrls.get(slug) ?? null;
}

export function getCustomDeckBackImageUrl(deckId: string): string | null {
  return deckCache.get(deckId)?.backUrl ?? null;
}

export function getCustomDeckBackThumbUrl(deckId: string): string | null {
  const entry = deckCache.get(deckId);
  if (!entry) return null;
  return entry.backThumbUrl ?? entry.backUrl ?? null;
}
