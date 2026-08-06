const COLORS = {
  bgDark: '#0d100f',
  bgDeep: '#151b18',
  bloodRed: '#c9513d',
  militaryGreen: '#526c4f',
  amber: '#d4a44d',
  white: '#f0ede3',
  grayLight: '#c5c3b9',
  grayMid: '#777b74',
  grayDark: '#2a2f2c',
  surface: '#1b221f',
  surfaceRaised: '#232b27',
  success: '#6f9870',
  danger: '#c9513d',
  panelBg: 'rgba(24, 31, 28, 0.97)',
  panelBorder: 'rgba(174, 157, 111, 0.52)',
};

const DESIGN_WIDTH = 750;
const DESIGN_HEIGHT = 1334;

let canvas = null;
let ctx = null;
let screenWidth = 0;
let screenHeight = 0;
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function calculateViewportLayout(width, height) {
  const viewportWidth = Math.max(1, Number(width) || DESIGN_WIDTH);
  const viewportHeight = Math.max(1, Number(height) || DESIGN_HEIGHT);
  const viewportScale = Math.min(
    viewportWidth / DESIGN_WIDTH,
    viewportHeight / DESIGN_HEIGHT
  );
  return {
    scale: viewportScale,
    offsetX: Math.max(0, (viewportWidth - DESIGN_WIDTH * viewportScale) / 2),
    offsetY: Math.max(0, (viewportHeight - DESIGN_HEIGHT * viewportScale) / 2),
    contentWidth: DESIGN_WIDTH * viewportScale,
    contentHeight: DESIGN_HEIGHT * viewportScale,
  };
}

function init() {
  canvas = tap.createCanvas();
  const info = tap.getSystemInfoSync();
  screenWidth = info.screenWidth * info.pixelRatio;
  screenHeight = info.screenHeight * info.pixelRatio;
  canvas.width = screenWidth;
  canvas.height = screenHeight;
  ctx = canvas.getContext('2d');
  const layout = calculateViewportLayout(screenWidth, screenHeight);
  scale = layout.scale;
  offsetX = layout.offsetX;
  offsetY = layout.offsetY;
  ctx.setTransform(1, 0, 0, 1, offsetX, offsetY);
}

function s(val) {
  return val * scale;
}

function clear() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#080a09';
  ctx.fillRect(0, 0, screenWidth, screenHeight);
  ctx.restore();
}

function fillRect(x, y, w, h, color) {
  ctx.fillStyle = color || COLORS.white;
  ctx.fillRect(s(x), s(y), s(w), s(h));
}

function fillGradientRect(x, y, w, h, topColor, bottomColor) {
  const gradient = ctx.createLinearGradient(0, s(y), 0, s(y + h));
  gradient.addColorStop(0, topColor);
  gradient.addColorStop(1, bottomColor);
  ctx.fillStyle = gradient;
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

function measureText(text, options) {
  const opts = options || {};
  const fontSize = opts.fontSize || 28;
  ctx.font = (opts.bold ? 'bold ' : '') + s(fontSize) + 'px sans-serif';
  return ctx.measureText(String(text || '')).width / scale;
}

function wrapText(text, maxWidth, options) {
  const sourceLines = String(text == null ? '' : text).split('\n');
  const result = [];
  const trailingPunctuation = '，。；：！？、）》】”’';
  for (let lineIndex = 0; lineIndex < sourceLines.length; lineIndex++) {
    const source = sourceLines[lineIndex];
    if (!source) {
      result.push('');
      continue;
    }
    let current = '';
    for (let i = 0; i < source.length; i++) {
      const next = source.charAt(i);
      const candidate = current + next;
      if (!current || measureText(candidate, options) <= maxWidth || trailingPunctuation.indexOf(next) !== -1) {
        current = candidate;
      } else {
        result.push(current);
        current = next;
      }
    }
    if (current) result.push(current);
  }
  return result.length ? result : [''];
}

function drawImage(image, x, y, w, h) {
  if (!image) return;
  ctx.drawImage(image, s(x), s(y), s(w), s(h));
}

function drawCircle(x, y, radius, fillColor, strokeColor, lineWidth) {
  ctx.beginPath();
  ctx.arc(s(x), s(y), s(radius), 0, Math.PI * 2);
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = s(lineWidth || 2);
    ctx.stroke();
  }
}

function drawLine(points, color, lineWidth) {
  if (!points || points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(s(points[0].x), s(points[0].y));
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(s(points[i].x), s(points[i].y));
  }
  ctx.strokeStyle = color || COLORS.white;
  ctx.lineWidth = s(lineWidth || 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawPolygon(points, fillColor, strokeColor, lineWidth) {
  if (!points || points.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(s(points[0].x), s(points[0].y));
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(s(points[i].x), s(points[i].y));
  }
  ctx.closePath();
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = s(lineWidth || 2);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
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
  get offsetX() { return offsetX; },
  get offsetY() { return offsetY; },
  get ctx() { return ctx; },
  get canvas() { return canvas; },
  init: init,
  calculateViewportLayout: calculateViewportLayout,
  s: s,
  clear: clear,
  fillRect: fillRect,
  fillGradientRect: fillGradientRect,
  drawText: drawText,
  measureText: measureText,
  wrapText: wrapText,
  drawImage: drawImage,
  drawCircle: drawCircle,
  drawLine: drawLine,
  drawPolygon: drawPolygon,
  drawRoundRect: drawRoundRect,
  drawPanel: drawPanel,
};
