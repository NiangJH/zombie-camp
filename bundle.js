(function() {
"use strict";
var __modules = {};
var __cache = {};

function __require(id) {
  if (__cache[id]) return __cache[id].exports;
  var mod = { exports: {} };
  __cache[id] = mod;
  __modules[id](mod, mod.exports, function(path) {
    return __require(__resolve(id, path));
  });
  return mod.exports;
}

function __resolve(from, req) {
  var dir = from.indexOf("/") !== -1 ? from.replace(/\/[^\/]*$/, "") : "";
  var parts = (dir ? dir + "/" + req : req).split("/");
  var resolved = [];
  for (var i = 0; i < parts.length; i++) {
    if (parts[i] === "." || parts[i] === "") continue;
    if (parts[i] === "..") { resolved.pop(); continue; }
    resolved.push(parts[i]);
  }
  var p = resolved.join("/");
  if (p.indexOf(".js") === -1) p += ".js";
  return p;
}

__modules["js/core/renderer.js"] = function(module, exports, require) {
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

};

__modules["js/core/input.js"] = function(module, exports, require) {
let Renderer = null;
let regions = {};
let globalTapCallback = null;
let touchStartInfo = null;
let activeDragRegion = null;

const TAP_THRESHOLD_MS = 300;
const TAP_MOVE_TOLERANCE = 20;

function toDesignCoords(x, y) {
  const ratio = Renderer.scale;
  const info = tap.getSystemInfoSync();
  const dpr = info.pixelRatio;
  return {
    x: (x * dpr - Renderer.offsetX) / ratio,
    y: (y * dpr - Renderer.offsetY) / ratio,
  };
}

function hitTest(pos, region) {
  return pos.x >= region.x && pos.x <= region.x + region.w &&
         pos.y >= region.y && pos.y <= region.y + region.h;
}

function handleTouchStart(e) {
  const touch = e.touches[0];
  if (!touch) return;
  touchStartInfo = {
    x: touch.clientX,
    y: touch.clientY,
    time: Date.now(),
  };

  const pos = toDesignCoords(touch.clientX, touch.clientY);
  const keys = Object.keys(regions);
  for (let i = 0; i < keys.length; i++) {
    const region = regions[keys[i]];
    if (!region.drag || !hitTest(pos, region)) continue;
    activeDragRegion = region;
    region.callback(pos.x, pos.y, 'start');
    break;
  }
}

function handleTouchMove(e) {
  if (!activeDragRegion) return;
  const touch = e.touches[0];
  if (!touch) return;
  const pos = toDesignCoords(touch.clientX, touch.clientY);
  activeDragRegion.callback(pos.x, pos.y, 'move');
}

function handleTouchEnd(e) {
  if (!touchStartInfo) return;
  const touch = e.changedTouches[0];
  if (!touch) return;

  if (activeDragRegion) {
    const pos = toDesignCoords(touch.clientX, touch.clientY);
    activeDragRegion.callback(pos.x, pos.y, 'end');
    activeDragRegion = null;
    touchStartInfo = null;
    return;
  }

  const elapsed = Date.now() - touchStartInfo.time;
  const dx = touch.clientX - touchStartInfo.x;
  const dy = touch.clientY - touchStartInfo.y;

  if (elapsed > TAP_THRESHOLD_MS || Math.abs(dx) > TAP_MOVE_TOLERANCE || Math.abs(dy) > TAP_MOVE_TOLERANCE) {
    touchStartInfo = null;
    return;
  }

  const pos = toDesignCoords(touch.clientX, touch.clientY);

  var keys = Object.keys(regions);
    // Check dialog buttons first (prefixed with 'dialog_btn')
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf('dialog_btn') !== 0) continue;
      var region = regions[keys[i]];
      if (hitTest(pos, region) && typeof region.callback === 'function') {
        region.callback(pos);
        touchStartInfo = null;
        return;
      }
    }
    // If dialog overlay is active, block all other input
    if (regions['dialog_overlay']) {
      var overlay = regions['dialog_overlay'];
      if (typeof overlay.callback === 'function') overlay.callback(pos);
      touchStartInfo = null;
      return;
    }
    // Normal region check
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf('dialog_') === 0) continue;
      var region = regions[keys[i]];
      if (hitTest(pos, region) && typeof region.callback === 'function') {
        region.callback(pos);
        touchStartInfo = null;
        return;
      }
    }

  if (globalTapCallback) {
    globalTapCallback(pos);
  }

  touchStartInfo = null;
}

function init() {
  Renderer = require('./renderer');
  tap.onTouchStart(handleTouchStart);
  tap.onTouchMove(handleTouchMove);
  tap.onTouchEnd(handleTouchEnd);
  tap.onTouchCancel(handleTouchEnd);
}

function addTouchRegion(id, x, y, w, h, callback) {
  regions[id] = { x: x, y: y, w: w, h: h, callback: callback };
}

function addDragRegion(id, x, y, w, h, callback) {
  regions[id] = { x: x, y: y, w: w, h: h, callback: callback, drag: true };
}

function removeTouchRegion(id) {
  delete regions[id];
}

function clearAllRegions() {
  regions = {};
  activeDragRegion = null;
}

function onTap(callback) {
  globalTapCallback = callback;
}

function offTap() {
  globalTapCallback = null;
}

module.exports = {
  init: init,
  addTouchRegion: addTouchRegion,
  addDragRegion: addDragRegion,
  removeTouchRegion: removeTouchRegion,
  clearAllRegions: clearAllRegions,
  onTap: onTap,
  offTap: offTap,
};

};

__modules["js/core/audio.js"] = function(module, exports, require) {
var bgmContext = null;
var sfxPool = [];
var bgmVolume = 0.7;
var sfxVolume = 1.0;
var muted = false;

var MAX_SFX_POOL = 5;

function createAudioCtx(src, loop) {
  var audio = tap.createInnerAudioContext();
  audio.src = src;
  audio.loop = !!loop;
  return audio;
}

function playBGM(src) {
  stopBGM();
  bgmContext = createAudioCtx(src, true);
  bgmContext.volume = muted ? 0 : bgmVolume;
  bgmContext.play();
}

function stopBGM() {
  if (bgmContext) {
    bgmContext.stop();
    bgmContext.destroy();
    bgmContext = null;
  }
}

function playSFX(src) {
  cleanSfxPool();

  if (sfxPool.length >= MAX_SFX_POOL) {
    var oldest = sfxPool.shift();
    oldest.stop();
    oldest.destroy();
  }

  var audio = createAudioCtx(src, false);
  audio.volume = muted ? 0 : sfxVolume;
  audio.onEnded(function () {
    var idx = sfxPool.indexOf(audio);
    if (idx !== -1) sfxPool.splice(idx, 1);
    audio.destroy();
  });
  audio.play();
  sfxPool.push(audio);
}

function cleanSfxPool() {
  sfxPool = sfxPool.filter(function (a) {
    return !a._destroyed;
  });
}

function setVolume(bgm, sfx) {
  if (bgm !== undefined) bgmVolume = bgm;
  if (sfx !== undefined) sfxVolume = sfx;
  if (bgmContext && !muted) bgmContext.volume = bgmVolume;
}

function muteAll() {
  muted = true;
  if (bgmContext) bgmContext.volume = 0;
}

function unmuteAll() {
  muted = false;
  if (bgmContext) bgmContext.volume = bgmVolume;
}

module.exports = {
  playBGM: playBGM,
  stopBGM: stopBGM,
  playSFX: playSFX,
  setVolume: setVolume,
  mute: muteAll,
  unmute: unmuteAll,
};

};

__modules["js/data/traits.js"] = function(module, exports, require) {
module.exports = {
  accurate_shot: {
    id: 'accurate_shot', name: '弹壳呼吸',
    desc: '枪响前会把呼吸压进弹壳落地的间隔，射击战力提高12%',
    effects: { shootingAccuracyPercent: 12 }
  },
  decisive: {
    id: 'decisive', name: '三秒决断',
    desc: '允许自己犹豫三秒，随后承担选择的全部后果，任务战力提高10%',
    effects: { missionPowerPercent: 10 }
  },
  cold_blooded: {
    id: 'cold_blooded', name: '冷面止损',
    desc: '危机中把情绪推迟到所有人安全以后，士气损失降低35%',
    effects: { moraleLossReduction: 35 }
  },
  silent_step: {
    id: 'silent_step', name: '藏声',
    desc: '知道哪块玻璃会响，也知道什么时候连呼吸都该放轻，任务遭遇概率降低8%',
    effects: { encounterReduction: 8 }
  },
  steady_hands: {
    id: 'steady_hands', name: '无颤区',
    desc: '双手一旦进入工作范围，恐惧就被隔在指尖之外，治疗速度提高10%',
    effects: { healSpeedPercent: 10 }
  },
  resourceful: {
    id: 'resourceful', name: '废墟拆解',
    desc: '看见的不是废料，而是尚未分离的零件，材料回收提高12%',
    effects: { salvageYieldPercent: 12 }
  },
  sentry_instinct: {
    id: 'sentry_instinct', name: '听墙',
    desc: '从木板受力和铁丝震动里听出防线缺口，驻防战力提高10%',
    effects: { guardPowerPercent: 10 }
  },
  ration_planner: {
    id: 'ration_planner', name: '秤勺',
    desc: '每一勺都让有限食材落到真正需要的人碗里，烹饪材料消耗降低10%',
    effects: { cookingCostReduction: 10 }
  },
  scavenger_eye: {
    id: 'scavenger_eye', name: '余光拾荒',
    desc: '撤离时仍会记住墙缝里最后一件可用物资，任务奖励提高8%',
    effects: { missionRewardPercent: 8 }
  },
  hardiness: {
    id: 'hardiness', name: '长路呼吸',
    desc: '把最难走的一段路拆成一次次呼吸，体力消耗降低8%',
    effects: { staminaCostReduction: 8 }
  },
  iron_will: {
    id: 'iron_will', name: '锚定',
    desc: '用一件必须完成的事把自己钉在崩溃之前，士气不会低于40',
    effects: { moraleFloor: 40 }
  },
  warm_heart: {
    id: 'warm_heart', name: '留灯',
    desc: '总替晚归的人留一盏灯和一句没问出口的话，用餐额外恢复2点士气',
    effects: { mealMoraleBonus: 2 }
  },
  battle_hardened: {
    id: 'battle_hardened', name: '旧伤记忆',
    desc: '身体记得上一次险些致命的错误，个人战力提高8%',
    effects: { combatPowerPercent: 8 }
  }
};

};

__modules["js/data/characters.js"] = function(module, exports, require) {
var TraitCatalog = require('./traits');

var characters = [
  // ===== SSR (5) =====
  {
    id: 'char_001', name: '沈砺', rarity: 'SSR', specialty: 'warrior', age: 39,
    desc: '前消防特勤队长。封桥那夜，他服从命令撤走救援绳，桥另一端还有十二个人；如今每次撤离，他都坚持最后一个离开。',
    baseStats: { atk: 55, def: 45, hp: 180 }
  },
  {
    id: 'char_002', name: '顾闻溪', rarity: 'SSR', specialty: 'doctor', age: 35,
    desc: '市一院创伤外科主任。停电后她借应急灯完成三台手术，却只能从六名伤员中选择三人；她把关心藏进剂量和医嘱，从不许自己说“尽力了”。',
    baseStats: { atk: 20, def: 35, hp: 140 }
  },
  {
    id: 'char_003', name: '周其岳', rarity: 'SSR', specialty: 'artisan', age: 53,
    desc: '退役军械工程师。黑雨当晚，他把报废消防车修成逃生车，自己却错过了家人的最后一通电话；笑话是他留给活人的维修工具。',
    baseStats: { atk: 30, def: 40, hp: 160 }
  },
  {
    id: 'char_004', name: '祁渡', rarity: 'SSR', specialty: 'shooter', age: 30,
    desc: '曾替白塔处理“异常广播”的行动员。他知道哪些频率能牵动尸群，也知道三号营地为何从地图上消失；加入七号，是为了偿还一条没敢违抗的命令。',
    baseStats: { atk: 65, def: 25, hp: 120 }
  },
  {
    id: 'char_005', name: '罗秉衡', rarity: 'SSR', specialty: 'leader', age: 49,
    desc: '前区应急办主任。两千人因他的撤离表活了下来，另一些名字被他亲手划掉；他仍相信秩序能救人，只是不再相信制定秩序的人天然正确。',
    baseStats: { atk: 25, def: 50, hp: 170 }
  },

  // ===== SR (7) =====
  {
    id: 'char_006', name: '许栀', rarity: 'SR', specialty: 'doctor', age: 25,
    desc: '急诊护士。她会记住每个伤员怕疼时握住哪根手指，却不肯谈自己背着陌生老人走过三公里后失去的那位弟弟。',
    baseStats: { atk: 18, def: 28, hp: 110 }
  },
  {
    id: 'char_007', name: '韩松野', rarity: 'SR', specialty: 'scout', age: 36,
    desc: '自然保护区巡护员。比起承诺，他更信泥里的鞋印和折断的草茎；曾因等待确认错过救人时机，此后每次侦察都会给自己设一条决断线。',
    baseStats: { atk: 35, def: 22, hp: 100 }
  },
  {
    id: 'char_008', name: '蒋铸', rarity: 'SR', specialty: 'artisan', age: 46,
    desc: '锻造厂老师傅。嘴上嫌每件废料“不成器”，手里却从不丢掉一块还能用的钢；他修东西慢，因为见过一颗偷工减料的铆钉害死整班工友。',
    baseStats: { atk: 28, def: 35, hp: 120 }
  },
  {
    id: 'char_009', name: '唐至味', rarity: 'SR', specialty: 'chef', age: 41,
    desc: '酒店宴会主厨。物资越少，他越认真摆盘，因为母亲失智后只会在闻到葱油时叫出他的名字；他相信味觉能把人从恐惧里短暂领回来。',
    baseStats: { atk: 15, def: 25, hp: 110 }
  },
  {
    id: 'char_010', name: '岳岚', rarity: 'SR', specialty: 'warrior', age: 29,
    desc: '特警突击手。她在队友感染后执行了清场命令，从此厌恶“必要牺牲”这四个字；危险来时，她仍会站到最前面，只是要求每道命令都说清代价。',
    baseStats: { atk: 40, def: 30, hp: 115 }
  },
  {
    id: 'char_011', name: '周弥', rarity: 'SR', specialty: 'artisan', age: 27,
    desc: '通信设备工程师。面对人群会把句子说碎，面对电路却能听出一枚电容的杂音；黑雨前她参与维护白塔中继网，记得系统里不该存在的零号频段。',
    baseStats: { atk: 22, def: 28, hp: 105 }
  },
  {
    id: 'char_012', name: '苏见晴', rarity: 'SR', specialty: 'lucky', age: 22,
    desc: '地质系学生。她总能从塌墙、积水和裂缝里找到生路，却坚持那只是观察，不是好运；书包里装着一瓶黑雨样本和一张没寄出的休学申请。',
    baseStats: { atk: 20, def: 20, hp: 95 }
  },

  // ===== R (8) =====
  {
    id: 'char_013', name: '杨越川', rarity: 'R', specialty: 'scout', age: 27,
    desc: '同城配送员。城市在他脑中不是地图，而是门禁坏掉的小区、能翻过去的院墙和愿意留后门的店主；他仍保留着最后一单无人签收的药。',
    baseStats: { atk: 20, def: 18, hp: 85 }
  },
  {
    id: 'char_014', name: '刘峥', rarity: 'R', specialty: 'warrior', age: 33,
    desc: '退伍后做商场安保。说话前总要停半拍，不是迟钝，而是在确认自己能做到；他答应护送的第一家人没能抵达避难点，这让每句承诺都变得很重。',
    baseStats: { atk: 25, def: 20, hp: 90 }
  },
  {
    id: 'char_015', name: '孙芳菲', rarity: 'R', specialty: 'doctor', age: 31,
    desc: '社区兽医。她能冷静处理撕裂伤，却会为每个没能救下的生命保留一块写名字的纱布；她常说人与动物不同，疼的时候却都只想有人在旁边。',
    baseStats: { atk: 15, def: 18, hp: 80 }
  },
  {
    id: 'char_016', name: '陈满仓', rarity: 'R', specialty: 'chef', age: 43,
    desc: '夜市烧烤摊主。越害怕越爱讲笑话，收摊时却会反复数空凳子；他把最后一罐孜然看得比酒珍贵，因为那是旧日烟火气最直接的证据。',
    baseStats: { atk: 18, def: 16, hp: 75 }
  },
  {
    id: 'char_017', name: '杜守义', rarity: 'R', specialty: 'warrior', age: 37,
    desc: '住宅区门岗。撤离前他逐栋敲门，最后才发现自己的妻子已经从另一道门出去找他；他仍每天检查两遍门锁，像是在弥补那次错身。',
    baseStats: { atk: 22, def: 22, hp: 88 }
  },
  {
    id: 'char_018', name: '马照临', rarity: 'R', specialty: 'artisan', age: 32,
    desc: '物业电工。修线路时会把每一步念出声，别人以为他话多，其实那是师父教他的防错清单；师父死在一次无人复核的合闸事故里。',
    baseStats: { atk: 16, def: 17, hp: 78 }
  },
  {
    id: 'char_019', name: '何静宜', rarity: 'R', specialty: 'doctor', age: 38,
    desc: '医院药房主管。她用铅笔记录每一片药的去向，因为灾变首夜有人拿走退烧药换酒；她看似不近人情，却会把自己的止痛份额藏进伤员药袋。',
    baseStats: { atk: 15, def: 15, hp: 72 }
  },
  {
    id: 'char_020', name: '张进山', rarity: 'R', specialty: 'shooter', age: 34,
    desc: '护林队猎手。嘴上把感染者叫“会走的靶”，每次扣扳机前却仍确认对方胸前有没有姓名牌；他粗声大气，是为了不让同伴听见自己的呼吸。',
    baseStats: { atk: 24, def: 16, hp: 82 }
  },

  // ===== N (10) =====
  {
    id: 'char_021', name: '陈默生', rarity: 'N', specialty: 'warrior', age: 28,
    desc: '写字楼临时工。过去没人记得他的工位，灾变后他反而记住了每个同行者的名字；不爱出头，却总在需要搬动伤员时先伸手。',
    baseStats: { atk: 12, def: 10, hp: 60 }
  },
  {
    id: 'char_022', name: '赵栖桥', rarity: 'N', specialty: 'scout', age: 51,
    desc: '在高架桥下生活多年，熟悉城市被体面生活忽略的缝隙。他不喜欢别人叫自己可怜人，也不接受没有回报的施舍。',
    baseStats: { atk: 10, def: 12, hp: 65 }
  },
  {
    id: 'char_023', name: '林豆豆', rarity: 'N', specialty: 'lucky', age: 11,
    desc: '小学五年级学生。她把父母的失踪说成“迟到”，每天在守夜簿背面画一张寻人地图；大人不敢看的狭小角落，她总能发现东西。',
    baseStats: { atk: 8, def: 8, hp: 50 }
  },
  {
    id: 'char_024', name: '乔麦', rarity: 'N', specialty: 'chef', age: 26,
    desc: '超市理货员。听见玻璃碎裂会发抖，却能在黑暗里背出整排食品的日期和位置；她不擅长安慰人，只会默默把更完整的那份递过去。',
    baseStats: { atk: 9, def: 10, hp: 55 }
  },
  {
    id: 'char_025', name: '高驰', rarity: 'N', specialty: 'scout', age: 24,
    desc: '外卖骑手。方向感来自无数次超时申诉，耐力来自不敢停下的人生；他的保温箱里留着一张未完成订单，收货地址正是三号营地。',
    baseStats: { atk: 11, def: 9, hp: 58 }
  },
  {
    id: 'char_026', name: '林砚秋', rarity: 'N', specialty: 'artisan', age: 21,
    desc: '自动化专业学生。理论写满三本笔记，第一次接线仍烧坏了保险；他会为错误脸红，也会拆开重做，直到纸上的公式在现实里亮起灯。',
    baseStats: { atk: 10, def: 10, hp: 55 }
  },
  {
    id: 'char_027', name: '吴桂兰', rarity: 'N', specialty: 'leader', age: 56,
    desc: '社区志愿者。她能用三句话排好领水队伍，也会趁没人时对着失联通讯录逐个拨号；嗓门大，是因为她相信混乱里必须有人让大家听见。',
    baseStats: { atk: 8, def: 12, hp: 62 }
  },
  {
    id: 'char_028', name: '裴烁', rarity: 'N', specialty: 'shooter', age: 17,
    desc: '辍学的网吧少年。瞄准时能迅速计算角度，枪声响后却会手抖；他总拿游戏术语掩饰恐惧，因为承认害怕意味着承认自己还是个孩子。',
    baseStats: { atk: 14, def: 8, hp: 52 }
  },
  {
    id: 'char_029', name: '程野', rarity: 'N', specialty: 'warrior', age: 30,
    desc: '健身房教练。能背人跑过两条街，却会在见血后脸色发白；他不再拍照展示力量，而是每天教体弱的人怎样少受一次伤。',
    baseStats: { atk: 15, def: 12, hp: 63 }
  },
  {
    id: 'char_030', name: '陆怀仁', rarity: 'N', specialty: 'doctor', age: 66,
    desc: '退休中医。嘴上说新设备靠不住，配药前却会请年轻人复核剂量；他固执的是经验必须经得起结果，而不是旧方法天然正确。',
    baseStats: { atk: 8, def: 10, hp: 55 }
  }
];

var PROFILE_VERSION = 5;
var PROFILE_ROWS = [
  ['char_001', '寡言克制，遇险先数出口再数人', '最后撤离', '驻防时战力提高20%', { guardPowerPercent: 20 }, [58, 52, 190], ['male', '#b97855', '#28221f', 'buzz', '#3f4a42', '#c9513d', 'square', 'stern', 'scar']],
  ['char_002', '精确冷静，把关心藏进医嘱和剂量', '无灯手术', '营地治疗速度提高35%', { healSpeedPercent: 35 }, [32, 44, 175], ['female', '#e2ad88', '#342c2a', 'long', '#d8d5ca', '#6f9870', 'v', 'calm', 'mask']],
  ['char_003', '笑声很多，真正难过时反而沉默', '废城机巧', '执行材料回收时产量提高35%', { salvageYieldPercent: 35 }, [40, 50, 185], ['male', '#c98b63', '#5c5148', 'bald', '#6b5846', '#d4a44d', 'round', 'warm', 'goggles']],
  ['char_004', '疏离敏锐，习惯先怀疑命令的来源', '静默校准', '个人战力提高16%', { combatPowerPercent: 16 }, [68, 30, 145], ['male', '#9f694d', '#191817', 'hood', '#252b2b', '#8fa3a1', 'long', 'wary', 'eyepatch']],
  ['char_005', '强势自律，愿意承担秩序带来的怨恨', '十二人之外', '士气不会低于45', { moraleFloor: 45 }, [38, 58, 190], ['male', '#b77d5e', '#34302b', 'side', '#4c5550', '#d4a44d', 'square', 'stern', 'scarf']],

  ['char_006', '温柔倔强，记得每个伤员怕疼的方式', '握住这里', '营地治疗速度提高20%', { healSpeedPercent: 20 }, [26, 36, 145], ['female', '#e3b18d', '#30251f', 'twintail', '#d9d8cf', '#c9513d', 'v', 'warm', 'bandage']],
  ['char_007', '沉默谨慎，会为观察设下决断期限', '折枝寻迹', '任务遭遇危险概率降低12%', { encounterReduction: 12 }, [45, 32, 130], ['male', '#ae7651', '#2a251f', 'cap', '#4c5c45', '#b78b52', 'long', 'wary', 'scarf']],
  ['char_008', '脾气急躁，对承重与连接近乎苛刻', '不废一寸钢', '执行材料回收时产量提高20%', { salvageYieldPercent: 20 }, [38, 44, 150], ['male', '#b87b56', '#302721', 'crop', '#5c4a3e', '#d4a44d', 'square', 'stern', 'goggles']],
  ['char_009', '温厚幽默，习惯用一顿饭替人说话', '记忆的味道', '全员用餐额外恢复3点士气', { mealMoraleBonus: 3 }, [28, 38, 145], ['male', '#c98f67', '#3a3029', 'cap', '#6d5c42', '#d4a44d', 'round', 'cheerful', 'apron']],
  ['char_010', '正直锐利，服从行动但追问每份代价', '第一道门', '驻防时战力提高12%', { guardPowerPercent: 12 }, [52, 40, 145], ['female', '#d7a17d', '#272321', 'pony', '#34433f', '#c9513d', 'square', 'stern', 'scar']],
  ['char_011', '面对人群拘谨，面对设备思路清晰', '听见杂波', '执行材料回收时产量提高20%', { salvageYieldPercent: 20 }, [36, 34, 125], ['male', '#d2a17f', '#24211f', 'messy', '#394749', '#6f9191', 'long', 'calm', 'glasses']],
  ['char_012', '明亮大胆，用观察解释自己的好运', '裂缝寻光', '任务奖励提高15%', { missionRewardPercent: 15 }, [35, 28, 120], ['female', '#e7b68f', '#5a3929', 'long', '#66524c', '#d4a44d', 'v', 'cheerful', 'headset']],

  ['char_013', '急性子，记路靠的是人和生活痕迹', '最后一单', '体力消耗降低10%', { staminaCostReduction: 10 }, [31, 24, 105], ['male', '#c78b67', '#302824', 'cap', '#4b5650', '#d4a44d', 'oval', 'alert', 'headset']],
  ['char_014', '沉稳可靠，不说自己做不到的承诺', '半拍承诺', '驻防时战力提高8%', { guardPowerPercent: 8 }, [38, 30, 120], ['male', '#b77855', '#26221e', 'buzz', '#414a43', '#8b8170', 'square', 'calm', 'scar']],
  ['char_015', '细腻心软，面对伤口时反而镇定', '生命无别', '营地治疗速度提高12%', { healSpeedPercent: 12 }, [25, 30, 110], ['female', '#d9a47f', '#46342c', 'braid', '#cbc7b9', '#6f9870', 'oval', 'warm', 'glasses']],
  ['char_016', '仗义健谈，害怕时会讲更多笑话', '一撮孜然', '全员用餐额外恢复2点士气', { mealMoraleBonus: 2 }, [29, 26, 112], ['male', '#ad704c', '#29221e', 'crop', '#604a3c', '#c9513d', 'round', 'cheerful', 'apron']],
  ['char_017', '尽职谨慎，关门前必定再数一遍人', '两遍门锁', '驻防时战力提高6%', { guardPowerPercent: 6 }, [34, 38, 130], ['male', '#c18965', '#31302b', 'crop', '#3f4642', '#d4a44d', 'square', 'calm', 'cap']],
  ['char_018', '话多手快，用复述步骤抵抗失误', '带电复核', '执行材料回收时产量提高12%', { salvageYieldPercent: 12 }, [28, 29, 105], ['male', '#c98f6c', '#3d3129', 'messy', '#3f5150', '#6f9191', 'oval', 'alert', 'goggles']],
  ['char_019', '严谨克制，宁愿被误解也不浪费药', '铅笔账本', '营地治疗速度提高10%', { healSpeedPercent: 10 }, [23, 27, 100], ['female', '#d6a07c', '#312722', 'bob', '#d4d0c3', '#c9513d', 'v', 'stern', 'glasses']],
  ['char_020', '粗声寡言，每次开枪前仍确认目标身份', '山风停处', '个人战力提高8%', { combatPowerPercent: 8 }, [39, 25, 108], ['male', '#9f6548', '#29231f', 'cap', '#4e493c', '#b78b52', 'square', 'wary', 'scarf']],

  ['char_021', '安静随和，习惯先记住身边人的名字', '无名者伸手', '个人战力提高3%', { combatPowerPercent: 3 }, [22, 18, 82], ['male', '#c78a64', '#342b26', 'short', '#494c46', '#8b8170', 'oval', 'wary', 'bandage']],
  ['char_022', '自尊敏锐，熟悉城市被忽略的缝隙', '桥影地图', '任务遭遇危险概率降低5%', { encounterReduction: 5 }, [18, 24, 95], ['male', '#9c674b', '#50483f', 'messy', '#544c43', '#8b8170', 'long', 'calm', 'hood']],
  ['char_023', '勇敢好奇，把失踪理解成暂时迟到', '地图背面', '任务奖励提高8%', { missionRewardPercent: 8 }, [14, 15, 72], ['male', '#e0ad83', '#33271f', 'cap', '#596153', '#d4a44d', 'round', 'cheerful', 'bandage']],
  ['char_024', '胆怯细心，不会安慰人却会让出好东西', '日期成列', '全员用餐额外恢复1点士气', { mealMoraleBonus: 1 }, [16, 20, 80], ['female', '#dfac86', '#3c2d27', 'twintail', '#55615b', '#c9513d', 'round', 'wary', 'scarf']],
  ['char_025', '急性子，靠持续移动压住心里的慌乱', '不熄火路线', '体力消耗降低8%', { staminaCostReduction: 8 }, [24, 17, 85], ['male', '#c98a63', '#25211f', 'helmet', '#47594f', '#d4a44d', 'oval', 'alert', 'headset']],
  ['char_026', '理想认真，犯错后会拆开重做直到成功', '纸上亮灯', '执行材料回收时产量提高8%', { salvageYieldPercent: 8 }, [18, 18, 82], ['male', '#d8a47f', '#332a24', 'messy', '#465359', '#6f9191', 'long', 'calm', 'glasses']],
  ['char_027', '热心强势，习惯让混乱中的人先排成队', '让人听见', '士气不会低于30', { moraleFloor: 30 }, [17, 25, 92], ['female', '#bf815f', '#4b4038', 'bun', '#665349', '#d4a44d', 'square', 'stern', 'scarf']],
  ['char_028', '嘴硬敏感，用游戏术语遮掩真实恐惧', '准星以后', '个人战力提高5%', { combatPowerPercent: 5 }, [29, 14, 76], ['male', '#d3a17d', '#27231f', 'hood', '#383f45', '#6f9191', 'long', 'wary', 'headset']],
  ['char_029', '外向要强，正在学习承认自己也会害怕', '背负练习', '体力消耗降低5%', { staminaCostReduction: 5 }, [30, 22, 100], ['male', '#a96f50', '#241f1c', 'buzz', '#4d5147', '#c9513d', 'square', 'cheerful', 'bandage']],
  ['char_030', '固执谨慎，相信经验也必须接受复核', '旧方新证', '营地治疗速度提高8%', { healSpeedPercent: 8 }, [15, 23, 88], ['male', '#b77e5d', '#70675e', 'bald', '#5d5749', '#6f9870', 'long', 'calm', 'glasses']]
];

var VOICE_ROWS = {
  char_001: ['短句，先报人数与退路', '先报人数。退路在哪？', '把代价说清，我来收尾。', '标记出口，回程不走同一条线。', '门关之前，再数一遍人。'],
  char_002: ['用精确数据代替安慰', '先报伤情，不要说“还好”。', '能救的人一个也不放弃，药量由我决定。', '每隔十分钟回报一次体征。', '疼就说，忍耐不会让伤口愈合。'],
  char_003: ['用玩笑卸掉压力，谈机器时极认真', '动静不小，至少说明这堆废铁还有脾气。', '给我一刻钟，坏路也能拆出一条活路。', '别踢那根线，我刚说服它继续工作。', '能修的先别扔，人的记性没有零件可靠。'],
  char_004: ['音量很低，永远先核对来源', '别信呼号，先对暗码。', '我会扣下第一枪，直到看清目标。', '屋顶有反光，我们已经被看见了。', '今晚换频，那个杂音在学我们的节奏。'],
  char_005: ['措辞正式，把责任说在命令前面', '我确认接令，也确认后果由我承担。', '先定规则，再谈例外。', '队形不变，掉队的人由最后一组带回。', '秩序不是让人闭嘴，是让每个人知道下一步。'],
  char_006: ['语气温和，要求却不容商量', '把手按在这里，看着我呼吸。', '先救最危险的，不按谁喊得最大声。', '伤员走中间，我来盯他们的脸色。', '今天谁换了药，来我这里报名字。'],
  char_007: ['观察细密，每句话都有时间边界', '新折痕不到半天，附近有人。', '再看三分钟；没有新迹象就撤。', '草叶倒向不对，前面那条路有人走过。', '风会盖住脚步，也会把我们的气味送出去。'],
  char_008: ['语速快，对结构问题毫不客气', '这不是门，是一堆等着砸人的废钢。', '撑十分钟够了，十一分钟谁也别信它。', '靠右走，左边那根梁已经在说遗言。', '谁又拿我的铆钉垫桌脚了？'],
  char_009: ['用食物和旧日味道谈论希望', '先别争，饿着肚子的人听不进道理。', '这口粮能分，但得让每个人知道分给了谁。', '闻到焦味别慌，是我留的路标。', '今晚的汤淡，至少还是热的。'],
  char_010: ['像宣读笔录，关键处会追问', '身份、人数、武器，一项项回答。', '命令我执行，但撤离顺序必须现在说清。', '前方封锁，我去开第一道门。', '站岗不是摆样子，眼睛离开缺口就换人。'],
  char_011: ['对人结巴，对信号流畅', '那、那个……先别说话，底噪里还有一层编码。', '让我把频谱拆开，它不会比人更会撒谎。', '信号在移动，或者发信的人正在被移动。', '别碰旋钮，我刚找到它呼吸的间隔。'],
  char_012: ['明快大胆，总把发现讲成可验证的线索', '好消息：这里有人来过。坏消息：脚印还很新。', '运气只能帮一次，第二次得靠准备。', '我去看那道光，你们盯住我的回程标记。', '裂缝里会透光，前提是先承认墙已经裂了。'],
  char_013: ['说话急，方向感来自生活细节', '这条街我送过单，后门比地图上的近。', '别跟路牌走，跟晾衣绳和油烟口走。', '过两个红棚子右转，那里以前能穿巷。', '最后一单没送到，这次我不让人等。'],
  char_014: ['寡言，承诺总留有现实余地', '我能守半小时，更多不敢答应。', '做得到的我点头，做不到的现在就说。', '我走最后，谁慢了喊一声。', '门轴上过油了，今晚不会替我们报警。'],
  char_015: ['对生命一视同仁，解释伤情很细', '伤口边缘发热，先处理，别等它恶化。', '药不多，但该用的时候省下来就是浪费。', '脚印里有血，伤者走不了太快。', '活物怕疼的样子都一样。'],
  char_016: ['越害怕越爱讲笑话，认真时突然安静', '听这动静，客人不少，可惜今天没备桌。', '我先把火引开，你们端主菜——我是说物资。', '别笑，这撮孜然真能盖住血腥味。', '能吃热饭的人，明天才有力气继续怕。'],
  char_017: ['像交接班记录，事事复核两遍', '人数我点过了，再点一遍就出发。', '锁一道不算锁，退路一道也不算退路。', '前门闭合，侧门留人，口令不变。', '少一个人都不叫关门。'],
  char_018: ['靠复述步骤保持镇定', '先断电，再验线，然后才轮到手。', '我说一遍，你们复述一遍，错在这里比慢更贵。', '红线别踩，蓝线也别踩——干脆跟我脚印走。', '设备没坏，它只是被错误使用太久了。'],
  char_019: ['语气冷硬，所有判断都落在账本上', '伤者三人，药只够两人完整疗程。', '先保住能恶化的伤，情绪不能替代剂量。', '沿途用药全部记账，回去我要核对。', '我不是舍不得药，我是怕明天没有药。'],
  char_020: ['粗声慢语，开枪前必问身份', '站住，报名字。再往前一步我才举枪。', '看清是人还是尸，再谈快不快。', '山里迷路看风，城里迷路看谁在撒谎。', '枪口放低，营地里不该靠恐惧认路。'],
  char_021: ['话少，称呼别人时一定带名字', '我记得这个声音，上次不是从这个方向来的。', '你们定，我把需要搬的人带回来。', '路不熟，但我记住了每个人走过的位置。', '名字写进簿子，就不算没人知道。'],
  char_022: ['克制敏感，擅长指出城市盲区', '桥下有人住过，灰还没凉透。', '正门给有钥匙的人走，我们走没人看的地方。', '排水渠通向后街，只是得低着头。', '城市从不只有地图上那一层。'],
  char_023: ['把危险说成探险，但从不丢下别人', '我找到新箭头了，不是我们画的！', '可以去看，但要先系好回来的绳子。', '地图背面还有路，只是大人以前没画。', '迟到的人也会回来，我们得留盏灯。'],
  char_024: ['声音很轻，用具体物品表达关心', '罐头日期还行，这盒留给伤员吧。', '我、我可以少拿一点，但别让他们空着手。', '包装纸是新的，附近可能还有人。', '我把最好的一份放在最上面了。'],
  char_025: ['句子像发动机一样不停顿', '路线有三条最短那条堵了第二条会响第三条跟我走。', '别停，停下来脑子就会把坏事都想一遍。', '我先绕一圈，回来之前别挪标记。', '车不熄火，人就还有下一站。'],
  char_026: ['认真解释原理，犯错时直接承认', '图纸上能通，现场还得重新量。', '刚才那次是我算错了；拆开重做。', '这盏灯亮起前，谁都别碰裸线。', '纸上的光不算光，点亮了才算。'],
  char_027: ['嗓门洪亮，把混乱快速排成秩序', '听我说！伤员左边，能走的右边，别挤！', '一个个来，谁都不会因为喊得小声被漏掉。', '前后各一排，中间留给抬担架的。', '有名字就报名字，没名字也先领水。'],
  char_028: ['满口战术术语，关键时刻会露出少年气', '前面是高危区……不是，我不是怕，我在报点。', '我能打中，但第一枪之后你们得提醒我呼吸。', '视野清空，目标还没刷新——还没出现。', '今天命中率不错，手只抖了两次。'],
  char_029: ['故作轻松，行动上总主动承担重量', '这点东西我一个人背，别跟我抢表现。', '我能扛，但见血了记得提醒我看别处。', '重的给我，跑得慢的跟在我影子里。', '力气不是摆出来的，是有人走不动时用的。'],
  char_030: ['慢条斯理，旧经验后面总跟一句复核', '先看舌色——算了，先量体温，两个都要。', '老办法可用，但剂量让年轻人再核一遍。', '草药认错一味，救命方就会变催命方。', '经验不是免检牌，活下来才算对。']
};

var profiles = {};
for (var p = 0; p < PROFILE_ROWS.length; p++) {
  var row = PROFILE_ROWS[p];
  profiles[row[0]] = {
    personality: row[1],
    trait: { name: row[2], desc: row[3], effects: row[4] },
    baseStats: { atk: row[5][0], def: row[5][1], hp: row[5][2] },
    appearance: {
      gender: row[6][0], skin: row[6][1], hair: row[6][2], hairStyle: row[6][3],
      outfit: row[6][4], accent: row[6][5], face: row[6][6], expression: row[6][7], accessory: row[6][8]
    },
    voice: {
      style: VOICE_ROWS[row[0]][0], contact: VOICE_ROWS[row[0]][1],
      decision: VOICE_ROWS[row[0]][2], travel: VOICE_ROWS[row[0]][3], camp: VOICE_ROWS[row[0]][4]
    }
  };
}

var EXTRA_TRAITS = {
  char_001: ['decisive', 'cold_blooded', 'sentry_instinct'],
  char_002: ['steady_hands', 'cold_blooded', 'decisive'],
  char_003: ['resourceful', 'hardiness', 'decisive'],
  char_004: ['accurate_shot', 'cold_blooded', 'silent_step'],
  char_005: ['decisive', 'iron_will', 'sentry_instinct'],
  char_006: ['steady_hands', 'warm_heart'],
  char_007: ['accurate_shot', 'silent_step'],
  char_008: ['resourceful', 'decisive'],
  char_009: ['ration_planner', 'warm_heart'],
  char_010: ['decisive', 'sentry_instinct'],
  char_011: ['resourceful', 'hardiness'],
  char_012: ['scavenger_eye', 'hardiness'],
  char_013: ['hardiness'],
  char_014: ['decisive'],
  char_015: ['steady_hands'],
  char_016: ['ration_planner'],
  char_017: ['sentry_instinct'],
  char_018: ['resourceful'],
  char_019: ['cold_blooded'],
  char_020: ['accurate_shot']
};

var EXTRA_UNLOCK_STARS = {
  R: [3],
  SR: [1, 3],
  SSR: [1, 2, 4]
};

function cloneTrait(trait) {
  return JSON.parse(JSON.stringify(trait));
}

function buildTraits(character, signatureTrait) {
  var primary = cloneTrait(signatureTrait);
  primary.id = 'signature_' + character.id;
  primary.unlockStar = 1;
  primary.signature = true;
  var result = [primary];
  var ids = EXTRA_TRAITS[character.id] || [];
  var unlockStars = EXTRA_UNLOCK_STARS[character.rarity] || [];
  for (var i = 0; i < ids.length; i++) {
    var definition = TraitCatalog[ids[i]];
    if (!definition) continue;
    var trait = cloneTrait(definition);
    trait.unlockStar = unlockStars[i] || 1;
    result.push(trait);
  }
  return result;
}

for (var i = 0; i < characters.length; i++) {
  var profile = profiles[characters[i].id];
  if (!profile) continue;
  characters[i].profileVersion = PROFILE_VERSION;
  characters[i].personality = profile.personality;
  characters[i].traits = buildTraits(characters[i], profile.trait);
  characters[i].trait = characters[i].traits[0];
  characters[i].baseStats = profile.baseStats;
  characters[i].appearance = profile.appearance;
  characters[i].voice = profile.voice;
}

module.exports = characters;

};

__modules["js/core/storage.js"] = function(module, exports, require) {
var LEGACY_SAVE_KEY = 'saveData';
var SAVE_KEY_PREFIX = 'saveData_slot_';
var MAX_SAVE_SLOTS = 3;
var CURRENT_VERSION = '2.0';
var Characters = require('../data/characters');

function getCharacterProfile(charId) {
  for (var i = 0; i < Characters.length; i++) {
    if (Characters[i].id === charId) return Characters[i];
  }
  return null;
}

function getDefaultState() {
  return {
    version: CURRENT_VERSION,
    saveSlot: 1,
    day: 1,
    money: 0,
    gems: 200,
    buildings: {
      tent: { level: 1, patients: [] },
      dormitory: { level: 1, residents: [] },
      command: { level: 1 },
      radio: { level: 1 },
      tower: { level: 1, guards: [] },
      canteen: { level: 1, food: 20 },
      workshop: { level: 1 },
      wall: { level: 1 },
    },
    members: [],
    fragments: {},
    preparedMeals: {},
    inventory: {
      wood: 10,
      steel: 0,
      cloth: 5,
      food: 20,
      medkit: 1,
      bandage: 0,
      herb: 0,
      herbalMedicine: 0,
      electronics: 0,
      lightAmmo: 0,
      rifleAmmo: 0,
    },
    equipmentBag: [],
    unlockedBlueprints: ['bp_club', 'bp_bow', 'bp_light_ammo'],
    activeMissions: [],
    pendingMissionInteractions: [],
    pendingMissionReports: [],
    dailyMissions: [],
    missionRefreshDay: 0,
    lastMealDay: 0,
    salvage: { day: 0, runs: 0 },
    merchantAvailable: false,
    merchantShop: [],
    missionOpeningHistory: {},
    missionEventHistory: {},
    missionTravelHistory: {},
    gacha: {
      totalPulls: 0,
      srPity: 0,
      ssrPity: 0,
    },
    adCounts: {
      lastResetDay: 0,
      rewarded_ten_pull: 0,
    },
    story: {
      mainQuest: 'quest_001',
      completedQuests: [],
      prologueSeen: false,
      flags: {},
    },
    stats: {
      maxSurvivalDays: 0,
      totalZombiesKilled: 0,
      totalMembersRecruited: 0,
    },
  };
}

function normalizeSlot(slot) {
  var n = parseInt(slot, 10);
  if (!n || n < 1 || n > MAX_SAVE_SLOTS) return 1;
  return n;
}

function slotKey(slot) {
  return SAVE_KEY_PREFIX + normalizeSlot(slot);
}

function migrateLegacySaveIfNeeded() {
  try {
    var legacyRaw = tap.getStorageSync(LEGACY_SAVE_KEY);
    if (!legacyRaw) return;
    var slot1Raw = tap.getStorageSync(slotKey(1));
    if (!slot1Raw) {
      tap.setStorageSync(slotKey(1), legacyRaw);
    }
    tap.setStorageSync(LEGACY_SAVE_KEY, '');
  } catch (e) {}
}

function save(gameState, slot) {
  try {
    migrateLegacySaveIfNeeded();
    if (!gameState) return false;
    var targetSlot = normalizeSlot(slot || gameState.saveSlot || 1);
    gameState.saveSlot = targetSlot;
    gameState.lastSavedAt = Date.now();
    tap.setStorageSync(slotKey(targetSlot), JSON.stringify(gameState));
    return true;
  } catch (e) {
    console.error('Save failed:', e);
    return false;
  }
}

function load(slot) {
  try {
    migrateLegacySaveIfNeeded();
    var raw = tap.getStorageSync(slotKey(slot));
    if (!raw) return null;
    var state = migrate(JSON.parse(raw));
    state.saveSlot = normalizeSlot(slot);
    var migratedRaw = JSON.stringify(state);
    if (migratedRaw !== raw) tap.setStorageSync(slotKey(slot), migratedRaw);
    return state;
  } catch (e) {
    console.error('Load failed:', e);
    return null;
  }
}

function hasSave(slot) {
  try {
    migrateLegacySaveIfNeeded();
    if (slot) {
      return !!tap.getStorageSync(slotKey(slot));
    }
    for (var i = 1; i <= MAX_SAVE_SLOTS; i++) {
      if (tap.getStorageSync(slotKey(i))) return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}

function deleteSave(slot) {
  try {
    migrateLegacySaveIfNeeded();
    if (slot) {
      tap.setStorageSync(slotKey(slot), '');
    } else {
      for (var i = 1; i <= MAX_SAVE_SLOTS; i++) {
        tap.setStorageSync(slotKey(i), '');
      }
    }
    return true;
  } catch (e) {
    return false;
  }
}

function getSaveSlots() {
  migrateLegacySaveIfNeeded();
  var result = [];
  for (var i = 1; i <= MAX_SAVE_SLOTS; i++) {
    var raw = '';
    try {
      raw = tap.getStorageSync(slotKey(i));
    } catch (e) {
      raw = '';
    }
    if (!raw) {
      result.push({ slot: i, hasSave: false, savedAt: 0, day: 0, members: 0, summary: '空档' });
      continue;
    }
    try {
      var state = migrate(JSON.parse(raw));
      var day = state.day || 1;
      var members = (state.members || []).length;
      result.push({
        slot: i,
        hasSave: true,
        savedAt: state.lastSavedAt || 0,
        day: day,
        members: members,
        summary: '第' + day + '天 / 队员' + members + '人'
      });
    } catch (e) {
      result.push({ slot: i, hasSave: true, savedAt: 0, day: 0, members: 0, summary: '存档损坏' });
    }
  }
  return result;
}

function replaceMemberReference(list, oldId, newId) {
  if (!Array.isArray(list)) return;
  var result = [];
  for (var i = 0; i < list.length; i++) {
    var value = list[i] === oldId ? newId : list[i];
    if (result.indexOf(value) === -1) result.push(value);
  }
  list.length = 0;
  for (var j = 0; j < result.length; j++) list.push(result[j]);
}

function remapDuplicateReferences(state, duplicateId, primaryId) {
  var buildings = state.buildings || {};
  replaceMemberReference(buildings.tower && buildings.tower.guards, duplicateId, primaryId);
  replaceMemberReference(buildings.tent && buildings.tent.patients, duplicateId, primaryId);
  replaceMemberReference(buildings.dormitory && buildings.dormitory.residents, duplicateId, primaryId);
  var missions = state.activeMissions || [];
  for (var i = 0; i < missions.length; i++) {
    replaceMemberReference(missions[i].memberIds, duplicateId, primaryId);
  }
}

function preserveDuplicateEquipment(state, primary, duplicate) {
  if (!primary.equipment) primary.equipment = { weapon: null, armor: null };
  var duplicateEquipment = duplicate.equipment || {};
  var slots = ['weapon', 'armor'];
  for (var i = 0; i < slots.length; i++) {
    var slot = slots[i];
    var item = duplicateEquipment[slot];
    if (!item) continue;
    if (!primary.equipment[slot]) {
      primary.equipment[slot] = item;
    } else if (primary.equipment[slot].instanceId !== item.instanceId) {
      state.equipmentBag.push(item);
    }
  }
}

function normalizeAndDedupeMembers(state) {
  var members = state.members || [];
  var uniqueMembers = [];
  var ownedByCharacter = {};
  var fragmentRewards = { N: 5, R: 10, SR: 30, SSR: 80 };
  for (var i = 0; i < members.length; i++) {
    var member = members[i];
    var profile = getCharacterProfile(member.charId || member.id);
    if (!profile) {
      uniqueMembers.push(member);
      continue;
    }
    member.charId = profile.id;
    var primary = ownedByCharacter[profile.id];
    if (!primary) {
      ownedByCharacter[profile.id] = member;
      uniqueMembers.push(member);
      continue;
    }
    primary.star = Math.max(primary.star || 1, member.star || 1);
    primary.level = Math.max(primary.level || 1, member.level || 1);
    primary.exp = Math.max(primary.exp || 0, member.exp || 0);
    preserveDuplicateEquipment(state, primary, member);
    state.fragments[profile.id] = (state.fragments[profile.id] || 0) + (fragmentRewards[profile.rarity] || 5);
    remapDuplicateReferences(state, member.id, primary.id);
  }
  state.members = uniqueMembers;
}

function migrate(state) {
  if (!state || typeof state !== 'object') return getDefaultState();
  mergeMissing(state, getDefaultState());

  if (state.merchantAvailable && Array.isArray(state.merchantShop) && state.merchantShop.length > 0) {
    var hasUnsoldMerchantItem = false;
    for (var ms = 0; ms < state.merchantShop.length; ms++) {
      if (!state.merchantShop[ms].sold) {
        hasUnsoldMerchantItem = true;
        break;
      }
    }
    if (!hasUnsoldMerchantItem) state.merchantShop = [];
  }

  var buildingKeys = ['tent', 'dormitory', 'command', 'radio', 'tower', 'canteen', 'workshop', 'wall'];
  if (!state.buildings) state.buildings = {};
  for (var i = 0; i < buildingKeys.length; i++) {
    var key = buildingKeys[i];
    if (!state.buildings[key]) state.buildings[key] = { level: 1 };
    if (!state.buildings[key].level || state.buildings[key].level < 1) {
      state.buildings[key].level = 1;
    }
  }

  normalizeAndDedupeMembers(state);

  var members = state.members || [];
  for (var j = 0; j < members.length; j++) {
    if (!members[j].id) members[j].id = members[j].charId;
    if (!members[j].equipment) members[j].equipment = { weapon: null, armor: null };
    if (!members[j].relationships) {
      members[j].relationships = { spouse: null, children: [], affinity: {} };
    }
    if (typeof members[j].stamina !== 'number') members[j].stamina = 100;
    if (typeof members[j].morale !== 'number') members[j].morale = 80;
    if (typeof members[j].star !== 'number' || members[j].star < 1) members[j].star = 1;
    if (members[j].star > 5) members[j].star = 5;
    var needsCurrentHp = typeof members[j].currentHp !== 'number';
    var memberOnMission = false;
    var existingMissions = state.activeMissions || [];
    for (var am = 0; am < existingMissions.length; am++) {
      if ((existingMissions[am].memberIds || []).indexOf(members[j].id) !== -1) {
        memberOnMission = true;
        break;
      }
    }
    if (memberOnMission) {
      members[j].status = 'mission';
    } else if (members[j].injury) {
      members[j].status = 'injured';
    } else if (!members[j].status || members[j].status === 'injured') {
      members[j].status = 'idle';
    }

    var profile = getCharacterProfile(members[j].charId || members[j].id);
    if (profile) {
      var needsProfileUpgrade = (members[j].profileVersion || 0) < (profile.profileVersion || 1);
      if (needsProfileUpgrade) {
        members[j].baseStats = cloneValue(profile.baseStats);
        members[j].name = profile.name;
        members[j].rarity = profile.rarity;
        members[j].specialty = profile.specialty;
        members[j].age = profile.age;
        members[j].desc = profile.desc;
      }
      if (needsProfileUpgrade || !members[j].personality) members[j].personality = profile.personality;
      if (needsProfileUpgrade || !members[j].trait) members[j].trait = cloneValue(profile.trait);
      if (needsProfileUpgrade || !members[j].traits) members[j].traits = cloneValue(profile.traits);
      if (needsProfileUpgrade || !members[j].appearance) members[j].appearance = cloneValue(profile.appearance);
      members[j].profileVersion = profile.profileVersion || 1;
    }
    if (needsCurrentHp) {
      var memberStats = members[j].baseStats || members[j].stats || {};
      members[j].currentHp = typeof memberStats.hp === 'number' ? memberStats.hp : 50;
    }
  }

  var activeMissions = state.activeMissions || [];
  for (var k = 0; k < activeMissions.length; k++) {
    if (typeof activeMissions[k].remainingDays !== 'number') activeMissions[k].remainingDays = 1;
    if (!activeMissions[k].supplies) activeMissions[k].supplies = {};
    if (activeMissions[k].supplies.costs) activeMissions[k].supplies = cloneValue(activeMissions[k].supplies.costs);
    if (!activeMissions[k].conditions) activeMissions[k].conditions = { hungerDays: 0, hungerPenalty: 0 };
    if (!activeMissions[k].eventLog) activeMissions[k].eventLog = [];
    if (!activeMissions[k].initialSupplies) activeMissions[k].initialSupplies = cloneValue(activeMissions[k].supplies);
    if (!activeMissions[k].interactionRewards) activeMissions[k].interactionRewards = {};
    if (!activeMissions[k].interactionsUsed) activeMissions[k].interactionsUsed = [];
    if (typeof activeMissions[k].daysElapsed !== 'number') activeMissions[k].daysElapsed = 0;
    var missionType = activeMissions[k].mission && activeMissions[k].mission.type;
    var eventChain = activeMissions[k].eventChain;
    var nextEventIds = eventChain && eventChain.nextEventIds;
    if (missionType && Array.isArray(nextEventIds) && nextEventIds.length === 1) {
      var nextEventId = nextEventIds[0];
      if (nextEventId === missionType + '_pressure_2' || nextEventId === missionType + '_trace_2') {
        eventChain.nextEventIds = [missionType + '_pressure_2', missionType + '_trace_2'];
      } else if (nextEventId === missionType + '_threat_3' || nextEventId === missionType + '_opportunity_3') {
        eventChain.nextEventIds = [missionType + '_threat_3', missionType + '_opportunity_3'];
      } else if (nextEventId === missionType + '_resolution_4' || nextEventId === missionType + '_secret_4') {
        eventChain.nextEventIds = [missionType + '_resolution_4', missionType + '_secret_4'];
      }
    }
  }

  if (!Array.isArray(state.pendingMissionInteractions)) state.pendingMissionInteractions = [];
  if (!Array.isArray(state.pendingMissionReports)) state.pendingMissionReports = [];

  state.version = CURRENT_VERSION;

  return state;
}

function mergeMissing(target, defaults) {
  var keys = Object.keys(defaults);
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var defaultValue = defaults[key];
    if (typeof target[key] === 'undefined' || target[key] === null) {
      target[key] = cloneValue(defaultValue);
    } else if (isPlainObject(target[key]) && isPlainObject(defaultValue)) {
      mergeMissing(target[key], defaultValue);
    }
  }
}

function isPlainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function cloneValue(value) {
  if (!value || typeof value !== 'object') return value;
  return JSON.parse(JSON.stringify(value));
}

module.exports = {
  save: save,
  load: load,
  hasSave: hasSave,
  deleteSave: deleteSave,
  getSaveSlots: getSaveSlots,
  maxSaveSlots: MAX_SAVE_SLOTS,
  getDefaultState: getDefaultState,
};

};

__modules["js/core/game-loop.js"] = function(module, exports, require) {
var Input = require('./input');

var sceneStack = [];
var running = false;
var paused = false;
var lastTime = 0;
var frameCount = 0;
var fpsTime = 0;
var currentFPS = 0;
var rafId = null;

function tick(timestamp) {
  if (!running) return;
  rafId = requestAnimationFrame(tick);

  if (lastTime === 0) lastTime = timestamp;
  var dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  // Clamp delta to avoid spiral after tab-away
  if (dt > 0.1) dt = 0.1;

  // FPS tracking
  frameCount++;
  fpsTime += dt;
  if (fpsTime >= 1) {
    currentFPS = Math.round(frameCount / fpsTime);
    frameCount = 0;
    fpsTime = 0;
  }

  if (paused) return;

  var scene = currentScene();
  if (scene) {
    if (scene.update) scene.update(dt);
    if (scene.render) scene.render();
  }
}

function init() {
  running = true;
  lastTime = 0;
  rafId = requestAnimationFrame(tick);
}

function pushScene(scene) {
  var prev = currentScene();
  if (prev && prev.onExit) prev.onExit();
  Input.clearAllRegions();
  sceneStack.push(scene);
  if (scene.init) scene.init();
  if (scene.onEnter) scene.onEnter();
}

function popScene() {
  var scene = sceneStack.pop();
  if (scene && scene.onExit) scene.onExit();
  Input.clearAllRegions();
  var next = currentScene();
  if (next && next.onEnter) next.onEnter();
  return scene;
}

function replaceScene(scene) {
  var old = sceneStack.pop();
  if (old && old.onExit) old.onExit();
  Input.clearAllRegions();
  sceneStack.push(scene);
  if (scene.init) scene.init();
  if (scene.onEnter) scene.onEnter();
}

function currentScene() {
  return sceneStack.length > 0 ? sceneStack[sceneStack.length - 1] : null;
}

function getFPS() {
  return currentFPS;
}

function pause() {
  paused = true;
}

function resume() {
  paused = false;
}

module.exports = {
  init: init,
  pushScene: pushScene,
  popScene: popScene,
  replaceScene: replaceScene,
  currentScene: currentScene,
  getFPS: getFPS,
  pause: pause,
  resume: resume,
};

};

__modules["js/ui/camp-visuals.js"] = function(module, exports, require) {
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

};

__modules["js/config/build-info.js"] = function(module, exports, require) {
module.exports = {
  version: '1.0.4',
  id: '1.0.4+20260806081450.f5b325d',
  git: 'f5b325d',
  builtAt: '20260806081450'
};

};

__modules["js/scenes/save-slots-scene.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var Storage = require('../core/storage');
var GameLoop = require('../core/game-loop');
var CampVisuals = require('../ui/camp-visuals');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;
var SLOT_X = 24;
var SLOT_W = DW - 48;
var SLOT_H = 150;
var SLOT_GAP = 18;
var SLOT_TOP = 278;

function pad2(n) {
  return n < 10 ? '0' + n : '' + n;
}

function formatTime(ts) {
  if (!ts) return '--';
  var d = new Date(ts);
  if (isNaN(d.getTime())) return '--';
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
    ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

function create(opts) {
  var options = opts || {};
  var mode = options.mode || 'load'; // load | save | delete
  var stateToSave = options.gameState || null;
  var slots = [];

  function titleText() {
    if (mode === 'save') return '选择存档档位';
    if (mode === 'delete') return '删除存档';
    return '读取存档';
  }

  function actionHint() {
    if (mode === 'save') return '点击档位执行保存（会覆盖原档）';
    if (mode === 'delete') return '点击档位执行删除';
    return '点击档位读取存档';
  }

  function refreshSlots() {
    slots = Storage.getSaveSlots();
  }

  function goBack() {
    if (typeof options.onBack === 'function') {
      options.onBack();
    }
  }

  function handleSlotTap(slotInfo) {
    if (mode === 'load') {
      if (!slotInfo.hasSave) return;
      var loaded = Storage.load(slotInfo.slot);
      if (!loaded) return;
      if (typeof options.onLoad === 'function') {
        options.onLoad(loaded, slotInfo.slot);
      }
      return;
    }

    if (mode === 'save') {
      if (!stateToSave) return;
      var ok = Storage.save(stateToSave, slotInfo.slot);
      if (!ok) return;
      if (typeof options.onSaved === 'function') {
        options.onSaved(slotInfo.slot);
      } else {
        refreshSlots();
        registerRegions();
      }
      return;
    }

    if (mode === 'delete') {
      if (!slotInfo.hasSave) return;
      Storage.deleteSave(slotInfo.slot);
      refreshSlots();
      registerRegions();
      if (typeof options.onDeleted === 'function') {
        options.onDeleted(slotInfo.slot);
      }
    }
  }

  function registerRegions() {
    Input.clearAllRegions();

    for (var i = 0; i < slots.length; i++) {
      (function (index) {
        var y = SLOT_TOP + index * (SLOT_H + SLOT_GAP);
        Input.addTouchRegion('save_slot_' + index, SLOT_X, y, SLOT_W, SLOT_H, function () {
          handleSlotTap(slots[index]);
        });
      })(i);
    }

    Input.addTouchRegion('save_back', 24, DH - 118, 190, 68, function () {
      goBack();
    });
  }

  function init() {
    refreshSlots();
    registerRegions();
  }

  function onEnter() {
    refreshSlots();
    registerRegions();
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update() {}

  function render() {
    Renderer.clear();
    CampVisuals.drawCampBackdrop(1);
    Renderer.fillRect(0, 0, DW, 224, 'rgba(11,14,13,0.94)');
    Renderer.fillRect(24, 222, 702, 2, COLORS.danger);
    Renderer.drawText('OUTPOST ARCHIVE / 03 SLOTS', 24, 42, {
      fontSize: 17, color: COLORS.amber, bold: true
    });
    Renderer.drawText(titleText(), 24, 82, {
      fontSize: 44, color: COLORS.white, bold: true
    });
    Renderer.drawText(actionHint(), 24, 153, {
      fontSize: 21, color: COLORS.grayLight
    });

    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var y = SLOT_TOP + i * (SLOT_H + SLOT_GAP);
      var bg = slot.hasSave ? 'rgba(27,34,31,0.97)' : 'rgba(20,24,22,0.82)';
      var border = slot.hasSave ? COLORS.panelBorder : COLORS.grayDark;
      Renderer.drawRoundRect(SLOT_X, y, SLOT_W, SLOT_H, 5, bg, border);
      Renderer.fillRect(SLOT_X, y, 6, SLOT_H, slot.hasSave ? COLORS.amber : COLORS.grayDark);

      Renderer.drawText('0' + slot.slot, SLOT_X + 26, y + 24, {
        fontSize: 40, color: slot.hasSave ? COLORS.white : COLORS.grayMid, bold: true
      });
      Renderer.drawText(slot.hasSave ? '营地记录' : '空档案', SLOT_X + 102, y + 25, {
        fontSize: 24, color: slot.hasSave ? COLORS.white : COLORS.grayMid, bold: true
      });

      if (slot.hasSave) {
        Renderer.drawText('DAY ' + slot.day, SLOT_X + SLOT_W - 28, y + 25, {
          fontSize: 25, color: COLORS.amber, align: 'right', bold: true
        });
        Renderer.drawText(slot.members + ' 名幸存者', SLOT_X + 102, y + 68, {
          fontSize: 19, color: COLORS.grayLight
        });
        Renderer.drawText(formatTime(slot.savedAt), SLOT_X + 102, y + 103, {
          fontSize: 17, color: COLORS.grayMid
        });
        Renderer.drawText(mode === 'delete' ? '点击删除' : (mode === 'save' ? '点击覆盖' : '点击载入'), SLOT_X + SLOT_W - 28, y + 105, {
          fontSize: 17, color: mode === 'delete' ? COLORS.danger : COLORS.grayMid, align: 'right'
        });
      } else {
        Renderer.drawText(mode === 'save' ? '点击建立新记录' : '无可用数据', SLOT_X + 102, y + 78, {
          fontSize: 19, color: COLORS.grayMid
        });
      }
    }

    Renderer.drawRoundRect(24, DH - 118, 190, 68, 5, COLORS.surfaceRaised, COLORS.panelBorder);
    Renderer.drawText('返回', 119, DH - 84, {
      fontSize: 24, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
    Renderer.drawText('所有档案均保存在本机', DW - 24, DH - 91, {
      fontSize: 17, color: COLORS.grayMid, align: 'right'
    });
  }

  return {
    init: init,
    onEnter: onEnter,
    onExit: onExit,
    update: update,
    render: render
  };
}

module.exports = {
  create: create
};

};

__modules["js/data/story-scripts.js"] = function(module, exports, require) {
module.exports = [
  {
    id: 'quest_001', day: 1, title: '第一幕：守夜簿', triggerType: 'day', triggerValue: 1,
    narrative: [
      '黄昏前，发电机第一次稳定运转。泵站屋顶的旧钟慢了七分钟，院外却已经出现感染者拖行的影子。',
      '你把“食物、床位、退路”写在守夜簿首页，没有写希望。希望太轻，压不住风。',
      '电台里传来短促呼吸声。对方没有报名字，只问：“七号营地，还有人吗？”',
      '你按下发射键：“有人。今晚之后也会有。”'
    ],
    rewards: { money: 50 }, unlocks: {}, nextQuest: 'quest_002'
  },
  {
    id: 'quest_002', day: 3, title: '零号频段', triggerType: 'day', triggerValue: 3,
    narrative: [
      '凌晨三点十七分，废弃电台在没有供电的情况下亮了七秒。频段显示为零，扬声器里依次响起“一、三、七”。',
      '周围登记过的避难点里，一号和三号早已失联。只有七号仍在回答。',
      '噪音深处有人敲击金属：三短、两长、三短。那不是求救码，更像是在确认你是否听见。',
      '你把频率抄进守夜簿。纸页上，前任留下的墨迹正好圈住同一行。'
    ],
    rewards: { gems: 10 }, unlocks: { building: 'radio' }, nextQuest: 'quest_003'
  },
  {
    id: 'quest_003', day: 5, title: '会转头的尸群', triggerType: 'day', triggerValue: 5,
    narrative: [
      '夜风把电台测试音送过围墙。远处原本散乱的感染者同时停步，像一片被线牵住的草，朝营地方向转过头。',
      '它们不是看见了灯，也不是闻见了血。它们在听。',
      '第一只感染者撞上铁门时，旧钟恰好走到整点。你下令熄灭广播、加固哨塔，并把这个规律记在纸上。',
      '白塔从未在公告里提过感染者会回应频率。'
    ],
    rewards: { money: 100, wood: 20 }, unlocks: { building: 'tower' }, nextQuest: 'quest_004'
  },
  {
    id: 'quest_004', day: 7, title: '灰塔图纸', triggerType: 'day', triggerValue: 7,
    narrative: [
      '回收队带回一只烧变形的工具箱。夹层里藏着泵站改造图，右下角盖着“黑雨应急工程”的灰色印章。',
      '图纸把维修间标作军械维护区，把水井标作样本冷却口。七号营地从来不只是一座避难所。',
      '你没有把猜测写进公告，只让工坊照图修复。有人需要真相，更多人今晚只需要一把不会折断的武器。'
    ],
    rewards: { steel: 15, gems: 8 }, unlocks: { building: 'workshop' }, nextQuest: 'quest_005'
  },
  {
    id: 'quest_005', day: 10, title: '白塔呼叫', triggerType: 'day', triggerValue: 10,
    narrative: [
      '白塔第一次主动呼叫七号营地。播音员的声音干净得不像来自封锁区：“请维持秩序，四十五日将开放统一撤离窗口。”',
      '同一段话每隔十分钟重复，停顿和呼吸分毫不差。那是一盘录音。',
      '录音结束前混进半句话：“不要交出守夜簿——”信号随即被切断。',
      '你决定派人寻找白塔中继站，也寻找那个被截断的声音。'
    ],
    rewards: { money: 200, medkit: 3 }, unlocks: { feature: 'special_missions' }, nextQuest: 'quest_006'
  },
  {
    id: 'quest_006', day: 15, title: '雨水不会腐烂', triggerType: 'day', triggerValue: 15,
    narrative: [
      '医疗帐篷保存的黑雨样本没有蒸发，也没有滋生霉菌。玻璃瓶底沉着银灰色微粒，靠近电台时会轻轻振动。',
      '旧城区的尸群开始绕开积水，却追随特定频率迁移。黑雨没有制造感染，它改变了感染者接收指令的方式。',
      '围墙外传来三次撞击。不是尸群，是有人把装有同样样本的铁盒丢在门口。盒盖内侧写着：白塔在牧尸。'
    ],
    rewards: { wood: 30, steel: 20 }, unlocks: { building: 'wall' }, nextQuest: 'quest_007'
  },
  {
    id: 'quest_007', day: 20, title: '被删掉的三号营地', triggerType: 'day', triggerValue: 20,
    narrative: [
      '零号频段再次出现。三号营地的守夜人报出姓名、人数和坐标，请求七号替他们保存一份名单。',
      '“白塔说我们已经撤离。”那人笑了一声，咳嗽压住后半句，“可我们还在这里。”',
      '信号尽头响起密集撞门声。他逐个念完二十七个名字，最后没有念自己。',
      '你把名单抄进守夜簿。从这一页开始，七号营地不再只为自己等待第四十五天。'
    ],
    rewards: { gems: 24 }, unlocks: { feature: 'sos_signal' }, nextQuest: 'quest_008'
  },
  {
    id: 'quest_008', day: 25, title: '撤离名单', triggerType: 'day', triggerValue: 25,
    narrative: [
      '白塔发来加密名单：七号营地可撤离十二人，条件是交出黑雨样本、守夜簿和全部中继频率。',
      '营地里没有人欢呼。十二这个数字像一把刀，先把每个人从别人身边切开。',
      '你没有公布名单顺序，只公布了条件。晚餐后，有人悄悄把自己的名字从登记板上擦掉，又有人重新写了回去。',
      '你回复白塔：“七号有多少人，名单就该有多少人。”对面沉默了七秒。'
    ],
    rewards: { money: 300, gems: 18 }, unlocks: { feature: 'landing_zone' }, nextQuest: 'quest_009'
  },
  {
    id: 'quest_009', day: 30, title: '牧尸人', triggerType: 'day', triggerValue: 30,
    narrative: [
      '侦察哨发现一辆改装广播车。它沿城北缓慢行驶，用低频脉冲牵引数百只感染者，车身印着白塔应急标志。',
      '尸群不是自然聚集。有人把它们从重要设施旁移开，也有人把它们赶向不在撤离名单上的营地。',
      '广播车转向七号。车里的人没有开枪，只在公共频道说：“别逼我们为了更多人牺牲更多人。”',
      '这不是疯子的威胁，而是一套执行过许多次的算法。'
    ],
    rewards: { steel: 30, medkit: 5, gems: 20 }, unlocks: { feature: 'boss_battle' }, nextQuest: 'quest_010'
  },
  {
    id: 'quest_010', day: 40, title: '黑雨协议', triggerType: 'day', triggerValue: 40,
    narrative: [
      '军事基地的黑匣子终于解密。感染爆发早于黑雨三天；白塔投放微粒，是为了用频率控制尸群，为核心城区争取撤离时间。',
      '协议有效了七小时。此后微粒开始放大感染者的听觉反应，封锁区变成一座可以被广播驱赶的牢笼。',
      '档案末页写着清理方案：第四十五日，回收样本，关闭民用频段，焚毁失控区域。七号营地就在失控区域中心。',
      '救援窗口从来不是来接所有人的。它是来收走证据的。'
    ],
    rewards: { gems: 35 }, unlocks: { feature: 'virus_clue' }, nextQuest: 'quest_011'
  },
  {
    id: 'quest_011', day: 43, title: '最后一次广播', triggerType: 'day', triggerValue: 43,
    narrative: [
      '你把三号营地名单、黑匣子记录和守夜簿摊在桌上。只要七号占住中继塔九十秒，整条江岸都能收到真相。',
      '代价同样清楚：广播会引来尸群，也会让白塔知道样本仍在七号。',
      '有人检查枪膛，有人把孩子送进地下室，有人把晚餐分得比平时更满。没有人问能不能不做。',
      '守夜簿翻到空白页。你写下：第四十三天，开始准备让全城听见。'
    ],
    rewards: { money: 500, steel: 30, medkit: 10 }, unlocks: {}, nextQuest: 'quest_012'
  },
  {
    id: 'quest_012', day: 45, title: '终章：黎明之前', triggerType: 'day', triggerValue: 45,
    narrative: [
      '中继塔亮起时，城北的尸群同时转向。白塔要求七号立即停播，摆渡人的车队则在封锁线外点亮了三盏车灯。',
      '九十秒里，营地播出了黑雨档案，也念出了所有失联营地的名字。最后一个名字落下，天边第一次露出灰白色的光。',
      '白塔没有回答。城市各处却陆续亮起手电、火把和短促的电台回报码。七号不再是地图上的孤点。',
      '你合上守夜簿。门外仍有尸群，围墙仍会损坏，但从这一夜起，活着的人知道敌人是谁，也知道彼此仍在。'
    ],
    rewards: { gems: 100 }, unlocks: { feature: 'final_battle' }, nextQuest: null
  }
];

};

__modules["js/systems/economy.js"] = function(module, exports, require) {
var EconomySystem = {
  addMoney: function (gameState, amount) {
    gameState.money = (gameState.money || 0) + amount;
  },

  spendMoney: function (gameState, amount) {
    if ((gameState.money || 0) < amount) return false;
    gameState.money -= amount;
    return true;
  },

  addGems: function (gameState, amount) {
    gameState.gems = (gameState.gems || 0) + amount;
  },

  spendGems: function (gameState, amount) {
    if ((gameState.gems || 0) < amount) return false;
    gameState.gems -= amount;
    return true;
  },

  addMaterial: function (gameState, material, amount) {
    if (!gameState.inventory) gameState.inventory = {};
    gameState.inventory[material] = (gameState.inventory[material] || 0) + amount;
  },

  spendMaterials: function (gameState, costs) {
    if (!this.hasMaterials(gameState, costs)) return false;
    var keys = Object.keys(costs);
    for (var i = 0; i < keys.length; i++) {
      gameState.inventory[keys[i]] -= costs[keys[i]];
    }
    return true;
  },

  hasMaterials: function (gameState, costs) {
    if (!gameState.inventory) return false;
    var keys = Object.keys(costs);
    for (var i = 0; i < keys.length; i++) {
      if ((gameState.inventory[keys[i]] || 0) < costs[keys[i]]) return false;
    }
    return true;
  },

  addItem: function (gameState, item) {
    if (!gameState.equipmentBag) gameState.equipmentBag = [];
    gameState.equipmentBag.push(item);
  },

  removeItem: function (gameState, itemId) {
    if (!gameState.equipmentBag) return null;
    for (var i = 0; i < gameState.equipmentBag.length; i++) {
      if (gameState.equipmentBag[i].id === itemId || gameState.equipmentBag[i].instanceId === itemId) {
        return gameState.equipmentBag.splice(i, 1)[0];
      }
    }
    return null;
  },

  getInventorySummary: function (gameState) {
    var inv = gameState.inventory || {};
    var bag = gameState.equipmentBag || [];
    return {
      money: gameState.money || 0,
      gems: gameState.gems || 0,
      materials: {
        wood: inv.wood || 0,
        steel: inv.steel || 0,
        cloth: inv.cloth || 0,
        food: inv.food || 0,
        herb: inv.herb || 0,
        bandage: inv.bandage || 0,
        herbalMedicine: inv.herbalMedicine || 0,
        medkit: inv.medkit || 0,
        electronics: inv.electronics || 0
      },
      equipmentCount: bag.length
    };
  },

  consumeFood: function (gameState, memberCount) {
    if (!gameState.inventory) gameState.inventory = {};
    var diners = Math.max(0, memberCount || 0);
    if (diners === 0) return { fed: true, shortage: 0, consumed: 0, diners: 0 };
    var available = gameState.inventory.food || 0;
    if (available >= 1) {
      gameState.inventory.food -= 1;
      return { fed: true, shortage: 0, consumed: 1, diners: diners };
    }
    return { fed: false, shortage: 1, consumed: 0, diners: diners };
  }
};

module.exports = EconomySystem;

};

__modules["js/systems/story.js"] = function(module, exports, require) {
var StoryScripts = require('../data/story-scripts');
var EconomySystem = require('./economy');
var SURVIVAL_TARGET_DAY = 45;

var StorySystem = {
  checkTrigger: function (gameState) {
    var day = gameState.day || 1;
    var mainQuest = gameState.story && gameState.story.mainQuest;
    if (!mainQuest) return null;

    for (var i = 0; i < StoryScripts.length; i++) {
      var quest = StoryScripts[i];
      if (quest.id === mainQuest && day >= quest.triggerValue) {
        return quest;
      }
    }
    return null;
  },

  completeQuest: function (gameState, questId) {
    var quest = this.getQuestById(questId);
    if (!quest) return;

    // Apply rewards
    var rewards = quest.rewards || {};
    if (rewards.money) EconomySystem.addMoney(gameState, rewards.money);
    if (rewards.gems) EconomySystem.addGems(gameState, rewards.gems);

    var rewardKeys = Object.keys(rewards);
    for (var i = 0; i < rewardKeys.length; i++) {
      var key = rewardKeys[i];
      if (key !== 'money' && key !== 'gems') {
        EconomySystem.addMaterial(gameState, key, rewards[key]);
      }
    }

    // Process unlocks
    var unlocks = quest.unlocks || {};
    if (unlocks.building) {
      if (!gameState.buildings) gameState.buildings = {};
      if (!gameState.buildings[unlocks.building]) {
        gameState.buildings[unlocks.building] = { level: 1 };
      } else {
        gameState.buildings[unlocks.building].level = Math.max(1, gameState.buildings[unlocks.building].level);
      }
    }

    // Advance main quest
    if (!gameState.story) gameState.story = {};
    gameState.story.mainQuest = quest.nextQuest;
    if (!gameState.story.completedQuests) gameState.story.completedQuests = [];
    gameState.story.completedQuests.push(questId);
  },

  getCurrentQuest: function (gameState) {
    var mainQuest = gameState.story && gameState.story.mainQuest;
    if (!mainQuest) return null;
    return this.getQuestById(mainQuest);
  },

  getSurvivalTargetDay: function () {
    return SURVIVAL_TARGET_DAY;
  },

  getSurvivalProgress: function (gameState) {
    var day = gameState && gameState.day || 1;
    return {
      currentDay: Math.min(day, SURVIVAL_TARGET_DAY),
      targetDay: SURVIVAL_TARGET_DAY,
      remainingDays: Math.max(0, SURVIVAL_TARGET_DAY - day)
    };
  },

  isGameComplete: function (gameState) {
    if (gameState && gameState.endlessMode) return false;
    if (gameState && (gameState.day || 1) > SURVIVAL_TARGET_DAY) return true;
    var completed = gameState.story && gameState.story.completedQuests;
    if (!completed) return false;
    var lastQuest = StoryScripts[StoryScripts.length - 1];
    for (var i = 0; i < completed.length; i++) {
      if (completed[i] === lastQuest.id) return true;
    }
    return false;
  },

  getQuestById: function (questId) {
    for (var i = 0; i < StoryScripts.length; i++) {
      if (StoryScripts[i].id === questId) return StoryScripts[i];
    }
    return null;
  }
};

module.exports = StorySystem;

};

__modules["js/systems/star.js"] = function(module, exports, require) {
var MAX_STAR = 5;
var UPGRADE_COSTS = { 1: 20, 2: 40, 3: 80, 4: 160 };
var STAR_BONUSES = {
  1: { statPercent: 0, traitMultiplier: 1, staminaReduction: 0, combatPowerPercent: 0 },
  2: { statPercent: 8, traitMultiplier: 1.2, staminaReduction: 0, combatPowerPercent: 0 },
  3: { statPercent: 18, traitMultiplier: 1.2, staminaReduction: 10, combatPowerPercent: 0 },
  4: { statPercent: 30, traitMultiplier: 1.5, staminaReduction: 10, combatPowerPercent: 0 },
  5: { statPercent: 45, traitMultiplier: 1.5, staminaReduction: 10, combatPowerPercent: 15 }
};
var UNLOCKS = {
  2: '特质强化：专属特质效果提升20%',
  3: '持久行动：体力消耗降低10%',
  4: '精英特质：专属特质效果提升50%',
  5: '绝境王牌：最终战力额外提升15%'
};

function normalizeStar(member) {
  var star = member && parseInt(member.star, 10);
  if (!star || star < 1) return 1;
  return Math.min(MAX_STAR, star);
}

function getCharId(member) {
  return member && (member.charId || member.id);
}

function getEquipmentHp(member) {
  var equipment = member && member.equipment || {};
  var slots = ['weapon', 'armor'];
  var hp = 0;
  for (var i = 0; i < slots.length; i++) {
    var item = equipment[slots[i]];
    if (item && item.bonus && typeof item.bonus.hp === 'number') hp += item.bonus.hp;
  }
  return hp;
}

function getMaxHealthAtStar(member, star) {
  var base = member && (member.baseStats || member.stats) || {};
  var baseHp = typeof base.hp === 'number' ? base.hp : 50;
  var bonus = STAR_BONUSES[star] || STAR_BONUSES[1];
  return Math.max(1, Math.floor(baseHp * (1 + bonus.statPercent / 100)) + getEquipmentHp(member));
}

var StarSystem = {
  getStar: normalizeStar,

  getMaxStar: function () {
    return MAX_STAR;
  },

  getStarsText: function (member) {
    var star = normalizeStar(member);
    return new Array(star + 1).join('★') + new Array(MAX_STAR - star + 1).join('☆');
  },

  getBonus: function (memberOrStar) {
    var star = typeof memberOrStar === 'number' ? memberOrStar : normalizeStar(memberOrStar);
    return STAR_BONUSES[star] || STAR_BONUSES[1];
  },

  getUpgradeCost: function (memberOrStar) {
    var star = typeof memberOrStar === 'number' ? memberOrStar : normalizeStar(memberOrStar);
    return UPGRADE_COSTS[star] || 0;
  },

  getFragments: function (gameState, memberOrId) {
    var charId = typeof memberOrId === 'string' ? memberOrId : getCharId(memberOrId);
    return gameState && gameState.fragments && charId ? (gameState.fragments[charId] || 0) : 0;
  },

  getTraitUnlocksAt: function (member, star) {
    var traits = member && member.traits || [];
    return traits.filter(function (trait) {
      return (trait.unlockStar || 1) === star;
    });
  },

  getUnlock: function (star, member) {
    var unlockedTraits = this.getTraitUnlocksAt(member, star);
    if (unlockedTraits.length > 0) {
      return '解锁特质：' + unlockedTraits.map(function (trait) { return trait.name; }).join('、');
    }
    return UNLOCKS[star] || '';
  },

  getUnlockedAbilities: function (member) {
    var star = normalizeStar(member);
    var result = [];
    for (var i = 2; i <= star; i++) result.push(UNLOCKS[i]);
    return result;
  },

  canUpgrade: function (gameState, member) {
    var star = normalizeStar(member);
    if (star >= MAX_STAR) return false;
    return this.getFragments(gameState, member) >= this.getUpgradeCost(star);
  },

  upgrade: function (gameState, member) {
    if (!gameState || !member) return { success: false, reason: '角色数据无效' };
    var star = normalizeStar(member);
    if (star >= MAX_STAR) return { success: false, reason: '该角色已达到五星' };
    var charId = getCharId(member);
    var cost = this.getUpgradeCost(star);
    var owned = this.getFragments(gameState, charId);
    if (owned < cost) return { success: false, reason: '角色碎片不足', owned: owned, required: cost };

    var oldMaxHealth = getMaxHealthAtStar(member, star);
    var healthRatio = typeof member.currentHp === 'number' ? member.currentHp / oldMaxHealth : 1;
    if (!gameState.fragments) gameState.fragments = {};
    gameState.fragments[charId] = owned - cost;
    member.star = star + 1;
    var newMaxHealth = getMaxHealthAtStar(member, member.star);
    member.currentHp = Math.max(0, Math.min(newMaxHealth, Math.round(newMaxHealth * healthRatio)));

    return {
      success: true,
      previousStar: star,
      star: member.star,
      spent: cost,
      remaining: gameState.fragments[charId],
      unlock: this.getUnlock(member.star, member)
    };
  },

  upgradeAll: function (gameState, members) {
    members = members || [];
    var memberResults = [];
    var totalUpgrades = 0;
    var totalSpent = 0;
    for (var i = 0; i < members.length; i++) {
      if (!this.canUpgrade(gameState, members[i])) continue;
      var entry = {
        memberId: members[i].id,
        name: members[i].name,
        previousStar: normalizeStar(members[i]),
        star: normalizeStar(members[i]),
        upgrades: 0,
        spent: 0,
        unlocks: []
      };
      while (this.canUpgrade(gameState, members[i])) {
        var result = this.upgrade(gameState, members[i]);
        if (!result.success) break;
        entry.star = result.star;
        entry.upgrades++;
        entry.spent += result.spent;
        if (result.unlock) entry.unlocks.push(result.unlock);
        totalUpgrades++;
        totalSpent += result.spent;
      }
      if (entry.upgrades > 0) memberResults.push(entry);
    }
    return {
      success: totalUpgrades > 0,
      reason: totalUpgrades > 0 ? '' : '当前没有可以升星的角色',
      memberCount: memberResults.length,
      upgrades: totalUpgrades,
      spent: totalSpent,
      members: memberResults
    };
  }
};

module.exports = StarSystem;

};

__modules["js/systems/member.js"] = function(module, exports, require) {
var Characters = require('../data/characters');
var StarSystem = require('./star');

var SPECIALTY_BONUS = {
  warrior:  { label: '战斗专精', combatAtkPercent: 15 },
  doctor:   { label: '医疗专精', healEfficiency: 30 },
  artisan:  { label: '工匠专精', buildSpeed: 25 },
  scout:    { label: '侦察专精', exploreRange: 20 },
  chef:     { label: '烹饪专精', foodSave: 20 },
  leader:   { label: '领导专精', teamMoraleBoost: 10 },
  shooter:  { label: '射击专精', critRate: 20 },
  lucky:    { label: '幸运专精', dropBonus: 25 }
};

function findCharacter(charId) {
  for (var i = 0; i < Characters.length; i++) {
    if (Characters[i].id === charId) return Characters[i];
  }
  return null;
}

function cloneValue(value) {
  if (!value || typeof value !== 'object') return value;
  return JSON.parse(JSON.stringify(value));
}

var MemberSystem = {
  createMember: function (charId) {
    var charData = findCharacter(charId);
    if (!charData) return null;

    return {
      id: charData.id,
      charId: charData.id,
      name: charData.name,
      rarity: charData.rarity,
      specialty: charData.specialty,
      age: charData.age || 25,
      desc: charData.desc,
      profileVersion: charData.profileVersion || 1,
      personality: charData.personality || '沉着务实',
      trait: cloneValue(charData.trait),
      traits: cloneValue(charData.traits || [charData.trait]),
      appearance: cloneValue(charData.appearance),
      baseStats: {
        atk: charData.baseStats.atk,
        def: charData.baseStats.def,
        hp: charData.baseStats.hp
      },
      level: 1,
      star: 1,
      exp: 0,
      stamina: 100,
      morale: 80,
      currentHp: charData.baseStats.hp,
      injury: null,
      equipment: { weapon: null, armor: null },
      status: 'idle',
      relationships: { spouse: null, children: [], affinity: {} }
    };
  },

  getEffectiveStats: function (member, gameState) {
    var base = member.baseStats || member.stats || { atk: 10, def: 10, hp: 50 };
    var stats = {
      atk: typeof base.atk === 'number' ? base.atk : 10,
      def: typeof base.def === 'number' ? base.def : 10,
      hp: typeof base.hp === 'number' ? base.hp : 50
    };
    var starBonus = StarSystem.getBonus(member);
    stats.atk = Math.floor(stats.atk * (1 + starBonus.statPercent / 100));
    stats.def = Math.floor(stats.def * (1 + starBonus.statPercent / 100));
    stats.hp = Math.floor(stats.hp * (1 + starBonus.statPercent / 100));

    var equipment = member.equipment || {};
    var slots = ['weapon', 'armor'];
    for (var s = 0; s < slots.length; s++) {
      var item = equipment[slots[s]];
      if (item && item.bonus) {
        if (item.firearm && (!gameState || !gameState.inventory || !gameState.inventory[item.ammoType])) continue;
        var keys = Object.keys(item.bonus);
        for (var k = 0; k < keys.length; k++) {
          stats[keys[k]] = (stats[keys[k]] || 0) + item.bonus[keys[k]];
        }
      }
    }

    return stats;
  },

  getCombatPower: function (member, gameState) {
    var s = this.getEffectiveStats(member, gameState);
    var power = s.atk + s.def + Math.floor(s.hp / 5);
    var traitBonus = this.getTraitEffect(member, 'combatPowerPercent') / 100;
    var shootingBonus = this.getTraitEffect(member, 'shootingAccuracyPercent') / 100;
    var healthRatio = this.getHealthRatio(member, gameState);
    var injuryMultiplier = member.injury === 'infected' ? 0.55 : (member.injury === 'heavy' ? 0.7 : (member.injury === 'light' ? 0.9 : 1));
    var healthMultiplier = 0.45 + healthRatio * 0.55;
    var starPowerBonus = StarSystem.getBonus(member).combatPowerPercent / 100;
    return Math.floor(power * (1 + (member.mealPowerBonus || 0)) * (1 + traitBonus + shootingBonus) * (1 + starPowerBonus) * injuryMultiplier * healthMultiplier);
  },

  getMaxHealth: function (member, gameState) {
    return Math.max(1, this.getEffectiveStats(member, gameState).hp || 1);
  },

  getCurrentHealth: function (member, gameState) {
    var maxHealth = this.getMaxHealth(member, gameState);
    if (typeof member.currentHp !== 'number') member.currentHp = maxHealth;
    member.currentHp = Math.max(0, Math.min(maxHealth, member.currentHp));
    return member.currentHp;
  },

  getHealthRatio: function (member, gameState) {
    return this.getCurrentHealth(member, gameState) / this.getMaxHealth(member, gameState);
  },

  damageHealth: function (member, amount, gameState) {
    var current = this.getCurrentHealth(member, gameState);
    member.currentHp = Math.max(0, current - Math.max(0, amount || 0));
    return member.currentHp;
  },

  recoverHealth: function (member, amount, gameState) {
    var maxHealth = this.getMaxHealth(member, gameState);
    member.currentHp = Math.min(maxHealth, this.getCurrentHealth(member, gameState) + Math.max(0, amount || 0));
    return member.currentHp;
  },

  equipItem: function (member, item, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return null;
    if (!member.equipment) member.equipment = { weapon: null, armor: null };
    var previous = member.equipment[slot];
    member.equipment[slot] = item;
    return previous;
  },

  unequipItem: function (member, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return null;
    if (!member.equipment) member.equipment = { weapon: null, armor: null };
    var item = member.equipment[slot];
    member.equipment[slot] = null;
    return item;
  },

  applyInjury: function (member, type, keepStatus) {
    if (type !== 'light' && type !== 'heavy' && type !== 'infected') return;
    var ranks = { light: 1, heavy: 2, infected: 3 };
    if (!member.injury || ranks[type] > ranks[member.injury]) member.injury = type;
    if (!keepStatus) member.status = 'injured';
    if (member.injury === 'light') {
      member.stamina = Math.max(0, member.stamina - 20);
      this.damageHealth(member, 6);
    } else if (member.injury === 'heavy') {
      member.stamina = Math.max(0, member.stamina - 50);
      this.damageHealth(member, 14);
    } else if (member.injury === 'infected') {
      member.stamina = 0;
      member.morale = Math.max(0, member.morale - 30);
      this.damageHealth(member, 20);
    }
  },

  treatFieldInjury: function (member, gameState) {
    if (!member.injury) return false;
    if (member.injury === 'infected') member.injury = 'heavy';
    else if (member.injury === 'heavy') member.injury = 'light';
    else member.injury = null;
    this.recoverHealth(member, Math.ceil(this.getMaxHealth(member, gameState) * 0.18), gameState);
    return true;
  },

  healMember: function (member) {
    if (!member.injury) return false;
    member.injury = null;
    member.stamina = Math.min(100, member.stamina + 30);
    this.recoverHealth(member, Math.ceil(this.getMaxHealth(member) * 0.5));
    if (!member.status || member.status === 'injured') {
      member.status = 'idle';
    }
    return true;
  },

  isAvailable: function (member) {
    if (member.status && member.status !== 'idle') return false;
    if (member.injury) return false;
    if (member.stamina < 30) return false;
    return true;
  },

  consumeStamina: function (member, amount) {
    var reduction = this.getTraitEffect(member, 'staminaCostReduction');
    var actual = Math.max(0, Math.ceil(amount * (1 - Math.min(50, reduction) / 100)));
    member.stamina = Math.max(0, member.stamina - actual);
    return actual;
  },

  recoverStamina: function (member, amount) {
    member.stamina = Math.min(100, member.stamina + amount);
  },

  updateMorale: function (member, delta) {
    if (delta < 0) {
      var lossReduction = Math.min(70, this.getTraitEffect(member, 'moraleLossReduction')) / 100;
      delta = Math.ceil(delta * (1 - lossReduction));
    }
    var floor = this.getTraitEffect(member, 'moraleFloor');
    member.morale = Math.max(floor, Math.min(100, member.morale + delta));
  },

  getSpecialtyBonus: function (specialty) {
    return SPECIALTY_BONUS[specialty] || null;
  },

  getCharacterData: function (charId) {
    return findCharacter(charId);
  },

  getVoiceLine: function (member, key) {
    var profile = member && findCharacter(member.charId || member.id);
    var voice = profile && profile.voice || member && member.voice;
    if (voice && voice[key]) return voice[key];
    var fallback = {
      contact: '营地，收到请回答。',
      decision: '把情况说清，我们再做决定。',
      travel: '保持队形，记住返程路线。',
      camp: '今晚也要有人把灯守住。'
    };
    return fallback[key] || '';
  },

  getTrait: function (member) {
    var traits = this.getTraits(member);
    return traits.length > 0 ? traits[0] : null;
  },

  getTraits: function (member) {
    if (!member) return [];
    if (member.traits && member.traits.length) return member.traits;
    var profile = findCharacter(member.charId || member.id);
    if (profile && profile.traits) return profile.traits;
    if (member.trait) return [member.trait];
    return profile && profile.trait ? [profile.trait] : [];
  },

  getUnlockedTraits: function (member) {
    var star = StarSystem.getStar(member);
    return this.getTraits(member).filter(function (trait) {
      return (trait.unlockStar || 1) <= star;
    });
  },

  getLockedTraits: function (member) {
    var star = StarSystem.getStar(member);
    return this.getTraits(member).filter(function (trait) {
      return (trait.unlockStar || 1) > star;
    });
  },

  getTraitEffect: function (member, key) {
    var traits = this.getUnlockedTraits(member);
    var value = 0;
    for (var i = 0; i < traits.length; i++) {
      var effect = traits[i].effects && traits[i].effects[key];
      if (typeof effect === 'number') value += effect;
    }
    value *= StarSystem.getBonus(member).traitMultiplier;
    if (key === 'staminaCostReduction') value += StarSystem.getBonus(member).staminaReduction;
    return value;
  },

  getMissionPower: function (member, gameState) {
    var bonus = this.getTraitEffect(member, 'missionPowerPercent') / 100;
    var staminaRatio = Math.max(0, Math.min(1, (member.stamina || 0) / 100));
    var moraleRatio = Math.max(0, Math.min(1, (member.morale || 0) / 100));
    var staminaMultiplier = 0.8 + staminaRatio * 0.2;
    var moraleMultiplier = 0.9 + moraleRatio * 0.1;
    return Math.floor(this.getCombatPower(member, gameState) * (1 + bonus) * staminaMultiplier * moraleMultiplier);
  },

  getTeamMissionPower: function (members, gameState) {
    var total = 0;
    for (var i = 0; i < members.length; i++) total += this.getMissionPower(members[i], gameState);
    return total;
  },

  getTeamPower: function (members, gameState) {
    var total = 0;
    for (var i = 0; i < members.length; i++) {
      total += this.getCombatPower(members[i], gameState);
    }
    return total;
  }
};

module.exports = MemberSystem;

};

__modules["js/data/buildings.js"] = function(module, exports, require) {
module.exports = {
  tent: {
    name: '帐篷', emoji: '⛺', desc: '治疗伤病的成员',
    category: 'medical',
    unlockDay: 0,
    levels: [
      null,
      { desc: '同时治疗3人，可制作基础药品', treatSlots: 3, healSpeedMod: 1.0, medicineTier: 1, canTreatInfection: false, cost: null },
      { desc: '同时治疗4人，治疗速度+30%，可制作医疗包', treatSlots: 4, healSpeedMod: 1.3, medicineTier: 2, canTreatInfection: false, cost: { wood: 20, cloth: 10 } },
      { desc: '同时治疗5人，治疗速度+70%，可治感染', treatSlots: 5, healSpeedMod: 1.7, medicineTier: 3, canTreatInfection: true, cost: { wood: 40, cloth: 20, medkit: 5 } },
      { desc: '同时治疗7人，治疗速度+120%', treatSlots: 7, healSpeedMod: 2.2, medicineTier: 4, canTreatInfection: true, cost: { steel: 20, medkit: 15 } }
    ]
  },

  dormitory: {
    name: '宿舍', emoji: '🏠', desc: '成员休息恢复体力',
    category: 'rest',
    unlockDay: 0,
    levels: [
      null,
      { desc: '最多20名成员，每晚恢复20体力', capacity: 20, staminaRecovery: 20, moraleBonus: 0, cost: null },
      { desc: '最多30名成员，每晚恢复30体力', capacity: 30, staminaRecovery: 30, moraleBonus: 2, cost: { wood: 15, cloth: 15 } },
      { desc: '最多40名成员，每晚恢复40体力', capacity: 40, staminaRecovery: 40, moraleBonus: 4, cost: { wood: 30, steel: 10 } },
      { desc: '最多50名成员，每晚恢复50体力，士气+6', capacity: 50, staminaRecovery: 50, moraleBonus: 6, cost: { steel: 25 } }
    ]
  },

  command: {
    name: '指挥所', emoji: '🏛️', desc: '派遣任务的中心',
    category: 'mission',
    unlockDay: 0,
    levels: [
      null,
      { desc: '每日刷新3个任务，同时执行5个', missionSlots: 5, dailyMissionCount: 3, highRewardChance: 0.05, cost: null },
      { desc: '同时执行7个，高奖励任务概率+12%', missionSlots: 7, dailyMissionCount: 3, highRewardChance: 0.12, cost: { wood: 25, steel: 10 } },
      { desc: '同时执行9个，高奖励任务概率+20%', missionSlots: 9, dailyMissionCount: 3, highRewardChance: 0.20, cost: { steel: 30, electronics: 5 } },
      { desc: '同时执行12个，高奖励任务概率+30%', missionSlots: 12, dailyMissionCount: 3, highRewardChance: 0.30, cost: { steel: 50, electronics: 15 } }
    ]
  },

  radio: {
    name: '电台', emoji: '📻', desc: '招募新成员',
    category: 'recruit',
    unlockDay: 0,
    levels: [
      null,
      { desc: '基础概率：SR 6% / SSR 1%', freePull: 0, srRate: 0.06, ssrRate: 0.01, cost: { wood: 10, electronics: 2 } },
      { desc: '概率提升：SR 12% / SSR 3%', freePull: 0, srRate: 0.12, ssrRate: 0.03, cost: { wood: 20, electronics: 5 } },
      { desc: 'SR 18% / SSR 7%，每日免费1次', freePull: 1, srRate: 0.18, ssrRate: 0.07, cost: { steel: 20, electronics: 15 } },
      { desc: '最高概率：SR 23% / SSR 12%', freePull: 1, srRate: 0.23, ssrRate: 0.12, cost: { steel: 40, electronics: 30 } }
    ]
  },

  tower: {
    name: '哨塔', emoji: '🗼', desc: '主动防御与预警',
    category: 'defense',
    unlockDay: 0,
    levels: [
      null,
      { desc: '可部署3名守卫，基础防御+100', guardSlots: 3, defense: 100, guardPowerRate: 1.0, cost: { wood: 20, steel: 5 } },
      { desc: '可部署5名守卫，基础防御+170', guardSlots: 5, defense: 170, guardPowerRate: 1.15, cost: { wood: 30, steel: 15 } },
      { desc: '可部署7名守卫，基础防御+280', guardSlots: 7, defense: 280, guardPowerRate: 1.3, cost: { steel: 40, electronics: 10 } },
      { desc: '可部署10名守卫，基础防御+450', guardSlots: 10, defense: 450, guardPowerRate: 1.5, cost: { steel: 60, electronics: 20 } }
    ]
  },

  canteen: {
    name: '食堂', emoji: '🍲', desc: '制作餐食并组织全员用餐',
    category: 'logistics',
    unlockDay: 0,
    levels: [
      null,
      { desc: '可制作粗粮杂烩', recipeCount: 1, recipeName: '粗粮杂烩', mealTier: 1, cost: null },
      { desc: '解锁罐头浓汤', recipeCount: 2, recipeName: '罐头浓汤', mealTier: 2, cost: { wood: 15 } },
      { desc: '解锁药草炖肉', recipeCount: 3, recipeName: '药草炖肉', mealTier: 3, cost: { steel: 20 } },
      { desc: '解锁营地庆功宴', recipeCount: 4, recipeName: '营地庆功宴', mealTier: 4, cost: { steel: 30 } }
    ]
  },

  workshop: {
    name: '工坊', emoji: '🔨', desc: '制造武器与装备',
    category: 'craft',
    unlockDay: 0,
    levels: [
      null,
      { desc: '制造基础武器(木棒、简易弓)', craftTier: 'basic', canEnhance: false, canStarUp: false, cost: { wood: 20 } },
      { desc: '中级武器+护甲', craftTier: 'medium', canEnhance: false, canStarUp: false, cost: { steel: 15 } },
      { desc: '高级武器，可强化', craftTier: 'advanced', canEnhance: true, canStarUp: false, cost: { steel: 30 } },
      { desc: '特殊武器，可升星', craftTier: 'special', canEnhance: true, canStarUp: true, cost: { steel: 50 } }
    ]
  },

  wall: {
    name: '围墙', emoji: '🧱', desc: '被动防御设施',
    category: 'defense',
    unlockDay: 0,
    levels: [
      null,
      { desc: '木栅栏，营地防御+50', defense: 50, autoDamage: 0, cost: { wood: 30 } },
      { desc: '加固围墙，防御+100', defense: 100, autoDamage: 0, cost: { wood: 50, steel: 10 } },
      { desc: '钢铁围墙，防御+200', defense: 200, autoDamage: 0, cost: { steel: 40 } },
      { desc: '电网围墙，防御+350，自动伤害', defense: 350, autoDamage: 1, cost: { steel: 60, electronics: 20 } }
    ]
  }
};

};

__modules["js/systems/building.js"] = function(module, exports, require) {
var BuildingData = require('../data/buildings');

var MAX_LEVEL = 4;

var BuildingSystem = {
  getLevel: function (gameState, key) {
    var b = gameState.buildings && gameState.buildings[key];
    if (!b) return 0;
    return b.level || 0;
  },

  getData: function (key, level) {
    var building = BuildingData[key];
    if (!building || level < 1 || level > MAX_LEVEL) return null;
    return building.levels[level];
  },

  isUnlocked: function (gameState, key) {
    return this.getLevel(gameState, key) > 0;
  },

  canBuild: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return false;
    var currentLevel = this.getLevel(gameState, key);
    if (currentLevel > 0) return false;
    var data = building.levels[1];
    if (!data.cost) return true;
    return this._hasResources(gameState, data.cost);
  },

  canUpgrade: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return false;
    var currentLevel = this.getLevel(gameState, key);
    var nextLevel = currentLevel + 1;
    if (nextLevel > MAX_LEVEL) return false;
    var data = building.levels[nextLevel];
    if (!data || !data.cost) return false;
    return this._hasResources(gameState, data.cost);
  },

  getUpgradePreview: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return null;
    var currentLevel = this.getLevel(gameState, key);
    var nextLevel = currentLevel + 1;
    if (currentLevel < 1 || nextLevel > MAX_LEVEL) {
      return {
        key: key,
        currentLevel: currentLevel,
        nextLevel: null,
        current: currentLevel > 0 ? building.levels[currentLevel] : null,
        next: null,
        cost: null,
        materials: [],
        canUpgrade: false,
        maxLevel: currentLevel >= MAX_LEVEL
      };
    }
    var next = building.levels[nextLevel];
    var cost = next && next.cost || {};
    var inventory = gameState.inventory || {};
    var materials = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var owned = inventory[keys[i]] || 0;
      materials.push({
        material: keys[i],
        required: cost[keys[i]],
        owned: owned,
        missing: Math.max(0, cost[keys[i]] - owned)
      });
    }
    return {
      key: key,
      currentLevel: currentLevel,
      nextLevel: nextLevel,
      current: building.levels[currentLevel],
      next: next,
      cost: cost,
      materials: materials,
      canUpgrade: this._hasResources(gameState, cost),
      maxLevel: false
    };
  },

  upgrade: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return false;

    var currentLevel = this.getLevel(gameState, key);
    var nextLevel = currentLevel + 1;
    if (nextLevel > MAX_LEVEL) return false;

    var data = building.levels[nextLevel];
    if (!data) return false;

    if (data.cost) {
      if (!this._hasResources(gameState, data.cost)) return false;
      this._deductResources(gameState, data.cost);
    }

    if (!gameState.buildings) gameState.buildings = {};
    if (!gameState.buildings[key]) gameState.buildings[key] = {};
    gameState.buildings[key].level = nextLevel;
    return true;
  },

  build: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return false;
    if (this.getLevel(gameState, key) > 0) return false;

    var data = building.levels[1];
    if (data.cost) {
      if (!this._hasResources(gameState, data.cost)) return false;
      this._deductResources(gameState, data.cost);
    }

    if (!gameState.buildings) gameState.buildings = {};
    if (!gameState.buildings[key]) gameState.buildings[key] = {};
    gameState.buildings[key].level = 1;
    return true;
  },

  getDefenseTotal: function (gameState) {
    var total = 0;
    var towerLv = this.getLevel(gameState, 'tower');
    if (towerLv > 0) {
      total += BuildingData.tower.levels[towerLv].defense;
    }
    var wallLv = this.getLevel(gameState, 'wall');
    if (wallLv > 0) {
      total += BuildingData.wall.levels[wallLv].defense;
    }
    return total;
  },

  getDormCapacity: function (gameState) {
    var lv = this.getLevel(gameState, 'dormitory');
    if (lv === 0) return 0;
    return BuildingData.dormitory.levels[lv].capacity;
  },

  getTreatSlots: function (gameState) {
    var lv = this.getLevel(gameState, 'tent');
    if (lv === 0) return 0;
    return BuildingData.tent.levels[lv].treatSlots;
  },

  getMissionSlots: function (gameState) {
    var lv = this.getLevel(gameState, 'command');
    if (lv === 0) return 0;
    return BuildingData.command.levels[lv].missionSlots;
  },

  getStaminaRecovery: function (gameState) {
    var lv = this.getLevel(gameState, 'dormitory');
    if (lv === 0) return 0;
    return BuildingData.dormitory.levels[lv].staminaRecovery;
  },

  getAllStatus: function (gameState) {
    var result = [];
    var keys = Object.keys(BuildingData);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var building = BuildingData[key];
      var lv = this.getLevel(gameState, key);
      result.push({
        key: key,
        name: building.name,
        emoji: building.emoji,
        level: lv,
        maxLevel: MAX_LEVEL,
        unlocked: lv > 0,
        unlockDay: building.unlockDay,
        canUpgrade: lv > 0 ? this.canUpgrade(gameState, key) : false,
        canBuild: lv === 0 ? this.canBuild(gameState, key) : false
      });
    }
    return result;
  },

  _hasResources: function (gameState, cost) {
    var res = gameState.inventory || {};
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      if ((res[keys[i]] || 0) < cost[keys[i]]) return false;
    }
    return true;
  },

  _deductResources: function (gameState, cost) {
    if (!gameState.inventory) gameState.inventory = {};
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      gameState.inventory[keys[i]] = (gameState.inventory[keys[i]] || 0) - cost[keys[i]];
    }
  }
};

module.exports = BuildingSystem;

};

__modules["js/data/items.js"] = function(module, exports, require) {
module.exports = {
  weapons: [
    // Tier 1 - N
    { id: 'wpn_001', name: '木棒', tier: 'N', bonus: { atk: 5 }, desc: '聊胜于无' },
    { id: 'wpn_002', name: '菜刀', tier: 'N', bonus: { atk: 8 }, desc: '厨房里顺来的' },
    { id: 'wpn_003', name: '简易弓', tier: 'N', bonus: { atk: 7 }, desc: '树枝和绳子做的' },
    // Tier 2 - R
    { id: 'wpn_004', name: '铁管', tier: 'R', bonus: { atk: 12 }, desc: '结实耐用的铁管' },
    { id: 'wpn_005', name: '弩', tier: 'R', bonus: { atk: 15 }, desc: '安静高效的远程武器' },
    { id: 'wpn_006', name: '匕首', tier: 'R', bonus: { atk: 10, def: 3 }, desc: '近身格斗利器' },
    // Tier 3 - SR
    { id: 'wpn_007', name: '武士刀', tier: 'SR', bonus: { atk: 22 }, desc: '锋利无比的冷兵器' },
    { id: 'wpn_008', name: '改装步枪', tier: 'SR', type: 'weapon', firearm: true, ammoType: 'rifleAmmo', bonus: { atk: 28 }, desc: '民间改装的半自动步枪' },
    { id: 'wpn_009', name: '战斧', tier: 'SR', bonus: { atk: 25, hp: 20 }, desc: '劈僵尸如砍瓜切菜' },
    // Tier 4 - SSR
    { id: 'wpn_010', name: '军用突击步枪', tier: 'SSR', type: 'weapon', firearm: true, ammoType: 'rifleAmmo', bonus: { atk: 40 }, desc: '制式军用武器' },
    { id: 'wpn_011', name: '狙击枪', tier: 'SSR', type: 'weapon', firearm: true, ammoType: 'rifleAmmo', bonus: { atk: 50 }, desc: '千米之外取敌首级' },
    { id: 'wpn_012', name: '电锯', tier: 'SSR', bonus: { atk: 45, hp: 30 }, desc: '暴力美学的终极体现' }
  ],

  armors: [
    // Tier 1 - N
    { id: 'arm_001', name: '布衣', tier: 'N', bonus: { def: 5 }, desc: '普通衣服' },
    { id: 'arm_002', name: '皮外套', tier: 'N', bonus: { def: 8 }, desc: '厚实的皮夹克' },
    // Tier 2 - R
    { id: 'arm_003', name: '防刺服', tier: 'R', bonus: { def: 12 }, desc: '能挡住僵尸的抓咬' },
    { id: 'arm_004', name: '头盔', tier: 'R', bonus: { def: 10, hp: 15 }, desc: '保护要害部位' },
    // Tier 3 - SR
    { id: 'arm_005', name: '防弹衣', tier: 'SR', bonus: { def: 22, hp: 20 }, desc: '警用防弹背心' },
    { id: 'arm_006', name: '军用护甲', tier: 'SR', bonus: { def: 25 }, desc: '正规军事装备' },
    // Tier 4 - SSR
    { id: 'arm_007', name: '特种作战服', tier: 'SSR', bonus: { def: 38, hp: 40 }, desc: '特种部队专用装备' },
    { id: 'arm_008', name: '动力装甲', tier: 'SSR', bonus: { def: 45, hp: 50, atk: 10 }, desc: '传说中的动力外骨骼' }
  ]
};

};

__modules["js/systems/combat.js"] = function(module, exports, require) {
var MemberSystem = require('./member');
var Items = require('../data/items');

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getCampMembers(gameState) {
  var members = gameState.members || [];
  return members.filter(function (member) { return member.status !== 'mission'; });
}

function getRaidEquipment(day) {
  var groups = [Items.weapons, Items.armors];
  var pool = [];
  for (var g = 0; g < groups.length; g++) {
    for (var i = 0; i < groups[g].length; i++) {
      if (groups[g][i].tier === 'N' || (day >= 8 && groups[g][i].tier === 'R')) pool.push(groups[g][i]);
    }
  }
  return pool.length > 0 ? clone(pick(pool)) : null;
}

function formatRaidLoot(loot) {
  var names = {
    steel: '钢铁', cloth: '布料', food: '任务口粮', medkit: '医疗包',
    lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹'
  };
  var parts = [];
  var keys = Object.keys(loot.materials || {});
  for (var i = 0; i < keys.length; i++) {
    if (loot.materials[keys[i]] > 0) parts.push((names[keys[i]] || keys[i]) + '+' + loot.materials[keys[i]]);
  }
  if (loot.equipment) parts.push(loot.equipment.name + '×1');
  return parts.join('、');
}

function interpolate(value, start, end, min, max) {
  if (end <= start) return max;
  return min + (value - start) / (end - start) * (max - min);
}

function getBreachChance(defenseTotal, attackPower) {
  if (attackPower <= 0) return 0;
  if (defenseTotal <= 0) return 0.95;

  var pressure = attackPower / defenseTotal;
  if (pressure <= 0.45) return 0;
  if (pressure <= 0.7) return interpolate(pressure, 0.45, 0.7, 0, 0.04);
  if (pressure <= 1) return interpolate(pressure, 0.7, 1, 0.04, 0.18);
  if (pressure <= 1.3) return interpolate(pressure, 1, 1.3, 0.18, 0.42);
  if (pressure <= 1.8) return interpolate(pressure, 1.3, 1.8, 0.42, 0.72);
  return Math.min(0.92, interpolate(pressure, 1.8, 2.8, 0.72, 0.92));
}

function getCappedLoss(gameState, material, min, max) {
  var inventory = gameState.inventory || {};
  var available = Math.max(0, inventory[material] || 0);
  if (available === 0 || max <= 0) return 0;
  min = Math.max(0, Math.min(min, max));
  return Math.min(available, randInt(min, max));
}

function addMaterialDamage(damages, foodLoss, woodLoss) {
  var detail = {};
  if (foodLoss > 0) detail.food = -foodLoss;
  if (woodLoss > 0) detail.wood = -woodLoss;
  if (foodLoss > 0 || woodLoss > 0) {
    damages.push({ type: 'material', detail: detail });
  }
}

function describeLoss(foodLoss, woodLoss) {
  var parts = [];
  if (foodLoss > 0) parts.push(foodLoss + '次进食机会');
  if (woodLoss > 0) parts.push(woodLoss + '木材');
  if (parts.length === 0) return '物资储备未受进一步损失。';
  return '损失了' + parts.join('和') + '。';
}

function getCampaignThreatBase(day) {
  day = Math.max(1, day || 1);
  var campaignDay = Math.min(45, day);
  var elapsed = campaignDay - 1;
  var base = 38 + elapsed * 2.8 + elapsed * elapsed * 0.035;
  if (day > 45) base += (day - 45) * 7;
  return Math.floor(base);
}

var CombatSystem = {
  calculateWinRate: function(teamPower, enemyPower) {
    if (teamPower + enemyPower <= 0) return 0.5;
    if (enemyPower <= 0) return 0.98;
    if (teamPower <= 0) return 0.05;

    var ratio = teamPower / enemyPower;
    if (ratio <= 0.5) return interpolate(ratio, 0, 0.5, 0.05, 0.20);
    if (ratio <= 0.75) return interpolate(ratio, 0.5, 0.75, 0.20, 0.45);
    if (ratio <= 1) return interpolate(ratio, 0.75, 1, 0.45, 0.70);
    if (ratio <= 1.25) return interpolate(ratio, 1, 1.25, 0.70, 0.84);
    if (ratio <= 1.5) return interpolate(ratio, 1.25, 1.5, 0.84, 0.92);
    return Math.min(0.97, interpolate(ratio, 1.5, 2, 0.92, 0.97));
  },

  rollBattle: function(winRate) {
    var roll = Math.random();
    if (roll < winRate) {
      if (winRate >= 0.75 && roll < winRate * 0.65) return 'great_victory';
      return 'narrow_victory';
    }
    if (winRate >= 0.35 || roll < 0.9) return 'narrow_defeat';
    return 'crushing_defeat';
  },

  calculateRewards: function(mission, battleResult) {
    var rewards = {};
    var multiplier = 1;

    if (battleResult === 'great_victory') multiplier = 1.5;
    else if (battleResult === 'narrow_victory') multiplier = 1;
    else if (battleResult === 'narrow_defeat') multiplier = 0.3;
    else multiplier = 0;

    var rewardDef = mission.rewards;
    for (var key in rewardDef) {
      if (!rewardDef.hasOwnProperty(key)) continue;
      var range = rewardDef[key];
      var base = randInt(range[0], range[1]);
      var final = Math.floor(base * multiplier);
      if (final > 0) rewards[key] = final;
    }

    return rewards;
  },

  calculateInjuries: function(members, battleResult) {
    var injuries = [];
    if (!members || members.length === 0 || battleResult === 'great_victory') return injuries;

    var pool = members.slice();
    if (battleResult === 'narrow_victory') {
      var count = randInt(1, Math.min(2, pool.length));
      for (var i = 0; i < count; i++) {
        var idx = Math.floor(Math.random() * pool.length);
        injuries.push({ memberId: pool[idx].id, type: 'light' });
        pool.splice(idx, 1);
        if (pool.length === 0) break;
      }
    } else if (battleResult === 'narrow_defeat') {
      var count = randInt(1, Math.min(2, pool.length));
      for (var i = 0; i < count; i++) {
        var idx = Math.floor(Math.random() * pool.length);
        injuries.push({ memberId: pool[idx].id, type: 'heavy' });
        pool.splice(idx, 1);
        if (pool.length === 0) break;
      }
    } else if (battleResult === 'crushing_defeat') {
      for (var i = 0; i < pool.length; i++) {
        var roll = Math.random();
        var type;
        if (roll < 0.15) type = 'infected';
        else if (roll < 0.5) type = 'heavy';
        else type = 'light';
        injuries.push({ memberId: pool[i].id, type: type });
      }
    }

    return injuries;
  },

  getZombieAttackPower: function(day, isHorde) {
    day = Math.max(1, day || 1);
    var base = getCampaignThreatBase(day);
    if (!isHorde) return base;

    var multiplier = 1.45 + Math.min(0.90, (day - 1) * 0.017);
    return Math.floor(base * multiplier);
  },

  getNightThreatForecast: function(day) {
    day = Math.max(1, day || 1);
    var zombie = this.getZombieAttackPower(day, false);
    var horde = this.getZombieAttackPower(day, true);
    var raider = day < 4 ? 0 : this.getRaiderAttackPower(day);
    return {
      min: raider > 0 ? Math.min(zombie, raider) : zombie,
      max: Math.max(zombie, horde, raider),
      zombie: zombie,
      horde: horde,
      raider: raider
    };
  },

  getZombieWaveLabel: function(day, isHorde) {
    if (!isHorde) return '零散尸群';
    if (day <= 14) return '小型尸潮';
    if (day <= 35) return '中型尸潮';
    return '大型尸潮';
  },

  generateNightDefense: function(gameState, defenseTotal, attackPower, options) {
    var log = [];
    var damages = [];
    var day = Math.max(1, gameState.day || 1);
    var dayStage = Math.min(5, Math.floor((day - 1) / 10));
    var pressure = defenseTotal > 0 ? attackPower / defenseTotal : attackPower > 0 ? 99 : 0;
    var breachChance = getBreachChance(defenseTotal, attackPower);
    var roll = Math.random();
    var survived = roll >= breachChance;
    var isHorde = options && typeof options.isHorde === 'boolean' ? options.isHorde : day % 7 === 0;
    var outcome = survived ? (pressure <= 0.55 ? 'secure' : pressure <= 0.9 ? 'pressured' : 'strained') : 'breached';
    var waveLabel = this.getZombieWaveLabel(day, isHorde);

    if (isHorde) {
      log.push('【' + waveLabel + '来袭！】成群丧尸向营地涌来！');
    } else {
      log.push('夜幕降临，' + waveLabel + '开始靠近营地...');
    }

    log.push('营地防御力: ' + defenseTotal + ' | 丧尸攻击力: ' + attackPower);
    log.push('防线压力: ' + Math.round(pressure * 100) + '% | 突破风险: ' + Math.round(breachChance * 100) + '%');

    if (survived) {
      if (outcome === 'secure') {
        log.push('防御工事坚固，丧尸几乎无法靠近。');
        log.push('营地安然度过了这一夜。');
      } else if (outcome === 'pressured') {
        log.push('丧尸冲击了防线，经过激烈战斗成功击退。');
        var foodLoss = getCappedLoss(gameState, 'food', 0, 1 + dayStage + (isHorde ? 1 : 0));
        addMaterialDamage(damages, foodLoss, 0);
        log.push(describeLoss(foodLoss, 0));
      } else {
        log.push('防线差点被突破！勉强守住了营地。');
        var foodLoss = getCappedLoss(gameState, 'food', 1, 2 + dayStage + (isHorde ? 1 : 0));
        var woodLoss = getCappedLoss(gameState, 'wood', 0, 1 + dayStage + (isHorde ? 1 : 0));
        addMaterialDamage(damages, foodLoss, woodLoss);
        log.push(describeLoss(foodLoss, woodLoss));

        var strainedInjuryChance = Math.min(0.65, 0.15 + dayStage * 0.08 + Math.max(0, pressure - 0.9) * 0.25);
        var campMembers = getCampMembers(gameState);
        if (campMembers.length > 0 && Math.random() < strainedInjuryChance) {
          var unlucky = pick(campMembers);
          damages.push({ type: 'injury', detail: { memberId: unlucky.id, injuryType: 'light' } });
          log.push(unlucky.name + '在防御战中受了轻伤。');
        }
      }
    } else {
      log.push('丧尸突破了防线！守备队正在组织营地撤退与反击！');
      var foodLoss = getCappedLoss(gameState, 'food', 1 + dayStage, 3 + dayStage * 2 + (isHorde ? 1 : 0));
      var woodLoss = getCappedLoss(gameState, 'wood', dayStage > 0 ? 1 : 0, 1 + dayStage + (isHorde ? 1 : 0));
      addMaterialDamage(damages, foodLoss, woodLoss);
      log.push(describeLoss(foodLoss, woodLoss));

      var injuryChance = Math.min(0.9, 0.4 + dayStage * 0.08 + Math.min(0.25, pressure * 0.1));
      var campMembers = getCampMembers(gameState);
      if (campMembers.length > 0 && Math.random() < injuryChance) {
        var maxInjured = Math.min(campMembers.length, 1 + Math.floor(dayStage / 2));
        var injuredCount = randInt(1, maxInjured);
        var pool = campMembers.slice();
        for (var i = 0; i < injuredCount; i++) {
          var idx = Math.floor(Math.random() * pool.length);
          var m = pool[idx];
          var heavyChance = Math.min(0.45, 0.05 + dayStage * 0.07 + (pressure > 1.3 ? 0.12 : 0));
          var injType = Math.random() < heavyChance ? 'heavy' : 'light';
          damages.push({ type: 'injury', detail: { memberId: m.id, injuryType: injType } });
          log.push(m.name + '受了' + (injType === 'heavy' ? '重伤' : '轻伤') + '！');
          pool.splice(idx, 1);
          if (pool.length === 0) break;
        }
      }
    }

    return {
      survived: survived,
      outcome: outcome,
      pressure: pressure,
      breachChance: breachChance,
      waveLabel: waveLabel,
      log: log,
      damages: damages
    };
  },

  getRaiderAttackPower: function(day) {
    day = Math.max(1, day || 1);
    var campaignDay = Math.min(45, day);
    var elapsed = campaignDay - 1;
    var power = 44 + elapsed * 2.7 + elapsed * elapsed * 0.025;
    if (day > 45) power += (day - 45) * 6;
    return Math.floor(power);
  },

  generateRaiderDefense: function(gameState, defenseTotal, attackPower) {
    var log = ['【敌对势力入侵】武装掠夺者趁夜逼近营地！'];
    var damages = [];
    var day = Math.max(1, gameState.day || 1);
    var dayStage = Math.min(5, Math.floor((day - 1) / 10));
    var pressure = defenseTotal > 0 ? attackPower / defenseTotal : attackPower > 0 ? 99 : 0;
    var breachChance = getBreachChance(defenseTotal, attackPower);
    var survived = Math.random() >= breachChance;
    var outcome = survived ? (pressure <= 0.55 ? 'secure' : pressure <= 0.9 ? 'pressured' : 'strained') : 'breached';
    var loot = { materials: {}, equipment: null };

    log.push('营地防御力: ' + defenseTotal + ' | 敌对势力战力: ' + attackPower);
    log.push('防线压力: ' + Math.round(pressure * 100) + '% | 失守风险: ' + Math.round(breachChance * 100) + '%');

    if (survived) {
      log.push(outcome === 'secure'
        ? '守备队提前发现敌踪，以交叉火力击溃了入侵者。'
        : '守备队经过交火击退了入侵者，营地防线仍然完整。');
      loot.materials.steel = randInt(1, 2 + dayStage);
      loot.materials.cloth = randInt(1, 2 + dayStage);
      if (Math.random() < 0.65) {
        var ammoType = day >= 12 && Math.random() < 0.45 ? 'rifleAmmo' : 'lightAmmo';
        loot.materials[ammoType] = randInt(1, 3 + dayStage);
      }
      if (Math.random() < Math.min(0.45, 0.25 + dayStage * 0.04)) {
        loot.equipment = getRaidEquipment(day);
      }
      log.push('清理战场后缴获：' + formatRaidLoot(loot) + '。');
    } else {
      log.push('敌对势力突破外围防线，抢走部分储备后撤离！');
      var foodLoss = getCappedLoss(gameState, 'food', 1, 2 + dayStage);
      var medkitLoss = getCappedLoss(gameState, 'medkit', 0, 1 + Math.floor(dayStage / 2));
      var steelLoss = getCappedLoss(gameState, 'steel', 0, 1 + dayStage);
      var detail = {};
      if (foodLoss > 0) detail.food = -foodLoss;
      if (medkitLoss > 0) detail.medkit = -medkitLoss;
      if (steelLoss > 0) detail.steel = -steelLoss;
      if (Object.keys(detail).length > 0) damages.push({ type: 'material', detail: detail });
      var lossParts = [];
      if (foodLoss > 0) lossParts.push(foodLoss + '份任务口粮');
      if (medkitLoss > 0) lossParts.push(medkitLoss + '个医疗包');
      if (steelLoss > 0) lossParts.push(steelLoss + '钢铁');
      log.push(lossParts.length > 0 ? '物资损失：' + lossParts.join('、') + '。' : '仓库及时封锁，物资没有进一步损失。');

      var defenders = getCampMembers(gameState);
      if (defenders.length > 0 && Math.random() < Math.min(0.8, 0.35 + pressure * 0.18)) {
        var injured = pick(defenders);
        var injuryType = pressure > 1.35 && Math.random() < 0.35 ? 'heavy' : 'light';
        damages.push({ type: 'injury', detail: { memberId: injured.id, injuryType: injuryType } });
        log.push(injured.name + '在抵抗入侵时受到' + (injuryType === 'heavy' ? '重伤' : '轻伤') + '。');
      }
    }

    return {
      survived: survived,
      outcome: outcome,
      pressure: pressure,
      breachChance: breachChance,
      log: log,
      damages: damages,
      loot: loot
    };
  }
};

module.exports = CombatSystem;

};

__modules["js/systems/treatment.js"] = function(module, exports, require) {
var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');

var REQUIRED_PROGRESS = { light: 1, heavy: 3, infected: 5 };
var INJURY_PRIORITY = { light: 1, heavy: 2, infected: 3 };
var MEDICINE_RECIPES = [
  {
    id: 'bandage', name: '简易绷带', level: 1, amount: 2,
    cost: { cloth: 2 }, desc: '处理轻伤，少量推进重伤治疗'
  },
  {
    id: 'herbalMedicine', name: '药草敷剂', level: 1, amount: 1,
    cost: { herb: 3, cloth: 1 }, desc: '稳定重伤并恢复较多生命'
  },
  {
    id: 'medkit', name: '医疗包', level: 2, amount: 1,
    cost: { bandage: 2, herb: 2 }, desc: '显著推进伤病治疗，帐篷Lv.2解锁'
  }
];
var MEDICINE_EFFECTS = {
  bandage: { name: '简易绷带', progress: 1, healthPercent: 0.12, injuries: ['light', 'heavy'] },
  herbalMedicine: { name: '药草敷剂', progress: 1.5, healthPercent: 0.22, injuries: ['light', 'heavy'] },
  medkit: { name: '医疗包', progress: 2.5, healthPercent: 0.35, injuries: ['light', 'heavy', 'infected'] }
};

function getBuilding(gameState) {
  if (!gameState.buildings) gameState.buildings = {};
  if (!gameState.buildings.tent) gameState.buildings.tent = { level: 0, patients: [] };
  if (!gameState.buildings.tent.patients) gameState.buildings.tent.patients = [];
  return gameState.buildings.tent;
}

function getMember(gameState, memberId) {
  var members = gameState.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId || members[i].charId === memberId) return members[i];
  }
  return null;
}

function getHealSpeedBonus(gameState) {
  var members = gameState.members || [];
  var best = 0;
  for (var i = 0; i < members.length; i++) {
    if (members[i].status === 'mission') continue;
    best = Math.max(best, MemberSystem.getTraitEffect(members[i], 'healSpeedPercent'));
  }
  return best;
}

var TreatmentSystem = {
  getMedicineRecipes: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    var tier = data ? data.medicineTier || 0 : 0;
    var inventory = gameState.inventory || {};
    var result = [];
    for (var i = 0; i < MEDICINE_RECIPES.length; i++) {
      var recipe = MEDICINE_RECIPES[i];
      result.push({
        recipe: recipe,
        unlocked: tier >= recipe.level,
        canCraft: tier >= recipe.level && EconomySystem.hasMaterials(gameState, recipe.cost),
        stock: inventory[recipe.id] || 0
      });
    }
    return result;
  },

  craftMedicine: function (gameState, recipeId) {
    var recipes = this.getMedicineRecipes(gameState);
    for (var i = 0; i < recipes.length; i++) {
      var entry = recipes[i];
      if (entry.recipe.id !== recipeId) continue;
      if (!entry.unlocked) {
        return { success: false, reason: '医疗帐篷达到Lv.' + entry.recipe.level + '后解锁' };
      }
      if (!entry.canCraft) return { success: false, reason: '制作材料不足' };
      EconomySystem.spendMaterials(gameState, entry.recipe.cost);
      EconomySystem.addMaterial(gameState, entry.recipe.id, entry.recipe.amount);
      return {
        success: true,
        recipe: entry.recipe,
        name: entry.recipe.name,
        amount: entry.recipe.amount,
        stock: gameState.inventory[entry.recipe.id]
      };
    }
    return { success: false, reason: '未知药品配方' };
  },

  getMedicineOptions: function (gameState, memberId) {
    var member = getMember(gameState, memberId);
    var inventory = gameState.inventory || {};
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    var result = [];
    var ids = Object.keys(MEDICINE_EFFECTS);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var effect = MEDICINE_EFFECTS[id];
      var stock = inventory[id] || 0;
      var reason = '';
      if (!member || !member.injury) reason = '该成员无需治疗';
      else if (effect.injuries.indexOf(member.injury) === -1) reason = effect.name + '不适用于当前伤势';
      else if (member.injury === 'infected' && (!data || !data.canTreatInfection)) reason = '帐篷Lv.3后才能治疗感染';
      else if (stock <= 0) reason = '库存不足，请先制作或收集';
      result.push({ id: id, effect: effect, stock: stock, usable: !reason, reason: reason });
    }
    return result;
  },

  useMedicine: function (gameState, memberId, medicineId) {
    var member = getMember(gameState, memberId);
    var options = this.getMedicineOptions(gameState, memberId);
    var option = null;
    for (var i = 0; i < options.length; i++) {
      if (options[i].id === medicineId) option = options[i];
    }
    if (!option) return { success: false, reason: '未知药品' };
    if (!option.usable) return { success: false, reason: option.reason };

    var injury = member.injury;
    var required = REQUIRED_PROGRESS[injury] || 1;
    EconomySystem.spendMaterials(gameState, (function () {
      var cost = {};
      cost[medicineId] = 1;
      return cost;
    })());
    member.healProgress = (member.healProgress || 0) + option.effect.progress;
    var recovered = Math.ceil(MemberSystem.getMaxHealth(member, gameState) * option.effect.healthPercent);
    var beforeHealth = MemberSystem.getCurrentHealth(member, gameState);
    MemberSystem.recoverHealth(member, recovered, gameState);
    var healed = member.healProgress >= required;
    if (healed) {
      MemberSystem.healMember(member);
      member.healProgress = 0;
      this.discharge(gameState, member.id);
    } else {
      member.status = 'injured';
    }
    return {
      success: true,
      member: member,
      medicineName: option.effect.name,
      healed: healed,
      injury: injury,
      progress: member.healProgress,
      required: required,
      recoveredHealth: MemberSystem.getCurrentHealth(member, gameState) - beforeHealth
    };
  },

  getCapacity: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    return data ? data.treatSlots : 0;
  },

  getPatients: function (gameState) {
    var building = getBuilding(gameState);
    var valid = [];
    for (var i = 0; i < building.patients.length; i++) {
      var member = getMember(gameState, building.patients[i]);
      if (member && member.injury) valid.push(member.id);
    }
    building.patients = valid;
    return valid;
  },

  autoAdmitInjured: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    var patients = this.getPatients(gameState);
    var members = gameState.members || [];
    var candidates = [];
    var capacity = this.getCapacity(gameState);

    for (var i = 0; i < members.length; i++) {
      var member = members[i];
      if (!member.injury || member.status === 'mission' || member.status === 'guard') continue;
      if (patients.indexOf(member.id) !== -1) continue;
      var treatable = member.injury !== 'infected' || data && data.canTreatInfection;
      candidates.push({ member: member, order: i, treatable: treatable });
    }

    candidates.sort(function (a, b) {
      if (a.treatable !== b.treatable) return a.treatable ? -1 : 1;
      var severity = (INJURY_PRIORITY[b.member.injury] || 0) - (INJURY_PRIORITY[a.member.injury] || 0);
      return severity || a.order - b.order;
    });

    var admitted = [];
    var waiting = [];
    for (var j = 0; j < candidates.length; j++) {
      if (candidates[j].treatable && patients.length < capacity) {
        var result = this.admit(gameState, candidates[j].member.id);
        if (result.success) {
          patients.push(candidates[j].member.id);
          admitted.push(candidates[j].member);
          continue;
        }
      }
      waiting.push(candidates[j].member);
    }
    return { admitted: admitted, waiting: waiting };
  },

  admit: function (gameState, memberId) {
    var member = getMember(gameState, memberId);
    if (!member || !member.injury) return { success: false, reason: '该成员无需治疗' };
    if (member.status === 'mission' || member.status === 'guard') {
      return { success: false, reason: '成员当前无法入院' };
    }
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    if (member.injury === 'infected' && (!data || !data.canTreatInfection)) {
      return { success: false, reason: '当前帐篷等级无法治疗感染' };
    }
    var patients = this.getPatients(gameState);
    if (patients.indexOf(member.id) !== -1) return { success: false, reason: '成员已在治疗中' };
    if (patients.length >= this.getCapacity(gameState)) return { success: false, reason: '治疗床位已满' };
    building.patients.push(member.id);
    member.status = 'injured';
    member.healProgress = member.healProgress || 0;
    return { success: true };
  },

  discharge: function (gameState, memberId) {
    var patients = this.getPatients(gameState);
    var index = patients.indexOf(memberId);
    if (index === -1) return false;
    getBuilding(gameState).patients.splice(index, 1);
    return true;
  },

  processNight: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    if (!data) return [];

    var logs = [];
    var admission = this.autoAdmitInjured(gameState);
    if (admission.admitted.length > 0) {
      logs.push('医疗帐篷自动收治：' + admission.admitted.map(function (member) { return member.name; }).join('、') + '。');
    }
    if (admission.waiting.length > 0) {
      logs.push('治疗床位已满，' + admission.waiting.map(function (member) { return member.name; }).join('、') + '正在等待。');
    }

    var patientIds = this.getPatients(gameState).slice();
    var healRate = 1 + getHealSpeedBonus(gameState) / 100;
    for (var i = 0; i < patientIds.length; i++) {
      var member = getMember(gameState, patientIds[i]);
      if (!member || !member.injury) continue;
      if (member.injury === 'infected' && !data.canTreatInfection) {
        logs.push(member.name + '的感染需要更高级的帐篷。');
        continue;
      }

      member.healProgress = (member.healProgress || 0) + data.healSpeedMod * healRate;
      var required = REQUIRED_PROGRESS[member.injury] || 1;
      if (member.healProgress >= required) {
        MemberSystem.healMember(member);
        member.healProgress = 0;
        this.discharge(gameState, member.id);
        logs.push(member.name + '治疗完成，已经恢复健康。');
      } else {
        logs.push(member.name + '治疗进度 ' + Math.floor(member.healProgress * 10) / 10 + '/' + required + '。');
      }
    }
    return logs;
  }
};

module.exports = TreatmentSystem;

};

__modules["js/data/mission-interactions.js"] = function(module, exports, require) {
var data = {
  travelStories: {
    collect: [
      {
        narrative: '风把旧商场门口的塑料布吹得猎猎作响。{unit}沿墙避开碎玻璃，逐间检查被撬开的店铺，最后在倒塌货架后发现几箱没有受潮的物资；楼上传来的拖步声也越来越近。',
        dialogue: ['{partner}：“东侧清点完了，没有活人的脚印，但安全门后有动静。”', '{leader}：“只拿确定有用的，给撤离路线留出体力和时间。”']
      },
      {
        narrative: '{unit}跟着褪色路牌进入旧仓储区。装卸平台上散着新鲜罐头包装，说明不久前还有人来过；铁门后的撞击声时断时续，远征人员只能压低脚步，在陌生拾荒者回来前完成搜索。',
        dialogue: ['{leader}：“先查保质期和封口，别把一背包废品带回营地。”', '{partner}：“西侧通道还能走，我会盯住入口。”']
      },
      {
        narrative: '清晨的雾压在低矮店铺之间，{unit}沿排水沟找到一串被雨水冲淡的搬运痕迹。痕迹经过药房后门，又在一辆侧翻货车旁突然中断；车厢里仍有封装物资，驾驶室的收音机却刚被人取走电池。',
        dialogue: ['{leader}：“物资能带走，先找清楚拿走电池的人去了哪里。”', '{partner}：“巷口有鞋印，我守车，你查到转角就回来。”']
      },
      {
        narrative: '{unit}在目标区域发现一处用床单遮住的临时货栈。木箱按重量重新做过记号，地上还留着两种不同尺寸的车辙；仓主可能刚撤离，也可能躲在高处等拾荒者替他打开有问题的箱子。',
        dialogue: ['{partner}：“最外面的箱子太干净，像是故意留给人碰的。”', '{leader}：“先查绳结和地面，真正值钱的东西不会放在第一眼看见的地方。”']
      }
    ],
    rescue: [
      {
        narrative: '求救信号在楼群间忽强忽弱，背景里夹着金属敲击和压抑的哭声。{unit}循着回声进入居民楼，每到一个转角都先标记退路；墙上的血迹已经发黑，楼上却刚刚又传来三下约定好的敲击。',
        dialogue: ['{partner}：“信号还在移动，他们可能正被逼向楼顶。”', '{leader}：“先回应身份，让受困者安静下来；恐慌会把整栋楼都引醒。”']
      },
      {
        narrative: '天色压低后，远处窗口再次闪过约定好的灯光。{unit}避开停满废车的主路，从相连店铺后门接近目标；沿途留下的粉笔箭头表明受困者仍在尝试自救，也让撤离方向逐渐清晰。',
        dialogue: ['{leader}：“我们已经接近。先确认人数和伤势，再决定怎么撤。”', '{partner}：“后巷能通向河堤，带上行动不便的人也能走。”']
      },
      {
        narrative: '无线电里的求救声突然中断，{unit}只能根据最后出现的汽笛声寻找目标。废弃公交站后方留有一副担架和半瓶温水，血滴一路通向地下通道；那里能避开街面尸群，也可能已经被别的幸存者封锁。',
        dialogue: ['{partner}：“水还是温的，他们离开不到一刻钟。”', '{leader}：“沿血迹走，但每个岔口都留下回程标记，伤员经不起第二次迷路。”']
      },
      {
        narrative: '{unit}抵达目标建筑时，受困者正用镜片向对面楼顶传递信号。另一端也有人回应，却始终不肯报出身份；楼下感染者被闪光吸引得越来越密，救援对象必须在两条互不信任的路线之间尽快选择。',
        dialogue: ['{leader}：“告诉他们七号营地的撤离规则，不要求他们立刻相信。”', '{partner}：“对面楼的人在数我们的队员，我会盯住那扇窗。”']
      }
    ],
    explore: [
      {
        narrative: '{unit}越过地图最后一条已知街道，进入被雨雾吞没的工业区。潮湿墙面上有新鲜擦痕，排水沟里还压着没有褪色的烟头；这里显然不只有丧尸活动，而且有人刻意抹去了路标。',
        dialogue: ['{partner}：“痕迹最多两天，对方熟悉这里，也不想被发现。”', '{leader}：“记录坐标和退路，不追踪；未知区域最忌讳被好奇心牵着走。”']
      },
      {
        narrative: '旧城区主路被连环相撞的车辆彻底截断。{unit}从消防梯登上楼顶，借水塔和远处烟柱重新校准方向，又发现一条穿过学校操场的隐蔽路线；操场铁门上挂着刚换不久的锁。',
        dialogue: ['{leader}：“以水塔为基准修正地图，把那扇新锁也标成未知威胁。”', '{partner}：“路线记下了，回程能快半小时，但我们不能从原路暴露营地。”']
      },
      {
        narrative: '{unit}沿着断续电缆进入一片地图未标注的维修区。几盏应急灯仍按顺序亮灭，配电箱上有人写下每天的电压变化；记录今天早晨才更新，维护者却没有留下任何生活物资或睡过的痕迹。',
        dialogue: ['{partner}：“有人只来维护设备，不在这里过夜。”', '{leader}：“把亮灯顺序记下来，它可能不是照明，而是在给谁传路标。”']
      },
      {
        narrative: '雨后积水映出远处楼顶一面短暂升起的白旗。{unit}绕过正门，从相邻厂房的连廊接近，却发现白旗只是绑在定时装置上；楼内脚印有进无出，墙上还新画了一条通向地下的箭头。',
        dialogue: ['{leader}：“旗子在替某个人吸引注意，地下才是他不想让人看见的地方。”', '{partner}：“入口能开，我先确认里面有没有第二套机关。”']
      }
    ],
    eliminate: [
      {
        narrative: '目标区域安静得反常，连通常追着腐肉盘旋的乌鸦都不见踪影。{unit}沿翻倒车辆和水泥墩交替推进，在路口发现尸群留下的拖痕全部朝同一栋地下商场汇聚；空街更像一张张开的口。',
        dialogue: ['{leader}：“先找出尸群的回流路线，别被眼前这点安静骗进去。”', '{partner}：“武器就位，撤离通道也清出来了，等你的信号。”']
      },
      {
        narrative: '{unit}在外围发现成片拖行痕迹，干涸血迹一直延伸到半塌的公交总站。零散感染者正被里面的声响吸引过去，威胁数量还在增长；好消息是预定撤离路线尚未被堵死。',
        dialogue: ['{partner}：“现在动手还能分批处理，再晚一点就会聚成尸群。”', '{leader}：“按撤离线推进，不追击落单目标；活着完成任务比多杀几个重要。”']
      },
      {
        narrative: '目标区外围散着一圈被割断的警报线，说明有人比{unit}更早准备过清剿。几具感染者倒在狭窄火力口内，致命伤方向却来自两处不同屋顶；布置者可能内讧，也可能故意留下半套陷阱等别人接手。',
        dialogue: ['{leader}：“别站进别人画好的射界，先把两侧屋顶都查清。”', '{partner}：“警报线还能接回去，撤离时可以替我们拖住后面。”']
      },
      {
        narrative: '{unit}接近目标后，原本聚在广场的感染者突然分成两股，分别追向不同频率的蜂鸣声。声源藏在排水井和废弃广告牌里，线路都很新；有人正在测试尸群反应，也把整个清剿区域变成了随时会改变方向的陷阱。',
        dialogue: ['{partner}：“两个声源不同步，关掉一个会把另一股全引过来。”', '{leader}：“先找控制者。只处理尸群，我们永远跟在他的按钮后面。”']
      }
    ]
  },

  events: [
    {
      id: 'hostile_outpost', title: '高架桥下的武装营地',
      types: ['collect', 'explore', 'eliminate'], weight: 4,
      narrative: '黄昏前，{unit}在高架桥下发现一圈新焊接的铁皮围墙。瞭望台上两名武装人员轮流巡逻，院内堆着带军用标记的箱子；桥墩后还停着一辆能追上远征队的摩托。对方暂时没有发现队伍，但这里正卡在返程必经路线上。',
      dialogue: '{leader}：“营地，这里是{mission}小队。趁换岗突袭能消除追踪风险，也可能陷入交火；绕行更稳，但会拖长路程。请决定。”',
      choices: [
        {
          id: 'assault', label: '歼灭武装人员', risk: '高风险 · 可能受伤',
          desc: '切断瞭望台后主动交战；胜利可缴获弹药、钢材与钻石，失败将影响后续任务。',
          effect: { handler: 'combat', enemyPower: 78, rewards: { steel: [4, 8], lightAmmo: [3, 7], gems: [2, 4] }, powerBonus: 0.06 }
        },
        {
          id: 'avoid', label: '隐蔽绕行', risk: '低风险 · 优先消耗1份口粮',
          desc: '借桥墩和排水渠绕开据点；没有口粮时仍可执行，但队员会因饥饿损失状态。',
          effect: { handler: 'avoid', foodCost: 1, encounterReduction: 0.08 }
        }
      ]
    },
    {
      id: 'abandoned_clinic', title: '亮着应急灯的诊所',
      types: ['collect', 'rescue', 'explore'], weight: 3,
      narrative: '{unit}经过一间仍亮着应急灯的社区诊所。半开的卷帘门下压着一只旧背包，柜台后的药柜大多完好，里间却不断传来指甲刮过玻璃的声音；地面血迹通向后门，无法判断里面困着感染者还是伤员。',
      dialogue: '{partner}：“我们还剩{medkit}个医疗包。这里的药品能救人，但狭窄空间会让撤退很困难。营地，请给方案。”',
      choices: [
        {
          id: 'search', label: '进入诊所搜索', risk: '中风险 · 可能受伤',
          desc: '封住后门后进入诊所，承担近距离受伤风险，尝试带回草药、医疗包和钻石。',
          effect: { handler: 'search', injuryRisk: 0.24, rewards: { herb: [5, 9], medkit: [1, 2], gems: [1, 3] } }
        },
        {
          id: 'mark', label: '标记位置后离开', risk: '安全 · 获得路线情报',
          desc: '记录入口、声源与撤离路线，不拿眼前物资，为任务最终阶段保留状态和情报。',
          effect: { handler: 'prepare', powerBonus: 0.08, encounterReduction: 0.03 }
        }
      ]
    },
    {
      id: 'stranded_family', title: '收费站里的求救者',
      types: ['rescue', 'explore', 'collect'], weight: 3,
      narrative: '收费站二层传来断续的敲击声。一家三口被困了两天，楼梯间徘徊着几只感染者；孩子已经站不稳，父亲手里却紧攥着一枚保存附近仓库路线的数据晶片。把人带到安全点并不难，难的是他们至少需要一份口粮才能走完后半程。',
      dialogue: '{leader}：“他们需要1份口粮才能撤离，我们背包里只剩{food}份。晶片可能有价值，但不能拿不存在的补给许诺。营地，请决定。”',
      choices: [
        {
          id: 'help', label: '救出并提供食物', risk: '消耗1份口粮',
          desc: '清理楼梯并护送一家人，用真实补给换取数据晶片，同时提升队伍士气。',
          requirements: { food: 1 },
          effect: { handler: 'support', foodCost: 1, morale: 4, rewards: { gems: [2, 4] } }
        },
        {
          id: 'continue', label: '留下路线继续任务', risk: '无额外消耗',
          desc: '留下安全路线和营地频率，继续执行原任务；不消耗补给，也不会获得晶片。',
          effect: { handler: 'avoid', foodCost: 0, encounterReduction: 0.03 }
        }
      ]
    },
    {
      id: 'blocked_overpass', title: '堵死的高架入口',
      types: ['rescue', 'eliminate', 'explore'], weight: 2,
      narrative: '通往目标区的高架入口被连环相撞的车辆彻底堵死。车缝间散着工程工具箱，油罐车驾驶室里还能看见一串备用钥匙；可一旦移动护栏，金属摩擦声会传遍整片街区。另一条旧隧道更安静，却要多走数小时。',
      dialogue: '{partner}：“强行通过能抢到工具和时间，也可能把附近的感染者全引来。隧道更稳，但我们只剩{food}份口粮。等待指示。”',
      choices: [
        {
          id: 'clear', label: '清理车辆强行通过', risk: '中风险 · 获取钢铁',
          desc: '制造声响清出道路，承担近距离受伤风险；成功可回收钢材并提高最终行动战力。',
          effect: { handler: 'search', injuryRisk: 0.18, rewards: { steel: [5, 10], gems: [1, 2] }, powerBonus: 0.05 }
        },
        {
          id: 'detour', label: '从旧隧道绕行', risk: '优先消耗1份口粮',
          desc: '避开噪声和尸群；没有口粮时仍可绕行，但额外路程会损失体力与士气。',
          effect: { handler: 'avoid', foodCost: 1, encounterReduction: 0.06 }
        }
      ]
    }
  ]
};

var MISSION_ROOTS = [
  { missionId: 'search_easy', type: 'collect', title: '街区里的新鲜车辙', locationTags: ['residential', 'street'], peopleTags: ['scavenger'], contentTags: ['wood', 'food'], scene: '搜索街区边缘时，队伍在积灰路面上发现两道刚留下的手推车车辙。轨迹绕过便利店，最后消失在一栋封死侧门的五金铺后巷；窗内货架仍有木料和罐头，屋顶却挂着陌生拾荒者用来示警的红布。', alternatives: [
    { key: 'shutter', title: '卷帘门后的敲击', scene: '五金铺的卷帘门从里面锁着，每隔一阵便传出两轻一重的敲击。门缝下没有血迹，旁边堆放的木板却刚被人重新分类；队伍可以回应敲击，也可以先从隔壁楼梯绕到屋顶确认里面究竟是幸存者还是诱饵。' },
    { key: 'freezer', title: '仍有余温的便利店', scene: '街角便利店的冷柜早已停电，压缩机外壳却残留着温度。收银台后散着今天才拆开的食品包装，仓库门上还夹着一根细线；附近有人使用过发电机，并在离开前故意留下了触碰警报。' }
  ] },
  { missionId: 'collect_farm', type: 'collect', title: '农场水塔下的灯光', locationTags: ['farm', 'rural'], peopleTags: ['farmer', 'scavenger'], contentTags: ['food', 'cloth'], scene: '队伍抵达废弃农场时，灌溉渠里还有缓慢流动的水，仓房门口散着新剥的玉米叶。水塔下每隔几十秒就闪过一次手电光，谷仓内也传来压低的交谈声；目标物资近在眼前，但这里显然已有另一批搜寻者。', alternatives: [
    { key: 'scarecrow', title: '稻草人胸口的收音机', scene: '农田中央的稻草人胸前绑着一台旧收音机，循环播放拖拉机工作的声音，把零散感染者引向干涸池塘。田埂上留有刚踩出的靴印，说明布置机关的人仍在附近，粮仓也可能处于他的监视范围。' },
    { key: 'greenhouse', title: '温室后方的炊烟', scene: '废弃温室后方升起一缕很淡的炊烟，塑料棚内成排蔬菜被重新浇过水。仓房外没有尸群，门把上却涂着新鲜动物血；有人在这里恢复生产，也可能用看似安全的农场吸引缺粮队伍靠近。' }
  ] },
  { missionId: 'rescue_house', type: 'rescue', title: '居民楼里的三次敲击', locationTags: ['residential', 'apartment'], peopleTags: ['civilian', 'family'], contentTags: ['rescue', 'medical'], scene: '求救频率把队伍引到一栋倾斜的居民楼。四层窗户按约定闪了三次灯，楼道里却堆满被拖动过的家具；门后有人努力压住哭声，地下车库同时传来撞击卷帘门的闷响，留给救援的时间正在缩短。', alternatives: [
    { key: 'intercom', title: '电梯对讲机里的呼吸', scene: '居民楼电梯停在七层，轿厢对讲机却仍有微弱电流。一个孩子压低声音报告屋内人数，话到一半便被成年人捂住麦克风；与此同时，楼梯间的防火门正在被什么东西从下方反复撞击。' },
    { key: 'rooftop', title: '屋顶晾起的白床单', scene: '目标楼顶晾着一张写有伤员数量的白床单，风向每变一次，数字后方就会露出另一行被遮住的字。受困者似乎不敢公开说明威胁来源；相邻楼顶还有镜片反光，救援行动可能正被第三方观察。' }
  ] },
  { missionId: 'explore_market', type: 'explore', title: '超市冷库的备用电源', locationTags: ['market', 'urban'], peopleTags: ['scavenger', 'civilian'], contentTags: ['map', 'food'], scene: '废弃超市的自动门早已碎裂，冷库方向却传来低沉的发电机声。货架间有人用荧光粉标出一条路线，终点旁写着“别开二号门”；队伍既需要完成区域勘察，也必须判断这些标记来自善意提醒还是诱饵。', alternatives: [
    { key: 'receipt', title: '收银机吐出的新小票', scene: '超市入口的收银机突然吐出一张带有今天时间的小票，商品栏全是坐标数字。电源线穿过货架通向监控室，沿途摄像头都被转向同一条通道；有人正借这套系统向外传递位置，或者引导闯入者深入。' },
    { key: 'footprints', title: '冷库门前的赤脚印', scene: '冷库门前凝着一层薄霜，上面留有一串成年人的赤脚印，进去后却没有出来的痕迹。门旁温度记录显示内部曾短暂升温，排风口还夹着一角地图；队伍必须确认冷库里保存的是食物、活人还是感染样本。' }
  ] },
  { missionId: 'rescue_station', type: 'rescue', title: '车站广播里的暗号', locationTags: ['station', 'transit'], peopleTags: ['civilian', 'survivor'], contentTags: ['rescue', 'transport'], scene: '车站广播每隔五分钟就重复一段残缺报站词，其中夹着求救者约定的暗号。候车大厅被行李和护栏分成数个盲区，站台尽头还停着一列车门敞开的旧列车；幸存者可能藏在控制室，也可能已经被迫转移。', alternatives: [
    { key: 'luggage', title: '行李传送带上的药瓶', scene: '停运多日的行李传送带忽然转动，把一只贴着伤员姓名的药瓶送到大厅。传送带来自封闭安检区，里面有人用不同颜色行李标记安全路线；感染者也正被机器声从站台另一端吸引过来。' },
    { key: 'tunnel', title: '维修隧道里的求救灯', scene: '车站主厅没有活人回应，轨道旁的维修隧道却亮起三次检修灯。门禁记录显示不久前有一群人进入，其中一张卡属于车站保安；隧道能绕过站台尸群，但狭窄空间一旦堵死便没有第二条退路。' }
  ] },
  { missionId: 'eliminate_block', type: 'eliminate', title: '商业街的诱饵铃声', locationTags: ['commercial', 'urban'], peopleTags: ['merchant', 'raider'], contentTags: ['horde', 'ammo'], scene: '商业街深处不断响起商店迎客铃，零散感染者因此向同一个十字路口聚集。队伍在二楼橱窗后发现拉动铃绳的简易机关，附近屋顶还有新鲜脚印；有人正在用尸群封锁街区，清剿行动可能会撞上布置机关的人。', alternatives: [
    { key: 'cutbells', title: '被依次剪断的警报线', scene: '队伍进入商业街时，沿路店铺的警报线正在从远到近逐根断开，像有人提前替他们清出通道。最后一根线连接着目标区中央的汽油桶，屋顶上还有新摆放的沙袋；未知协助者显然希望清剿开始，却没有说明代价。' },
    { key: 'spotter', title: '药房屋顶的观察手', scene: '目标街区的感染者被几声短促口哨牵着移动，声源来自药房屋顶。一个戴防毒面具的人正记录尸群转向时间，发现队伍后没有逃跑，只把一盒弹药放在栏杆边；这可能是合作邀请，也可能是在测量小队反应。' }
  ] },
  { missionId: 'explore_lab', type: 'explore', title: '实验室的第二套门禁', locationTags: ['laboratory', 'underground'], peopleTags: ['scientist', 'security'], contentTags: ['data', 'medical'], scene: '地下实验室主门已经断电，墙内却传出第二套门禁系统工作的轻响。观察窗后散着防护服和翻倒的样本箱，一条用记号笔写下的撤离编号延伸到通风井；队伍必须判断编号是在引导幸存者，还是记录感染扩散顺序。', alternatives: [
    { key: 'sterilize', title: '无人启动的消毒程序', scene: '实验室外廊忽然亮起紫外灯，自动语音要求所有人员在九十秒内进入隔离间。控制台显示程序由内部手动启动，但监控画面只有几件被风吹动的防护服；启动者可能躲在盲区，也可能已经不再是人。' },
    { key: 'lift', title: '样本电梯送来的空箱', scene: '墙内的样本电梯自行上升，送出一只封条完整却重量为零的冷藏箱。箱底刻着下一次运送时间，正好是十分钟后；地下仍有设备运行，也有人按照固定节奏清空重要样本。' }
  ] },
  { missionId: 'collect_arsenal', type: 'collect', title: '军械库外的伪装信标', locationTags: ['military', 'warehouse'], peopleTags: ['soldier', 'raider'], contentTags: ['ammo', 'steel'], scene: '军事仓库外围的旧信标仍在发送识别码，但编码属于已经撤销的部队。铁丝网上新剪开的缺口只够一人通过，里面的弹药箱被分批搬向装甲车库；无论信标来自散兵还是武装团伙，目标物资都正在减少。', alternatives: [
    { key: 'inventory', title: '少了七箱的军械清单', scene: '军械库值班室里压着一张刚被修改的库存表，七箱步枪弹药被划掉，领取栏却没有签名。地面拖痕分别通向靶场和地下车库，两边都传来金属碰撞；搬运者可能分兵，也可能故意制造错误路线。' },
    { key: 'range', title: '靶场尽头的一盏灯', scene: '废弃靶场尽头亮着一盏遮光灯，每次明灭都伴随远处库门开启的声音。弹壳集中在同一个射击位，落尘却显示最近至少有三个人经过；仍占据军械库的人训练有素，并且知道如何隐藏真实人数。' }
  ] },
  { missionId: 'eliminate_horde', type: 'eliminate', title: '尸群背后的移动声源', locationTags: ['highway', 'outskirts'], peopleTags: ['raider', 'survivor'], contentTags: ['horde', 'defense'], scene: '游荡尸群没有像往常一样分散，而是持续追随远处规律移动的金属撞击声。队伍在高坡上看见一辆改装货车正拖着铁链缓慢前行，驾驶者似乎想把尸群引向别处；清剿计划必须先处理这个不断变化的声源。', alternatives: [
    { key: 'toll', title: '收费站循环播放的车流声', scene: '高速收费站的扬声器不断播放灾变前的车流录音，数百只感染者挤在车道之间缓慢移动。控制室窗帘偶尔晃动，线路还接着一台便携电源；有人维持这段录音，并在等尸群聚到特定位置。' },
    { key: 'flare', title: '隔离带外的红色信号弹', scene: '清剿区域外连续升起两枚红色信号弹，尸群随爆响向隔离带缺口转移。发射点留有倒地伤员和一张画到一半的引导图，第三枚信号弹仍装在发射器里；队伍必须决定是否接手这个未完成的计划。' }
  ] },
  { missionId: 'explore_base', type: 'explore', title: '基地塔台的黑匣子信号', locationTags: ['military', 'airfield'], peopleTags: ['soldier', 'engineer'], contentTags: ['data', 'electronics'], scene: '军事基地塔台每隔一小时会短暂发出黑匣子定位信号，随后所有频段同时沉默。跑道上布满被人为拖动的障碍车，维修库方向还有柴油机排烟；这里可能保存着撤离记录，也可能仍由残存部队控制。', alternatives: [
    { key: 'beacon', title: '逆序亮起的跑道灯', scene: '基地跑道灯从尽头向塔台逆序亮起，与飞机降落方向完全相反。灯光尽头停着一辆开门的维修车，车载电台保持发射状态；这串灯可能在引导地面人员，也可能是塔台留给外来者的测试。' },
    { key: 'barracks', title: '营房里更新到今天的日志', scene: '营房桌上的值勤日志一直写到今天早晨，最后一页记录着塔台每次异常发射的时间。床铺没有人睡过，储物柜却少了三套防护装备；记录者仍在基地行动，并刻意避开所有常规休息区域。' }
  ] },
  { missionId: 'rescue_convoy', type: 'rescue', title: '车队断开的尾车', locationTags: ['highway', 'convoy'], peopleTags: ['civilian', 'driver'], contentTags: ['escort', 'rescue'], scene: '幸存者车队通过立交桥后失去了最后一辆车。无线电里只能听见司机断续报告刹车故障，背景还有孩子和伤员的声音；主车队不敢停下，护送队必须决定如何在不暴露整条撤离路线的情况下接回尾车。', alternatives: [
    { key: 'coolant', title: '护栏边断续的冷却液', scene: '队伍沿护栏找到一条断断续续的绿色冷却液痕迹，途中夹着用绷带系成的方向标。痕迹最后离开公路进入废弃服务区，那里停着数辆同型号货车；失联尾车可能主动躲藏，也可能被迫混入其中。' },
    { key: 'phone', title: '应急电话里的儿童报数', scene: '公路应急电话突然接通，一个孩子不断重复车内人数和远处路牌，却不知道车辆停在哪里。通话背景每隔半分钟响起同样的金属摩擦声；队伍可以根据声音定位，也必须赶在车体进一步滑移前找到他们。' }
  ] },
  { missionId: 'eliminate_nest', type: 'eliminate', title: '巢穴外围的活体标记', locationTags: ['nest', 'industrial'], peopleTags: ['scientist', 'cultist'], contentTags: ['infection', 'explosive'], scene: '感染巢穴外围的墙面上钉着几枚带编号的金属牌，编号旁还有刚采集过的组织切口。远处厂房里传出发电机和拖动物体的声音，说明除了感染者，还有人长期观察这里；摧毁巢穴前必须弄清对方是否会干扰行动。', alternatives: [
    { key: 'vent', title: '巢穴上方温热的排风口', scene: '巢穴上方一处废弃排风口仍在向外送出温热气流，滤网上粘着新鲜组织碎片。电缆通向旁边封闭厂房，那里有人定时记录温度；这套设备可能在抑制巢穴扩张，也可能正为内部变化提供条件。' },
    { key: 'drums', title: '编号燃料桶组成的边界', scene: '目标区域外围摆着一圈装有燃料的编号铁桶，间距足以形成连续火墙，却有两桶被故意抽空。地面脚印从空桶位置通向巢穴深处；布置者既准备摧毁这里，也预留了一条只供自己使用的通道。' }
  ] }
];

var TYPE_PROFILES = {
  collect: {
    direct: ['抢先回收关键物资', '高风险 · 可能遭遇争夺', '趁现场势力尚未完成搬运，直接控制物资点并快速装包。'],
    careful: ['沿痕迹排查安全路线', '低风险 · 提升后续成功率', '先确认出入口、脚印和声源，再选择不会被包围的回收路线。'],
    chance: ['与现场人员接触交易', '中风险 · 可能获得额外物资', '利用补给或情报试探对方态度，从谈判和现场机会中扩大收获。'],
    reward: { food: [2, 4], wood: [3, 6], gems: [1, 2] }
  },
  rescue: {
    direct: ['立即突破救援', '高风险 · 优先救出目标', '在威胁合围前强行打开通道，依靠队伍战力迅速接近受困者。'],
    careful: ['建立分段撤离通道', '低风险 · 撤离路线更稳定', '标记安全房间和退路，逐段清理后再带受困者移动。'],
    chance: ['先与受困者核对情况', '中风险 · 获得人物情报', '通过无线电确认人数、伤势和目击内容，再利用现场信息调整方案。'],
    reward: { medkit: [1, 2], cloth: [2, 5], gems: [1, 3] }
  },
  explore: {
    direct: ['深入追踪异常信号', '高风险 · 快速接近核心区域', '放弃外围搜索，沿最强信号和最新痕迹直接进入未知区域。'],
    careful: ['测绘外围并建立坐标', '低风险 · 提升最终战力', '先记录视野、门禁与撤离点，建立完整路线后再继续深入。'],
    chance: ['调查现场留下的线索', '中风险 · 可能发现稀有资料', '检查记录、设备和临时营地，从线索中寻找隐藏入口与额外资源。'],
    reward: { electronics: [1, 3], steel: [2, 4], gems: [1, 3] }
  },
  eliminate: {
    direct: ['主动诱敌集中歼灭', '高风险 · 正面交战', '制造可控声源迫使威胁进入火力区，以正面战斗换取推进速度。'],
    careful: ['分区封锁逐段清剿', '低风险 · 稳定削弱威胁', '封闭岔路并保留撤离口，将目标分成小股后逐一处理。'],
    chance: ['利用第三方留下的布置', '中风险 · 可能缴获弹药', '检查诱饵、陷阱和观察点，把可利用的现场条件转化为战术优势。'],
    reward: { steel: [2, 5], lightAmmo: [2, 5], gems: [1, 3] }
  }
};

var STAGE_DEFINITIONS = {
  collect: [
    { id: 'pressure_2', stage: 2, title: '物资点的第二批来客', scene: '队伍刚控制第一处物资点，街口便出现另一批脚印和拖车声。对方没有立即靠近，而是在相邻建筑里观察装包进度；先前留下的选择已经暴露了部分路线，下一步必须在争夺、隐蔽和交涉之间做出取舍。' },
    { id: 'trace_2', stage: 2, title: '仓单上的隐藏储位', scene: '排查过程中，队伍找到一张被撕掉编号的仓单，残留墨迹指向目标区域更深处的隐藏储位。仓单背面还有陌生人的撤离时间和人数记录，说明额外物资与另一支队伍的行动计划被绑在了一起。' },
    { id: 'threat_3', stage: 3, title: '封锁出口的临时路障', scene: '沿前一阶段路线推进后，队伍发现预定出口多出一道刚搭建的路障，附近散着空弹壳和打翻的物资箱。路障后没有回应，侧巷却不断传来压低的脚步声；早先的决定已经让对方开始针对远征队布置拦截。' },
    { id: 'opportunity_3', stage: 3, title: '无人认领的备用仓库', scene: '前一阶段取得的情报指向一间未被登记的备用仓库。门锁完整，通风口却有新鲜划痕，里面既可能保存大批物资，也可能藏着等待原主人返回的陷阱；队伍仍可改变策略，决定要收获、侦察还是借此设局。' },
    { id: 'resolution_4', stage: 4, title: '最后一批物资的归属', scene: '任务即将收束，剩余物资已经集中到装卸区，先前遇到的人也在外围现身。双方都清楚继续僵持会引来感染者，过去几天的强硬或克制决定了谈判筹码；远征队必须为这条线索做出最后选择。' },
    { id: 'secret_4', stage: 4, title: '物资清单之外的箱子', scene: '撤离前，队伍在清单之外发现一只加锁箱，箱体标记与此前线索完全吻合。开启它可能带来稀有收获，也可能触发原主人留下的警报；忽略箱子能保证任务成果，但会让整条线索留下未解的尾声。' }
  ],
  rescue: [
    { id: 'pressure_2', stage: 2, title: '受困者之间的分歧', scene: '队伍接近受困者后发现，他们对撤离方向意见相反：一部分人坚持等待失散亲属，另一部分人担心威胁随时突破。最初的救援方式让所有人形成了不同期待，若不能尽快统一行动，安全窗口会被争执耗尽。' },
    { id: 'trace_2', stage: 2, title: '伤员留下的移动路线', scene: '分段排查发现，受困者中有人曾带伤离开，并沿途留下布条和简短箭头。路线避开主要威胁，却通向任务范围之外的建筑；追踪可能找回失散者，也可能让现有救援对象等待更久。' },
    { id: 'threat_3', stage: 3, title: '撤离通道里的陌生呼叫', scene: '撤离通道即将打通时，另一组陌生人接入无线电，声称掌握安全出口并要求先带走一名伤员。对方能准确说出现场布局，却拒绝说明身份；此前获得的人物情报使这次接触既像援助，也像一次有准备的截人。' },
    { id: 'opportunity_3', stage: 3, title: '可启动的应急车辆', scene: '队伍在备用通道旁找到一辆仍可启动的应急车辆，油量足以完成一次短途转移。发动机会吸引附近威胁，但能迅速带走伤员和儿童；是否使用车辆，将改变最后撤离时需要面对的敌情与补给压力。' },
    { id: 'resolution_4', stage: 4, title: '最后一批人员撤离', scene: '大部分受困者已经越过危险区，只剩行动最慢的一组仍在原地等待。过去几天建立的路线、信任和伤员状态都汇聚到这一刻；队伍必须决定以速度、火力还是秩序完成最后一段救援。' },
    { id: 'secret_4', stage: 4, title: '求救信号背后的名单', scene: '救援目标交出一份藏在收音机电池仓里的名单，记录着附近多个幸存者据点和失联日期。名单可能成为后续招募线索，也可能暴露他人的藏身处；如何处理它，将决定这场救援留下的是信任还是猜疑。' }
  ],
  explore: [
    { id: 'pressure_2', stage: 2, title: '异常信号突然移动', scene: '队伍追踪的异常信号突然从固定位置转为缓慢移动，沿途门禁也被依次打开。它可能来自携带设备的幸存者，也可能是自动巡检装置正在引导入侵者深入；第一天的推进方式已让队伍进入对方可观察的范围。' },
    { id: 'trace_2', stage: 2, title: '地图上缺失的一层', scene: '测绘结果显示，建筑实际高度比旧图纸多出一层，电缆和排风系统都绕向这片不存在的空间。入口被最近使用过，旁边还留有不同尺寸的脚印；隐藏区域与任务目标高度相关，却显然不是无人区。' },
    { id: 'threat_3', stage: 3, title: '被远程关闭的安全门', scene: '深入过程中，队伍身后的安全门被远程关闭，前方监控器同时亮起红灯。控制者没有发动攻击，只通过扬声器要求队伍放下部分装备；此前追踪到的信号和门禁记录终于指向一个仍在观察现场的人。' },
    { id: 'opportunity_3', stage: 3, title: '仍在运行的数据终端', scene: '隐藏空间里有一台仍在运行的数据终端，屏幕显示最近几天有人持续下载地图和人员记录。复制资料需要停留并恢复供电，直接带走存储器则可能损坏部分内容；队伍需要在完整情报和暴露时间之间取舍。' },
    { id: 'resolution_4', stage: 4, title: '未知区域的完整坐标', scene: '任务最后阶段，队伍终于把零散路线拼成完整坐标，核心区域只剩一道封闭入口。过去几天积累的战术优势、线索与伤势都会影响最终进入方式；完成这一步后，小队即可立即带着记录返营。' },
    { id: 'secret_4', stage: 4, title: '黑匣子里的第二坐标', scene: '目标资料中还藏着一组未在任务简报出现的坐标，距离营地更近，并标记为“备用避难点”。它可能是重要发现，也可能是故意植入的诱导信息；队伍必须决定是否验证、封存或销毁这条线索。' }
  ],
  eliminate: [
    { id: 'pressure_2', stage: 2, title: '威胁开始改变队形', scene: '第一轮行动后，剩余威胁不再盲目追逐声源，而是沿建筑阴影向队伍侧翼移动。远处观察点还出现了短暂反光，说明尸群变化可能与第三方有关；继续清剿前，必须判断这是偶然聚集还是有人在操控路线。' },
    { id: 'trace_2', stage: 2, title: '巢群迁移留下的痕迹', scene: '分区清理后，队伍在地面找到大量方向一致的拖痕和被啃碎的标记牌。痕迹通向任务区域深处，并绕开几处天然障碍；掌握迁移路线能减少正面压力，也可能把小队直接带到威胁最密集的核心。' },
    { id: 'threat_3', stage: 3, title: '火力区里的第二声源', scene: '预定火力区启动后，另一处更强的声源突然响起，把目标从侧面重新拉散。设备藏在一辆加固车辆里，操作者尚未露面；先前的行动显然被人观察，并有人试图让远征队与尸群持续消耗。' },
    { id: 'opportunity_3', stage: 3, title: '可利用的燃料管线', scene: '队伍发现一段仍有残余燃料的地下管线，出口正好位于威胁迁移路线附近。引燃可以快速削弱目标，却会产生浓烟和无法控制的火势；保留管线则能利用地形进行更稳妥的分段清剿。' },
    { id: 'resolution_4', stage: 4, title: '核心威胁进入包围圈', scene: '经过连续几天调整，核心威胁终于进入预设包围圈，第三方声源也失去作用。队伍只需选择最后的歼灭方式，就能完成任务并立即返营；此前保留的弹药、路线和队员状态将在这一战中兑现。' },
    { id: 'secret_4', stage: 4, title: '感染源旁的观察记录', scene: '清剿尾声，队伍在感染源附近找到一套防护严密的观察记录，内容显示有人长期统计尸群反应。带走记录能提供稀有情报，却需要冒险进入污染区；就地销毁更安全，也会切断追查幕后人员的线索。' }
  ]
};

function getNextEvents(type, stage, strategy) {
  if (stage >= 4) return [];
  if (stage === 1) {
    return [type + '_pressure_2', type + '_trace_2'];
  }
  if (stage === 2) {
    return [type + '_threat_3', type + '_opportunity_3'];
  }
  return [type + '_resolution_4', type + '_secret_4'];
}

function createChoices(type, stage) {
  var profile = TYPE_PROFILES[type];
  return [
    {
      id: 'direct', label: profile.direct[0], risk: profile.direct[1], desc: profile.direct[2],
      nextEvents: getNextEvents(type, stage, 'direct'),
      effect: {
        handler: 'combat', enemyPower: 42 + stage * 22, rewards: profile.reward, powerBonus: 0.04
      }
    },
    {
      id: 'careful', label: profile.careful[0], risk: profile.careful[1], desc: profile.careful[2],
      nextEvents: getNextEvents(type, stage, 'careful'),
      effect: {
        handler: 'prepare', powerBonus: 0.07, encounterReduction: 0.05,
        outcomeTitle: '侦察方案取得进展',
        resultText: '队伍没有贸然扩大接触，而是完成路线、声源和人员活动记录。新的情报降低了风险，也让队伍发现了另一条可行路线。'
      }
    },
    {
      id: 'chance', label: profile.chance[0], risk: profile.chance[1], desc: profile.chance[2],
      nextEvents: getNextEvents(type, stage, 'chance'),
      effect: {
        handler: 'search', injuryRisk: 0.10 + stage * 0.02, rewards: profile.reward, powerBonus: 0.03,
        outcomeTitle: '现场机会得到利用',
        resultText: '队伍利用现场人物、设备和残留线索取得额外进展。收获伴随着一定暴露风险，同时确认了两条可以继续推进的路线。'
      }
    }
  ];
}

function buildRootEvent(definition) {
  return {
    id: 'root_' + definition.missionId + (definition.variantKey ? '_' + definition.variantKey : ''),
    chainId: definition.missionId,
    stage: 1,
    root: true,
    parentIds: [],
    missionIds: [definition.missionId],
    types: [definition.type],
    locationTags: definition.locationTags,
    peopleTags: definition.peopleTags,
    contentTags: definition.contentTags,
    weight: 3,
    title: definition.title,
    narrative: definition.scene,
    dialogue: '{leader}：“营地，{leaderAssessment}{leaderApproach}下一步由营地确认：直接推进、查明路线，或利用现场条件。”',
    choices: createChoices(definition.type, 1)
  };
}

function buildStageEvent(type, definition) {
  var parentIds = [];
  if (definition.stage === 3) parentIds = [type + '_pressure_2', type + '_trace_2'];
  if (definition.stage === 4) parentIds = [type + '_threat_3', type + '_opportunity_3'];
  return {
    id: type + '_' + definition.id,
    chainType: type,
    stage: definition.stage,
    root: false,
    parentIds: parentIds,
    types: [type],
    weight: 2,
    title: definition.title,
    narrative: definition.scene,
    dialogue: '{leader}：“营地，现场条件发生变化。现有口粮{food}份、医疗包{medkit}个。{leaderApproach}下一步可以正面推进、继续排查，或利用当前机会。”',
    choices: createChoices(type, definition.stage)
  };
}

for (var legacyIndex = 0; legacyIndex < data.events.length; legacyIndex++) {
  data.events[legacyIndex].legacyOnly = true;
  data.events[legacyIndex].stage = 1;
  data.events[legacyIndex].root = false;
  if (data.events[legacyIndex].choices.length < 3) {
    data.events[legacyIndex].choices.push({
      id: 'observe', label: '保持距离持续观察', risk: '低风险 · 保留后续选择',
      desc: '不立即介入，记录人员、路线和威胁变化，为后续任务阶段保留更多情报。',
      effect: { handler: 'prepare', powerBonus: 0.05, encounterReduction: 0.04 }
    });
  }
}

for (var rootIndex = 0; rootIndex < MISSION_ROOTS.length; rootIndex++) {
  var rootDefinition = MISSION_ROOTS[rootIndex];
  data.events.push(buildRootEvent(rootDefinition));
  var alternatives = rootDefinition.alternatives || [];
  for (var alternativeIndex = 0; alternativeIndex < alternatives.length; alternativeIndex++) {
    data.events.push(buildRootEvent({
      missionId: rootDefinition.missionId,
      type: rootDefinition.type,
      title: alternatives[alternativeIndex].title,
      scene: alternatives[alternativeIndex].scene,
      variantKey: alternatives[alternativeIndex].key,
      locationTags: rootDefinition.locationTags,
      peopleTags: rootDefinition.peopleTags,
      contentTags: rootDefinition.contentTags
    }));
  }
}
var stageTypes = Object.keys(STAGE_DEFINITIONS);
for (var typeIndex = 0; typeIndex < stageTypes.length; typeIndex++) {
  var stageType = stageTypes[typeIndex];
  for (var stageIndex = 0; stageIndex < STAGE_DEFINITIONS[stageType].length; stageIndex++) {
    data.events.push(buildStageEvent(stageType, STAGE_DEFINITIONS[stageType][stageIndex]));
  }
}

module.exports = data;

};

__modules["js/systems/mission-interaction.js"] = function(module, exports, require) {
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var CombatSystem = require('./combat');
var InteractionData = require('../data/mission-interactions');

var MATERIAL_NAMES = {
  wood: '木材', steel: '钢铁', cloth: '布料', food: '任务口粮', medkit: '医疗包',
  herb: '草药', electronics: '电子元件', lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹',
  money: '金币', gems: '钻石'
};
var CONTENT_VERSION = 8;

var MISSION_ASSESSMENTS = {
  collect: '目标物资周围出现新的人员活动，抢先回收和隐蔽搜索各有代价。',
  rescue: '受困者附近出现简报外的威胁，救援速度和撤离安全无法同时保证。',
  explore: '目标区域出现未记录的活动痕迹，继续深入前必须判断它来自幸存者还是陷阱。',
  eliminate: '目标威胁的分布已经改变，贸然开火可能让包围线提前收紧。'
};

var SPECIALTY_APPROACHES = {
  warrior: '我先稳住正面，确保队伍不会被突然切开。',
  doctor: '我先确认伤员与撤离窗口，不能把人从一个险地带进另一个险地。',
  artisan: '我先检查结构和可利用设备，现场留下的东西可能比枪声更有用。',
  scout: '我先确认视野、足迹和退路，再判断哪条路线没有暴露。',
  chef: '我会盯住补给消耗，不能让一次冒进拖垮后半程。',
  leader: '我先统一队形和撤离顺序，避免决定下达后现场仍各自行动。',
  shooter: '我会先确认目标和射界，不让第一枪暴露撤离线。',
  lucky: '我先查清那些不合常理的细节，现场或许还有第三种解法。'
};

var BATTLE_STORY = {
  collect: {
    titleWin: '物资争夺已经平息', titleLose: '队伍撤出物资点',
    contact: '守在物资点另一侧的人影立刻还击，货架和铁皮箱被打得接连作响。',
    objective: '趁对方抬不起头，小队分出人手控制装卸口，把目标物资拖到预定撤离线上。'
  },
  rescue: {
    titleWin: '救援通道已经打开', titleLose: '救援通道被迫放弃',
    contact: '通道里的感染者被脚步声惊动，后方的陌生火力也开始向救援路线逼近。',
    objective: '小队用短促敲击提醒受困者伏低，再交替掩护，把最狭窄的一段出口强行打开。'
  },
  explore: {
    titleWin: '核心区域得到控制', titleLose: '侦察队脱离核心区',
    contact: '暗处的观察者率先暴露位置，随即与被声响引来的感染者一起堵住深入路线。',
    objective: '小队压住两侧入口，迅速越过开阔地，把关键门禁和撤离坐标控制在视野内。'
  },
  eliminate: {
    titleWin: '目标威胁已被压制', titleLose: '清剿行动暂时中止',
    contact: '诱饵声响起后，目标从街巷和掩体后同时涌出，原本安静的区域瞬间变成近距离交火区。',
    objective: '小队边打边收紧包围线，封住威胁回流的缺口，不让目标重新散进周围建筑。'
  }
};

var BATTLE_STAGE_BEATS = [
  '先绕着外围确认风向、声源和撤离口，随后贴着掩体接近第一处警戒点。',
  '沿前次留下的标记返回现场，避开已经暴露的入口，从侧面切入对方尚未封死的通道。',
  '根据连续几次联络得到的线索调整队形，把对方可能增援的方向也纳入火力范围。',
  '把此前确认的路线、掩体和敌情全部压进最后一次推进，队伍不再给目标转移的时间。'
];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function ensureQueue(gameState) {
  if (!Array.isArray(gameState.pendingMissionInteractions)) gameState.pendingMissionInteractions = [];
  return gameState.pendingMissionInteractions;
}

function getMembers(gameState, activeMission) {
  var members = gameState.members || [];
  var ids = activeMission.memberIds || [];
  var result = [];
  for (var i = 0; i < ids.length; i++) {
    for (var j = 0; j < members.length; j++) {
      if (members[j].id === ids[i] || members[j].charId === ids[i]) {
        result.push(members[j]);
        break;
      }
    }
  }
  return result;
}

function getContext(activeMission, members) {
  var mission = activeMission.mission || {};
  var leaderName = members[0] ? members[0].name : '队长';
  var leader = members[0] || null;
  var partner = members[1] || leader;
  return {
    leader: leaderName,
    partner: partner ? partner.name : leaderName,
    unit: members.length <= 1 ? leaderName : '小队',
    food: Math.max(0, activeMission.supplies && activeMission.supplies.food || 0),
    medkit: Math.max(0, activeMission.supplies && activeMission.supplies.medkit || 0),
    mission: mission.name || '远征任务',
    leaderAssessment: MISSION_ASSESSMENTS[mission.type] || MISSION_ASSESSMENTS.explore,
    leaderApproach: SPECIALTY_APPROACHES[leader && leader.specialty] || '我先确认队形和撤离线，再执行营地决定。',
    leaderContact: MemberSystem.getVoiceLine(leader, 'contact'),
    leaderDecision: MemberSystem.getVoiceLine(leader, 'decision'),
    leaderTravel: MemberSystem.getVoiceLine(leader, 'travel'),
    partnerDecision: MemberSystem.getVoiceLine(partner, 'decision')
  };
}

function formatText(text, context) {
  var result = String(text || '');
  var keys = Object.keys(context || {});
  for (var i = 0; i < keys.length; i++) {
    result = result.split('{' + keys[i] + '}').join(context[keys[i]]);
  }
  return result;
}

function formatStoryDialogue(dialogue, context, memberCount) {
  var source = Array.isArray(dialogue) ? dialogue : [dialogue];
  var result = [];
  if (memberCount <= 1) {
    var selected = '';
    for (var i = 0; i < source.length; i++) {
      if (String(source[i] || '').indexOf('{leader}') !== -1) {
        selected = source[i];
        break;
      }
    }
    if (!selected && source.length > 0) selected = source[0];
    if (selected) result.push(formatText(selected, context));
    return result;
  }
  for (var j = 0; j < source.length; j++) result.push(formatText(source[j], context));
  return result;
}

function normalizeMemberText(text, memberNames) {
  var result = String(text || '');
  if (!memberNames || memberNames.length !== 1) return result;
  result = result.split('队员：“').join(memberNames[0] + '：“');
  result = result.split('队长：“').join(memberNames[0] + '：“');
  return result;
}

function findActiveMission(gameState, activeMissionId) {
  var missions = gameState.activeMissions || [];
  for (var i = 0; i < missions.length; i++) {
    var id = missions[i].offerId || missions[i].missionId;
    if (id === activeMissionId) return missions[i];
  }
  return null;
}

function findEventTemplate(templateId) {
  for (var i = 0; i < InteractionData.events.length; i++) {
    if (InteractionData.events[i].id === templateId) return InteractionData.events[i];
  }
  return null;
}

function countTagMatches(first, second) {
  var matches = 0;
  first = first || [];
  second = second || [];
  for (var i = 0; i < first.length; i++) {
    if (second.indexOf(first[i]) !== -1) matches++;
  }
  return matches;
}

function getEventMatchScore(event, mission) {
  if (!event || !mission) return -1;
  if (event.types && event.types.indexOf(mission.type) === -1) return -1;
  var score = event.weight || 1;
  if (event.missionIds && event.missionIds.length > 0) {
    if (event.missionIds.indexOf(mission.id) === -1) return -1;
    score += 100;
  }
  score += countTagMatches(event.locationTags, mission.locationTags) * 14;
  score += countTagMatches(event.peopleTags, mission.peopleTags) * 9;
  score += countTagMatches(event.contentTags, mission.contentTags) * 7;
  return score;
}

function selectBestEvent(events, mission) {
  if (events.length === 0) return null;
  var scores = [];
  var best = -1;
  for (var i = 0; i < events.length; i++) {
    var score = getEventMatchScore(events[i], mission);
    scores.push(score);
    if (score > best) best = score;
  }
  var candidates = [];
  for (var j = 0; j < events.length; j++) {
    if (scores[j] < 0 || scores[j] < best - 10) continue;
    var copies = Math.max(1, scores[j] - best + 11);
    for (var w = 0; w < copies; w++) candidates.push(events[j]);
  }
  return candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : null;
}

function selectTravelStory(gameState, activeMission, mission, stories) {
  if (stories.length <= 1) return stories[0];
  if (!gameState.missionTravelHistory) gameState.missionTravelHistory = {};
  var historyKey = mission.id || mission.type || 'explore';
  var lastIndex = gameState.missionTravelHistory[historyKey];
  var candidates = [];
  for (var i = 0; i < stories.length; i++) {
    if (i !== lastIndex) candidates.push(i);
  }
  if (candidates.length === 0) candidates.push(0);
  var selectedIndex = candidates[Math.floor(Math.random() * candidates.length)];
  gameState.missionTravelHistory[historyKey] = selectedIndex;
  activeMission.lastTravelStoryIndex = selectedIndex;
  return stories[selectedIndex];
}

function upgradeInteractionContent(gameState, interaction) {
  if (!interaction || (interaction.contentVersion || 0) >= CONTENT_VERSION) return interaction;
  var template = findEventTemplate(interaction.templateId);
  var activeMission = findActiveMission(gameState, interaction.activeMissionId);
  if (!template || !activeMission) return interaction;
  var members = getMembers(gameState, activeMission);
  var context = getContext(activeMission, members);
  var previousLogLines = interaction.logLines || [];
  interaction.title = template.title;
  interaction.narrative = formatText(template.narrative, context);
  interaction.dialogue = formatText(template.dialogue, context);
  interaction.memberNames = members.map(function (member) { return member.name; });
  interaction.choices = clone(template.choices);
  interaction.logLines = [
    interaction.narrative,
    interaction.dialogue
  ];
  var eventLog = activeMission.eventLog || [];
  for (var i = previousLogLines.length - 1; i >= 0; i--) {
    var logIndex = eventLog.indexOf(previousLogLines[i]);
    if (logIndex === -1) continue;
    if (i < interaction.logLines.length) eventLog[logIndex] = interaction.logLines[i];
    else eventLog.splice(logIndex, 1);
  }
  interaction.contentVersion = CONTENT_VERSION;
  return interaction;
}

function getChoiceRequirements(choice) {
  var requirements = clone(choice && choice.requirements || {});
  var effect = choice && choice.effect || {};
  if (effect.handler === 'support' && effect.foodCost > 0 && !requirements.food) {
    requirements.food = effect.foodCost;
  }
  return requirements;
}

function getChoiceAvailability(activeMission, choice) {
  if (!activeMission) return { available: false, reason: '远征队已经返营' };
  var requirements = getChoiceRequirements(choice);
  var supplies = activeMission.supplies || {};
  var keys = Object.keys(requirements);
  var missing = [];
  for (var i = 0; i < keys.length; i++) {
    var required = Math.max(0, requirements[keys[i]] || 0);
    var available = Math.max(0, supplies[keys[i]] || 0);
    if (available < required) {
      missing.push((MATERIAL_NAMES[keys[i]] || keys[i]) + ' ' + available + '/' + required);
    }
  }
  return {
    available: missing.length === 0,
    reason: missing.length > 0 ? '补给不足：' + missing.join('、') : '',
    requirements: requirements
  };
}

function getSupplyText(activeMission) {
  var supplies = activeMission && activeMission.supplies || {};
  return '剩余口粮 ' + Math.max(0, supplies.food || 0) + ' · 医疗包 ' + Math.max(0, supplies.medkit || 0);
}

function appendEventLog(activeMission, lines) {
  if (!activeMission.eventLog) activeMission.eventLog = [];
  for (var i = 0; i < lines.length; i++) activeMission.eventLog.push(lines[i]);
}

function addRewards(gameState, activeMission, rewardDefinition) {
  var rewards = {};
  var keys = Object.keys(rewardDefinition || {});
  if (!activeMission.interactionRewards) activeMission.interactionRewards = {};
  for (var i = 0; i < keys.length; i++) {
    var range = rewardDefinition[keys[i]];
    var amount = Array.isArray(range) ? randInt(range[0], range[1]) : Math.max(0, range || 0);
    if (amount <= 0) continue;
    rewards[keys[i]] = amount;
    activeMission.interactionRewards[keys[i]] = (activeMission.interactionRewards[keys[i]] || 0) + amount;
    if (keys[i] === 'money') EconomySystem.addMoney(gameState, amount);
    else if (keys[i] === 'gems') EconomySystem.addGems(gameState, amount);
    else EconomySystem.addMaterial(gameState, keys[i], amount);
  }
  return rewards;
}

function formatRewards(rewards) {
  var keys = Object.keys(rewards || {});
  var parts = [];
  for (var i = 0; i < keys.length; i++) {
    if (rewards[keys[i]] > 0) parts.push((MATERIAL_NAMES[keys[i]] || keys[i]) + '+' + rewards[keys[i]]);
  }
  return parts.join('、');
}

function useExpeditionFood(activeMission, amount) {
  if (!activeMission.supplies) activeMission.supplies = {};
  var available = activeMission.supplies.food || 0;
  var used = Math.min(available, amount || 0);
  activeMission.supplies.food = available - used;
  return used;
}

function applyLightInjury(gameState, members) {
  if (members.length === 0) return null;
  var member = members[Math.floor(Math.random() * members.length)];
  MemberSystem.applyInjury(member, 'light', true);
  return member;
}

function getMemberWeaponAction(gameState, member) {
  if (!member) return '队伍利用废弃车辆和墙角交替掩护，逐步缩短接触距离。';
  var weapon = member.equipment && member.equipment.weapon;
  if (!weapon) return member.name + '贴着掩体向前移动，等目标进入近处才突然发起攻击。';
  if (weapon.firearm) {
    var ammo = gameState.inventory && gameState.inventory[weapon.ammoType] || 0;
    if (ammo > 0) return member.name + '架起' + weapon.name + '进行短点射，先压住最危险的火力方向。';
    return member.name + '发现' + weapon.name + '已经没有可用弹药，立即压低枪口，改用掩体和近身动作继续推进。';
  }
  if (weapon.name.indexOf('弓') !== -1 || weapon.name.indexOf('弩') !== -1) {
    return member.name + '用' + weapon.name + '先处理外围目标，尽量不让声响惊动更远处的威胁。';
  }
  return member.name + '握紧' + weapon.name + '守住近身距离，借障碍物逐个截住扑来的目标。';
}

function getTeamCoverAction(members) {
  if (members.length <= 1) return '没有队友接应，他只能每推进一段就重新确认退路，始终把撤离方向留在身后。';
  var text = members[1].name + '负责观察侧翼，在第一轮接触后立刻补上暴露的缺口。';
  if (members.length === 3) {
    text += members[2].name + '守在队尾，负责警戒撤离线并接应前方。';
  } else if (members.length === 4) {
    text += members[2].name + '守住撤离线，' + members[3].name + '在前后位置之间传递物资和信号。';
  } else if (members.length > 4) {
    text += '其余' + (members.length - 2) + '人分为前方接应和后方警戒两组，轮流搬运物资并守住撤离线。';
  }
  return text;
}

function getBattleEnding(battleResult, injured) {
  if (battleResult === 'great_victory') {
    return '第一轮压制奏效后，对方的抵抗很快失去组织。小队没有追击逃散目标，而是按原定路线完成收尾，确认周围再无动静后才发回安全信号。';
  }
  if (battleResult === 'narrow_victory') {
    return '对方一度从侧面逼近撤离线，小队被迫退回第二处掩体。队员稳住阵脚后集中力量打穿缺口，最终守住目标区域，但几乎耗尽了预留的周旋空间。';
  }
  if (battleResult === 'narrow_defeat') {
    return '小队曾推进到目标附近，但侧翼不断出现新的威胁，撤离线也开始被压缩。' +
      (injured ? injured.name + '在转移掩体时受伤，' : '') +
      '队伍只得放弃眼前目标，互相掩护着退回先前确认的安全路线。';
  }
  return '第一轮接触后，威胁数量和火力远超侦察结果，队形很快被切断。' +
    (injured ? injured.name + '在混乱中受伤，' : '') +
    '队伍连续放弃两处掩体才重新会合，最后借建筑阴影脱离现场，没有余力带走任何缴获。';
}

function buildBattleNarrative(gameState, activeMission, members, interaction, choice, battleResult, injured) {
  var mission = activeMission.mission || {};
  var story = BATTLE_STORY[mission.type] || BATTLE_STORY.explore;
  var stage = Math.max(1, Math.min(4, interaction && interaction.stage || activeMission.daysElapsed || 1));
  var sceneName = interaction && interaction.title || mission.name || '任务现场';
  var choiceLabel = choice && choice.label || '正面推进';
  var leaderName = members[0] ? members[0].name : '远征队员';
  var opening = leaderName + '收到“' + choiceLabel + '”的指令，在“' + sceneName + '”外围重新划定集合点。' +
    leaderName + '：“' + MemberSystem.getVoiceLine(members[0], 'decision') + '”' + BATTLE_STAGE_BEATS[stage - 1];
  var action = getMemberWeaponAction(gameState, members[0]) + getTeamCoverAction(members);
  var ending = getBattleEnding(battleResult, injured);
  return opening + story.contact + action + story.objective + ending;
}

function applyAvoid(gameState, activeMission, members, effect) {
  var foodCost = Math.max(0, effect.foodCost || 0);
  var used = useExpeditionFood(activeMission, foodCost);
  var conditions = activeMission.conditions || {};
  activeMission.conditions = conditions;
  conditions.encounterModifier = (conditions.encounterModifier || 0) - (effect.encounterReduction || 0);
  if (used < foodCost) {
    for (var i = 0; i < members.length; i++) {
      MemberSystem.consumeStamina(members[i], 6);
      MemberSystem.updateMorale(members[i], -2);
    }
    return {
      title: '饥饿中的绕行',
      text: '口粮不足以支撑计划中的绕行。队员只能放弃休息，借废车和建筑阴影避开危险区域。路线虽然保住了，但持续空腹让体力与士气进一步下降。',
      rewards: {}
    };
  }
  return {
    title: effect.outcomeTitle || '队伍安全绕行',
    text: effect.resultText || (foodCost > 0
      ? '接到营地指令后，小队拆分' + foodCost + '份任务口粮补充体力，沿视野盲区绕开危险地带。虽然放弃了眼前的物资，但后续路线的遭遇风险已经降低。'
      : '接到营地指令后，小队关闭照明并保持无线电静默，从威胁侧翼悄然撤离。没有额外消耗，也没有把未知敌人引向任务路线。'),
    rewards: {}
  };
}

function applyPrepare(gameState, activeMission, members, effect) {
  var conditions = activeMission.conditions || {};
  activeMission.conditions = conditions;
  conditions.choicePowerBonus = (conditions.choicePowerBonus || 0) + (effect.powerBonus || 0);
  conditions.encounterModifier = (conditions.encounterModifier || 0) - (effect.encounterReduction || 0);
  return {
    title: effect.outcomeTitle || '危险坐标已经标记',
    text: effect.resultText || '小队没有贸然深入，而是记录出入口、声源和可疑活动痕迹，再把完整坐标传回营地。队员保留了体力，也为任务最后阶段争取到更可靠的路线与战术优势。',
    rewards: {}
  };
}

function applySupport(gameState, activeMission, members, effect) {
  var used = useExpeditionFood(activeMission, effect.foodCost || 0);
  for (var i = 0; i < members.length; i++) MemberSystem.updateMorale(members[i], effect.morale || 0);
  var rewards = addRewards(gameState, activeMission, effect.rewards);
  return {
    title: effect.outcomeTitle || '求救者已经脱险',
    text: effect.resultText || ('小队清理掉收费站楼梯口的游荡者，把受困者带到封闭值班室，并分出' + used + '份任务口粮。恢复体力后，一家人交出保存完好的数据晶片和附近小路情报。这个决定消耗了补给，却让队员重新相信营地仍值得守护。'),
    rewards: rewards
  };
}

function applySearch(gameState, activeMission, members, effect) {
  var injured = Math.random() < (effect.injuryRisk || 0) ? applyLightInjury(gameState, members) : null;
  var rewards = addRewards(gameState, activeMission, effect.rewards);
  var conditions = activeMission.conditions || {};
  activeMission.conditions = conditions;
  conditions.choicePowerBonus = (conditions.choicePowerBonus || 0) + (effect.powerBonus || 0);
  var text = effect.resultText || '队员按营地方案封住退路，逐个清理现场威胁，再把能用的物资集中装包。';
  if (injured) text += '撤离时，' + injured.name + '被暗处扑出的感染者擦伤，但仍随队带着物资脱离。';
  else text += members.length === 1 ? members[0].name + '确认现场没有追兵后安全撤出。' : '所有人相互掩护，在更多威胁靠近前安全撤出。';
  return { title: effect.outcomeTitle || '搜索行动完成', text: text, rewards: rewards };
}

function applyCombat(gameState, activeMission, members, effect, interaction, choice) {
  var teamPower = MemberSystem.getTeamMissionPower(members, gameState);
  var enemyPower = Math.floor((effect.enemyPower || 60) * (1 + Math.max(0, (gameState.day || 1) - 1) * 0.025));
  var winRate = CombatSystem.calculateWinRate(teamPower, enemyPower);
  var battleResult = CombatSystem.rollBattle(winRate);
  var won = battleResult === 'great_victory' || battleResult === 'narrow_victory';
  var conditions = activeMission.conditions || {};
  activeMission.conditions = conditions;
  if (won) {
    conditions.choicePowerBonus = (conditions.choicePowerBonus || 0) + (effect.powerBonus || 0);
    var rewards = addRewards(gameState, activeMission, effect.rewards);
    var winStory = BATTLE_STORY[activeMission.mission && activeMission.mission.type] || BATTLE_STORY.explore;
    return {
      title: winStory.titleWin,
      text: buildBattleNarrative(gameState, activeMission, members, interaction, choice, battleResult, null),
      rewards: rewards,
      battleResult: battleResult
    };
  }
  conditions.hungerPenalty = Math.min(0.55, (conditions.hungerPenalty || 0) + 0.08);
  var injured = applyLightInjury(gameState, members);
  var loseStory = BATTLE_STORY[activeMission.mission && activeMission.mission.type] || BATTLE_STORY.explore;
  return {
    title: loseStory.titleLose,
    text: buildBattleNarrative(gameState, activeMission, members, interaction, choice, battleResult, injured),
    rewards: {},
    battleResult: battleResult
  };
}

var EFFECT_HANDLERS = {
  avoid: applyAvoid,
  prepare: applyPrepare,
  support: applySupport,
  search: applySearch,
  combat: applyCombat
};

var MissionInteractionSystem = {
  buildDailyStory: function (gameState, activeMission) {
    var mission = activeMission.mission || {};
    var stories = InteractionData.travelStories[mission.type] || InteractionData.travelStories.explore;
    var story = selectTravelStory(gameState, activeMission, mission, stories);
    var members = getMembers(gameState, activeMission);
    var context = getContext(activeMission, members);
    var lines = ['途中纪事：' + formatText(story.narrative, context)];
    var dialogue = formatStoryDialogue(story.dialogue, context, members.length);
    for (var i = 0; i < dialogue.length; i++) lines.push(dialogue[i]);
    if (members.length > 0) lines.push(members[0].name + '：“' + context.leaderTravel + '”');
    return lines;
  },

  queueInteraction: function (gameState, activeMission, requestedId) {
    var queue = ensureQueue(gameState);
    if (activeMission.awaitingInteractionId) return null;
    if (!activeMission.interactionsUsed) activeMission.interactionsUsed = [];
    var mission = activeMission.mission || {};
    var elapsedDay = Math.max(1, activeMission.daysElapsed || 1);
    if (!requestedId && activeMission.lastInteractionElapsedDay === elapsedDay) return null;

    var eligible = [];
    var chain = activeMission.eventChain || null;
    var nextEventIds = chain && chain.nextEventIds || [];
    for (var i = 0; i < InteractionData.events.length; i++) {
      var event = InteractionData.events[i];
      if (requestedId && event.id !== requestedId) continue;
      if (event.types.indexOf(mission.type) === -1) continue;
      if (activeMission.interactionsUsed.indexOf(event.id) !== -1) continue;
      if (!requestedId) {
        if (nextEventIds.length > 0 && nextEventIds.indexOf(event.id) === -1) continue;
        if (nextEventIds.length === 0 && (!event.root || event.legacyOnly)) continue;
      }
      eligible.push(event);
    }
    if (eligible.length === 0) return null;
    if (!requestedId && !chain && eligible.length > 1) {
      if (!gameState.missionOpeningHistory) gameState.missionOpeningHistory = {};
      var previousOpening = gameState.missionOpeningHistory[mission.id];
      if (previousOpening) {
        var unusedOpenings = eligible.filter(function (event) {
          return event.id !== previousOpening;
        });
        if (unusedOpenings.length > 0) eligible = unusedOpenings;
      }
    }
    var eventHistoryKey = null;
    if (!requestedId && chain && eligible.length > 1) {
      if (!gameState.missionEventHistory) gameState.missionEventHistory = {};
      eventHistoryKey = mission.id + '_stage_' + (eligible[0].stage || 0);
      var previousEvent = gameState.missionEventHistory[eventHistoryKey];
      if (previousEvent) {
        var unusedEvents = eligible.filter(function (event) {
          return event.id !== previousEvent;
        });
        if (unusedEvents.length > 0) eligible = unusedEvents;
      }
    }
    var selected = requestedId ? eligible[0] : selectBestEvent(eligible, mission);
    if (!selected) return null;
    if (!requestedId && !chain && selected.root) {
      if (!gameState.missionOpeningHistory) gameState.missionOpeningHistory = {};
      gameState.missionOpeningHistory[mission.id] = selected.id;
    }
    if (!requestedId && eventHistoryKey) {
      gameState.missionEventHistory[eventHistoryKey] = selected.id;
    }
    var members = getMembers(gameState, activeMission);
    var context = getContext(activeMission, members);
    var activeMissionId = activeMission.offerId || activeMission.missionId;
    var interaction = {
      id: activeMissionId + '_' + selected.id + '_' + (gameState.day || 1),
      templateId: selected.id,
      activeMissionId: activeMissionId,
      missionName: mission.name || '远征任务',
      missionType: mission.type || 'explore',
      chainId: chain && chain.chainId || selected.chainId || selected.id,
      stage: selected.stage || elapsedDay,
      parentEventId: chain && chain.currentEventId || null,
      contactDay: gameState.day || 1,
      contentVersion: CONTENT_VERSION,
      title: selected.title,
      narrative: formatText(selected.narrative, context),
      dialogue: formatText(selected.dialogue, context),
      memberNames: members.map(function (member) { return member.name; }),
      choices: clone(selected.choices)
    };
    queue.push(interaction);
    activeMission.awaitingInteractionId = interaction.id;
    activeMission.interactionsUsed.push(selected.id);
    activeMission.lastInteractionElapsedDay = elapsedDay;
    if (!activeMission.eventChain) {
      activeMission.eventChain = {
        chainId: interaction.chainId,
        currentEventId: selected.id,
        nextEventIds: [],
        history: []
      };
    } else {
      activeMission.eventChain.currentEventId = selected.id;
    }
    var logLines = [
      interaction.narrative,
      interaction.dialogue
    ];
    interaction.logLines = logLines;
    appendEventLog(activeMission, logLines);
    return interaction;
  },

  getPending: function (gameState) {
    var queue = ensureQueue(gameState);
    for (var i = 0; i < queue.length; i++) upgradeInteractionContent(gameState, queue[i]);
    return queue;
  },

  findActiveMission: function (gameState, activeMissionId) {
    return findActiveMission(gameState, activeMissionId);
  },

  normalizeMemberText: function (text, memberNames) {
    return normalizeMemberText(text, memberNames);
  },

  getChoiceAvailability: function (gameState, interaction, choice) {
    var activeMission = interaction && findActiveMission(gameState, interaction.activeMissionId);
    return getChoiceAvailability(activeMission, choice);
  },

  getSupplyText: function (gameState, interaction) {
    var activeMission = interaction && findActiveMission(gameState, interaction.activeMissionId);
    return getSupplyText(activeMission);
  },

  resolveChoice: function (gameState, interactionId, choiceId) {
    var queue = ensureQueue(gameState);
    var index = -1;
    var interaction = null;
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].id === interactionId) {
        index = i;
        interaction = queue[i];
        break;
      }
    }
    if (!interaction) return { success: false, reason: '远征联络已经失效' };
    var choice = null;
    for (var c = 0; c < interaction.choices.length; c++) {
      if (interaction.choices[c].id === choiceId) choice = interaction.choices[c];
    }
    if (!choice) return { success: false, reason: '请选择有效方案' };
    var activeMission = findActiveMission(gameState, interaction.activeMissionId);
    if (!activeMission) {
      queue.splice(index, 1);
      return { success: false, reason: '远征小队已经返营' };
    }
    var availability = getChoiceAvailability(activeMission, choice);
    if (!availability.available) return { success: false, blocked: true, reason: availability.reason };
    var members = getMembers(gameState, activeMission);
    var handler = EFFECT_HANDLERS[choice.effect && choice.effect.handler];
    if (!handler) return { success: false, reason: '该互动效果尚未接入' };
    var outcome = handler(gameState, activeMission, members, choice.effect || {}, interaction, choice);
    var nextEvents = clone(choice.nextEvents || []);
    if (!activeMission.eventChain) {
      activeMission.eventChain = { chainId: interaction.chainId || interaction.templateId, history: [] };
    }
    if (!activeMission.eventChain.history) activeMission.eventChain.history = [];
    activeMission.eventChain.history.push({
      eventId: interaction.templateId,
      choiceId: choice.id,
      resultTitle: outcome.title
    });
    activeMission.eventChain.currentEventId = interaction.templateId;
    activeMission.eventChain.nextEventIds = nextEvents;
    activeMission.awaitingInteractionId = null;
    queue.splice(index, 1);
    var decisionLines = [
      '营地抉择：' + choice.label + '。',
      outcome.text
    ];
    if (Object.keys(outcome.rewards || {}).length > 0) decisionLines.push('途中收获：' + formatRewards(outcome.rewards) + '。');
    appendEventLog(activeMission, decisionLines);
    return {
      success: true,
      interaction: interaction,
      choice: choice,
      title: outcome.title,
      text: outcome.text,
      rewards: outcome.rewards || {},
      rewardText: formatRewards(outcome.rewards),
      battleResult: outcome.battleResult || null,
      activeMission: activeMission,
      shouldComplete: (activeMission.remainingDays || 0) <= 0
    };
  }
};

module.exports = MissionInteractionSystem;

};

__modules["js/data/missions.js"] = function(module, exports, require) {
module.exports = [
  {
    id: 'search_easy', type: 'collect', name: '搜索附近街区', difficulty: 'easy', durationDays: 1,
    locationTags: ['residential', 'street'], peopleTags: ['scavenger'], contentTags: ['wood', 'food'],
    requiredPower: 45, staminaCost: 20, rewards: { wood: [14, 22], food: [8, 12], gems: [1, 2], money: [30, 50] },
    encounterRate: 0.25, enemyPower: 35, desc: '收集木材与食物'
  },
  {
    id: 'collect_farm', type: 'collect', name: '清理废弃农场', difficulty: 'easy', durationDays: 1,
    locationTags: ['farm', 'rural'], peopleTags: ['farmer', 'scavenger'], contentTags: ['food', 'cloth'],
    requiredPower: 55, staminaCost: 22, rewards: { food: [14, 22], cloth: [6, 10], gems: [1, 2], money: [25, 45] },
    encounterRate: 0.28, enemyPower: 42, desc: '收集食物和布料'
  },
  {
    id: 'rescue_house', type: 'rescue', name: '营救受困住户', difficulty: 'easy', durationDays: 1,
    locationTags: ['residential', 'apartment'], peopleTags: ['civilian', 'family'], contentTags: ['rescue', 'medical'],
    requiredPower: 60, staminaCost: 25, rewards: { medkit: [2, 3], cloth: [4, 8], gems: [2, 3], money: [35, 60] },
    encounterRate: 0.32, enemyPower: 48, specialReward: 'free_recruit', desc: '救出被困的幸存者'
  },
  {
    id: 'explore_market', type: 'explore', name: '探索废弃超市', difficulty: 'normal', durationDays: 2,
    locationTags: ['market', 'urban'], peopleTags: ['scavenger', 'civilian'], contentTags: ['map', 'food'],
    requiredPower: 95, staminaCost: 35, rewards: { food: [22, 34], steel: [8, 14], gems: [2, 4], money: [65, 110] },
    encounterRate: 0.45, enemyPower: 80, desc: '深入超市搜索稀缺资源'
  },
  {
    id: 'rescue_station', type: 'rescue', name: '车站救援行动', difficulty: 'normal', durationDays: 2,
    locationTags: ['station', 'transit'], peopleTags: ['civilian', 'survivor'], contentTags: ['rescue', 'transport'],
    requiredPower: 110, staminaCost: 38, rewards: { cloth: [12, 20], medkit: [2, 4], gems: [3, 5], money: [70, 120] },
    encounterRate: 0.50, enemyPower: 92, specialReward: 'free_recruit', desc: '响应车站的求救信号'
  },
  {
    id: 'eliminate_block', type: 'eliminate', name: '肃清商业街', difficulty: 'normal', durationDays: 2,
    locationTags: ['commercial', 'urban'], peopleTags: ['merchant', 'raider'], contentTags: ['horde', 'ammo'],
    requiredPower: 120, staminaCost: 40, rewards: { steel: [12, 20], lightAmmo: [5, 10], gems: [3, 6], money: [85, 145] },
    encounterRate: 0.70, enemyPower: 105, desc: '歼灭盘踞商业街的尸群'
  },
  {
    id: 'explore_lab', type: 'explore', name: '深入地下实验室', difficulty: 'hard', durationDays: 3,
    locationTags: ['laboratory', 'underground'], peopleTags: ['scientist', 'security'], contentTags: ['data', 'medical'],
    requiredPower: 190, staminaCost: 50, rewards: { electronics: [7, 12], medkit: [4, 7], gems: [12, 18], money: [150, 240] },
    encounterRate: 0.72, enemyPower: 175, desc: '探索危险的地下设施'
  },
  {
    id: 'collect_arsenal', type: 'collect', name: '突入军事仓库', difficulty: 'hard', durationDays: 3,
    locationTags: ['military', 'warehouse'], peopleTags: ['soldier', 'raider'], contentTags: ['ammo', 'steel'],
    requiredPower: 210, staminaCost: 52, rewards: { steel: [24, 38], rifleAmmo: [12, 24], gems: [13, 20], money: [140, 230] },
    encounterRate: 0.75, enemyPower: 190, desc: '夺取钢材和弹药'
  },
  {
    id: 'eliminate_horde', type: 'eliminate', name: '歼灭游荡尸群', difficulty: 'hard', durationDays: 3,
    locationTags: ['highway', 'outskirts'], peopleTags: ['raider', 'survivor'], contentTags: ['horde', 'defense'],
    requiredPower: 230, staminaCost: 55, rewards: { steel: [20, 32], electronics: [6, 10], gems: [15, 24], money: [180, 280] },
    encounterRate: 0.88, enemyPower: 215, desc: '主动清除营地周边威胁'
  },
  {
    id: 'explore_base', type: 'explore', name: '军事基地远征', difficulty: 'extreme', durationDays: 4,
    locationTags: ['military', 'airfield'], peopleTags: ['soldier', 'engineer'], contentTags: ['data', 'electronics'],
    requiredPower: 330, staminaCost: 65, rewards: { steel: [40, 62], electronics: [14, 24], gems: [20, 30], money: [280, 450] },
    encounterRate: 0.90, enemyPower: 310, desc: '高风险的远距离探索'
  },
  {
    id: 'rescue_convoy', type: 'rescue', name: '护送幸存者车队', difficulty: 'extreme', durationDays: 4,
    locationTags: ['highway', 'convoy'], peopleTags: ['civilian', 'driver'], contentTags: ['escort', 'rescue'],
    requiredPower: 350, staminaCost: 65, rewards: { food: [42, 65], medkit: [8, 14], gems: [22, 32], money: [300, 480] },
    encounterRate: 0.86, enemyPower: 325, specialReward: 'free_recruit', desc: '护送车队安全抵达营地'
  },
  {
    id: 'eliminate_nest', type: 'eliminate', name: '摧毁感染巢穴', difficulty: 'extreme', durationDays: 4,
    locationTags: ['nest', 'industrial'], peopleTags: ['scientist', 'cultist'], contentTags: ['infection', 'explosive'],
    requiredPower: 380, staminaCost: 70, rewards: { steel: [38, 58], electronics: [18, 28], gems: [28, 40], money: [360, 560] },
    encounterRate: 0.95, enemyPower: 360, desc: '摧毁大规模感染源'
  }
];

};

__modules["js/systems/mission.js"] = function(module, exports, require) {
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var BuildingSystem = require('./building');
var CombatSystem = require('./combat');
var TreatmentSystem = require('./treatment');
var MissionInteractionSystem = require('./mission-interaction');
var missionData = require('../data/missions');

var LEGACY_SUPPLY_PLANS = {
  light: { id: 'light', name: '轻装', costs: { food: 1 }, powerBonus: 0, encounterReduction: 0 },
  standard: { id: 'standard', name: '标准', costs: { food: 2, medkit: 1 }, powerBonus: 0.10, encounterReduction: 0.08 },
  full: { id: 'full', name: '充足', costs: { food: 4, medkit: 2 }, powerBonus: 0.20, encounterReduction: 0.16 }
};

var SUPPLY_KEYS = ['food', 'medkit'];

var DIFFICULTY_LABELS = { easy: '简单', normal: '普通', hard: '困难', extreme: '极危' };
var DIFFICULTY_STARS = { easy: 1, normal: 2, hard: 3, extreme: 4 };
var TYPE_LABELS = { collect: '收集', rescue: '救援', explore: '探索', eliminate: '歼灭' };
var BATTLE_RESULT_LABELS = {
  great_victory: '大获全胜',
  narrow_victory: '险胜',
  narrow_defeat: '惜败',
  crushing_defeat: '惨败'
};
var AMMO_LABELS = { lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹' };

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getMissionById(id) {
  for (var i = 0; i < missionData.length; i++) {
    if (missionData[i].id === id) return missionData[i];
  }
  return null;
}

function getMemberMap(members) {
  var result = {};
  for (var i = 0; i < members.length; i++) result['$' + members[i].id] = members[i];
  return result;
}

function getAssignedMemberIds(activeMissions) {
  var result = {};
  for (var i = 0; i < activeMissions.length; i++) {
    var ids = activeMissions[i].memberIds || [];
    for (var j = 0; j < ids.length; j++) result['$' + ids[j]] = true;
  }
  return result;
}

function removeActiveMission(gameState, activeMission) {
  var active = gameState.activeMissions || [];
  var index = active.indexOf(activeMission);
  if (index !== -1) active.splice(index, 1);
}

function pickMission(difficulty, usedTypes) {
  var pool = [];
  for (var i = 0; i < missionData.length; i++) {
    if (missionData[i].difficulty === difficulty) pool.push(missionData[i]);
  }
  var preferred = [];
  for (var j = 0; j < pool.length; j++) {
    if (!usedTypes[pool[j].type]) preferred.push(pool[j]);
  }
  var source = preferred.length > 0 ? preferred : pool;
  return source[Math.floor(Math.random() * source.length)];
}

function multiplyRewards(rewards, multiplier) {
  var result = {};
  var keys = Object.keys(rewards || {});
  for (var i = 0; i < keys.length; i++) {
    result[keys[i]] = [
      Math.floor(rewards[keys[i]][0] * multiplier),
      Math.floor(rewards[keys[i]][1] * multiplier)
    ];
  }
  return result;
}

function syncDailyMissionRewards(missions) {
  for (var i = 0; i < missions.length; i++) {
    var mission = missions[i];
    var template = getMissionById(mission.id);
    if (!template || !template.rewards) continue;
    if (!mission.rewards) mission.rewards = {};
    var templateKeys = Object.keys(template.rewards);
    for (var j = 0; j < templateKeys.length; j++) {
      var key = templateKeys[j];
      var multiplier = mission.highReward ? 1.5 : 1;
      mission.rewards[key] = [
        Math.floor(template.rewards[key][0] * multiplier),
        Math.floor(template.rewards[key][1] * multiplier)
      ];
    }
  }
  return missions;
}

function hasSpecialty(members, specialty) {
  for (var i = 0; i < members.length; i++) {
    if (members[i].specialty === specialty) return true;
  }
  return false;
}

function getBestTraitEffect(members, key) {
  var best = 0;
  for (var i = 0; i < members.length; i++) {
    best = Math.max(best, MemberSystem.getTraitEffect(members[i], key));
  }
  return best;
}

function consumeFirearmAmmo(gameState, members) {
  var consumed = {};
  for (var i = 0; i < members.length; i++) {
    var weapon = members[i].equipment && members[i].equipment.weapon;
    if (!weapon || !weapon.firearm || !weapon.ammoType) continue;
    var available = gameState.inventory && gameState.inventory[weapon.ammoType] || 0;
    if (available <= 0) continue;
    gameState.inventory[weapon.ammoType]--;
    consumed[weapon.ammoType] = (consumed[weapon.ammoType] || 0) + 1;
  }
  return consumed;
}

function normalizeSupplies(selection) {
  var source = selection;
  if (typeof selection === 'string') {
    source = LEGACY_SUPPLY_PLANS[selection] && LEGACY_SUPPLY_PLANS[selection].costs || {};
  } else if (selection && selection.costs) {
    source = selection.costs;
  }
  source = source || {};
  var result = {};
  for (var i = 0; i < SUPPLY_KEYS.length; i++) {
    var value = Math.floor(Number(source[SUPPLY_KEYS[i]]) || 0);
    result[SUPPLY_KEYS[i]] = Math.max(0, value);
  }
  return result;
}

function getMissionMembers(gameState, activeMission) {
  var memberMap = getMemberMap(gameState.members || []);
  var ids = activeMission.memberIds || [];
  var members = [];
  for (var i = 0; i < ids.length; i++) {
    if (memberMap['$' + ids[i]]) members.push(memberMap['$' + ids[i]]);
  }
  return members;
}

function useSupply(activeMission, key, amount) {
  if (!activeMission.supplies) activeMission.supplies = {};
  var available = activeMission.supplies[key] || 0;
  var used = Math.min(available, amount || 1);
  activeMission.supplies[key] = available - used;
  return used;
}

function applyHunger(members, conditions, severe) {
  conditions.hungerDays = (conditions.hungerDays || 0) + 1;
  conditions.hungerPenalty = Math.min(0.55, (conditions.hungerPenalty || 0) + (severe ? 0.18 : 0.12));
  for (var i = 0; i < members.length; i++) {
    MemberSystem.consumeStamina(members[i], severe ? 14 : 8);
    MemberSystem.updateMorale(members[i], severe ? -8 : -4);
  }
}

function injuryLabel(type) {
  return type === 'infected' ? '感染' : (type === 'heavy' ? '重伤' : '轻伤');
}

function getMissionActionLabel(type) {
  if (type === 'rescue') return '救援行动';
  if (type === 'collect') return '收集行动';
  if (type === 'explore') return '探索行动';
  if (type === 'eliminate') return '歼灭行动';
  return '任务行动';
}

function getMissionEncounterRate(members, mission) {
  var encounterRate = mission.encounterRate || 0;
  if (hasSpecialty(members, 'scout')) encounterRate -= 0.12;
  encounterRate -= getBestTraitEffect(members, 'encounterReduction') / 100;
  return Math.max(0.05, Math.min(0.95, encounterRate));
}

function getMissionBasePower(gameState, members) {
  var total = 0;
  var ammoRemaining = clone(gameState.inventory || {});
  for (var i = 0; i < members.length; i++) {
    var weapon = members[i].equipment && members[i].equipment.weapon;
    var powerState = gameState;
    if (weapon && weapon.firearm && weapon.ammoType) {
      var hasAmmo = (ammoRemaining[weapon.ammoType] || 0) > 0;
      if (hasAmmo) ammoRemaining[weapon.ammoType]--;
      powerState = { inventory: {} };
      powerState.inventory[weapon.ammoType] = hasAmmo ? 1 : 0;
    }
    total += MemberSystem.getMissionPower(members[i], powerState);
  }
  return total;
}

function getMissionReadiness(gameState, mission, members, supplies, conditions) {
  members = members || [];
  var normalizedSupplies = normalizeSupplies(supplies);
  var recommendation = MissionSystem.getSupplyRecommendation(mission, members.length);
  var basePower = getMissionBasePower(gameState, members);
  var memberCountBonus = Math.min(0.18, Math.max(0, members.length - 1) * 0.06);
  var foodCoverage = recommendation.food > 0
    ? Math.min(1, normalizedSupplies.food / recommendation.food) : 1;
  var medkitCoverage = recommendation.medkit > 0
    ? Math.min(1, normalizedSupplies.medkit / recommendation.medkit) : 1;
  var supplyBonus = foodCoverage * 0.08 + medkitCoverage * 0.04;
  var hungerPenalty = Math.min(0.55, conditions && conditions.hungerPenalty || 0);
  var choicePowerBonus = Math.max(0, conditions && conditions.choicePowerBonus || 0);
  var effectivePower = Math.max(0, Math.floor(basePower * (1 + memberCountBonus + supplyBonus + choicePowerBonus) * (1 - hungerPenalty)));
  var enemyPower = Math.max(0, Math.floor((mission.enemyPower || mission.requiredPower || 0) *
    (1 + (gameState.day || 1) * 0.02)));
  var encounterRate = getMissionEncounterRate(members, mission);
  encounterRate = Math.max(0.05, Math.min(0.95, encounterRate + (conditions && conditions.encounterModifier || 0)));
  var battleWinRate = CombatSystem.calculateWinRate(effectivePower, enemyPower);
  var overallSuccessRate = 1 - encounterRate * (1 - battleWinRate);

  return {
    basePower: basePower,
    effectivePower: effectivePower,
    enemyPower: enemyPower,
    memberCountBonus: memberCountBonus,
    supplyBonus: supplyBonus,
    choicePowerBonus: choicePowerBonus,
    foodCoverage: foodCoverage,
    medkitCoverage: medkitCoverage,
    hungerPenalty: hungerPenalty,
    encounterRate: encounterRate,
    battleWinRate: battleWinRate,
    overallSuccessRate: Math.max(0.05, Math.min(0.99, overallSuccessRate))
  };
}

function getMissionOutcome(mission, result) {
  if (!result.success) {
    if (result.battleResult) {
      var assessmentText = result.assessment
        ? '综合战力' + result.assessment.effectivePower + '对敌方' + result.assessment.enemyPower +
          '（胜算' + Math.round(result.assessment.battleWinRate * 100) + '%），'
        : '';
      return '遭遇敌情，' + assessmentText + '队伍战斗' +
        (BATTLE_RESULT_LABELS[result.battleResult] || result.battleResult) +
        '，无法继续执行' + getMissionActionLabel(mission.type) + '，已撤回营地';
    }
    return '行动未能达成目标，小队已撤回营地';
  }
  if (mission.type === 'rescue') return '救援目标已安全撤离，幸存者得到妥善安置';
  if (mission.type === 'collect') return '目标区域搜集完成，可用物资已运回营地';
  if (mission.type === 'explore') return '目标区域勘察完成，关键路线已经记录';
  if (mission.type === 'eliminate') return '任务区域威胁已清除，周边暂时恢复安全';
  return '任务目标已经完成，小队安全返营';
}

function localizeLogText(text, memberNames) {
  var result = MissionInteractionSystem.normalizeMemberText(text, memberNames);
  if (result.indexOf('远程联络：') === 0) result = result.substring('远程联络：'.length);
  var battleKeys = Object.keys(BATTLE_RESULT_LABELS);
  for (var i = 0; i < battleKeys.length; i++) {
    result = result.split(battleKeys[i]).join(BATTLE_RESULT_LABELS[battleKeys[i]]);
  }
  var ammoKeys = Object.keys(AMMO_LABELS);
  for (var j = 0; j < ammoKeys.length; j++) {
    result = result.split(ammoKeys[j]).join(AMMO_LABELS[ammoKeys[j]]);
  }
  result = result.split('这次开场情况已经被完整记录，后续遭遇将沿着本次决定产生的线索继续发展，而不是重新抽取无关事件。').join('');
  result = result.split('这一节点明确承接前一天的决定，队伍只会根据已经获得的线索和当前任务环境继续推进，不会跳转到无关遭遇。').join('');
  result = result.split('，之后每天会继续汇报同一条线索。').join('。');
  result = result.replace(/我们确认这仍是[^。]+行动的同一条线索，现在有三种后续方案；/, '现场情况有了变化；');
  if (result === '今日现场变化将作为同一条事件线索汇报，等待营地选择后再继续推进。') return '';
  if (result === '队伍正在等待营地决定。') return '';
  if (result.indexOf('事件线索继续：') === 0 || result.indexOf('事件线索收束：') === 0) return '';
  return result;
}

function isMissionStatusLog(text) {
  var value = String(text || '');
  var prefixes = [
    '队伍消耗', '队伍立即消耗', '口粮耗尽', '消耗1个医疗包',
    '没有医疗包可用', '绕路导致行程延误', '战斗消耗',
    '队伍因持续饥饿', '返营伤员已自动进入医疗帐篷', '医疗床位已满'
  ];
  for (var i = 0; i < prefixes.length; i++) {
    if (value.indexOf(prefixes[i]) === 0) return true;
  }
  return value.indexOf('未得到治疗，生命-') !== -1 ||
    value.indexOf('伤口发生感染，之后每天') !== -1 ||
    value.indexOf('体力与士气下降，任务战力-') !== -1;
}

function groupMissionLogs(lines, memberNames) {
  var groups = { story: [], status: [] };
  lines = lines || [];
  for (var i = 0; i < lines.length; i++) {
    var localized = localizeLogText(lines[i], memberNames);
    if (!localized) continue;
    if (isMissionStatusLog(localized)) groups.status.push(localized);
    else groups.story.push(localized);
  }
  return groups;
}

function findBattleResult(events) {
  var lines = events || [];
  var battleKeys = Object.keys(BATTLE_RESULT_LABELS);
  for (var i = 0; i < lines.length; i++) {
    var line = String(lines[i] || '');
    for (var j = 0; j < battleKeys.length; j++) {
      if (line.indexOf(battleKeys[j]) !== -1 || line.indexOf(BATTLE_RESULT_LABELS[battleKeys[j]]) !== -1) {
        return battleKeys[j];
      }
    }
  }
  return null;
}

function getReportOutcome(report) {
  if (report.success) return report.outcome || '任务目标已经完成，小队安全返营';
  var battleResult = report.battleResult || findBattleResult(report.events);
  if (!battleResult) return report.outcome || '行动未能达成目标，小队已撤回营地';
  return getMissionOutcome({ type: report.type }, {
    success: false,
    battleResult: battleResult,
    assessment: report.assessment || null
  });
}

function settleMissionSupplies(gameState, activeMission, ammoUsed) {
  var initial = normalizeSupplies(activeMission.initialSupplies || activeMission.supplies);
  var remaining = normalizeSupplies(activeMission.supplies);
  var consumed = {};
  var returned = {};

  for (var i = 0; i < SUPPLY_KEYS.length; i++) {
    var key = SUPPLY_KEYS[i];
    var used = Math.max(0, (initial[key] || 0) - (remaining[key] || 0));
    if (used > 0) consumed[key] = used;
    if (remaining[key] > 0) {
      returned[key] = remaining[key];
      EconomySystem.addMaterial(gameState, key, remaining[key]);
    }
  }

  var ammoKeys = Object.keys(ammoUsed || {});
  for (var j = 0; j < ammoKeys.length; j++) {
    if (ammoUsed[ammoKeys[j]] > 0) consumed[ammoKeys[j]] = ammoUsed[ammoKeys[j]];
  }
  return { consumed: consumed, returned: returned };
}

function queueMissionReport(gameState, activeMission, mission, members, result, supplySettlement) {
  if (!gameState.pendingMissionReports) gameState.pendingMissionReports = [];
  var patientIds = TreatmentSystem.getPatients(gameState);
  var conditions = [];
  var memberNames = [];

  for (var i = 0; i < members.length; i++) {
    var member = members[i];
    memberNames.push(member.name);
    conditions.push({
      memberId: member.id,
      name: member.name,
      injury: member.injury || null,
      injuryLabel: member.injury ? injuryLabel(member.injury) : '无伤',
      currentHp: MemberSystem.getCurrentHealth(member, gameState),
      maxHp: MemberSystem.getMaxHealth(member, gameState),
      treatment: member.injury
        ? (patientIds.indexOf(member.id) !== -1 ? '已进入医疗帐篷' : '等待治疗床位')
        : '无需治疗'
    });
  }

  var reportEvents = (activeMission.eventLog || []).concat(result.log || []);
  for (var e = 0; e < reportEvents.length; e++) reportEvents[e] = localizeLogText(reportEvents[e], memberNames);

  var reportedRewards = clone(result.rewards || {});
  var interactionRewards = activeMission.interactionRewards || {};
  var interactionRewardKeys = Object.keys(interactionRewards);
  for (var ir = 0; ir < interactionRewardKeys.length; ir++) {
    var rewardKey = interactionRewardKeys[ir];
    reportedRewards[rewardKey] = (reportedRewards[rewardKey] || 0) + interactionRewards[rewardKey];
  }

  gameState.pendingMissionReports.push({
    id: (activeMission.offerId || mission.id) + '_return_' + (gameState.day || 1),
    missionId: mission.id,
    name: mission.name,
    type: mission.type,
    difficulty: mission.difficulty,
    success: result.success,
    battleResult: result.battleResult,
    returnDay: gameState.day || 1,
    memberNames: memberNames,
    outcome: getMissionOutcome(mission, result),
    rewards: reportedRewards,
    interactionRewards: clone(interactionRewards),
    suppliesConsumed: clone(supplySettlement.consumed),
    suppliesReturned: clone(supplySettlement.returned),
    assessment: result.assessment ? clone(result.assessment) : null,
    events: clone(reportEvents),
    memberConditions: conditions
  });
}

var MissionSystem = {
  refreshDailyMissions: function (gameState) {
    var day = gameState.day || 1;
    if (gameState.missionRefreshDay === day && gameState.dailyMissions && gameState.dailyMissions.length === 3) {
      return syncDailyMissionRewards(gameState.dailyMissions);
    }

    var commandLevel = BuildingSystem.getLevel(gameState, 'command') || 1;
    var commandData = BuildingSystem.getData('command', commandLevel);
    var difficulties = ['easy', 'normal', 'hard'];
    if (commandLevel >= 3 && Math.random() < commandData.highRewardChance) difficulties[2] = 'extreme';

    var usedTypes = {};
    var missions = [];
    for (var i = 0; i < difficulties.length; i++) {
      var template = pickMission(difficulties[i], usedTypes);
      var mission = clone(template);
      mission.offerId = mission.id + '_day_' + day;
      mission.accepted = false;
      if (Math.random() < commandData.highRewardChance) {
        mission.highReward = true;
        mission.name = '高收益·' + mission.name;
        mission.rewards = multiplyRewards(mission.rewards, 1.5);
      }
      usedTypes[mission.type] = true;
      missions.push(mission);
    }
    gameState.dailyMissions = missions;
    gameState.missionRefreshDay = day;
    return missions;
  },

  getAvailableMissions: function (gameState) {
    var missions = this.refreshDailyMissions(gameState);
    var available = [];
    for (var i = 0; i < missions.length; i++) {
      if (!missions[i].accepted) available.push(missions[i]);
    }
    return available;
  },

  getMissionById: getMissionById,

  getSupplyPlans: function () {
    return [LEGACY_SUPPLY_PLANS.light, LEGACY_SUPPLY_PLANS.standard, LEGACY_SUPPLY_PLANS.full];
  },

  getSupplyRecommendation: function (mission, memberCount) {
    var duration = Math.max(1, mission.durationDays || 1);
    var dangerExtra = mission.difficulty === 'extreme' ? 2 : (mission.difficulty === 'hard' ? 1 : 0);
    return {
      food: duration + dangerExtra,
      medkit: Math.min(Math.max(1, memberCount || 1), Math.max(1, Math.ceil((mission.encounterRate || 0.25) * duration)))
    };
  },

  getSupplyRisk: function (gameState, mission, memberIds, selection) {
    var supplies = normalizeSupplies(selection);
    var recommendation = this.getSupplyRecommendation(mission, memberIds.length);
    var memberMap = getMemberMap(gameState.members || []);
    var members = [];
    for (var i = 0; i < memberIds.length; i++) {
      if (memberMap['$' + memberIds[i]]) members.push(memberMap['$' + memberIds[i]]);
    }
    var projectedMembers = clone(members);
    for (var p = 0; p < projectedMembers.length; p++) {
      MemberSystem.consumeStamina(projectedMembers[p], mission.staminaCost || 0);
    }
    var foodGap = Math.max(0, recommendation.food - supplies.food);
    var medGap = Math.max(0, recommendation.medkit - supplies.medkit);
    var projectedConditions = { hungerPenalty: Math.min(0.55, foodGap * 0.18) };
    var readiness = getMissionReadiness(gameState, mission, projectedMembers, supplies, projectedConditions);
    var successPercent = Math.round(readiness.overallSuccessRate * 100);
    var score = successPercent >= 90 ? 0 : (successPercent >= 75 ? 1 : (successPercent >= 60 ? 3 : 5));
    var level = score >= 5 ? '极高' : (score >= 3 ? '高' : (score > 0 ? '中等' : '较低'));
    return {
      level: level,
      score: score,
      teamPower: readiness.effectivePower,
      successRate: readiness.overallSuccessRate,
      battleWinRate: readiness.battleWinRate,
      encounterRate: readiness.encounterRate,
      recommendation: recommendation,
      foodGap: foodGap,
      medGap: medGap,
      lines: [
        '综合战力 ' + readiness.effectivePower + ' / 敌方战力 ' + readiness.enemyPower +
          ' · 预计成功率 ' + successPercent + '%',
        '遭遇概率 ' + Math.round(readiness.encounterRate * 100) + '% · 遭遇战胜算 ' +
          Math.round(readiness.battleWinRate * 100) + '%',
        members.length > 1
          ? '队伍协作 +' + Math.round(readiness.memberCountBonus * 100) + '% · 补给准备 +' +
            Math.round(readiness.supplyBonus * 100) + '%'
          : '单人行动 · 补给准备 +' + Math.round(readiness.supplyBonus * 100) + '%',
        foodGap > 0 ? '口粮不足：预计缺少' + foodGap + '次进食，饥饿会降低战力' : '口粮可覆盖预计任务时长',
        medGap > 0 ? '医疗不足：伤势可能恶化并转为感染' : '医疗储备可处理常规意外'
      ]
    };
  },

  canDispatch: function (gameState, missionId, memberIds, supplySelection) {
    var daily = this.refreshDailyMissions(gameState);
    var mission = null;
    for (var i = 0; i < daily.length; i++) {
      if ((daily[i].offerId === missionId || daily[i].id === missionId) && !daily[i].accepted) mission = daily[i];
    }
    if (!mission) return { ok: false, reason: '任务不存在或已被领取' };

    var active = gameState.activeMissions || [];
    if (active.length >= BuildingSystem.getMissionSlots(gameState)) return { ok: false, reason: '任务槽已满' };
    if (!memberIds || memberIds.length === 0) return { ok: false, reason: '至少需要1名成员' };
    if (memberIds.length > 4) return { ok: false, reason: '最多派遣4名成员' };

    var supplies = normalizeSupplies(supplySelection);
    if (!EconomySystem.hasMaterials(gameState, supplies)) return { ok: false, reason: '携带物资超过当前库存' };

    var memberMap = getMemberMap(gameState.members || []);
    var assigned = getAssignedMemberIds(active);
    var selected = {};
    var members = [];
    for (var j = 0; j < memberIds.length; j++) {
      var key = '$' + memberIds[j];
      if (selected[key]) return { ok: false, reason: '不能重复派遣同一名成员' };
      selected[key] = true;
      var member = memberMap[key];
      if (!member) return { ok: false, reason: '成员不存在: ' + memberIds[j] };
      if (!MemberSystem.isAvailable(member) || assigned[key]) return { ok: false, reason: member.name + '当前无法出战' };
      members.push(member);
    }
    var power = MemberSystem.getTeamMissionPower(members, gameState);
    if (power < mission.requiredPower * 0.5) return { ok: false, reason: '队伍战力过低，太危险了' };
    return { ok: true, mission: mission, members: members, supplies: supplies };
  },

  dispatch: function (gameState, missionId, memberIds, supplySelection) {
    var check = this.canDispatch(gameState, missionId, memberIds, supplySelection);
    if (!check.ok) return { success: false, reason: check.reason };
    if (!EconomySystem.spendMaterials(gameState, check.supplies)) return { success: false, reason: '物资扣除失败' };

    for (var i = 0; i < check.members.length; i++) {
      MemberSystem.consumeStamina(check.members[i], check.mission.staminaCost);
      check.members[i].status = 'mission';
    }
    check.mission.accepted = true;
    if (!gameState.activeMissions) gameState.activeMissions = [];
    gameState.activeMissions.push({
      missionId: check.mission.id,
      offerId: check.mission.offerId,
      mission: clone(check.mission),
      memberIds: memberIds.slice(),
      supplies: clone(check.supplies),
      initialSupplies: clone(check.supplies),
      conditions: { hungerDays: 0, hungerPenalty: 0 },
      eventLog: [],
      interactionRewards: {},
      interactionsUsed: [],
      eventChain: null,
      lastInteractionElapsedDay: 0,
      awaitingInteractionId: null,
      daysElapsed: 0,
      startDay: gameState.day || 1,
      remainingDays: check.mission.durationDays
    });
    return { success: true, mission: check.mission, supplies: check.supplies };
  },

  getActiveMissions: function (gameState) {
    return gameState.activeMissions || [];
  },

  advanceMissionDay: function (gameState, activeMission) {
    activeMission.daysElapsed = (activeMission.daysElapsed || 0) + 1;
    var dailyLog = this.processMissionDay(gameState, activeMission);
    activeMission.remainingDays = Math.max(0, (activeMission.remainingDays || 1) - 1);
    var interaction = MissionInteractionSystem.queueInteraction(gameState, activeMission);
    if (interaction) {
      for (var i = 0; i < interaction.logLines.length; i++) dailyLog.push(interaction.logLines[i]);
      return {
        completed: false,
        awaitingDecision: true,
        remainingDays: activeMission.remainingDays,
        mission: activeMission.mission,
        dailyLog: dailyLog,
        interaction: interaction
      };
    }
    if (activeMission.remainingDays > 0) {
      return { completed: false, remainingDays: activeMission.remainingDays, mission: activeMission.mission, dailyLog: dailyLog };
    }
    return { completed: true, result: this.resolveMission(gameState, activeMission), dailyLog: dailyLog };
  },

  processMissionDay: function (gameState, activeMission) {
    var mission = activeMission.mission || getMissionById(activeMission.missionId) || {};
    var members = getMissionMembers(gameState, activeMission);
    var conditions = activeMission.conditions || { hungerDays: 0, hungerPenalty: 0 };
    activeMission.conditions = conditions;
    activeMission.supplies = normalizeSupplies(activeMission.supplies);
    var log = MissionInteractionSystem.buildDailyStory(gameState, activeMission);

    if (useSupply(activeMission, 'food', 1)) {
      log.push('队伍消耗1份任务口粮，剩余' + activeMission.supplies.food + '份。');
    } else {
      applyHunger(members, conditions, true);
      log.push('口粮耗尽，队伍忍饥前进：体力与士气下降，任务战力-' + Math.round(conditions.hungerPenalty * 100) + '%。');
    }

    for (var i = 0; i < members.length; i++) {
      var member = members[i];
      if (!member.injury) continue;
      if (useSupply(activeMission, 'medkit', 1)) {
        var previousInjury = member.injury;
        MemberSystem.treatFieldInjury(member, gameState);
        log.push('消耗1个医疗包处理' + member.name + '的' + injuryLabel(previousInjury) + '，剩余' + activeMission.supplies.medkit + '个。');
      } else {
        var damage = member.injury === 'infected' ? 18 : (member.injury === 'heavy' ? 12 : 6);
        MemberSystem.damageHealth(member, damage, gameState);
        log.push(member.name + '的' + injuryLabel(member.injury) + '未得到治疗，生命-' + damage + '（剩余' + MemberSystem.getCurrentHealth(member, gameState) + '）。');
        var infectionChance = member.injury === 'heavy' ? 0.28 : 0.10;
        if (member.injury !== 'infected' && Math.random() < infectionChance) {
          MemberSystem.applyInjury(member, 'infected', true);
          log.push(member.name + '的伤口发生感染，之后每天将持续损失生命。');
        }
      }
    }

    if (!activeMission.eventLog) activeMission.eventLog = [];
    for (var l = 0; l < log.length; l++) activeMission.eventLog.push(log[l]);
    return log;
  },

  resolveMission: function (gameState, activeMission) {
    var mission = activeMission.mission || getMissionById(activeMission.missionId);
    if (!mission) {
      removeActiveMission(gameState, activeMission);
      return { success: false, log: ['任务数据缺失，任务已终止。'], rewards: {}, injuries: [] };
    }

    var memberMap = getMemberMap(gameState.members || []);
    var members = [];
    var ids = activeMission.memberIds || [];
    for (var i = 0; i < ids.length; i++) {
      if (memberMap['$' + ids[i]]) members.push(memberMap['$' + ids[i]]);
    }
    if (members.length === 0) {
      removeActiveMission(gameState, activeMission);
      return { success: false, log: ['任务队伍已不存在，任务自动终止。'], rewards: {}, injuries: [] };
    }

    var conditions = activeMission.conditions || {};
    var readiness = getMissionReadiness(gameState, mission, members,
      activeMission.initialSupplies || activeMission.supplies, conditions);
    var encountered = Math.random() < readiness.encounterRate;
    var battleResult = 'great_victory';
    var result = {
      success: true,
      log: [],
      rewards: {},
      injuries: [],
      battleResult: null,
      assessment: readiness
    };
    var ammoUsed = {};

    if (readiness.hungerPenalty > 0) {
      result.log.push('队伍因持续饥饿，最终战力降低' + Math.round(readiness.hungerPenalty * 100) + '%。');
    }

    if (encountered) {
      ammoUsed = consumeFirearmAmmo(gameState, members);
      battleResult = CombatSystem.rollBattle(readiness.battleWinRate);
      result.battleResult = battleResult;
      result.success = battleResult === 'great_victory' || battleResult === 'narrow_victory';
      result.log.push('战力评估：队伍' + readiness.effectivePower + ' / 敌方' + readiness.enemyPower +
        '，遭遇战胜算' + Math.round(readiness.battleWinRate * 100) + '%。');
      result.log.push('队伍在' + mission.name + '中遭遇敌情，战斗结果：' + BATTLE_RESULT_LABELS[battleResult] + '。');
      var ammoTypes = Object.keys(ammoUsed);
      for (var au = 0; au < ammoTypes.length; au++) {
        result.log.push('战斗消耗' + ammoUsed[ammoTypes[au]] + '发' + (AMMO_LABELS[ammoTypes[au]] || ammoTypes[au]) + '。');
      }
      result.injuries = CombatSystem.calculateInjuries(members, battleResult);
    } else {
      result.log.push('队伍顺利完成了' + mission.name + '，没有遭遇危险。');
    }

    result.rewards = CombatSystem.calculateRewards(mission, battleResult);
    if (hasSpecialty(members, 'lucky')) {
      var rewardKeys = Object.keys(result.rewards);
      for (var r = 0; r < rewardKeys.length; r++) {
        result.rewards[rewardKeys[r]] = Math.floor(result.rewards[rewardKeys[r]] * 1.25);
      }
    }
    var traitRewardBonus = getBestTraitEffect(members, 'missionRewardPercent') / 100;
    if (traitRewardBonus > 0) {
      var traitRewardKeys = Object.keys(result.rewards);
      for (var tr = 0; tr < traitRewardKeys.length; tr++) {
        result.rewards[traitRewardKeys[tr]] = Math.floor(result.rewards[traitRewardKeys[tr]] * (1 + traitRewardBonus));
      }
    }
    var keys = Object.keys(result.rewards);
    for (var k = 0; k < keys.length; k++) {
      if (keys[k] === 'money') EconomySystem.addMoney(gameState, result.rewards[keys[k]]);
      else if (keys[k] === 'gems') EconomySystem.addGems(gameState, result.rewards[keys[k]]);
      else EconomySystem.addMaterial(gameState, keys[k], result.rewards[keys[k]]);
    }
    for (var n = 0; n < result.injuries.length; n++) {
      var injured = memberMap['$' + result.injuries[n].memberId];
      if (injured) MemberSystem.applyInjury(injured, result.injuries[n].type, true);
    }
    for (var m = 0; m < members.length; m++) {
      if (members[m].status === 'mission') members[m].status = members[m].injury ? 'injured' : 'idle';
    }
    if (mission.specialReward === 'free_recruit' && result.success) {
      gameState.freeRecruit = true;
      result.log.push('救援行动带回一名幸存者，获得一次免费招募。');
    }
    var supplySettlement = settleMissionSupplies(gameState, activeMission, ammoUsed);
    result.suppliesConsumed = supplySettlement.consumed;
    result.suppliesReturned = supplySettlement.returned;
    var admission = TreatmentSystem.autoAdmitInjured(gameState);
    if (admission.admitted.length > 0) {
      result.log.push('返营伤员已自动进入医疗帐篷：' + admission.admitted.map(function (member) { return member.name; }).join('、') + '。');
    }
    if (admission.waiting.length > 0) {
      result.log.push('医疗床位已满，等待治疗：' + admission.waiting.map(function (member) { return member.name; }).join('、') + '。');
    }
    queueMissionReport(gameState, activeMission, mission, members, result, supplySettlement);
    removeActiveMission(gameState, activeMission);
    return result;
  },

  resumeAfterInteraction: function (gameState, activeMissionId) {
    var activeMission = MissionInteractionSystem.findActiveMission(gameState, activeMissionId);
    if (!activeMission) return { completed: false, reason: '远征任务已不存在' };
    if (activeMission.awaitingInteractionId) return { completed: false, reason: '仍有远征抉择等待处理' };
    if ((activeMission.remainingDays || 0) > 0) {
      return { completed: false, remainingDays: activeMission.remainingDays };
    }
    return { completed: true, result: this.resolveMission(gameState, activeMission) };
  },

  getDifficultyLabel: function (difficulty) {
    return DIFFICULTY_LABELS[difficulty] || difficulty;
  },

  getDifficultyStars: function (difficulty) {
    var stars = DIFFICULTY_STARS[difficulty] || 1;
    return new Array(stars + 1).join('★') + new Array(5 - stars).join('☆');
  },

  getTypeLabel: function (type) {
    return TYPE_LABELS[type] || type;
  },

  getBattleResultLabel: function (battleResult) {
    return BATTLE_RESULT_LABELS[battleResult] || battleResult;
  },

  localizeLogText: function (text, memberNames) {
    return localizeLogText(text, memberNames);
  },

  groupMissionLogs: function (lines, memberNames) {
    return groupMissionLogs(lines, memberNames);
  },

  getReportOutcome: function (report) {
    return getReportOutcome(report);
  },

  getMissionReadiness: function (gameState, mission, members, supplies, conditions) {
    return getMissionReadiness(gameState, mission, members, supplies, conditions);
  }
};

module.exports = MissionSystem;

};

__modules["js/scenes/mission-interaction-scene.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var Storage = require('../core/storage');
var MissionSystem = require('../systems/mission');
var MissionInteractionSystem = require('../systems/mission-interaction');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;
var CHOICE_X = 24;
var CHOICE_W = DW - 48;
var CHOICE_H = 152;
var CHOICE_Y = 630;
var CHOICE_GAP = 14;

function wrapText(text, maxWidth, fontSize, bold) {
  return Renderer.wrapText(text, maxWidth, { fontSize: fontSize, bold: !!bold });
}

function create(gameState) {
  var state = gameState;
  var interaction = MissionInteractionSystem.getPending(state)[0];
  var selectedChoiceId = null;
  var resolved = null;
  var notice = '';

  function getChoiceRect(index) {
    return { x: CHOICE_X, y: CHOICE_Y + index * (CHOICE_H + CHOICE_GAP), w: CHOICE_W, h: CHOICE_H };
  }

  function continueFlow() {
    var DayStart = require('./day-start');
    GameLoop.replaceScene(DayStart.create(state));
  }

  function confirmChoice() {
    if (!selectedChoiceId || !interaction) return;
    var result = MissionInteractionSystem.resolveChoice(state, interaction.id, selectedChoiceId);
    if (!result.success && result.blocked) {
      notice = result.reason;
      selectedChoiceId = null;
      registerRegions();
      return;
    }
    resolved = result;
    if (resolved.success && resolved.shouldComplete) {
      MissionSystem.resumeAfterInteraction(state, interaction.activeMissionId);
    }
    Storage.save(state);
    registerRegions();
  }

  function registerRegions() {
    Input.clearAllRegions();
    if (resolved) {
      Input.addTouchRegion('interaction_continue', 24, DH - 126, DW - 48, 78, continueFlow);
      return;
    }
    if (!interaction) {
      Input.addTouchRegion('interaction_empty_continue', 24, DH - 126, DW - 48, 78, continueFlow);
      return;
    }
    for (var i = 0; i < interaction.choices.length; i++) {
      (function (choice, index) {
        var rect = getChoiceRect(index);
        var availability = MissionInteractionSystem.getChoiceAvailability(state, interaction, choice);
        if (!availability.available) return;
        Input.addTouchRegion('interaction_choice_' + choice.id, rect.x, rect.y, rect.w, rect.h, function () {
          selectedChoiceId = choice.id;
          notice = '';
        });
      })(interaction.choices[i], i);
    }
    Input.addTouchRegion('interaction_confirm', 24, DH - 126, DW - 48, 78, confirmChoice);
  }

  function init() {}

  function onEnter() {
    registerRegions();
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update() {}

  function drawBackground() {
    Renderer.fillGradientRect(0, 0, DW, DH, '#17201f', '#070a09');
    Renderer.fillRect(0, 0, 8, DH, '#6f9191');
    for (var i = 0; i < 7; i++) {
      var radius = 42 + i * 34;
      Renderer.drawCircle(DW - 72, 92, radius, null, 'rgba(111,145,145,' + (0.17 - i * 0.018) + ')', 2);
    }
  }

  function drawHeader() {
    Renderer.drawText('EXPEDITION / LIVE CONTACT', 24, 34, {
      fontSize: 17, color: '#8fb4b2', bold: true
    });
    Renderer.drawText('远征队远程联络', 24, 76, {
      fontSize: 42, color: COLORS.white, bold: true
    });
    var pendingCount = MissionInteractionSystem.getPending(state).length;
    Renderer.drawText('第' + state.day + '天开始前 · 待处理 ' + pendingCount + ' 条', 24, 139, {
      fontSize: 20, color: COLORS.grayLight
    });
    Renderer.drawRoundRect(24, 182, DW - 48, 74, 5, 'rgba(34,48,46,0.96)', 'rgba(111,145,145,0.55)');
    Renderer.drawCircle(61, 219, 15, '#6f9191');
    Renderer.drawCircle(61, 219, 5, COLORS.white);
    Renderer.drawText(interaction ? interaction.missionName : '远征通讯结束', 92, 200, {
      fontSize: 23, color: COLORS.white, bold: true, maxWidth: 470
    });
    var teamText = interaction
      ? (interaction.memberNames || []).join('、') + ' · ' + MissionInteractionSystem.getSupplyText(state, interaction)
      : '没有等待处理的联络';
    Renderer.drawText(teamText, 92, 231, {
      fontSize: 17, color: COLORS.grayMid, maxWidth: 570
    });
  }

  function drawStory() {
    if (!interaction) return;
    var memberNames = interaction.memberNames || [];
    Renderer.drawText(interaction.title, 24, 292, {
      fontSize: 31, color: COLORS.amber, bold: true, maxWidth: DW - 48
    });
    Renderer.drawRoundRect(24, 344, DW - 48, 266, 5, 'rgba(27,34,31,0.97)', COLORS.panelBorder);
    Renderer.fillRect(24, 344, 6, 266, COLORS.amber);
    var narrativeText = MissionInteractionSystem.normalizeMemberText(interaction.narrative, memberNames);
    var dialogueText = MissionInteractionSystem.normalizeMemberText(interaction.dialogue, memberNames);
    var narrative = wrapText(narrativeText, DW - 100, 20, false);
    var dialogue = wrapText(dialogueText, DW - 100, 20, true);
    var compact = narrative.length + dialogue.length > 6;
    var storyFontSize = compact ? 18 : 20;
    var storyLineHeight = compact ? 29 : 34;
    if (compact) {
      narrative = wrapText(narrativeText, DW - 100, storyFontSize, false);
      dialogue = wrapText(dialogueText, DW - 100, storyFontSize, true);
    }
    var y = 374;
    for (var i = 0; i < narrative.length; i++) {
      Renderer.drawText(narrative[i], 50, y, { fontSize: storyFontSize, color: COLORS.grayLight });
      y += storyLineHeight;
    }
    y += compact ? 6 : 12;
    for (var j = 0; j < dialogue.length; j++) {
      Renderer.drawText(dialogue[j], 50, y, { fontSize: storyFontSize, color: '#a9c7c5', bold: true });
      y += storyLineHeight;
    }
  }

  function drawChoices() {
    if (!interaction) return;
    for (var i = 0; i < interaction.choices.length; i++) {
      var choice = interaction.choices[i];
      var rect = getChoiceRect(i);
      var availability = MissionInteractionSystem.getChoiceAvailability(state, interaction, choice);
      var disabled = !availability.available;
      var selected = !disabled && choice.id === selectedChoiceId;
      Renderer.drawRoundRect(rect.x, rect.y, rect.w, rect.h, 6,
        selected ? 'rgba(70,96,72,0.72)' : (disabled ? 'rgba(18,22,21,0.92)' : 'rgba(27,34,31,0.98)'),
        selected ? COLORS.success : (disabled ? COLORS.grayDark : 'rgba(174,157,111,0.34)'));
      Renderer.fillRect(rect.x, rect.y, 7, rect.h, selected ? COLORS.success : COLORS.grayDark);
      Renderer.drawCircle(rect.x + 42, rect.y + 42, 15, selected ? COLORS.success : COLORS.bgDeep,
        selected ? COLORS.white : (disabled ? COLORS.grayDark : COLORS.grayMid), 2);
      if (selected) Renderer.drawCircle(rect.x + 42, rect.y + 42, 6, COLORS.white);
      Renderer.drawText(choice.label, rect.x + 72, rect.y + 24, {
        fontSize: 26, color: disabled ? COLORS.grayMid : COLORS.white, bold: true, maxWidth: rect.w - 110
      });
      Renderer.drawText(disabled ? availability.reason : choice.risk, rect.x + 72, rect.y + 65, {
        fontSize: 17, color: disabled ? COLORS.danger : (choice.effect && choice.effect.handler === 'combat' ? COLORS.danger : COLORS.amber),
        bold: true, maxWidth: rect.w - 110
      });
      var desc = wrapText(choice.desc, rect.w - 110, 18, false);
      for (var d = 0; d < desc.length; d++) {
        Renderer.drawText(desc[d], rect.x + 72, rect.y + 103 + d * 29, {
          fontSize: 18, color: disabled ? '#626963' : COLORS.grayLight
        });
      }
    }
    if (notice) Renderer.drawText(notice, DW / 2, DH - 174, { fontSize: 18, color: COLORS.danger, align: 'center', bold: true });
  }

  function drawResult() {
    var success = resolved && resolved.success;
    Renderer.drawText(success ? resolved.title : '联络处理失败', 24, 314, {
      fontSize: 38, color: success ? COLORS.success : COLORS.danger, bold: true, maxWidth: DW - 48
    });
    Renderer.drawRoundRect(24, 384, DW - 48, 440, 6, 'rgba(27,34,31,0.98)', success ? COLORS.success : COLORS.danger);
    Renderer.fillRect(24, 384, 7, 440, success ? COLORS.success : COLORS.danger);
    var resultLines = wrapText(success ? resolved.text : resolved.reason, DW - 108, 22, false);
    var y = 424;
    for (var i = 0; i < resultLines.length; i++) {
      Renderer.drawText(resultLines[i], 54, y, { fontSize: 22, color: COLORS.grayLight });
      y += 38;
    }
    y += 30;
    Renderer.drawText('营地决定', 54, y, { fontSize: 18, color: COLORS.amber, bold: true });
    Renderer.drawText(resolved.choice ? resolved.choice.label : '-', 54, y + 34, {
      fontSize: 26, color: COLORS.white, bold: true, maxWidth: DW - 108
    });
    Renderer.drawText('途中收获', 54, y + 94, { fontSize: 18, color: COLORS.amber, bold: true });
    Renderer.drawText(resolved.rewardText || '无额外物资', 54, y + 128, {
      fontSize: 22, color: resolved.rewardText ? COLORS.success : COLORS.grayMid, maxWidth: DW - 108
    });
  }

  function drawFooter() {
    Renderer.fillRect(0, DH - 158, DW, 158, 'rgba(7,10,9,0.98)');
    var enabled = resolved || !interaction || selectedChoiceId;
    Renderer.drawRoundRect(24, DH - 126, DW - 48, 78, 5,
      enabled ? COLORS.militaryGreen : COLORS.grayDark,
      enabled ? COLORS.amber : null);
    var label = resolved
      ? (MissionInteractionSystem.getPending(state).length > 0 ? '处理下一条联络' : '结束远程联络')
      : (!interaction ? '返回营地' : (selectedChoiceId ? '确认营地决定' : '选择行动方案'));
    Renderer.drawText(label, DW / 2, DH - 87, {
      fontSize: 25, color: enabled ? COLORS.white : COLORS.grayMid,
      align: 'center', baseline: 'middle', bold: true
    });
  }

  function render() {
    Renderer.clear();
    drawBackground();
    drawHeader();
    if (resolved) drawResult();
    else {
      drawStory();
      drawChoices();
    }
    drawFooter();
  }

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit
  };
}

module.exports = { create: create };

};

__modules["js/scenes/mission-report-scene.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var Storage = require('../core/storage');
var MissionSystem = require('../systems/mission');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;
var CONTENT_TOP = 226;
var CONTENT_BOTTOM = 1172;
var CONTENT_HEIGHT = CONTENT_BOTTOM - CONTENT_TOP;
var CARD_X = 24;
var CARD_W = DW - 48;
var MATERIAL_ORDER = ['wood', 'steel', 'cloth', 'food', 'medkit', 'electronics', 'lightAmmo', 'rifleAmmo', 'money', 'gems'];
var MATERIAL_NAMES = {
  wood: '木材', steel: '钢铁', cloth: '布料', food: '任务口粮', medkit: '医疗包',
  electronics: '电子元件', lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹', money: '金币', gems: '钻石'
};

function formatMaterials(values) {
  var map = values || {};
  var parts = [];
  for (var i = 0; i < MATERIAL_ORDER.length; i++) {
    var key = MATERIAL_ORDER[i];
    if (map[key] > 0) parts.push((MATERIAL_NAMES[key] || key) + ' ×' + map[key]);
  }
  var extraKeys = Object.keys(map);
  for (var j = 0; j < extraKeys.length; j++) {
    if (MATERIAL_ORDER.indexOf(extraKeys[j]) === -1 && map[extraKeys[j]] > 0) {
      parts.push(extraKeys[j] + ' ×' + map[extraKeys[j]]);
    }
  }
  return parts.length ? parts.join(' · ') : '无';
}

function addWrappedLines(lines, text, style) {
  var wrapped = Renderer.wrapText(text, CARD_W - 48, { fontSize: 18, bold: style === 'decision' });
  for (var i = 0; i < wrapped.length; i++) lines.push({ text: wrapped[i], style: style || 'body' });
}

function buildCard(report) {
  var lines = [];
  lines.push({ text: '行动结果', style: 'section' });
  addWrappedLines(lines, MissionSystem.getReportOutcome(report), report.success ? 'success' : 'danger');

  lines.push({ text: '返营人员', style: 'section' });
  addWrappedLines(lines, (report.memberNames || []).join('、') || '无人员记录', 'body');

  lines.push({ text: '获得物资', style: 'section' });
  addWrappedLines(lines, formatMaterials(report.rewards), 'reward');

  lines.push({ text: '补给结算', style: 'section' });
  addWrappedLines(lines, '实际消耗：' + formatMaterials(report.suppliesConsumed), 'body');
  addWrappedLines(lines, '剩余带回：' + formatMaterials(report.suppliesReturned), 'muted');

  lines.push({ text: '途中故事与抉择', style: 'section' });
  var events = report.events || [];
  var groupedEvents = MissionSystem.groupMissionLogs(events, report.memberNames);
  if (groupedEvents.story.length === 0) {
    lines.push({ text: '途中未记录异常事件', style: 'muted' });
  } else {
    for (var e = 0; e < groupedEvents.story.length; e++) {
      var eventText = groupedEvents.story[e];
      var eventStyle = 'body';
      var prefix = '· ';
      if (eventText.indexOf('途中纪事：') === 0) {
        eventStyle = 'story';
        prefix = '';
      } else if (eventText.indexOf('：“') !== -1 || eventText.indexOf('。”') !== -1) {
        eventStyle = 'dialogue';
        prefix = '';
      } else if (eventText.indexOf('营地抉择：') === 0) {
        eventStyle = 'decision';
        prefix = '';
      } else if (eventText.indexOf('途中收获：') === 0) {
        eventStyle = 'reward';
        prefix = '';
      }
      addWrappedLines(lines, prefix + eventText, eventStyle);
    }
  }

  if (groupedEvents.status.length > 0) {
    lines.push({ text: '途中补给与状态', style: 'section' });
    for (var statusIndex = 0; statusIndex < groupedEvents.status.length; statusIndex++) {
      addWrappedLines(lines, '· ' + groupedEvents.status[statusIndex], 'muted');
    }
  }

  lines.push({ text: '成员状态', style: 'section' });
  var conditions = report.memberConditions || [];
  var injured = false;
  for (var c = 0; c < conditions.length; c++) {
    var condition = conditions[c];
    if (!condition.injury) continue;
    injured = true;
    addWrappedLines(lines,
      condition.name + '：' + condition.injuryLabel + ' · 生命 ' + condition.currentHp + '/' + condition.maxHp + ' · ' + condition.treatment,
      condition.treatment === '已进入医疗帐篷' ? 'reward' : 'danger');
  }
  if (!injured) lines.push({ text: '全员平安返营，无新增伤情', style: 'success' });

  var height = 108;
  for (var i = 0; i < lines.length; i++) height += lines[i].style === 'section' ? 49 : 34;
  height += 26;
  return { report: report, lines: lines, height: height };
}

function create(gameState) {
  var state = gameState;
  var reports = state.pendingMissionReports || [];
  var cards = [];
  var totalHeight = 0;
  var scrollOffset = 0;
  var dragStartY = 0;
  var dragStartOffset = 0;

  for (var i = 0; i < reports.length; i++) {
    var card = buildCard(reports[i]);
    cards.push(card);
    totalHeight += card.height + 18;
  }
  totalHeight = Math.max(0, totalHeight - 18);

  function clampOffset(value) {
    var minOffset = Math.min(0, CONTENT_HEIGHT - totalHeight - 18);
    return Math.max(minOffset, Math.min(0, value));
  }

  function registerRegions() {
    Input.clearAllRegions();
    Input.addDragRegion('mission_report_scroll', 0, CONTENT_TOP, DW, CONTENT_HEIGHT, function (x, y, phase) {
      if (phase === 'start') {
        dragStartY = y;
        dragStartOffset = scrollOffset;
      } else if (phase === 'move' || phase === 'end') {
        scrollOffset = clampOffset(dragStartOffset + y - dragStartY);
      }
    });
    Input.addTouchRegion('mission_report_confirm', 24, DH - 126, DW - 48, 78, function () {
      state.pendingMissionReports = [];
      Storage.save(state);
      var DayStart = require('./day-start');
      GameLoop.replaceScene(DayStart.create(state));
    });
  }

  function init() {}

  function onEnter() {
    registerRegions();
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update() {}

  function drawHeader() {
    Renderer.fillGradientRect(0, 0, DW, DH, '#19211e', '#090c0b');
    Renderer.fillRect(0, 0, 8, DH, COLORS.amber);
    Renderer.drawText('EXPEDITION / RETURN BRIEF', 24, 34, {
      fontSize: 17, color: COLORS.amber, bold: true
    });
    Renderer.drawText('远征返营汇总', 24, 76, {
      fontSize: 44, color: COLORS.white, bold: true
    });
    Renderer.drawText('第' + state.day + '天开始前 · ' + reports.length + '支小队已返营', 24, 143, {
      fontSize: 21, color: COLORS.grayLight
    });
    Renderer.drawText(totalHeight > CONTENT_HEIGHT ? '上下滑动查看全部记录' : '所有行动记录已完成归档', DW - 24, 184, {
      fontSize: 16, color: COLORS.grayMid, align: 'right'
    });
  }

  function drawCard(card, y) {
    var report = card.report;
    Renderer.drawRoundRect(CARD_X, y, CARD_W, card.height, 5, 'rgba(27,34,31,0.98)', COLORS.panelBorder);
    Renderer.fillRect(CARD_X, y, 6, card.height, report.success ? COLORS.success : COLORS.danger);
    Renderer.drawText(report.name, CARD_X + 24, y + 22, {
      fontSize: 29, color: COLORS.white, bold: true
    });
    var stars = MissionSystem.getDifficultyStars(report.difficulty);
    Renderer.drawText(stars, CARD_X + CARD_W - 22, y + 27, {
      fontSize: 18, color: COLORS.amber, align: 'right', bold: true
    });
    Renderer.drawText(MissionSystem.getTypeLabel(report.type) + '任务 · 第' + (report.returnDay || state.day) + '天返营', CARD_X + 24, y + 63, {
      fontSize: 17, color: COLORS.grayMid
    });

    var lineY = y + 100;
    for (var i = 0; i < card.lines.length; i++) {
      var line = card.lines[i];
      if (line.style === 'section') {
        lineY += 10;
        Renderer.fillRect(CARD_X + 24, lineY + 9, 12, 3, COLORS.amber);
        Renderer.drawText(line.text, CARD_X + 48, lineY, {
          fontSize: 19, color: COLORS.amber, bold: true
        });
        lineY += 39;
        continue;
      }
      var color = COLORS.grayLight;
      if (line.style === 'success') color = COLORS.success;
      else if (line.style === 'danger') color = COLORS.danger;
      else if (line.style === 'reward') color = COLORS.white;
      else if (line.style === 'story') color = '#c8d1cc';
      else if (line.style === 'dialogue') color = '#8fb4b2';
      else if (line.style === 'decision') color = COLORS.amber;
      else if (line.style === 'muted') color = COLORS.grayMid;
      Renderer.drawText(line.text, CARD_X + 24, lineY, {
        fontSize: 18, color: color, bold: line.style === 'decision'
      });
      lineY += 34;
    }
  }

  function drawContent() {
    var ctx = Renderer.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.rect(Renderer.s(0), Renderer.s(CONTENT_TOP), Renderer.s(DW), Renderer.s(CONTENT_HEIGHT));
    ctx.clip();
    var y = CONTENT_TOP + 10 + scrollOffset;
    for (var i = 0; i < cards.length; i++) {
      drawCard(cards[i], y);
      y += cards[i].height + 18;
    }
    ctx.restore();

    if (totalHeight > CONTENT_HEIGHT) {
      var trackH = CONTENT_HEIGHT - 24;
      var thumbH = Math.max(72, trackH * CONTENT_HEIGHT / totalHeight);
      var maxScroll = Math.max(1, totalHeight - CONTENT_HEIGHT + 18);
      var thumbY = CONTENT_TOP + 12 + (-scrollOffset / maxScroll) * (trackH - thumbH);
      Renderer.drawRoundRect(DW - 9, thumbY, 4, thumbH, 2, COLORS.amber, null);
    }
  }

  function drawFooter() {
    Renderer.fillRect(0, CONTENT_BOTTOM, DW, DH - CONTENT_BOTTOM, 'rgba(9,12,11,0.98)');
    Renderer.drawRoundRect(24, DH - 126, DW - 48, 78, 5, COLORS.militaryGreen, COLORS.amber);
    Renderer.drawText('确认报告 · 进入第' + state.day + '天', DW / 2, DH - 87, {
      fontSize: 25, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
  }

  function render() {
    Renderer.clear();
    drawHeader();
    drawContent();
    drawFooter();
  }

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit
  };
}

module.exports = { create: create };

};

__modules["js/systems/residence.js"] = function(module, exports, require) {
var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');

function getLevelData(gameState) {
  var building = gameState.buildings && gameState.buildings.dormitory;
  var level = building && building.level || 0;
  return level > 0 ? BuildingData.dormitory.levels[level] : null;
}

var ResidenceSystem = {
  getCapacity: function (gameState) {
    var data = getLevelData(gameState);
    return data ? data.capacity : 0;
  },

  canRecruit: function (gameState) {
    return (gameState.members || []).length < this.getCapacity(gameState);
  },

  recoverAtNight: function (gameState) {
    var data = getLevelData(gameState);
    if (!data) return { recovered: 0, stamina: 0, morale: 0 };

    var members = gameState.members || [];
    var recovered = 0;
    for (var i = 0; i < members.length; i++) {
      var member = members[i];
      if (member.injury || member.status === 'mission' || member.status === 'guard') continue;
      MemberSystem.recoverStamina(member, data.staminaRecovery);
      if (data.moraleBonus) MemberSystem.updateMorale(member, data.moraleBonus);
      recovered++;
    }
    return { recovered: recovered, stamina: data.staminaRecovery, morale: data.moraleBonus || 0 };
  }
};

module.exports = ResidenceSystem;

};

__modules["js/systems/social.js"] = function(module, exports, require) {
var Characters = require('../data/characters');
var MemberSystem = require('./member');
var ResidenceSystem = require('./residence');

var RARITY_ORDER = ['N', 'R', 'SR', 'SSR'];
var MARRIAGE_AFFINITY = 100;
var MARRIAGE_MORALE = 60;
var PREGNANCY_CHANCE = 0.30;
var PREGNANCY_MIN_DAYS = 10;
var CHILD_GROW_DAYS = 5;

function ensureRelationships(member) {
  if (!member.relationships) {
    member.relationships = { affinity: {}, spouse: null, children: [] };
  }
  if (!member.relationships.affinity) member.relationships.affinity = {};
  if (!member.relationships.children) member.relationships.children = [];
}

function pairKey(id1, id2) {
  return id1 < id2 ? id1 + ':' + id2 : id2 + ':' + id1;
}

function rarityIndex(rarity) {
  return RARITY_ORDER.indexOf(rarity);
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

var SocialSystem = {
  addAffinity: function (member1, member2, amount) {
    ensureRelationships(member1);
    ensureRelationships(member2);
    var id1 = member1.charId;
    var id2 = member2.charId;
    member1.relationships.affinity[id2] = (member1.relationships.affinity[id2] || 0) + amount;
    member2.relationships.affinity[id1] = (member2.relationships.affinity[id1] || 0) + amount;
  },

  getAffinity: function (member1, member2) {
    ensureRelationships(member1);
    return member1.relationships.affinity[member2.charId] || 0;
  },

  canMarry: function (member1, member2) {
    ensureRelationships(member1);
    ensureRelationships(member2);
    if (member1.relationships.spouse || member2.relationships.spouse) return false;
    if (member1.morale < MARRIAGE_MORALE || member2.morale < MARRIAGE_MORALE) return false;
    var affinity = member1.relationships.affinity[member2.charId] || 0;
    return affinity >= MARRIAGE_AFFINITY;
  },

  marry: function (member1, member2) {
    if (!this.canMarry(member1, member2)) return false;
    ensureRelationships(member1);
    ensureRelationships(member2);
    member1.relationships.spouse = member2.charId;
    member2.relationships.spouse = member1.charId;
    member1.relationships.marriedDay = member1.relationships.marriedDay || 0;
    member2.relationships.marriedDay = member2.relationships.marriedDay || 0;
    return true;
  },

  checkPregnancy: function (gameState) {
    var members = gameState.members || [];
    var currentDay = gameState.day || 1;
    var pregnancies = [];

    var checked = {};
    for (var i = 0; i < members.length; i++) {
      var m = members[i];
      ensureRelationships(m);
      if (!m.relationships.spouse) continue;

      var key = pairKey(m.charId, m.relationships.spouse);
      if (checked[key]) continue;
      checked[key] = true;

      var spouse = null;
      for (var j = 0; j < members.length; j++) {
        if (members[j].charId === m.relationships.spouse) {
          spouse = members[j];
          break;
        }
      }
      if (!spouse) continue;

      var marriedDay = m.relationships.marriedDay || 0;
      if (currentDay - marriedDay < PREGNANCY_MIN_DAYS) continue;

      if (m.relationships.pregnant || spouse.relationships.pregnant) continue;

      if (Math.random() < PREGNANCY_CHANCE) {
        var mother = m;
        if (Math.random() < 0.5) mother = spouse;
        mother.relationships.pregnant = true;
        mother.relationships.pregnancyDay = currentDay;
        pregnancies.push(mother);
      }
    }
    return pregnancies;
  },

  processBirth: function (gameState, mother) {
    ensureRelationships(mother);
    if (!mother.relationships.pregnant) return null;
    if (!ResidenceSystem.canRecruit(gameState)) return null;

    var members = gameState.members || [];
    var father = null;
    for (var i = 0; i < members.length; i++) {
      if (members[i].charId === mother.relationships.spouse) {
        father = members[i];
        break;
      }
    }
    if (!father) return null;

    var p1Idx = rarityIndex(mother.rarity);
    var p2Idx = rarityIndex(father.rarity);
    var maxIdx = Math.max(p1Idx, p2Idx);
    var childRarityIdx = Math.max(0, maxIdx - 1);
    if (Math.random() < 0.10) childRarityIdx = maxIdx;
    var childRarity = RARITY_ORDER[childRarityIdx];

    var specialty = Math.random() < 0.5 ? mother.specialty : father.specialty;

    var factor1 = randomRange(0.4, 0.6);
    var factor2 = randomRange(0.4, 0.6);
    var variance = function () { return Math.floor(randomRange(-3, 3)); };

    var mBase = mother.baseStats || mother.stats || { atk: 10, def: 10, hp: 50 };
    var fBase = father.baseStats || father.stats || { atk: 10, def: 10, hp: 50 };
    var childStats = {
      atk: Math.max(1, Math.floor(mBase.atk * factor1 + fBase.atk * factor2) + variance()),
      def: Math.max(1, Math.floor(mBase.def * factor1 + fBase.def * factor2) + variance()),
      hp: Math.max(10, Math.floor(mBase.hp * factor1 + fBase.hp * factor2) + variance())
    };

    var childId = 'child_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    var child = {
      charId: childId,
      name: mother.name.charAt(0) + father.name.charAt(0) + '的孩子',
      rarity: childRarity,
      specialty: specialty,
      desc: mother.name + '和' + father.name + '的孩子',
      baseStats: childStats,
      level: 1,
      exp: 0,
      stamina: 100,
      morale: 100,
      injury: null,
      equipment: { weapon: null, armor: null },
      status: 'growing',
      growDaysLeft: CHILD_GROW_DAYS,
      parents: [mother.charId, father.charId]
    };

    ensureRelationships(child);

    gameState.members.push(child);
    mother.relationships.children.push(childId);
    ensureRelationships(father);
    father.relationships.children.push(childId);

    mother.relationships.pregnant = false;
    delete mother.relationships.pregnancyDay;

    return child;
  },

  getRelationships: function (gameState) {
    var members = gameState.members || [];
    var marriages = [];
    var children = [];
    var seen = {};

    for (var i = 0; i < members.length; i++) {
      var m = members[i];
      ensureRelationships(m);

      if (m.relationships.spouse) {
        var key = pairKey(m.charId, m.relationships.spouse);
        if (!seen[key]) {
          seen[key] = true;
          marriages.push({ member1: m.charId, member2: m.relationships.spouse });
        }
      }

      if (m.parents) {
        children.push({ childId: m.charId, parents: m.parents });
      }
    }

    return { marriages: marriages, children: children };
  },

  dailyAffinityUpdate: function (gameState) {
    var members = gameState.members || [];
    for (var i = 0; i < members.length; i++) {
      for (var j = i + 1; j < members.length; j++) {
        if (members[i].status === 'growing' || members[j].status === 'growing') continue;
        this.addAffinity(members[i], members[j], 1);
      }
    }

    for (var k = 0; k < members.length; k++) {
      if (members[k].status === 'growing') {
        members[k].growDaysLeft = (members[k].growDaysLeft || 0) - 1;
        if (members[k].growDaysLeft <= 0) {
          members[k].status = 'idle';
        }
      }
    }
  }
};

module.exports = SocialSystem;

};

__modules["js/systems/defense.js"] = function(module, exports, require) {
var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');
var AMMO_NAMES = { lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹' };

function getMember(gameState, memberId) {
  var members = gameState.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId || members[i].charId === memberId) return members[i];
  }
  return null;
}

function getTower(gameState) {
  var tower = gameState.buildings && gameState.buildings.tower;
  if (!tower) return null;
  if (!tower.guards) tower.guards = [];
  return tower;
}

var DefenseSystem = {
  getGuardCapacity: function (gameState) {
    var tower = getTower(gameState);
    var data = tower && BuildingData.tower.levels[tower.level];
    return data ? data.guardSlots : 0;
  },

  getGuards: function (gameState) {
    var tower = getTower(gameState);
    if (!tower) return [];
    var valid = [];
    for (var i = 0; i < tower.guards.length; i++) {
      var member = getMember(gameState, tower.guards[i]);
      if (member && !member.injury) valid.push(member.id);
    }
    tower.guards = valid;
    return valid;
  },

  assignGuard: function (gameState, memberId) {
    var tower = getTower(gameState);
    var member = getMember(gameState, memberId);
    if (!tower || !member) return { success: false, reason: '成员不存在' };
    if (!MemberSystem.isAvailable(member)) return { success: false, reason: '成员当前无法站岗' };
    var guards = this.getGuards(gameState);
    if (guards.indexOf(member.id) !== -1) return { success: false, reason: '成员已经在站岗' };
    if (guards.length >= this.getGuardCapacity(gameState)) return { success: false, reason: '哨塔岗位已满' };
    tower.guards.push(member.id);
    member.status = 'guard';
    return { success: true };
  },

  removeGuard: function (gameState, memberId) {
    var tower = getTower(gameState);
    if (!tower) return false;
    var index = tower.guards.indexOf(memberId);
    if (index === -1) return false;
    tower.guards.splice(index, 1);
    var member = getMember(gameState, memberId);
    if (member && member.status === 'guard') member.status = member.injury ? 'injured' : 'idle';
    return true;
  },

  getDefenseTotal: function (gameState) {
    var tower = getTower(gameState);
    var towerData = tower && BuildingData.tower.levels[tower.level];
    var wall = gameState.buildings && gameState.buildings.wall;
    var wallData = wall && BuildingData.wall.levels[wall.level];
    var total = (towerData && towerData.defense || 0) + (wallData && wallData.defense || 0);
    var guards = this.getGuards(gameState);
    for (var i = 0; i < guards.length; i++) {
      var member = getMember(gameState, guards[i]);
      var guardBonus = MemberSystem.getTraitEffect(member, 'guardPowerPercent') / 100;
      total += Math.floor(MemberSystem.getCombatPower(member, gameState) * (towerData.guardPowerRate || 1) * (1 + guardBonus));
    }
    return total;
  },

  processGuardShift: function (gameState) {
    var guards = this.getGuards(gameState).slice();
    var logs = [];
    for (var i = 0; i < guards.length; i++) {
      var member = getMember(gameState, guards[i]);
      if (!member) continue;
      var weapon = member.equipment && member.equipment.weapon;
      if (weapon && weapon.firearm && weapon.ammoType && gameState.inventory && gameState.inventory[weapon.ammoType] > 0) {
        gameState.inventory[weapon.ammoType]--;
        logs.push(member.name + '站岗消耗1发' + (AMMO_NAMES[weapon.ammoType] || '弹药') + '。');
      }
      var staminaCost = MemberSystem.consumeStamina(member, 30);
      logs.push(member.name + '完成哨塔值守，消耗' + staminaCost + '点体力。');
      if (member.stamina < 30) {
        this.removeGuard(gameState, member.id);
        logs.push(member.name + '体力不足，已退出守卫岗位。');
      }
    }
    return logs;
  }
};

module.exports = DefenseSystem;

};

__modules["js/data/canteen-recipes.js"] = function(module, exports, require) {
module.exports = [
  {
    id: 'grain_stew',
    name: '粗粮杂烩',
    level: 1,
    desc: '把能找到的谷物与罐头煮成一锅热食。',
    cost: { food: 5 },
    stamina: 18,
    morale: 3,
    power: 0.05,
    healthPercent: 0
  },
  {
    id: 'canned_soup',
    name: '罐头浓汤',
    level: 2,
    desc: '浓缩罐头配上干菜，能快速恢复行动能力。',
    cost: { food: 7 },
    stamina: 28,
    morale: 6,
    power: 0.08,
    healthPercent: 5
  },
  {
    id: 'herb_roast',
    name: '药草炖肉',
    level: 3,
    desc: '加入药草慢炖的肉食，可以缓解轻微伤痛。',
    cost: { food: 10 },
    stamina: 40,
    morale: 9,
    power: 0.12,
    healthPercent: 12
  },
  {
    id: 'camp_feast',
    name: '营地庆功宴',
    level: 4,
    desc: '只有稳定营地才能负担的丰盛宴席。',
    cost: { food: 14 },
    stamina: 60,
    morale: 15,
    power: 0.18,
    healthPercent: 20
  }
];

};

__modules["js/systems/canteen.js"] = function(module, exports, require) {
var Recipes = require('../data/canteen-recipes');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');

var COOK_STAMINA_COST = 10;

function getBuildingLevel(gameState) {
  var building = gameState.buildings && gameState.buildings.canteen;
  return building && building.level || 0;
}

function getRecipe(recipeId) {
  for (var i = 0; i < Recipes.length; i++) {
    if (Recipes[i].id === recipeId) return Recipes[i];
  }
  return null;
}

function findMember(gameState, memberId) {
  var members = gameState.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId || members[i].charId === memberId) return members[i];
  }
  return null;
}

function initMealStock(gameState) {
  if (!gameState.preparedMeals) gameState.preparedMeals = {};
}

function cloneCost(cost) {
  var result = {};
  var keys = Object.keys(cost || {});
  for (var i = 0; i < keys.length; i++) result[keys[i]] = cost[keys[i]];
  return result;
}

var CanteenSystem = {
  getRecipes: function (gameState) {
    initMealStock(gameState);
    var level = getBuildingLevel(gameState);
    var result = [];
    for (var i = 0; i < Recipes.length; i++) {
      result.push({
        recipe: Recipes[i],
        unlocked: level >= Recipes[i].level,
        stock: gameState.preparedMeals[Recipes[i].id] || 0
      });
    }
    return result;
  },

  getRecipe: getRecipe,

  getMealStock: function (gameState, recipeId) {
    initMealStock(gameState);
    return gameState.preparedMeals[recipeId] || 0;
  },

  getTotalMealStock: function (gameState) {
    initMealStock(gameState);
    var total = 0;
    for (var i = 0; i < Recipes.length; i++) total += gameState.preparedMeals[Recipes[i].id] || 0;
    return total;
  },

  getCookSavePercent: function (cook) {
    var specialty = cook && MemberSystem.getSpecialtyBonus(cook.specialty);
    var specialtySave = specialty && specialty.foodSave || 0;
    var traitSave = MemberSystem.getTraitEffect(cook, 'cookingCostReduction');
    return Math.min(50, specialtySave + traitSave);
  },

  getCraftCost: function (recipeOrId, cook) {
    var recipe = typeof recipeOrId === 'string' ? getRecipe(recipeOrId) : recipeOrId;
    if (!recipe) return {};
    var result = cloneCost(recipe.cost);
    var savePercent = this.getCookSavePercent(cook);
    var keys = Object.keys(result);
    for (var i = 0; i < keys.length; i++) {
      result[keys[i]] = Math.max(1, Math.ceil(result[keys[i]] * (1 - savePercent / 100)));
    }
    return result;
  },

  getEligibleCooks: function (gameState) {
    var members = gameState.members || [];
    var result = [];
    for (var i = 0; i < members.length; i++) {
      if (MemberSystem.isAvailable(members[i]) && members[i].stamina >= COOK_STAMINA_COST) result.push(members[i]);
    }
    result.sort(function (a, b) {
      return CanteenSystem.getCookSavePercent(b) - CanteenSystem.getCookSavePercent(a);
    });
    return result;
  },

  canCraft: function (gameState, recipeId, cookId) {
    var recipe = getRecipe(recipeId);
    if (!recipe) return { success: false, reason: '未知菜谱' };
    if (getBuildingLevel(gameState) < recipe.level) {
      return { success: false, reason: '食堂达到 Lv.' + recipe.level + ' 后解锁' };
    }
    var cook = findMember(gameState, cookId);
    if (!cook || !MemberSystem.isAvailable(cook) || cook.stamina < COOK_STAMINA_COST) {
      return { success: false, reason: '制作人当前无法烹饪' };
    }
    var cost = this.getCraftCost(recipe, cook);
    if (!EconomySystem.hasMaterials(gameState, cost)) {
      return { success: false, reason: '基础食材不足', cost: cost, cook: cook, recipe: recipe };
    }
    return { success: true, cost: cost, cook: cook, recipe: recipe };
  },

  craftMeal: function (gameState, recipeId, cookId) {
    var check = this.canCraft(gameState, recipeId, cookId);
    if (!check.success) return check;
    EconomySystem.spendMaterials(gameState, check.cost);
    var staminaCost = MemberSystem.consumeStamina(check.cook, COOK_STAMINA_COST);
    initMealStock(gameState);
    gameState.preparedMeals[recipeId] = (gameState.preparedMeals[recipeId] || 0) + 1;
    return {
      success: true,
      recipe: check.recipe,
      cook: check.cook,
      cost: check.cost,
      savePercent: this.getCookSavePercent(check.cook),
      staminaCost: staminaCost,
      stock: gameState.preparedMeals[recipeId]
    };
  },

  serveMeal: function (gameState, recipeId) {
    var day = gameState.day || 1;
    if (gameState.lastMealDay === day) return { success: false, reason: '今天已经用过餐了' };
    var recipe = getRecipe(recipeId);
    if (!recipe) return { success: false, reason: '请选择要享用的餐食' };
    if (getBuildingLevel(gameState) < recipe.level) return { success: false, reason: '当前食堂等级无法供应该餐食' };
    initMealStock(gameState);
    if ((gameState.preparedMeals[recipeId] || 0) < 1) return { success: false, reason: '该餐食尚未制作' };

    var members = gameState.members || [];
    var diners = [];
    for (var i = 0; i < members.length; i++) {
      if (members[i].status !== 'mission') diners.push(members[i]);
    }
    if (diners.length === 0) return { success: false, reason: '当前没有成员可以用餐' };

    var moraleBonus = 0;
    for (var b = 0; b < diners.length; b++) {
      moraleBonus = Math.max(moraleBonus, MemberSystem.getTraitEffect(diners[b], 'mealMoraleBonus'));
    }

    gameState.preparedMeals[recipeId]--;
    var recoveredHealth = 0;
    for (var j = 0; j < diners.length; j++) {
      MemberSystem.recoverStamina(diners[j], recipe.stamina);
      MemberSystem.updateMorale(diners[j], recipe.morale + moraleBonus);
      diners[j].mealPowerBonus = recipe.power;
      if (recipe.healthPercent > 0) {
        var beforeHealth = MemberSystem.getCurrentHealth(diners[j], gameState);
        MemberSystem.recoverHealth(diners[j], Math.ceil(MemberSystem.getMaxHealth(diners[j], gameState) * recipe.healthPercent / 100), gameState);
        recoveredHealth += MemberSystem.getCurrentHealth(diners[j], gameState) - beforeHealth;
      }
    }
    gameState.lastMealDay = day;
    gameState.lastMealRecipeId = recipe.id;
    return {
      success: true,
      diners: diners.length,
      recipe: recipe,
      moraleBonus: moraleBonus,
      recoveredHealth: recoveredHealth,
      stock: gameState.preparedMeals[recipeId]
    };
  },

  clearMealBuffs: function (gameState) {
    var members = gameState.members || [];
    for (var i = 0; i < members.length; i++) delete members[i].mealPowerBonus;
  },

  getRules: function () {
    return { cookStaminaCost: COOK_STAMINA_COST };
  }
};

module.exports = CanteenSystem;

};

__modules["js/systems/merchant.js"] = function(module, exports, require) {
var Items = require('../data/items');
var EconomySystem = require('./economy');

var BASE_PRICES = {
  weapon: { N: 50, R: 120, SR: 300, SSR: 800 },
  armor: { N: 40, R: 100, SR: 250, SSR: 700 }
};

var MATERIAL_ITEMS = [
  { id: 'mat_food', name: '罐头食品×10', type: 'material', material: 'food', amount: 10, basePrice: 30 },
  { id: 'mat_medkit', name: '医疗包×2', type: 'material', material: 'medkit', amount: 2, basePrice: 80 },
  { id: 'mat_electronics', name: '电子元件×1', type: 'material', material: 'electronics', amount: 1, basePrice: 150 }
];

function randomVariance(base) {
  var factor = 0.8 + Math.random() * 0.4;
  return Math.round(base * factor);
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function buildPool() {
  var pool = [];
  for (var i = 0; i < Items.weapons.length; i++) {
    var w = Items.weapons[i];
    pool.push({ item: w, category: 'weapon', basePrice: BASE_PRICES.weapon[w.tier] || 50 });
  }
  for (var j = 0; j < Items.armors.length; j++) {
    var a = Items.armors[j];
    pool.push({ item: a, category: 'armor', basePrice: BASE_PRICES.armor[a.tier] || 40 });
  }
  for (var k = 0; k < MATERIAL_ITEMS.length; k++) {
    var m = MATERIAL_ITEMS[k];
    pool.push({ item: m, category: 'material', basePrice: m.basePrice });
  }
  return pool;
}

function shuffle(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

var MerchantSystem = {
  generateShop: function (gameState) {
    var pool = buildPool();
    shuffle(pool);
    var count = randomInt(3, 6);
    var shop = [];

    for (var i = 0; i < count && i < pool.length; i++) {
      var entry = pool[i];
      shop.push({
        item: entry.item,
        price: randomVariance(entry.basePrice),
        sold: false
      });
    }

    gameState.merchantShop = shop;
    gameState.merchantAvailable = true;
    return shop;
  },

  canBuy: function (gameState, shopIndex) {
    if (!gameState.merchantShop) return false;
    var entry = gameState.merchantShop[shopIndex];
    if (!entry || entry.sold) return false;
    return (gameState.money || 0) >= entry.price;
  },

  buy: function (gameState, shopIndex) {
    if (!this.canBuy(gameState, shopIndex)) return false;
    var entry = gameState.merchantShop[shopIndex];

    if (!EconomySystem.spendMoney(gameState, entry.price)) return false;
    entry.sold = true;

    var item = entry.item;
    if (item.type === 'material') {
      EconomySystem.addMaterial(gameState, item.material, item.amount);
    } else {
      EconomySystem.addItem(gameState, item);
    }
    return true;
  },

  isAvailable: function (gameState) {
    return !!gameState.merchantAvailable;
  },

  dismiss: function (gameState) {
    gameState.merchantAvailable = false;
    gameState.merchantShop = [];
  }
};

module.exports = MerchantSystem;

};

__modules["js/data/events.js"] = function(module, exports, require) {
var EconomySystem = require('../systems/economy');
var MemberSystem = require('../systems/member');
var ResidenceSystem = require('../systems/residence');
var MerchantSystem = require('../systems/merchant');
var characters = require('./characters');

var MATERIAL_NAMES = { wood: '木材', steel: '钢铁', food: '进食机会', cloth: '布料' };

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickTwo(arr) {
  if (arr.length < 2) return arr.slice();
  var i = Math.floor(Math.random() * arr.length);
  var j;
  do { j = Math.floor(Math.random() * arr.length); } while (j === i);
  return [arr[i], arr[j]];
}

function voice(member, key) {
  return MemberSystem.getVoiceLine(member, key);
}

function joinStory(lines) {
  return lines.filter(function (line) { return !!line; }).join('\n');
}

module.exports = [
  {
    id: 'wanderer', name: '门外的真名', weight: 10,
    effect: function(state) {
      if (!ResidenceSystem.canRecruit(state)) {
        return joinStory([
          '后半夜，门外有人放下武器，隔着铁皮门报出自己的真名。营地逐张核对床位，最终没有找到一处能安全安置来客的空间。',
          '结果：宿舍已满，来访者带着一份附近道路草图离开。'
        ]);
      }
      var owned = {};
      var members = state.members || [];
      for (var i = 0; i < members.length; i++) owned[members[i].charId || members[i].id] = true;
      var pool = [];
      for (var j = 0; j < characters.length; j++) {
        if (!owned[characters[j].id] && (characters[j].rarity === 'N' || characters[j].rarity === 'R')) pool.push(characters[j]);
      }
      if (pool.length === 0) {
        return '门外的来客听完守夜簿上的名字，认出其中几位故人。他没有留下，只把沿途见到的尸群方向画在门板上。';
      }
      var member = MemberSystem.createMember(pick(pool).id);
      if (!state.members) state.members = [];
      state.members.push(member);
      return joinStory([
        '探照灯下的来客没有求食物，只请求营地把自己的名字写进守夜簿。他说，至少失踪时要有人知道该找谁。',
        member.name + '：“' + voice(member, 'camp') + '”',
        '结果：' + member.name + '加入七号营地。'
      ]);
    }
  },
  {
    id: 'airdrop', name: '没有署名的投放箱', weight: 5,
    effect: function(state) {
      var items = ['wood', 'steel', 'food', 'cloth'];
      var got = [];
      for (var i = 0; i < 3; i++) {
        var material = pick(items);
        var amount = randInt(5, 15);
        EconomySystem.addMaterial(state, material, amount);
        got.push((MATERIAL_NAMES[material] || material) + '+' + amount);
      }
      return joinStory([
        '凌晨，一只没有降落伞的灰色投放箱砸进营地外的泥地。箱锁已被震开，内部物资按旧救灾标准封装，标签上的发放单位却被刀刮得干干净净。',
        '守夜人确认箱体没有信标后才将物资运入仓库。',
        '收获：' + got.join('、') + '。'
      ]);
    }
  },
  {
    id: 'conflict', name: '守夜簿上的缺口', weight: 10,
    effect: function(state) {
      if (!state.members || state.members.length < 2) return '夜里没有人争执。守夜簿按时交到下一班手中，纸角被雨气卷得发软。';
      var pair = pickTwo(state.members);
      MemberSystem.updateMorale(pair[0], -15);
      MemberSystem.updateMorale(pair[1], -15);
      return joinStory([
        '换岗时，守夜簿少了一段弹药领取记录。' + pair[0].name + '认为必须立刻封库核查，' + pair[1].name + '则坚持先补上防线缺口。两个人的声音越过铁皮墙，引得整排宿舍都亮起灯。',
        pair[0].name + '：“' + voice(pair[0], 'decision') + '”',
        pair[1].name + '：“' + voice(pair[1], 'decision') + '”',
        '直到天快亮，缺失记录才在潮湿的桌脚下找到。争执有了答案，伤人的话却没能收回。',
        '结果：两人士气各下降15点。'
      ]);
    }
  },
  {
    id: 'chat', name: '屋顶的后半夜', weight: 15,
    effect: function(state) {
      if (!state.members || state.members.length < 2) return '后半夜没有警报。唯一的守夜人把远处每一次闪光都记进了簿子。';
      var pair = pickTwo(state.members);
      if (!pair[0].affinity) pair[0].affinity = {};
      if (!pair[1].affinity) pair[1].affinity = {};
      pair[0].affinity[pair[1].id] = (pair[0].affinity[pair[1].id] || 0) + 10;
      pair[1].affinity[pair[0].id] = (pair[1].affinity[pair[0].id] || 0) + 10;
      MemberSystem.updateMorale(pair[0], 5);
      MemberSystem.updateMorale(pair[1], 5);
      return joinStory([
        '后半夜的风吹散云层，临江市久违地露出几颗星。' + pair[0].name + '和' + pair[1].name + '隔着一盏低亮度营灯交接守夜簿，谁也没有急着下楼。',
        pair[0].name + '：“' + voice(pair[0], 'camp') + '”',
        pair[1].name + '：“' + voice(pair[1], 'camp') + '”',
        '他们没有谈论黎明会不会来，只约好下一次换岗仍替对方留半杯热水。',
        '结果：两人关系提升，士气各恢复5点。'
      ]);
    }
  },
  {
    id: 'animal', name: '围墙下的活物', weight: 8,
    effect: function(state) {
      if (Math.random() < 0.6) {
        var food = randInt(5, 15);
        EconomySystem.addMaterial(state, 'food', food);
        return joinStory([
          '围墙下的套索被拖出一道长痕。搜寻队循着痕迹找到一头闯进废弃菜圃的野鹿，在枪声可能引来尸群之前完成了处理。',
          '收获：增加' + food + '次进食机会。'
        ]);
      }
      if (state.members && state.members.length > 0) {
        var member = pick(state.members);
        MemberSystem.applyInjury(member, 'light');
        return joinStory([
          '围墙下传来幼兽的哀叫。' + member.name + '翻过矮墙检查时，一头受惊的野猪从暗处撞出；同伴及时拉住了人，裤腿仍被獠牙划开。',
          member.name + '：“' + voice(member, 'decision') + '”',
          '结果：' + member.name + '受到轻伤。'
        ]);
      }
      return '围墙外有活物在泥地上留下新鲜蹄印，但营地无人冒险追进黑暗。';
    }
  },
  {
    id: 'storm', name: '黑雨压顶', weight: 8,
    effect: function(state) {
      var dayStage = Math.min(5, Math.floor((Math.max(1, state.day || 1) - 1) / 10));
      var inventory = state.inventory || {};
      var foodLoss = Math.min(inventory.food || 0, randInt(1 + dayStage, 2 + dayStage * 2));
      var woodLoss = Math.min(inventory.wood || 0, randInt(dayStage > 0 ? 1 : 0, 1 + dayStage));
      inventory.food = Math.max(0, (inventory.food || 0) - foodLoss);
      inventory.wood = Math.max(0, (inventory.wood || 0) - woodLoss);
      state.inventory = inventory;
      var losses = [];
      if (foodLoss > 0) losses.push(foodLoss + '次进食机会');
      if (woodLoss > 0) losses.push(woodLoss + '木材');
      return joinStory([
        '午夜后，雨点在铁皮屋顶上骤然变重，积水呈现出灾变初夜同样的油黑色。值守人员封住蓄水口，整夜用木板加固仓库；雨水退去时，围墙外的感染者都朝电台方向转着头。',
        losses.length > 0 ? '损失：' + losses.join('、') + '。' : '结果：仓库封堵及时，没有进一步损失物资。'
      ]);
    }
  },
  {
    id: 'signal', name: '零号频段', weight: 3,
    effect: function(state) {
      if (!state.storyFlags) state.storyFlags = {};
      state.storyFlags.mysterySignal = (state.storyFlags.mysterySignal || 0) + 1;
      var hints = [
        '录音只重复七码坐标。每当数字播到第四位，围墙外的感染者都会同时停步半秒。',
        '一个经过变声处理的女声读出“七号样本仍在活动”，随后要求监听者不要相信第四十五天的撤离名单。',
        '底噪里藏着临江市气象台的旧台标；那段台标本应在黑雨前一周就停止使用。'
      ];
      return joinStory([
        '电台在所有旋钮归零后自行亮起。没有呼号，没有求救，只有一段精确插进静默间隙的窄频信号。',
        pick(hints),
        '结果：零号频段的异常记录被抄入守夜簿。'
      ]);
    }
  },
  {
    id: 'peaceful', name: '真正安静的一夜', weight: 31, requiresCalmNight: true,
    effect: function(state) {
      if (state.members) {
        for (var i = 0; i < state.members.length; i++) MemberSystem.updateMorale(state.members[i], 3);
      }
      var watcher = state.members && state.members.length > 0 ? pick(state.members) : null;
      return joinStory([
        '这一夜没有枪声，也没有东西撞击围墙。风从没有玻璃的窗口穿过，把食堂门帘吹得轻轻抬起；值守人员仍按时记录每一次换岗，因为平静只有被认真守住时才算平静。',
        watcher ? watcher.name + '：“' + voice(watcher, 'camp') + '”' : '',
        '结果：营地成员士气恢复3点。'
      ]);
    }
  },
  {
    id: 'nightmare', name: '雨落进梦里', weight: 5,
    effect: function(state) {
      if (!state.members || state.members.length === 0) return '空宿舍的床板在夜风里轻响，像有人翻了个身。';
      var member = pick(state.members);
      MemberSystem.updateMorale(member, -10);
      return joinStory([
        member.name + '在凌晨惊醒，鞋都没穿便冲向营门。他梦见黑雨第一夜仍有人在门外敲击，而自己又一次没能看清那张脸。守夜人没有追问，只陪着坐到广播里的整点报时结束。',
        member.name + '：“我知道那只是梦。可梦里的人知道我的名字。”',
        '结果：' + member.name + '士气下降10点。'
      ]);
    }
  },
  {
    id: 'merchant', name: '三短一长的敲门声', weight: 5,
    effect: function(state) {
      var shop = MerchantSystem.generateShop(state);
      return joinStory([
        '临近天亮，营门响起三短一长的敲击。门外的商人把双手放在探照灯下，身后的独轮车盖着防雨布；他先报出沿途见过的营地名字，才问七号营地愿不愿意做生意。',
        '结果：流浪商人带来了' + shop.length + '件新商品，将在白天开放交易。'
      ]);
    }
  }
];

};

__modules["js/systems/night-event.js"] = function(module, exports, require) {
var CombatSystem = require('./combat');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var SocialSystem = require('./social');
var MissionSystem = require('./mission');
var ResidenceSystem = require('./residence');
var TreatmentSystem = require('./treatment');
var DefenseSystem = require('./defense');
var CanteenSystem = require('./canteen');
var Events = require('../data/events');
var Storage = require('../core/storage');

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getThreatChances(day) {
  day = Math.max(1, day || 1);
  var dayStage = Math.min(5, Math.floor((day - 1) / 10));
  var horde = Math.min(0.30, 0.06 + day * 0.004 + dayStage * 0.03);
  var raider = day < 4 ? 0 : Math.min(0.22, 0.06 + (day - 4) * 0.003 + dayStage * 0.02);
  var zombie = Math.max(0.20, 0.34 - dayStage * 0.025);
  var calm = Math.max(0.05, 1 - horde - raider - zombie);
  return { calm: calm, zombie: zombie, horde: horde, raider: raider };
}

function selectNightThreat(state) {
  var chances = getThreatChances(state.day || 1);
  var roll = Math.random();
  if (roll < chances.horde) return { type: 'zombie', isHorde: true, chances: chances };
  if (roll < chances.horde + chances.raider) return { type: 'raider', isHorde: false, chances: chances };
  if (roll < chances.horde + chances.raider + chances.zombie) {
    return { type: 'zombie', isHorde: false, chances: chances };
  }
  return { type: 'calm', isHorde: false, chances: chances };
}

function formatMissionProgress(entries) {
  if (!entries || entries.length === 0) return [];
  var lines = ['', '【派遣任务进展 · ' + entries.length + '项】'];
  for (var i = 0; i < entries.length; i++) {
    if (i > 0) lines.push('');
    lines.push('〔' + (i + 1) + '〕' + entries[i].name);
    var dailyLog = entries[i].dailyLog || [];
    var groupedLog = MissionSystem.groupMissionLogs(dailyLog);
    if (groupedLog.story.length > 0) {
      lines.push('【事件经过】');
      for (var j = 0; j < groupedLog.story.length; j++) lines.push('· ' + groupedLog.story[j]);
    }
    if (groupedLog.status.length > 0) {
      lines.push('【补给与状态】');
      for (var s = 0; s < groupedLog.status.length; s++) lines.push('· ' + groupedLog.status[s]);
    }
    if (entries[i].completed) {
      lines.push('状态：小队已返营，详细物资、事件与伤情将在日出后汇报。');
    } else if (entries[i].awaitingDecision) {
      lines.push('状态：远征队正在等待营地的远程决策。');
    } else {
      lines.push('状态：任务进行中 · 剩余' + entries[i].remainingDays + '天。');
    }
  }
  return lines;
}

var NightEventSystem = {
  processNight: function (state) {
    var log = [];
    var events = [];
    var day = state.day || 1;
    var members = state.members || [];

    log.push('【第' + day + '天 夜间报告】');

    // 1. Night threat
    var threat = selectNightThreat(state);
    var defenseTotal = DefenseSystem.getDefenseTotal(state);
    var defenseContext = { defenseSurvived: true, defenseOutcome: 'secure', noThreat: threat.type === 'calm' };
    if (threat.type === 'calm') {
      log.push('【夜间动向：无外部威胁】哨兵没有发现接近营地的敌人。');
      events.push({ type: 'night_threat', threat: 'calm' });
    } else if (threat.type === 'raider') {
      var raiderPower = CombatSystem.getRaiderAttackPower(day);
      var raidResult = CombatSystem.generateRaiderDefense(state, defenseTotal, raiderPower);
      for (var rl = 0; rl < raidResult.log.length; rl++) log.push(raidResult.log[rl]);
      this._applyDamages(state, raidResult.damages);
      this._applyRaidLoot(state, raidResult.loot, day);
      defenseContext.defenseSurvived = raidResult.survived;
      defenseContext.defenseOutcome = raidResult.outcome;
      events.push({
        type: 'raider_defense',
        survived: raidResult.survived,
        outcome: raidResult.outcome,
        pressure: raidResult.pressure,
        breachChance: raidResult.breachChance,
        loot: raidResult.loot
      });
    } else {
      var isSuperHorde = state.endlessMode && threat.isHorde && day >= 50 && Math.random() < 0.15;
      var attackPower = CombatSystem.getZombieAttackPower(day, threat.isHorde);
      if (isSuperHorde) {
        attackPower = Math.floor(attackPower * 5);
        log.push('【超级尸潮】远超常规规模的尸群正在接近！');
      }
      var defenseResult = CombatSystem.generateNightDefense(state, defenseTotal, attackPower, {
        isHorde: threat.isHorde
      });
      for (var dl = 0; dl < defenseResult.log.length; dl++) log.push(defenseResult.log[dl]);
      this._applyDamages(state, defenseResult.damages);
      defenseContext.defenseSurvived = defenseResult.survived;
      defenseContext.defenseOutcome = defenseResult.outcome;
      events.push({
        type: 'defense',
        threat: threat.isHorde ? 'horde' : 'zombie',
        survived: defenseResult.survived,
        outcome: defenseResult.outcome,
        pressure: defenseResult.pressure,
        breachChance: defenseResult.breachChance
      });
    }

    // 2. Random night event
    var nightEvent = this.pickRandomEvent(defenseContext);
    if (nightEvent) {
      var eventMsg = nightEvent.effect(state);
      if (eventMsg) {
        log.push('');
        log.push('【随机事件: ' + nightEvent.name + '】');
        var eventLines = String(eventMsg).split('\n');
        for (var el = 0; el < eventLines.length; el++) {
          if (eventLines[el]) log.push(eventLines[el]);
        }
        events.push({ type: 'random', id: nightEvent.id, message: eventMsg });
      }
    }

    // 3. Food consumption
    var campMemberCount = 0;
    for (var cm = 0; cm < members.length; cm++) {
      if (members[cm].status !== 'mission') campMemberCount++;
    }
    var foodResult = EconomySystem.consumeFood(state, campMemberCount);
    log.push('');
    if (campMemberCount === 0) {
      log.push('营地当前无人需要进食。');
    } else if (foodResult.fed) {
      log.push('消耗1份基础口粮，' + campMemberCount + '名成员完成晚餐。');
    } else {
      log.push('基础口粮不足！所有人士气下降。');
      for (var i = 0; i < members.length; i++) {
        MemberSystem.updateMorale(members[i], -10);
      }
      events.push({ type: 'food_shortage', shortage: foodResult.shortage });
    }

    // 4. Dormitory recovery
    var residenceResult = ResidenceSystem.recoverAtNight(state);
    if (residenceResult.recovered > 0) {
      log.push(residenceResult.recovered + '名成员在宿舍休息，恢复了' + residenceResult.stamina + '点体力。');
    }

    // 5. Tent treatment
    var treatmentLogs = TreatmentSystem.processNight(state);
    for (var tl = 0; tl < treatmentLogs.length; tl++) {
      log.push(treatmentLogs[tl]);
    }

    // 6. Social updates
    SocialSystem.dailyAffinityUpdate(state);
    var pregnancies = SocialSystem.checkPregnancy(state);
    for (var i = 0; i < pregnancies.length; i++) {
      log.push(pregnancies[i].name + '怀孕了！');
      events.push({ type: 'pregnancy', member: pregnancies[i].name });
    }

    for (var i = 0; i < members.length; i++) {
      var m = members[i];
      if (m.relationships && m.relationships.pregnant && m.relationships.pregnancyDay) {
        var pregDays = day - m.relationships.pregnancyDay;
        if (pregDays >= 10) {
          var child = SocialSystem.processBirth(state, m);
          if (child) {
            log.push('喜讯！' + m.name + '生下了一个孩子：' + child.name + '！');
            events.push({ type: 'birth', mother: m.name, child: child.name });
          }
        }
      }
    }

    // 7. Guard shift
    var guardLogs = DefenseSystem.processGuardShift(state);
    for (var gl = 0; gl < guardLogs.length; gl++) {
      log.push(guardLogs[gl]);
    }

    // 8. Resolve active missions
    var activeMissions = MissionSystem.getActiveMissions(state).slice();
    var missionProgressEntries = [];
    for (var i = 0; i < activeMissions.length; i++) {
      var activeMission = activeMissions[i];
      var missionName = activeMission.mission && activeMission.mission.name || activeMission.missionId || '未知任务';
      var progress = MissionSystem.advanceMissionDay(state, activeMission);
      var dailyMissionLog = progress.dailyLog || [];
      missionProgressEntries.push({
        name: missionName,
        dailyLog: dailyMissionLog,
        completed: progress.completed,
        awaitingDecision: progress.awaitingDecision,
        remainingDays: progress.remainingDays || 0
      });
      if (!progress.completed) {
        events.push({ type: 'mission_progress', id: activeMission.missionId, remainingDays: progress.remainingDays });
        continue;
      }
      var missionResult = progress.result;
      if (missionResult && missionResult.log) {
        events.push({ type: 'mission', id: activeMission.missionId, result: missionResult });
      }
    }
    var missionProgressLog = formatMissionProgress(missionProgressEntries);
    for (var mpl = 0; mpl < missionProgressLog.length; mpl++) log.push(missionProgressLog[mpl]);

    // 9. Increment day
    state.day = day + 1;
    CanteenSystem.clearMealBuffs(state);
    if (state.stats) {
      state.stats.maxSurvivalDays = Math.max(state.stats.maxSurvivalDays || 0, state.day);
    }

    log.push('');
    log.push('天亮了，迎来了第' + state.day + '天。');

    // 10. Auto-save
    Storage.save(state);

    return { log: log, events: events, nightDay: day };
  },

  pickRandomEvent: function (context) {
    var availableEvents = [];
    context = context || {};
    for (var i = 0; i < Events.length; i++) {
      var isCalmNight = context.noThreat === true && context.defenseOutcome === 'secure';
      if (Events[i].requiresCalmNight && !isCalmNight) continue;
      availableEvents.push(Events[i]);
    }

    if (availableEvents.length === 0) return null;
    var totalWeight = 0;
    for (var i = 0; i < availableEvents.length; i++) {
      totalWeight += availableEvents[i].weight;
    }
    var roll = Math.random() * totalWeight;
    var cumulative = 0;
    for (var i = 0; i < availableEvents.length; i++) {
      cumulative += availableEvents[i].weight;
      if (roll < cumulative) {
        return availableEvents[i];
      }
    }
    return availableEvents[availableEvents.length - 1];
  },

  formatMissionProgress: function (entries) {
    return formatMissionProgress(entries);
  },

  getThreatChances: function (day) {
    return getThreatChances(day);
  },

  selectNightThreat: function (state) {
    return selectNightThreat(state);
  },

  _applyRaidLoot: function (state, loot, day) {
    if (!loot) return;
    var materials = loot.materials || {};
    var keys = Object.keys(materials);
    for (var i = 0; i < keys.length; i++) {
      if (materials[keys[i]] > 0) EconomySystem.addMaterial(state, keys[i], materials[keys[i]]);
    }
    if (loot.equipment) {
      var equipment = JSON.parse(JSON.stringify(loot.equipment));
      equipment.instanceId = equipment.id + '_raid_' + day + '_' + Math.floor(Math.random() * 100000);
      EconomySystem.addItem(state, equipment);
    }
  },

  _applyDamages: function (state, damages) {
    if (!damages) return;
    for (var i = 0; i < damages.length; i++) {
      var dmg = damages[i];
      if (dmg.type === 'material') {
        var detail = dmg.detail;
        for (var key in detail) {
          if (!detail.hasOwnProperty(key)) continue;
          if (!state.inventory) state.inventory = {};
          state.inventory[key] = Math.max(0, (state.inventory[key] || 0) + detail[key]);
        }
      } else if (dmg.type === 'injury') {
        var members = state.members || [];
        for (var j = 0; j < members.length; j++) {
          if (members[j].id === dmg.detail.memberId || members[j].charId === dmg.detail.memberId) {
            MemberSystem.applyInjury(members[j], dmg.detail.injuryType);
            break;
          }
        }
      }
    }
  }
};

module.exports = NightEventSystem;

};

__modules["js/ui/dialog.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');

var state = {
  visible: false,
  title: '',
  message: '',
  buttons: [],
  buttonIds: []
};

function clearButtons() {
  for (var i = 0; i < state.buttonIds.length; i++) {
    Input.removeTouchRegion(state.buttonIds[i]);
  }
  Input.removeTouchRegion('dialog_overlay');
  state.buttonIds = [];
}

function getButtonLayout(panelX, panelY, panelW, panelH, btnCount) {
  var columns = btnCount <= 3 ? Math.max(1, btnCount) : 2;
  var rows = Math.ceil(btnCount / columns);
  var gapX = 16;
  var gapY = 14;
  var btnH = 64;
  var btnW = Math.min(200, (panelW - 40 - (columns - 1) * gapX) / columns);
  var gridW = columns * btnW + (columns - 1) * gapX;
  var gridH = rows * btnH + (rows - 1) * gapY;
  return {
    columns: columns,
    rows: rows,
    gapX: gapX,
    gapY: gapY,
    btnW: btnW,
    btnH: btnH,
    startX: panelX + (panelW - gridW) / 2,
    startY: panelY + panelH - gridH - 30
  };
}

var Dialog = {
  show: function(opts) {
    clearButtons();

    state.visible = true;
    state.title = opts.title || '';
    state.message = opts.message || '';
    state.buttons = opts.buttons || [];

    // Auto-size panel based on message lines
    var msgLines = state.message ? state.message.split('\n') : [];
    var lineH = 30;
    var msgH = Math.max(80, msgLines.length * lineH + 40);
    var btnRows = state.buttons.length <= 3 ? 1 : Math.ceil(state.buttons.length / 2);
    var panelH = Math.min(900, 100 + msgH + 100 + (btnRows - 1) * 78);

    // Full-screen overlay to block clicks on scene behind
    Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, function () {});

    var panelW = 560;
    var panelX = (Renderer.designWidth - panelW) / 2;
    var panelY = (Renderer.designHeight - panelH) / 2;

    // Store computed dimensions for render
    state._panelW = panelW;
    state._panelH = panelH;
    state._panelX = panelX;
    state._panelY = panelY;

    var layout = getButtonLayout(panelX, panelY, panelW, panelH, state.buttons.length);

    for (var i = 0; i < state.buttons.length; i++) {
      var id = 'dialog_btn_' + i + '_' + Date.now();
      var column = i % layout.columns;
      var row = Math.floor(i / layout.columns);
      var bx = layout.startX + column * (layout.btnW + layout.gapX);
      var by = layout.startY + row * (layout.btnH + layout.gapY);
      state.buttonIds.push(id);
      (function(btnDef, btnId) {
        Input.addTouchRegion(btnId, bx, by, layout.btnW, layout.btnH, function() {
          if (state.visible) {
            Dialog.hide();
            if (btnDef.callback) btnDef.callback();
            else if (btnDef.onClick) btnDef.onClick();
          }
        });
      })(state.buttons[i], id);
    }
  },

  hide: function() {
    clearButtons();
    state.visible = false;
  },

  render: function() {
    if (!state.visible) return;

    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.6)');

    var panelW = state._panelW || 560;
    var panelH = state._panelH || 360;
    var panelX = state._panelX || (Renderer.designWidth - panelW) / 2;
    var panelY = state._panelY || (Renderer.designHeight - panelH) / 2;

    Renderer.drawPanel(panelX, panelY, panelW, panelH, {
      bg: Renderer.COLORS.panelBg,
      border: Renderer.COLORS.panelBorder,
      radius: 6
    });
    Renderer.fillRect(panelX, panelY, 6, panelH, Renderer.COLORS.danger);
    Renderer.fillRect(panelX + 6, panelY + 76, panelW - 6, 1, 'rgba(174,157,111,0.24)');
    Renderer.drawText('FIELD CONSOLE', panelX + 28, panelY + 14, {
      fontSize: 13, color: Renderer.COLORS.amber, bold: true
    });
    Renderer.drawText(state.title, panelX + 28, panelY + 36, {
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: panelW - 56
    });

    // Render message with multiline support
    if (state.message) {
      var msgLines = state.message.split('\n');
      var lineH = 30;
      var startY = panelY + 104;
      for (var i = 0; i < msgLines.length; i++) {
        Renderer.drawText(msgLines[i], panelX + 30, startY + i * lineH, {
          fontSize: 22,
          color: Renderer.COLORS.grayLight,
          align: 'left',
          baseline: 'middle',
          maxWidth: panelW - 60
        });
      }
    }

    var btnCount = state.buttons.length;
    if (btnCount === 0) return;

    var layout = getButtonLayout(panelX, panelY, panelW, panelH, btnCount);

    for (var i = 0; i < state.buttons.length; i++) {
      var btn = state.buttons[i];
      var column = i % layout.columns;
      var row = Math.floor(i / layout.columns);
      var bx = layout.startX + column * (layout.btnW + layout.gapX);
      var by = layout.startY + row * (layout.btnH + layout.gapY);
      var isSecondary = i > 0 || btn.text === '关闭' || btn.text === '取消' || btn.text === '返回';
      var bgColor = btn.color || (isSecondary ? Renderer.COLORS.surfaceRaised : Renderer.COLORS.danger);
      var buttonText = btn.text || '';
      var fontSize = buttonText.length > 10 ? 18 : (buttonText.length > 7 ? 20 : 24);
      Renderer.drawRoundRect(bx, by, layout.btnW, layout.btnH, 5, bgColor,
        isSecondary ? 'rgba(174,157,111,0.34)' : null);
      Renderer.drawText(buttonText, bx + layout.btnW / 2, by + layout.btnH / 2, {
        fontSize: fontSize,
        color: Renderer.COLORS.white,
        align: 'center',
        baseline: 'middle',
        bold: true,
        maxWidth: layout.btnW - 16
      });
    }
  },

  isVisible: function() {
    return state.visible;
  }
};

module.exports = Dialog;

};

__modules["js/ui/text-box.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');

var CHARS_PER_SEC = 30;

var TextBox = {
  create: function(opts) {
    var x = opts.x || 50;
    var y = opts.y || 900;
    var w = opts.w || 650;
    var h = opts.h || 300;
    var onComplete = opts.onComplete || null;

    var lines = [];
    var lineSources = [];
    var currentLine = 0;
    var currentChar = 0;
    var charTimer = 0;
    var complete = false;
    var visible = false;
    var tapId = 'textbox_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    var scrollOffset = 0;
    var dragStartY = 0;
    var dragStartOffset = 0;
    var tapStartedComplete = false;

    var lineHeight = 31;
    var padding = 24;
    var fontSize = 20;

    function getViewportHeight() {
      return Math.max(lineHeight, h - padding * 2 - 44);
    }

    function getMaxScroll() {
      return Math.max(0, lines.length * lineHeight - getViewportHeight());
    }

    function clampScroll(value) {
      return Math.max(0, Math.min(getMaxScroll(), value));
    }

    Input.addDragRegion(tapId, x, y, w, h, function(posX, posY, phase) {
      if (!visible) return;
      if (phase === 'start') {
        tapStartedComplete = complete;
        if (!complete) tb.skip();
        dragStartY = posY;
        dragStartOffset = scrollOffset;
      } else if (phase === 'move') {
        scrollOffset = clampScroll(dragStartOffset + dragStartY - posY);
      } else if (phase === 'end') {
        scrollOffset = clampScroll(dragStartOffset + dragStartY - posY);
        if (Math.abs(posY - dragStartY) <= 10 && tapStartedComplete && onComplete) onComplete();
      }
    });

    var tb = {
      setText: function(newLines) {
        lines = [];
        lineSources = [];
        var sourceLines = newLines || [];
        var maxWidth = w - padding * 2;
        for (var i = 0; i < sourceLines.length; i++) {
          var wrapped = Renderer.wrapText(sourceLines[i], maxWidth, { fontSize: fontSize });
          for (var j = 0; j < wrapped.length; j++) {
            lines.push(wrapped[j]);
            lineSources.push(i);
          }
        }
        currentLine = 0;
        currentChar = 0;
        charTimer = 0;
        complete = false;
        visible = true;
        scrollOffset = 0;
      },

      update: function(dt) {
        if (!visible || complete || lines.length === 0) return;

        charTimer += dt;
        var charsToAdd = Math.floor(charTimer * CHARS_PER_SEC);
        if (charsToAdd > 0) {
          charTimer -= charsToAdd / CHARS_PER_SEC;
          currentChar += charsToAdd;

          while (currentLine < lines.length && currentChar >= lines[currentLine].length) {
            currentChar -= lines[currentLine].length;
            currentLine++;
          }

          if (currentLine >= lines.length) {
            currentLine = lines.length - 1;
            currentChar = lines[currentLine].length;
            complete = true;
          }
          scrollOffset = clampScroll((currentLine + 1) * lineHeight - getViewportHeight());
        }
      },

      render: function() {
        if (!visible || lines.length === 0) return;

        Renderer.drawRoundRect(x, y, w, h, 6, 'rgba(20,26,23,0.98)', Renderer.COLORS.panelBorder);
        Renderer.fillRect(x, y, 6, h, Renderer.COLORS.danger);

        var textX = x + padding;
        var textY = y + padding + fontSize;
        var endLine = complete ? lines.length - 1 : currentLine;
        var viewportHeight = getViewportHeight();
        var startLine = Math.floor(scrollOffset / lineHeight);
        var lineOffset = scrollOffset % lineHeight;
        var ctx = Renderer.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.rect(Renderer.s(textX), Renderer.s(y + padding), Renderer.s(w - padding * 2), Renderer.s(viewportHeight));
        ctx.clip();
        for (var i = startLine; i <= endLine && i < lines.length; i++) {
          var displayText;
          if (i < currentLine || complete) {
            displayText = lines[i];
          } else {
            displayText = lines[i].substring(0, currentChar);
          }

          var textColor = ((lineSources[i] || 0) % 2 === 0) ? Renderer.COLORS.grayLight : Renderer.COLORS.amber;

          Renderer.drawText(displayText, textX, textY - lineOffset + (i - startLine) * lineHeight, {
            fontSize: fontSize,
            color: textColor,
            align: 'left',
            baseline: 'alphabetic'
          });
        }

        if (!complete) {
          var blinkOn = (Date.now() % 800) < 400;
          if (blinkOn) {
            var cursorLine = currentLine;
            var partialText = lines[cursorLine].substring(0, currentChar);
            Renderer.drawText('▌', textX + Renderer.measureText(partialText, { fontSize: fontSize }), textY - lineOffset + (cursorLine - startLine) * lineHeight, {
              fontSize: fontSize,
              color: Renderer.COLORS.amber,
              align: 'left',
              baseline: 'alphabetic'
            });
          }
        }
        ctx.restore();

        if (complete) {
          var tapHint = (Date.now() % 1200) < 800;
          if (tapHint) {
            Renderer.drawText('▼ 点击继续', x + w - padding, y + h - 12, {
              fontSize: 18,
              color: Renderer.COLORS.grayMid,
              align: 'right',
              baseline: 'bottom'
            });
          }
        }
        var maxScroll = getMaxScroll();
        if (maxScroll > 0) {
          var trackHeight = viewportHeight;
          var thumbHeight = Math.max(58, trackHeight * viewportHeight / (lines.length * lineHeight));
          var thumbY = y + padding + scrollOffset / maxScroll * (trackHeight - thumbHeight);
          Renderer.drawRoundRect(x + w - 10, thumbY, 4, thumbHeight, 2, Renderer.COLORS.amber, null);
        }
      },

      skip: function() {
        if (lines.length === 0) return;
        currentLine = lines.length - 1;
        currentChar = lines[currentLine].length;
        complete = true;
        scrollOffset = 0;
      },

      isComplete: function() {
        return complete;
      },

      isVisible: function() {
        return visible;
      },

      hide: function() {
        visible = false;
      },

      destroy: function() {
        Input.removeTouchRegion(tapId);
        visible = false;
        lines = [];
      }
    };

    return tb;
  }
};

module.exports = TextBox;

};

__modules["js/core/avatar-loader.js"] = function(module, exports, require) {
var cache = {};

function buildPath(charId) {
  return 'images/characters/' + charId + '.png';
}

function load(charId) {
  if (!charId) return null;
  var key = String(charId);
  var record = cache[key];
  if (record) {
    if (record.status === 'loaded') return record.img;
    return null;
  }

  var img = tap.createImage();
  cache[key] = { status: 'loading', img: img };

  img.onload = function() {
    var r = cache[key];
    if (r) r.status = 'loaded';
  };
  img.onerror = function() {
    var r = cache[key];
    if (r) r.status = 'failed';
  };
  img.src = buildPath(key);
  return null;
}

function clear() {
  cache = {};
}

module.exports = {
  load: load,
  clear: clear
};

};

__modules["js/ui/list.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');

var List = {
  create: function(opts) {
    var x = opts.x || 0;
    var y = opts.y || 0;
    var w = opts.w || 600;
    var h = opts.h || 800;
    var itemHeight = opts.itemHeight || 100;
    var renderItem = opts.renderItem || function() {};
    var onItemTap = opts.onItemTap || null;

    var items = [];
    var scrollY = 0;
    var scrollTarget = 0;
    var touchStartY = 0;
    var touchStartScroll = 0;
    var isDragging = false;
    var velocity = 0;
    var lastTouchY = 0;
    var lastTouchTime = 0;

    var dragId = 'list_drag_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    var tapId = 'list_tap_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);

    var dragThreshold = 8;
    var wasDrag = false;

    Input.addDragRegion(dragId, x, y, w, h, function(touchX, touchY, phase) {
      if (phase === 'start') {
        touchStartY = touchY;
        touchStartScroll = scrollY;
        isDragging = true;
        wasDrag = false;
        velocity = 0;
        lastTouchY = touchY;
        lastTouchTime = Date.now();
      } else if (phase === 'move' && isDragging) {
        var dy = touchY - touchStartY;
        if (Math.abs(dy) > dragThreshold) {
          wasDrag = true;
        }
        scrollY = touchStartScroll - dy;
        scrollY = clampScroll(scrollY);

        var now = Date.now();
        var elapsed = now - lastTouchTime;
        if (elapsed > 0) {
          velocity = (lastTouchY - touchY) / (elapsed / 1000);
        }
        lastTouchY = touchY;
        lastTouchTime = now;
      } else if (phase === 'end') {
        isDragging = false;
        if (!wasDrag && onItemTap) {
          var localY = touchY - y + scrollY;
          var index = Math.floor(localY / itemHeight);
          if (index >= 0 && index < items.length) {
            onItemTap(items[index], index);
          }
        }
        scrollTarget = scrollY;
      }
    });

    function clampScroll(val) {
      var maxScroll = Math.max(0, items.length * itemHeight - h);
      if (val < 0) return 0;
      if (val > maxScroll) return maxScroll;
      return val;
    }

    var list = {
      setItems: function(newItems) {
        items = newItems || [];
        scrollY = 0;
        scrollTarget = 0;
        velocity = 0;
      },

      update: function(dt) {
        if (!isDragging && Math.abs(velocity) > 1) {
          scrollY += velocity * dt;
          velocity *= 0.92;
          scrollY = clampScroll(scrollY);
          if (Math.abs(velocity) < 1) velocity = 0;
        }
      },

      render: function() {
        Renderer.drawRoundRect(x, y, w, h, 4, 'rgba(0,0,0,0.3)', null);

        var ctx = Renderer.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.rect(Renderer.s(x), Renderer.s(y), Renderer.s(w), Renderer.s(h));
        ctx.clip();

        var startIdx = Math.floor(scrollY / itemHeight);
        var endIdx = Math.min(items.length - 1, Math.ceil((scrollY + h) / itemHeight));

        for (var i = startIdx; i <= endIdx; i++) {
          var itemY = y + i * itemHeight - scrollY;
          if (itemY + itemHeight < y || itemY > y + h) continue;
          renderItem(items[i], i, x, itemY, w, itemHeight);
        }

        ctx.restore();

        if (items.length * itemHeight > h) {
          var totalHeight = items.length * itemHeight;
          var barHeight = Math.max(30, (h / totalHeight) * h);
          var barY = y + (scrollY / totalHeight) * h;
          Renderer.fillRect(x + w - 4, barY, 4, barHeight, 'rgba(255,255,255,0.3)');
        }
      },

      getScrollY: function() {
        return scrollY;
      },

      scrollTo: function(val) {
        scrollY = clampScroll(val);
        velocity = 0;
      },

      destroy: function() {
        Input.removeTouchRegion(dragId);
        items = [];
      }
    };

    return list;
  }
};

module.exports = List;

};

__modules["js/ui/selection-panel.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var AvatarLoader = require('../core/avatar-loader');
var List = require('./list');

var state = {
  visible: false,
  title: '',
  allItems: [],
  items: [],
  selectedIds: [],
  multiple: false,
  minSelect: 1,
  maxSelect: 1,
  cardHeight: 210,
  showAvatar: false,
  confirmText: '确认',
  notice: '',
  noticeItemId: null,
  noticeTone: 'info',
  filterable: false,
  filterState: null,
  filterOptions: null,
  activeFilterKey: null,
  onConfirm: null,
  onCancel: null,
  regionIds: [],
  list: null
};

var PANEL_X = 24;
var PANEL_Y = 44;
var PANEL_W = 702;
var PANEL_H = 1246;
var CONTENT_Y = 148;
var CONTENT_H = 924;
var CONTENT_X = PANEL_X + 24;
var CONTENT_W = PANEL_W - 48;
var CARD_GAP = 16;
var FILTER_Y = 126;
var FILTER_H = 62;
var FILTER_GAP = 8;
var FILTER_W = (CONTENT_W - FILTER_GAP * 3) / 4;
var FILTERED_CONTENT_Y = 202;
var FILTERED_CONTENT_H = 870;

var FILTER_LABELS = {
  sort: '排序',
  rarity: '稀有度',
  specialty: '专精',
  status: '状态'
};

function getContentY() {
  return state.filterable ? FILTERED_CONTENT_Y : CONTENT_Y;
}

function getContentH() {
  return state.filterable ? FILTERED_CONTENT_H : CONTENT_H;
}

function addUniqueOption(options, value, label) {
  for (var i = 0; i < options.length; i++) {
    if (options[i].value === value) return;
  }
  options.push({ value: value, label: label });
}

function buildFilterOptions(items) {
  var options = {
    sort: [
      { value: 'default', label: '默认顺序' },
      { value: 'power_desc', label: '战力从高到低' },
      { value: 'star_desc', label: '星级从高到低' }
    ],
    rarity: [{ value: 'all', label: '全部稀有度' }],
    specialty: [{ value: 'all', label: '全部专精' }],
    status: [{ value: 'all', label: '全部状态' }]
  };
  for (var i = 0; i < items.length; i++) {
    var data = items[i].filterData;
    if (!data) continue;
    addUniqueOption(options.rarity, data.rarity || 'N', data.rarity || 'N');
    addUniqueOption(options.specialty, data.specialty || 'none', data.specialtyLabel || data.specialty || '无专精');
    addUniqueOption(options.status, data.status || 'idle', data.statusLabel || data.status || '空闲');
  }
  var rarityOrder = { N: 1, R: 2, SR: 3, SSR: 4 };
  options.rarity = [options.rarity[0]].concat(options.rarity.slice(1).sort(function (first, second) {
    return (rarityOrder[first.value] || 99) - (rarityOrder[second.value] || 99);
  }));
  options.specialty = [options.specialty[0]].concat(options.specialty.slice(1).sort(function (first, second) {
    return first.label.localeCompare(second.label);
  }));
  return options;
}

function getFilterOption(key, value) {
  var options = state.filterOptions && state.filterOptions[key] || [];
  for (var i = 0; i < options.length; i++) {
    if (options[i].value === value) return options[i];
  }
  return options[0] || { value: value, label: String(value || '') };
}

function applyFilters() {
  if (!state.filterable) {
    state.items = state.allItems.slice();
    return;
  }
  var filters = state.filterState;
  state.items = state.allItems.filter(function (item) {
    var data = item.filterData || {};
    if (filters.rarity !== 'all' && data.rarity !== filters.rarity) return false;
    if (filters.specialty !== 'all' && data.specialty !== filters.specialty) return false;
    if (filters.status !== 'all' && data.status !== filters.status) return false;
    return true;
  });
  if (filters.sort === 'default') return;
  var sortKey = filters.sort === 'star_desc' ? 'star' : 'power';
  state.items.sort(function (first, second) {
    var firstValue = first.filterData && first.filterData[sortKey] || 0;
    var secondValue = second.filterData && second.filterData[sortKey] || 0;
    if (firstValue !== secondValue) return secondValue - firstValue;
    return String(first.title || '').localeCompare(String(second.title || ''));
  });
}

function contains(values, value) {
  return values.indexOf(value) !== -1;
}

function clearRegions() {
  for (var i = 0; i < state.regionIds.length; i++) {
    Input.removeTouchRegion(state.regionIds[i]);
  }
  Input.removeTouchRegion('dialog_overlay');
  state.regionIds = [];
}

function addRegion(id, x, y, w, h, callback) {
  state.regionIds.push(id);
  Input.addTouchRegion(id, x, y, w, h, callback);
}

function toggleItem(item) {
  if (item.disabled) {
    state.notice = item.disabledReason || '当前不可选择';
    state.noticeItemId = item.id;
    state.noticeTone = 'danger';
    return;
  }
  var index = state.selectedIds.indexOf(item.id);
  if (!state.multiple) {
    state.selectedIds = [item.id];
    state.notice = '';
    state.noticeItemId = null;
    return;
  }
  if (index !== -1) {
    state.selectedIds.splice(index, 1);
    state.notice = '';
    state.noticeItemId = null;
    return;
  }
  if (state.selectedIds.length >= state.maxSelect) {
    state.notice = '最多选择' + state.maxSelect + '项';
    state.noticeItemId = item.id;
    state.noticeTone = 'danger';
    return;
  }
  state.selectedIds.push(item.id);
  state.notice = '';
  state.noticeItemId = null;
}

function cancelSelection() {
  var callback = state.onCancel;
  SelectionPanel.hide();
  if (callback) callback();
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, cancelSelection);
  addRegion('dialog_btn_select_close', PANEL_X + PANEL_W - 74, PANEL_Y + 14, 56, 56, cancelSelection);
  addRegion('dialog_btn_select_cancel', 390, 1188, 140, 64, function () {
    cancelSelection();
  });
  addRegion('dialog_btn_select_confirm', 546, 1188, 156, 64, function () {
    if (state.selectedIds.length < state.minSelect) {
      state.notice = '请至少选择' + state.minSelect + '项';
      state.noticeItemId = null;
      state.noticeTone = 'danger';
      return;
    }
    var selected = [];
    for (var i = 0; i < state.allItems.length; i++) {
      if (contains(state.selectedIds, state.allItems[i].id)) selected.push(state.allItems[i]);
    }
    var callback = state.onConfirm;
    SelectionPanel.hide();
    if (callback) callback(selected);
  });
  if (state.filterable) {
    var filterKeys = ['sort', 'rarity', 'specialty', 'status'];
    function addFilterButton(key, index) {
      addRegion('dialog_btn_select_filter_' + key,
        CONTENT_X + index * (FILTER_W + FILTER_GAP), FILTER_Y, FILTER_W, FILTER_H, function () {
          state.activeFilterKey = state.activeFilterKey === key ? null : key;
          if (state.list) state.list.destroy();
          state.list = null;
          registerRegions();
          if (!state.activeFilterKey) createScrollList();
        });
    }
    for (var f = 0; f < filterKeys.length; f++) addFilterButton(filterKeys[f], f);
    if (state.activeFilterKey) {
      var activeOptions = state.filterOptions[state.activeFilterKey] || [];
      var popup = getFilterPopupRect(activeOptions.length);
      function addFilterOption(option, optionIndex) {
        addRegion('dialog_btn_select_filter_option_' + optionIndex,
          popup.x + 8, popup.y + 48 + optionIndex * 58, popup.w - 16, 54, function () {
            state.filterState[state.activeFilterKey] = option.value;
            state.activeFilterKey = null;
            applyFilters();
            if (state.list) state.list.destroy();
            state.list = null;
            registerRegions();
            createScrollList();
          });
      }
      for (var o = 0; o < activeOptions.length; o++) addFilterOption(activeOptions[o], o);
      addRegion('dialog_btn_select_filter_popup', popup.x, popup.y, popup.w, popup.h, function () {});
      addRegion('dialog_btn_select_filter_dismiss', PANEL_X, FILTERED_CONTENT_Y, PANEL_W, FILTERED_CONTENT_H, function () {
        state.activeFilterKey = null;
        registerRegions();
        createScrollList();
      });
    }
  }
  // Register the panel blocker last so actionable controls receive taps first.
  addRegion('dialog_btn_select_panel', PANEL_X, PANEL_Y, PANEL_W, PANEL_H, function () {});
}

function getFilterPopupRect(optionCount) {
  var keyIndex = ['sort', 'rarity', 'specialty', 'status'].indexOf(state.activeFilterKey);
  var width = 360;
  var x = CONTENT_X + Math.max(0, keyIndex) * (FILTER_W + FILTER_GAP);
  x = Math.min(x, PANEL_X + PANEL_W - width - 18);
  return { x: x, y: FILTERED_CONTENT_Y, w: width, h: 58 + optionCount * 58 };
}

function drawImageCover(image, x, y, w, h, radius) {
  if (!image || !image.width || !image.height || !Renderer.ctx) return false;
  var sourceRatio = image.width / image.height;
  var targetRatio = w / h;
  var sx = 0;
  var sy = 0;
  var sw = image.width;
  var sh = image.height;
  if (sourceRatio > targetRatio) {
    sw = image.height * targetRatio;
    sx = (image.width - sw) / 2;
  } else {
    sh = image.width / targetRatio;
    sy = (image.height - sh) / 2;
  }

  var ctx = Renderer.ctx;
  var dx = Renderer.s(x);
  var dy = Renderer.s(y);
  var dw = Renderer.s(w);
  var dh = Renderer.s(h);
  var dr = Renderer.s(radius || 0);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dx + dr, dy);
  ctx.lineTo(dx + dw - dr, dy);
  ctx.arcTo(dx + dw, dy, dx + dw, dy + dr, dr);
  ctx.lineTo(dx + dw, dy + dh - dr);
  ctx.arcTo(dx + dw, dy + dh, dx + dw - dr, dy + dh, dr);
  ctx.lineTo(dx + dr, dy + dh);
  ctx.arcTo(dx, dy + dh, dx, dy + dh - dr, dr);
  ctx.lineTo(dx, dy + dr);
  ctx.arcTo(dx, dy, dx + dr, dy, dr);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

function drawButton(x, y, w, h, text, color, enabled) {
  Renderer.drawRoundRect(x, y, w, h, 8, enabled ? color : Renderer.COLORS.grayDark, null);
  Renderer.drawText(text, x + w / 2, y + h / 2, {
    fontSize: 23,
    color: enabled ? Renderer.COLORS.white : Renderer.COLORS.grayMid,
    align: 'center',
    baseline: 'middle',
    bold: true,
    maxWidth: w - 16
  });
}

function drawFilters() {
  var keys = ['sort', 'rarity', 'specialty', 'status'];
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var value = state.filterState[key];
    var active = value !== (key === 'sort' ? 'default' : 'all');
    var x = CONTENT_X + i * (FILTER_W + FILTER_GAP);
    Renderer.drawRoundRect(x, FILTER_Y, FILTER_W, FILTER_H, 6,
      active ? 'rgba(72,91,66,0.92)' : Renderer.COLORS.surfaceRaised,
      state.activeFilterKey === key ? Renderer.COLORS.amber : (active ? Renderer.COLORS.success : 'rgba(174,157,111,0.28)'));
    Renderer.drawText(FILTER_LABELS[key], x + 12, FILTER_Y + 9, {
      fontSize: 13, color: Renderer.COLORS.grayMid, bold: true, maxWidth: FILTER_W - 24
    });
    Renderer.drawText(getFilterOption(key, value).label + ' ▾', x + 12, FILTER_Y + 32, {
      fontSize: 16, color: active ? Renderer.COLORS.white : Renderer.COLORS.grayLight,
      bold: active, maxWidth: FILTER_W - 24
    });
  }
  Renderer.drawText('显示 ' + state.items.length + '/' + state.allItems.length + ' 人', CONTENT_X, FILTERED_CONTENT_Y - 5, {
    fontSize: 13, color: state.items.length ? Renderer.COLORS.grayMid : Renderer.COLORS.danger
  });
}

function drawFilterPopup() {
  var options = state.filterOptions[state.activeFilterKey] || [];
  var currentValue = state.filterState[state.activeFilterKey];
  var popup = getFilterPopupRect(options.length);
  Renderer.drawRoundRect(popup.x, popup.y, popup.w, popup.h, 7, 'rgba(16,21,19,0.99)', Renderer.COLORS.amber);
  Renderer.drawText(FILTER_LABELS[state.activeFilterKey] + '筛选', popup.x + 18, popup.y + 15, {
    fontSize: 18, color: Renderer.COLORS.white, bold: true
  });
  for (var i = 0; i < options.length; i++) {
    var y = popup.y + 48 + i * 58;
    var selected = options[i].value === currentValue;
    Renderer.drawRoundRect(popup.x + 8, y, popup.w - 16, 54, 5,
      selected ? 'rgba(72,91,66,0.95)' : Renderer.COLORS.surfaceRaised,
      selected ? Renderer.COLORS.success : 'rgba(174,157,111,0.18)');
    Renderer.drawText(options[i].label, popup.x + 24, y + 27, {
      fontSize: 18, color: Renderer.COLORS.white, baseline: 'middle', bold: selected,
      maxWidth: popup.w - 76
    });
    if (selected) Renderer.drawText('✓', popup.x + popup.w - 36, y + 27, {
      fontSize: 20, color: Renderer.COLORS.success, align: 'center', baseline: 'middle', bold: true
    });
  }
}

function measureText(text, fontSize, bold) {
  if (!Renderer.ctx || !text) return 0;
  var ctx = Renderer.ctx;
  ctx.save();
  ctx.font = (bold ? 'bold ' : '') + Renderer.s(fontSize) + 'px sans-serif';
  var width = ctx.measureText(text).width / Renderer.scale;
  ctx.restore();
  return width;
}

function drawCard(item, rect) {
  var selected = contains(state.selectedIds, item.id);
  var alerted = state.noticeItemId === item.id;
  var warning = !!item.warning;
  var bg = item.disabled
    ? (alerted ? 'rgba(92,37,31,0.94)' : 'rgba(34,30,27,0.96)')
    : (selected ? 'rgba(82,108,79,0.4)' : 'rgba(31,38,35,0.98)');
  var border = item.disabled
    ? (alerted || warning ? Renderer.COLORS.danger : Renderer.COLORS.grayDark)
    : (selected ? Renderer.COLORS.success : 'rgba(174,157,111,0.34)');
  Renderer.drawRoundRect(rect.x, rect.y, rect.w, rect.h, 8, bg, border);
  Renderer.fillRect(rect.x, rect.y, 5, rect.h,
    selected ? Renderer.COLORS.success : (warning ? Renderer.COLORS.danger : (item.badgeColor || Renderer.COLORS.grayDark)));

  var contentX = rect.x + 16;
  var contentW = rect.w - 32;
  if (state.showAvatar && item.avatarId) {
    var avatarW = 138;
    var avatarH = rect.h - 24;
    var avatarX = rect.x + 14;
    var avatarY = rect.y + 12;
    var avatar = AvatarLoader.load(item.avatarId);
    if (!drawImageCover(avatar, avatarX, avatarY, avatarW, avatarH, 6)) {
      Renderer.drawRoundRect(avatarX, avatarY, avatarW, avatarH, 6, Renderer.COLORS.bgDeep, item.badgeColor || Renderer.COLORS.grayDark);
    }
    contentX = avatarX + avatarW + 18;
    contentW = rect.x + rect.w - contentX - 16;
  }

  if (item.badge) {
    Renderer.drawRoundRect(rect.x + rect.w - 92, rect.y + 14, 44, 34, 5, item.badgeColor || Renderer.COLORS.grayDark, null);
    Renderer.drawText(item.badge, rect.x + rect.w - 70, rect.y + 31, {
      fontSize: 18, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true,
      maxWidth: 38
    });
  }

  var accessoryWidth = item.titleAccessory ? measureText(item.titleAccessory, 19, true) + 12 : 0;
  var titleWidth = contentW - (item.badge ? 98 : 46) - accessoryWidth;
  Renderer.drawText(item.title || '', contentX, rect.y + 18, {
    fontSize: 23, color: item.disabled && !alerted ? Renderer.COLORS.grayLight : Renderer.COLORS.white,
    bold: true, maxWidth: titleWidth
  });
  if (item.titleAccessory) {
    var naturalTitleWidth = Math.min(titleWidth, measureText(item.title || '', 23, true));
    Renderer.drawText(item.titleAccessory, contentX + naturalTitleWidth + 10, rect.y + 21, {
      fontSize: 19,
      color: item.titleAccessoryColor || Renderer.COLORS.amber,
      bold: true,
      maxWidth: accessoryWidth
    });
  }
  Renderer.drawRoundRect(rect.x + rect.w - 38, rect.y + 18, 22, 22, 3,
    selected ? Renderer.COLORS.success : null,
    selected ? null : (warning ? Renderer.COLORS.danger : Renderer.COLORS.grayMid));
  if (selected) {
    Renderer.drawLine([
      { x: rect.x + rect.w - 33, y: rect.y + 29 },
      { x: rect.x + rect.w - 28, y: rect.y + 34 },
      { x: rect.x + rect.w - 20, y: rect.y + 24 }
    ], Renderer.COLORS.white, 3);
  } else if (warning) {
    Renderer.drawText('!', rect.x + rect.w - 27, rect.y + 29, {
      fontSize: 18, color: Renderer.COLORS.danger, align: 'center', baseline: 'middle', bold: true
    });
  }

  if (item.subtitle) {
    Renderer.drawText(item.subtitle, contentX, rect.y + 57, {
      fontSize: 19, color: warning ? Renderer.COLORS.danger : (item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.amber),
      bold: warning, maxWidth: contentW
    });
  }
  var lines = item.lines || [];
  var lineY = rect.y + 91;
  var lineHeight = 30;
  var maxLines = Math.floor((rect.h - 102) / lineHeight);
  for (var i = 0; i < Math.min(lines.length, maxLines); i++) {
    Renderer.drawText(lines[i], contentX, lineY + i * lineHeight, {
      fontSize: 18,
      color: item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.grayLight,
      maxWidth: contentW
    });
  }
}

function createScrollList() {
  if (state.list) state.list.destroy();
  state.list = List.create({
    x: CONTENT_X,
    y: getContentY(),
    w: CONTENT_W,
    h: getContentH(),
    itemHeight: state.cardHeight + CARD_GAP,
    renderItem: function (item, index, x, y, w) {
      drawCard(item, { x: x, y: y + 2, w: w - 10, h: state.cardHeight });
    },
    onItemTap: function (item) {
      toggleItem(item);
    }
  });
  state.list.setItems(state.items);
}

var SelectionPanel = {
  show: function (opts) {
    SelectionPanel.hide();
    state.visible = true;
    state.title = opts.title || '选择';
    state.allItems = opts.items || [];
    state.filterable = opts.filterable === undefined
      ? state.allItems.some(function (item) { return !!item.filterData; })
      : !!opts.filterable;
    state.filterState = { sort: 'default', rarity: 'all', specialty: 'all', status: 'all' };
    state.filterOptions = buildFilterOptions(state.allItems);
    state.activeFilterKey = null;
    applyFilters();
    state.selectedIds = (opts.selectedIds || []).slice();
    state.multiple = !!opts.multiple;
    state.minSelect = opts.minSelect === undefined ? 1 : opts.minSelect;
    state.maxSelect = opts.maxSelect || (state.multiple ? state.items.length : 1);
    state.showAvatar = opts.showAvatar === undefined
      ? state.items.some(function (item) { return !!item.avatarId; })
      : !!opts.showAvatar;
    state.cardHeight = opts.cardHeight || (state.showAvatar ? 238 : 210);
    state.confirmText = opts.confirmText || '确认';
    state.notice = opts.notice || '';
    state.noticeItemId = null;
    state.noticeTone = opts.noticeTone || 'info';
    state.onConfirm = opts.onConfirm || null;
    state.onCancel = opts.onCancel || null;
    registerRegions();
    createScrollList();
  },

  hide: function () {
    if (state.list) state.list.destroy();
    state.list = null;
    clearRegions();
    state.visible = false;
    state.activeFilterKey = null;
  },

  update: function (dt) {
    if (state.visible && state.list) state.list.update(dt || 0);
  },

  render: function () {
    if (!state.visible) return;
    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.72)');
    Renderer.drawPanel(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, {
      bg: 'rgba(20,26,23,0.99)', border: Renderer.COLORS.panelBorder, radius: 6
    });
    Renderer.fillRect(PANEL_X, PANEL_Y, 6, PANEL_H, Renderer.COLORS.danger);
    Renderer.drawText('TACTICAL SELECTION', PANEL_X + 26, PANEL_Y + 16, {
      fontSize: 13, color: Renderer.COLORS.amber, bold: true
    });
    Renderer.drawText(state.title, PANEL_X + 26, PANEL_Y + 40, {
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: 430
    });
    var maxText = state.multiple ? '/' + state.maxSelect : '';
    Renderer.drawText('已选 ' + state.selectedIds.length + maxText, PANEL_X + PANEL_W - 98, PANEL_Y + 53, {
      fontSize: 20, color: Renderer.COLORS.grayLight, align: 'right'
    });
    var closeX = PANEL_X + PANEL_W - 74;
    var closeY = PANEL_Y + 14;
    Renderer.drawRoundRect(closeX, closeY, 56, 56, 6, Renderer.COLORS.surfaceRaised, 'rgba(174,157,111,0.34)');
    Renderer.drawLine([{ x: closeX + 17, y: closeY + 17 }, { x: closeX + 39, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);
    Renderer.drawLine([{ x: closeX + 39, y: closeY + 17 }, { x: closeX + 17, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);

    if (state.filterable) {
      drawFilters();
    }

    if (state.items.length === 0) {
      Renderer.drawText('没有符合条件的选项', Renderer.designWidth / 2, 560, {
        fontSize: 24, color: Renderer.COLORS.grayMid, align: 'center'
      });
    } else if (state.list) {
      state.list.render();
    }

    if (state.activeFilterKey) drawFilterPopup();

    if (state.notice) {
      var noticeDanger = state.noticeTone === 'danger';
      var noticeX = PANEL_X + 24;
      var noticeY = 1092;
      var noticeW = PANEL_W - 48;
      Renderer.drawRoundRect(noticeX, noticeY, noticeW, 72, 6,
        noticeDanger ? 'rgba(116,43,34,0.96)' : 'rgba(75,67,42,0.96)',
        noticeDanger ? Renderer.COLORS.danger : Renderer.COLORS.amber);
      Renderer.fillRect(noticeX, noticeY, 6, 72, noticeDanger ? Renderer.COLORS.danger : Renderer.COLORS.amber);
      Renderer.drawText(noticeDanger ? '!' : 'i', noticeX + 30, noticeY + 36, {
        fontSize: 26, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
      Renderer.drawText(state.notice, noticeX + 54, noticeY + 23, {
        fontSize: 19, color: Renderer.COLORS.white, bold: noticeDanger, maxWidth: noticeW - 72
      });
    }
    drawButton(390, 1188, 140, 64, '取消', Renderer.COLORS.surfaceRaised, true);
    drawButton(546, 1188, 156, 64, state.confirmText, Renderer.COLORS.danger, true);
  },

  isVisible: function () {
    return state.visible;
  }
};

module.exports = SelectionPanel;

};

__modules["js/ui/upgrade-panel.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');

var state = {
  visible: false,
  title: '',
  currentLevel: 0,
  nextLevel: 0,
  materials: [],
  effects: [],
  canUpgrade: false,
  salvageRemaining: 0,
  onUpgrade: null,
  onSalvage: null,
  onAutoSalvage: null,
  onSources: null,
  onClose: null,
  regionIds: []
};

function addRegion(id, x, y, w, h, callback) {
  state.regionIds.push(id);
  Input.addTouchRegion(id, x, y, w, h, callback);
}

function clearRegions() {
  for (var i = 0; i < state.regionIds.length; i++) Input.removeTouchRegion(state.regionIds[i]);
  Input.removeTouchRegion('dialog_overlay');
  state.regionIds = [];
}

function finish(callback) {
  UpgradePanel.hide();
  if (callback) callback();
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, function () {});
  if (state.canUpgrade) {
    addRegion('dialog_btn_upgrade_action', 48, 1166, 316, 68, function () { finish(state.onUpgrade); });
  } else {
    addRegion('dialog_btn_upgrade_salvage', 48, 1126, 316, 60, function () { finish(state.onSalvage); });
    addRegion('dialog_btn_upgrade_auto_salvage', 386, 1126, 316, 60, function () { finish(state.onAutoSalvage); });
    addRegion('dialog_btn_upgrade_sources', 48, 1200, 316, 60, function () { finish(state.onSources); });
    addRegion('dialog_btn_upgrade_close', 386, 1200, 316, 60, function () { finish(state.onClose); });
    return;
  }
  addRegion('dialog_btn_upgrade_sources', 386, 1166, 148, 68, function () { finish(state.onSources); });
  addRegion('dialog_btn_upgrade_close', 552, 1166, 150, 68, function () { finish(state.onClose); });
}

function drawButton(x, y, w, h, text, color) {
  Renderer.drawRoundRect(x, y, w, h, 8, color, null);
  Renderer.drawText(text, x + w / 2, y + h / 2, {
    fontSize: 22, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true,
    maxWidth: w - 18
  });
}

function drawProgressBar(x, y, w, progress) {
  Renderer.drawRoundRect(x, y, w, 10, 5, Renderer.COLORS.grayDark, null);
  if (progress > 0) {
    Renderer.drawRoundRect(x, y, Math.max(10, w * Math.min(1, progress)), 10, 5,
      progress >= 1 ? Renderer.COLORS.success : Renderer.COLORS.amber, null);
  }
}

var UpgradePanel = {
  show: function (opts) {
    UpgradePanel.hide();
    state.visible = true;
    state.title = opts.title || '建筑升级';
    state.currentLevel = opts.currentLevel || 0;
    state.nextLevel = opts.nextLevel || state.currentLevel + 1;
    state.materials = opts.materials || [];
    state.effects = opts.effects || [];
    state.canUpgrade = !!opts.canUpgrade;
    state.salvageRemaining = opts.salvageRemaining || 0;
    state.onUpgrade = opts.onUpgrade || null;
    state.onSalvage = opts.onSalvage || null;
    state.onAutoSalvage = opts.onAutoSalvage || null;
    state.onSources = opts.onSources || null;
    state.onClose = opts.onClose || null;
    registerRegions();
  },

  hide: function () {
    clearRegions();
    state.visible = false;
  },

  render: function () {
    if (!state.visible) return;
    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.74)');
    Renderer.drawPanel(24, 44, 702, 1246, {
      bg: 'rgba(20,26,23,0.99)', border: Renderer.COLORS.panelBorder, radius: 6
    });
    Renderer.fillRect(24, 44, 6, 1246, Renderer.COLORS.danger);
    Renderer.drawText('FACILITY UPGRADE', 48, 62, {
      fontSize: 13, color: Renderer.COLORS.amber, bold: true
    });
    Renderer.drawText(state.title, 48, 85, {
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: 630
    });

    Renderer.drawRoundRect(48, 132, 654, 122, 6, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.34)');
    Renderer.drawText('Lv.' + state.currentLevel, 190, 188, {
      fontSize: 38, color: Renderer.COLORS.grayLight, align: 'center', baseline: 'middle', bold: true
    });
    Renderer.drawText('→', 375, 188, {
      fontSize: 40, color: Renderer.COLORS.amber, align: 'center', baseline: 'middle', bold: true
    });
    Renderer.drawText('Lv.' + state.nextLevel, 560, 188, {
      fontSize: 38, color: Renderer.COLORS.success, align: 'center', baseline: 'middle', bold: true
    });

    Renderer.drawText('升级材料', 48, 286, {
      fontSize: 23, color: Renderer.COLORS.white, bold: true
    });
    var materialY = 326;
    for (var i = 0; i < state.materials.length; i++) {
      var material = state.materials[i];
      var ready = material.owned >= material.required;
      Renderer.drawRoundRect(48, materialY, 654, 86, 8,
        ready ? 'rgba(82,108,79,0.3)' : 'rgba(31,38,35,0.98)',
        ready ? Renderer.COLORS.success : 'rgba(174,157,111,0.34)');
      Renderer.drawText(material.name, 68, materialY + 17, {
        fontSize: 21, color: Renderer.COLORS.white, bold: true
      });
      Renderer.drawText(material.owned + '/' + material.required, 682, materialY + 17, {
        fontSize: 21, color: ready ? Renderer.COLORS.success : Renderer.COLORS.amber, align: 'right', bold: true
      });
      drawProgressBar(68, materialY + 60, 614, material.required > 0 ? material.owned / material.required : 1);
      materialY += 102;
    }

    var effectsTitleY = materialY + 10;
    Renderer.drawText('升级效果', 48, effectsTitleY, {
      fontSize: 23, color: Renderer.COLORS.white, bold: true
    });
    var effectY = effectsTitleY + 40;
    for (var e = 0; e < state.effects.length; e++) {
      var effect = state.effects[e];
      Renderer.drawRoundRect(48, effectY, 654, 92, 6, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.34)');
      Renderer.drawText(effect.label, 68, effectY + 20, {
        fontSize: 21, color: Renderer.COLORS.grayLight, maxWidth: 220
      });
      Renderer.drawText(effect.current, 370, effectY + 46, {
        fontSize: 25, color: Renderer.COLORS.grayLight, align: 'right', baseline: 'middle', bold: true,
        maxWidth: 130
      });
      Renderer.drawText('→', 410, effectY + 46, {
        fontSize: 27, color: Renderer.COLORS.amber, align: 'center', baseline: 'middle'
      });
      Renderer.drawText(effect.next, 450, effectY + 46, {
        fontSize: 25, color: Renderer.COLORS.success, baseline: 'middle', bold: true, maxWidth: 220
      });
      effectY += 108;
    }

    if (!state.canUpgrade) {
      Renderer.drawText('今日营地回收剩余 ' + state.salvageRemaining + ' 次 · 每次消耗1食物', 48, 1088, {
        fontSize: 19, color: Renderer.COLORS.grayLight
      });
      drawButton(48, 1126, 316, 60, '选择回收', Renderer.COLORS.surfaceRaised);
      drawButton(386, 1126, 316, 60, '一键回收', Renderer.COLORS.militaryGreen);
      drawButton(48, 1200, 316, 60, '材料来源', Renderer.COLORS.surfaceRaised);
      drawButton(386, 1200, 316, 60, '关闭', Renderer.COLORS.grayDark);
    } else {
      drawButton(48, 1166, 316, 68, '立即升级', Renderer.COLORS.danger);
      drawButton(386, 1166, 148, 68, '材料来源', Renderer.COLORS.surfaceRaised);
      drawButton(552, 1166, 150, 68, '关闭', Renderer.COLORS.grayDark);
    }
  },

  isVisible: function () {
    return state.visible;
  }
};

module.exports = UpgradePanel;

};

__modules["js/ui/supply-panel.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');

var state = {
  visible: false,
  title: '',
  subtitle: '',
  resources: [],
  values: {},
  getRisk: null,
  onConfirm: null,
  onCancel: null,
  regionIds: []
};

var PANEL_X = 24;
var PANEL_Y = 64;
var PANEL_W = 702;
var PANEL_H = 1206;
var SLIDER_X = 120;
var SLIDER_W = 510;
var SLIDER_START_Y = 332;
var SLIDER_ROW_H = 188;

function clearRegions() {
  for (var i = 0; i < state.regionIds.length; i++) Input.removeTouchRegion(state.regionIds[i]);
  Input.removeTouchRegion('dialog_overlay');
  state.regionIds = [];
}

function addRegion(id, x, y, w, h, callback, drag) {
  state.regionIds.push(id);
  if (drag) Input.addDragRegion(id, x, y, w, h, callback);
  else Input.addTouchRegion(id, x, y, w, h, callback);
}

function cancel() {
  var callback = state.onCancel;
  SupplyPanel.hide();
  if (callback) callback();
}

function setSliderValue(resource, touchX) {
  var ratio = Math.max(0, Math.min(1, (touchX - SLIDER_X) / SLIDER_W));
  state.values[resource.key] = Math.round(ratio * resource.max);
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, cancel);

  addRegion('dialog_btn_supply_close', PANEL_X + PANEL_W - 74, PANEL_Y + 14, 56, 56, cancel);
  addRegion('dialog_btn_supply_cancel', 386, 1172, 142, 66, cancel);
  addRegion('dialog_btn_supply_confirm', 546, 1172, 156, 66, function () {
    var callback = state.onConfirm;
    var values = {};
    var keys = Object.keys(state.values);
    for (var i = 0; i < keys.length; i++) values[keys[i]] = state.values[keys[i]];
    SupplyPanel.hide();
    if (callback) callback(values);
  });

  for (var i = 0; i < state.resources.length; i++) {
    (function (resource, index) {
      var trackY = SLIDER_START_Y + index * SLIDER_ROW_H + 106;
      addRegion('dialog_supply_slider_' + resource.key, SLIDER_X - 16, trackY - 34, SLIDER_W + 32, 68,
        function (x) { setSliderValue(resource, x); }, true);
      addRegion('dialog_btn_supply_minus_' + resource.key, 48, trackY - 26, 52, 52, function () {
        state.values[resource.key] = Math.max(0, state.values[resource.key] - 1);
      });
      addRegion('dialog_btn_supply_plus_' + resource.key, 650, trackY - 26, 52, 52, function () {
        state.values[resource.key] = Math.min(resource.max, state.values[resource.key] + 1);
      });
    })(state.resources[i], i);
  }

  addRegion('dialog_btn_supply_panel', PANEL_X, PANEL_Y, PANEL_W, PANEL_H, function () {});
}

function drawButton(x, y, w, h, text, color) {
  Renderer.drawRoundRect(x, y, w, h, 7, color, null);
  Renderer.drawText(text, x + w / 2, y + h / 2, {
    fontSize: 23, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true,
    maxWidth: w - 18
  });
}

function drawSlider(resource, index) {
  var rowY = SLIDER_START_Y + index * SLIDER_ROW_H;
  var value = state.values[resource.key] || 0;
  var ratio = resource.max > 0 ? value / resource.max : 0;
  var recommendedRatio = resource.max > 0 ? Math.min(1, resource.recommended / resource.max) : 0;

  Renderer.drawRoundRect(48, rowY, 654, 166, 7, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.34)');
  Renderer.drawText(resource.label, 70, rowY + 22, {
    fontSize: 24, color: Renderer.COLORS.white, bold: true
  });
  Renderer.drawText(value + ' / ' + resource.owned, 680, rowY + 22, {
    fontSize: 24, color: value >= resource.recommended ? Renderer.COLORS.success : Renderer.COLORS.amber,
    align: 'right', bold: true
  });
  Renderer.drawText('建议 ' + resource.recommended + ' · 库存 ' + resource.owned, 70, rowY + 61, {
    fontSize: 18, color: Renderer.COLORS.grayLight
  });

  var trackY = rowY + 106;
  Renderer.drawRoundRect(SLIDER_X, trackY - 8, SLIDER_W, 16, 8, Renderer.COLORS.grayDark, null);
  if (ratio > 0) {
    Renderer.drawRoundRect(SLIDER_X, trackY - 8, Math.max(16, SLIDER_W * ratio), 16, 8,
      resource.color || Renderer.COLORS.militaryGreen, null);
  }
  if (resource.recommended > 0 && resource.recommended <= resource.max) {
    var markerX = SLIDER_X + SLIDER_W * recommendedRatio;
    Renderer.fillRect(markerX - 2, trackY - 22, 4, 44, Renderer.COLORS.amber);
  }
  var knobX = SLIDER_X + SLIDER_W * ratio;
  Renderer.drawRoundRect(knobX - 17, trackY - 17, 34, 34, 17, Renderer.COLORS.white,
    resource.color || Renderer.COLORS.militaryGreen);
  Renderer.drawText('-', 74, trackY, {
    fontSize: 30, color: Renderer.COLORS.grayLight, align: 'center', baseline: 'middle', bold: true
  });
  Renderer.drawText('+', 676, trackY, {
    fontSize: 28, color: Renderer.COLORS.grayLight, align: 'center', baseline: 'middle', bold: true
  });
}

var SupplyPanel = {
  show: function (opts) {
    SupplyPanel.hide();
    state.visible = true;
    state.title = opts.title || '任务补给';
    state.subtitle = opts.subtitle || '';
    state.resources = opts.resources || [];
    state.values = {};
    for (var i = 0; i < state.resources.length; i++) {
      var resource = state.resources[i];
      resource.max = Math.max(0, resource.max || 0);
      resource.owned = Math.max(0, resource.owned || 0);
      resource.recommended = Math.max(0, resource.recommended || 0);
      state.values[resource.key] = Math.max(0, Math.min(resource.max,
        typeof resource.value === 'number' ? resource.value : resource.recommended));
    }
    state.getRisk = opts.getRisk || null;
    state.onConfirm = opts.onConfirm || null;
    state.onCancel = opts.onCancel || null;
    registerRegions();
  },

  hide: function () {
    clearRegions();
    state.visible = false;
  },

  render: function () {
    if (!state.visible) return;
    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.74)');
    Renderer.drawPanel(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, {
      bg: 'rgba(20,26,23,0.99)', border: Renderer.COLORS.panelBorder, radius: 7
    });
    Renderer.fillRect(PANEL_X, PANEL_Y, 6, PANEL_H, Renderer.COLORS.danger);
    Renderer.drawText('EXPEDITION LOADOUT', 48, PANEL_Y + 17, {
      fontSize: 13, color: Renderer.COLORS.amber, bold: true
    });
    Renderer.drawText(state.title, 48, PANEL_Y + 43, {
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: 520
    });
    var closeX = PANEL_X + PANEL_W - 74;
    var closeY = PANEL_Y + 14;
    Renderer.drawRoundRect(closeX, closeY, 56, 56, 6, Renderer.COLORS.surfaceRaised, 'rgba(174,157,111,0.34)');
    Renderer.drawLine([{ x: closeX + 17, y: closeY + 17 }, { x: closeX + 39, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);
    Renderer.drawLine([{ x: closeX + 39, y: closeY + 17 }, { x: closeX + 17, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);

    Renderer.drawRoundRect(48, 152, 654, 142, 7, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.34)');
    Renderer.drawText(state.subtitle, 70, 176, {
      fontSize: 22, color: Renderer.COLORS.white, bold: true, maxWidth: 610
    });
    Renderer.drawText('任务途中按日结算基础补给。', 70, 220, {
      fontSize: 18, color: Renderer.COLORS.grayLight, maxWidth: 610
    });
    Renderer.drawText('突发事件可能额外消耗口粮或医疗包。', 70, 252, {
      fontSize: 18, color: Renderer.COLORS.amber, maxWidth: 610
    });

    for (var i = 0; i < state.resources.length; i++) drawSlider(state.resources[i], i);

    var risk = state.getRisk ? state.getRisk(state.values) : null;
    var riskY = 724;
    var riskColor = risk && risk.color || Renderer.COLORS.amber;
    Renderer.drawRoundRect(48, riskY, 654, 342, 7, 'rgba(31,38,35,0.98)', riskColor);
    Renderer.drawText('途中风险 · ' + (risk && risk.level || '待评估'), 70, riskY + 24, {
      fontSize: 24, color: riskColor, bold: true
    });
    var lines = risk && risk.lines || [];
    for (var r = 0; r < lines.length; r++) {
      Renderer.drawText(lines[r], 70, riskY + 72 + r * 42, {
        fontSize: 19, color: r === 0 ? Renderer.COLORS.white : Renderer.COLORS.grayLight,
        maxWidth: 610
      });
    }

    drawButton(386, 1172, 142, 66, '取消', Renderer.COLORS.surfaceRaised);
    drawButton(546, 1172, 156, 66, '确认派遣', Renderer.COLORS.danger);
  },

  isVisible: function () {
    return state.visible;
  }
};

module.exports = SupplyPanel;

};

__modules["js/ui/inventory-panel.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var List = require('./list');

var state = {
  visible: false,
  tab: 'materials',
  materials: [],
  equipment: [],
  summary: {},
  list: null,
  regionIds: [],
  onClose: null
};

var PANEL_X = 24;
var PANEL_Y = 44;
var PANEL_W = 702;
var PANEL_H = 1246;
var LIST_X = 48;
var LIST_Y = 330;
var LIST_W = 654;
var LIST_H = 916;
var TIER_COLORS = { N: '#555555', R: '#2A5EA8', SR: '#6E3B9E', SSR: '#C77E0A' };
var BONUS_NAMES = { atk: '攻击', def: '防御', hp: '生命' };
var AMMO_NAMES = { lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹' };

function clearRegions() {
  for (var i = 0; i < state.regionIds.length; i++) Input.removeTouchRegion(state.regionIds[i]);
  Input.removeTouchRegion('dialog_overlay');
  state.regionIds = [];
}

function addRegion(id, x, y, w, h, callback) {
  state.regionIds.push(id);
  Input.addTouchRegion(id, x, y, w, h, callback);
}

function close() {
  var callback = state.onClose;
  InventoryPanel.hide();
  if (callback) callback();
}

function formatBonus(bonus) {
  var parts = [];
  var keys = Object.keys(bonus || {});
  for (var i = 0; i < keys.length; i++) {
    parts.push((BONUS_NAMES[keys[i]] || keys[i]) + ' +' + bonus[keys[i]]);
  }
  return parts.length > 0 ? parts.join(' · ') : '无属性加成';
}

function drawBowlIcon(cx, cy, color) {
  Renderer.drawLine([{ x: cx - 16, y: cy + 1 }, { x: cx + 16, y: cy + 1 }], color, 4);
  Renderer.drawPolygon([
    { x: cx - 15, y: cy + 4 }, { x: cx + 15, y: cy + 4 },
    { x: cx + 9, y: cy + 17 }, { x: cx - 9, y: cy + 17 }
  ], color);
  Renderer.drawLine([{ x: cx - 9, y: cy - 6 }, { x: cx - 4, y: cy - 13 }, { x: cx - 5, y: cy - 20 }], color, 3);
  Renderer.drawLine([{ x: cx + 5, y: cy - 6 }, { x: cx + 10, y: cy - 13 }, { x: cx + 9, y: cy - 20 }], color, 3);
}

function drawWoodIcon(cx, cy, color) {
  Renderer.drawLine([{ x: cx - 16, y: cy + 15 }, { x: cx + 12, y: cy - 13 }], color, 11);
  Renderer.drawLine([{ x: cx - 11, y: cy - 15 }, { x: cx + 16, y: cy + 12 }], color, 11);
  Renderer.drawCircle(cx + 12, cy - 13, 6, '#17201c', color, 3);
  Renderer.drawCircle(cx + 16, cy + 12, 6, '#17201c', color, 3);
}

function drawSteelIcon(cx, cy, color) {
  Renderer.drawPolygon([
    { x: cx - 20, y: cy + 6 }, { x: cx + 2, y: cy + 6 },
    { x: cx + 9, y: cy + 17 }, { x: cx - 14, y: cy + 17 }
  ], color, '#d6ddd9', 2);
  Renderer.drawPolygon([
    { x: cx - 8, y: cy - 12 }, { x: cx + 14, y: cy - 12 },
    { x: cx + 21, y: cy - 1 }, { x: cx - 2, y: cy - 1 }
  ], color, '#d6ddd9', 2);
}

function drawClothIcon(cx, cy, color) {
  Renderer.drawPolygon([
    { x: cx - 19, y: cy - 17 }, { x: cx + 10, y: cy - 17 },
    { x: cx + 19, y: cy - 8 }, { x: cx + 19, y: cy + 17 },
    { x: cx - 19, y: cy + 17 }
  ], color, '#d9d1c2', 2);
  Renderer.drawLine([{ x: cx + 9, y: cy - 16 }, { x: cx + 9, y: cy - 7 }, { x: cx + 18, y: cy - 7 }], '#d9d1c2', 2);
  Renderer.drawLine([{ x: cx - 11, y: cy + 7 }, { x: cx + 11, y: cy + 7 }], '#d9d1c2', 2);
}

function drawMedkitIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 20, cy - 15, 40, 32, 4, color, '#e0d9cc');
  Renderer.drawLine([{ x: cx - 9, y: cy - 15 }, { x: cx - 9, y: cy - 21 }, { x: cx + 9, y: cy - 21 }, { x: cx + 9, y: cy - 15 }], color, 4);
  Renderer.fillRect(cx - 3, cy - 9, 6, 20, '#f1e9dc');
  Renderer.fillRect(cx - 10, cy - 2, 20, 6, '#f1e9dc');
}

function drawHerbIcon(cx, cy, color) {
  Renderer.drawLine([{ x: cx - 13, y: cy + 20 }, { x: cx + 12, y: cy - 19 }], color, 4);
  Renderer.drawPolygon([
    { x: cx - 8, y: cy + 4 }, { x: cx - 21, y: cy - 5 },
    { x: cx - 14, y: cy - 15 }, { x: cx + 1, y: cy - 6 }
  ], color);
  Renderer.drawPolygon([
    { x: cx + 1, y: cy - 5 }, { x: cx + 10, y: cy - 20 },
    { x: cx + 22, y: cy - 13 }, { x: cx + 14, y: cy + 1 }
  ], color);
}

function drawBandageIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 24, cy - 10, 48, 20, 8, color, '#f0e4cf');
  Renderer.drawRoundRect(cx - 8, cy - 13, 16, 26, 3, '#b99f84');
  Renderer.drawCircle(cx - 3, cy - 4, 2, '#705b49');
  Renderer.drawCircle(cx + 4, cy + 4, 2, '#705b49');
}

function drawHerbalMedicineIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 15, cy - 13, 30, 32, 5, color, '#d5dfce');
  Renderer.drawRoundRect(cx - 10, cy - 21, 20, 9, 2, '#aa9476');
  Renderer.drawLine([{ x: cx, y: cy - 8 }, { x: cx, y: cy + 12 }], '#e8eee1', 4);
  Renderer.drawLine([{ x: cx - 8, y: cy + 2 }, { x: cx + 8, y: cy + 2 }], '#e8eee1', 4);
}

function drawChipIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 15, cy - 15, 30, 30, 3, color, '#c6d8d6');
  Renderer.drawRoundRect(cx - 7, cy - 7, 14, 14, 2, '#17201c');
  for (var i = -10; i <= 10; i += 10) {
    Renderer.drawLine([{ x: cx + i, y: cy - 21 }, { x: cx + i, y: cy - 15 }], color, 3);
    Renderer.drawLine([{ x: cx + i, y: cy + 15 }, { x: cx + i, y: cy + 21 }], color, 3);
    Renderer.drawLine([{ x: cx - 21, y: cy + i }, { x: cx - 15, y: cy + i }], color, 3);
    Renderer.drawLine([{ x: cx + 15, y: cy + i }, { x: cx + 21, y: cy + i }], color, 3);
  }
}

function drawAmmoIcon(cx, cy, color, rifle) {
  var height = rifle ? 36 : 30;
  var offsets = rifle ? [-9, 9] : [-8, 8];
  for (var i = 0; i < offsets.length; i++) {
    var bx = cx + offsets[i];
    Renderer.drawPolygon([
      { x: bx - 5, y: cy - height / 2 + 8 }, { x: bx, y: cy - height / 2 },
      { x: bx + 5, y: cy - height / 2 + 8 }, { x: bx + 5, y: cy + height / 2 },
      { x: bx - 5, y: cy + height / 2 }
    ], color);
    Renderer.drawLine([{ x: bx - 6, y: cy + height / 2 - 5 }, { x: bx + 6, y: cy + height / 2 - 5 }], '#f0d49b', 2);
  }
}

function drawFragmentIcon(cx, cy, color) {
  Renderer.drawPolygon([
    { x: cx - 4, y: cy - 22 }, { x: cx + 18, y: cy - 7 },
    { x: cx + 7, y: cy + 21 }, { x: cx - 17, y: cy + 10 }
  ], color, '#ddc7eb', 2);
  Renderer.drawLine([{ x: cx - 4, y: cy - 20 }, { x: cx + 1, y: cy + 5 }, { x: cx + 16, y: cy - 6 }], '#ddc7eb', 2);
}

function drawBlueprintIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 18, cy - 21, 36, 42, 3, color, '#ead9b5');
  Renderer.drawLine([{ x: cx - 10, y: cy - 11 }, { x: cx + 10, y: cy - 11 }], '#3b362c', 3);
  Renderer.drawLine([{ x: cx - 10, y: cy }, { x: cx + 6, y: cy }], '#3b362c', 3);
  Renderer.drawLine([{ x: cx - 10, y: cy + 11 }, { x: cx + 10, y: cy + 11 }], '#3b362c', 3);
}

function drawMaterialIcon(item, cx, cy) {
  var color = item.color || Renderer.COLORS.grayLight;
  if (item.key === 'food' || item.key.indexOf('meal_') === 0) drawBowlIcon(cx, cy, color);
  else if (item.key === 'wood') drawWoodIcon(cx, cy, color);
  else if (item.key === 'steel') drawSteelIcon(cx, cy, color);
  else if (item.key === 'cloth') drawClothIcon(cx, cy, color);
  else if (item.key === 'herb') drawHerbIcon(cx, cy, color);
  else if (item.key === 'bandage') drawBandageIcon(cx, cy, color);
  else if (item.key === 'herbalMedicine') drawHerbalMedicineIcon(cx, cy, color);
  else if (item.key === 'medkit') drawMedkitIcon(cx, cy, color);
  else if (item.key === 'electronics') drawChipIcon(cx, cy, color);
  else if (item.key === 'lightAmmo') drawAmmoIcon(cx, cy, color, false);
  else if (item.key === 'rifleAmmo') drawAmmoIcon(cx, cy, color, true);
  else if (item.key === 'fragments') drawFragmentIcon(cx, cy, color);
  else if (item.key === 'blueprints') drawBlueprintIcon(cx, cy, color);
  else Renderer.drawCircle(cx, cy, 17, color);
}

function drawEquipmentIcon(item, cx, cy, color) {
  if (item.type === 'armor') {
    Renderer.drawPolygon([
      { x: cx - 20, y: cy - 15 }, { x: cx - 9, y: cy - 22 },
      { x: cx - 4, y: cy - 12 }, { x: cx + 4, y: cy - 12 },
      { x: cx + 9, y: cy - 22 }, { x: cx + 20, y: cy - 15 },
      { x: cx + 15, y: cy + 21 }, { x: cx - 15, y: cy + 21 }
    ], color, '#e1e4df', 2);
    Renderer.drawLine([{ x: cx, y: cy - 9 }, { x: cx, y: cy + 17 }], '#e1e4df', 2);
  } else if (item.firearm) {
    Renderer.fillRect(cx - 22, cy - 10, 38, 12, color);
    Renderer.drawPolygon([
      { x: cx + 14, y: cy - 9 }, { x: cx + 23, y: cy - 5 }, { x: cx + 23, y: cy }, { x: cx + 14, y: cy }
    ], color);
    Renderer.drawPolygon([
      { x: cx - 1, y: cy }, { x: cx + 9, y: cy }, { x: cx + 4, y: cy + 20 }, { x: cx - 5, y: cy + 20 }
    ], color);
    Renderer.drawLine([{ x: cx - 13, y: cy - 13 }, { x: cx + 3, y: cy - 13 }], color, 4);
  } else {
    Renderer.drawLine([{ x: cx - 16, y: cy + 19 }, { x: cx + 13, y: cy - 17 }], color, 7);
    Renderer.drawPolygon([
      { x: cx + 10, y: cy - 18 }, { x: cx + 21, y: cy - 24 }, { x: cx + 16, y: cy - 12 }
    ], color);
    Renderer.drawLine([{ x: cx - 20, y: cy + 11 }, { x: cx - 8, y: cy + 21 }], '#e1e4df', 4);
  }
}

function drawMaterial(item, x, y, w) {
  var h = 132;
  Renderer.drawRoundRect(x, y + 2, w - 10, h, 6, Renderer.COLORS.surfaceRaised, 'rgba(174,157,111,0.25)');
  Renderer.fillRect(x, y + 2, 5, h, item.color || Renderer.COLORS.grayDark);
  Renderer.drawRoundRect(x + 18, y + 22, 74, 74, 5, 'rgba(10,14,13,0.72)', item.color || Renderer.COLORS.grayDark);
  drawMaterialIcon(item, x + 55, y + 59);
  Renderer.drawText(item.name, x + 112, y + 18, { fontSize: 23, color: Renderer.COLORS.white, bold: true, maxWidth: w - 280 });
  Renderer.drawText(item.category, x + 112, y + 53, { fontSize: 17, color: item.color || Renderer.COLORS.amber, maxWidth: w - 270 });
  Renderer.drawText(item.detail, x + 112, y + 84, { fontSize: 16, color: Renderer.COLORS.grayLight, maxWidth: w - 150 });
  Renderer.drawText(String(item.value || 0), x + w - 30, y + 38, {
    fontSize: 34, color: (item.value || 0) > 0 ? Renderer.COLORS.white : Renderer.COLORS.grayMid, align: 'right', bold: true
  });
  Renderer.drawText('库存', x + w - 30, y + 80, { fontSize: 15, color: Renderer.COLORS.grayMid, align: 'right' });
}

function drawEquipment(item, x, y, w) {
  var h = 190;
  var color = TIER_COLORS[item.tier] || TIER_COLORS.N;
  Renderer.drawRoundRect(x, y + 2, w - 10, h, 6, Renderer.COLORS.surfaceRaised, color);
  Renderer.fillRect(x, y + 2, 6, h, color);
  Renderer.drawRoundRect(x + 20, y + 20, 76, 76, 5, 'rgba(10,14,13,0.72)', color);
  drawEquipmentIcon(item, x + 58, y + 58, color);
  Renderer.drawText(item.name, x + 116, y + 17, { fontSize: 25, color: Renderer.COLORS.white, bold: true, maxWidth: w - 290 });
  Renderer.drawText(item.tier + ' · ' + (item.type === 'armor' ? '护甲' : '武器'), x + 116, y + 55, { fontSize: 17, color: color, bold: true });
  Renderer.drawText(formatBonus(item.bonus), x + 116, y + 84, { fontSize: 18, color: Renderer.COLORS.amber, maxWidth: w - 150 });
  Renderer.drawText('总数 ' + item.total, x + w - 28, y + 19, { fontSize: 25, color: Renderer.COLORS.white, align: 'right', bold: true });
  Renderer.drawText('仓库 ' + item.storage + ' · 已装备 ' + item.equipped, x + w - 28, y + 58, { fontSize: 16, color: Renderer.COLORS.grayLight, align: 'right' });
  Renderer.drawLine([{ x: x + 20, y: y + 115 }, { x: x + w - 28, y: y + 115 }], 'rgba(255,255,255,0.13)', 1);
  Renderer.drawText(item.desc || '暂无装备说明', x + 20, y + 130, { fontSize: 17, color: Renderer.COLORS.grayLight, maxWidth: w - 60 });
  var footer = item.owners.length > 0 ? '装备者：' + item.owners.join('、') : '当前无人装备';
  if (item.firearm) footer += ' · ' + (AMMO_NAMES[item.ammoType] || '弹药') + ' ' + item.ammo;
  Renderer.drawText(footer, x + 20, y + 159, {
    fontSize: 16, color: item.firearm && item.ammo <= 0 ? Renderer.COLORS.danger : Renderer.COLORS.grayMid, maxWidth: w - 60
  });
}

function createList() {
  if (state.list) state.list.destroy();
  var equipmentMode = state.tab === 'equipment';
  state.list = List.create({
    x: LIST_X,
    y: LIST_Y,
    w: LIST_W,
    h: LIST_H,
    itemHeight: equipmentMode ? 206 : 146,
    renderItem: function (item, index, x, y, w) {
      if (equipmentMode) drawEquipment(item, x, y, w);
      else drawMaterial(item, x, y, w);
    }
  });
  state.list.setItems(equipmentMode ? state.equipment : state.materials);
}

function selectTab(tab) {
  if (state.tab === tab) return;
  state.tab = tab;
  createList();
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, close);
  addRegion('dialog_btn_inventory_materials', 48, 248, 316, 62, function () { selectTab('materials'); });
  addRegion('dialog_btn_inventory_equipment', 386, 248, 316, 62, function () { selectTab('equipment'); });
  addRegion('dialog_btn_inventory_close', PANEL_X + PANEL_W - 74, PANEL_Y + 14, 56, 56, close);
  addRegion('dialog_btn_inventory_panel', PANEL_X, PANEL_Y, PANEL_W, PANEL_H, function () {});
}

function drawMetric(x, label, value, color) {
  Renderer.drawText(label, x, 144, { fontSize: 15, color: Renderer.COLORS.grayMid, align: 'center' });
  Renderer.drawText(String(value || 0), x, 174, { fontSize: 29, color: color, align: 'center', bold: true });
}

var InventoryPanel = {
  show: function (opts) {
    InventoryPanel.hide();
    state.visible = true;
    state.tab = opts.tab || 'materials';
    state.materials = opts.materials || [];
    state.equipment = opts.equipment || [];
    state.summary = opts.summary || {};
    state.onClose = opts.onClose || null;
    registerRegions();
    createList();
  },

  hide: function () {
    if (state.list) state.list.destroy();
    state.list = null;
    clearRegions();
    state.visible = false;
  },

  update: function (dt) {
    if (state.visible && state.list) state.list.update(dt || 0);
  },

  render: function () {
    if (!state.visible) return;
    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.74)');
    Renderer.drawPanel(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, {
      bg: 'rgba(20,26,23,0.99)', border: Renderer.COLORS.panelBorder, radius: 6
    });
    Renderer.fillRect(PANEL_X, PANEL_Y, 6, PANEL_H, Renderer.COLORS.amber);
    Renderer.drawText('CAMP INVENTORY', 48, PANEL_Y + 16, { fontSize: 13, color: Renderer.COLORS.amber, bold: true });
    Renderer.drawText('营地物资仓库', 48, PANEL_Y + 42, { fontSize: 29, color: Renderer.COLORS.white, bold: true });
    var closeX = PANEL_X + PANEL_W - 74;
    var closeY = PANEL_Y + 14;
    Renderer.drawRoundRect(closeX, closeY, 56, 56, 6, Renderer.COLORS.surfaceRaised, 'rgba(174,157,111,0.34)');
    Renderer.drawLine([{ x: closeX + 17, y: closeY + 17 }, { x: closeX + 39, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);
    Renderer.drawLine([{ x: closeX + 39, y: closeY + 17 }, { x: closeX + 17, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);

    Renderer.drawRoundRect(48, 126, 654, 100, 6, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.25)');
    drawMetric(148, '金币', state.summary.money, Renderer.COLORS.amber);
    drawMetric(326, '宝石', state.summary.gems, '#77a7a5');
    drawMetric(504, '装备总量', state.summary.equipmentTotal, Renderer.COLORS.white);
    drawMetric(628, '已装备', state.summary.equippedTotal, Renderer.COLORS.success);

    var materialActive = state.tab === 'materials';
    Renderer.drawRoundRect(48, 248, 316, 62, 6, materialActive ? Renderer.COLORS.militaryGreen : Renderer.COLORS.surfaceRaised, materialActive ? Renderer.COLORS.success : null);
    Renderer.drawRoundRect(386, 248, 316, 62, 6, materialActive ? Renderer.COLORS.surfaceRaised : Renderer.COLORS.militaryGreen, materialActive ? null : Renderer.COLORS.success);
    Renderer.drawText('物资  ' + state.materials.length, 206, 279, { fontSize: 22, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true });
    Renderer.drawText('装备  ' + state.equipment.length, 544, 279, { fontSize: 22, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true });

    if ((materialActive ? state.materials : state.equipment).length === 0) {
      Renderer.drawText(materialActive ? '当前没有可用物资' : '仓库与成员身上均没有装备', Renderer.designWidth / 2, 680, {
        fontSize: 22, color: Renderer.COLORS.grayMid, align: 'center'
      });
    } else {
      state.list.render();
    }
  },

  isVisible: function () {
    return state.visible;
  }
};

module.exports = InventoryPanel;

};

__modules["js/ui/ui-manager.js"] = function(module, exports, require) {
var Dialog = require('./dialog');
var TextBox = require('./text-box');
var SelectionPanel = require('./selection-panel');
var UpgradePanel = require('./upgrade-panel');
var SupplyPanel = require('./supply-panel');
var InventoryPanel = require('./inventory-panel');

var activeTextBox = null;

var UI = {
  showDialog: function(opts) {
    SelectionPanel.hide();
    UpgradePanel.hide();
    SupplyPanel.hide();
    InventoryPanel.hide();
    Dialog.show(opts);
  },

  hideDialog: function() {
    Dialog.hide();
  },

  showSelectionPanel: function(opts) {
    Dialog.hide();
    UpgradePanel.hide();
    SupplyPanel.hide();
    InventoryPanel.hide();
    SelectionPanel.show(opts);
  },

  hideSelectionPanel: function() {
    SelectionPanel.hide();
  },

  showUpgradePanel: function(opts) {
    Dialog.hide();
    SelectionPanel.hide();
    SupplyPanel.hide();
    InventoryPanel.hide();
    UpgradePanel.show(opts);
  },

  showSupplyPanel: function(opts) {
    Dialog.hide();
    SelectionPanel.hide();
    UpgradePanel.hide();
    InventoryPanel.hide();
    SupplyPanel.show(opts);
  },

  showInventoryPanel: function(opts) {
    Dialog.hide();
    SelectionPanel.hide();
    UpgradePanel.hide();
    SupplyPanel.hide();
    InventoryPanel.show(opts);
  },

  hideUpgradePanel: function() {
    UpgradePanel.hide();
  },

  showTextBox: function(opts) {
    if (activeTextBox) {
      activeTextBox.destroy();
    }
    activeTextBox = TextBox.create({
      x: opts.x || 50,
      y: opts.y || 950,
      w: opts.w || 650,
      h: opts.h || 300,
      onComplete: function() {
        if (activeTextBox) {
          activeTextBox.hide();
          activeTextBox.destroy();
          activeTextBox = null;
        }
        if (opts.onComplete) opts.onComplete();
      }
    });
    activeTextBox.setText(opts.lines || []);
    return activeTextBox;
  },

  hideTextBox: function() {
    if (activeTextBox) {
      activeTextBox.hide();
      activeTextBox.destroy();
      activeTextBox = null;
    }
  },

  update: function(dt) {
    SelectionPanel.update(dt);
    InventoryPanel.update(dt);
    if (activeTextBox && activeTextBox.isVisible()) {
      activeTextBox.update(dt);
    }
  },

  render: function() {
    if (activeTextBox && activeTextBox.isVisible()) {
      activeTextBox.render();
    }
    Dialog.render();
    SelectionPanel.render();
    UpgradePanel.render();
    SupplyPanel.render();
    InventoryPanel.render();
  },

  hasOverlay: function() {
    var hasTextBox = activeTextBox && activeTextBox.isVisible();
    return Dialog.isVisible() || SelectionPanel.isVisible() || UpgradePanel.isVisible() || SupplyPanel.isVisible() || InventoryPanel.isVisible() || hasTextBox;
  },

  clear: function() {
    Dialog.hide();
    SelectionPanel.hide();
    UpgradePanel.hide();
    SupplyPanel.hide();
    InventoryPanel.hide();
    if (activeTextBox) {
      activeTextBox.destroy();
      activeTextBox = null;
    }
  }
};

module.exports = UI;

};

__modules["js/scenes/night-scene.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var UI = require('../ui/ui-manager');
var StorySystem = require('../systems/story');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

function create(gameState, nightResult) {
  var state = gameState;
  var result = nightResult;
  var lines = result.log || [];
  var textBox = null;
  var showContinue = false;

  function init() {}

  function onEnter() {
    Input.clearAllRegions();

    textBox = UI.showTextBox({
      x: 24,
      y: 304,
      w: 702,
      h: 820,
      lines: lines,
      onComplete: function () {
        showContinue = true;
        registerContinueButton();
      }
    });
  }

  function onExit() {
    UI.hideTextBox();
    Input.clearAllRegions();
  }

  function update(dt) {
    UI.update(dt);
  }

  function render() {
    Renderer.clear();
    renderBackground();
    renderTitle();
    UI.render();

    if (showContinue) {
      renderContinueButton();
    }
  }

  function renderBackground() {
    Renderer.fillGradientRect(0, 0, DW, DH, '#151c1b', '#050707');
    for (var i = 0; i < 24; i++) {
      var sx = Math.floor(((i * 137 + 53) % DW));
      var sy = Math.floor(((i * 89 + 31) % 920) + 20);
      Renderer.drawLine([{ x: sx, y: sy }, { x: sx - 30, y: sy + 72 }], 'rgba(149,174,171,0.14)', 2);
    }
    Renderer.fillRect(0, 0, 8, DH, COLORS.danger);
  }

  function renderTitle() {
    Renderer.drawText('NIGHT WATCH / INCIDENT LOG', 24, 42, {
      fontSize: 17, color: COLORS.amber, bold: true
    });
    Renderer.drawText('第' + (result.nightDay || state.day) + '夜报告', 24, 86, {
      fontSize: 46, color: COLORS.white, bold: true
    });
    Renderer.drawText('防线结算 · 物资消耗 · 成员状态 · 远征进度', 24, 154, {
      fontSize: 20, color: COLORS.grayLight
    });
    Renderer.drawRoundRect(24, 214, 702, 66, 5, 'rgba(201,81,61,0.14)', 'rgba(201,81,61,0.55)');
    Renderer.drawText('所有夜间事件已写入营地档案', 48, 247, {
      fontSize: 20, color: COLORS.grayLight, baseline: 'middle'
    });
  }

  function renderContinueButton() {
    var btnX = 24;
    var btnY = DH - 118;
    var btnW = 702;
    var btnH = 72;

    Renderer.drawRoundRect(btnX, btnY, btnW, btnH, 5, COLORS.militaryGreen, COLORS.amber);
    var interactionCount = state.pendingMissionInteractions && state.pendingMissionInteractions.length || 0;
    var reportCount = state.pendingMissionReports && state.pendingMissionReports.length || 0;
    var buttonText = interactionCount > 0
      ? '处理' + interactionCount + '条远征联络'
      : reportCount > 0
      ? '查看' + reportCount + '份返营报告'
      : (StorySystem.isGameComplete(state)
        ? '完成' + StorySystem.getSurvivalTargetDay() + '天生存目标'
        : '进入第' + state.day + '天');
    Renderer.drawText(buttonText, btnX + btnW / 2, btnY + btnH / 2, {
      fontSize: 25, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
  }

  function registerContinueButton() {
    var btnX = 24;
    var btnY = DH - 118;
    var btnW = 702;
    var btnH = 72;

    Input.addTouchRegion('night_continue', btnX, btnY, btnW, btnH, function () {
      var DayStart = require('./day-start');
      GameLoop.replaceScene(DayStart.create(state));
    });
  }

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit
  };
}

module.exports = {
  create: create
};

};

__modules["js/core/trait-icon-loader.js"] = function(module, exports, require) {
var cache = {};

function buildPath(charId) {
  return 'images/traits/' + charId + '.png';
}

function load(charId) {
  if (!charId) return null;
  var key = String(charId);
  var record = cache[key];
  if (record) return record.status === 'loaded' ? record.img : null;

  var img = tap.createImage();
  cache[key] = { status: 'loading', img: img };
  img.onload = function () {
    if (cache[key]) cache[key].status = 'loaded';
  };
  img.onerror = function () {
    if (cache[key]) cache[key].status = 'failed';
  };
  img.src = buildPath(key);
  return null;
}

function loadTrait(charId, trait) {
  var assetId = trait && trait.id && !trait.signature ? 'trait_' + trait.id : charId;
  return load(assetId);
}

function clear() {
  cache = {};
}

module.exports = {
  load: load,
  loadTrait: loadTrait,
  clear: clear
};

};

__modules["js/systems/gacha.js"] = function(module, exports, require) {
var Characters = require('../data/characters');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var ResidenceSystem = require('./residence');

var RARITY_ORDER = ['N', 'R', 'SR', 'SSR'];
var RADIO_RATES = {
  1: { N: 0.64, R: 0.29, SR: 0.06, SSR: 0.01 },
  2: { N: 0.55, R: 0.30, SR: 0.12, SSR: 0.03 },
  3: { N: 0.45, R: 0.30, SR: 0.18, SSR: 0.07 },
  4: { N: 0.35, R: 0.30, SR: 0.23, SSR: 0.12 }
};
var SINGLE_COST = 10;
var TEN_PULL_COST = 90;
var SR_PITY = 10;
var SSR_PITY = 50;

function getCharsByRarity(rarity) {
  var result = [];
  for (var i = 0; i < Characters.length; i++) {
    if (Characters[i].rarity === rarity) result.push(Characters[i]);
  }
  return result;
}

function getRadioLevel(gameState) {
  var radio = gameState.buildings && gameState.buildings.radio;
  if (typeof radio === 'number') return radio;
  if (radio && typeof radio.level === 'number') return radio.level;
  return 1;
}

function getRates(gameState) {
  return RADIO_RATES[getRadioLevel(gameState)] || RADIO_RATES[1];
}

function initGachaState(gameState) {
  if (!gameState.gacha) {
    gameState.gacha = { totalPulls: 0, srPity: 0, ssrPity: 0, lastFreePullDay: 0 };
  }
  if (typeof gameState.gacha.totalPulls !== 'number') gameState.gacha.totalPulls = 0;
  if (typeof gameState.gacha.srPity !== 'number') gameState.gacha.srPity = 0;
  if (typeof gameState.gacha.ssrPity !== 'number') gameState.gacha.ssrPity = 0;
  if (typeof gameState.gacha.lastFreePullDay !== 'number') gameState.gacha.lastFreePullDay = 0;
  if (!gameState.members) gameState.members = [];
  if (!gameState.fragments) gameState.fragments = {};
}

function isValidPullCount(count) {
  return typeof count === 'number' && isFinite(count) && count >= 1 && count === Math.floor(count);
}

function rollRarity(gameState, minimumRarity) {
  var gacha = gameState.gacha;
  var rates = getRates(gameState);

  if (gacha.ssrPity >= SSR_PITY - 1) return 'SSR';
  if (gacha.srPity >= SR_PITY - 1) minimumRarity = 'SR';

  if (minimumRarity === 'SR') {
    var highRate = rates.SR + rates.SSR;
    return Math.random() < rates.SSR / highRate ? 'SSR' : 'SR';
  }

  var rand = Math.random();
  var cumulative = 0;
  for (var i = 0; i < RARITY_ORDER.length; i++) {
    var r = RARITY_ORDER[i];
    cumulative += rates[r];
    if (rand < cumulative) return r;
  }
  return 'N';
}

function addFragments(gameState, char, rarity, capacityFull) {
  var fragCount = { N: 5, R: 10, SR: 30, SSR: 80 };
  var count = fragCount[rarity] || 5;
  gameState.fragments[char.id] = (gameState.fragments[char.id] || 0) + count;
  return {
    duplicate: true,
    capacityFull: !!capacityFull,
    charId: char.id,
    name: char.name,
    rarity: rarity,
    fragments: count,
    totalFragments: gameState.fragments[char.id]
  };
}

function doPull(gameState, minimumRarity) {
  var gacha = gameState.gacha;
  var rarity = rollRarity(gameState, minimumRarity);
  var pool = getCharsByRarity(rarity);
  var char = pool[Math.floor(Math.random() * pool.length)];

  gacha.totalPulls++;

  if (rarity === 'SSR') {
    gacha.ssrPity = 0;
    gacha.srPity = 0;
  } else if (rarity === 'SR') {
    gacha.srPity = 0;
    gacha.ssrPity++;
  } else {
    gacha.srPity++;
    gacha.ssrPity++;
  }

  var isDuplicate = false;
  for (var i = 0; i < gameState.members.length; i++) {
    if ((gameState.members[i].charId || gameState.members[i].id) === char.id) {
      isDuplicate = true;
      break;
    }
  }

  if (isDuplicate) {
    return addFragments(gameState, char, rarity, false);
  }
  if (!ResidenceSystem.canRecruit(gameState)) {
    return addFragments(gameState, char, rarity, true);
  }

  var member = MemberSystem.createMember(char.id);
  gameState.members.push(member);
  return member;
}

function performPull(gameState, count) {
  var results = [];
  var hasHighRarity = false;
  for (var i = 0; i < count; i++) {
    var guarantee = count === 10 && i === 9 && !hasHighRarity ? 'SR' : null;
    var result = doPull(gameState, guarantee);
    results.push(result);
    if (result.rarity === 'SR' || result.rarity === 'SSR') hasHighRarity = true;
  }
  return results;
}

var GachaSystem = {
  canPull: function (gameState, count) {
    if (!isValidPullCount(count)) return false;
    initGachaState(gameState);
    var cost = count === 10 ? TEN_PULL_COST : SINGLE_COST * count;
    return (gameState.gems || 0) >= cost;
  },

  pull: function (gameState, count) {
    if (!isValidPullCount(count)) return null;
    initGachaState(gameState);
    var cost = count === 10 ? TEN_PULL_COST : SINGLE_COST * count;
    if (!EconomySystem.spendGems(gameState, cost)) return null;

    return performPull(gameState, count);
  },

  useRewardedTenPull: function (gameState) {
    initGachaState(gameState);
    return performPull(gameState, 10);
  },

  getPoolInfo: function (gameState) {
    initGachaState(gameState);
    var rates = getRates(gameState);
    return {
      rates: rates,
      availableRarities: RARITY_ORDER.slice(),
      singleCost: SINGLE_COST,
      tenPullCost: TEN_PULL_COST,
      pityInfo: {
        srPity: gameState.gacha.srPity,
        srPityMax: SR_PITY,
        ssrPity: gameState.gacha.ssrPity,
        ssrPityMax: SSR_PITY
      }
    };
  },

  hasFreePull: function (gameState) {
    initGachaState(gameState);
    var radioLevel = getRadioLevel(gameState);
    if (radioLevel < 3) return false;
    return gameState.gacha.lastFreePullDay !== (gameState.day || 1);
  },

  useFreePull: function (gameState) {
    if (!this.hasFreePull(gameState)) return null;
    gameState.gacha.lastFreePullDay = gameState.day || 1;
    return doPull(gameState);
  },

  useMissionRecruit: function (gameState) {
    initGachaState(gameState);
    if (!gameState.freeRecruit) return null;
    gameState.freeRecruit = false;
    return doPull(gameState);
  }
};

module.exports = GachaSystem;

};

__modules["js/data/blueprints.js"] = function(module, exports, require) {
module.exports = [
  { id: 'bp_club', name: '木棒', workshopLevel: 1, itemId: 'wpn_001', cost: { wood: 5 } },
  { id: 'bp_bow', name: '简易弓', workshopLevel: 1, itemId: 'wpn_003', cost: { wood: 8, cloth: 3 } },
  { id: 'bp_light_ammo', name: '轻型子弹×12', workshopLevel: 1, material: 'lightAmmo', amount: 12, cost: { steel: 1 } },
  { id: 'bp_iron_pipe', name: '铁管', workshopLevel: 2, itemId: 'wpn_004', cost: { steel: 6 } },
  { id: 'bp_crossbow', name: '弩', workshopLevel: 2, itemId: 'wpn_005', cost: { wood: 8, steel: 5, cloth: 4 } },
  { id: 'bp_rifle_ammo', name: '步枪子弹×10', workshopLevel: 2, material: 'rifleAmmo', amount: 10, cost: { steel: 3, electronics: 1 } },
  { id: 'bp_rifle', name: '改装步枪', workshopLevel: 3, itemId: 'wpn_008', cost: { steel: 18, electronics: 5 } },
  { id: 'bp_assault_rifle', name: '军用突击步枪', workshopLevel: 4, itemId: 'wpn_010', cost: { steel: 35, electronics: 12 } }
];

};

__modules["js/systems/workshop.js"] = function(module, exports, require) {
var Blueprints = require('../data/blueprints');
var Items = require('../data/items');
var EconomySystem = require('./economy');

function findItem(itemId) {
  var groups = [Items.weapons, Items.armors];
  for (var g = 0; g < groups.length; g++) {
    for (var i = 0; i < groups[g].length; i++) {
      if (groups[g][i].id === itemId) return groups[g][i];
    }
  }
  return null;
}

var WorkshopSystem = {
  syncBlueprints: function (gameState) {
    if (!gameState.unlockedBlueprints) gameState.unlockedBlueprints = [];
    var building = gameState.buildings && gameState.buildings.workshop;
    var level = building && building.level || 0;
    for (var i = 0; i < Blueprints.length; i++) {
      if (Blueprints[i].workshopLevel <= level && gameState.unlockedBlueprints.indexOf(Blueprints[i].id) === -1) {
        gameState.unlockedBlueprints.push(Blueprints[i].id);
      }
    }
    return gameState.unlockedBlueprints;
  },

  getBlueprints: function (gameState) {
    var unlocked = this.syncBlueprints(gameState);
    var result = [];
    for (var i = 0; i < Blueprints.length; i++) {
      if (unlocked.indexOf(Blueprints[i].id) !== -1) result.push(Blueprints[i]);
    }
    return result;
  },

  canCraft: function (gameState, blueprintId) {
    var blueprints = this.getBlueprints(gameState);
    for (var i = 0; i < blueprints.length; i++) {
      if (blueprints[i].id === blueprintId) {
        return EconomySystem.hasMaterials(gameState, blueprints[i].cost);
      }
    }
    return false;
  },

  craft: function (gameState, blueprintId) {
    var blueprints = this.getBlueprints(gameState);
    var blueprint = null;
    for (var i = 0; i < blueprints.length; i++) {
      if (blueprints[i].id === blueprintId) blueprint = blueprints[i];
    }
    if (!blueprint || !EconomySystem.spendMaterials(gameState, blueprint.cost)) return null;

    if (blueprint.material) {
      EconomySystem.addMaterial(gameState, blueprint.material, blueprint.amount);
      return { type: 'material', name: blueprint.name, amount: blueprint.amount };
    }
    var item = findItem(blueprint.itemId);
    if (!item) return null;
    var crafted = JSON.parse(JSON.stringify(item));
    crafted.instanceId = item.id + '_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    EconomySystem.addItem(gameState, crafted);
    return crafted;
  }
};

module.exports = WorkshopSystem;

};

__modules["js/systems/salvage.js"] = function(module, exports, require) {
var MemberSystem = require('./member');
var EconomySystem = require('./economy');

var MAX_DAILY_RUNS = 4;
var FOOD_COST = 1;
var STAMINA_COST = 15;
var AUTO_GEM_DROP_CHANCE = 0.35;

var MATERIALS = {
  wood: { name: '木材', min: 12, max: 18, source: '拆解废弃家具与木制品' },
  cloth: { name: '布料', min: 8, max: 12, source: '整理旧衣物与帐篷布' },
  steel: { name: '钢铁', min: 9, max: 13, source: '回收车辆与金属构件' },
  electronics: { name: '电子元件', min: 4, max: 6, source: '拆解损坏电器与终端' },
  medkit: { name: '医疗包', min: 2, max: 3, source: '整理废弃医疗用品' },
  herb: { name: '草药', min: 5, max: 8, source: '在营地周边辨认并采集药用植物' }
};

function findMember(state, memberId) {
  var members = state.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId) return members[i];
  }
  return null;
}

function isEligibleMember(member) {
  if (!member || member.status && member.status !== 'idle') return false;
  if (member.injury) return false;
  return member.stamina >= STAMINA_COST;
}

function getTracker(state) {
  if (!state.salvage || state.salvage.day !== (state.day || 1)) {
    state.salvage = { day: state.day || 1, runs: 0 };
  }
  return state.salvage;
}

function getBestMember(members) {
  var best = null;
  var bestYield = -1;
  var bestStamina = -1;
  for (var i = 0; i < members.length; i++) {
    var yieldBonus = MemberSystem.getTraitEffect(members[i], 'salvageYieldPercent');
    var stamina = members[i].stamina || 0;
    if (yieldBonus > bestYield || yieldBonus === bestYield && stamina > bestStamina) {
      best = members[i];
      bestYield = yieldBonus;
      bestStamina = stamina;
    }
  }
  return best;
}

function getBestTarget(targets) {
  var best = null;
  var bestScore = -1;
  var hasMissing = false;
  for (var i = 0; i < targets.length; i++) {
    if (targets[i].remaining > 0) hasMissing = true;
  }
  for (var j = 0; j < targets.length; j++) {
    var info = MATERIALS[targets[j].material];
    var averageYield = (info.min + info.max) / 2;
    var amount = hasMissing ? targets[j].remaining : targets[j].originalMissing;
    if (hasMissing && amount <= 0) continue;
    var score = amount / averageYield;
    if (score > bestScore) {
      best = targets[j];
      bestScore = score;
    }
  }
  return best;
}

function rollAutoGemReward(state) {
  if (Math.random() >= AUTO_GEM_DROP_CHANCE) return 0;
  var amount = 1 + Math.floor(Math.random() * 3);
  EconomySystem.addGems(state, amount);
  return amount;
}

var SalvageSystem = {
  getMaterialInfo: function (material) {
    return MATERIALS[material] || null;
  },

  getRemainingRuns: function (state) {
    var tracker = getTracker(state);
    return Math.max(0, MAX_DAILY_RUNS - (tracker.runs || 0));
  },

  getEligibleMembers: function (state) {
    var members = state.members || [];
    var result = [];
    for (var i = 0; i < members.length; i++) {
      if (isEligibleMember(members[i])) result.push(members[i]);
    }
    return result;
  },

  canSalvage: function (state, memberId, material) {
    if (!MATERIALS[material]) return { success: false, reason: '未知材料类型' };
    if (this.getRemainingRuns(state) <= 0) return { success: false, reason: '今日回收次数已用完' };
    if (!state.inventory || (state.inventory.food || 0) < FOOD_COST) {
      return { success: false, reason: '食物不足，需要1份行动口粮' };
    }
    var member = findMember(state, memberId);
    if (!isEligibleMember(member)) {
      return { success: false, reason: '成员当前无法执行回收' };
    }
    return { success: true, member: member };
  },

  salvage: function (state, memberId, material) {
    var check = this.canSalvage(state, memberId, material);
    if (!check.success) return check;
    var info = MATERIALS[material];
    var amount = info.min + Math.floor(Math.random() * (info.max - info.min + 1));
    var yieldBonus = MemberSystem.getTraitEffect(check.member, 'salvageYieldPercent');
    amount = Math.floor(amount * (1 + yieldBonus / 100));
    var staminaCost = MemberSystem.consumeStamina(check.member, STAMINA_COST);
    EconomySystem.spendMaterials(state, { food: FOOD_COST });
    EconomySystem.addMaterial(state, material, amount);
    getTracker(state).runs++;
    return {
      success: true,
      member: check.member,
      material: material,
      materialName: info.name,
      amount: amount,
      staminaCost: staminaCost,
      foodCost: FOOD_COST,
      remainingRuns: this.getRemainingRuns(state)
    };
  },

  autoSalvage: function (state, shortages, options) {
    var targets = [];
    shortages = shortages || [];
    for (var i = 0; i < shortages.length; i++) {
      var material = shortages[i].material;
      var missing = Math.max(0, shortages[i].missing || 0);
      if (!MATERIALS[material] || missing <= 0) continue;
      targets.push({ material: material, remaining: missing, originalMissing: missing });
    }
    if (targets.length === 0) {
      return { success: false, reason: '当前没有可回收的缺少材料', results: [], runsUsed: 0 };
    }

    var results = [];
    var materials = {};
    var totalFoodCost = 0;
    var totalStaminaCost = 0;
    var stopReason = '';
    while (this.getRemainingRuns(state) > 0) {
      if (!state.inventory || (state.inventory.food || 0) < FOOD_COST) {
        stopReason = '食物不足，无法继续派遣';
        break;
      }
      var member = getBestMember(this.getEligibleMembers(state));
      if (!member) {
        stopReason = '没有体力充足的空闲成员';
        break;
      }
      var target = getBestTarget(targets);
      if (!target) {
        stopReason = '没有可回收的材料';
        break;
      }
      var result = this.salvage(state, member.id, target.material);
      if (!result.success) {
        stopReason = result.reason;
        break;
      }
      results.push(result);
      materials[result.material] = (materials[result.material] || 0) + result.amount;
      totalFoodCost += result.foodCost;
      totalStaminaCost += result.staminaCost;
      target.remaining = Math.max(0, target.remaining - result.amount);
    }

    var gems = results.length > 0 && (!options || options.rewardGems !== false) ? rollAutoGemReward(state) : 0;
    return {
      success: results.length > 0,
      reason: results.length > 0 ? stopReason : stopReason || '无法执行一键回收',
      results: results,
      runsUsed: results.length,
      materials: materials,
      totalFoodCost: totalFoodCost,
      totalStaminaCost: totalStaminaCost,
      gems: gems,
      remainingRuns: this.getRemainingRuns(state)
    };
  },

  autoSalvageMaterial: function (state, material) {
    if (!MATERIALS[material]) {
      return { success: false, reason: '未知材料类型', results: [], runsUsed: 0 };
    }
    if (this.getRemainingRuns(state) <= 0) {
      return { success: false, reason: '今日采集次数已用完', results: [], runsUsed: 0, remainingRuns: 0 };
    }
    return this.autoSalvage(state, [{ material: material, missing: 1 }], { rewardGems: false });
  },

  getRules: function () {
    return {
      maxDailyRuns: MAX_DAILY_RUNS,
      foodCost: FOOD_COST,
      staminaCost: STAMINA_COST,
      autoGemDropChance: AUTO_GEM_DROP_CHANCE
    };
  }
};

module.exports = SalvageSystem;

};

__modules["js/systems/inventory.js"] = function(module, exports, require) {
var CanteenSystem = require('./canteen');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');

var MATERIALS = [
  { key: 'food', name: '基础食材', category: '生存物资', detail: '用于制作餐食、行动口粮与夜间配给', color: '#9b9b65' },
  { key: 'wood', name: '木材', category: '建造材料', detail: '建筑升级与基础装备制造', color: '#aa7958' },
  { key: 'steel', name: '钢铁', category: '建造材料', detail: '高级建筑与武器制造', color: '#8b9894' },
  { key: 'cloth', name: '布料', category: '建造材料', detail: '帐篷、宿舍与护具制造', color: '#8f8577' },
  { key: 'herb', name: '草药', category: '医疗原料', detail: '在医疗帐篷制作药草敷剂和医疗包', color: '#71976a' },
  { key: 'bandage', name: '简易绷带', category: '医疗物资', detail: '处理轻伤，并推进重伤治疗', color: '#d1c7b2' },
  { key: 'herbalMedicine', name: '药草敷剂', category: '医疗物资', detail: '稳定重伤并恢复生命', color: '#799b77' },
  { key: 'medkit', name: '医疗包', category: '医疗物资', detail: '任务治疗、感染控制与建筑升级', color: '#b96759' },
  { key: 'electronics', name: '电子元件', category: '精密材料', detail: '电台、指挥所与高级设施升级', color: '#6f9191' },
  { key: 'lightAmmo', name: '轻型子弹', category: '弹药', detail: '轻型枪械射击所需弹药', color: '#d4a44d' },
  { key: 'rifleAmmo', name: '步枪子弹', category: '弹药', detail: '步枪、突击步枪与狙击枪弹药', color: '#c9513d' }
];
var TIER_ORDER = { SSR: 4, SR: 3, R: 2, N: 1 };

function cloneEntry(entry) {
  var copy = {};
  var keys = Object.keys(entry);
  for (var i = 0; i < keys.length; i++) copy[keys[i]] = entry[keys[i]];
  return copy;
}

function getEquipmentType(item, slot) {
  if (slot === 'weapon' || slot === 'armor') return slot;
  if (item && item.type === 'armor') return 'armor';
  if (item && item.type === 'weapon') return 'weapon';
  return item && item.id && item.id.indexOf('arm_') === 0 ? 'armor' : 'weapon';
}

function addEquipment(groups, item, location, owner, slot) {
  if (!item) return;
  var id = item.id || item.name || 'unknown';
  if (!groups[id]) {
    groups[id] = {
      id: id,
      name: item.name || '未知装备',
      tier: item.tier || 'N',
      type: getEquipmentType(item, slot),
      desc: item.desc || '',
      bonus: item.bonus || {},
      firearm: !!item.firearm,
      ammoType: item.ammoType || '',
      storage: 0,
      equipped: 0,
      owners: []
    };
  }
  if (location === 'storage') groups[id].storage++;
  else {
    groups[id].equipped++;
    if (owner && groups[id].owners.indexOf(owner) === -1) groups[id].owners.push(owner);
  }
}

function findMember(gameState, memberId) {
  var members = gameState.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId || members[i].charId === memberId) return members[i];
  }
  return null;
}

var InventorySystem = {
  getAvailableEquipment: function (gameState, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return [];
    var bag = gameState.equipmentBag || [];
    var result = [];
    for (var i = 0; i < bag.length; i++) {
      if (getEquipmentType(bag[i]) === slot) result.push(bag[i]);
    }
    return result;
  },

  getEquipmentOptions: function (gameState, slot) {
    var options = [];
    var bag = gameState.equipmentBag || [];
    for (var i = 0; i < bag.length; i++) {
      if (!slot || getEquipmentType(bag[i]) === slot) {
        options.push({
          item: bag[i],
          slot: getEquipmentType(bag[i]),
          location: 'storage',
          owner: null,
          ownerId: null,
          locked: false
        });
      }
    }
    var members = gameState.members || [];
    var slots = slot ? [slot] : ['weapon', 'armor'];
    for (var m = 0; m < members.length; m++) {
      var equipment = members[m].equipment || {};
      for (var s = 0; s < slots.length; s++) {
        var equipped = equipment[slots[s]];
        if (!equipped) continue;
        options.push({
          item: equipped,
          slot: slots[s],
          location: 'equipped',
          owner: members[m].name,
          ownerId: members[m].id,
          locked: members[m].status === 'mission'
        });
      }
    }
    return options;
  },

  equipMember: function (gameState, memberId, itemId, slot, sourceMemberId) {
    if (slot !== 'weapon' && slot !== 'armor') return { success: false, reason: '装备槽位无效' };
    var member = findMember(gameState, memberId);
    if (!member) return { success: false, reason: '未找到该成员' };
    if (member.status === 'mission') return { success: false, reason: '任务中的成员无法调整装备' };

    var removed = null;
    var sourceMember = null;
    if (sourceMemberId) {
      sourceMember = findMember(gameState, sourceMemberId);
      if (!sourceMember) return { success: false, reason: '未找到装备使用者' };
      if (sourceMember === member) return { success: false, reason: '该装备已由当前成员使用' };
      if (sourceMember.status === 'mission') return { success: false, reason: '任务中成员的装备无法转移' };
      var sourceEquipment = sourceMember.equipment || {};
      var sourceItem = sourceEquipment[slot];
      if (!sourceItem || (sourceItem.id !== itemId && sourceItem.instanceId !== itemId)) {
        return { success: false, reason: '原成员已不再使用该装备' };
      }
      removed = MemberSystem.unequipItem(sourceMember, slot);
    } else {
      var available = this.getAvailableEquipment(gameState, slot);
      var selected = null;
      for (var i = 0; i < available.length; i++) {
        if (available[i].id === itemId || available[i].instanceId === itemId) {
          selected = available[i];
          break;
        }
      }
      if (!selected) return { success: false, reason: '仓库中没有该装备' };
      removed = EconomySystem.removeItem(gameState, selected.instanceId || selected.id);
      if (!removed) return { success: false, reason: '装备取出失败' };
    }

    var previous = MemberSystem.equipItem(member, removed, slot);
    if (previous) EconomySystem.addItem(gameState, previous);
    return { success: true, member: member, equipped: removed, previous: previous, sourceMember: sourceMember };
  },

  unequipMember: function (gameState, memberId, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return { success: false, reason: '装备槽位无效' };
    var member = findMember(gameState, memberId);
    if (!member) return { success: false, reason: '未找到该成员' };
    if (member.status === 'mission') return { success: false, reason: '任务中的成员无法调整装备' };
    var removed = MemberSystem.unequipItem(member, slot);
    if (!removed) return { success: false, reason: '该槽位当前没有装备' };
    EconomySystem.addItem(gameState, removed);
    return { success: true, member: member, removed: removed };
  },

  getMaterialEntries: function (gameState) {
    var inventory = gameState.inventory || {};
    var result = [];
    for (var i = 0; i < MATERIALS.length; i++) {
      var entry = cloneEntry(MATERIALS[i]);
      entry.value = inventory[entry.key] || 0;
      if (entry.value > 0) result.push(entry);
    }

    var meals = CanteenSystem.getRecipes(gameState);
    for (var m = 0; m < meals.length; m++) {
      if (meals[m].stock <= 0) continue;
      var recipe = meals[m].recipe;
      result.push({
        key: 'meal_' + recipe.id,
        name: recipe.name,
        category: '已制作餐食 · Lv.' + recipe.level,
        detail: '全员体力 +' + recipe.stamina + ' · 士气 +' + recipe.morale + ' · 战力 +' + Math.round(recipe.power * 100) + '%',
        value: meals[m].stock,
        color: '#7b9b75'
      });
    }

    var fragments = gameState.fragments || {};
    var fragmentKeys = Object.keys(fragments);
    var fragmentTotal = 0;
    var fragmentTypes = 0;
    for (var f = 0; f < fragmentKeys.length; f++) {
      if ((fragments[fragmentKeys[f]] || 0) <= 0) continue;
      fragmentTotal += fragments[fragmentKeys[f]];
      fragmentTypes++;
    }
    if (fragmentTotal > 0) {
      result.push({
        key: 'fragments', name: '角色碎片', category: '角色成长',
        detail: fragmentTypes + '名角色拥有可用碎片，可在角色档案中升星',
        value: fragmentTotal, color: '#8b6ca8'
      });
    }
    var blueprintCount = (gameState.unlockedBlueprints || []).length;
    if (blueprintCount > 0) {
      result.push({
        key: 'blueprints', name: '已解锁图纸', category: '工坊资料',
        detail: '在维修工坊中用于制造装备与弹药',
        value: blueprintCount, color: '#b69b68'
      });
    }
    return result;
  },

  getEquipmentEntries: function (gameState) {
    var groups = {};
    var bag = gameState.equipmentBag || [];
    for (var i = 0; i < bag.length; i++) addEquipment(groups, bag[i], 'storage');

    var members = gameState.members || [];
    for (var m = 0; m < members.length; m++) {
      var equipment = members[m].equipment || {};
      addEquipment(groups, equipment.weapon, 'equipped', members[m].name, 'weapon');
      addEquipment(groups, equipment.armor, 'equipped', members[m].name, 'armor');
    }

    var inventory = gameState.inventory || {};
    var ids = Object.keys(groups);
    var result = [];
    for (var g = 0; g < ids.length; g++) {
      var group = groups[ids[g]];
      group.total = group.storage + group.equipped;
      group.ammo = group.ammoType ? (inventory[group.ammoType] || 0) : null;
      result.push(group);
    }
    result.sort(function (a, b) {
      var tierDiff = (TIER_ORDER[b.tier] || 0) - (TIER_ORDER[a.tier] || 0);
      if (tierDiff !== 0) return tierDiff;
      return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
    });
    return result;
  },

  getSummary: function (gameState) {
    var equipment = this.getEquipmentEntries(gameState);
    var equipmentTotal = 0;
    var equippedTotal = 0;
    for (var i = 0; i < equipment.length; i++) {
      equipmentTotal += equipment[i].total;
      equippedTotal += equipment[i].equipped;
    }
    return {
      money: gameState.money || 0,
      gems: gameState.gems || 0,
      equipmentTotal: equipmentTotal,
      equippedTotal: equippedTotal
    };
  }
};

module.exports = InventorySystem;

};

__modules["js/systems/team-view.js"] = function(module, exports, require) {
var MemberSystem = require('./member');
var StarSystem = require('./star');

function getStatus(member) {
  if (member && member.injury) return 'injured';
  var status = member && member.status || 'idle';
  return status === 'injured' ? 'idle' : status;
}

function hasUnlockedTrait(member, traitName) {
  var traits = MemberSystem.getUnlockedTraits(member);
  for (var i = 0; i < traits.length; i++) {
    if (traits[i].name === traitName) return true;
  }
  return false;
}

function compareNumber(first, second, direction) {
  if (first === second) return 0;
  return direction === 'asc' ? first - second : second - first;
}

var TeamViewSystem = {
  getStatus: getStatus,

  getTraitNames: function (members) {
    var names = [];
    members = members || [];
    for (var i = 0; i < members.length; i++) {
      var traits = MemberSystem.getUnlockedTraits(members[i]);
      for (var j = 0; j < traits.length; j++) {
        if (names.indexOf(traits[j].name) === -1) names.push(traits[j].name);
      }
    }
    return names.sort();
  },

  apply: function (gameState, members, options) {
    options = options || {};
    var result = (members || []).filter(function (member) {
      if (options.star && StarSystem.getStar(member) !== Number(options.star)) return false;
      if (options.status && options.status !== 'all' && getStatus(member) !== options.status) return false;
      if (options.trait && options.trait !== 'all' && !hasUnlockedTrait(member, options.trait)) return false;
      return true;
    });
    var sort = options.sort || 'default';
    if (sort === 'default') return result;
    var parts = sort.split('_');
    var key = parts[0];
    var direction = parts[1] || 'desc';
    result.sort(function (first, second) {
      var firstValue = key === 'star'
        ? StarSystem.getStar(first)
        : MemberSystem.getCombatPower(first, gameState);
      var secondValue = key === 'star'
        ? StarSystem.getStar(second)
        : MemberSystem.getCombatPower(second, gameState);
      var compared = compareNumber(firstValue, secondValue, direction);
      if (compared !== 0) return compared;
      return String(first.name || '').localeCompare(String(second.name || ''));
    });
    return result;
  }
};

module.exports = TeamViewSystem;

};

__modules["js/config/ads.js"] = function(module, exports, require) {
module.exports = {
  // 在 TapTap 开发者中心创建激励视频广告位后填写真实 adUnitId。
  rewardedTenPullAdUnitId: ''
};

};

__modules["js/systems/ad.js"] = function(module, exports, require) {
var AdConfig = require('../config/ads');

var AD_TYPES = {
  rewarded_ten_pull: { limit: 1, label: '广告免费十连' }
};

var rewardedAd = null;
var isShowing = false;
var configuredAdUnitId = '';

function isBrowserPreview() {
  return typeof tap !== 'undefined' && !!tap.__isBrowserShim;
}

function getAdUnitId() {
  return configuredAdUnitId || AdConfig.rewardedTenPullAdUnitId || (isBrowserPreview() ? 'preview_rewarded_ten_pull' : '');
}

function removeCloseListener(listener) {
  if (rewardedAd && typeof rewardedAd.offClose === 'function') rewardedAd.offClose(listener);
}

var AdSystem = {
  configure: function (adUnitId) {
    configuredAdUnitId = String(adUnitId || '');
    this.destroy();
  },

  init: function () {
    if (rewardedAd) return true;
    var adUnitId = getAdUnitId();
    if (!adUnitId || typeof tap === 'undefined' || typeof tap.createRewardedVideoAd !== 'function') return false;
    try {
      rewardedAd = tap.createRewardedVideoAd({ adUnitId: adUnitId });
      rewardedAd.onLoad(function () {
        console.log('[Ad] Rewarded video loaded');
      });
      rewardedAd.onError(function (err) {
        console.error('[Ad] Load error:', err);
      });
      if (typeof rewardedAd.load === 'function') rewardedAd.load().catch(function () {});
      return true;
    } catch (error) {
      console.error('[Ad] Init failed:', error);
      rewardedAd = null;
      return false;
    }
  },

  showRewardedAd: function (callback) {
    if (isShowing) {
      if (callback) callback(false, '广告正在播放，请勿重复操作');
      return;
    }
    if (!this.init() || !rewardedAd) {
      if (callback) callback(false, '激励视频广告位尚未配置');
      return;
    }

    var handled = false;
    isShowing = true;
    function finish(success, reason) {
      if (handled) return;
      handled = true;
      isShowing = false;
      removeCloseListener(onClose);
      if (callback) callback(success, reason || '');
      if (rewardedAd && typeof rewardedAd.load === 'function') rewardedAd.load().catch(function () {});
    }
    function onClose(res) {
      var completed = !!(res && res.isEnded === true);
      finish(completed, completed ? '' : '需要完整观看视频才能获得十连奖励');
    }

    rewardedAd.onClose(onClose);
    rewardedAd.show().catch(function () {
      return rewardedAd.load().then(function () {
        return rewardedAd.show();
      }).catch(function () {
        finish(false, '广告暂时无法播放，请稍后再试');
      });
    });
  },

  isConfigured: function () {
    return !!getAdUnitId();
  },

  canShowAd: function (type, gameState) {
    var def = AD_TYPES[type];
    if (!def || !this.isConfigured()) return false;
    this._resetIfNewDay(gameState);
    var counts = gameState.adCounts || {};
    return (counts[type] || 0) < def.limit;
  },

  recordAdView: function (type, gameState) {
    this._resetIfNewDay(gameState);
    if (!gameState.adCounts) gameState.adCounts = {};
    gameState.adCounts[type] = (gameState.adCounts[type] || 0) + 1;
  },

  getRemainingCount: function (type, gameState) {
    var def = AD_TYPES[type];
    if (!def) return 0;
    this._resetIfNewDay(gameState);
    var used = gameState.adCounts && gameState.adCounts[type] || 0;
    return Math.max(0, def.limit - used);
  },

  destroy: function () {
    if (rewardedAd && typeof rewardedAd.destroy === 'function') rewardedAd.destroy();
    rewardedAd = null;
    isShowing = false;
  },

  _resetIfNewDay: function (gameState) {
    if (!gameState.adCounts) {
      gameState.adCounts = { lastResetDay: gameState.day || 1 };
      return;
    }
    var currentDay = gameState.day || 1;
    if (gameState.adCounts.lastResetDay !== currentDay) {
      var keys = Object.keys(AD_TYPES);
      for (var i = 0; i < keys.length; i++) gameState.adCounts[keys[i]] = 0;
      gameState.adCounts.lastResetDay = currentDay;
    }
  }
};

module.exports = AdSystem;

};

__modules["js/scenes/camp-scene.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var Storage = require('../core/storage');
var GameLoop = require('../core/game-loop');
var NightEventSystem = require('../systems/night-event');
var CombatSystem = require('../systems/combat');
var NightScene = require('./night-scene');
var StorySystem = require('../systems/story');
var UI = require('../ui/ui-manager');
var List = require('../ui/list');
var MemberSystem = require('../systems/member');
var StarSystem = require('../systems/star');
var AvatarLoader = require('../core/avatar-loader');
var TraitIconLoader = require('../core/trait-icon-loader');
var Characters = require('../data/characters');
var BuildingSystem = require('../systems/building');
var BuildingData = require('../data/buildings');
var MissionSystem = require('../systems/mission');
var GachaSystem = require('../systems/gacha');
var MerchantSystem = require('../systems/merchant');
var ResidenceSystem = require('../systems/residence');
var TreatmentSystem = require('../systems/treatment');
var DefenseSystem = require('../systems/defense');
var CanteenSystem = require('../systems/canteen');
var WorkshopSystem = require('../systems/workshop');
var EconomySystem = require('../systems/economy');
var SalvageSystem = require('../systems/salvage');
var InventorySystem = require('../systems/inventory');
var TeamViewSystem = require('../systems/team-view');
var AdSystem = require('../systems/ad');
var CampVisuals = require('../ui/camp-visuals');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;

// Building definitions
var BUILDING_DEFS = [
  { key: 'tent',      name: '医疗帐篷', code: 'MED', color: '#7b9b75' },
  { key: 'dormitory', name: '成员宿舍', code: 'HAB', color: '#b69b68' },
  { key: 'command',   name: '指挥中心', code: 'OPS', color: '#d4a44d' },
  { key: 'radio',     name: '短波电台', code: 'COM', color: '#6f9191' },
  { key: 'tower',     name: '警戒哨塔', code: 'SEC', color: '#c9513d' },
  { key: 'canteen',   name: '营地食堂', code: 'LOG', color: '#9b8c5c' },
  { key: 'workshop',  name: '维修工坊', code: 'ENG', color: '#9c806b' },
  { key: 'wall',      name: '外围防线', code: 'DEF', color: '#8b8170' },
];

// Layout constants
var STATUS_BAR_Y = 0;
var STATUS_BAR_H = 88;
var RESOURCE_Y = 96;
var RESOURCE_H = 60;
var THREAT_Y = 170;
var THREAT_H = 104;

var GRID_TOP = 304;
var GRID_BOTTOM = 1062;
var GRID_COLS = 2;
var GRID_ROWS = 4;
var GRID_PAD_X = 24;
var GRID_PAD_Y = 0;
var GRID_GAP_X = 14;
var GRID_GAP_Y = 14;

var OPS_Y = 1080;
var OPS_H = 94;
var NAV_Y = 1218;
var NAV_H = 100;
var NAV_PAD_X = 24;
var NAV_GAP = 12;

var NAV_BUTTONS = [
  { id: 'nav_team', icon: 'team', label: '小队' },
  { id: 'nav_bag', icon: 'bag', label: '物资' },
  { id: 'nav_save', icon: 'save', label: '存档' },
  { id: 'nav_endday', icon: 'endday', label: '入夜' },
];

var SPECIALTY_NAMES = {
  warrior: '战斗', doctor: '医疗', artisan: '工匠',
  scout: '侦察', chef: '烹饪', leader: '领导',
  shooter: '射击', lucky: '幸运'
};

var RARITY_BG = {
  N: '#555555', R: '#2A5EA8', SR: '#6E3B9E', SSR: '#C77E0A'
};

var MEMBER_STATUS_NAMES = {
  idle: '空闲', mission: '任务中', guard: '守卫中',
  injured: '受伤', growing: '成长中', resting: '休息中'
};

var INJURY_NAMES = { light: '轻伤', heavy: '重伤', infected: '感染' };
var EQUIPMENT_BONUS_NAMES = { atk: '攻击', def: '防御', hp: '生命' };
var MATERIAL_NAMES = {
  wood: '木材', steel: '钢铁', cloth: '布料', food: '基础食材',
  medkit: '医疗包', bandage: '简易绷带', herb: '草药', herbalMedicine: '药草敷剂', electronics: '电子元件',
  lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹', money: '金币', gems: '钻石'
};

function measureDesignText(text, fontSize, bold) {
  if (!Renderer.ctx || !text) return 0;
  var ctx = Renderer.ctx;
  ctx.save();
  ctx.font = (bold ? 'bold ' : '') + Renderer.s(fontSize) + 'px sans-serif';
  var width = ctx.measureText(text).width / Renderer.scale;
  ctx.restore();
  return width;
}

function drawRatedName(name, rating, x, y, maxWidth, nameSize, ratingSize) {
  var gap = 10;
  var ratingWidth = measureDesignText(rating, ratingSize, true);
  var nameWidth = Math.max(20, maxWidth - ratingWidth - gap);
  var naturalNameWidth = Math.min(nameWidth, measureDesignText(name, nameSize, true));
  Renderer.drawText(name, x, y, {
    fontSize: nameSize, color: COLORS.white, bold: true, maxWidth: nameWidth
  });
  Renderer.drawText(rating, x + naturalNameWidth + gap, y + Math.max(1, Math.round((nameSize - ratingSize) / 2)), {
    fontSize: ratingSize, color: COLORS.amber, bold: true, maxWidth: ratingWidth
  });
}

function drawRoundedImageCover(image, x, y, w, h, radius) {
  if (!image) return false;
  var ctx = Renderer.ctx;
  var iw = image.width || 0;
  var ih = image.height || 0;
  if (!ctx || !iw || !ih) return false;

  var srcX = 0;
  var srcY = 0;
  var srcW = iw;
  var srcH = ih;
  var targetRatio = w / h;
  var sourceRatio = iw / ih;
  if (sourceRatio > targetRatio) {
    srcW = ih * targetRatio;
    srcX = (iw - srcW) / 2;
  } else {
    srcH = iw / targetRatio;
    srcY = (ih - srcH) / 2;
  }

  var sx = Renderer.s(x);
  var sy = Renderer.s(y);
  var sw = Renderer.s(w);
  var sh = Renderer.s(h);
  var sr = Renderer.s(radius || 0);
  ctx.save();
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
  ctx.drawImage(image, srcX, srcY, srcW, srcH, sx, sy, sw, sh);
  ctx.restore();
  return true;
}

function drawCharacterPortrait(subject, x, y, w, h, radius) {
  var charId = subject && (subject.charId || subject.id);
  var image = AvatarLoader.load(charId);
  if (drawRoundedImageCover(image, x, y, w, h, radius)) return;
  Renderer.fillGradientRect(x, y, w, h, COLORS.surfaceRaised, COLORS.bgDeep);
  Renderer.drawRoundRect(x, y, w, h, radius || 0, null, RARITY_BG[subject && subject.rarity] || COLORS.grayMid);
}

function drawTraitIcon(subject, x, y, size, borderColor, trait, locked) {
  var charId = subject && (subject.charId || subject.id);
  var image = TraitIconLoader.loadTrait(charId, trait);
  Renderer.drawRoundRect(x, y, size, size, 7, COLORS.bgDeep, locked ? COLORS.grayDark : (borderColor || COLORS.panelBorder));
  if (image) {
    var drawContext = Renderer.ctx;
    drawContext.save();
    if (locked) drawContext.filter = 'grayscale(1) brightness(0.42)';
    Renderer.drawImage(image, x + 4, y + 4, size - 8, size - 8);
    drawContext.restore();
  }
  if (locked) {
    Renderer.fillRect(x + 3, y + 3, size - 6, size - 6, 'rgba(8,11,10,0.38)');
    Renderer.drawRoundRect(x + size - 27, y + 4, 23, 18, 3, COLORS.grayDark, null);
    Renderer.drawText((trait && trait.unlockStar || 1) + '★', x + size - 15, y + 13, {
      fontSize: 10, color: COLORS.grayLight, align: 'center', baseline: 'middle', bold: true
    });
  }
}

function create(gameState) {
  var state = gameState;
  var gachaOverlayRender = null;
  var gachaOverlayActive = false;
  var gachaRevealState = null;
  var teamList = null;
  var teamViewState = { sort: 'default', star: 0, trait: 'all', status: 'all' };
  var starOverlayRender = null;
  var starOverlayState = null;

  // Pre-computed grid slot rects
  var slotWidth = (DW - GRID_PAD_X * 2 - GRID_GAP_X * (GRID_COLS - 1)) / GRID_COLS;
  var gridH = GRID_BOTTOM - GRID_TOP;
  var slotHeight = (gridH - GRID_PAD_Y * 2 - GRID_GAP_Y * (GRID_ROWS - 1)) / GRID_ROWS;

  function getSlotRect(col, row) {
    var x = GRID_PAD_X + col * (slotWidth + GRID_GAP_X);
    var y = GRID_TOP + GRID_PAD_Y + row * (slotHeight + GRID_GAP_Y);
    return { x: x, y: y, w: slotWidth, h: slotHeight };
  }

  // Nav button rects
  var navBtnW = (DW - NAV_PAD_X * 2 - NAV_GAP * (NAV_BUTTONS.length - 1)) / NAV_BUTTONS.length;

  function getNavRect(index) {
    var x = NAV_PAD_X + index * (navBtnW + NAV_GAP);
    return { x: x, y: NAV_Y, w: navBtnW, h: NAV_H };
  }

  // --- Scene methods ---

  function init() {}

  function onEnter() {
    Input.clearAllRegions();
    var admission = TreatmentSystem.autoAdmitInjured(state);
    if (admission.admitted.length > 0) Storage.save(state);
    registerBuildingRegions();
    registerNavRegions();
    registerSettingsButton();
    if (MerchantSystem.isAvailable(state)) {
      handleMerchant(0);
    }
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update(dt) {
    if (gachaOverlayActive && gachaRevealState) {
      gachaRevealState.elapsed += dt || 0;
      if (gachaRevealState.elapsed >= 1.2) {
        gachaRevealState.phase = 'reveal';
      }
    }
    if (teamOverlayActive && teamList) teamList.update(dt || 0);
    UI.update(dt);
  }

  function render() {
    Renderer.clear();
    renderBackground();
    renderStatusBar();
    renderResourceBar();
    renderThreatPanel();
    renderBuildingGrid();
    renderOperationsStrip();
    renderNavBar();
    if (teamOverlayActive && teamOverlayRender) {
      teamOverlayRender();
    }
    if (starOverlayState && starOverlayRender) {
      starOverlayRender();
    }
    if (gachaOverlayActive && gachaOverlayRender) {
      gachaOverlayRender();
    }
    UI.render();
  }

  // --- Rendering ---

  function renderBackground() {
    CampVisuals.drawCampBackdrop(state.day || 1);
  }

  function renderCurrencyChip(type, label, value, x, y, color) {
    Renderer.drawRoundRect(x, y, 130, 28, 4, 'rgba(27,34,31,0.98)', 'rgba(174,157,111,0.42)');
    CampVisuals.drawResourceIcon(type, x + 17, y + 14, 17, color);
    Renderer.drawText(label + ' ' + String(Math.max(0, Number(value) || 0)), x + 32, y + 5, {
      fontSize: 16, color: COLORS.white, bold: true, maxWidth: 92
    });
  }

  function renderStatusBar() {
    Renderer.fillRect(0, 0, DW, STATUS_BAR_H, 'rgba(13,16,15,0.96)');
    Renderer.fillRect(0, STATUS_BAR_H - 2, DW, 2, 'rgba(212,164,77,0.42)');
    Renderer.drawText('CAMP 07 / DAY ' + state.day, 24, 15, {
      fontSize: 18, color: COLORS.amber, bold: true
    });
    Renderer.drawText('白昼行动阶段', 24, 42, {
      fontSize: 27, color: COLORS.white, bold: true
    });
    Renderer.drawText('最终目标 · 坚持到第' + StorySystem.getSurvivalTargetDay() + '天', 230, 48, {
      fontSize: 15, color: COLORS.amber, bold: true, maxWidth: 270
    });

    renderCurrencyChip('gems', '钻石', state.gems, 500, 10, '#7da6a9');
    renderCurrencyChip('money', '金币', state.money, 500, 44, COLORS.amber);

    Renderer.drawRoundRect(DW - 70, 17, 48, 48, 4, COLORS.surface, 'rgba(174,157,111,0.34)');
    CampVisuals.drawNavIcon('settings', DW - 46, 41, COLORS.grayLight);
  }

  function renderResourceBar() {
    var resources = [
      { key: 'food', label: '食材', value: state.inventory && state.inventory.food || 0, color: '#9b9b65' },
      { key: 'wood', label: '木材', value: state.inventory && state.inventory.wood || 0, color: '#aa7958' },
      { key: 'steel', label: '钢铁', value: state.inventory && state.inventory.steel || 0, color: '#8b9894' },
      { key: 'medkit', label: '医疗', value: state.inventory && state.inventory.medkit || 0, color: '#b96759' }
    ];
    var gap = 10;
    var chipW = (DW - 48 - gap * 3) / 4;
    for (var i = 0; i < resources.length; i++) {
      var x = 24 + i * (chipW + gap);
      Renderer.drawRoundRect(x, RESOURCE_Y, chipW, RESOURCE_H, 4, 'rgba(27,34,31,0.94)', 'rgba(174,157,111,0.26)');
      CampVisuals.drawResourceIcon(resources[i].key, x + 25, RESOURCE_Y + 30, 24, resources[i].color);
      Renderer.drawText(resources[i].label, x + 46, RESOURCE_Y + 9, {
        fontSize: 15, color: COLORS.grayMid
      });
      Renderer.drawText(resources[i].value, x + 46, RESOURCE_Y + 28, {
        fontSize: 22, color: COLORS.white, bold: true
      });
    }
  }

  function renderThreatPanel() {
    var defense = DefenseSystem.getDefenseTotal(state);
    var forecast = CombatSystem.getNightThreatForecast(state.day || 1);
    var ratio = forecast.max > 0 ? Math.min(1, defense / forecast.max) : 1;
    var ready = defense >= forecast.max;
    Renderer.drawRoundRect(24, THREAT_Y, 702, THREAT_H, 5, 'rgba(25,31,28,0.96)', ready ? 'rgba(111,152,112,0.65)' : 'rgba(201,81,61,0.72)');
    Renderer.fillRect(24, THREAT_Y, 7, THREAT_H, ready ? COLORS.success : COLORS.danger);
    Renderer.drawText(ready ? '防线稳定' : '夜袭风险', 48, THREAT_Y + 16, {
      fontSize: 24, color: ready ? COLORS.success : COLORS.danger, bold: true
    });
    Renderer.drawText('营地防御 ' + defense, 48, THREAT_Y + 53, {
      fontSize: 18, color: COLORS.grayLight
    });
    Renderer.drawText('威胁预估 ' + forecast.min + '-' + forecast.max, 702, THREAT_Y + 18, {
      fontSize: 18, color: COLORS.grayLight, align: 'right'
    });
    Renderer.drawRoundRect(318, THREAT_Y + 57, 384, 14, 7, COLORS.grayDark, null);
    Renderer.drawRoundRect(318, THREAT_Y + 57, Math.max(12, 384 * ratio), 14, 7,
      ready ? COLORS.success : COLORS.danger, null);
    Renderer.drawText(ready ? '预计可抵御今晚袭击' : '建议增加守卫或升级防线', 702, THREAT_Y + 78, {
      fontSize: 16, color: COLORS.grayMid, align: 'right'
    });
  }

  function renderBuildingGrid() {
    for (var i = 0; i < BUILDING_DEFS.length; i++) {
      var def = BUILDING_DEFS[i];
      var col = i % GRID_COLS;
      var row = Math.floor(i / GRID_COLS);
      var r = getSlotRect(col, row);
      var building = state.buildings[def.key];
      var level = building ? building.level : 0;
      var locked = level === 0;

      var status = getBuildingStatus(def.key, level);
      var bgColor = locked ? 'rgba(24, 27, 25, 0.78)' : 'rgba(27,34,31,0.96)';
      var borderColor = locked ? COLORS.grayDark : COLORS.panelBorder;
      Renderer.drawRoundRect(r.x, r.y, r.w, r.h, 5, bgColor, borderColor);
      Renderer.fillRect(r.x, r.y, 5, r.h, locked ? COLORS.grayDark : def.color);

      if (locked) {
        Renderer.drawText(def.code, r.x + 22, r.y + 20, {
          fontSize: 16, color: COLORS.grayMid, bold: true
        });
        Renderer.drawText(def.name, r.x + 22, r.y + 52, {
          fontSize: 24, color: COLORS.grayMid, bold: true
        });
        Renderer.drawText('设施未启用', r.x + 22, r.y + 100, {
          fontSize: 18, color: COLORS.grayDark
        });
      } else {
        Renderer.drawRoundRect(r.x + 18, r.y + 18, 82, 82, 4, 'rgba(8,12,10,0.55)', 'rgba(174,157,111,0.2)');
        CampVisuals.drawFacilityIcon(def.key, r.x + 59, r.y + 59, 62, def.color, COLORS.amber);
        Renderer.drawText(def.code, r.x + 18, r.y + 115, {
          fontSize: 14, color: def.color, bold: true
        });
        Renderer.drawText(def.name, r.x + 116, r.y + 18, {
          fontSize: 23, color: COLORS.white, bold: true, maxWidth: r.w - 182
        });
        Renderer.drawRoundRect(r.x + r.w - 60, r.y + 17, 44, 26, 3, 'rgba(212,164,77,0.14)', null);
        Renderer.drawText('L' + level, r.x + r.w - 38, r.y + 30, {
          fontSize: 15, color: COLORS.amber, align: 'center', baseline: 'middle', bold: true
        });
        Renderer.drawText(status.primary, r.x + 116, r.y + 58, {
          fontSize: 18, color: status.attention ? COLORS.amber : COLORS.grayLight, maxWidth: r.w - 132
        });
        Renderer.drawText(status.secondary, r.x + 116, r.y + 86, {
          fontSize: 15, color: COLORS.grayMid, maxWidth: r.w - 132
        });
        for (var bar = 0; bar < 4; bar++) {
          Renderer.fillRect(r.x + 116 + bar * 45, r.y + r.h - 25, 34, 5, bar < level ? def.color : COLORS.grayDark);
        }
        if (status.attention) Renderer.drawCircle(r.x + r.w - 22, r.y + r.h - 23, 5, COLORS.amber, null);
      }
    }
  }

  function getBuildingStatus(key, level) {
    var data = BuildingData[key] && BuildingData[key].levels[level] || {};
    var members = state.members || [];
    if (key === 'tent') {
      var patients = TreatmentSystem.getPatients(state).length;
      return { primary: patients + '/' + (data.treatSlots || 1) + ' 床位使用中', secondary: patients ? '伤员正在接受治疗' : '医疗床位可用', attention: patients > 0 };
    }
    if (key === 'dormitory') {
      return { primary: members.length + '/' + ResidenceSystem.getCapacity(state) + ' 居民', secondary: '每晚恢复 ' + (data.staminaRecovery || 0) + ' 体力', attention: members.length >= ResidenceSystem.getCapacity(state) };
    }
    if (key === 'command') {
      var missions = MissionSystem.getAvailableMissions(state).length;
      var active = (state.activeMissions || []).length;
      return { primary: missions + ' 个任务待派遣', secondary: active + '/' + (data.missionSlots || 5) + ' 小队执行中', attention: missions > 0 };
    }
    if (key === 'radio') {
      var free = !!state.freeRecruit || GachaSystem.hasFreePull(state);
      var adPull = AdSystem.getRemainingCount('rewarded_ten_pull', state) > 0;
      return {
        primary: free ? '免费招募可用' : (adPull ? '广告免费十连可用' : '等待新信号'),
        secondary: 'SR ' + Math.round((data.srRate || 0) * 100) + '% · SSR ' + Math.round((data.ssrRate || 0) * 100) + '%',
        attention: free || adPull
      };
    }
    if (key === 'tower') {
      var guards = DefenseSystem.getGuards(state).length;
      return { primary: guards + '/' + DefenseSystem.getGuardCapacity(state) + ' 守卫值勤', secondary: '哨塔防御 ' + (data.defense || 0), attention: guards < DefenseSystem.getGuardCapacity(state) };
    }
    if (key === 'canteen') {
      var ate = state.lastMealDay === (state.day || 1);
      return {
        primary: CanteenSystem.getTotalMealStock(state) + ' 份餐食已备',
        secondary: ate ? '今日已完成用餐' : '食材 ' + (state.inventory && state.inventory.food || 0) + ' · 等待开餐',
        attention: !ate
      };
    }
    if (key === 'workshop') {
      return { primary: WorkshopSystem.getBlueprints(state).length + ' 张图纸可用', secondary: (state.equipmentBag || []).length + ' 件装备待分配', attention: (state.equipmentBag || []).length > 0 };
    }
    return { primary: '营地总防御 ' + DefenseSystem.getDefenseTotal(state), secondary: data.autoDamage ? '电网自动伤害已启用' : '被动抵御夜间袭击', attention: false };
  }

  function renderOperationsStrip() {
    var idle = 0;
    var injured = 0;
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (!members[i].injury && (!members[i].status || members[i].status === 'idle')) idle++;
      if (members[i].injury) injured++;
    }
    var survival = StorySystem.getSurvivalProgress(state);
    var stats = [
      { label: '空闲成员', value: idle },
      { label: '远征小队', value: (state.activeMissions || []).length },
      { label: '待治伤员', value: injured },
      { label: '生存目标', value: survival.currentDay + ' / ' + survival.targetDay }
    ];
    Renderer.drawRoundRect(24, OPS_Y, 702, OPS_H, 4, 'rgba(20,26,23,0.94)', 'rgba(174,157,111,0.25)');
    for (var s = 0; s < stats.length; s++) {
      var x = 24 + s * 175.5;
      if (s > 0) Renderer.fillRect(x, OPS_Y + 18, 1, 58, 'rgba(174,157,111,0.2)');
      Renderer.drawText(stats[s].value, x + 88, OPS_Y + 16, {
        fontSize: 27, color: COLORS.white, align: 'center', bold: true
      });
      Renderer.drawText(stats[s].label, x + 88, OPS_Y + 54, {
        fontSize: 16, color: COLORS.grayMid, align: 'center'
      });
    }
  }

  function renderNavBar() {
    Renderer.fillRect(0, NAV_Y - 12, DW, NAV_H + 28, 'rgba(11,14,13,0.98)');

    for (var i = 0; i < NAV_BUTTONS.length; i++) {
      var btn = NAV_BUTTONS[i];
      var r = getNavRect(i);
      var isEnd = btn.id === 'nav_endday';
      Renderer.drawRoundRect(r.x, r.y, r.w, r.h, 5,
        isEnd ? 'rgba(201,81,61,0.9)' : COLORS.surface,
        isEnd ? COLORS.danger : 'rgba(174,157,111,0.34)');
      CampVisuals.drawNavIcon(btn.icon, r.x + r.w / 2, r.y + 34, isEnd ? COLORS.white : COLORS.grayLight);
      Renderer.drawText(btn.label, r.x + r.w / 2, r.y + 73, {
        fontSize: 19, color: isEnd ? COLORS.white : COLORS.grayLight, align: 'center', baseline: 'middle', bold: true,
      });
    }
  }

  // --- Input registration ---

  function registerBuildingRegions() {
    for (var i = 0; i < BUILDING_DEFS.length; i++) {
      (function (index) {
        var def = BUILDING_DEFS[index];
        var col = index % GRID_COLS;
        var row = Math.floor(index / GRID_COLS);
        var r = getSlotRect(col, row);
        Input.addTouchRegion('building_' + def.key, r.x, r.y, r.w, r.h, function () {
          if (UI.hasOverlay()) return;
          handleBuildingTap(def.key);
        });
      })(i);
    }
  }

  function handleBuildingTap(key) {
    var building = state.buildings[key];
    var level = building ? building.level : 0;
    var data = BuildingData[key];
    if (!data) return;

    if (level === 0) {
      // Try to build
      if (BuildingSystem.canBuild(state, key)) {
        var costData = data.levels[1].cost;
        var costText = costData ? formatCost(costData) : '免费';
        UI.showDialog({
          title: '建造 ' + data.name,
          message: data.desc + '\n消耗: ' + costText,
          buttons: [
            { text: '建造', callback: function () {
              BuildingSystem.build(state, key);
              Storage.save(state);
            }},
            { text: '取消' }
          ]
        });
      } else {
        UI.showDialog({
          title: data.name + '尚未启用',
          message: '暂时无法建造\n材料不足',
          buttons: [{ text: '确定' }]
        });
      }
      return;
    }

    // Already built — show building info
    var levelData = data.levels[level];
    var lines = [data.desc, '等级: Lv.' + level + ' / ' + 4, levelData.desc];

    var buttons = [];

    // Specific building actions
    if (key === 'tent') {
      var patients = TreatmentSystem.getPatients(state).length;
      lines.push('治疗中: ' + patients + ' / ' + (levelData.treatSlots || 1));
      buttons.push({ text: '管理治疗', callback: function () { handleTreatment(); } });
    } else if (key === 'dormitory') {
      lines.push('小队人数: ' + (state.members || []).length + ' / ' + ResidenceSystem.getCapacity(state));
      lines.push('每晚恢复体力: ' + levelData.staminaRecovery);
    } else if (key === 'command') {
      var active = (state.activeMissions || []).length;
      var slots = levelData.missionSlots || 5;
      lines.push('进行中: ' + active + ' / ' + slots);
      lines.push('今日剩余任务: ' + MissionSystem.getAvailableMissions(state).length + ' / 3');
      buttons.push({ text: '派遣', callback: function () { handleMissionDispatch(); } });
    } else if (key === 'radio') {
      var hasFreeRecruit = !!state.freeRecruit || GachaSystem.hasFreePull(state);
      var adTenPullRemaining = AdSystem.getRemainingCount('rewarded_ten_pull', state);
      var adTenPullAvailable = adTenPullRemaining > 0;
      lines.push(adTenPullAvailable ? '广告免费十连: 今日剩余1次' : '广告免费十连: 今日已领取');
      buttons.push({ text: hasFreeRecruit ? '免费单抽' : '单抽(10💎)', callback: function () {
        handleGachaPull(1);
      }});
      buttons.push({ text: '十连(90💎)', callback: function () { handleGachaPull(10); } });
      if (adTenPullAvailable) {
        buttons.push({ text: '观看广告 · 免费十连', callback: handleRewardedTenPull });
      }
    } else if (key === 'canteen') {
      lines.push('基础食材: ' + (state.inventory && state.inventory.food || 0));
      lines.push('已制作餐食: ' + CanteenSystem.getTotalMealStock(state) + '份');
      lines.push('当前解锁菜谱: ' + (levelData.recipeCount || 1) + '/4');
      lines.push(state.lastMealDay === (state.day || 1) ? '今日已用餐' : '今日尚未用餐');
      buttons.push({ text: '制作餐食', callback: function () { handleMealCraft(); } });
      buttons.push({ text: '选择用餐', callback: function () { handleMealServe(); } });
    } else if (key === 'tower') {
      var guards = DefenseSystem.getGuards(state).length;
      lines.push('守卫: ' + guards + ' / ' + DefenseSystem.getGuardCapacity(state));
      lines.push('当前营地防御: ' + DefenseSystem.getDefenseTotal(state));
      buttons.push({ text: '管理驻防', callback: function () { handleGuards(); } });
    } else if (key === 'workshop') {
      lines.push('已解锁图纸: ' + WorkshopSystem.getBlueprints(state).length);
      buttons.push({ text: '制造', callback: function () { handleWorkshop(0); } });
      if ((state.equipmentBag || []).length > 0) {
        buttons.push({ text: '装备', callback: function () { handleEquipmentBag(0); } });
      }
    } else if (key === 'wall') {
      lines.push('当前营地防御: ' + DefenseSystem.getDefenseTotal(state));
    }

    if (level < 4) {
      buttons.push({ text: '升级预览', callback: function () { showUpgradePreview(key); } });
    } else {
      lines.push('建筑已达到最高等级');
    }

    buttons.push({ text: '关闭' });

    UI.showDialog({
      title: data.name + ' · Lv.' + level,
      message: lines.join('\n'),
      buttons: buttons
    });
  }

  function getBuildingEffectLines(key, levelData) {
    if (!levelData) return [];
    if (key === 'tent') {
      return [
        '治疗床位: ' + levelData.treatSlots + '人',
        '治疗速度: ' + Math.round(levelData.healSpeedMod * 100) + '% · 感染治疗: ' + (levelData.canTreatInfection ? '可用' : '不可用'),
        '药品制作: ' + (levelData.medicineTier >= 2 ? '绷带、药草敷剂、医疗包' : '绷带、药草敷剂')
      ];
    }
    if (key === 'dormitory') {
      return [
        '成员上限: ' + levelData.capacity + '人',
        '每晚体力: +' + levelData.staminaRecovery + ' · 士气: +' + (levelData.moraleBonus || 0)
      ];
    }
    if (key === 'command') {
      return [
        '同时任务: ' + levelData.missionSlots + '个 · 每日刷新: ' + levelData.dailyMissionCount + '个',
        '高奖励概率: ' + Math.round(levelData.highRewardChance * 100) + '%'
      ];
    }
    if (key === 'radio') {
      return [
        'SR概率: ' + Math.round(levelData.srRate * 100) + '% · SSR概率: ' + Math.round(levelData.ssrRate * 100) + '%',
        '每日免费招募: ' + (levelData.freePull || 0) + '次'
      ];
    }
    if (key === 'tower') {
      return [
        '守卫岗位: ' + levelData.guardSlots + '人 · 基础防御: ' + levelData.defense,
        '守卫战力系数: ' + Math.round(levelData.guardPowerRate * 100) + '%'
      ];
    }
    if (key === 'canteen') {
      return [
        '可制作菜品: ' + levelData.recipeCount + '种',
        '最高菜品等级: Lv.' + levelData.mealTier + ' · ' + levelData.recipeName
      ];
    }
    if (key === 'workshop') {
      var tiers = { basic: '基础', medium: '中级', advanced: '高级', special: '特殊' };
      return [
        '制造等级: ' + (tiers[levelData.craftTier] || levelData.craftTier),
        '强化: ' + (levelData.canEnhance ? '已解锁' : '未解锁') + ' · 升星: ' + (levelData.canStarUp ? '已解锁' : '未解锁')
      ];
    }
    if (key === 'wall') {
      return [
        '基础防御: ' + levelData.defense,
        '自动伤害: ' + (levelData.autoDamage ? '已启用' : '未启用')
      ];
    }
    return [levelData.desc || ''];
  }

  function getBuildingEffectChanges(key, current, next) {
    if (!current || !next) return [];
    if (key === 'tent') {
      return [
        { label: '治疗床位', current: current.treatSlots + '人', next: next.treatSlots + '人' },
        { label: '治疗速度', current: Math.round(current.healSpeedMod * 100) + '%', next: Math.round(next.healSpeedMod * 100) + '%' },
        { label: '感染治疗', current: current.canTreatInfection ? '已解锁' : '未解锁', next: next.canTreatInfection ? '已解锁' : '未解锁' },
        { label: '医疗包制作', current: current.medicineTier >= 2 ? '已解锁' : '未解锁', next: next.medicineTier >= 2 ? '已解锁' : '未解锁' }
      ];
    }
    if (key === 'dormitory') {
      return [
        { label: '成员上限', current: current.capacity + '人', next: next.capacity + '人' },
        { label: '每晚体力', current: '+' + current.staminaRecovery, next: '+' + next.staminaRecovery },
        { label: '每晚士气', current: '+' + (current.moraleBonus || 0), next: '+' + (next.moraleBonus || 0) }
      ];
    }
    if (key === 'command') {
      return [
        { label: '同时任务', current: current.missionSlots + '个', next: next.missionSlots + '个' },
        { label: '每日刷新', current: current.dailyMissionCount + '个', next: next.dailyMissionCount + '个' },
        { label: '高奖励概率', current: Math.round(current.highRewardChance * 100) + '%', next: Math.round(next.highRewardChance * 100) + '%' }
      ];
    }
    if (key === 'radio') {
      return [
        { label: 'SR概率', current: Math.round(current.srRate * 100) + '%', next: Math.round(next.srRate * 100) + '%' },
        { label: 'SSR概率', current: Math.round(current.ssrRate * 100) + '%', next: Math.round(next.ssrRate * 100) + '%' },
        { label: '每日免费招募', current: (current.freePull || 0) + '次', next: (next.freePull || 0) + '次' }
      ];
    }
    if (key === 'tower') {
      return [
        { label: '守卫岗位', current: current.guardSlots + '人', next: next.guardSlots + '人' },
        { label: '基础防御', current: current.defense, next: next.defense },
        { label: '战力系数', current: Math.round(current.guardPowerRate * 100) + '%', next: Math.round(next.guardPowerRate * 100) + '%' }
      ];
    }
    if (key === 'canteen') {
      return [
        { label: '可制作菜品', current: current.recipeCount + '种', next: next.recipeCount + '种' },
        { label: '最高菜品等级', current: 'Lv.' + current.mealTier, next: 'Lv.' + next.mealTier },
        { label: '解锁新菜谱', current: '-', next: next.recipeName }
      ];
    }
    if (key === 'workshop') {
      var tiers = { basic: '基础', medium: '中级', advanced: '高级', special: '特殊' };
      return [
        { label: '制造等级', current: tiers[current.craftTier] || current.craftTier, next: tiers[next.craftTier] || next.craftTier },
        { label: '装备强化', current: current.canEnhance ? '已解锁' : '未解锁', next: next.canEnhance ? '已解锁' : '未解锁' },
        { label: '装备升星', current: current.canStarUp ? '已解锁' : '未解锁', next: next.canStarUp ? '已解锁' : '未解锁' }
      ];
    }
    if (key === 'wall') {
      return [
        { label: '基础防御', current: current.defense, next: next.defense },
        { label: '自动伤害', current: current.autoDamage ? '已启用' : '未启用', next: next.autoDamage ? '已启用' : '未启用' }
      ];
    }
    return [{ label: '建筑效果', current: current.desc || '-', next: next.desc || '-' }];
  }

  function showUpgradePreview(key) {
    var data = BuildingData[key];
    var preview = BuildingSystem.getUpgradePreview(state, key);
    if (!data || !preview) return;
    if (preview.maxLevel || !preview.next) {
      UI.showDialog({
        title: data.name,
        message: '当前等级: Lv.' + preview.currentLevel + '\n建筑已达到最高等级。',
        buttons: [{ text: '确定' }]
      });
      return;
    }

    var materials = [];
    for (var m = 0; m < preview.materials.length; m++) {
      var material = preview.materials[m];
      materials.push({
        material: material.material,
        name: MATERIAL_NAMES[material.material] || material.material,
        owned: material.owned,
        required: material.required,
        missing: material.missing
      });
    }

    UI.showUpgradePanel({
      title: data.name + '升级预览',
      currentLevel: preview.currentLevel,
      nextLevel: preview.nextLevel,
      materials: materials,
      effects: getBuildingEffectChanges(key, preview.current, preview.next),
      canUpgrade: preview.canUpgrade,
      salvageRemaining: SalvageSystem.getRemainingRuns(state),
      onUpgrade: function () { performBuildingUpgrade(key); },
      onSalvage: function () {
        if (SalvageSystem.getRemainingRuns(state) > 0) {
          showSalvageMaterialSelect(key);
          return;
        }
        UI.showDialog({
          title: '今日回收已完成',
          message: '营地每天最多回收' + SalvageSystem.getRules().maxDailyRuns + '次材料。\n可通过指挥所任务继续获取升级材料。',
          buttons: [
            { text: '返回预览', callback: function () { showUpgradePreview(key); } },
            { text: '关闭' }
          ]
        });
      },
      onAutoSalvage: function () { performAutoSalvage(key); },
      onSources: function () { showUpgradeMaterialSources(key); }
    });
  }

  function performBuildingUpgrade(key) {
    var data = BuildingData[key];
    var upgraded = BuildingSystem.upgrade(state, key);
    if (!upgraded) {
      showUpgradePreview(key);
      return;
    }
    if (key === 'workshop') WorkshopSystem.syncBlueprints(state);
    Storage.save(state);
    var level = BuildingSystem.getLevel(state, key);
    var effects = getBuildingEffectLines(key, BuildingSystem.getData(key, level));
    UI.showDialog({
      title: data.name + '升级完成',
      message: data.name + '已升至 Lv.' + level + '\n' + effects.join('\n'),
      buttons: [{ text: '确定' }]
    });
  }

  function showUpgradeMaterialSources(key) {
    var lines = [
      '木材、布料: 收集类任务、物资空投、营地回收',
      '钢铁: 探索或歼灭任务、军事仓库、营地回收',
      '电子元件: 困难探索或歼灭任务、营地回收',
      '医疗包: 救援或探索任务、营地回收',
      '草药: 医疗帐篷派人采集，可用于制作治疗药品',
      '',
      '指挥所任务卡会显示具体奖励范围。'
    ];
    UI.showDialog({
      title: '升级材料来源',
      message: lines.join('\n'),
      buttons: [
        { text: '返回预览', callback: function () { showUpgradePreview(key); } },
        { text: '关闭' }
      ]
    });
  }

  function showSalvageMaterialSelect(key) {
    var preview = BuildingSystem.getUpgradePreview(state, key);
    var items = [];
    if (!preview || !preview.materials) return;
    for (var i = 0; i < preview.materials.length; i++) {
      var material = preview.materials[i];
      if (material.missing <= 0) continue;
      var info = SalvageSystem.getMaterialInfo(material.material);
      if (!info) continue;
      items.push({
        id: material.material,
        value: material.material,
        title: info.name,
        badge: '缺' + material.missing,
        badgeColor: COLORS.bloodRed,
        subtitle: '库存 ' + material.owned + ' / 需求 ' + material.required,
        lines: [
          '预计获得 ' + info.min + '-' + info.max,
          info.source,
          '消耗 ' + SalvageSystem.getRules().staminaCost + '体力 · ' + SalvageSystem.getRules().foodCost + '食物'
        ]
      });
    }
    if (items.length === 0) {
      showUpgradePreview(key);
      return;
    }
    UI.showSelectionPanel({
      title: '营地材料回收',
      items: items,
      confirmText: '选择成员',
      onConfirm: function (selected) {
        showSalvageMemberSelect(key, selected[0].value);
      }
    });
  }

  function showSalvageMemberSelect(key, material) {
    var candidates = SalvageSystem.getEligibleMembers(state);
    if (candidates.length === 0) {
      UI.showDialog({
        title: '营地回收',
        message: '没有体力充足的空闲成员。',
        buttons: [{ text: '返回预览', callback: function () { showUpgradePreview(key); } }]
      });
      return;
    }
    showMemberPicker('♻️ 选择回收成员', candidates, 0, function (member) {
      var result = SalvageSystem.salvage(state, member.id, material);
      if (result.success) Storage.save(state);
      UI.showDialog({
        title: '回收结果',
        message: result.success
          ? member.name + '完成了材料回收。\n获得' + result.materialName + '×' + result.amount + '\n今日剩余回收' + result.remainingRuns + '次'
          : result.reason,
        buttons: [{ text: '返回升级', callback: function () { showUpgradePreview(key); } }]
      });
    });
  }

  function performAutoSalvage(key) {
    var preview = BuildingSystem.getUpgradePreview(state, key);
    var result = SalvageSystem.autoSalvage(state, preview && preview.materials || []);
    if (result.success) Storage.save(state);

    var lines = [];
    if (result.success) {
      lines.push('已自动执行' + result.runsUsed + '次材料回收。');
      for (var i = 0; i < result.results.length; i++) {
        var action = result.results[i];
        lines.push(action.member.name + ' · ' + action.materialName + ' +' + action.amount + ' · 体力 -' + action.staminaCost);
      }
      lines.push('共消耗食物' + result.totalFoodCost + '份，体力' + result.totalStaminaCost + '点。');
      if (result.gems > 0) lines.push('回收途中发现少量钻石 +' + result.gems + '。');
      if (result.remainingRuns === 0) lines.push('今日可回收次数已全部使用。');
      else if (result.reason) lines.push(result.reason + '，剩余' + result.remainingRuns + '次。');
    } else {
      lines.push(result.reason || '当前无法执行一键回收。');
    }

    UI.showDialog({
      title: '一键回收结果',
      message: lines.join('\n'),
      buttons: [{ text: '返回升级', callback: function () { showUpgradePreview(key); } }]
    });
  }

  function findMember(memberId) {
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (members[i].id === memberId || members[i].charId === memberId) return members[i];
    }
    return null;
  }

  function getMemberCard(member) {
    var status = MEMBER_STATUS_NAMES[member.status || 'idle'] || member.status || '空闲';
    var specialty = SPECIALTY_NAMES[member.specialty] || member.specialty || '无';
    var filterStatus = TeamViewSystem.getStatus(member);
    var traits = MemberSystem.getTraits(member);
    var unlockedTraits = MemberSystem.getUnlockedTraits(member);
    if (member.injury) status += ' · ' + (INJURY_NAMES[member.injury] || member.injury);
    return {
      id: member.id,
      value: member,
      avatarId: member.charId || member.id,
      title: member.name,
      badge: member.rarity || 'N',
      badgeColor: RARITY_BG[member.rarity] || RARITY_BG.N,
      subtitle: member.personality || '沉着务实',
      lines: [
        status + ' · ' + specialty + '专精',
        '特质 ' + unlockedTraits.length + '/' + traits.length + '  ' + unlockedTraits.map(function (trait) { return trait.name; }).join('·'),
        '生命 ' + MemberSystem.getCurrentHealth(member, state) + '/' + MemberSystem.getMaxHealth(member, state) + '  战力 ' + MemberSystem.getCombatPower(member, state),
        '体力 ' + Math.floor(member.stamina || 0) + '  士气 ' + Math.floor(member.morale || 0)
      ],
      titleAccessory: StarSystem.getStarsText(member),
      titleAccessoryColor: COLORS.amber,
      filterData: {
        rarity: member.rarity || 'N',
        specialty: member.specialty || 'none',
        specialtyLabel: specialty + '专精',
        status: filterStatus,
        statusLabel: filterStatus === 'injured' ? '受伤' : (MEMBER_STATUS_NAMES[filterStatus] || filterStatus),
        star: StarSystem.getStar(member),
        power: MemberSystem.getCombatPower(member, state)
      }
    };
  }

  function getMemberCards(members) {
    var items = [];
    for (var i = 0; i < members.length; i++) items.push(getMemberCard(members[i]));
    return items;
  }

  function showMemberPicker(title, members, index, onSelect) {
    if (!members || members.length === 0) {
      UI.showDialog({ title: title, message: '没有符合条件的成员。', buttons: [{ text: '确定' }] });
      return;
    }
    UI.showSelectionPanel({
      title: title,
      items: getMemberCards(members),
      confirmText: '选择',
      onConfirm: function (selected) {
        onSelect(selected[0].value);
      }
    });
  }

  function handleTreatment() {
    var patients = TreatmentSystem.getPatients(state);
    var patientMembers = [];
    var candidates = [];
    var injuredMembers = [];
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (members[i].injury && members[i].status !== 'mission' && members[i].status !== 'guard') injuredMembers.push(members[i]);
      if (patients.indexOf(members[i].id) !== -1) patientMembers.push(members[i]);
      else if (members[i].injury && members[i].status !== 'mission' && members[i].status !== 'guard') candidates.push(members[i]);
    }
    var buttons = [];
    buttons.push({ text: '制作药品', callback: function () { handleMedicineCraft(); } });
    buttons.push({ text: '采集草药', callback: function () { handleHerbGatherMenu(); } });
    if (injuredMembers.length > 0) {
      buttons.push({ text: '使用药品', callback: function () {
        showMemberPicker('选择需要用药的伤员', injuredMembers, 0, function (member) {
          handleMedicineUse(member);
        });
      }});
    }
    if (candidates.length > 0 && patients.length < TreatmentSystem.getCapacity(state)) {
      buttons.push({ text: '收治', callback: function () {
        showMemberPicker('选择患者', candidates, 0, function (member) {
          var result = TreatmentSystem.admit(state, member.id);
          Storage.save(state);
          UI.showDialog({ title: '医疗帐篷', message: result.success ? member.name + '已开始治疗。' : result.reason, buttons: [{ text: '确定' }] });
        });
      }});
    }
    if (patientMembers.length > 0) {
      buttons.push({ text: '办理出院', callback: function () {
        showMemberPicker('选择出院成员', patientMembers, 0, function (member) {
          TreatmentSystem.discharge(state, member.id);
          Storage.save(state);
          UI.showDialog({ title: '医疗帐篷', message: member.name + '已离开治疗床位。', buttons: [{ text: '确定' }] });
        });
      }});
    }
    buttons.push({ text: '关闭' });
    UI.showDialog({
      title: '治疗管理',
      message: '床位: ' + patients.length + '/' + TreatmentSystem.getCapacity(state) + '\n待治疗成员: ' + candidates.length,
      buttons: buttons
    });
  }

  function handleHerbGatherMenu() {
    var rules = SalvageSystem.getRules();
    var remaining = SalvageSystem.getRemainingRuns(state);
    UI.showDialog({
      title: '草药采集',
      message: '今日剩余采集: ' + remaining + '/' + rules.maxDailyRuns +
        '\n单次消耗: ' + rules.staminaCost + '体力 · ' + rules.foodCost + '食物' +
        '\n当前草药: ' + (state.inventory && state.inventory.herb || 0),
      buttons: [
        { text: '单次采集', callback: function () { handleHerbGather(); } },
        { text: '一键采集', callback: function () { handleAutoHerbGather(); } },
        { text: '返回治疗', callback: function () { handleTreatment(); } }
      ]
    });
  }

  function handleHerbGather() {
    var candidates = SalvageSystem.getEligibleMembers(state);
    if (SalvageSystem.getRemainingRuns(state) <= 0) {
      UI.showDialog({
        title: '草药采集',
        message: '今日材料采集次数已用完，明天会恢复' + SalvageSystem.getRules().maxDailyRuns + '次。',
        buttons: [{ text: '返回采集', callback: function () { handleHerbGatherMenu(); } }]
      });
      return;
    }
    if (candidates.length === 0) {
      UI.showDialog({
        title: '草药采集',
        message: '没有体力充足的空闲成员。',
        buttons: [{ text: '返回采集', callback: function () { handleHerbGatherMenu(); } }]
      });
      return;
    }
    showMemberPicker('选择草药采集成员', candidates, 0, function (member) {
      var result = SalvageSystem.salvage(state, member.id, 'herb');
      if (result.success) Storage.save(state);
      UI.showDialog({
        title: result.success ? '采集完成' : '无法采集',
        message: result.success
          ? member.name + '采集到草药 ×' + result.amount + '\n消耗体力 ' + result.staminaCost + ' · 食物 ' + result.foodCost + '\n今日剩余采集 ' + result.remainingRuns + '次'
          : result.reason,
        buttons: [
          { text: '继续采集', callback: function () { handleHerbGather(); } },
          { text: '一键采集', callback: function () { handleAutoHerbGather(); } },
          { text: '制作药品', callback: function () { handleMedicineCraft(); } }
        ]
      });
    });
  }

  function handleAutoHerbGather() {
    var result = SalvageSystem.autoSalvageMaterial(state, 'herb');
    if (result.success) Storage.save(state);
    var message = result.reason || '';
    if (result.success) {
      var memberNames = [];
      for (var i = 0; i < result.results.length; i++) {
        var name = result.results[i].member.name;
        if (memberNames.indexOf(name) === -1) memberNames.push(name);
      }
      message = '自动派遣: ' + memberNames.join('、') +
        '\n完成采集: ' + result.runsUsed + '次 · 草药 +' + (result.materials.herb || 0) +
        '\n总消耗: ' + result.totalStaminaCost + '体力 · ' + result.totalFoodCost + '食物' +
        '\n今日剩余采集: ' + result.remainingRuns + '次';
      if (result.reason) message += '\n停止原因: ' + result.reason;
    }
    UI.showDialog({
      title: result.success ? '一键采集完成' : '无法一键采集',
      message: message,
      buttons: [
        { text: '制作药品', callback: function () { handleMedicineCraft(); } },
        { text: '返回采集', callback: function () { handleHerbGatherMenu(); } }
      ]
    });
  }

  function handleMedicineCraft() {
    var entries = TreatmentSystem.getMedicineRecipes(state);
    var items = [];
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var recipe = entry.recipe;
      var disabledReason = '';
      if (!entry.unlocked) disabledReason = '医疗帐篷达到Lv.' + recipe.level + '后解锁';
      else if (!entry.canCraft) disabledReason = '材料不足：需要 ' + formatCost(recipe.cost) + '，现有 ' + formatOwnedCost(recipe.cost);
      items.push({
        id: recipe.id,
        value: recipe,
        title: recipe.name,
        badge: '×' + recipe.amount,
        badgeColor: recipe.id === 'medkit' ? COLORS.bloodRed : COLORS.militaryGreen,
        subtitle: entry.unlocked ? '当前库存 ' + entry.stock : 'Lv.' + recipe.level + ' 解锁',
        lines: ['消耗 ' + formatCost(recipe.cost), recipe.desc],
        disabled: !entry.canCraft,
        disabledReason: disabledReason
      });
    }
    UI.showSelectionPanel({
      title: '医疗帐篷 · 制作药品',
      items: items,
      confirmText: '制作',
      onCancel: function () { handleTreatment(); },
      onConfirm: function (selected) {
        var result = TreatmentSystem.craftMedicine(state, selected[0].value.id);
        if (result.success) Storage.save(state);
        UI.showDialog({
          title: result.success ? '制作完成' : '制作失败',
          message: result.success ? '获得' + result.name + ' ×' + result.amount + '\n当前库存：' + result.stock : result.reason,
          buttons: [
            { text: '继续制作', callback: function () { handleMedicineCraft(); } },
            { text: '返回治疗', callback: function () { handleTreatment(); } }
          ]
        });
      }
    });
  }

  function handleMedicineUse(member) {
    var options = TreatmentSystem.getMedicineOptions(state, member.id);
    var items = [];
    for (var i = 0; i < options.length; i++) {
      var option = options[i];
      items.push({
        id: option.id,
        value: option.id,
        title: option.effect.name,
        badge: '×' + option.stock,
        badgeColor: option.usable ? COLORS.militaryGreen : COLORS.grayDark,
        subtitle: '用于' + option.effect.injuries.map(function (injury) { return INJURY_NAMES[injury] || injury; }).join('、'),
        lines: [
          '治疗进度 +' + option.effect.progress,
          '恢复最大生命 ' + Math.round(option.effect.healthPercent * 100) + '%'
        ],
        disabled: !option.usable,
        disabledReason: option.reason
      });
    }
    UI.showSelectionPanel({
      title: member.name + ' · ' + (INJURY_NAMES[member.injury] || member.injury),
      items: items,
      confirmText: '立即使用',
      onCancel: function () { handleTreatment(); },
      onConfirm: function (selected) {
        var result = TreatmentSystem.useMedicine(state, member.id, selected[0].value);
        if (result.success) Storage.save(state);
        var message = result.reason || '';
        if (result.success) {
          message = member.name + '使用了' + result.medicineName + '。\n恢复生命 ' + result.recoveredHealth + ' 点。';
          message += result.healed ? '\n伤势已经痊愈。' : '\n治疗进度：' + result.progress + '/' + result.required;
        }
        UI.showDialog({
          title: result.success ? '用药完成' : '无法用药',
          message: message,
          buttons: [{ text: '返回治疗', callback: function () { handleTreatment(); } }]
        });
      }
    });
  }

  function handleGuards() {
    var guardIds = DefenseSystem.getGuards(state);
    var eligible = [];
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (guardIds.indexOf(members[i].id) !== -1 || MemberSystem.isAvailable(members[i])) eligible.push(members[i]);
    }
    UI.showSelectionPanel({
      title: '驻防管理',
      items: getMemberCards(eligible),
      selectedIds: guardIds,
      multiple: true,
      minSelect: 0,
      maxSelect: DefenseSystem.getGuardCapacity(state),
      showAvatar: true,
      cardHeight: 238,
      confirmText: '保存驻防',
      onConfirm: function (selected) {
        var nextIds = [];
        for (var i = 0; i < selected.length; i++) nextIds.push(selected[i].id);
        for (var g = 0; g < guardIds.length; g++) {
          if (nextIds.indexOf(guardIds[g]) === -1) DefenseSystem.removeGuard(state, guardIds[g]);
        }
        for (var n = 0; n < nextIds.length; n++) {
          if (guardIds.indexOf(nextIds[n]) === -1) DefenseSystem.assignGuard(state, nextIds[n]);
        }
        Storage.save(state);
        UI.showDialog({
          title: '驻防已更新',
          message: '守卫: ' + nextIds.length + '/' + DefenseSystem.getGuardCapacity(state) + '\n营地防御: ' + DefenseSystem.getDefenseTotal(state),
          buttons: [{ text: '确定' }]
        });
      }
    });
  }

  function getMealEffectLines(recipe) {
    var lines = [
      '全员体力 +' + recipe.stamina + ' · 士气 +' + recipe.morale,
      '临时战力 +' + Math.round(recipe.power * 100) + '%'
    ];
    if (recipe.healthPercent > 0) lines.push('恢复最大生命 ' + recipe.healthPercent + '%');
    else lines.push('不提供生命恢复');
    return lines;
  }

  function getMealRecipeCards(mode) {
    var entries = CanteenSystem.getRecipes(state);
    var cooks = CanteenSystem.getEligibleCooks(state);
    var cards = [];
    var colors = [COLORS.grayMid, '#6f9191', '#7b9b75', COLORS.amber];
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var recipe = entry.recipe;
      var disabled = !entry.unlocked;
      var disabledReason = disabled ? '食堂达到 Lv.' + recipe.level + ' 后解锁' : '';
      var subtitle = disabled ? '尚未解锁' : '库存 ' + entry.stock + ' 份';
      var lines = getMealEffectLines(recipe);
      if (mode === 'craft' && entry.unlocked) {
        var bestCost = recipe.cost;
        var canCraft = false;
        if (cooks.length > 0) {
          bestCost = CanteenSystem.getCraftCost(recipe, cooks[0]);
          for (var c = 0; c < cooks.length; c++) {
            if (CanteenSystem.canCraft(state, recipe.id, cooks[c].id).success) {
              canCraft = true;
              break;
            }
          }
        }
        lines.unshift('基础消耗 ' + formatCost(recipe.cost) + (formatCost(bestCost) !== formatCost(recipe.cost) ? ' · 最低 ' + formatCost(bestCost) : ''));
        if (!canCraft) {
          disabled = true;
          disabledReason = cooks.length === 0 ? '当前没有可烹饪的成员' : '基础食材不足';
        }
      } else if (mode === 'serve' && entry.unlocked) {
        if (entry.stock < 1) {
          disabled = true;
          disabledReason = '该餐食尚未制作，请先前往制作';
        }
      }
      cards.push({
        id: recipe.id,
        value: recipe,
        title: recipe.name,
        badge: 'L' + recipe.level,
        badgeColor: colors[recipe.level - 1],
        subtitle: subtitle,
        lines: lines,
        disabled: disabled,
        disabledReason: disabledReason,
        warning: disabled
      });
    }
    return cards;
  }

  function handleMealCraft() {
    var cooks = CanteenSystem.getEligibleCooks(state);
    if (cooks.length === 0) {
      UI.showDialog({
        title: '制作餐食',
        message: '当前没有可烹饪的成员。\n制作人需要处于空闲状态且至少拥有10点体力。',
        buttons: [{ text: '确定' }]
      });
      return;
    }
    UI.showSelectionPanel({
      title: '选择要制作的菜品',
      items: getMealRecipeCards('craft'),
      multiple: false,
      cardHeight: 224,
      confirmText: '选择厨师',
      notice: '高等级食堂会解锁更强的菜品。烹饪专精可降低食材消耗。',
      onConfirm: function (selected) {
        showCookSelection(selected[0].value);
      }
    });
  }

  function showCookSelection(recipe) {
    var cooks = CanteenSystem.getEligibleCooks(state);
    var items = [];
    var baseFood = recipe.cost.food || 0;
    for (var i = 0; i < cooks.length; i++) {
      var cook = cooks[i];
      var savePercent = CanteenSystem.getCookSavePercent(cook);
      var cost = CanteenSystem.getCraftCost(recipe, cook);
      var check = CanteenSystem.canCraft(state, recipe.id, cook.id);
      items.push({
        id: cook.id,
        value: cook,
        avatarId: cook.charId || cook.id,
        title: cook.name,
        badge: cook.rarity || 'N',
        badgeColor: RARITY_BG[cook.rarity] || RARITY_BG.N,
        subtitle: savePercent > 0 ? '烹饪专精 · 食材消耗 -' + savePercent + '%' : '普通烹饪',
        lines: [
          '制作 ' + recipe.name,
          '食材消耗 ' + baseFood + (cost.food !== baseFood ? ' → ' + cost.food : ''),
          '制作消耗体力 ' + CanteenSystem.getRules().cookStaminaCost
        ],
        disabled: !check.success,
        disabledReason: check.reason,
        warning: !check.success
      });
    }
    UI.showSelectionPanel({
      title: recipe.name + ' · 选择制作人',
      items: items,
      multiple: false,
      showAvatar: true,
      cardHeight: 238,
      confirmText: '开始制作',
      onCancel: handleMealCraft,
      onConfirm: function (selected) {
        var result = CanteenSystem.craftMeal(state, recipe.id, selected[0].value.id);
        if (!result.success) {
          UI.showDialog({
            title: '制作失败',
            message: result.reason,
            buttons: [{ text: '返回', callback: handleMealCraft }]
          });
          return;
        }
        Storage.save(state);
        var originalCost = recipe.cost.food || 0;
        var actualCost = result.cost.food || 0;
        var costText = actualCost + '份基础食材';
        if (actualCost < originalCost) costText += '（节省' + (originalCost - actualCost) + '份）';
        UI.showDialog({
          title: recipe.name + '制作完成',
          message: result.cook.name + '完成了烹饪。\n消耗' + costText + '，体力 -' + result.staminaCost + '。\n当前库存: ' + result.stock + '份',
          buttons: [
            { text: '继续制作', callback: handleMealCraft },
            { text: '去用餐', callback: handleMealServe },
            { text: '关闭' }
          ]
        });
      }
    });
  }

  function handleMealServe() {
    if (state.lastMealDay === (state.day || 1)) {
      var lastRecipe = CanteenSystem.getRecipe(state.lastMealRecipeId);
      UI.showDialog({
        title: '今日已经用餐',
        message: lastRecipe ? '今天已享用过「' + lastRecipe.name + '」。\n餐食增益将持续到入夜结算。' : '今天已经组织过集体用餐。',
        buttons: [{ text: '确定' }]
      });
      return;
    }
    UI.showSelectionPanel({
      title: '选择今日餐食',
      items: getMealRecipeCards('serve'),
      multiple: false,
      cardHeight: 218,
      confirmText: '全员开餐',
      notice: '一次用餐消耗1份已制作餐食，所有在营成员获得对应加成。',
      onConfirm: function (selected) {
        var result = CanteenSystem.serveMeal(state, selected[0].value.id);
        if (result.success) Storage.save(state);
        if (!result.success) {
          UI.showDialog({ title: '无法用餐', message: result.reason, buttons: [{ text: '确定' }] });
          return;
        }
        var recipe = result.recipe;
        var message = result.diners + '名在营成员享用了「' + recipe.name + '」。\n' +
          '全员体力 +' + recipe.stamina + '，士气 +' + (recipe.morale + result.moraleBonus) + '，战力 +' + Math.round(recipe.power * 100) + '%。';
        if (recipe.healthPercent > 0) message += '\n共恢复生命 ' + result.recoveredHealth + ' 点。';
        message += '\n剩余库存: ' + result.stock + '份';
        UI.showDialog({ title: '集体用餐完成', message: message, buttons: [{ text: '确定' }] });
      }
    });
  }

  function handleWorkshop(index) {
    var blueprints = WorkshopSystem.getBlueprints(state);
    if (blueprints.length === 0) {
      UI.showDialog({ title: '维修工坊', message: '当前没有已解锁图纸。', buttons: [{ text: '确定' }] });
      return;
    }
    var items = [];
    for (var i = 0; i < blueprints.length; i++) {
      var canCraft = WorkshopSystem.canCraft(state, blueprints[i].id);
      var inventoryText = formatOwnedCost(blueprints[i].cost);
      items.push({
        id: blueprints[i].id,
        value: blueprints[i],
        title: blueprints[i].name,
        badge: 'Lv.' + blueprints[i].workshopLevel,
        badgeColor: Renderer.COLORS.militaryGreen,
        subtitle: canCraft ? '材料充足' : '材料不足',
        lines: [
          '需求 ' + formatCost(blueprints[i].cost),
          '库存 ' + inventoryText
        ],
        disabled: !canCraft,
        warning: !canCraft,
        disabledReason: '无法制造：' + formatMissingCost(blueprints[i].cost)
      });
    }
    UI.showSelectionPanel({
      title: '工坊制造',
      items: items,
      confirmText: '制造',
      onConfirm: function (selected) {
        var blueprint = selected[0].value;
        var crafted = WorkshopSystem.craft(state, blueprint.id);
        Storage.save(state);
        UI.showDialog({
          title: '制造完成',
          message: crafted ? '获得: ' + (crafted.name || blueprint.name) : '制造失败',
          buttons: [{ text: '继续制造', callback: function () { handleWorkshop(0); } }]
        });
      }
    });
  }

  function handleEquipmentBag(index) {
    var equipmentOptions = InventorySystem.getEquipmentOptions(state);
    if (equipmentOptions.length === 0) {
      UI.showDialog({ title: '装备管理', message: '当前没有任何装备。', buttons: [{ text: '确定' }] });
      return;
    }
    var equipmentItems = [];
    for (var b = 0; b < equipmentOptions.length; b++) {
      var option = equipmentOptions[b];
      var bagItem = option.item;
      var bonusParts = [];
      var bonusKeys = Object.keys(bagItem.bonus || {});
      for (var k = 0; k < bonusKeys.length; k++) {
        bonusParts.push((EQUIPMENT_BONUS_NAMES[bonusKeys[k]] || bonusKeys[k]) + '+' + bagItem.bonus[bonusKeys[k]]);
      }
      var ammoLine = bagItem.firearm ? '弹药 ' + (state.inventory[bagItem.ammoType] || 0) : '无需弹药';
      equipmentItems.push({
        id: (option.location === 'equipped' ? 'member_' + option.ownerId + '_' : 'bag_') + (bagItem.instanceId || bagItem.id + '_' + b),
        value: option,
        title: bagItem.name,
        badge: option.locked ? '锁' : (bagItem.tier || 'N'),
        badgeColor: RARITY_BG[bagItem.tier] || RARITY_BG.N,
        subtitle: option.location === 'equipped'
          ? '已装备 · ' + option.owner + (option.locked ? ' · 任务中锁定' : '')
          : '仓库中 · 可分配',
        lines: [bagItem.desc || '营地装备', bonusParts.join('  '), ammoLine],
        disabled: option.locked,
        disabledReason: '任务中成员的装备无法转移'
      });
    }
    UI.showSelectionPanel({
      title: '装备选择',
      items: equipmentItems,
      confirmText: '分配装备',
      onConfirm: function (selected) {
        var option = selected[0].value;
        var item = option.item;
        var slot = option.slot;
        var equipmentCandidates = [];
        var members = state.members || [];
        for (var i = 0; i < members.length; i++) {
          if (members[i].status !== 'mission' && members[i].id !== option.ownerId) equipmentCandidates.push(members[i]);
        }
        showMemberPicker('🧰 分配' + item.name, equipmentCandidates, 0, function (member) {
          var result = InventorySystem.equipMember(state, member.id, item.instanceId || item.id, slot, option.ownerId);
          if (result.success) Storage.save(state);
          UI.showDialog({
            title: result.success ? '装备完成' : '装备失败',
            message: result.success
              ? member.name + '已装备' + item.name + (result.sourceMember ? '，装备从' + result.sourceMember.name + '处转移。' : '。')
              : result.reason,
            buttons: [{ text: '确定' }]
          });
        });
      }
    });
  }

  function handleMissionDispatch() {
    var missions = MissionSystem.getAvailableMissions(state);
    if (!missions || missions.length === 0) {
      UI.showDialog({ title: '任务派遣', message: '当前没有可用任务', buttons: [{ text: '确定' }] });
      return;
    }
    // Show mission list for selection
    showMissionSelect(missions);
  }

  function formatMissionRewards(rewards) {
    var parts = [];
    var keys = Object.keys(rewards || {});
    for (var i = 0; i < keys.length; i++) {
      var range = rewards[keys[i]];
      var amount = Array.isArray(range) ? range[0] + '-' + range[1] : range;
      parts.push((MATERIAL_NAMES[keys[i]] || keys[i]) + amount);
    }
    return parts.join(' · ');
  }

  function showMissionSelect(missions, index) {
    var items = [];
    for (var i = 0; i < missions.length; i++) {
      var difficulty = MissionSystem.getDifficultyLabel(missions[i].difficulty);
      items.push({
        id: missions[i].offerId || missions[i].id,
        value: missions[i],
        title: missions[i].name,
        titleAccessory: MissionSystem.getDifficultyStars(missions[i].difficulty),
        titleAccessoryColor: missions[i].difficulty === 'hard' || missions[i].difficulty === 'extreme'
          ? Renderer.COLORS.bloodRed : Renderer.COLORS.amber,
        badgeColor: missions[i].difficulty === 'hard' || missions[i].difficulty === 'extreme'
          ? Renderer.COLORS.bloodRed : Renderer.COLORS.militaryGreen,
        subtitle: MissionSystem.getTypeLabel(missions[i].type) + '任务 · ' + difficulty,
        lines: [
          '耗时 ' + missions[i].durationDays + '天  建议战力 ' + missions[i].requiredPower,
          '奖励 ' + formatMissionRewards(missions[i].rewards),
          missions[i].desc
        ]
      });
    }
    UI.showSelectionPanel({
      title: '今日任务',
      items: items,
      columns: 1,
      pageSize: 3,
      cardHeight: 270,
      confirmText: '选择任务',
      onConfirm: function (selected) {
        showMemberSelect(selected[0].value, []);
      }
    });
  }

  function showMemberSelect(mission, selectedIds) {
    var idleMembers = [];
    for (var i = 0; i < state.members.length; i++) {
      var m = state.members[i];
      var isIdle = !m.status || m.status === 'idle';
      var isAvail = MemberSystem.isAvailable(m);
      if (isIdle && isAvail) {
        idleMembers.push(m);
      }
    }
    if (idleMembers.length === 0 && selectedIds.length === 0) {
      UI.showDialog({ title: '任务派遣', message: '没有空闲的队员可派遣', buttons: [{ text: '确定' }] });
      return;
    }

    UI.showSelectionPanel({
      title: '📋 ' + mission.name,
      items: getMemberCards(idleMembers),
      selectedIds: selectedIds,
      multiple: true,
      maxSelect: 4,
      confirmText: '选择补给',
      onConfirm: function (selected) {
        var memberIds = [];
        for (var i = 0; i < selected.length; i++) memberIds.push(selected[i].id);
        showSupplySelect(mission, memberIds);
      }
    });
  }

  function showSupplySelect(mission, memberIds) {
    var recommendation = MissionSystem.getSupplyRecommendation(mission, memberIds.length);
    var inventory = state.inventory || {};
    UI.showSupplyPanel({
      title: '任务补给',
      subtitle: mission.name + ' · ' + mission.durationDays + '天 · ' + memberIds.length + '人',
      resources: [
        {
          key: 'food', label: '任务口粮', owned: inventory.food || 0, max: inventory.food || 0,
          recommended: recommendation.food, color: '#9b9b65'
        },
        {
          key: 'medkit', label: '医疗包', owned: inventory.medkit || 0, max: inventory.medkit || 0,
          recommended: recommendation.medkit, color: COLORS.danger
        }
      ],
      getRisk: function (values) {
        var risk = MissionSystem.getSupplyRisk(state, mission, memberIds, values);
        risk.color = risk.score === 0 ? COLORS.success : (risk.score >= 5 ? COLORS.danger : COLORS.amber);
        return risk;
      },
      onConfirm: function (supplies) {
        doDispatch(mission, memberIds, supplies);
      }
    });
  }

  function doDispatch(mission, memberIds, supplies) {
    var result = MissionSystem.dispatch(state, mission.offerId || mission.id, memberIds, supplies);
    if (result && result.success) {
      Storage.save(state);
      var names = [];
      for (var i = 0; i < memberIds.length; i++) {
        for (var j = 0; j < state.members.length; j++) {
          if (state.members[j].id === memberIds[i]) {
            names.push(state.members[j].name);
            break;
          }
        }
      }
      UI.showDialog({
        title: '派遣成功',
        message: names.join('、') + ' 已出发执行\n' + mission.name + '！\n预计耗时: ' + mission.durationDays + '天\n携带口粮: ' + (supplies.food || 0) + ' · 医疗包: ' + (supplies.medkit || 0),
        buttons: [{ text: '确定' }]
      });
    } else {
      UI.showDialog({
        title: '派遣失败',
        message: result ? result.reason : '未知错误',
        buttons: [{ text: '确定' }]
      });
    }
  }

  function handleGachaPull(count) {
    count = count === 10 ? 10 : 1;
    var hasMissionRecruit = count === 1 && !!state.freeRecruit;
    var hasDailyRecruit = count === 1 && GachaSystem.hasFreePull(state);
    var cost = count === 10 ? 90 : 10;
    if (!hasMissionRecruit && !hasDailyRecruit && state.gems < cost) {
      UI.showDialog({ title: '短波电台', message: '宝石不足（需要' + cost + '）', buttons: [{ text: '确定' }] });
      return;
    }

    var results = null;
    if (hasMissionRecruit) {
      results = [GachaSystem.useMissionRecruit(state)];
    } else if (hasDailyRecruit) {
      results = [GachaSystem.useFreePull(state)];
    } else {
      results = GachaSystem.pull(state, count);
    }
    if (!results || results.length === 0 || !results[0]) {
      UI.showDialog({ title: '短波电台', message: '招募失败', buttons: [{ text: '确定' }] });
      return;
    }
    Storage.save(state);
    showGachaResults(results, 0);
  }

  function handleRewardedTenPull() {
    if (!AdSystem.isConfigured()) {
      UI.showDialog({
        title: '广告免费十连',
        message: '广告服务暂未就绪，请稍后再试。',
        buttons: [{ text: '确定' }]
      });
      return;
    }
    if (!AdSystem.canShowAd('rewarded_ten_pull', state)) {
      UI.showDialog({ title: '广告免费十连', message: '今日奖励已领取，明天可以再次观看。', buttons: [{ text: '确定' }] });
      return;
    }
    AdSystem.showRewardedAd(function (completed, reason) {
      if (!completed) {
        UI.showDialog({ title: '未获得奖励', message: reason || '需要完整观看视频才能领取免费十连。', buttons: [{ text: '确定' }] });
        return;
      }
      if (!AdSystem.canShowAd('rewarded_ten_pull', state)) return;
      AdSystem.recordAdView('rewarded_ten_pull', state);
      var results = GachaSystem.useRewardedTenPull(state);
      Storage.save(state);
      showGachaResults(results, 0);
    });
  }

  function findNextMerchantItem(shop, startIndex) {
    if (!shop || shop.length === 0) return -1;
    for (var offset = 0; offset < shop.length; offset++) {
      var index = (startIndex + offset) % shop.length;
      if (!shop[index].sold) return index;
    }
    return -1;
  }

  function handleMerchant(startIndex) {
    var shop = state.merchantShop || [];
    if (shop.length === 0) shop = MerchantSystem.generateShop(state);

    var index = findNextMerchantItem(shop, startIndex || 0);
    if (index === -1) {
      MerchantSystem.dismiss(state);
      Storage.save(state);
      UI.showDialog({ title: '流浪商人', message: '商品已经售罄。', buttons: [{ text: '确定' }] });
      return;
    }

    var entry = shop[index];
    var item = entry.item;
    var remaining = 0;
    for (var i = 0; i < shop.length; i++) {
      if (!shop[i].sold) remaining++;
    }

    var lines = [
      '金币: ' + (state.money || 0),
      '商品: ' + item.name,
      '价格: ' + entry.price + '金币',
      '剩余商品: ' + remaining
    ];
    var buttons = [];
    if (MerchantSystem.canBuy(state, index)) {
      buttons.push({ text: '购买', callback: function () {
        MerchantSystem.buy(state, index);
        Storage.save(state);
        handleMerchant(index + 1);
      }});
    }
    if (remaining > 1) {
      buttons.push({ text: '下一件', callback: function () {
        handleMerchant(index + 1);
      }});
    }
    buttons.push({ text: '离开', callback: function () {
      MerchantSystem.dismiss(state);
      Storage.save(state);
    }});

    UI.showDialog({ title: '流浪商人', message: lines.join('\n'), buttons: buttons });
  }

  function findCharacterById(charId) {
    if (!charId) return null;
    for (var i = 0; i < Characters.length; i++) {
      if (Characters[i].id === charId) return Characters[i];
    }
    return null;
  }

  function showGachaResults(results, index) {
    var current = index || 0;
    var isLast = current >= results.length - 1;
    showGachaReveal(results[current], function () {
      if (isLast && results.length > 1) showGachaSummary(results);
      else if (!isLast) showGachaResults(results, current + 1);
    }, {
      index: current,
      total: results.length,
      actionLabel: isLast ? (results.length > 1 ? '查看招募记录' : '收下幸存者') : '接收下一频段'
    });
  }

  function findMemberByCharId(charId) {
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if ((members[i].charId || members[i].id) === charId) return members[i];
    }
    return null;
  }

  function drawSignalProgress(x, y, w, index, total, color) {
    var gap = 6;
    var segmentW = (w - gap * (total - 1)) / total;
    for (var i = 0; i < total; i++) {
      var fill = i < index ? COLORS.success : (i === index ? color : 'rgba(255,255,255,0.12)');
      Renderer.drawRoundRect(x + i * (segmentW + gap), y, segmentW, 8, 4, fill, null);
    }
  }

  function showGachaReveal(result, onClose, meta) {
    closeTeamOverlay();
    closeStarOverlay();
    closeGachaOverlay();

    var charId = result.charId || result.id;
    var source = findCharacterById(charId);
    var rarity = result.rarity || (source && source.rarity) || 'N';
    var name = result.name || (source && source.name) || '未知幸存者';
    var desc = result.desc || (source && source.desc) || '';
    var age = result.age || (source && source.age) || 25;
    var specialty = result.specialty || (source && source.specialty) || '';
    var baseStats = result.baseStats || (source && source.baseStats) || { atk: 0, def: 0, hp: 0 };
    var personality = result.personality || (source && source.personality) || '沉着务实';
    var trait = result.trait || (source && source.trait) || null;
    var traits = result.traits || (source && source.traits) || (trait ? [trait] : []);
    var fakeMember = {
      baseStats: baseStats,
      trait: trait,
      traits: traits,
      star: 1,
      specialty: specialty,
      equipment: { weapon: null, armor: null }
    };
    var power = MemberSystem.getCombatPower(fakeMember);

    gachaRevealState = {
      phase: 'rolling',
      elapsed: 0,
      rarity: rarity,
      name: name,
      desc: desc,
      age: age,
      specialty: specialty,
      personality: personality,
      trait: trait,
      traits: traits,
      source: source || result,
      baseStats: baseStats,
      power: power,
      duplicate: !!result.duplicate,
      capacityFull: !!result.capacityFull,
      fragments: result.fragments || 0,
      totalFragments: result.totalFragments || (state.fragments && state.fragments[charId]) || 0,
      charId: charId,
      index: meta && meta.index || 0,
      total: meta && meta.total || 1,
      actionLabel: meta && meta.actionLabel || '收下'
    };

    var panelX = 24;
    var panelY = 76;
    var panelW = 702;
    var panelH = 1172;
    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_ok', panelX + 38, panelY + panelH - 90, panelW - 76, 64, function() {
      if (!gachaRevealState || gachaRevealState.phase !== 'reveal') return;
      closeGachaOverlay();
      if (onClose) onClose();
    });
    Input.addTouchRegion('dialog_btn_gacha_close', panelX + panelW - 66, panelY + 12, 52, 52, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_panel', panelX, panelY, panelW, panelH, function() {});

    gachaOverlayRender = function() {
      if (!gachaRevealState) return;
      var cx = DW / 2;
      var rarityColor = RARITY_BG[gachaRevealState.rarity] || '#555555';

      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.78)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 8, 'rgba(18,24,22,0.99)', rarityColor);
      Renderer.fillRect(panelX, panelY, 7, panelH, rarityColor);
      Renderer.drawText('RADIO CONTACT', panelX + 28, panelY + 20, {
        fontSize: 14, color: rarityColor, bold: true
      });
      Renderer.drawText('幸存者信号已锁定', panelX + 28, panelY + 45, {
        fontSize: 27, color: COLORS.white, bold: true
      });
      Renderer.drawText(('0' + (gachaRevealState.index + 1)).slice(-2) + ' / ' + ('0' + gachaRevealState.total).slice(-2), panelX + panelW - 86, panelY + 74, {
        fontSize: 16, color: COLORS.grayLight, align: 'right', bold: true
      });
      drawSignalProgress(panelX + 28, panelY + 100, panelW - 56, gachaRevealState.index, gachaRevealState.total, rarityColor);
      Renderer.drawRoundRect(panelX + panelW - 66, panelY + 12, 52, 52, 6, COLORS.surfaceRaised, 'rgba(255,255,255,0.16)');
      Renderer.drawLine([{ x: panelX + panelW - 50, y: panelY + 28 }, { x: panelX + panelW - 30, y: panelY + 48 }], COLORS.grayLight, 3);
      Renderer.drawLine([{ x: panelX + panelW - 30, y: panelY + 28 }, { x: panelX + panelW - 50, y: panelY + 48 }], COLORS.grayLight, 3);

      if (gachaRevealState.phase === 'rolling') {
        var t = gachaRevealState.elapsed || 0;
        var dots = '';
        var n = Math.floor(t * 4) % 4;
        for (var i = 0; i < n; i++) dots += ' .';
        var pulse = 0.5 + 0.5 * Math.sin(t * 10);
        var alpha = 0.35 + pulse * 0.35;
        var radarY = panelY + 260;
        var radarSize = 260;
        Renderer.drawRoundRect(cx - radarSize / 2, radarY, radarSize, radarSize, 130, 'rgba(74,124,89,' + alpha + ')', rarityColor);
        Renderer.drawRoundRect(cx - 86, radarY + 86, 172, 172, 86, 'rgba(22,33,62,0.95)', 'rgba(255,255,255,0.35)');
        Renderer.drawText('解析频段中' + dots, cx, panelY + 610, {
          fontSize: 30, color: COLORS.amber, align: 'center', bold: true
        });
        Renderer.drawText('识别身份与生命体征', cx, panelY + 666, {
          fontSize: 22, color: COLORS.grayLight, align: 'center'
        });
        return;
      }

      var avatarX = panelX + 28;
      var avatarY = panelY + 138;
      var avatarW = 286;
      var avatarH = 374;
      drawCharacterPortrait(gachaRevealState.source, avatarX, avatarY, avatarW, avatarH, 8);
      Renderer.fillRect(avatarX, avatarY + avatarH - 42, avatarW, 42, 'rgba(0,0,0,0.74)');
      Renderer.drawText(gachaRevealState.rarity + '  CONTACT', avatarX + 14, avatarY + avatarH - 31, {
        fontSize: 18, color: rarityColor, bold: true
      });

      var infoX = panelX + 340;
      var revealMember = findMemberByCharId(gachaRevealState.charId) || { star: 1 };
      drawRatedName(gachaRevealState.name, StarSystem.getStarsText(revealMember), infoX, panelY + 155, 320, 38, 18);
      Renderer.drawText(gachaRevealState.age + '岁 · ' + (SPECIALTY_NAMES[gachaRevealState.specialty] || gachaRevealState.specialty || '无') + '专精', infoX, panelY + 218, {
        fontSize: 20, color: COLORS.grayLight, maxWidth: 320
      });
      Renderer.drawText(gachaRevealState.personality, infoX, panelY + 258, {
        fontSize: 20, color: COLORS.white, maxWidth: 310
      });
      Renderer.drawLine([{ x: infoX, y: panelY + 308 }, { x: panelX + panelW - 28, y: panelY + 308 }], 'rgba(255,255,255,0.16)', 1);
      Renderer.drawText('攻击', infoX, panelY + 334, { fontSize: 16, color: COLORS.grayMid });
      Renderer.drawText(gachaRevealState.baseStats.atk || 0, infoX, panelY + 360, { fontSize: 27, color: COLORS.white, bold: true });
      Renderer.drawText('防御', infoX + 104, panelY + 334, { fontSize: 16, color: COLORS.grayMid });
      Renderer.drawText(gachaRevealState.baseStats.def || 0, infoX + 104, panelY + 360, { fontSize: 27, color: COLORS.white, bold: true });
      Renderer.drawText('生命', infoX + 208, panelY + 334, { fontSize: 16, color: COLORS.grayMid });
      Renderer.drawText(gachaRevealState.baseStats.hp || 0, infoX + 208, panelY + 360, { fontSize: 27, color: COLORS.white, bold: true });
      Renderer.drawText('基础战力 ' + gachaRevealState.power, infoX, panelY + 426, { fontSize: 20, color: COLORS.amber, bold: true });

      var traitY = panelY + 548;
      Renderer.drawRoundRect(panelX + 28, traitY, panelW - 56, 176, 7, 'rgba(255,255,255,0.045)', 'rgba(255,255,255,0.16)');

      if (gachaRevealState.trait) {
        var previewMember = { star: 1, trait: gachaRevealState.trait, traits: gachaRevealState.traits };
        var previewUnlocked = MemberSystem.getUnlockedTraits(previewMember);
        var previewLocked = MemberSystem.getLockedTraits(previewMember);
        drawTraitIcon(gachaRevealState.source, panelX + 48, traitY + 24, 70, rarityColor);
        Renderer.drawText('初始特质 ' + previewUnlocked.length + ' / 总特质 ' + gachaRevealState.traits.length, panelX + 138, traitY + 28, {
          fontSize: 22, color: rarityColor, bold: true
        });
        Renderer.drawText(previewUnlocked.map(function (item) { return item.name; }).join(' · '), panelX + 138, traitY + 70, {
          fontSize: 19, color: COLORS.white, bold: true, maxWidth: panelW - 196
        });
        if (previewLocked.length > 0) {
          Renderer.drawText('升星待解锁  ' + previewLocked.map(function (item) { return item.unlockStar + '★ ' + item.name; }).join('  '), panelX + 138, traitY + 111, {
            fontSize: 16, color: COLORS.grayMid, maxWidth: panelW - 196
          });
        }
      }

      var resultY = panelY + 748;
      Renderer.drawRoundRect(panelX + 28, resultY, panelW - 56, 126, 7,
        gachaRevealState.duplicate ? 'rgba(151,76,57,0.18)' : 'rgba(74,124,89,0.2)',
        gachaRevealState.duplicate ? COLORS.danger : COLORS.success);
      if (gachaRevealState.duplicate) {
        var fragmentReason = gachaRevealState.capacityFull ? '宿舍已满' : '重复角色';
        var starCost = StarSystem.getUpgradeCost(revealMember);
        Renderer.drawText(fragmentReason + ' · 已转化角色碎片 +' + gachaRevealState.fragments, panelX + 52, resultY + 22, {
          fontSize: 21, color: COLORS.danger, bold: true
        });
        Renderer.drawText(starCost ? '升星进度  ' + gachaRevealState.totalFragments + ' / ' + starCost : '该角色已达到五星', panelX + 52, resultY + 66, {
          fontSize: 19, color: COLORS.grayLight
        });
      } else {
        Renderer.drawText('NEW SURVIVOR', panelX + 52, resultY + 22, {
          fontSize: 15, color: COLORS.success, bold: true
        });
        Renderer.drawText('已加入营地小队 · 初始星级 1 星', panelX + 52, resultY + 57, {
          fontSize: 22, color: COLORS.white, bold: true
        });
      }

      if (gachaRevealState.desc) {
        Renderer.drawText(gachaRevealState.desc, panelX + 38, panelY + 910, {
          fontSize: 20, color: COLORS.grayLight, maxWidth: panelW - 76
        });
      }

      Renderer.drawRoundRect(panelX + 38, panelY + panelH - 90, panelW - 76, 64, 7, COLORS.danger, null);
      Renderer.drawText(gachaRevealState.actionLabel, cx, panelY + panelH - 58, {
        fontSize: 24, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
    };

    gachaOverlayActive = true;
  }

  function showGachaSummary(results) {
    closeGachaOverlay();
    var panelX = 24;
    var panelY = 76;
    var panelW = 702;
    var panelH = 1172;
    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_ok', panelX + 38, panelY + panelH - 86, panelW - 76, 60, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_close', panelX + panelW - 66, panelY + 12, 52, 52, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_panel', panelX, panelY, panelW, panelH, function() {});
    gachaRevealState = { phase: 'summary', elapsed: 0, results: results };
    gachaOverlayRender = function () {
      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.8)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 8, 'rgba(18,24,22,0.99)', COLORS.panelBorder);
      Renderer.fillRect(panelX, panelY, 7, panelH, COLORS.amber);
      Renderer.drawText('RECRUITMENT LOG', panelX + 28, panelY + 20, { fontSize: 14, color: COLORS.amber, bold: true });
      Renderer.drawText('本次接收  ' + results.length + ' 个幸存者信号', panelX + 28, panelY + 48, { fontSize: 27, color: COLORS.white, bold: true });
      Renderer.drawRoundRect(panelX + panelW - 66, panelY + 12, 52, 52, 6, COLORS.surfaceRaised, 'rgba(255,255,255,0.16)');
      Renderer.drawLine([{ x: panelX + panelW - 50, y: panelY + 28 }, { x: panelX + panelW - 30, y: panelY + 48 }], COLORS.grayLight, 3);
      Renderer.drawLine([{ x: panelX + panelW - 30, y: panelY + 28 }, { x: panelX + panelW - 50, y: panelY + 48 }], COLORS.grayLight, 3);

      var cardW = 315;
      var cardH = 162;
      var gapX = 16;
      var gapY = 12;
      for (var i = 0; i < results.length; i++) {
        var result = results[i];
        var charId = result.charId || result.id;
        var source = findCharacterById(charId) || result;
        var rarity = result.rarity || source.rarity || 'N';
        var color = RARITY_BG[rarity] || COLORS.grayMid;
        var col = i % 2;
        var row = Math.floor(i / 2);
        var x = panelX + 28 + col * (cardW + gapX);
        var y = panelY + 112 + row * (cardH + gapY);
        Renderer.drawRoundRect(x, y, cardW, cardH, 6, COLORS.surfaceRaised, color);
        drawCharacterPortrait(source, x + 8, y + 8, 104, cardH - 16, 4);
        Renderer.drawText(rarity, x + 126, y + 14, { fontSize: 15, color: color, bold: true });
        var summaryMember = findMemberByCharId(charId) || { star: 1 };
        drawRatedName(result.name || source.name, StarSystem.getStarsText(summaryMember), x + 126, y + 42, 174, 22, 12);
        Renderer.drawText(result.duplicate ? '碎片 +' + (result.fragments || 0) : '新成员', x + 126, y + 94, {
          fontSize: 18, color: result.duplicate ? COLORS.danger : COLORS.success, bold: true
        });
      }
      Renderer.drawRoundRect(panelX + 38, panelY + panelH - 86, panelW - 76, 60, 7, COLORS.danger, null);
      Renderer.drawText('收下全部', DW / 2, panelY + panelH - 56, { fontSize: 24, color: COLORS.white, align: 'center', baseline: 'middle', bold: true });
    };
    gachaOverlayActive = true;
  }

  function formatCost(cost) {
    var parts = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var label = MATERIAL_NAMES[keys[i]] || keys[i];
      parts.push(label + '×' + cost[keys[i]]);
    }
    return parts.join(' ');
  }

  function formatOwnedCost(cost) {
    var inventory = state.inventory || {};
    var parts = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var label = MATERIAL_NAMES[keys[i]] || keys[i];
      parts.push(label + '×' + (inventory[keys[i]] || 0));
    }
    return parts.join(' ');
  }

  function formatMissingCost(cost) {
    var inventory = state.inventory || {};
    var parts = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var owned = inventory[keys[i]] || 0;
      var required = cost[keys[i]];
      if (owned >= required) continue;
      var label = MATERIAL_NAMES[keys[i]] || keys[i];
      parts.push(label + ' ' + owned + '/' + required + '（缺' + (required - owned) + '）');
    }
    return parts.length > 0 ? parts.join(' · ') : '材料不足';
  }

  function handleTeam() {
    var members = state.members || [];
    if (members.length === 0) {
      UI.showDialog({ title: '小队', message: '当前没有队员。', buttons: [{ text: '确定' }] });
      return;
    }
    showTeamCards(members);
  }

  function showTeamCards(members) {
    var panelW = 702;
    var panelH = 1182;
    var panelX = (DW - panelW) / 2;
    var panelY = 76;
    var cardH = 286;
    var cardGap = 14;
    var closeSize = 56;
    var closeX = panelX + panelW - closeSize - 10;
    var closeY = panelY + 10;
    var listX = panelX + 12;
    var listY = panelY + 234;
    var listW = panelW - 24;
    var listH = panelH - 250;
    var upgradeButtonX = panelX + 364;
    var upgradeButtonY = panelY + 18;
    var upgradeButtonW = 252;
    var upgradeButtonH = 48;
    var filterX = panelX + 12;
    var filterY = panelY + 88;
    var filterGap = 10;
    var filterW = (panelW - 34) / 2;
    var filterH = 52;

    var sortLabels = {
      'default': '默认顺序', 'star_desc': '星级从高到低', 'star_asc': '星级从低到高',
      'power_desc': '战力从高到低', 'power_asc': '战力从低到高'
    };
    var statusLabels = {
      all: '全部状态', idle: '空闲', mission: '任务中', guard: '守卫中',
      injured: '受伤', growing: '成长中', resting: '休息中'
    };

    function getVisibleMembers() {
      return TeamViewSystem.apply(state, members, teamViewState);
    }

    function reopenTeam() {
      showTeamCards(state.members || []);
    }

    function openFilterPanel(title, items, key) {
      closeTeamOverlay();
      UI.showSelectionPanel({
        title: title,
        items: items,
        selectedIds: [String(teamViewState[key])],
        cardHeight: 126,
        confirmText: '应用',
        onCancel: reopenTeam,
        onConfirm: function (selected) {
          teamViewState[key] = selected[0].value;
          reopenTeam();
        }
      });
    }

    function openSortFilter() {
      var values = ['default', 'star_desc', 'star_asc', 'power_desc', 'power_asc'];
      openFilterPanel('小队排序', values.map(function (value) {
        return {
          id: value, value: value, title: sortLabels[value],
          subtitle: value === 'default' ? '保持角色原有顺序' : (value.indexOf('star') === 0 ? '按角色当前星级排列' : '按角色当前综合战力排列')
        };
      }), 'sort');
    }

    function openStarFilter() {
      var items = [{ id: '0', value: 0, title: '全部星级', subtitle: '不限制角色星级' }];
      for (var star = 1; star <= StarSystem.getMaxStar(); star++) {
        items.push({ id: String(star), value: star, title: star + '星角色', subtitle: '仅显示当前为' + star + '星的角色' });
      }
      openFilterPanel('筛选星级', items, 'star');
    }

    function openTraitFilter() {
      var names = TeamViewSystem.getTraitNames(members);
      var items = [{ id: 'all', value: 'all', title: '全部特质', subtitle: '不限制已解锁特质' }];
      for (var i = 0; i < names.length; i++) {
        items.push({ id: names[i], value: names[i], title: names[i], subtitle: '仅显示已解锁该特质的角色' });
      }
      openFilterPanel('筛选特质', items, 'trait');
    }

    function openStatusFilter() {
      var values = ['all', 'idle', 'mission', 'guard', 'injured', 'growing', 'resting'];
      openFilterPanel('筛选人物状态', values.map(function (value) {
        return { id: value, value: value, title: statusLabels[value], subtitle: value === 'all' ? '不限制人物状态' : '仅显示' + statusLabels[value] + '角色' };
      }), 'status');
    }

    function resetTeamFilters() {
      teamViewState = { sort: 'default', star: 0, trait: 'all', status: 'all' };
      showTeamCards(state.members || []);
    }

    function getUpgradeableMembers() {
      return members.filter(function (member) {
        return StarSystem.canUpgrade(state, member);
      });
    }

    function upgradeAllMembers() {
      var result = StarSystem.upgradeAll(state, members);
      if (!result.success) return;
      Storage.save(state);
      closeTeamOverlay();
      var details = result.members.map(function (entry) {
        return entry.name + '  ' + entry.previousStar + '★ → ' + entry.star + '★' +
          (entry.upgrades > 1 ? '（连续' + entry.upgrades + '次）' : '');
      });
      UI.showDialog({
        title: '一键升星完成',
        message: '已为' + result.memberCount + '名角色完成' + result.upgrades + '次升星，消耗' + result.spent + '枚角色碎片。\n\n' + details.join('\n'),
        buttons: [{ text: '返回小队', callback: function () { showTeamCards(state.members || []); } }]
      });
    }

    var oldIds = [
      'dialog_overlay', 'dialog_btn_team_panel', 'dialog_btn_tclose', 'dialog_btn_team_upgrade_all',
      'dialog_btn_team_sort', 'dialog_btn_team_star_filter', 'dialog_btn_team_trait_filter',
      'dialog_btn_team_status_filter', 'dialog_btn_team_filter_reset'
    ];
    for (var r = 0; r < oldIds.length; r++) Input.removeTouchRegion(oldIds[r]);
    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, closeTeamOverlay);
    Input.addTouchRegion('dialog_btn_tclose', closeX, closeY, closeSize, closeSize, closeTeamOverlay);
    if (getUpgradeableMembers().length > 0) {
      Input.addTouchRegion('dialog_btn_team_upgrade_all', upgradeButtonX, upgradeButtonY, upgradeButtonW, upgradeButtonH, upgradeAllMembers);
    }
    Input.addTouchRegion('dialog_btn_team_sort', filterX, filterY, filterW, filterH, openSortFilter);
    Input.addTouchRegion('dialog_btn_team_star_filter', filterX + filterW + filterGap, filterY, filterW, filterH, openStarFilter);
    Input.addTouchRegion('dialog_btn_team_trait_filter', filterX, filterY + filterH + 8, filterW, filterH, openTraitFilter);
    Input.addTouchRegion('dialog_btn_team_status_filter', filterX + filterW + filterGap, filterY + filterH + 8, filterW, filterH, openStatusFilter);
    Input.addTouchRegion('dialog_btn_team_filter_reset', panelX + panelW - 94, panelY + 201, 72, 28, resetTeamFilters);
    Input.addTouchRegion('dialog_btn_team_panel', panelX, panelY, panelW, panelH, function() {});

    function drawMemberCard(m, cx, cy, cw) {
      var rarBg = RARITY_BG[m.rarity] || '#555';
      var canUpgrade = StarSystem.canUpgrade(state, m);
      Renderer.drawRoundRect(cx, cy, cw, cardH, 7,
        canUpgrade ? 'rgba(52,48,29,0.98)' : COLORS.surfaceRaised,
        canUpgrade ? COLORS.amber : rarBg);
      if (canUpgrade) {
        Renderer.fillRect(cx, cy + 8, 7, cardH - 16, COLORS.amber);
        Renderer.drawLine([{ x: cx + 12, y: cy + 4 }, { x: cx + cw - 12, y: cy + 4 }], COLORS.amber, 3);
      }

      var avW = 164;
      var avH = cardH - 20;
      drawCharacterPortrait(m, cx + 10, cy + 10, avW, avH, 6);

      var ix = cx + avW + 28;
      var infoW = cw - avW - 42;
      var memberAge = m.age || 25;
      drawRatedName(m.name, StarSystem.getStarsText(m), ix, cy + 17, infoW - 150, 24, 15);
      Renderer.drawText(memberAge + '岁 · ' + (SPECIALTY_NAMES[m.specialty] || m.specialty || '无') + '专精', cx + cw - 14, cy + 20, {
        fontSize: 16, color: COLORS.grayLight, align: 'right'
      });

      var hasInjury = !!m.injury;
      var normalizedStatus = hasInjury ? 'injured' : (m.status || 'idle');
      if (!hasInjury && normalizedStatus === 'injured') normalizedStatus = 'idle';
      var sText = MEMBER_STATUS_NAMES[normalizedStatus] || normalizedStatus || '空闲';
      if (hasInjury) sText += '（' + (INJURY_NAMES[m.injury] || m.injury) + '）';
      var sColor = normalizedStatus === 'idle' ? COLORS.success : (hasInjury ? COLORS.danger : COLORS.amber);
      Renderer.drawText(sText + '  体力 ' + Math.floor(m.stamina || 0) + '  士气 ' + Math.floor(m.morale || 0), ix, cy + 53, {
        fontSize: 17, color: sColor, maxWidth: canUpgrade ? infoW - 106 : infoW
      });
      if (canUpgrade) {
        Renderer.drawRoundRect(cx + cw - 104, cy + 46, 90, 32, 5, COLORS.amber, null);
        Renderer.drawText('可升星 ↑', cx + cw - 59, cy + 62, {
          fontSize: 15, color: COLORS.bgDeep, align: 'center', baseline: 'middle', bold: true
        });
      }

      var es = MemberSystem.getEffectiveStats(m, state);
      var cp = MemberSystem.getCombatPower(m, state);
      Renderer.drawText('攻击 ' + es.atk + '   防御 ' + es.def + '   生命 ' + MemberSystem.getCurrentHealth(m, state) + '/' + es.hp + '   战力 ' + cp, ix, cy + 84, {
        fontSize: 17, color: COLORS.grayLight, maxWidth: infoW
      });
      Renderer.drawLine([{ x: ix, y: cy + 119 }, { x: cx + cw - 14, y: cy + 119 }], 'rgba(197,195,185,0.16)', 1);
      Renderer.drawText('性格', ix, cy + 133, { fontSize: 15, color: COLORS.grayMid, bold: true });
      Renderer.drawText(m.personality || '沉着务实', ix + 52, cy + 131, {
        fontSize: 17, color: COLORS.white, maxWidth: infoW - 52
      });

      var memberTraits = MemberSystem.getTraits(m);
      var unlockedTraits = MemberSystem.getUnlockedTraits(m);
      Renderer.drawText('特质档案  ' + unlockedTraits.length + '/' + memberTraits.length, ix, cy + 153, { fontSize: 14, color: COLORS.grayMid, bold: true });
      for (var traitIndex = 0; traitIndex < memberTraits.length; traitIndex++) {
        var cardTrait = memberTraits[traitIndex];
        var cardTraitLocked = (cardTrait.unlockStar || 1) > StarSystem.getStar(m);
        var cardTraitX = ix + traitIndex * 72;
        drawTraitIcon(m, cardTraitX, cy + 177, 52, rarBg, cardTrait, cardTraitLocked);
        Renderer.drawText(cardTrait.name, cardTraitX + 26, cy + 237, {
          fontSize: 11, color: cardTraitLocked ? COLORS.grayMid : COLORS.grayLight, align: 'center', bold: !cardTraitLocked, maxWidth: 64
        });
      }
      var cardEquipment = m.equipment || {};
      Renderer.drawText('武器 ' + (cardEquipment.weapon ? cardEquipment.weapon.name : '未装备') + ' · 护甲 ' + (cardEquipment.armor ? cardEquipment.armor.name : '未装备'), ix, cy + cardH - 29, {
        fontSize: 13, color: COLORS.grayMid
      });
      Renderer.drawRoundRect(cx + cw - 54, cy + cardH - 34, 40, 22, 3, rarBg, null);
      Renderer.drawText(m.rarity || 'N', cx + cw - 34, cy + cardH - 23, {
        fontSize: 13, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
    }

    teamList = List.create({
      x: listX,
      y: listY,
      w: listW,
      h: listH,
      itemHeight: cardH + cardGap,
      renderItem: function(member, index, x, y, w) {
        drawMemberCard(member, x, y + 2, w - 10);
      },
      onItemTap: function(member) {
        closeTeamOverlay();
        showStarPanel(member);
      }
    });
    teamList.setItems(getVisibleMembers());

    teamOverlayRender = function() {
      var upgradeableCount = getUpgradeableMembers().length;
      var visibleMembers = getVisibleMembers();
      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.74)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 8, COLORS.bgDeep, COLORS.panelBorder);
      Renderer.drawText('幸存者档案', panelX + 24, panelY + 24, {
        fontSize: 28, color: COLORS.white, bold: true
      });
      Renderer.drawText(members.length + '/' + ResidenceSystem.getCapacity(state), panelX + 228, panelY + 30, {
        fontSize: 19, color: COLORS.grayMid
      });
      Renderer.drawRoundRect(upgradeButtonX, upgradeButtonY, upgradeButtonW, upgradeButtonH, 6,
        upgradeableCount > 0 ? COLORS.danger : COLORS.grayDark,
        upgradeableCount > 0 ? COLORS.amber : 'rgba(255,255,255,0.1)');
      Renderer.drawText(upgradeableCount > 0 ? '↑ 一键升星 · ' + upgradeableCount + '人' : '暂无可升星角色',
        upgradeButtonX + upgradeButtonW / 2, upgradeButtonY + upgradeButtonH / 2, {
          fontSize: 17, color: upgradeableCount > 0 ? COLORS.white : COLORS.grayMid,
          align: 'center', baseline: 'middle', bold: true, maxWidth: upgradeButtonW - 20
        });
      Renderer.drawRoundRect(closeX, closeY, closeSize, closeSize, 6, COLORS.surfaceRaised, 'rgba(174,157,111,0.34)');
      Renderer.drawLine([{ x: closeX + 18, y: closeY + 18 }, { x: closeX + 38, y: closeY + 38 }], COLORS.grayLight, 3);
      Renderer.drawLine([{ x: closeX + 38, y: closeY + 18 }, { x: closeX + 18, y: closeY + 38 }], COLORS.grayLight, 3);
      function drawFilterButton(x, y, icon, label, value, active) {
        Renderer.drawRoundRect(x, y, filterW, filterH, 5,
          active ? 'rgba(77,91,64,0.72)' : COLORS.surfaceRaised,
          active ? COLORS.success : 'rgba(174,157,111,0.25)');
        Renderer.drawText(icon, x + 18, y + filterH / 2, {
          fontSize: 18, color: active ? COLORS.success : COLORS.amber, baseline: 'middle', bold: true
        });
        Renderer.drawText(label, x + 46, y + 8, { fontSize: 12, color: COLORS.grayMid, bold: true });
        Renderer.drawText(value + '  ▾', x + 46, y + 27, {
          fontSize: 16, color: COLORS.white, bold: true, maxWidth: filterW - 62
        });
      }
      drawFilterButton(filterX, filterY, '⇅', '排序', sortLabels[teamViewState.sort], teamViewState.sort !== 'default');
      drawFilterButton(filterX + filterW + filterGap, filterY, '★', '星级', teamViewState.star ? teamViewState.star + '星' : '全部星级', !!teamViewState.star);
      drawFilterButton(filterX, filterY + filterH + 8, '◆', '特质', teamViewState.trait === 'all' ? '全部特质' : teamViewState.trait, teamViewState.trait !== 'all');
      drawFilterButton(filterX + filterW + filterGap, filterY + filterH + 8, '●', '状态', statusLabels[teamViewState.status], teamViewState.status !== 'all');
      Renderer.drawText('显示 ' + visibleMembers.length + ' / ' + members.length + ' 名角色', panelX + 18, panelY + 205, {
        fontSize: 14, color: visibleMembers.length === 0 ? COLORS.danger : COLORS.grayMid, bold: true
      });
      Renderer.drawText('重置', panelX + panelW - 58, panelY + 205, {
        fontSize: 14, color: COLORS.amber, align: 'center', bold: true
      });
      if (visibleMembers.length === 0) {
        Renderer.drawText('没有符合当前条件的角色', DW / 2, listY + 118, {
          fontSize: 21, color: COLORS.grayMid, align: 'center', bold: true
        });
      }
      teamList.render();
    };
    teamOverlayActive = true;
  }

  var teamOverlayRender = null;
  var teamOverlayActive = false;

  function closeTeamOverlay() {
    teamOverlayActive = false;
    teamOverlayRender = null;
    if (teamList) teamList.destroy();
    teamList = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_team_panel');
    Input.removeTouchRegion('dialog_btn_tclose');
    Input.removeTouchRegion('dialog_btn_team_upgrade_all');
    Input.removeTouchRegion('dialog_btn_team_sort');
    Input.removeTouchRegion('dialog_btn_team_star_filter');
    Input.removeTouchRegion('dialog_btn_team_trait_filter');
    Input.removeTouchRegion('dialog_btn_team_status_filter');
    Input.removeTouchRegion('dialog_btn_team_filter_reset');
  }

  function showStarPanel(member) {
    closeStarOverlay();
    closeGachaOverlay();
    var panelX = 24;
    var panelY = 76;
    var panelW = 702;
    var panelH = 1172;
    starOverlayState = { member: member, notice: '' };

    function closeAndReturnToTeam() {
      closeStarOverlay();
      showTeamCards(state.members || []);
    }

    function clearStarRegions() {
      Input.removeTouchRegion('dialog_overlay');
      Input.removeTouchRegion('dialog_btn_star_upgrade');
      Input.removeTouchRegion('dialog_btn_star_close');
      Input.removeTouchRegion('dialog_btn_star_panel');
      Input.removeTouchRegion('dialog_btn_member_weapon');
      Input.removeTouchRegion('dialog_btn_member_armor');
      for (var clearTraitIndex = 0; clearTraitIndex < 4; clearTraitIndex++) {
        Input.removeTouchRegion('dialog_btn_star_trait_' + clearTraitIndex);
      }
    }

    function getEquipmentBonusText(item) {
      if (!item) return '当前槽位为空';
      var parts = [];
      var keys = Object.keys(item.bonus || {});
      for (var i = 0; i < keys.length; i++) {
        parts.push((EQUIPMENT_BONUS_NAMES[keys[i]] || keys[i]) + '+' + item.bonus[keys[i]]);
      }
      return parts.length > 0 ? parts.join('  ') : '无额外属性';
    }

    function openEquipmentEditor(slot) {
      if (member.status === 'mission') {
        starOverlayState.notice = '任务中的成员无法调整装备';
        return;
      }
      var equipment = member.equipment || {};
      var current = equipment[slot];
      var equipmentOptions = InventorySystem.getEquipmentOptions(state, slot);
      var slotLabel = slot === 'weapon' ? '武器' : '护甲';
      var items = [];
      for (var i = 0; i < equipmentOptions.length; i++) {
        var option = equipmentOptions[i];
        var item = option.item;
        var isCurrent = option.ownerId === member.id;
        items.push({
          id: (option.location === 'equipped' ? 'member_' + option.ownerId + '_' : 'bag_') + (item.instanceId || item.id + '_' + i),
          value: {
            action: isCurrent ? 'unequip' : 'equip',
            itemId: item.instanceId || item.id,
            sourceMemberId: option.ownerId
          },
          title: item.name,
          badge: isCurrent ? '卸' : (option.locked ? '锁' : (item.tier || 'N')),
          badgeColor: isCurrent ? COLORS.danger : (RARITY_BG[item.tier] || RARITY_BG.N),
          subtitle: isCurrent
            ? '当前由' + member.name + '装备 · 点击卸下'
            : (option.location === 'equipped'
              ? '由' + option.owner + '装备' + (option.locked ? ' · 任务中锁定' : ' · 选择后转移')
              : '仓库中 · 可直接装备'),
          lines: [item.desc || '营地装备', getEquipmentBonusText(item), item.firearm ? '弹药库存 ' + (state.inventory[item.ammoType] || 0) : '无需弹药'],
          disabled: option.locked && !isCurrent,
          disabledReason: '任务中成员的装备无法转移'
        });
      }
      clearStarRegions();
      if (items.length === 0) {
        UI.showDialog({
          title: slotLabel + '装备',
          message: '仓库中没有可用' + slotLabel + '。可前往维修工坊制造装备。',
          buttons: [{ text: '返回档案', callback: registerStarRegions }]
        });
        return;
      }
      UI.showSelectionPanel({
        title: member.name + ' · ' + slotLabel,
        items: items,
        confirmText: '应用装备',
        onCancel: registerStarRegions,
        onConfirm: function (selected) {
          var command = selected[0].value;
          var result = command.action === 'unequip'
            ? InventorySystem.unequipMember(state, member.id, slot)
            : InventorySystem.equipMember(state, member.id, command.itemId, slot, command.sourceMemberId);
          starOverlayState.notice = result.success
            ? (command.action === 'unequip'
              ? slotLabel + '已卸下并放回仓库'
              : '已装备' + result.equipped.name + (result.sourceMember ? ' · 来自' + result.sourceMember.name : ''))
            : result.reason;
          if (result.success) Storage.save(state);
          registerStarRegions();
        }
      });
    }

    function registerStarRegions() {
      clearStarRegions();
      Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, closeAndReturnToTeam);
      if (StarSystem.canUpgrade(state, member)) {
        Input.addTouchRegion('dialog_btn_star_upgrade', panelX + 38, panelY + panelH - 90, panelW - 76, 64, function () {
          var result = StarSystem.upgrade(state, member);
          if (!result.success) return;
          Storage.save(state);
          starOverlayState.notice = '升星成功 · ' + result.unlock;
          registerStarRegions();
        });
      }
      Input.addTouchRegion('dialog_btn_star_close', panelX + panelW - 66, panelY + 12, 52, 52, closeAndReturnToTeam);
      var traits = MemberSystem.getTraits(member);
      function addTraitRegion(trait, traitIndex) {
        Input.addTouchRegion('dialog_btn_star_trait_' + traitIndex, panelX + 268 + traitIndex * 72, panelY + 316, 62, 82, function () {
          var locked = (trait.unlockStar || 1) > StarSystem.getStar(member);
          clearStarRegions();
          UI.showDialog({
            title: trait.name,
            message: trait.desc + '\n\n' + (locked ? '解锁条件：角色达到 ' + trait.unlockStar + ' 星' : '当前状态：已解锁，效果已生效'),
            buttons: [{ text: '返回', callback: registerStarRegions }]
          });
        });
      }
      for (var traitIndex = 0; traitIndex < traits.length; traitIndex++) addTraitRegion(traits[traitIndex], traitIndex);
      if (member.status !== 'mission') {
        Input.addTouchRegion('dialog_btn_member_weapon', panelX + 28, panelY + 984, 316, 66, function () {
          openEquipmentEditor('weapon');
        });
        Input.addTouchRegion('dialog_btn_member_armor', panelX + 358, panelY + 984, 316, 66, function () {
          openEquipmentEditor('armor');
        });
      }
      Input.addTouchRegion('dialog_btn_star_panel', panelX, panelY, panelW, panelH, function() {});
    }

    registerStarRegions();
    starOverlayRender = function () {
      if (!starOverlayState) return;
      var currentStar = StarSystem.getStar(member);
      var maxStar = StarSystem.getMaxStar();
      var nextStar = Math.min(maxStar, currentStar + 1);
      var currentBonus = StarSystem.getBonus(currentStar);
      var nextBonus = StarSystem.getBonus(nextStar);
      var cost = StarSystem.getUpgradeCost(currentStar);
      var fragments = StarSystem.getFragments(state, member);
      var canUpgrade = StarSystem.canUpgrade(state, member);
      var rarityColor = RARITY_BG[member.rarity] || COLORS.grayMid;

      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.8)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 8, 'rgba(18,24,22,0.99)', rarityColor);
      Renderer.fillRect(panelX, panelY, 7, panelH, rarityColor);
      Renderer.drawText('SURVIVOR DOSSIER', panelX + 28, panelY + 20, { fontSize: 14, color: COLORS.amber, bold: true });
      Renderer.drawText('幸存者档案', panelX + 28, panelY + 46, { fontSize: 29, color: COLORS.white, bold: true });
      Renderer.drawRoundRect(panelX + panelW - 66, panelY + 12, 52, 52, 6, COLORS.surfaceRaised, 'rgba(255,255,255,0.16)');
      Renderer.drawLine([{ x: panelX + panelW - 50, y: panelY + 28 }, { x: panelX + panelW - 30, y: panelY + 48 }], COLORS.grayLight, 3);
      Renderer.drawLine([{ x: panelX + panelW - 30, y: panelY + 28 }, { x: panelX + panelW - 50, y: panelY + 48 }], COLORS.grayLight, 3);

      drawCharacterPortrait(member, panelX + 28, panelY + 118, 210, 270, 7);
      drawRatedName(member.name, StarSystem.getStarsText(member), panelX + 268, panelY + 134, 370, 37, 18);
      Renderer.drawText((member.rarity || 'N') + ' · ' + (SPECIALTY_NAMES[member.specialty] || member.specialty || '无') + '专精', panelX + 268, panelY + 194, {
        fontSize: 19, color: rarityColor, bold: true
      });
      Renderer.drawText('当前战力 ' + MemberSystem.getCombatPower(member, state), panelX + panelW - 36, panelY + 194, {
        fontSize: 18, color: COLORS.white, align: 'right', bold: true
      });
      Renderer.drawText(member.personality || '沉着务实', panelX + 268, panelY + 242, { fontSize: 19, color: COLORS.grayLight, maxWidth: 370 });
      var allMemberTraits = MemberSystem.getTraits(member);
      Renderer.drawText('特质档案  ' + MemberSystem.getUnlockedTraits(member).length + '/' + allMemberTraits.length, panelX + 268, panelY + 286, {
        fontSize: 16, color: rarityColor, bold: true, maxWidth: 370
      });
      for (var traitIndex = 0; traitIndex < allMemberTraits.length; traitIndex++) {
        var panelTrait = allMemberTraits[traitIndex];
        var traitLocked = (panelTrait.unlockStar || 1) > currentStar;
        var traitX = panelX + 268 + traitIndex * 72;
        drawTraitIcon(member, traitX, panelY + 316, 54, rarityColor, panelTrait, traitLocked);
        Renderer.drawText(panelTrait.name, traitX + 27, panelY + 380, {
          fontSize: 11, color: traitLocked ? COLORS.grayMid : COLORS.grayLight, align: 'center', bold: !traitLocked, maxWidth: 66
        });
      }

      var progressY = panelY + 420;
      Renderer.drawRoundRect(panelX + 28, progressY, panelW - 56, 142, 7, 'rgba(255,255,255,0.045)', 'rgba(174,157,111,0.3)');
      Renderer.drawText(currentStar >= maxStar ? '已达到最高星级' : currentStar + ' 星  →  ' + nextStar + ' 星', panelX + 52, progressY + 20, {
        fontSize: 25, color: currentStar >= maxStar ? COLORS.success : COLORS.white, bold: true
      });
      Renderer.drawText(currentStar >= maxStar ? '该角色的全部能力均已解锁' : '角色碎片  ' + fragments + ' / ' + cost, panelX + panelW - 52, progressY + 23, {
        fontSize: 20, color: fragments >= cost ? COLORS.success : COLORS.amber, align: 'right', bold: true
      });
      Renderer.drawRoundRect(panelX + 52, progressY + 86, panelW - 104, 12, 6, COLORS.grayDark, null);
      if (currentStar >= maxStar || fragments > 0) {
        var progress = currentStar >= maxStar ? 1 : Math.min(1, fragments / cost);
        Renderer.drawRoundRect(panelX + 52, progressY + 86, Math.max(12, (panelW - 104) * progress), 12, 6,
          progress >= 1 ? COLORS.success : COLORS.amber, null);
      }

      Renderer.drawText('升星效果预览', panelX + 28, panelY + 592, { fontSize: 23, color: COLORS.white, bold: true });
      var rows = [
        { label: '基础属性', current: '+' + currentBonus.statPercent + '%', next: '+' + nextBonus.statPercent + '%' },
        { label: '专属特质', current: Math.round(currentBonus.traitMultiplier * 100) + '%', next: Math.round(nextBonus.traitMultiplier * 100) + '%' },
        { label: '解锁能力', current: currentStar >= maxStar ? '全部解锁' : '未解锁', next: currentStar >= maxStar ? '全部解锁' : StarSystem.getUnlock(nextStar, member) }
      ];
      for (var i = 0; i < rows.length; i++) {
        var rowY = panelY + 636 + i * 116;
        Renderer.drawRoundRect(panelX + 28, rowY, panelW - 56, 98, 6, COLORS.surfaceRaised, 'rgba(255,255,255,0.13)');
        Renderer.drawText(rows[i].label, panelX + 50, rowY + 17, { fontSize: 17, color: COLORS.grayMid, bold: true });
        Renderer.drawText(rows[i].current, panelX + 50, rowY + 51, { fontSize: 21, color: COLORS.grayLight, bold: true, maxWidth: 180 });
        Renderer.drawText('→', panelX + 250, rowY + 54, { fontSize: 25, color: COLORS.amber, align: 'center', baseline: 'middle' });
        Renderer.drawText(rows[i].next, panelX + 286, rowY + 51, { fontSize: i === 2 ? 17 : 22, color: COLORS.success, bold: true, maxWidth: 350 });
      }

      var memberEquipment = member.equipment || {};
      var equipmentLocked = member.status === 'mission';
      var weapon = memberEquipment.weapon;
      var armor = memberEquipment.armor;
      var equipmentY = panelY + 984;
      var weaponLabel = equipmentLocked ? '武器 · 任务中锁定' : '武器';
      if (weapon && weapon.firearm) weaponLabel += ' · 弹药 ' + (state.inventory[weapon.ammoType] || 0);
      Renderer.drawRoundRect(panelX + 28, equipmentY, 316, 66, 6,
        equipmentLocked ? 'rgba(31,35,33,0.92)' : COLORS.surfaceRaised,
        equipmentLocked ? COLORS.grayDark : (weapon ? rarityColor : 'rgba(255,255,255,0.13)'));
      Renderer.drawText(weaponLabel, panelX + 46, equipmentY + 10, {
        fontSize: 13, color: equipmentLocked ? COLORS.grayMid : COLORS.amber, bold: true
      });
      Renderer.drawText(weapon ? weapon.name : '未装备 · 点击选择', panelX + 46, equipmentY + 32, {
        fontSize: 17, color: equipmentLocked ? COLORS.grayMid : COLORS.white, bold: !!weapon
      });
      Renderer.drawRoundRect(panelX + 358, equipmentY, 316, 66, 6,
        equipmentLocked ? 'rgba(31,35,33,0.92)' : COLORS.surfaceRaised,
        equipmentLocked ? COLORS.grayDark : (armor ? rarityColor : 'rgba(255,255,255,0.13)'));
      Renderer.drawText(equipmentLocked ? '护甲 · 任务中锁定' : '护甲', panelX + 376, equipmentY + 10, {
        fontSize: 13, color: equipmentLocked ? COLORS.grayMid : COLORS.amber, bold: true
      });
      Renderer.drawText(armor ? armor.name : '未装备 · 点击选择', panelX + 376, equipmentY + 32, {
        fontSize: 17, color: equipmentLocked ? COLORS.grayMid : COLORS.white, bold: !!armor
      });

      if (starOverlayState.notice) {
        Renderer.drawText(starOverlayState.notice, panelX + 38, panelY + 1058, {
          fontSize: 17, color: COLORS.success, bold: true, maxWidth: panelW - 76
        });
      }
      var buttonColor = canUpgrade ? COLORS.danger : COLORS.grayDark;
      var buttonText = currentStar >= maxStar ? '已达最高星级' : (canUpgrade ? '消耗 ' + cost + ' 碎片升至 ' + nextStar + ' 星' : '碎片不足 · 还差 ' + Math.max(0, cost - fragments));
      Renderer.drawRoundRect(panelX + 38, panelY + panelH - 90, panelW - 76, 64, 7, buttonColor, null);
      Renderer.drawText(buttonText, DW / 2, panelY + panelH - 58, {
        fontSize: 22, color: canUpgrade ? COLORS.white : COLORS.grayLight, align: 'center', baseline: 'middle', bold: true, maxWidth: panelW - 110
      });
    };
  }

  function closeStarOverlay() {
    starOverlayRender = null;
    starOverlayState = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_star_upgrade');
    Input.removeTouchRegion('dialog_btn_star_close');
    Input.removeTouchRegion('dialog_btn_star_panel');
    Input.removeTouchRegion('dialog_btn_member_weapon');
    Input.removeTouchRegion('dialog_btn_member_armor');
    for (var traitIndex = 0; traitIndex < 4; traitIndex++) Input.removeTouchRegion('dialog_btn_star_trait_' + traitIndex);
  }

  function closeGachaOverlay() {
    gachaOverlayActive = false;
    gachaOverlayRender = null;
    gachaRevealState = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_gacha_ok');
    Input.removeTouchRegion('dialog_btn_gacha_close');
    Input.removeTouchRegion('dialog_btn_gacha_panel');
  }

  function handleBag() {
    UI.showInventoryPanel({
      materials: InventorySystem.getMaterialEntries(state),
      equipment: InventorySystem.getEquipmentEntries(state),
      summary: InventorySystem.getSummary(state)
    });
  }

  function handleSave() {
    var SaveSlotsScene = require('./save-slots-scene');
    GameLoop.replaceScene(SaveSlotsScene.create({
      mode: 'save',
      gameState: state,
      onSaved: function () {
        GameLoop.replaceScene(CampScene.create(state));
      },
      onBack: function () {
        GameLoop.replaceScene(CampScene.create(state));
      }
    }));
  }

  function handleEndDay() {
    var quest = StorySystem.checkTrigger(state);
    if (quest) {
      UI.showTextBox({
        lines: quest.narrative,
        onComplete: function () {
          StorySystem.completeQuest(state, quest.id);
          showEndDayConfirm();
        }
      });
    } else {
      showEndDayConfirm();
    }
  }

  function showEndDayConfirm() {
    UI.showDialog({
      title: '结束白昼行动',
      message: '确定要结束这一天吗？',
      buttons: [
        {
          text: '确定',
          callback: function () {
            var nightResult = NightEventSystem.processNight(state);
            GameLoop.replaceScene(NightScene.create(state, nightResult));
          }
        },
        { text: '取消' }
      ]
    });
  }

  function registerNavRegions() {
    var handlers = {
      nav_team: handleTeam,
      nav_bag: handleBag,
      nav_save: handleSave,
      nav_endday: handleEndDay
    };
    for (var i = 0; i < NAV_BUTTONS.length; i++) {
      (function (index) {
        var btn = NAV_BUTTONS[index];
        var r = getNavRect(index);
        Input.addTouchRegion(btn.id, r.x, r.y, r.w, r.h, function () {
          if (UI.hasOverlay() || teamOverlayActive) return;
          handlers[btn.id]();
        });
      })(i);
    }
  }

  function registerSettingsButton() {
    Input.addTouchRegion('btn_settings', DW - 70, 17, 48, 48, function () {
      if (UI.hasOverlay() || teamOverlayActive) return;
      handleSettings();
    });
  }

  function handleSettings() {
    UI.showDialog({
      title: '系统设置',
      message: '',
      buttons: [
        { text: '返回主菜单', callback: function () {
          UI.showDialog({
            title: '确认返回',
            message: '返回主菜单前会自动存档。\n确定要返回吗？',
            buttons: [
              { text: '确定', callback: function () {
                Storage.save(state);
                GameLoop.replaceScene(createTitleScene());
              }},
              { text: '取消' }
            ]
          });
        }},
        { text: '读取存档', callback: function () {
          if (!Storage.hasSave()) {
            UI.showDialog({ title: '读取存档', message: '没有找到存档', buttons: [{ text: '确定' }] });
            return;
          }
          var SaveSlotsScene = require('./save-slots-scene');
          GameLoop.replaceScene(SaveSlotsScene.create({
            mode: 'load',
            onLoad: function (loaded) {
              var DayStart = require('./day-start');
              GameLoop.replaceScene(DayStart.create(loaded));
            },
            onBack: function () {
              GameLoop.replaceScene(CampScene.create(state));
            }
          }));
        }},
        { text: '取消' }
      ]
    });
  }

  function createTitleScene() {
    var game = require('../game-title');
    return game.createTitleScene();
  }

  // Self-reference for settings reload
  var CampScene = { create: create };

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit,
  };
}

module.exports = {
  create: create,
};

};

__modules["js/scenes/victory-scene.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var Storage = require('../core/storage');
var CampScene = require('./camp-scene');
var NightEventSystem = require('../systems/night-event');
var NightScene = require('./night-scene');
var UI = require('../ui/ui-manager');
var StorySystem = require('../systems/story');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

function create(gameState) {
  var state = gameState;

  function init() {
    state.story.mainQuest = null;
    state.endlessMode = true;
  }

  function onEnter() {
    Input.clearAllRegions();

    Input.addTouchRegion('endless_continue', (DW - 400) / 2, 900, 400, 80, function () {
      GameLoop.replaceScene(CampScene.create(state));
    });
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update(dt) {}

  function render() {
    Renderer.clear();
    Renderer.fillRect(0, 0, DW, DH, COLORS.bgDark);
    Renderer.fillRect(0, 0, DW, 4, COLORS.amber);

    Renderer.drawText('广播完成', DW / 2, 250, {
      fontSize: 56, color: COLORS.amber, align: 'center', bold: true,
    });

    Renderer.drawText('七号营地坚守45天，黑雨真相已经越过封锁线。', DW / 2, 370, {
      fontSize: 28, color: COLORS.white, align: 'center',
    });

    Renderer.drawText('生存目标: ' + StorySystem.getSurvivalTargetDay() + ' / ' + StorySystem.getSurvivalTargetDay() + '天', DW / 2, 450, {
      fontSize: 32, color: COLORS.militaryGreen, align: 'center', bold: true,
    });
    Renderer.drawText('击杀丧尸: ' + (state.stats.totalZombiesKilled || 0), DW / 2, 500, {
      fontSize: 26, color: COLORS.grayLight, align: 'center',
    });
    Renderer.drawText('招募成员: ' + (state.stats.totalMembersRecruited || 0), DW / 2, 545, {
      fontSize: 26, color: COLORS.grayLight, align: 'center',
    });

    Renderer.drawText('留守模式已解锁', DW / 2, 660, {
      fontSize: 30, color: COLORS.bloodRed, align: 'center', bold: true,
    });
    Renderer.drawText('摆渡人会继续接应幸存者，白塔也不会停止追踪。', DW / 2, 720, {
      fontSize: 24, color: COLORS.grayLight, align: 'center',
    });
    Renderer.drawText('每10天可能出现一次超级尸潮', DW / 2, 760, {
      fontSize: 22, color: COLORS.grayMid, align: 'center',
    });

    var btnW = 400;
    var btnX = (DW - btnW) / 2;
    Renderer.drawRoundRect(btnX, 900, btnW, 80, 12, COLORS.militaryGreen, null);
    Renderer.drawText('继续守夜', DW / 2, 940, {
      fontSize: 34, color: COLORS.white, align: 'center', baseline: 'middle', bold: true,
    });
  }

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit,
  };
}

module.exports = { create: create };

};

__modules["js/scenes/day-start.js"] = function(module, exports, require) {
var StorySystem = require('../systems/story');

function create(gameState) {
  if (gameState.pendingMissionInteractions && gameState.pendingMissionInteractions.length > 0) {
    var MissionInteractionScene = require('./mission-interaction-scene');
    return MissionInteractionScene.create(gameState);
  }
  if (gameState.pendingMissionReports && gameState.pendingMissionReports.length > 0) {
    var MissionReportScene = require('./mission-report-scene');
    return MissionReportScene.create(gameState);
  }
  if (StorySystem.isGameComplete(gameState)) {
    var VictoryScene = require('./victory-scene');
    return VictoryScene.create(gameState);
  }
  var CampScene = require('./camp-scene');
  return CampScene.create(gameState);
}

module.exports = { create: create };

};

__modules["js/data/world.js"] = function(module, exports, require) {
module.exports = {
  name: '黑雨协议',
  city: '临江市',
  camp: '七号营地',
  coreTheme: '文明不是被围墙保存，而是被人们在匮乏中仍愿意承担的选择保存。',
  motifs: ['失真的天气预报', '永远慢七分钟的站钟', '写满名字的守夜簿', '黑雨落在铁皮上的声音'],
  factions: {
    whiteTower: '白塔应急委员会掌握封锁区广播和撤离名额，坚信牺牲少数区域才能保住更多城市。',
    ferrymen: '摆渡人由运输工、医护和散兵组成，在封锁线之间转移平民，不服从白塔的名单制度。',
    ashMarket: '灰市联盟控制旧城仓库，以物资和情报换取忠诚，认为末日里信用比法律更可靠。'
  },
  prologue: [
    '黑雨落下时，临江市的天气预报仍在播报晴天。雨点砸在车顶上，没有水声，只有细沙摩擦铁皮的沙沙响。十七分钟后，全城断电。',
    '六小时后，第一批感染者开始追逐声音。二十四小时后，白塔应急委员会封死跨江桥，在广播里把这场灾难称作“局部污染事故”。从那天起，再没有人见过蓝色的天空。',
    '灾变第十四日，你沿着防洪渠找到一座废弃泵站。门牌被火熏黑，只剩下“CAMP 07”几个白字。你把它叫作七号营地；院里有水井、围墙的地基，还有一本没有写完的守夜簿。',
    '守夜簿最后一页只有一句话：不要相信天气预报。字迹下面压着一组电台频率，以及一个被反复描粗的日期——四十五天后。',
    '当天夜里，旧电台自行亮了七秒。一个没有呼号的声音重复道：“封锁区仍有人活着。保住频率，四十五日会有一次广播窗口。”随后只剩电流声。',
    '你无法确认那是救援、诱饵，还是某个临死之人的执念。远处已有零散脚步越过积水，城市另一端也亮起了求救的火。',
    '你合上守夜簿，启动发电机，在第一页写下新的日期：黑雨第十四日，营地第一天。目标不是等待奇迹，而是让这里的人活到能够回答真相的那一天。'
  ]
};

};

__modules["js/scenes/prologue-scene.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var TextBox = require('../ui/text-box');
var World = require('../data/world');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

function create(gameState) {
  var textBox = null;
  var buttonReady = false;
  var leaving = false;

  function enterCamp() {
    if (leaving) return;
    leaving = true;
    if (!gameState.story) gameState.story = {};
    gameState.story.prologueSeen = true;
    var CampScene = require('./camp-scene');
    GameLoop.replaceScene(CampScene.create(gameState));
  }

  function registerButton() {
    if (buttonReady) return;
    buttonReady = true;
    Input.addTouchRegion('prologue_enter_camp', 24, DH - 118, DW - 48, 72, enterCamp);
  }

  function onEnter() {
    Input.clearAllRegions();
    textBox = TextBox.create({
      x: 24,
      y: 262,
      w: DW - 48,
      h: 868,
      lines: World.prologue,
      onComplete: enterCamp
    });
    textBox.setText(World.prologue);
  }

  function onExit() {
    if (textBox) textBox.destroy();
    textBox = null;
    Input.clearAllRegions();
  }

  function update(dt) {
    if (!textBox) return;
    textBox.update(dt);
    if (textBox.isComplete()) registerButton();
  }

  function render() {
    Renderer.clear();
    Renderer.fillGradientRect(0, 0, DW, DH, '#18201d', '#050707');
    for (var i = 0; i < 28; i++) {
      var x = (i * 97 + 41) % DW;
      var y = (i * 151 + 23) % 1040;
      Renderer.drawLine([{ x: x, y: y }, { x: x - 22, y: y + 62 }], 'rgba(139,155,139,0.17)', 2);
    }
    Renderer.fillRect(0, 0, 8, DH, COLORS.danger);
    Renderer.drawText('PROLOGUE / BLACK RAIN DAY 14', 24, 38, {
      fontSize: 17, color: COLORS.amber, bold: true
    });
    Renderer.drawText('黑雨协议', 24, 78, {
      fontSize: 48, color: COLORS.white, bold: true
    });
    Renderer.drawText('七号营地守夜簿 · 第一页', 24, 148, {
      fontSize: 23, color: COLORS.grayLight
    });
    Renderer.drawRoundRect(24, 196, DW - 48, 42, 4, 'rgba(201,81,61,0.13)', 'rgba(201,81,61,0.5)');
    Renderer.drawText('天气预报：晴  /  实际观测：黑雨持续', 44, 217, {
      fontSize: 17, color: COLORS.danger, baseline: 'middle', bold: true
    });
    if (textBox) textBox.render();
    if (buttonReady) {
      Renderer.drawRoundRect(24, DH - 118, DW - 48, 72, 5, COLORS.militaryGreen, COLORS.amber);
      Renderer.drawText('接管七号营地', DW / 2, DH - 82, {
        fontSize: 26, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
    }
  }

  return { init: function () {}, onEnter: onEnter, onExit: onExit, update: update, render: render };
}

module.exports = { create: create };

};

__modules["js/game-title.js"] = function(module, exports, require) {
var Renderer = require('./core/renderer');
var Input = require('./core/input');
var Storage = require('./core/storage');
var GameLoop = require('./core/game-loop');
var CampVisuals = require('./ui/camp-visuals');
var BuildInfo = require('./config/build-info');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

function createTitleScene() {
  var hasSave = Storage.hasSave();
  var slotSummaries = Storage.getSaveSlots();

  function refreshSaveState() {
    hasSave = Storage.hasSave();
    slotSummaries = Storage.getSaveSlots();
  }

  var scene = {
    init: function () {
      this._setupButtons();
    },

    _setupButtons: function () {
      var btnW = 640;
      var btnH = 76;
      var btnX = (DW - btnW) / 2;
      var startY = hasSave ? 890 : 980;

      if (hasSave) {
        Input.addTouchRegion('btn_continue', btnX, startY, btnW, btnH, function () {
          var SaveSlotsScene = require('./scenes/save-slots-scene');
          GameLoop.replaceScene(SaveSlotsScene.create({
            mode: 'load',
            onLoad: function (gameState) {
              var DayStart = require('./scenes/day-start');
              GameLoop.replaceScene(DayStart.create(gameState));
            },
            onBack: function () {
              GameLoop.replaceScene(createTitleScene());
            }
          }));
        });
      }

      Input.addTouchRegion('btn_new', btnX, startY + (hasSave ? 92 : 0), btnW, btnH, function () {
        var gameState = Storage.getDefaultState();
        var PrologueScene = require('./scenes/prologue-scene');
        GameLoop.replaceScene(PrologueScene.create(gameState));
      });

      if (hasSave) {
        Input.addTouchRegion('btn_delete', btnX, startY + 184, btnW, btnH, function () {
          var SaveSlotsScene = require('./scenes/save-slots-scene');
          GameLoop.replaceScene(SaveSlotsScene.create({
            mode: 'delete',
            onDeleted: function () {
              refreshSaveState();
            },
            onBack: function () {
              GameLoop.replaceScene(createTitleScene());
            }
          }));
        });
      }
    },

    update: function (dt) {},

    render: function () {
      Renderer.clear();
      CampVisuals.drawTitleArtwork();

      Renderer.drawText('BLACK RAIN / CAMP 07', 46, 54, {
        fontSize: 18, color: COLORS.amber, bold: true
      });
      Renderer.drawText('守夜人', 46, 105, {
        fontSize: 64, color: COLORS.white, bold: true
      });
      Renderer.drawText('黎明之前', 46, 182, {
        fontSize: 38, color: COLORS.danger, bold: true
      });
      Renderer.drawText('一座营地 · 四十五天 · 一次说出真相的机会', 48, 245, {
        fontSize: 23, color: COLORS.grayLight
      });

      Renderer.drawRoundRect(46, 704, 658, 62, 4, 'rgba(15,19,17,0.84)', 'rgba(212,164,77,0.45)');
      Renderer.drawText('守住物资 · 派遣小队 · 熬过每一个夜晚', DW / 2, 735, {
        fontSize: 22, color: COLORS.grayLight, align: 'center', baseline: 'middle'
      });

      var btnW = 640;
      var btnH = 76;
      var btnX = (DW - btnW) / 2;
      var startY = hasSave ? 890 : 980;

      if (hasSave) {
        drawTitleButton(btnX, startY, btnW, btnH, '继续驻守', '载入已有营地', COLORS.danger, COLORS.white);

        var count = 0;
        for (var i = 0; i < slotSummaries.length; i++) {
          if (slotSummaries[i].hasSave) count++;
        }
        Renderer.drawText('营地档案 ' + count + '/' + Storage.maxSaveSlots, btnX, startY - 34, {
          fontSize: 18, color: COLORS.grayMid
        });
      }

      var newY = startY + (hasSave ? 92 : 0);
      drawTitleButton(btnX, newY, btnW, btnH, '建立新营地', '从黑雨第一天开始',
        hasSave ? COLORS.surfaceRaised : COLORS.danger, hasSave ? COLORS.amber : COLORS.white);

      if (hasSave) {
        var delY = startY + 184;
        drawTitleButton(btnX, delY, btnW, btnH, '管理营地档案', '读取或删除存档', COLORS.surface, COLORS.grayLight);
      }

      Renderer.drawText('PROTOTYPE 0.2 / LOCAL OUTPOST', 46, DH - 44, {
        fontSize: 16, color: COLORS.grayMid
      });
      Renderer.drawText('BUILD ' + BuildInfo.id, DW - 46, DH - 44, {
        fontSize: 16, color: COLORS.grayMid, align: 'right', maxWidth: 310
      });
    },

    onEnter: function () {
      refreshSaveState();
      Input.clearAllRegions();
      this._setupButtons();
    },
    onExit: function () {},
  };

  return scene;
}

function drawTitleButton(x, y, w, h, title, subtitle, fill, textColor) {
  Renderer.drawRoundRect(x, y, w, h, 6, fill, 'rgba(174,157,111,0.42)');
  Renderer.fillRect(x, y, 6, h, textColor === COLORS.white ? COLORS.amber : COLORS.grayMid);
  Renderer.drawText(title, x + 28, y + 15, {
    fontSize: 25, color: textColor, bold: true, maxWidth: 280
  });
  Renderer.drawText(subtitle, x + w - 26, y + 25, {
    fontSize: 18, color: COLORS.grayLight, align: 'right', maxWidth: 260
  });
}

module.exports = {
  createTitleScene: createTitleScene
};

};

__modules["game.js"] = function(module, exports, require) {
var Renderer = require('./js/core/renderer');
var Input = require('./js/core/input');
var Audio = require('./js/core/audio');
var Storage = require('./js/core/storage');
var GameLoop = require('./js/core/game-loop');
var GameTitle = require('./js/game-title');
var BuildInfo = require('./js/config/build-info');

console.log('[Build] ' + BuildInfo.id + ' (' + BuildInfo.builtAt + ')');

Renderer.init();
Input.init();

GameLoop.init();
GameLoop.pushScene(GameTitle.createTitleScene());

};

__require("game.js");
})();