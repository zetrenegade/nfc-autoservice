/* Компактный локальный генератор QR-кодов (ISO/IEC 18004, Byte Mode UTF-8, ECC-L, версии 1–14).
   Работает полностью офлайн без внешних сервисов. Экспортирует window.QRGen. */
(function (global) {
  'use strict';

  // Таблица версий 1–14 для уровня коррекции L: [totalCodewords, ecCodewordsPerBlock, numBlocksGroup1, dataCwGroup1, numBlocksGroup2, dataCwGroup2]
  var VERSIONS_L = [
    null,
    [26, 7, 1, 19, 0, 0],
    [44, 10, 1, 34, 0, 0],
    [70, 15, 1, 55, 0, 0],
    [100, 20, 1, 80, 0, 0],
    [134, 26, 1, 108, 0, 0],
    [172, 18, 2, 68, 0, 0],
    [196, 20, 2, 78, 0, 0],
    [242, 24, 2, 97, 0, 0],
    [292, 30, 2, 116, 0, 0],
    [346, 18, 2, 68, 2, 69],
    [404, 20, 4, 81, 0, 0],
    [466, 24, 2, 92, 2, 93],
    [532, 26, 4, 107, 0, 0],
    [581, 30, 3, 115, 1, 116]
  ];

  // Координаты выравнивающих квадратов (версии 1–14)
  var ALIGN_POS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66]
  ];

  // Предвычисленные таблицы GF(256) (полином 0x11D)
  var GF_EXP = new Uint8Array(512);
  var GF_LOG = new Uint8Array(256);
  (function initGF() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1).fill(0);
      var factor = GF_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    var gen = rsGeneratorPoly(ecCount);
    var res = new Array(ecCount).fill(0);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ res.shift();
      res.push(0);
      if (factor !== 0) {
        for (var j = 0; j < ecCount; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function selectVersion(byteLen) {
    for (var v = 1; v < VERSIONS_L.length; v++) {
      var info = VERSIONS_L[v];
      var dataCap = info[2] * info[3] + info[4] * info[5];
      var countBits = v <= 9 ? 8 : 16;
      var neededBits = 4 + countBits + byteLen * 8;
      if (neededBits <= dataCap * 8) return v;
    }
    return -1;
  }

  function buildDataCodewords(bytes, version) {
    var info = VERSIONS_L[version];
    var dataCap = info[2] * info[3] + info[4] * info[5];
    var bits = [];

    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }

    pushBits(0x4, 4); // Byte mode
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (var i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    var maxBits = dataCap * 8;
    var term = Math.min(4, maxBits - bits.length);
    pushBits(0, term);
    while (bits.length % 8 !== 0) bits.push(0);

    var codewords = [];
    for (var b = 0; b < bits.length; b += 8) {
      var byte = 0;
      for (var k = 0; k < 8; k++) byte = (byte << 1) | bits[b + k];
      codewords.push(byte);
    }

    var pad = [0xec, 0x11];
    var pi = 0;
    while (codewords.length < dataCap) {
      codewords.push(pad[pi++ & 1]);
    }
    return codewords;
  }

  function interleave(dataCw, version) {
    var info = VERSIONS_L[version];
    var ecLen = info[1];
    var g1Count = info[2], g1Size = info[3];
    var g2Count = info[4], g2Size = info[5];

    var dataBlocks = [];
    var ecBlocks = [];
    var offset = 0;

    for (var i = 0; i < g1Count; i++) {
      var blk1 = dataCw.slice(offset, offset + g1Size);
      offset += g1Size;
      dataBlocks.push(blk1);
      ecBlocks.push(rsEncode(blk1, ecLen));
    }
    for (var j = 0; j < g2Count; j++) {
      var blk2 = dataCw.slice(offset, offset + g2Size);
      offset += g2Size;
      dataBlocks.push(blk2);
      ecBlocks.push(rsEncode(blk2, ecLen));
    }

    var result = [];
    var maxDataLen = Math.max(g1Size, g2Size);
    for (var d = 0; d < maxDataLen; d++) {
      for (var bi = 0; bi < dataBlocks.length; bi++) {
        if (d < dataBlocks[bi].length) result.push(dataBlocks[bi][d]);
      }
    }
    for (var e = 0; e < ecLen; e++) {
      for (var ei = 0; ei < ecBlocks.length; ei++) {
        result.push(ecBlocks[ei][e]);
      }
    }
    return result;
  }

  function createMatrix(version) {
    var size = version * 4 + 17;
    var mat = [];
    var isFunc = [];
    for (var y = 0; y < size; y++) {
      mat.push(new Uint8Array(size));
      isFunc.push(new Uint8Array(size));
    }

    function setFunc(x, y, dark) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      mat[y][x] = dark ? 1 : 0;
      isFunc[y][x] = 1;
    }

    function drawFinder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var dist = Math.max(Math.abs(dx), Math.abs(dy));
          var dark = dist !== 2 && dist !== 4;
          setFunc(cx + dx, cy + dy, dark);
        }
      }
    }

    drawFinder(3, 3);
    drawFinder(size - 4, 3);
    drawFinder(3, size - 4);

    // Timing patterns
    for (var i = 8; i < size - 8; i++) {
      setFunc(i, 6, i % 2 === 0);
      setFunc(6, i, i % 2 === 0);
    }

    // Alignment patterns (skip only the 3 finder corners; mid-edge patterns overlap timing lines and must be drawn)
    var pos = ALIGN_POS[version];
    var last = pos.length - 1;
    for (var a = 0; a < pos.length; a++) {
      for (var b = 0; b < pos.length; b++) {
        if ((a === 0 && b === 0) || (a === 0 && b === last) || (a === last && b === 0)) continue;
        var ax = pos[a], ay = pos[b];
        for (var dy = -2; dy <= 2; dy++) {
          for (var dx = -2; dx <= 2; dx++) {
            var d = Math.max(Math.abs(dx), Math.abs(dy));
            setFunc(ax + dx, ay + dy, d !== 1);
          }
        }
      }
    }

    // Reserve format info areas
    for (var f = 0; f <= 8; f++) {
      if (f !== 6) {
        setFunc(8, f, false);
        setFunc(f, 8, false);
      }
    }
    for (var f2 = 0; f2 < 8; f2++) {
      setFunc(size - 1 - f2, 8, false);
      setFunc(8, size - 1 - f2, false);
    }
    setFunc(8, size - 8, true); // Dark module

    // Reserve & draw version info (version >= 7) — exact BCH(18, 6) mod 0x1F25
    if (version >= 7) {
      var vrem = version << 12;
      for (var vb = 17; vb >= 12; vb--) {
        if (vrem & (1 << vb)) vrem ^= 0x1f25 << (vb - 12);
      }
      var vbits = (version << 12) | vrem;
      for (var vi = 0; vi < 18; vi++) {
        var bit = ((vbits >>> vi) & 1) !== 0;
        var row = Math.floor(vi / 3);
        var col = size - 11 + (vi % 3);
        setFunc(col, row, bit);
        setFunc(row, col, bit);
      }
    }

    return { size: size, mat: mat, isFunc: isFunc };
  }

  function placeData(qr, allCw) {
    var size = qr.size;
    var bitIdx = 0;
    var totalBits = allCw.length * 8;
    var up = true;

    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        var y = up ? size - 1 - vert : vert;
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          if (!qr.isFunc[y][x]) {
            var dark = false;
            if (bitIdx < totalBits) {
              dark = ((allCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
              bitIdx++;
            }
            qr.mat[y][x] = dark ? 1 : 0;
          }
        }
      }
      up = !up;
    }
  }

  function maskBit(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function applyMaskAndFormat(qr, mask) {
    var size = qr.size;
    var out = [];
    for (var y = 0; y < size; y++) {
      var row = new Uint8Array(size);
      for (var x = 0; x < size; x++) {
        var v = qr.mat[y][x];
        if (!qr.isFunc[y][x] && maskBit(mask, x, y)) v ^= 1;
        row[x] = v;
      }
      out.push(row);
    }

    // Format info: ECC Level L = 01 (binary) -> exact BCH(15, 5) mod 0x537 ^ 0x5412
    var data = (1 << 3) | mask;
    var frem = data << 10;
    for (var fb = 14; fb >= 10; fb--) {
      if (frem & (1 << fb)) frem ^= 0x537 << (fb - 10);
    }
    var bits = ((data << 10) | frem) ^ 0x5412;

    for (var a = 0; a <= 5; a++) out[a][8] = (bits >>> a) & 1;
    out[7][8] = (bits >>> 6) & 1;
    out[8][8] = (bits >>> 7) & 1;
    out[8][7] = (bits >>> 8) & 1;
    for (var b = 9; b < 15; b++) out[8][14 - b] = (bits >>> b) & 1;

    for (var c = 0; c < 8; c++) out[8][size - 1 - c] = (bits >>> c) & 1;
    for (var d = 8; d < 15; d++) out[size - 15 + d][8] = (bits >>> d) & 1;
    out[size - 8][8] = 1;

    return out;
  }

  function scoreMatrix(mat) {
    var size = mat.length;
    var penalty = 0;
    var darkCount = 0;

    // Rule 1: horizontal & vertical runs
    for (var y = 0; y < size; y++) {
      var runH = 1, runV = 1;
      for (var x = 0; x < size; x++) {
        if (mat[y][x]) darkCount++;
        if (x > 0) {
          if (mat[y][x] === mat[y][x - 1]) runH++;
          else { if (runH >= 5) penalty += 3 + (runH - 5); runH = 1; }

          if (mat[x][y] === mat[x - 1][y]) runV++;
          else { if (runV >= 5) penalty += 3 + (runV - 5); runV = 1; }
        }
      }
      if (runH >= 5) penalty += 3 + (runH - 5);
      if (runV >= 5) penalty += 3 + (runV - 5);
    }

    // Rule 2: 2x2 blocks
    for (var y2 = 0; y2 < size - 1; y2++) {
      for (var x2 = 0; x2 < size - 1; x2++) {
        var c = mat[y2][x2];
        if (c === mat[y2][x2 + 1] && c === mat[y2 + 1][x2] && c === mat[y2 + 1][x2 + 1]) {
          penalty += 3;
        }
      }
    }

    // Rule 4: balance
    var pct = Math.abs(Math.round((darkCount * 100) / (size * size)) - 50);
    penalty += Math.floor(pct / 5) * 10;
    return penalty;
  }

  function encode(text) {
    var bytes = toUtf8Bytes(String(text || ''));
    var version = selectVersion(bytes.length);
    if (version < 0) return null;
    var dataCw = buildDataCodewords(bytes, version);
    var allCw = interleave(dataCw, version);
    var qr = createMatrix(version);
    placeData(qr, allCw);

    var bestMat = null;
    var bestScore = Infinity;
    for (var m = 0; m < 8; m++) {
      var cand = applyMaskAndFormat(qr, m);
      var sc = scoreMatrix(cand);
      if (sc < bestScore) {
        bestScore = sc;
        bestMat = cand;
      }
    }
    return bestMat;
  }

  function toSVG(text, darkColor, lightColor) {
    var mat = encode(text);
    if (!mat) return '';
    var size = mat.length;
    var quiet = 4;
    var full = size + quiet * 2;
    var fg = darkColor || '#141312';
    var bg = lightColor || '#F5F1E9';
    var parts = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + full + ' ' + full + '" shape-rendering="crispEdges" role="img" aria-label="QR-код ссылки">',
      '<rect width="' + full + '" height="' + full + '" fill="' + bg + '"/>',
      '<path fill="' + fg + '" d="'
    ];
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        if (mat[y][x]) {
          parts.push('M' + (x + quiet) + ',' + (y + quiet) + 'h1v1h-1z');
        }
      }
    }
    parts.push('"/></svg>');
    return parts.join('');
  }

  global.QRGen = { encode: encode, toSVG: toSVG };
})(typeof window !== 'undefined' ? window : globalThis);
