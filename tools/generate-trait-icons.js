'use strict';

var fs = require('fs');
var path = require('path');
var zlib = require('zlib');
var Characters = require('../js/data/characters');
var TraitCatalog = require('../js/data/traits');

var SIZE = 128;
var SCALE = 2;
var WORK_SIZE = SIZE * SCALE;
var outputDir = path.join(__dirname, '..', 'images', 'traits');

var STYLES = {
  guardPowerPercent: { kind: 'guard', color: '#c9513d' },
  healSpeedPercent: { kind: 'healing', color: '#6f9870' },
  salvageYieldPercent: { kind: 'salvage', color: '#d4a44d' },
  combatPowerPercent: { kind: 'combat', color: '#b96759' },
  moraleFloor: { kind: 'morale', color: '#b69b68' },
  encounterReduction: { kind: 'scout', color: '#6f9191' },
  mealMoraleBonus: { kind: 'cooking', color: '#9b9b65' },
  missionRewardPercent: { kind: 'reward', color: '#d4a44d' },
  staminaCostReduction: { kind: 'stamina', color: '#77a7a5' },
  cookingCostReduction: { kind: 'cooking', color: '#9b9b65' },
  shootingAccuracyPercent: { kind: 'accuracy', color: '#6f9191' },
  missionPowerPercent: { kind: 'decisive', color: '#c9513d' },
  moraleLossReduction: { kind: 'cold', color: '#7f9da6' }
};

function parseColor(value, alpha) {
  var hex = value.replace('#', '');
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
    alpha === undefined ? 255 : alpha
  ];
}

function createSurface() {
  return Buffer.alloc(WORK_SIZE * WORK_SIZE * 4);
}

function blend(surface, x, y, color) {
  if (x < 0 || y < 0 || x >= WORK_SIZE || y >= WORK_SIZE) return;
  var offset = (y * WORK_SIZE + x) * 4;
  var alpha = color[3] / 255;
  var inverse = 1 - alpha;
  surface[offset] = Math.round(color[0] * alpha + surface[offset] * inverse);
  surface[offset + 1] = Math.round(color[1] * alpha + surface[offset + 1] * inverse);
  surface[offset + 2] = Math.round(color[2] * alpha + surface[offset + 2] * inverse);
  surface[offset + 3] = Math.round(255 * (alpha + surface[offset + 3] / 255 * inverse));
}

function fillCircle(surface, cx, cy, radius, color) {
  var pcx = cx * SCALE;
  var pcy = cy * SCALE;
  var pr = radius * SCALE;
  var minX = Math.floor(pcx - pr);
  var maxX = Math.ceil(pcx + pr);
  var minY = Math.floor(pcy - pr);
  var maxY = Math.ceil(pcy + pr);
  for (var y = minY; y <= maxY; y++) {
    for (var x = minX; x <= maxX; x++) {
      var dx = x + 0.5 - pcx;
      var dy = y + 0.5 - pcy;
      if (dx * dx + dy * dy <= pr * pr) blend(surface, x, y, color);
    }
  }
}

function fillRect(surface, x, y, w, h, color) {
  var left = Math.round(x * SCALE);
  var top = Math.round(y * SCALE);
  var right = Math.round((x + w) * SCALE);
  var bottom = Math.round((y + h) * SCALE);
  for (var py = top; py < bottom; py++) {
    for (var px = left; px < right; px++) blend(surface, px, py, color);
  }
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  var dx = x2 - x1;
  var dy = y2 - y1;
  if (dx === 0 && dy === 0) return Math.sqrt((px - x1) * (px - x1) + (py - y1) * (py - y1));
  var t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy);
  t = Math.max(0, Math.min(1, t));
  var sx = x1 + t * dx;
  var sy = y1 + t * dy;
  return Math.sqrt((px - sx) * (px - sx) + (py - sy) * (py - sy));
}

