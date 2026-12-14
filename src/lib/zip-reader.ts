/**
 * Zero-dependency browser ZIP reader supporting STORE (method 0) and
 * DEFLATE (method 8 via Web Streams DecompressionStream("deflate-raw")).
 *
 * Parses EOCD -> Central Directory -> Local File Headers while skipping
 * directories, macOS metadata entries, and unsafe traversal paths.
 */

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_DIR_SIGNATURE = 0x02014b50;
const LOCAL_HEADER_SIGNATURE = 0x04034b50;

const METHOD_STORE = 0;
const METHOD_DEFLATE = 8;

const MAX_ZIP_ENTRIES = 200;
const MAX_CENTRAL_DIR_SCAN = 2000;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 120 * 1024 * 1024; // 120 MB
const MAX_ZIP_COMMENT_BYTES = 65535;
const MIN_EOCD_SIZE = 22;

const utf8Decoder = new TextDecoder("utf-8", { fatal: false });

function findEndOfCentralDirectory(
  view: DataView,
  byteLength: number
): number {
  if (byteLength < MIN_EOCD_SIZE) {
    throw new Error("Invalid ZIP file: archive is too small.");
  }

  const minOffset = Math.max(
    0,
    byteLength - MIN_EOCD_SIZE - MAX_ZIP_COMMENT_BYTES
  );

  for (let offset = byteLength - MIN_EOCD_SIZE; offset >= minOffset; offset--) {
    if (view.getUint32(offset, true) !== EOCD_SIGNATURE) continue;
    const commentLength = view.getUint16(offset + 20, true);
    if (offset + MIN_EOCD_SIZE + commentLength === byteLength) {
      return offset;
    }
  }

  throw new Error(
    "Invalid ZIP file: End-of-Central-Directory record not found."
  );
}

function sanitizeZipPath(rawName: string): string | null {
  if (!rawName || rawName.includes("\0")) return null;

  // Normalize Windows backslashes and strip leading "./" or "/"
  const normalized = rawName
    .replace(/\\/g, "/")
    .replace(/^(?:\.\/|\/)+/, "");

  if (!normalized || normalized.endsWith("/")) {
    return null;
  }

  // Reject Windows drive letters like "C:/..."
  if (/^[a-zA-Z]:/.test(normalized)) {
    return null;
  }

  const segments = normalized.split("/").filter((s) => s.length > 0 && s !== ".");
  if (segments.length === 0) return null;

  // Reject path traversal
  if (segments.some((seg) => seg === "..")) {
    return null;
  }

  // Skip macOS archive metadata and hidden OS files
  if (
    segments.some((seg) => seg === "__MACOSX") ||
    segments[segments.length - 1].startsWith("._")
  ) {
    return null;
  }

  const baseLower = segments[segments.length - 1].toLowerCase();
  if (baseLower === ".ds_store" || baseLower === "thumbs.db") {
    return null;
  }

  return segments.join("/");
}

