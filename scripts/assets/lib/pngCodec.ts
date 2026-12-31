import zlib from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// Precompute IEEE 802.3 CRC-32 table
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

/**
 * Deterministic, pure-Node RGBA PNG encoder (uses built-in node:zlib, zero native deps).
 * Emits byte-identical output across repeated runs for clean git diffs.
 */
export function encodePngRgba(width: number, height: number, rgba: Uint8ClampedArray): Buffer {
  if (rgba.length !== width * height * 4) {
    throw new Error(`Expected ${width * height * 4} RGBA bytes, got ${rgba.length}`);
  }

  // IHDR: width(4), height(4), bitDepth(1)=8, colorType(1)=6(RGBA), comp(1)=0, filter(1)=0, interlace(1)=0
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Raw scanlines with filter type 0 (None)
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    raw[rowOff] = 0;
    const srcOff = y * stride;
    for (let x = 0; x < stride; x++) {
      raw[rowOff + 1 + x] = rgba[srcOff + x]!;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

export interface PngInspection {
  valid: boolean;
  error?: string;
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
}

/**
 * Pure-Node PNG validator & header/stream parser (used by scripts/validateAssets.ts).
 */
export function inspectPngBuffer(buf: Buffer): PngInspection {
  if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { valid: false, error: 'Invalid PNG signature', width: 0, height: 0, bitDepth: 0, colorType: 0 };
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks: Buffer[] = [];
  let sawIhdr = false;
  let sawIend = false;

  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const crcEnd = dataEnd + 4;
    if (crcEnd > buf.length) {
      return { valid: false, error: `Truncated chunk ${type}`, width, height, bitDepth, colorType };
    }

    const expectedCrc = buf.readUInt32BE(dataEnd);
    const actualCrc = crc32(buf.subarray(offset + 4, dataEnd));
    if (expectedCrc !== actualCrc) {
      return { valid: false, error: `CRC mismatch in chunk ${type}`, width, height, bitDepth, colorType };
    }

    const data = buf.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      if (length !== 13) {
        return { valid: false, error: 'Invalid IHDR length', width: 0, height: 0, bitDepth: 0, colorType: 0 };
      }
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8]!;
      colorType = data[9]!;
      sawIhdr = true;
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      sawIend = true;
      break;
    }
    offset = crcEnd;
  }

  if (!sawIhdr || !sawIend || idatChunks.length === 0) {
    return { valid: false, error: 'Missing required IHDR/IDAT/IEND chunks', width, height, bitDepth, colorType };
  }

  try {
    const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
    const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : 1;
    const expectedMin = (width * channels + 1) * height;
    if (bitDepth === 8 && inflated.length < expectedMin) {
      return { valid: false, error: 'Decompressed pixel payload too short', width, height, bitDepth, colorType };
    }
  } catch (e) {
    return {
      valid: false,
      error: `Failed to inflate IDAT: ${e instanceof Error ? e.message : String(e)}`,
      width,
      height,
      bitDepth,
      colorType,
    };
  }

  return { valid: true, width, height, bitDepth, colorType };
}