function drawLine(surface, x1, y1, x2, y2, width, color) {
  var px1 = x1 * SCALE;
  var py1 = y1 * SCALE;
  var px2 = x2 * SCALE;
  var py2 = y2 * SCALE;
  var radius = width * SCALE / 2;
  var minX = Math.floor(Math.min(px1, px2) - radius);
  var maxX = Math.ceil(Math.max(px1, px2) + radius);
  var minY = Math.floor(Math.min(py1, py2) - radius);
  var maxY = Math.ceil(Math.max(py1, py2) + radius);
  for (var y = minY; y <= maxY; y++) {
    for (var x = minX; x <= maxX; x++) {
      if (distanceToSegment(x + 0.5, y + 0.5, px1, py1, px2, py2) <= radius) blend(surface, x, y, color);
    }
  }
}

function pointInPolygon(x, y, points) {
  var inside = false;
  for (var i = 0, j = points.length - 1; i < points.length; j = i++) {
    var xi = points[i][0] * SCALE;
    var yi = points[i][1] * SCALE;
    var xj = points[j][0] * SCALE;
    var yj = points[j][1] * SCALE;
    var intersects = ((yi > y) !== (yj > y)) &&
      (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersects) inside = !inside;
  }
  return inside;
}

function fillPolygon(surface, points, color) {
  var xs = points.map(function (point) { return point[0] * SCALE; });
  var ys = points.map(function (point) { return point[1] * SCALE; });
  var minX = Math.floor(Math.min.apply(Math, xs));
  var maxX = Math.ceil(Math.max.apply(Math, xs));
  var minY = Math.floor(Math.min.apply(Math, ys));
  var maxY = Math.ceil(Math.max.apply(Math, ys));
  for (var y = minY; y <= maxY; y++) {
    for (var x = minX; x <= maxX; x++) {
      if (pointInPolygon(x + 0.5, y + 0.5, points)) blend(surface, x, y, color);
    }
  }
}

