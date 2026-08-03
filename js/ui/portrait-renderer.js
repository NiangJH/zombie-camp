var Renderer = require('../core/renderer');
var Characters = require('../data/characters');

var COLORS = Renderer.COLORS;
var RARITY_COLORS = { N: '#777b74', R: '#4e7fa4', SR: '#8b5aa8', SSR: '#d4a44d' };

function findCharacter(subject) {
  var id = subject && (subject.charId || subject.id);
  for (var i = 0; i < Characters.length; i++) {
    if (Characters[i].id === id) return Characters[i];
  }
  return subject || null;
}

function ellipse(cx, cy, rx, ry, fill, stroke, width) {
  var ctx = Renderer.ctx;
  ctx.save();
  ctx.translate(Renderer.s(cx), Renderer.s(cy));
  ctx.scale(Renderer.s(rx), Renderer.s(ry));
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = (width || 2) / Math.max(rx, ry);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFaceShape(type, cx, cy, faceW, faceH, fill, stroke, width) {
  if (type !== 'v' && type !== 'square') {
    ellipse(cx, cy, faceW * 0.52, faceH * 0.52, fill, stroke, width);
    return;
  }

  var ctx = Renderer.ctx;
  var sx = Renderer.s(cx);
  var sy = Renderer.s(cy);
  var rx = Renderer.s(faceW * 0.52);
  var ry = Renderer.s(faceH * 0.52);
  ctx.save();
  ctx.beginPath();
  if (type === 'v') {
    ctx.moveTo(sx, sy - ry);
    ctx.bezierCurveTo(sx + rx * 0.78, sy - ry, sx + rx, sy - ry * 0.3, sx + rx * 0.82, sy + ry * 0.28);
    ctx.bezierCurveTo(sx + rx * 0.66, sy + ry * 0.64, sx + rx * 0.28, sy + ry * 0.88, sx, sy + ry);
    ctx.bezierCurveTo(sx - rx * 0.28, sy + ry * 0.88, sx - rx * 0.66, sy + ry * 0.64, sx - rx * 0.82, sy + ry * 0.28);
    ctx.bezierCurveTo(sx - rx, sy - ry * 0.3, sx - rx * 0.78, sy - ry, sx, sy - ry);
  } else {
    ctx.moveTo(sx - rx * 0.7, sy - ry);
    ctx.quadraticCurveTo(sx - rx, sy - ry * 0.82, sx - rx, sy - ry * 0.48);
    ctx.lineTo(sx - rx * 0.9, sy + ry * 0.58);
    ctx.quadraticCurveTo(sx - rx * 0.86, sy + ry * 0.88, sx - rx * 0.68, sy + ry * 0.92);
    ctx.lineTo(sx + rx * 0.68, sy + ry * 0.92);
    ctx.quadraticCurveTo(sx + rx * 0.86, sy + ry * 0.88, sx + rx * 0.9, sy + ry * 0.58);
    ctx.lineTo(sx + rx, sy - ry * 0.48);
    ctx.quadraticCurveTo(sx + rx, sy - ry * 0.82, sx + rx * 0.7, sy - ry);
    ctx.closePath();
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Renderer.s(width || 2);
    ctx.stroke();
  }
  ctx.restore();
}

function clipRounded(x, y, w, h, radius) {
  var ctx = Renderer.ctx;
  var sx = Renderer.s(x), sy = Renderer.s(y), sw = Renderer.s(w), sh = Renderer.s(h), sr = Renderer.s(radius);
  ctx.beginPath();
  ctx.moveTo(sx + sr, sy);
  ctx.lineTo(sx + sw - sr, sy);
  ctx.arcTo(sx + sw, sy, sx + sw, sy + sr, sr);
  ctx.lineTo(sx + sw, sy + sh - sr);
  ctx.arcTo(sx + sw, sy + sh, sx + sw - sr, sy + sh, sr);
  ctx.lineTo(sx + sr, sy + sh);
  ctx.arcTo(sx, sy + sh, sx, sy + sh - sr, sr);
  ctx.lineTo(sx, sy + sr);
  ctx.arcTo(sx, sy, sx + sr, sy, sr);
  ctx.closePath();
  ctx.clip();
}

function drawBackdrop(x, y, w, h, appearance, rarityColor) {
  Renderer.fillGradientRect(x, y, w, h, '#303a35', '#111614');
  Renderer.drawCircle(x + w * 0.76, y + h * 0.22, w * 0.2, 'rgba(212,164,77,0.14)', null);
  for (var i = 0; i < 6; i++) {
    var ly = y + h * (0.18 + i * 0.14);
    Renderer.drawLine([
      { x: x - w * 0.05, y: ly },
      { x: x + w * 1.05, y: ly - h * 0.12 }
    ], 'rgba(197,195,185,0.08)', Math.max(1, w * 0.008));
  }
  Renderer.fillRect(x, y + h * 0.84, w, h * 0.16, 'rgba(8,11,10,0.62)');
  Renderer.fillRect(x, y + h * 0.84, w, Math.max(2, h * 0.012), rarityColor);
}

function drawHair(style, cx, headY, faceW, faceH, hair, outline) {
  var top = headY - faceH * 0.48;
  var side = faceW * 0.54;
  if (style === 'bald') {
    Renderer.drawLine([{ x: cx - side * 0.5, y: top + faceH * 0.06 }, { x: cx + side * 0.5, y: top + faceH * 0.03 }], hair, 3);
    return;
  }
  if (style === 'hood') {
    Renderer.drawPolygon([
      { x: cx, y: top - faceH * 0.18 }, { x: cx + side * 1.18, y: top + faceH * 0.28 },
      { x: cx + side * 0.9, y: headY + faceH * 0.4 }, { x: cx - side * 0.9, y: headY + faceH * 0.4 },
      { x: cx - side * 1.18, y: top + faceH * 0.28 }
    ], hair, outline, 3);
    return;
  }
  if (style === 'cap' || style === 'helmet') {
    ellipse(cx, top + faceH * 0.14, side * 0.98, faceH * 0.27, style === 'helmet' ? '#4b5149' : hair, outline, 3);
    Renderer.fillRect(cx - side, top + faceH * 0.14, side * 2, faceH * 0.13, style === 'helmet' ? '#4b5149' : hair);
    Renderer.drawPolygon([
      { x: cx - side * 0.05, y: top + faceH * 0.24 },
      { x: cx + side * 1.26, y: top + faceH * 0.29 },
      { x: cx + side * 0.72, y: top + faceH * 0.38 }
    ], style === 'helmet' ? '#69716a' : hair, outline, 2);
    return;
  }
  if (style === 'long') {
    ellipse(cx - side * 0.88, top + faceH * 0.72, faceW * 0.31, faceH * 0.76, hair, outline, 3);
    ellipse(cx + side * 0.88, top + faceH * 0.72, faceW * 0.31, faceH * 0.76, hair, outline, 3);
    ellipse(cx, top + faceH * 0.28, side * 1.02, faceH * 0.46, hair, outline, 3);
    return;
  }
  if (style === 'twintail') {
    ellipse(cx - side * 1.46, top + faceH * 0.72, faceW * 0.23, faceH * 0.5, hair, outline, 3);
    ellipse(cx + side * 1.46, top + faceH * 0.72, faceW * 0.23, faceH * 0.5, hair, outline, 3);
    ellipse(cx - side * 1.08, top + faceH * 0.38, faceW * 0.09, faceH * 0.1, '#8b8170', outline, 2);
    ellipse(cx + side * 1.08, top + faceH * 0.38, faceW * 0.09, faceH * 0.1, '#8b8170', outline, 2);
    ellipse(cx, top + faceH * 0.28, side * 0.98, faceH * 0.43, hair, outline, 3);
    return;
  }
  if (style === 'braid') {
    ellipse(cx, top + faceH * 0.28, side, faceH * 0.43, hair, outline, 3);
    for (var braid = 0; braid < 4; braid++) {
      ellipse(cx + side * (1.2 + braid * 0.04), top + faceH * (0.58 + braid * 0.24), faceW * 0.16, faceH * 0.16, hair, outline, 2);
    }
    return;
  }
  if (style === 'bun') ellipse(cx + side * 0.62, top + faceH * 0.06, faceW * 0.2, faceH * 0.17, hair, outline, 3);
  if (style === 'pony') ellipse(cx + side * 0.9, top + faceH * 0.4, faceW * 0.18, faceH * 0.42, hair, outline, 3);
  if (style === 'bob') {
    ellipse(cx, top + faceH * 0.38, side * 1.05, faceH * 0.52, hair, outline, 3);
  } else {
    ellipse(cx, top + faceH * 0.14, side, faceH * (style === 'buzz' ? 0.2 : 0.3), hair, outline, 3);
    if (style === 'messy') {
      Renderer.drawPolygon([
        { x: cx - side, y: top + faceH * 0.18 }, { x: cx - side * 0.52, y: top - faceH * 0.1 },
        { x: cx - side * 0.1, y: top + faceH * 0.06 }, { x: cx + side * 0.25, y: top - faceH * 0.12 },
        { x: cx + side, y: top + faceH * 0.2 }
      ], hair, outline, 2);
    }
    if (style === 'side') {
      Renderer.drawPolygon([
        { x: cx - side, y: top + faceH * 0.18 }, { x: cx + side, y: top + faceH * 0.08 },
        { x: cx + side * 0.35, y: top + faceH * 0.42 }
      ], hair, null);
    }
  }
}

function drawFrontHair(style, cx, headY, faceW, faceH, hair, outline) {
  if (style !== 'long' && style !== 'twintail' && style !== 'braid') return;
  var top = headY - faceH * 0.48;
  var side = faceW * 0.54;
  ellipse(cx, top + faceH * 0.1, side * 0.98, faceH * 0.2, hair, outline, 3);
  Renderer.drawPolygon([
    { x: cx - side * 0.98, y: top + faceH * 0.1 },
    { x: cx - side * 0.32, y: top + faceH * 0.34 },
    { x: cx + side * 0.08, y: top + faceH * 0.16 },
    { x: cx + side * 0.98, y: top + faceH * 0.12 }
  ], hair, null);
}

function drawAccessory(type, cx, eyeY, faceW, faceH, accent, outline) {
  var eyeGap = faceW * 0.24;
  if (type === 'glasses' || type === 'goggles') {
    var rw = faceW * (type === 'goggles' ? 0.23 : 0.2);
    ellipse(cx - eyeGap, eyeY, rw, faceH * 0.1, null, type === 'goggles' ? accent : outline, 3);
    ellipse(cx + eyeGap, eyeY, rw, faceH * 0.1, null, type === 'goggles' ? accent : outline, 3);
    Renderer.drawLine([{ x: cx - eyeGap + rw, y: eyeY }, { x: cx + eyeGap - rw, y: eyeY }], outline, 2);
  } else if (type === 'eyepatch') {
    ellipse(cx + eyeGap, eyeY, faceW * 0.19, faceH * 0.12, outline, null);
    Renderer.drawLine([{ x: cx - faceW * 0.48, y: eyeY - faceH * 0.1 }, { x: cx + faceW * 0.48, y: eyeY + faceH * 0.08 }], outline, 3);
  } else if (type === 'scar') {
    Renderer.drawLine([
      { x: cx + eyeGap * 0.45, y: eyeY - faceH * 0.16 },
      { x: cx + eyeGap * 0.78, y: eyeY + faceH * 0.22 }
    ], '#7b3f35', 3);
  } else if (type === 'mask') {
    Renderer.drawPolygon([
      { x: cx - faceW * 0.38, y: eyeY + faceH * 0.18 }, { x: cx + faceW * 0.38, y: eyeY + faceH * 0.18 },
      { x: cx + faceW * 0.28, y: eyeY + faceH * 0.48 }, { x: cx, y: eyeY + faceH * 0.58 },
      { x: cx - faceW * 0.28, y: eyeY + faceH * 0.48 }
    ], '#d8d5ca', outline, 2);
    for (var i = -1; i <= 1; i++) Renderer.drawLine([{ x: cx - faceW * 0.22, y: eyeY + faceH * (0.3 + i * 0.06) }, { x: cx + faceW * 0.22, y: eyeY + faceH * (0.3 + i * 0.06) }], '#8d928b', 1);
  } else if (type === 'bandage') {
    Renderer.drawPolygon([
      { x: cx - faceW * 0.48, y: eyeY + faceH * 0.18 }, { x: cx - faceW * 0.18, y: eyeY + faceH * 0.12 },
      { x: cx - faceW * 0.1, y: eyeY + faceH * 0.26 }, { x: cx - faceW * 0.42, y: eyeY + faceH * 0.32 }
    ], '#d2c9ae', null);
  }
}

function draw(subject, x, y, w, h, opts) {
  var character = findCharacter(subject);
  if (!character) return false;
  var appearance = character.appearance || {};
  var rarity = character.rarity || subject.rarity || 'N';
  var rarityColor = RARITY_COLORS[rarity] || RARITY_COLORS.N;
  var outline = '#151715';
  var ctx = Renderer.ctx;
  var options = opts || {};

  ctx.save();
  clipRounded(x, y, w, h, options.radius || 6);
  drawBackdrop(x, y, w, h, appearance, rarityColor);

  var cx = x + w * 0.5;
  var faceW = w * (appearance.face === 'round' ? 0.47 : appearance.face === 'long' ? 0.4 : appearance.face === 'square' ? 0.47 : appearance.face === 'v' ? 0.43 : 0.44);
  var faceH = h * (appearance.face === 'long' ? 0.45 : appearance.face === 'square' ? 0.4 : appearance.face === 'v' ? 0.44 : 0.42);
  var headY = y + h * 0.44;
  var skin = appearance.skin || '#c98f6b';
  var outfit = appearance.outfit || '#4b544d';
  var accent = appearance.accent || COLORS.amber;

  Renderer.drawPolygon([
    { x: x + w * 0.08, y: y + h * 1.02 }, { x: x + w * 0.18, y: y + h * 0.71 },
    { x: cx - w * 0.11, y: y + h * 0.64 }, { x: cx + w * 0.11, y: y + h * 0.64 },
    { x: x + w * 0.82, y: y + h * 0.71 }, { x: x + w * 0.92, y: y + h * 1.02 }
  ], outfit, outline, Math.max(2, w * 0.014));
  Renderer.fillRect(cx - w * 0.075, y + h * 0.59, w * 0.15, h * 0.15, skin);
  Renderer.fillRect(x + w * 0.18, y + h * 0.82, w * 0.64, Math.max(4, h * 0.025), accent);

  var backHair = appearance.hairStyle === 'bob' || appearance.hairStyle === 'hood' ||
    appearance.hairStyle === 'long' || appearance.hairStyle === 'twintail' || appearance.hairStyle === 'braid';
  if (backHair) {
    drawHair(appearance.hairStyle, cx, headY, faceW, faceH, appearance.hair || '#292522', outline);
  }
  drawFaceShape(appearance.face, cx, headY, faceW, faceH, skin, outline, Math.max(2, w * 0.014));
  if (!backHair) {
    drawHair(appearance.hairStyle || 'short', cx, headY, faceW, faceH, appearance.hair || '#292522', outline);
  }
  drawFrontHair(appearance.hairStyle, cx, headY, faceW, faceH, appearance.hair || '#292522', outline);

  var eyeY = headY - faceH * 0.06;
  var eyeGap = faceW * 0.24;
  var eyeRadius = Math.max(2, w * 0.017);
  Renderer.drawCircle(cx - eyeGap, eyeY, eyeRadius, outline, null);
  Renderer.drawCircle(cx + eyeGap, eyeY, eyeRadius, outline, null);
  var browTilt = appearance.expression === 'stern' ? -faceH * 0.04 : appearance.expression === 'wary' ? faceH * 0.03 : 0;
  Renderer.drawLine([{ x: cx - eyeGap - faceW * 0.12, y: eyeY - faceH * 0.13 - browTilt }, { x: cx - eyeGap + faceW * 0.12, y: eyeY - faceH * 0.13 + browTilt }], outline, Math.max(2, w * 0.012));
  Renderer.drawLine([{ x: cx + eyeGap - faceW * 0.12, y: eyeY - faceH * 0.13 + browTilt }, { x: cx + eyeGap + faceW * 0.12, y: eyeY - faceH * 0.13 - browTilt }], outline, Math.max(2, w * 0.012));
  Renderer.drawLine([{ x: cx, y: eyeY + faceH * 0.03 }, { x: cx - faceW * 0.04, y: eyeY + faceH * 0.2 }, { x: cx + faceW * 0.04, y: eyeY + faceH * 0.21 }], '#8f5d48', Math.max(1, w * 0.009));

  var mouthY = eyeY + faceH * 0.34;
  if (appearance.expression === 'cheerful' || appearance.expression === 'warm') {
    Renderer.drawLine([{ x: cx - faceW * 0.14, y: mouthY }, { x: cx, y: mouthY + faceH * 0.05 }, { x: cx + faceW * 0.14, y: mouthY }], '#7b3f35', Math.max(2, w * 0.01));
  } else {
    Renderer.drawLine([{ x: cx - faceW * 0.13, y: mouthY }, { x: cx + faceW * 0.13, y: mouthY }], '#7b3f35', Math.max(2, w * 0.01));
  }

  drawAccessory(appearance.accessory, cx, eyeY, faceW, faceH, accent, outline);
  if (appearance.accessory === 'scarf') {
    Renderer.drawPolygon([
      { x: cx - w * 0.16, y: y + h * 0.65 }, { x: cx + w * 0.16, y: y + h * 0.65 },
      { x: cx + w * 0.2, y: y + h * 0.77 }, { x: cx - w * 0.2, y: y + h * 0.77 }
    ], accent, outline, 2);
  }
  if (appearance.accessory === 'headset') {
    Renderer.drawLine([{ x: cx - faceW * 0.56, y: eyeY - faceH * 0.25 }, { x: cx - faceW * 0.64, y: eyeY + faceH * 0.2 }], outline, 4);
    Renderer.drawCircle(cx - faceW * 0.62, eyeY + faceH * 0.22, faceW * 0.08, accent, outline, 2);
  }

  ctx.restore();
  Renderer.drawRoundRect(x, y, w, h, options.radius || 6, null, rarityColor);
  if (options.showRarity !== false) {
    Renderer.drawRoundRect(x + 8, y + 8, Math.max(34, w * 0.19), Math.max(24, h * 0.09), 3, rarityColor, null);
    Renderer.drawText(rarity, x + 8 + Math.max(34, w * 0.19) / 2, y + 8 + Math.max(24, h * 0.09) / 2, {
      fontSize: Math.max(13, Math.min(21, w * 0.075)), color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
  }
  return true;
}

module.exports = {
  draw: draw,
  getRarityColor: function (rarity) { return RARITY_COLORS[rarity] || RARITY_COLORS.N; }
};
