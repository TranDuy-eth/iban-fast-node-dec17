import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// LUT classes:
// 0..9   -> digit '0'..'9'
// 10..35 -> letter 'A'..'Z' / 'a'..'z'
// 253    -> newline '\n' (10)
// 254    -> space ' ' (32)
// 255    -> invalid char
const LUT = new Uint8Array(256);
LUT.fill(255);
for (let i = 48; i <= 57; i++) LUT[i] = i - 48;       // '0'..'9'
for (let i = 65; i <= 90; i++) LUT[i] = i - 55;       // 'A'..'Z' -> 10..35
for (let i = 97; i <= 122; i++) LUT[i] = i - 87;      // 'a'..'z' -> 10..35
LUT[32] = 254; // ' '
LUT[10] = 253; // '\n'

const files = readdirSync(INPUT_DIR);
const inFile = files.find((f) => f.endsWith('.in'));
if (!inFile) {
  throw new Error(`No .in file found in ${INPUT_DIR}`);
}
const id = inFile.slice(0, -3);
const buf = readFileSync(join(INPUT_DIR, inFile));
const n = buf.length;

const out = Buffer.allocUnsafe(n * 11 + 16);
let outPos = 0;

// ASCII constants
const CH_SPACE = 32;
const CH_LF = 10;
const CH_X = 88;
const CH_V = 86;
const CH_A = 65;
const CH_L = 76;
const CH_I = 73;
const CH_D = 68;
const CH_N = 78;

let i = 0;
while (i < n) {
  let len = 0;
  let c0 = 0;
  let c1 = 0;
  let c2 = 0;
  let c3 = 0;
  let acc = 0;
  let cc0 = CH_X;
  let cc1 = CH_X;
  let valid = true;

  while (i < n) {
    const b = buf[i++];
    const cls = LUT[b];
    if (cls === 254) continue; // space
    if (cls === 253) break;    // '\n'

    if (len < 4) {
      if (len === 0) {
        if (cls >= 10 && cls <= 35) {
          c0 = cls;
        } else {
          valid = false;
          while (i < n && buf[i++] !== CH_LF) {}
          break;
        }
      } else if (len === 1) {
        if (cls >= 10 && cls <= 35) {
          c1 = cls;
          cc0 = c0 + 55;
          cc1 = cls + 55;
        } else {
          valid = false;
          while (i < n && buf[i++] !== CH_LF) {}
          break;
        }
      } else if (len === 2) {
        if (cls < 10) {
          c2 = cls;
        } else {
          valid = false;
          while (i < n && buf[i++] !== CH_LF) {}
          break;
        }
      } else {
        // len === 3
        if (cls < 10) {
          c3 = cls;
        } else {
          valid = false;
          while (i < n && buf[i++] !== CH_LF) {}
          break;
        }
      }
      len++;
    } else {
      if (cls <= 35 && len < 34) {
        if (cls < 10) {
          acc = acc * 10 + cls;
        } else {
          acc = acc * 100 + cls;
        }
        if (acc >= 1e13) acc %= 97;
        len++;
      } else {
        valid = false;
        while (i < n && buf[i++] !== CH_LF) {}
        break;
      }
    }
  }

  if (valid && len >= 15) {
    const tail = c0 * 10000 + c1 * 100 + c2 * 10 + c3;
    const rem = ((acc % 97) * 1000000 + tail) % 97;
    if (rem === 1) {
      out[outPos++] = cc0;
      out[outPos++] = cc1;
      out[outPos++] = CH_SPACE;
      out[outPos++] = CH_V;
      out[outPos++] = CH_A;
      out[outPos++] = CH_L;
      out[outPos++] = CH_I;
      out[outPos++] = CH_D;
      out[outPos++] = CH_LF;
      continue;
    }
  }

  out[outPos++] = cc0;
  out[outPos++] = cc1;
  out[outPos++] = CH_SPACE;
  out[outPos++] = CH_I;
  out[outPos++] = CH_N;
  out[outPos++] = CH_V;
  out[outPos++] = CH_A;
  out[outPos++] = CH_L;
  out[outPos++] = CH_I;
  out[outPos++] = CH_D;
  out[outPos++] = CH_LF;
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, `${id}.out`), out.subarray(0, outPos));
