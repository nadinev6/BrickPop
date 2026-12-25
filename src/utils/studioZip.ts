/**
 * Minimal, zero-dependency PKWARE ZIP writer supporting traditional ZipCrypto
 * encryption (required by BrickLink Studio .io archives using password "soho0909").
 *
 * Uses STORE (compression method 0) with standard CRC-32 checksums and full
 * local header + central directory + EOCD records so any standard ZIP reader
 * or BrickLink Studio 2.0 opens the archive reliably.
 */

export interface ZipEntryInput {
  name: string;
  data: Uint8Array;
}

const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function updateKeys(keys: Uint32Array, byte: number): void {
  keys[0] = (CRC32_TABLE[(keys[0] ^ byte) & 0xff] ^ (keys[0] >>> 8)) >>> 0;
  // Standard PKZIP key1 update: (key1 + (key0 & 0xff)) * 134775813 + 1 (mod 2^32)
  const sum = (keys[1] + (keys[0] & 0xff)) >>> 0;
  keys[1] = (Math.imul(sum, 134775813) + 1) >>> 0;
  keys[2] = (CRC32_TABLE[(keys[2] ^ (keys[1] >>> 24)) & 0xff] ^ (keys[2] >>> 8)) >>> 0;
}

function decryptByte(keys: Uint32Array): number {
  const temp = (keys[2] | 2) & 0xffff;
  return ((temp * (temp ^ 1)) >>> 8) & 0xff;
}

function zipCryptoEncrypt(
  plain: Uint8Array,
  fileCrc32: number,
  passwordBytes: Uint8Array
): Uint8Array {
  const keys = new Uint32Array([0x12345678, 0x23456789, 0x34567890]);
  for (let i = 0; i < passwordBytes.length; i++) {
    updateKeys(keys, passwordBytes[i]);
  }

  // 12-byte PKWARE encryption header: 11 pseudo-random bytes + high byte of CRC-32
  const header = new Uint8Array(12);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(header.subarray(0, 11));
  } else {
    for (let i = 0; i < 11; i++) {
      header[i] = (fileCrc32 >>> ((i % 4) * 8)) ^ ((i * 73 + 41) & 0xff);
    }
  }
  header[11] = (fileCrc32 >>> 24) & 0xff;

  const out = new Uint8Array(12 + plain.length);
  for (let i = 0; i < 12; i++) {
    const b = header[i];
    const k = decryptByte(keys);
    updateKeys(keys, b);
    out[i] = b ^ k;
  }
  for (let i = 0; i < plain.length; i++) {
    const b = plain[i];
    const k = decryptByte(keys);
    updateKeys(keys, b);
    out[12 + i] = b ^ k;
  }
  return out;
}

function getDosDateTime(date = new Date()): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((date.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { dosTime, dosDate };
}

/**
 * Builds a valid ZIP binary (optionally encrypted with PKWARE ZipCrypto).
 */
export function buildZipArchive(
  entries: ReadonlyArray<ZipEntryInput>,
  password?: string
): Uint8Array {
  const encoder = new TextEncoder();
  const passwordBytes = password ? encoder.encode(password) : null;
  const { dosTime, dosDate } = getDosDateTime();

  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const fileCrc = crc32(entry.data);
    const uncompressedSize = entry.data.length;

    const payload = passwordBytes
      ? zipCryptoEncrypt(entry.data, fileCrc, passwordBytes)
      : entry.data;
    const compressedSize = payload.length;
    const flags = (passwordBytes ? 0x0001 : 0x0000) | 0x0800; // bit 0 = encrypted, bit 11 = UTF-8

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract (2.0)
    lv.setUint16(6, flags, true);
    lv.setUint16(8, 0, true); // Compression method: 0 = STORE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, fileCrc, true);
    lv.setUint32(18, compressedSize, true);
    lv.setUint32(22, uncompressedSize, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, payload);

    // Central directory file header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed to extract
    cv.setUint16(8, flags, true);
    cv.setUint16(10, 0, true); // Compression method: STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, fileCrc, true);
    cv.setUint32(20, compressedSize, true);
    cv.setUint32(24, uncompressedSize, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // Extra length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal file attributes
    cv.setUint32(38, 0, true); // External file attributes
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + payload.length;
  }

  let centralSize = 0;
  for (const c of centralChunks) centralSize += c.length;

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true); // Number of this disk
  ev.setUint16(6, 0, true); // Disk where central directory starts
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true); // Comment length

  const totalSize = offset + centralSize + eocd.length;
  const result = new Uint8Array(totalSize);
  let pos = 0;
  for (const chunk of localChunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralChunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  result.set(eocd, pos);
  return result;
}
