var Renderer = require('../core/renderer');

var COLORS = Renderer.COLORS;

function line(points, color, width) {
  Renderer.drawLine(points, color, width || 3);
}

function rect(x, y, w, h, fill, stroke) {
  Renderer.drawRoundRect(x, y, w, h, 3, fill, stroke);
}

function drawFacilityIcon(key, cx, cy, size, color, accent) {
  var s = size / 100;
  var x = cx - 50 * s;
  var y = cy - 50 * s;
  color = color || COLORS.grayLight;
  accent = accent || COLORS.amber;

  if (key === 'tent') {
    Renderer.drawPolygon([
      { x: cx, y: y + 15 * s }, { x: x + 90 * s, y: y + 82 * s }, { x: x + 10 * s, y: y + 82 * s }
    ], 'rgba(82,108,79,0.28)', color, 4);
    line([{ x: cx, y: y + 18 * s }, { x: cx, y: y + 82 * s }], accent, 3);
    return;
  }
  if (key === 'dormitory') {
    Renderer.drawPolygon([
      { x: x + 10 * s, y: y + 47 * s }, { x: cx, y: y + 12 * s }, { x: x + 90 * s, y: y + 47 * s }
    ], accent, null);
    rect(x + 18 * s, y + 45 * s, 64 * s, 40 * s, 'rgba(82,108,79,0.3)', color);
    rect(cx - 8 * s, y + 61 * s, 16 * s, 24 * s, COLORS.bgDeep, null);
    return;
  }
  if (key === 'command') {
    rect(x + 15 * s, y + 30 * s, 70 * s, 55 * s, 'rgba(82,108,79,0.26)', color);
    rect(x + 8 * s, y + 20 * s, 84 * s, 12 * s, accent, null);
    for (var c = 0; c < 3; c++) rect(x + (25 + c * 22) * s, y + 43 * s, 9 * s, 30 * s, color, null);
    line([{ x: x + 10 * s, y: y + 86 * s }, { x: x + 90 * s, y: y + 86 * s }], accent, 4);
    return;
  }
  if (key === 'radio') {
    line([{ x: cx, y: y + 20 * s }, { x: cx, y: y + 82 * s }], color, 4);
    line([{ x: cx, y: y + 48 * s }, { x: x + 25 * s, y: y + 82 * s }], color, 3);
    line([{ x: cx, y: y + 48 * s }, { x: x + 75 * s, y: y + 82 * s }], color, 3);
    Renderer.drawCircle(cx, y + 20 * s, 7 * s, accent, null);
    Renderer.drawCircle(cx, y + 20 * s, 23 * s, null, 'rgba(212,164,77,0.75)', 3);
    Renderer.drawCircle(cx, y + 20 * s, 38 * s, null, 'rgba(212,164,77,0.32)', 3);
    return;
  }
  if (key === 'tower') {
    rect(x + 18 * s, y + 23 * s, 64 * s, 17 * s, accent, null);
    line([{ x: x + 27 * s, y: y + 40 * s }, { x: x + 15 * s, y: y + 88 * s }], color, 4);
    line([{ x: x + 73 * s, y: y + 40 * s }, { x: x + 85 * s, y: y + 88 * s }], color, 4);
    line([{ x: x + 23 * s, y: y + 63 * s }, { x: x + 77 * s, y: y + 63 * s }], color, 3);
    line([{ x: cx, y: y + 23 * s }, { x: cx, y: y + 8 * s }], accent, 3);
    return;
  }
  if (key === 'canteen') {
    Renderer.drawPolygon([
      { x: x + 15 * s, y: y + 47 * s }, { x: x + 85 * s, y: y + 47 * s },
      { x: x + 70 * s, y: y + 78 * s }, { x: x + 30 * s, y: y + 78 * s }
    ], 'rgba(82,108,79,0.32)', color, 3);
    line([{ x: x + 30 * s, y: y + 34 * s }, { x: x + 35 * s, y: y + 16 * s }], accent, 3);
    line([{ x: cx, y: y + 34 * s }, { x: x + 55 * s, y: y + 14 * s }], accent, 3);
    line([{ x: x + 70 * s, y: y + 34 * s }, { x: x + 75 * s, y: y + 17 * s }], accent, 3);
    return;
  }
  if (key === 'workshop') {
    line([{ x: x + 24 * s, y: y + 78 * s }, { x: x + 68 * s, y: y + 28 * s }], color, 11);
    Renderer.drawPolygon([
      { x: x + 56 * s, y: y + 16 * s }, { x: x + 83 * s, y: y + 38 * s },
      { x: x + 70 * s, y: y + 52 * s }, { x: x + 43 * s, y: y + 30 * s }
    ], accent, null);
    rect(x + 14 * s, y + 70 * s, 28 * s, 16 * s, color, null);
    return;
  }
  if (key === 'wall') {
    for (var row = 0; row < 3; row++) {
      var offset = row % 2 ? 7 : 0;
      for (var col = 0; col < 3; col++) {
        rect(x + (9 + offset + col * 27) * s, y + (19 + row * 23) * s, 24 * s, 18 * s,
          row === 1 ? 'rgba(201,81,61,0.34)' : 'rgba(174,157,111,0.25)', color);
      }
    }
    return;
  }
}