async function inflateRaw(
  compressed: Uint8Array<ArrayBuffer>,
  maxAllowedBytes: number
): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error(
      "This browser does not support DecompressionStream for compressed ZIP files."
    );
  }

  const decompressedStream = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));

  const reader = decompressedStream.getReader();
  const chunks: Uint8Array[] = [];
  let totalLength = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      totalLength += value.byteLength;
      if (totalLength > maxAllowedBytes) {
        await reader.cancel().catch(() => {});
        throw new Error(
          "ZIP archive exceeds the 120 MB uncompressed safety limit."
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const output = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return output;
}

export async function readZipEntries(buffer: ArrayBuffer): Promise<ZipEntry[]> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  const eocdOffset = findEndOfCentralDirectory(view, bytes.byteLength);

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralDirSize = view.getUint32(eocdOffset + 12, true);
  const centralDirOffset = view.getUint32(eocdOffset + 16, true);

  if (
    totalEntries === 0xffff ||
    centralDirSize === 0xffffffff ||
    centralDirOffset === 0xffffffff
  ) {
    throw new Error("ZIP64 archives are not supported. Please use standard ZIP.");
  }

  if (totalEntries > MAX_CENTRAL_DIR_SCAN) {
    throw new Error(
      `ZIP archive contains too many entries (limit ${MAX_ZIP_ENTRIES} files).`
    );
  }

  if (centralDirOffset + centralDirSize > eocdOffset) {
    throw new Error("Corrupted ZIP archive: Central Directory is out of bounds.");
  }

  const entries: ZipEntry[] = [];
  let totalUncompressed = 0;
  let ptr = centralDirOffset;
  const centralDirEnd = centralDirOffset + centralDirSize;

  for (let i = 0; i < totalEntries && ptr < centralDirEnd; i++) {
    if (ptr + 46 > centralDirEnd) {
      throw new Error("Corrupted ZIP archive: truncated Central Directory header.");
    }
    if (view.getUint32(ptr, true) !== CENTRAL_DIR_SIGNATURE) {
      throw new Error("Corrupted ZIP archive: invalid Central Directory signature.");
    }

    const generalPurposeFlags = view.getUint16(ptr + 8, true);
    const compressionMethod = view.getUint16(ptr + 10, true);
    const compressedSize = view.getUint32(ptr + 20, true);
    const uncompressedSize = view.getUint32(ptr + 24, true);
    const fileNameLength = view.getUint16(ptr + 28, true);
    const extraFieldLength = view.getUint16(ptr + 30, true);
    const commentLength = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);

    const nameStart = ptr + 46;
    const nameEnd = nameStart + fileNameLength;
    const nextPtr = nameEnd + extraFieldLength + commentLength;

    if (nextPtr > centralDirEnd) {
      throw new Error("Corrupted ZIP archive: entry metadata exceeds directory.");
    }

    const rawName = utf8Decoder.decode(bytes.subarray(nameStart, nameEnd));
    ptr = nextPtr;

    const safeName = sanitizeZipPath(rawName);
    if (!safeName) continue;

    if ((generalPurposeFlags & 0x01) !== 0) {
      throw new Error(
        `Encrypted ZIP entry "${safeName}" is not supported. Please create an unencrypted ZIP.`
      );
    }

    if (entries.length >= MAX_ZIP_ENTRIES) {
      throw new Error(
        `ZIP archive exceeds the maximum limit of ${MAX_ZIP_ENTRIES} files.`
      );
    }

    if (
      uncompressedSize > MAX_TOTAL_UNCOMPRESSED_BYTES ||
      totalUncompressed + uncompressedSize > MAX_TOTAL_UNCOMPRESSED_BYTES
    ) {
      throw new Error(
        "ZIP archive exceeds the 120 MB uncompressed safety limit."
      );
    }

    if (localHeaderOffset + 30 > bytes.byteLength) {
      throw new Error(`Corrupted ZIP archive: invalid local header for "${safeName}".`);
    }
    if (view.getUint32(localHeaderOffset, true) !== LOCAL_HEADER_SIGNATURE) {
      throw new Error(
        `Corrupted ZIP archive: invalid local file signature for "${safeName}".`
      );
    }

    const localNameLength = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + compressedSize;

    if (dataStart > bytes.byteLength || dataEnd > bytes.byteLength) {
      throw new Error(`Corrupted ZIP archive: file data truncated for "${safeName}".`);
    }

    const remainingBudget = MAX_TOTAL_UNCOMPRESSED_BYTES - totalUncompressed;
    let fileData: Uint8Array;

    if (compressionMethod === METHOD_STORE) {
      if (compressedSize > remainingBudget) {
        throw new Error(
          "ZIP archive exceeds the 120 MB uncompressed safety limit."
        );
      }
      fileData = bytes.slice(dataStart, dataEnd);
    } else if (compressionMethod === METHOD_DEFLATE) {
      const compressedCopy = bytes.slice(dataStart, dataEnd);
      fileData = await inflateRaw(compressedCopy, remainingBudget);
    } else {
      throw new Error(
        `Unsupported ZIP compression method (${compressionMethod}) for "${safeName}". Please use standard STORE or DEFLATE compression.`
      );
    }

    totalUncompressed += fileData.byteLength;
    if (totalUncompressed > MAX_TOTAL_UNCOMPRESSED_BYTES) {
      throw new Error(
        "ZIP archive exceeds the 120 MB uncompressed safety limit."
      );
    }

    entries.push({
      name: safeName,
      data: fileData,
    });
  }

  return entries;
}