function drawStar(surface, cx, cy, outer, inner, color) {
  var points = [];
  for (var i = 0; i < 10; i++) {
    var angle = -Math.PI / 2 + i * Math.PI / 5;
    var radius = i % 2 === 0 ? outer : inner;
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  fillPolygon(surface, points, color);
}

function drawBadge(surface, accent) {
  fillCircle(surface, 64, 64, 58, parseColor(accent, 235));
  fillCircle(surface, 64, 64, 52, parseColor('#18201d', 255));
  fillCircle(surface, 64, 64, 46, parseColor('#242d29', 255));
}

function drawGuard(surface, color, dark) {
  fillPolygon(surface, [[64, 27], [91, 39], [85, 77], [64, 99], [43, 77], [37, 39]], color);
  fillPolygon(surface, [[64, 39], [78, 45], [75, 70], [64, 84], [53, 70], [50, 45]], dark);
  drawLine(surface, 64, 43, 64, 77, 5, color);
}

function drawHealing(surface, color, dark) {
  fillRect(surface, 54, 28, 20, 72, color);
  fillRect(surface, 28, 54, 72, 20, color);
  fillCircle(surface, 64, 64, 12, dark);
  drawLine(surface, 54, 64, 74, 64, 4, color);
  drawLine(surface, 64, 54, 64, 74, 4, color);
}

function drawSalvage(surface, color, pale) {
  drawLine(surface, 39, 94, 82, 45, 13, color);
  fillPolygon(surface, [[68, 31], [86, 28], [102, 44], [86, 60], [72, 48]], pale);
  fillCircle(surface, 38, 95, 9, pale);
  drawLine(surface, 35, 70, 55, 90, 7, pale);
}

function drawCombat(surface, color, pale) {
  drawLine(surface, 42, 94, 82, 43, 10, pale);
  fillPolygon(surface, [[78, 43], [96, 28], [88, 54]], color);
  drawLine(surface, 34, 79, 52, 94, 7, color);
  drawLine(surface, 84, 94, 47, 49, 7, color);
}

function drawMorale(surface, color, dark) {
  fillCircle(surface, 50, 52, 17, color);
  fillCircle(surface, 78, 52, 17, color);
  fillPolygon(surface, [[35, 55], [93, 55], [64, 97]], color);
  fillCircle(surface, 64, 60, 10, dark);
  drawLine(surface, 64, 35, 64, 23, 5, color);
  drawLine(surface, 38, 39, 29, 30, 5, color);
  drawLine(surface, 90, 39, 99, 30, 5, color);
}

function drawScout(surface, color, pale) {
  fillPolygon(surface, [[25, 64], [43, 44], [64, 36], [85, 44], [103, 64], [85, 84], [64, 92], [43, 84]], color);
  fillPolygon(surface, [[37, 64], [50, 51], [64, 47], [78, 51], [91, 64], [78, 77], [64, 81], [50, 77]], parseColor('#18201d'));
  fillCircle(surface, 64, 64, 11, pale);
  drawLine(surface, 36, 94, 94, 34, 7, pale);
}

function drawCooking(surface, color, pale) {
  drawLine(surface, 34, 56, 94, 56, 7, pale);
  fillPolygon(surface, [[36, 61], [92, 61], [82, 91], [46, 91]], color);
  drawLine(surface, 48, 46, 54, 36, 5, pale);
  drawLine(surface, 54, 36, 54, 25, 5, pale);
  drawLine(surface, 65, 46, 71, 36, 5, pale);
  drawLine(surface, 71, 36, 70, 23, 5, pale);
  drawLine(surface, 81, 46, 87, 36, 5, pale);
  drawLine(surface, 87, 36, 86, 27, 5, pale);
}

function drawReward(surface, color, dark, pale) {
  fillRect(surface, 31, 58, 66, 38, color);
  drawLine(surface, 31, 58, 97, 58, 6, pale);
  drawLine(surface, 64, 59, 64, 95, 6, dark);
  drawStar(surface, 64, 44, 21, 9, pale);
}

function drawStamina(surface, color, pale) {
  fillPolygon(surface, [[38, 31], [64, 31], [69, 62], [91, 77], [91, 94], [42, 94], [32, 80], [45, 66]], color);
  drawLine(surface, 40, 82, 90, 82, 6, pale);
  drawLine(surface, 28, 46, 46, 46, 5, pale);
  drawLine(surface, 21, 58, 43, 58, 5, pale);
}

function drawAccuracy(surface, color, pale) {
  fillCircle(surface, 64, 64, 34, color);
  fillCircle(surface, 64, 64, 25, parseColor('#18201d'));
  fillCircle(surface, 64, 64, 9, pale);
  drawLine(surface, 64, 20, 64, 47, 6, pale);
  drawLine(surface, 64, 81, 64, 108, 6, pale);
  drawLine(surface, 20, 64, 47, 64, 6, pale);
  drawLine(surface, 81, 64, 108, 64, 6, pale);
}

function drawDecisive(surface, color, pale) {
  fillPolygon(surface, [[69, 19], [35, 69], [58, 69], [49, 108], [94, 54], [70, 54]], color);
  drawLine(surface, 64, 29, 45, 62, 5, pale);
  drawLine(surface, 55, 80, 82, 47, 5, pale);
}

function drawCold(surface, color, pale) {
  fillPolygon(surface, [[64, 24], [96, 46], [91, 84], [64, 105], [37, 84], [32, 46]], color);
  drawLine(surface, 64, 37, 64, 89, 6, pale);
  drawLine(surface, 41, 50, 87, 78, 6, pale);
  drawLine(surface, 87, 50, 41, 78, 6, pale);
  fillCircle(surface, 64, 64, 7, parseColor('#18201d'));
}

function drawVariant(surface, index, accent) {
  var count = index % 4 + 1;
  for (var i = 0; i < count; i++) fillCircle(surface, 48 + i * 10, 108, 2.5, accent);
}

function getStyle(subject) {
  var effects = subject && subject.effects || subject && subject.trait && subject.trait.effects || {};
  var keys = Object.keys(effects);
  return STYLES[keys[0]] || { kind: 'reward', color: '#8b8170' };
}

function renderIcon(subject, index) {
  var surface = createSurface();
  var style = getStyle(subject);
  var accent = parseColor(style.color);
  var pale = parseColor('#eee7d8');
  var dark = parseColor('#18201d');
  drawBadge(surface, style.color);
  if (style.kind === 'guard') drawGuard(surface, accent, dark);
  else if (style.kind === 'healing') drawHealing(surface, accent, dark);
  else if (style.kind === 'salvage') drawSalvage(surface, accent, pale);
  else if (style.kind === 'combat') drawCombat(surface, accent, pale);
  else if (style.kind === 'morale') drawMorale(surface, accent, dark);
  else if (style.kind === 'scout') drawScout(surface, accent, pale);
  else if (style.kind === 'cooking') drawCooking(surface, accent, pale);
  else if (style.kind === 'reward') drawReward(surface, accent, dark, pale);
  else if (style.kind === 'stamina') drawStamina(surface, accent, pale);
  else if (style.kind === 'accuracy') drawAccuracy(surface, accent, pale);
  else if (style.kind === 'decisive') drawDecisive(surface, accent, pale);
  else if (style.kind === 'cold') drawCold(surface, accent, pale);
  drawVariant(surface, index, accent);
  return downsample(surface);
}

function downsample(surface) {
  var result = Buffer.alloc(SIZE * SIZE * 4);
  for (var y = 0; y < SIZE; y++) {
    for (var x = 0; x < SIZE; x++) {
      var sums = [0, 0, 0, 0];
      for (var sy = 0; sy < SCALE; sy++) {
        for (var sx = 0; sx < SCALE; sx++) {
          var sourceOffset = (((y * SCALE + sy) * WORK_SIZE) + x * SCALE + sx) * 4;
          for (var channel = 0; channel < 4; channel++) sums[channel] += surface[sourceOffset + channel];
        }
      }
      var targetOffset = (y * SIZE + x) * 4;
      for (var c = 0; c < 4; c++) result[targetOffset + c] = Math.round(sums[c] / (SCALE * SCALE));
    }
  }
  return result;
}

var crcTable = null;
function crc32(buffer) {
  if (!crcTable) {
    crcTable = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[n] = c >>> 0;
    }
  }
  var crc = 0xffffffff;
  for (var i = 0; i < buffer.length; i++) crc = crcTable[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  var typeBuffer = Buffer.from(type, 'ascii');
  var length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  var checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, checksum]);
}

function encodePng(pixels) {
  var header = Buffer.alloc(13);
  header.writeUInt32BE(SIZE, 0);
  header.writeUInt32BE(SIZE, 4);
  header[8] = 8;
  header[9] = 6;
  var raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
  for (var y = 0; y < SIZE; y++) {
    var rowOffset = y * (SIZE * 4 + 1);
    raw[rowOffset] = 0;
    pixels.copy(raw, rowOffset + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

fs.mkdirSync(outputDir, { recursive: true });
for (var i = 0; i < Characters.length; i++) {
  var character = Characters[i];
  var outputPath = path.join(outputDir, character.id + '.png');
  fs.writeFileSync(outputPath, encodePng(renderIcon(character, i)));
}
var traitIds = Object.keys(TraitCatalog);
for (var t = 0; t < traitIds.length; t++) {
  var trait = TraitCatalog[traitIds[t]];
  var traitPath = path.join(outputDir, 'trait_' + trait.id + '.png');
  fs.writeFileSync(traitPath, encodePng(renderIcon(trait, t + Characters.length)));
}
console.log('Generated ' + Characters.length + ' signature icons and ' + traitIds.length + ' trait icons in ' + outputDir);