function drawResourceIcon(key, cx, cy, size, color) {
  var r = size / 2;
  color = color || COLORS.grayLight;
  if (key === 'food') {
    Renderer.drawCircle(cx, cy, r * 0.62, null, color, 3);
    line([{ x: cx, y: cy - r * 0.72 }, { x: cx + r * 0.38, y: cy - r * 1.02 }], COLORS.success, 3);
  } else if (key === 'wood') {
    rect(cx - r * 0.7, cy - r * 0.45, r * 1.4, r * 0.9, null, color);
    line([{ x: cx - r * 0.5, y: cy }, { x: cx + r * 0.5, y: cy }], color, 2);
  } else if (key === 'steel') {
    Renderer.drawPolygon([
      { x: cx, y: cy - r }, { x: cx + r * 0.82, y: cy - r * 0.45 }, { x: cx + r * 0.82, y: cy + r * 0.45 },
      { x: cx, y: cy + r }, { x: cx - r * 0.82, y: cy + r * 0.45 }, { x: cx - r * 0.82, y: cy - r * 0.45 }
    ], null, color, 3);
  } else if (key === 'medkit') {
    rect(cx - r * 0.85, cy - r * 0.7, r * 1.7, r * 1.4, null, color);
    Renderer.fillRect(cx - r * 0.14, cy - r * 0.48, r * 0.28, r * 0.96, COLORS.danger);
    Renderer.fillRect(cx - r * 0.48, cy - r * 0.14, r * 0.96, r * 0.28, COLORS.danger);
  } else if (key === 'money') {
    Renderer.drawCircle(cx, cy, r * 0.78, null, color, 3);
    Renderer.drawText('$', cx, cy, { fontSize: size * 0.58, color: color, bold: true, align: 'center', baseline: 'middle' });
  } else if (key === 'gems') {
    Renderer.drawPolygon([
      { x: cx, y: cy - r }, { x: cx + r * 0.88, y: cy - r * 0.2 }, { x: cx + r * 0.42, y: cy + r },
      { x: cx - r * 0.42, y: cy + r }, { x: cx - r * 0.88, y: cy - r * 0.2 }
    ], null, color, 3);
  }
}

