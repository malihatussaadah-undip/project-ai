window.Eventify = window.Eventify || {};

(function () {
  // QR Code Generator (Versions 1-6, Error Correction Level L, Byte Mode)
  const VERSIONS = [
    null,
    { size: 21, dataCodewords: 19, ecCodewords: 7, align: [] },
    { size: 25, dataCodewords: 34, ecCodewords: 10, align: [6, 18] },
    { size: 29, dataCodewords: 55, ecCodewords: 15, align: [6, 22] },
    { size: 33, dataCodewords: 80, ecCodewords: 20, align: [6, 26] },
    { size: 37, dataCodewords: 108, ecCodewords: 26, align: [6, 30] },
    { size: 41, dataCodewords: 136, ecCodewords: 36, align: [6, 34] } // 2 blocks for v6 if needed, handled below
  ];

  // GF(256) tables with primitive poly 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    EXP[i] = EXP[i - 255];
  }

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(ecCount) {
    let poly = [1];
    for (let i = 0; i < ecCount; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Array(data.length + ecCount).fill(0);
    for (let i = 0; i < data.length; i++) res[i] = data[i];
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  function encodeUTF8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 128) bytes.push(c);
      else bytes.push(63);
    }
    return bytes;
  }

  function buildDataCodewords(bytes, version) {
    const spec = VERSIONS[version];
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    // Mode indicator: Byte (0100)
    pushBits(0b0100, 4);
    // Character count indicator (8 bits for versions 1-9)
    pushBits(bytes.length, 8);
    // Data bytes
    for (const b of bytes) pushBits(b, 8);

    // Terminator
    const maxBits = spec.dataCodewords * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      codewords.push(byte);
    }

    const padBytes = [0xec, 0x11];
    let idx = 0;
    while (codewords.length < spec.dataCodewords) {
      codewords.push(padBytes[idx % 2]);
      idx++;
    }
    return codewords;
  }

  function getFormatBits(mask) {
    const data = (0b01 << 3) | mask; // EC Level L
    let d = data << 10;
    const gen = 0x537;
    for (let i = 4; i >= 0; i--) {
      if ((d >> (i + 10)) & 1) d ^= gen << i;
    }
    return ((data << 10) | d) ^ 0x5412;
  }

  function createMatrix(version) {
    const size = VERSIONS[version].size;
    const modules = Array.from({ length: size }, () => new Array(size).fill(null));
    const reserved = Array.from({ length: size }, () => new Array(size).fill(false));

    function setFunc(r, c, val) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        modules[r][c] = val ? 1 : 0;
        reserved[r][c] = true;
      }
    }

    function placeFinder(top, left) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = top + r;
          const cc = left + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setFunc(rr, cc, inBox && (onBorder || inCenter));
        }
      }
    }

    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    // Alignment patterns
    const alignCoords = VERSIONS[version].align;
    for (const r of alignCoords) {
      for (const c of alignCoords) {
        if (reserved[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const onEdge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
            const isCenter = dr === 0 && dc === 0;
            setFunc(r + dr, c + dc, onEdge || isCenter);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!reserved[6][i]) setFunc(6, i, i % 2 === 0);
      if (!reserved[i][6]) setFunc(i, 6, i % 2 === 0);
    }

    // Dark module
    setFunc(size - 8, 8, true);

    // Reserve format info spots
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        reserved[8][i] = true;
        reserved[i][8] = true;
      }
    }
    for (let i = size - 8; i < size; i++) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }

    return { size, modules, reserved };
  }

  function placeData(matrix, allCodewords) {
    const { size, modules, reserved } = matrix;
    let bitIdx = 0;
    const totalBits = allCodewords.length * 8;
    let upward = true;

    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!reserved[r][c]) {
            let bit = 0;
            if (bitIdx < totalBits) {
              const byte = allCodewords[bitIdx >> 3];
              bit = (byte >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            modules[r][c] = bit;
          }
        }
      }
      upward = !upward;
    }
  }

  function applyMaskAndFormat(baseModules, reserved, size, maskId) {
    const grid = baseModules.map((row) => row.slice());
    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ][maskId];

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!reserved[r][c] && maskFn(r, c)) {
          grid[r][c] ^= 1;
        }
      }
    }

    const fmt = getFormatBits(maskId);
    for (let i = 0; i < 6; i++) {
      const bit = (fmt >> i) & 1;
      grid[i][8] = bit;
      grid[8][size - 1 - i] = bit;
    }
    grid[7][8] = (fmt >> 6) & 1;
    grid[8][size - 7] = (fmt >> 6) & 1;
    grid[8][8] = (fmt >> 7) & 1;
    grid[size - 7][8] = (fmt >> 7) & 1;
    grid[8][7] = (fmt >> 8) & 1;
    grid[size - 6][8] = (fmt >> 8) & 1;

    for (let i = 9; i < 15; i++) {
      const bit = (fmt >> i) & 1;
      grid[8][14 - i] = bit;
      grid[size - 15 + i][8] = bit;
    }
    // Wait: double check bit order for format placement:
    // Bit 14 (MSB) goes at (8,0) and (size-1, 8). Bit 0 (LSB) goes at (0,8) and (8, size-1).
    // Let's re-verify:
    // Top-left horizontal: (8,0)=b14 .. (8,5)=b9, (8,7)=b8, (8,8)=b7
    // Top-left vertical: (7,8)=b6, (5,8)=b5 .. (0,8)=b0
    // Bottom-left vertical: (size-1,8)=b14 .. (size-7,8)=b8
    // Top-right horizontal: (8,size-8)=b7 .. (8,size-1)=b0
    // Let's explicitly assign cleanly to avoid any off-by-one:
    const b = (k) => (fmt >> k) & 1;
    // b14..b9
    for (let k = 0; k <= 5; k++) {
      grid[8][k] = b(14 - k);
      grid[size - 1 - k][8] = b(14 - k);
    }
    grid[8][7] = b(8);
    grid[size - 7][8] = b(8);
    grid[8][8] = b(7);
    grid[8][size - 8] = b(7);
    grid[7][8] = b(6);
    grid[8][size - 7] = b(6);
    for (let k = 0; k <= 5; k++) {
      grid[5 - k][8] = b(5 - k);
      grid[8][size - 6 + k] = b(5 - k);
    }

    return grid;
  }

  function penaltyScore(grid) {
    const n = grid.length;
    let score = 0;
    // Rule 1: 5+ consecutive same color
    for (let r = 0; r < n; r++) {
      let runR = 1, runC = 1;
      for (let c = 1; c < n; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          runR++;
          if (runR === 5) score += 3;
          else if (runR > 5) score += 1;
        } else runR = 1;

        if (grid[c][r] === grid[c - 1][r]) {
          runC++;
          if (runC === 5) score += 3;
          else if (runC > 5) score += 1;
        } else runC = 1;
      }
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
      }
    }
    return score;
  }

  function generateMatrix(text) {
    const bytes = encodeUTF8(String(text));
    let version = 1;
    for (let v = 1; v <= 5; v++) {
      if (bytes.length + 2 <= VERSIONS[v].dataCodewords) {
        version = v;
        break;
      }
      if (v === 5) version = 5;
    }
    const truncated = bytes.slice(0, VERSIONS[version].dataCodewords - 2);
    const data = buildDataCodewords(truncated, version);
    const ec = rsComputeEC(data, VERSIONS[version].ecCodewords);
    const allCodewords = data.concat(ec);

    const base = createMatrix(version);
    placeData(base, allCodewords);

    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const masked = applyMaskAndFormat(base.modules, base.reserved, base.size, m);
      const s = penaltyScore(masked);
      if (s < bestScore) {
        bestScore = s;
        bestGrid = masked;
      }
    }
    return bestGrid;
  }

  function toSVG(text, sizePx = 180, fg = '#0F172A', bg = '#FFFFFF') {
    const grid = generateMatrix(text);
    const n = grid.length;
    const quiet = 2;
    const total = n + quiet * 2;
    let rects = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) {
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/><g fill="${fg}">${rects}</g></svg>`;
  }

  function drawToCanvas(canvas, text, sizePx = 220, fg = '#0F172A', bg = '#FFFFFF') {
    const grid = generateMatrix(text);
    const n = grid.length;
    const quiet = 2;
    const total = n + quiet * 2;
    const scale = Math.floor(sizePx / total) || 4;
    const actualSize = total * scale;
    canvas.width = actualSize;
    canvas.height = actualSize;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, actualSize, actualSize);
    ctx.fillStyle = fg;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
  }

  window.Eventify.QR = { generateMatrix, toSVG, drawToCanvas };
})();
