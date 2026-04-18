const COLORS = {
  bgDark: '#1a1a2e',
  bgDeep: '#16213e',
  bloodRed: '#e94560',
  militaryGreen: '#4a7c59',
  amber: '#f5a623',
  white: '#ffffff',
  grayLight: '#cccccc',
  grayMid: '#888888',
  grayDark: '#333333',
  panelBg: 'rgba(22, 33, 62, 0.9)',
  panelBorder: 'rgba(233, 69, 96, 0.6)',
};

const DESIGN_WIDTH = 750;
const DESIGN_HEIGHT = 1334;

let canvas = null;
let ctx = null;
let screenWidth = 0;
let screenHeight = 0;
let scale = 1;

function init() {
  canvas = tap.createCanvas();
  const info = tap.getSystemInfoSync();
  screenWidth = info.screenWidth * info.pixelRatio;
  screenHeight = info.screenHeight * info.pixelRatio;
  canvas.width = screenWidth;
  canvas.height = screenHeight;
  ctx = canvas.getContext('2d');
  scale = screenWidth / DESIGN_WIDTH;
}

function s(val) {
  return val * scale;
}

function clear() {
  ctx.clearRect(0, 0, screenWidth, screenHeight);
}

function fillRect(x, y, w, h, color) {
  ctx.fillStyle = color || COLORS.white;
  ctx.fillRect(s(x), s(y), s(w), s(h));
}

function drawText(text, x, y, options) {
  const opts = options || {};
  const fontSize = opts.fontSize || 28;
  const color = opts.color || COLORS.white;
  const align = opts.align || 'left';
  const baseline = opts.baseline || 'top';
  const maxWidth = opts.maxWidth ? s(opts.maxWidth) : undefined;

  ctx.font = (opts.bold ? 'bold ' : '') + s(fontSize) + 'px sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(text, s(x), s(y), maxWidth);
}

function drawImage(image, x, y, w, h) {
  if (!image) return;
  ctx.drawImage(image, s(x), s(y), s(w), s(h));
}

function drawRoundRect(x, y, w, h, radius, fillColor, strokeColor) {
  const sx = s(x), sy = s(y), sw = s(w), sh = s(h), sr = s(radius);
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

  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = s(2);
    ctx.stroke();
  }
}

function drawPanel(x, y, w, h, options) {
  const opts = options || {};
  const bg = opts.bg || COLORS.panelBg;
  const border = opts.border || COLORS.panelBorder;
  const radius = opts.radius || 12;

  drawRoundRect(x, y, w, h, radius, bg, border);

  if (opts.title) {
    drawText(opts.title, x + w / 2, y + 16, {
      fontSize: opts.titleSize || 30,
      color: opts.titleColor || COLORS.amber,
      align: 'center',
      bold: true,
    });
  }
}

module.exports = {
  COLORS: COLORS,
  designWidth: DESIGN_WIDTH,
  designHeight: DESIGN_HEIGHT,
  get screenWidth() { return screenWidth; },
  get screenHeight() { return screenHeight; },
  get scale() { return scale; },
  get ctx() { return ctx; },
  get canvas() { return canvas; },
  init: init,
  s: s,
  clear: clear,
  fillRect: fillRect,
  drawText: drawText,
  drawImage: drawImage,
  drawRoundRect: drawRoundRect,
  drawPanel: drawPanel,
};