function drawNavIcon(key, cx, cy, color) {
  color = color || COLORS.grayLight;
  if (key === 'team') {
    Renderer.drawCircle(cx, cy - 9, 8, null, color, 3);
    Renderer.drawCircle(cx - 17, cy - 4, 6, null, color, 2);
    Renderer.drawCircle(cx + 17, cy - 4, 6, null, color, 2);
    line([{ x: cx - 28, y: cy + 17 }, { x: cx - 22, y: cy + 7 }, { x: cx + 22, y: cy + 7 }, { x: cx + 28, y: cy + 17 }], color, 3);
  } else if (key === 'bag') {
    rect(cx - 19, cy - 14, 38, 32, null, color);
    line([{ x: cx - 10, y: cy - 14 }, { x: cx - 7, y: cy - 22 }, { x: cx + 7, y: cy - 22 }, { x: cx + 10, y: cy - 14 }], color, 3);
  } else if (key === 'save') {
    rect(cx - 18, cy - 20, 36, 40, null, color);
    rect(cx - 8, cy - 20, 16, 13, color, null);
    rect(cx - 10, cy + 3, 20, 12, null, color);
  } else if (key === 'endday') {
    Renderer.drawCircle(cx, cy, 20, null, color, 3);
    line([{ x: cx - 25, y: cy + 18 }, { x: cx + 25, y: cy - 18 }], color, 3);
  } else if (key === 'settings') {
    Renderer.drawCircle(cx, cy, 8, null, color, 3);
    Renderer.drawCircle(cx, cy, 18, null, color, 3);
    for (var i = 0; i < 8; i++) {
      var a = Math.PI * 2 * i / 8;
      line([
        { x: cx + Math.cos(a) * 20, y: cy + Math.sin(a) * 20 },
        { x: cx + Math.cos(a) * 25, y: cy + Math.sin(a) * 25 }
      ], color, 4);
    }
  }
}

function drawCampBackdrop(day) {
  Renderer.fillGradientRect(0, 0, Renderer.designWidth, Renderer.designHeight, '#171c18', '#090c0b');
  for (var i = 0; i < 18; i++) {
    var y = 154 + i * 58;
    var offset = (i * 47 + (day || 1) * 11) % 90;
    line([{ x: -20 + offset, y: y }, { x: 770, y: y - 110 }], 'rgba(174,157,111,0.045)', 2);
  }
  Renderer.fillRect(358, 270, 34, 790, 'rgba(126,113,84,0.08)');
  Renderer.fillRect(24, 1048, 702, 2, 'rgba(174,157,111,0.22)');
}

function drawTitleArtwork() {
  Renderer.fillGradientRect(0, 0, Renderer.designWidth, Renderer.designHeight, '#20251f', '#080a09');
  for (var i = 0; i < 22; i++) {
    var rx = (i * 83 + 29) % 750;
    var ry = 60 + (i * 137) % 650;
    line([{ x: rx, y: ry }, { x: rx - 42, y: ry + 92 }], 'rgba(197,195,185,0.12)', 2);
  }
  Renderer.fillRect(0, 520, 750, 300, 'rgba(6,8,7,0.66)');
  line([{ x: 0, y: 590 }, { x: 160, y: 550 }, { x: 335, y: 575 }, { x: 520, y: 525 }, { x: 750, y: 565 }], '#384139', 7);
  drawFacilityIcon('tower', 590, 490, 180, '#788278', COLORS.amber);
  drawFacilityIcon('wall', 375, 610, 280, '#636b63', COLORS.danger);
  for (var p = 0; p < 3; p++) {
    var px = 270 + p * 95;
    var py = 675 + (p === 1 ? -28 : 0);
    Renderer.drawCircle(px, py - 34, 18, '#080a09', null);
    Renderer.drawPolygon([
      { x: px - 24, y: py - 12 }, { x: px + 24, y: py - 12 }, { x: px + 34, y: py + 72 }, { x: px - 34, y: py + 72 }
    ], '#080a09', null);
  }
  Renderer.fillRect(0, 790, 750, 3, COLORS.danger);
}

module.exports = {
  drawFacilityIcon: drawFacilityIcon,
  drawResourceIcon: drawResourceIcon,
  drawNavIcon: drawNavIcon,
  drawCampBackdrop: drawCampBackdrop,
  drawTitleArtwork: drawTitleArtwork
};
