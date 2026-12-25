import { KitId } from '../kit/types';

export const UNLOCKED_KITS_STORAGE_KEY = 'brickpop_unlocked_kits';

const VALID_KIT_IDS: ReadonlySet<KitId> = new Set<KitId>([
  'classic',
  'sakura',
  'gingerbread',
  'super_evergreen',
  'super_sakura',
  'winter_cottage',
]);

/**
 * Hardcoded map of SHA-256 hashes (hex, lowercase) of normalized voucher codes
 * (trimmed & uppercased) to their corresponding KitId.
 *
 * Test codes for each kit (case-insensitive):
 * - Classic Evergreen Tree ('classic'):       BRICKPOP-CLASSIC
 * - Sakura Christmas Tree ('sakura'):         BRICKPOP-SAKURA
 * - Gingerbread House ('gingerbread'):        BRICKPOP-GINGER
 * - Super Evergreen Tree ('super_evergreen'): BRICKPOP-PINE200
 * - Sakura Bonsai Tree ('super_sakura'):      BRICKPOP-BONSAI300
 * - Winter Village Cottage ('winter_cottage'): BRICKPOP-COTTAGE260
 */
export const HASHED_KIT_CODES: Readonly<Record<string, KitId>> = {
  ade72a7490870e6f61c63545b4d74afe9928f41f3f8ba30c62ce510289ea4136: 'classic',
  d425cef15909d8f2eb9d72b221c70d8e3f401df7fa8ca0e586e61ae41027307a: 'sakura',
  f8fe051bc86b070326ad49242102cfa13152638f9178bd5dc2dbeb73a74e164b: 'gingerbread',
  '037c11f738fcd63622c8c6a4e784a2d8788700cf7c5a880107ed14309abc0f9e': 'super_evergreen',
  '92ac9389c0ea185bcc31451a7cbbfba220de6a41505d4d05a714dc427a1fd8e2': 'super_sakura',
  fc964c71fb1d2cba729a561e3b57203e48e9b469f35746b40c37bb11c9ef45d6: 'winter_cottage',
};

// Pure-JS SHA-256 fallback in case crypto.subtle is unavailable in an unsecure context
function sha256Fallback(asciiBytes: Uint8Array): string {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = asciiBytes.length * 8;
  const paddedLen = Math.ceil((asciiBytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(asciiBytes);
  padded[asciiBytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((word) => word.toString(16).padStart(8, '0'))
    .join('');
}

export async function hashVoucherCode(rawCode: string): Promise<string> {
  const normalized = rawCode.trim().toUpperCase();
  const bytes = new TextEncoder().encode(normalized);

  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  return sha256Fallback(bytes);
}

export async function validateKitCode(rawCode: string): Promise<KitId | null> {
  const trimmed = rawCode.trim();
  if (!trimmed) return null;
  const digest = await hashVoucherCode(trimmed);
  return HASHED_KIT_CODES[digest] ?? null;
}

export function loadUnlockedKits(): KitId[] {
  try {
    const raw = window.localStorage.getItem(UNLOCKED_KITS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<KitId>();
    const valid: KitId[] = [];
    for (const item of parsed) {
      if (typeof item === 'string' && VALID_KIT_IDS.has(item as KitId) && !seen.has(item as KitId)) {
        seen.add(item as KitId);
        valid.push(item as KitId);
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveUnlockedKits(kitIds: ReadonlyArray<KitId>): void {
  try {
    const unique = Array.from(new Set(kitIds)).filter((id) => VALID_KIT_IDS.has(id));
    window.localStorage.setItem(UNLOCKED_KITS_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}
