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
  get ctx() { return ctx; },
  get canvas() { return canvas; },
  init: init,
  s: s,
  clear: clear,
  fillRect: fillRect,
  fillGradientRect: fillGradientRect,
  drawText: drawText,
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

const TAP_THRESHOLD_MS = 300;
const TAP_MOVE_TOLERANCE = 20;

function toDesignCoords(x, y) {
  const ratio = Renderer.scale;
  const info = tap.getSystemInfoSync();
  const dpr = info.pixelRatio;
  return {
    x: (x * dpr) / ratio,
    y: (y * dpr) / ratio,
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
}

function handleTouchEnd(e) {
  if (!touchStartInfo) return;
  const touch = e.changedTouches[0];
  if (!touch) return;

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
  tap.onTouchEnd(handleTouchEnd);
}

function addTouchRegion(id, x, y, w, h, callback) {
  regions[id] = { x: x, y: y, w: w, h: h, callback: callback };
}

function removeTouchRegion(id) {
  delete regions[id];
}

function clearAllRegions() {
  regions = {};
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

__modules["js/core/storage.js"] = function(module, exports, require) {
var LEGACY_SAVE_KEY = 'saveData';
var SAVE_KEY_PREFIX = 'saveData_slot_';
var MAX_SAVE_SLOTS = 3;
var CURRENT_VERSION = '2.0';

function getDefaultState() {
  return {
    version: CURRENT_VERSION,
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
    inventory: {
      wood: 10,
      steel: 0,
      cloth: 5,
      food: 20,
      medkit: 1,
      electronics: 0,
      lightAmmo: 0,
      rifleAmmo: 0,
    },
    equipmentBag: [],
    unlockedBlueprints: ['bp_club', 'bp_bow', 'bp_light_ammo'],
    activeMissions: [],
    dailyMissions: [],
    missionRefreshDay: 0,
    lastMealDay: 0,
    salvage: { day: 0, runs: 0 },
    merchantAvailable: false,
    merchantShop: [],
    gacha: {
      totalPulls: 0,
      srPity: 0,
      ssrPity: 0,
    },
    story: {
      mainQuest: 'quest_001',
      completedQuests: [],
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
    gameState.lastSavedAt = Date.now();
    tap.setStorageSync(slotKey(slot), JSON.stringify(gameState));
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
    var state = JSON.parse(raw);
    return migrate(state);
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

function migrate(state) {
  if (!state || typeof state !== 'object') return getDefaultState();
  mergeMissing(state, getDefaultState());

  var buildingKeys = ['tent', 'dormitory', 'command', 'radio', 'tower', 'canteen', 'workshop', 'wall'];
  if (!state.buildings) state.buildings = {};
  for (var i = 0; i < buildingKeys.length; i++) {
    var key = buildingKeys[i];
    if (!state.buildings[key]) state.buildings[key] = { level: 1 };
    if (!state.buildings[key].level || state.buildings[key].level < 1) {
      state.buildings[key].level = 1;
    }
  }

  var members = state.members || [];
  for (var j = 0; j < members.length; j++) {
    if (!members[j].id) members[j].id = members[j].charId;
    if (!members[j].equipment) members[j].equipment = { weapon: null, armor: null };
    if (!members[j].relationships) {
      members[j].relationships = { spouse: null, children: [], affinity: {} };
    }
    if (typeof members[j].stamina !== 'number') members[j].stamina = 100;
    if (typeof members[j].morale !== 'number') members[j].morale = 80;
    if (members[j].injury) {
      members[j].status = 'injured';
    } else if (!members[j].status || members[j].status === 'injured') {
      members[j].status = 'idle';
    }
  }

  var activeMissions = state.activeMissions || [];
  for (var k = 0; k < activeMissions.length; k++) {
    if (typeof activeMissions[k].remainingDays !== 'number') activeMissions[k].remainingDays = 1;
    if (!activeMissions[k].supplies) activeMissions[k].supplies = {};
  }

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

__modules["js/data/characters.js"] = function(module, exports, require) {
module.exports = [
  // ===== SSR (5) =====
  {
    id: 'char_001', name: '赵铁柱', rarity: 'SSR', specialty: 'warrior', age: 38,
    desc: '沉默寡言的退役特种兵。末日前夜刚退伍回乡，妻女已成丧尸。他发誓不再失去任何人。',
    baseStats: { atk: 55, def: 45, hp: 180 }
  },
  {
    id: 'char_002', name: '林薇安', rarity: 'SSR', specialty: 'doctor', age: 34,
    desc: '冷静到近乎冷酷的外科主任。病毒爆发时正在手术台上，亲手终结了变异的患者。理性是她最后的武器。',
    baseStats: { atk: 20, def: 35, hp: 140 }
  },
  {
    id: 'char_003', name: '老王', rarity: 'SSR', specialty: 'artisan', age: 52,
    desc: '乐天派的退休军械师，口头禅是"这还不简单"。用一把扳手从丧尸堆里修出一辆卡车逃生。',
    baseStats: { atk: 30, def: 40, hp: 160 }
  },
  {
    id: 'char_004', name: '幽灵', rarity: 'SSR', specialty: 'shooter', age: 29,
    desc: '没人知道他的真名和过去。独来独往，只在夜晚出现。据说黑雨降临前就已在猎杀什么东西了。',
    baseStats: { atk: 65, def: 25, hp: 120 }
  },
  {
    id: 'char_005', name: '陈局长', rarity: 'SSR', specialty: 'leader', age: 48,
    desc: '前副市长，强势而有担当。灾变时组织撤离救了三百人，却没能救下自己的家人。靠秩序撑过每一天。',
    baseStats: { atk: 25, def: 50, hp: 170 }
  },

  // ===== SR (7) =====
  {
    id: 'char_006', name: '小护士阿楠', rarity: 'SR', specialty: 'doctor', age: 24,
    desc: '温柔但倔强的急诊护士。灾变当天背着受伤的陌生老人跑了三条街，从不放弃任何伤员。',
    baseStats: { atk: 18, def: 28, hp: 110 }
  },
  {
    id: 'char_007', name: '猎人张三', rarity: 'SR', specialty: 'scout', age: 35,
    desc: '沉稳的山区猎人，话少但从不说废话。靠一把柴刀和直觉在深山独自生存了两周。',
    baseStats: { atk: 35, def: 22, hp: 100 }
  },
  {
    id: 'char_008', name: '铁匠老李', rarity: 'SR', specialty: 'artisan', age: 45,
    desc: '暴脾气的祖传铁匠，对手艺有极致执念。嫌弃所有工业流水线产品，坚持手工锻造。',
    baseStats: { atk: 28, def: 35, hp: 120 }
  },
  {
    id: 'char_009', name: '大厨刘哥', rarity: 'SR', specialty: 'chef', age: 40,
    desc: '豁达幽默的前五星酒店主厨。"末日也不能亏待胃。"他坚信一顿好饭能救人心。',
    baseStats: { atk: 15, def: 25, hp: 110 }
  },
  {
    id: 'char_010', name: '女警赵颖', rarity: 'SR', specialty: 'warrior', age: 28,
    desc: '正义感极强的前特警。灾变中失去了整个小队，独自杀出重围，眼神里再没有笑意。',
    baseStats: { atk: 40, def: 30, hp: 115 }
  },
  {
    id: 'char_011', name: '技师小周', rarity: 'SR', specialty: 'artisan', age: 27,
    desc: '社恐但天才的电子工程师。能用废旧零件拼出任何电子设备，跟人说话却会脸红。',
    baseStats: { atk: 22, def: 28, hp: 105 }
  },
  {
    id: 'char_012', name: '幸运星小美', rarity: 'SR', specialty: 'lucky', age: 22,
    desc: '没心没肺的乐天派大学生。丧尸追她时踩到井盖摔下去了，她觉得末日也挺刺激的。',
    baseStats: { atk: 20, def: 20, hp: 95 }
  },

  // ===== R (8) =====
  {
    id: 'char_013', name: '快递员小杨', rarity: 'R', specialty: 'scout', age: 26,
    desc: '闲不住的前快递员，熟悉城市每条巷子。末日第一天还在想着把最后一单送完。',
    baseStats: { atk: 20, def: 18, hp: 85 }
  },
  {
    id: 'char_014', name: '退伍兵刘强', rarity: 'R', specialty: 'warrior', age: 32,
    desc: '退伍后当了三年保镖，沉默可靠。不爱说大话，但每次都站在最危险的位置。',
    baseStats: { atk: 25, def: 20, hp: 90 }
  },
  {
    id: 'char_015', name: '兽医孙芳', rarity: 'R', specialty: 'doctor', age: 30,
    desc: '心软的动物医生，看到受伤的人比看到丧尸还难受。"能治狗就能治人，大概吧。"',
    baseStats: { atk: 15, def: 18, hp: 80 }
  },
  {
    id: 'char_016', name: '烧烤摊老陈', rarity: 'R', specialty: 'chef', age: 42,
    desc: '江湖气十足的夜市摊主，讲义气。用烧烤签子捅死过三只丧尸，事后还嫌弄脏了签子。',
    baseStats: { atk: 18, def: 16, hp: 75 }
  },
  {
    id: 'char_017', name: '保安大哥', rarity: 'R', specialty: 'warrior', age: 36,
    desc: '尽职尽责的老实人，灾变时锁好了小区每一扇门才撤离。做事慢但从不偷懒。',
    baseStats: { atk: 22, def: 22, hp: 88 }
  },
  {
    id: 'char_018', name: '电工小马', rarity: 'R', specialty: 'artisan', age: 31,
    desc: '话痨型技术宅，修东西时停不下来地念叨。虽然烦人，但他接的线从没出过事故。',
    baseStats: { atk: 16, def: 17, hp: 78 }
  },
  {
    id: 'char_019', name: '药剂师何姐', rarity: 'R', specialty: 'doctor', age: 37,
    desc: '严谨到强迫症的前药房主管。清点药品时谁都不许打扰她，但关键时刻总能找到救命药。',
    baseStats: { atk: 15, def: 15, hp: 72 }
  },
  {
    id: 'char_020', name: '猎手阿贵', rarity: 'R', specialty: 'shooter', age: 33,
    desc: '粗犷豪爽的乡下猎户，好酒量。"以前打野猪，现在打丧尸，没啥区别。"',
    baseStats: { atk: 24, def: 16, hp: 82 }
  },

  // ===== N (10) =====
  {
    id: 'char_021', name: '路人甲', rarity: 'N', specialty: 'warrior', age: 28,
    desc: '连名字都懒得说的普通人。"活着就行，别的以后再说。"',
    baseStats: { atk: 12, def: 10, hp: 60 }
  },
  {
    id: 'char_022', name: '流浪汉老赵', rarity: 'N', specialty: 'scout', age: 50,
    desc: '在桥洞住了十年的流浪者，反而最先适应末日。"有啥好怕的，我一直活在末日里。"',
    baseStats: { atk: 10, def: 12, hp: 65 }
  },
  {
    id: 'char_023', name: '小学生豆豆', rarity: 'N', specialty: 'lucky', age: 11,
    desc: '父母下落不明的勇敢小孩。眼尖手快，总能在废墟里翻出被大人忽略的好东西。',
    baseStats: { atk: 8, def: 8, hp: 50 }
  },
  {
    id: 'char_024', name: '超市收银员', rarity: 'N', specialty: 'chef', age: 25,
    desc: '胆小但细心的姑娘，记得每种食品的保质期。末日里她的记忆力比任何检测仪都好使。',
    baseStats: { atk: 9, def: 10, hp: 55 }
  },
  {
    id: 'char_025', name: '外卖小哥', rarity: 'N', specialty: 'scout', age: 23,
    desc: '跑单跑出了超强方向感，骑电动车甩掉过一群丧尸。"这单超时了，但人还在。"',
    baseStats: { atk: 11, def: 9, hp: 58 }
  },
  {
    id: 'char_026', name: '大学生小林', rarity: 'N', specialty: 'artisan', age: 21,
    desc: '理想主义的工科生，坚信科学能拯救世界。动手能力差但学东西极快，给他时间就行。',
    baseStats: { atk: 10, def: 10, hp: 55 }
  },
  {
    id: 'char_027', name: '广场舞大妈', rarity: 'N', specialty: 'leader', age: 55,
    desc: '嗓门震天的社区风云人物。管不了丧尸但管得了人，营地秩序被她安排得明明白白。',
    baseStats: { atk: 8, def: 12, hp: 62 }
  },
  {
    id: 'char_028', name: '网吧少年', rarity: 'N', specialty: 'shooter', age: 17,
    desc: '两千小时FPS游戏经验的辍学少年。第一次摸真枪手抖得厉害，但瞄准直觉惊人。',
    baseStats: { atk: 14, def: 8, hp: 52 }
  },
  {
    id: 'char_029', name: '健身教练', rarity: 'N', specialty: 'warrior', age: 30,
    desc: '自恋的肌肉男，末日前还在发健身自拍。体能过硬但怕血，正在努力克服。',
    baseStats: { atk: 15, def: 12, hp: 63 }
  },
  {
    id: 'char_030', name: '退休老中医', rarity: 'N', specialty: 'doctor', age: 65,
    desc: '固执的老头，坚持用草药治病。跑得慢脾气倔，但他配的止血散确实管用。',
    baseStats: { atk: 8, def: 10, hp: 55 }
  }
];

};

__modules["js/systems/member.js"] = function(module, exports, require) {
var Characters = require('../data/characters');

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

var MemberSystem = {
  createMember: function (charId) {
    var charData = null;
    for (var i = 0; i < Characters.length; i++) {
      if (Characters[i].id === charId) {
        charData = Characters[i];
        break;
      }
    }
    if (!charData) return null;

    return {
      id: charData.id,
      charId: charData.id,
      name: charData.name,
      rarity: charData.rarity,
      specialty: charData.specialty,
      age: charData.age || 25,
      desc: charData.desc,
      baseStats: {
        atk: charData.baseStats.atk,
        def: charData.baseStats.def,
        hp: charData.baseStats.hp
      },
      level: 1,
      exp: 0,
      stamina: 100,
      morale: 80,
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
    return Math.floor(power * (1 + (member.mealPowerBonus || 0)));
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

  applyInjury: function (member, type) {
    if (type !== 'light' && type !== 'heavy' && type !== 'infected') return;
    member.injury = type;
    member.status = 'injured';
    if (type === 'light') {
      member.stamina = Math.max(0, member.stamina - 20);
    } else if (type === 'heavy') {
      member.stamina = Math.max(0, member.stamina - 50);
    } else if (type === 'infected') {
      member.stamina = 0;
      member.morale = Math.max(0, member.morale - 30);
    }
  },

  healMember: function (member) {
    if (!member.injury) return false;
    member.injury = null;
    member.stamina = Math.min(100, member.stamina + 30);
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
    member.stamina = Math.max(0, member.stamina - amount);
  },

  recoverStamina: function (member, amount) {
    member.stamina = Math.min(100, member.stamina + amount);
  },

  updateMorale: function (member, delta) {
    member.morale = Math.max(0, Math.min(100, member.morale + delta));
  },

  getSpecialtyBonus: function (specialty) {
    return SPECIALTY_BONUS[specialty] || null;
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

__modules["js/systems/combat.js"] = function(module, exports, require) {
var MemberSystem = require('./member');

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

var CombatSystem = {
  calculateWinRate: function(teamPower, enemyPower) {
    if (teamPower + enemyPower <= 0) return 0.5;
    return teamPower / (teamPower + enemyPower);
  },

  rollBattle: function(winRate) {
    var roll = Math.random();
    if (winRate > 0.7 && roll < winRate) return 'great_victory';
    if (roll < winRate) return 'narrow_victory';
    if (winRate > 0.3) return 'narrow_defeat';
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
    var base = 50 + day * 5;
    return isHorde ? base * 3 : base;
  },

  generateNightDefense: function(gameState, defenseTotal, attackPower) {
    var log = [];
    var damages = [];
    var ratio = defenseTotal / (defenseTotal + attackPower);
    var roll = Math.random();
    var survived = roll < ratio + 0.1;
    var isHorde = gameState.day % 7 === 0;

    if (isHorde) {
      log.push('【尸潮来袭！】大量丧尸向营地涌来！');
    } else {
      log.push('夜幕降临，丧尸开始靠近营地...');
    }

    log.push('营地防御力: ' + defenseTotal + ' | 丧尸攻击力: ' + attackPower);

    if (survived) {
      if (ratio > 0.7) {
        log.push('防御工事坚固，丧尸几乎无法靠近。');
        log.push('营地安然度过了这一夜。');
      } else if (ratio > 0.4) {
        log.push('丧尸冲击了防线，经过激烈战斗成功击退。');
        var foodLoss = randInt(2, 5);
        damages.push({ type: 'material', detail: { food: -foodLoss } });
        log.push('战斗中损失了' + foodLoss + '份食物。');
      } else {
        log.push('防线差点被突破！勉强守住了营地。');
        var foodLoss = randInt(5, 10);
        var woodLoss = randInt(3, 6);
        damages.push({ type: 'material', detail: { food: -foodLoss, wood: -woodLoss } });
        log.push('损失了' + foodLoss + '份食物和' + woodLoss + '木材。');

        if (gameState.members && gameState.members.length > 0) {
          var unlucky = pick(gameState.members);
          damages.push({ type: 'injury', detail: { memberId: unlucky.id, injuryType: 'light' } });
          log.push(unlucky.name + '在防御战中受了轻伤。');
        }
      }
    } else {
      log.push('丧尸突破了防线！营地遭到严重破坏！');
      var foodLoss = randInt(10, 20);
      var woodLoss = randInt(5, 10);
      damages.push({ type: 'material', detail: { food: -foodLoss, wood: -woodLoss } });
      log.push('损失了' + foodLoss + '份食物和' + woodLoss + '木材。');

      if (gameState.members) {
        var injuredCount = Math.min(randInt(1, 3), gameState.members.length);
        var pool = gameState.members.slice();
        for (var i = 0; i < injuredCount; i++) {
          var idx = Math.floor(Math.random() * pool.length);
          var m = pool[idx];
          var injType = Math.random() < 0.3 ? 'heavy' : 'light';
          damages.push({ type: 'injury', detail: { memberId: m.id, injuryType: injType } });
          log.push(m.name + '受了' + (injType === 'heavy' ? '重伤' : '轻伤') + '！');
          pool.splice(idx, 1);
          if (pool.length === 0) break;
        }
      }
    }

    return { survived: survived, log: log, damages: damages };
  }
};

module.exports = CombatSystem;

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
        medkit: inv.medkit || 0,
        electronics: inv.electronics || 0
      },
      equipmentCount: bag.length
    };
  },

  consumeFood: function (gameState, memberCount) {
    if (!gameState.inventory) gameState.inventory = {};
    var needed = memberCount;
    var available = gameState.inventory.food || 0;
    if (available >= needed) {
      gameState.inventory.food -= needed;
      return { fed: true, shortage: 0 };
    }
    gameState.inventory.food = 0;
    return { fed: false, shortage: needed - available };
  }
};

module.exports = EconomySystem;

};

__modules["js/data/buildings.js"] = function(module, exports, require) {
module.exports = {
  tent: {
    name: '帐篷', emoji: '⛺', desc: '治疗伤病的成员',
    category: 'medical',
    unlockDay: 0,
    levels: [
      null,
      { desc: '同时治疗1人，标准治疗速度', treatSlots: 1, healSpeedMod: 1.0, canTreatInfection: false, cost: null },
      { desc: '同时治疗2人，治疗速度+30%', treatSlots: 2, healSpeedMod: 1.3, canTreatInfection: false, cost: { wood: 20, cloth: 10 } },
      { desc: '同时治疗3人，治疗速度+70%，可治感染', treatSlots: 3, healSpeedMod: 1.7, canTreatInfection: true, cost: { wood: 40, cloth: 20, medkit: 5 } },
      { desc: '同时治疗5人，治疗速度+120%', treatSlots: 5, healSpeedMod: 2.2, canTreatInfection: true, cost: { steel: 20, medkit: 15 } }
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
    name: '食堂', emoji: '🍲', desc: '管理食物与烹饪',
    category: 'logistics',
    unlockDay: 0,
    levels: [
      null,
      { desc: '用餐恢复15体力，战力+5%，士气+3', mealStamina: 15, mealPower: 0.05, mealMorale: 3, cost: null },
      { desc: '用餐恢复25体力，战力+8%，士气+5', mealStamina: 25, mealPower: 0.08, mealMorale: 5, cost: { wood: 15 } },
      { desc: '用餐恢复35体力，战力+12%，士气+8', mealStamina: 35, mealPower: 0.12, mealMorale: 8, cost: { steel: 20 } },
      { desc: '宴会恢复50体力，战力+18%，士气+12', mealStamina: 50, mealPower: 0.18, mealMorale: 12, cost: { steel: 30 } }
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

__modules["js/data/missions.js"] = function(module, exports, require) {
module.exports = [
  {
    id: 'search_easy', type: 'collect', name: '搜索附近街区', difficulty: 'easy', durationDays: 1,
    requiredPower: 45, staminaCost: 20, rewards: { wood: [6, 12], food: [4, 8], money: [15, 30] },
    encounterRate: 0.25, enemyPower: 35, desc: '收集木材与食物'
  },
  {
    id: 'collect_farm', type: 'collect', name: '清理废弃农场', difficulty: 'easy', durationDays: 1,
    requiredPower: 55, staminaCost: 22, rewards: { food: [8, 14], cloth: [2, 5], money: [10, 25] },
    encounterRate: 0.28, enemyPower: 42, desc: '收集食物和布料'
  },
  {
    id: 'rescue_house', type: 'rescue', name: '营救受困住户', difficulty: 'easy', durationDays: 1,
    requiredPower: 60, staminaCost: 25, rewards: { medkit: [1, 2], money: [20, 35] },
    encounterRate: 0.32, enemyPower: 48, specialReward: 'free_recruit', desc: '救出被困的幸存者'
  },
  {
    id: 'explore_market', type: 'explore', name: '探索废弃超市', difficulty: 'normal', durationDays: 2,
    requiredPower: 95, staminaCost: 35, rewards: { food: [12, 22], steel: [3, 7], money: [35, 65] },
    encounterRate: 0.45, enemyPower: 80, desc: '深入超市搜索稀缺资源'
  },
  {
    id: 'rescue_station', type: 'rescue', name: '车站救援行动', difficulty: 'normal', durationDays: 2,
    requiredPower: 110, staminaCost: 38, rewards: { cloth: [6, 10], medkit: [1, 3], money: [40, 75] },
    encounterRate: 0.50, enemyPower: 92, specialReward: 'free_recruit', desc: '响应车站的求救信号'
  },
  {
    id: 'eliminate_block', type: 'eliminate', name: '肃清商业街', difficulty: 'normal', durationDays: 2,
    requiredPower: 120, staminaCost: 40, rewards: { steel: [5, 9], money: [55, 90] },
    encounterRate: 0.70, enemyPower: 105, desc: '歼灭盘踞商业街的尸群'
  },
  {
    id: 'explore_lab', type: 'explore', name: '深入地下实验室', difficulty: 'hard', durationDays: 3,
    requiredPower: 190, staminaCost: 50, rewards: { electronics: [3, 7], medkit: [2, 4], money: [90, 150] },
    encounterRate: 0.72, enemyPower: 175, desc: '探索危险的地下设施'
  },
  {
    id: 'collect_arsenal', type: 'collect', name: '突入军事仓库', difficulty: 'hard', durationDays: 3,
    requiredPower: 210, staminaCost: 52, rewards: { steel: [14, 24], rifleAmmo: [6, 15], money: [80, 140] },
    encounterRate: 0.75, enemyPower: 190, desc: '夺取钢材和弹药'
  },
  {
    id: 'eliminate_horde', type: 'eliminate', name: '歼灭游荡尸群', difficulty: 'hard', durationDays: 3,
    requiredPower: 230, staminaCost: 55, rewards: { steel: [10, 18], electronics: [2, 5], money: [110, 180] },
    encounterRate: 0.88, enemyPower: 215, desc: '主动清除营地周边威胁'
  },
  {
    id: 'explore_base', type: 'explore', name: '军事基地远征', difficulty: 'extreme', durationDays: 4,
    requiredPower: 330, staminaCost: 65, rewards: { steel: [25, 40], electronics: [8, 14], money: [180, 300] },
    encounterRate: 0.90, enemyPower: 310, desc: '高风险的远距离探索'
  },
  {
    id: 'rescue_convoy', type: 'rescue', name: '护送幸存者车队', difficulty: 'extreme', durationDays: 4,
    requiredPower: 350, staminaCost: 65, rewards: { food: [25, 40], medkit: [4, 8], money: [200, 320] },
    encounterRate: 0.86, enemyPower: 325, specialReward: 'free_recruit', desc: '护送车队安全抵达营地'
  },
  {
    id: 'eliminate_nest', type: 'eliminate', name: '摧毁感染巢穴', difficulty: 'extreme', durationDays: 4,
    requiredPower: 380, staminaCost: 70, rewards: { steel: [22, 36], electronics: [10, 16], money: [240, 380] },
    encounterRate: 0.95, enemyPower: 360, desc: '摧毁大规模感染源'
  }
];

};

__modules["js/systems/mission.js"] = function(module, exports, require) {
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var BuildingSystem = require('./building');
var CombatSystem = require('./combat');
var missionData = require('../data/missions');

var SUPPLY_PLANS = {
  light: { id: 'light', name: '轻装', costs: { food: 1 }, powerBonus: 0, encounterReduction: 0 },
  standard: { id: 'standard', name: '标准', costs: { food: 2, medkit: 1 }, powerBonus: 0.10, encounterReduction: 0.08 },
  full: { id: 'full', name: '充足', costs: { food: 4, medkit: 2 }, powerBonus: 0.20, encounterReduction: 0.16 }
};

var DIFFICULTY_LABELS = { easy: '简单', normal: '普通', hard: '困难', extreme: '极危' };
var TYPE_LABELS = { collect: '收集', rescue: '救援', explore: '探索', eliminate: '歼灭' };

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

function hasSpecialty(members, specialty) {
  for (var i = 0; i < members.length; i++) {
    if (members[i].specialty === specialty) return true;
  }
  return false;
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

var MissionSystem = {
  refreshDailyMissions: function (gameState) {
    var day = gameState.day || 1;
    if (gameState.missionRefreshDay === day && gameState.dailyMissions && gameState.dailyMissions.length === 3) {
      return gameState.dailyMissions;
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
    return [SUPPLY_PLANS.light, SUPPLY_PLANS.standard, SUPPLY_PLANS.full];
  },

  canDispatch: function (gameState, missionId, memberIds, supplyPlanId) {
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

    var plan = SUPPLY_PLANS[supplyPlanId] || SUPPLY_PLANS.light;
    if (!EconomySystem.hasMaterials(gameState, plan.costs)) return { ok: false, reason: '携带物资不足' };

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
    var power = MemberSystem.getTeamPower(members, gameState) * (1 + plan.powerBonus);
    if (power < mission.requiredPower * 0.5) return { ok: false, reason: '队伍战力过低，太危险了' };
    return { ok: true, mission: mission, members: members, plan: plan };
  },

  dispatch: function (gameState, missionId, memberIds, supplyPlanId) {
    var check = this.canDispatch(gameState, missionId, memberIds, supplyPlanId);
    if (!check.ok) return { success: false, reason: check.reason };
    if (!EconomySystem.spendMaterials(gameState, check.plan.costs)) return { success: false, reason: '物资扣除失败' };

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
      supplies: clone(check.plan),
      startDay: gameState.day || 1,
      remainingDays: check.mission.durationDays
    });
    return { success: true, mission: check.mission, plan: check.plan };
  },

  getActiveMissions: function (gameState) {
    return gameState.activeMissions || [];
  },

  advanceMissionDay: function (gameState, activeMission) {
    activeMission.remainingDays = Math.max(0, (activeMission.remainingDays || 1) - 1);
    if (activeMission.remainingDays > 0) {
      return { completed: false, remainingDays: activeMission.remainingDays, mission: activeMission.mission };
    }
    return { completed: true, result: this.resolveMission(gameState, activeMission) };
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

    var plan = activeMission.supplies || SUPPLY_PLANS.light;
    var teamPower = MemberSystem.getTeamPower(members, gameState) * (1 + (plan.powerBonus || 0));
    var encounterRate = mission.encounterRate - (plan.encounterReduction || 0);
    if (hasSpecialty(members, 'scout')) encounterRate -= 0.12;
    var encountered = Math.random() < Math.max(0.05, encounterRate);
    var battleResult = 'great_victory';
    var result = { success: true, log: [], rewards: {}, injuries: [], battleResult: null };

    if (encountered) {
      var ammoUsed = consumeFirearmAmmo(gameState, members);
      var enemyPower = mission.enemyPower * (1 + (gameState.day || 1) * 0.02);
      battleResult = CombatSystem.rollBattle(CombatSystem.calculateWinRate(teamPower, enemyPower));
      result.battleResult = battleResult;
      result.success = battleResult === 'great_victory' || battleResult === 'narrow_victory';
      result.log.push('队伍在' + mission.name + '中遭遇敌情，战斗结果：' + battleResult + '。');
      var ammoTypes = Object.keys(ammoUsed);
      for (var au = 0; au < ammoTypes.length; au++) {
        result.log.push('战斗消耗' + ammoUsed[ammoTypes[au]] + '发' + ammoTypes[au] + '。');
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
    var keys = Object.keys(result.rewards);
    for (var k = 0; k < keys.length; k++) {
      if (keys[k] === 'money') EconomySystem.addMoney(gameState, result.rewards[keys[k]]);
      else EconomySystem.addMaterial(gameState, keys[k], result.rewards[keys[k]]);
    }
    for (var n = 0; n < result.injuries.length; n++) {
      var injured = memberMap['$' + result.injuries[n].memberId];
      if (injured) MemberSystem.applyInjury(injured, result.injuries[n].type);
    }
    for (var m = 0; m < members.length; m++) {
      if (members[m].status === 'mission') members[m].status = members[m].injury ? 'injured' : 'idle';
    }
    removeActiveMission(gameState, activeMission);
    if (mission.specialReward === 'free_recruit' && result.success) {
      gameState.freeRecruit = true;
      result.log.push('救援行动带回一名幸存者，获得一次免费招募。');
    }
    return result;
  },

  getDifficultyLabel: function (difficulty) {
    return DIFFICULTY_LABELS[difficulty] || difficulty;
  },

  getTypeLabel: function (type) {
    return TYPE_LABELS[type] || type;
  }
};

module.exports = MissionSystem;

};

__modules["js/systems/treatment.js"] = function(module, exports, require) {
var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');

var REQUIRED_PROGRESS = { light: 1, heavy: 3, infected: 5 };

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

var TreatmentSystem = {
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

  admit: function (gameState, memberId) {
    var member = getMember(gameState, memberId);
    if (!member || !member.injury) return { success: false, reason: '该成员无需治疗' };
    if (member.status === 'mission' || member.status === 'guard') {
      return { success: false, reason: '成员当前无法入院' };
    }
    var patients = this.getPatients(gameState);
    if (patients.indexOf(member.id) !== -1) return { success: false, reason: '成员已在治疗中' };
    if (patients.length >= this.getCapacity(gameState)) return { success: false, reason: '治疗床位已满' };
    getBuilding(gameState).patients.push(member.id);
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

    var patientIds = this.getPatients(gameState).slice();
    var logs = [];
    for (var i = 0; i < patientIds.length; i++) {
      var member = getMember(gameState, patientIds[i]);
      if (!member || !member.injury) continue;
      if (member.injury === 'infected' && !data.canTreatInfection) {
        logs.push(member.name + '的感染需要更高级的帐篷。');
        continue;
      }

      member.healProgress = (member.healProgress || 0) + data.healSpeedMod;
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

__modules["js/systems/defense.js"] = function(module, exports, require) {
var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');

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
      total += Math.floor(MemberSystem.getCombatPower(member, gameState) * (towerData.guardPowerRate || 1));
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
        logs.push(member.name + '站岗消耗1发' + weapon.ammoType + '。');
      }
      MemberSystem.consumeStamina(member, 30);
      logs.push(member.name + '完成哨塔值守，消耗30点体力。');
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

__modules["js/systems/canteen.js"] = function(module, exports, require) {
var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');

var CanteenSystem = {
  serveMeal: function (gameState) {
    var day = gameState.day || 1;
    if (gameState.lastMealDay === day) return { success: false, reason: '今天已经用过餐了' };
    var building = gameState.buildings && gameState.buildings.canteen;
    var data = building && BuildingData.canteen.levels[building.level];
    if (!data) return { success: false, reason: '食堂尚未建造' };

    var members = gameState.members || [];
    var diners = [];
    for (var i = 0; i < members.length; i++) {
      if (members[i].status !== 'mission') diners.push(members[i]);
    }
    if (diners.length === 0) return { success: false, reason: '当前没有成员可以用餐' };
    var food = gameState.inventory && gameState.inventory.food || 0;
    if (food < diners.length) return { success: false, reason: '食物不足，需要' + diners.length + '份' };

    gameState.inventory.food -= diners.length;
    for (var j = 0; j < diners.length; j++) {
      MemberSystem.recoverStamina(diners[j], data.mealStamina);
      MemberSystem.updateMorale(diners[j], data.mealMorale);
      diners[j].mealPowerBonus = data.mealPower;
    }
    gameState.lastMealDay = day;
    return { success: true, diners: diners.length, food: diners.length, data: data };
  },

  clearMealBuffs: function (gameState) {
    var members = gameState.members || [];
    for (var i = 0; i < members.length; i++) delete members[i].mealPowerBonus;
  }
};

module.exports = CanteenSystem;

};

__modules["js/data/events.js"] = function(module, exports, require) {
var EconomySystem = require('../systems/economy');
var MemberSystem = require('../systems/member');
var ResidenceSystem = require('../systems/residence');

var MATERIAL_NAMES = { wood: '木材', steel: '钢铁', food: '食物', cloth: '布料' };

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

var characters = require('./characters');

module.exports = [
  {
    id: 'wanderer', name: '流浪者来访', weight: 10,
    effect: function(state) {
      if (!ResidenceSystem.canRecruit(state)) {
        return '一名流浪者来到营地，但宿舍已满，无法接纳新成员';
      }
      var pool = [];
      for (var i = 0; i < characters.length; i++) {
        if (characters[i].rarity === 'N' || characters[i].rarity === 'R') pool.push(characters[i]);
      }
      var char = pick(pool);
      var member = MemberSystem.createMember(char.id);
      if (!state.members) state.members = [];
      state.members.push(member);
      return '一名叫' + member.name + '的流浪者加入了营地';
    }
  },
  {
    id: 'airdrop', name: '物资空投', weight: 5,
    effect: function(state) {
      var items = ['wood', 'steel', 'food', 'cloth'];
      var got = [];
      for (var i = 0; i < 3; i++) {
        var mat = pick(items);
        var amt = randInt(5, 15);
        EconomySystem.addMaterial(state, mat, amt);
        got.push((MATERIAL_NAMES[mat] || mat) + '+' + amt);
      }
      return '发现一个物资空投箱！获得了: ' + got.join(', ');
    }
  },
  {
    id: 'conflict', name: '内部矛盾', weight: 10,
    effect: function(state) {
      if (!state.members || state.members.length < 2) return '营地相安无事';
      var pair = pickTwo(state.members);
      MemberSystem.updateMorale(pair[0], -15);
      MemberSystem.updateMorale(pair[1], -15);
      return pair[0].name + '和' + pair[1].name + '发生了激烈争吵，士气下降';
    }
  },
  {
    id: 'chat', name: '成员夜谈', weight: 15,
    effect: function(state) {
      if (!state.members || state.members.length < 2) return '夜晚平静地过去了';
      var pair = pickTwo(state.members);
      if (!pair[0].affinity) pair[0].affinity = {};
      if (!pair[1].affinity) pair[1].affinity = {};
      pair[0].affinity[pair[1].id] = (pair[0].affinity[pair[1].id] || 0) + 10;
      pair[1].affinity[pair[0].id] = (pair[1].affinity[pair[0].id] || 0) + 10;
      MemberSystem.updateMorale(pair[0], 5);
      MemberSystem.updateMorale(pair[1], 5);
      return pair[0].name + '和' + pair[1].name + '彻夜长谈，关系更近了';
    }
  },
  {
    id: 'animal', name: '野生动物', weight: 8,
    effect: function(state) {
      if (Math.random() < 0.6) {
        var food = randInt(5, 15);
        EconomySystem.addMaterial(state, 'food', food);
        return '捕获了野生动物，获得' + food + '份食物';
      } else {
        if (state.members && state.members.length > 0) {
          var m = pick(state.members);
          MemberSystem.applyInjury(m, 'light');
          return m.name + '在追赶野生动物时受了轻伤';
        }
        return '发现野生动物，但没能捕获';
      }
    }
  },
  {
    id: 'storm', name: '暴风雨', weight: 8,
    effect: function(state) {
      var foodLoss = randInt(3, 8);
      var woodLoss = randInt(2, 5);
      if (state.inventory) {
        state.inventory.food = Math.max(0, (state.inventory.food || 0) - foodLoss);
        state.inventory.wood = Math.max(0, (state.inventory.wood || 0) - woodLoss);
      }
      return '暴风雨来袭！损失了' + foodLoss + '食物和' + woodLoss + '木材';
    }
  },
  {
    id: 'signal', name: '神秘电台信号', weight: 3,
    effect: function(state) {
      if (!state.storyFlags) state.storyFlags = {};
      state.storyFlags.mysterySignal = (state.storyFlags.mysterySignal || 0) + 1;
      var hints = [
        '电台收到了一段神秘信号..."这里是...基地...还有幸存者..."',
        '信号断断续续："北方...安全区...快来..."',
        '电台噪音中隐约听到坐标数字...'
      ];
      return pick(hints);
    }
  },
  {
    id: 'peaceful', name: '平安夜晚', weight: 31,
    effect: function(state) {
      if (state.members) {
        for (var i = 0; i < state.members.length; i++) {
          MemberSystem.updateMorale(state.members[i], 3);
        }
      }
      return '平安度过了一晚，所有人都休息得不错';
    }
  },
  {
    id: 'nightmare', name: '噩梦', weight: 5,
    effect: function(state) {
      if (!state.members || state.members.length === 0) return '夜晚平静地过去了';
      var m = pick(state.members);
      MemberSystem.updateMorale(m, -10);
      return m.name + '做了噩梦，精神状态不太好';
    }
  },
  {
    id: 'merchant', name: '流浪商人到来', weight: 5,
    effect: function(state) {
      state.merchantAvailable = true;
      return '远处传来了驼铃声...一位流浪商人来到了营地';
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

var NightEventSystem = {
  processNight: function (state) {
    var log = [];
    var events = [];
    var day = state.day || 1;
    var members = state.members || [];

    log.push('【第' + day + '天 夜间报告】');

    // 1. Zombie attack
    var isHorde = day % 7 === 0;
    var isSuperHorde = state.endlessMode && day % 10 === 0;
    var attackPower = CombatSystem.getZombieAttackPower(day, isHorde);
    if (isSuperHorde) {
      attackPower = Math.floor(attackPower * 5);
      log.push('⚠️ 超级尸潮来袭！！！');
    }
    var defenseTotal = DefenseSystem.getDefenseTotal(state);
    var defenseResult = CombatSystem.generateNightDefense(state, defenseTotal, attackPower);

    for (var i = 0; i < defenseResult.log.length; i++) {
      log.push(defenseResult.log[i]);
    }
    this._applyDamages(state, defenseResult.damages);
    events.push({ type: 'defense', survived: defenseResult.survived });

    // 2. Random night event
    var nightEvent = this.pickRandomEvent();
    if (nightEvent) {
      var eventMsg = nightEvent.effect(state);
      if (eventMsg) {
        log.push('');
        log.push('【随机事件: ' + nightEvent.name + '】');
        log.push(eventMsg);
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
    if (foodResult.fed) {
      log.push('营地消耗了' + campMemberCount + '份食物。');
    } else {
      log.push('食物不足！缺少' + foodResult.shortage + '份，所有人士气下降。');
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
    for (var i = 0; i < activeMissions.length; i++) {
      var activeMission = activeMissions[i];
      var missionName = activeMission.mission && activeMission.mission.name || activeMission.missionId || '未知任务';
      var progress = MissionSystem.advanceMissionDay(state, activeMission);
      if (!progress.completed) {
        log.push('【任务进行中: ' + missionName + '】剩余' + progress.remainingDays + '天。');
        events.push({ type: 'mission_progress', id: activeMission.missionId, remainingDays: progress.remainingDays });
        continue;
      }
      var missionResult = progress.result;
      if (missionResult && missionResult.log) {
        log.push('');
        log.push('【任务完成: ' + missionName + '】');
        for (var j = 0; j < missionResult.log.length; j++) {
          log.push(missionResult.log[j]);
        }
        events.push({ type: 'mission', id: activeMission.missionId, result: missionResult });
      }
    }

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

  pickRandomEvent: function () {
    var totalWeight = 0;
    for (var i = 0; i < Events.length; i++) {
      totalWeight += Events[i].weight;
    }
    var roll = Math.random() * totalWeight;
    var cumulative = 0;
    for (var i = 0; i < Events.length; i++) {
      cumulative += Events[i].weight;
      if (roll < cumulative) {
        return Events[i];
      }
    }
    return Events[Events.length - 1];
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
    var currentLine = 0;
    var currentChar = 0;
    var charTimer = 0;
    var complete = false;
    var visible = false;
    var tapId = 'textbox_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);

    var lineHeight = 31;
    var padding = 24;
    var fontSize = 20;

    Input.addTouchRegion(tapId, x, y, w, h, function() {
      if (!visible) return;
      if (complete) {
        if (onComplete) onComplete();
      } else {
        tb.skip();
      }
    });

    var tb = {
      setText: function(newLines) {
        lines = newLines || [];
        currentLine = 0;
        currentChar = 0;
        charTimer = 0;
        complete = false;
        visible = true;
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
        }
      },

      render: function() {
        if (!visible || lines.length === 0) return;

        Renderer.drawRoundRect(x, y, w, h, 6, 'rgba(20,26,23,0.98)', Renderer.COLORS.panelBorder);
        Renderer.fillRect(x, y, 6, h, Renderer.COLORS.danger);

        var textX = x + padding;
        var textY = y + padding + fontSize;
        var maxWidth = w - padding * 2;

        var endLine = complete ? lines.length - 1 : currentLine;
        var maxVisibleLines = Math.max(1, Math.floor((h - padding * 2 - 44) / lineHeight));
        var startLine = Math.max(0, endLine - maxVisibleLines + 1);
        for (var i = startLine; i <= endLine && i < lines.length; i++) {
          var displayText;
          if (i < currentLine || complete) {
            displayText = lines[i];
          } else {
            displayText = lines[i].substring(0, currentChar);
          }

          var textColor = (i % 2 === 0) ? Renderer.COLORS.grayLight : Renderer.COLORS.amber;

          Renderer.drawText(displayText, textX, textY + (i - startLine) * lineHeight, {
            fontSize: fontSize,
            color: textColor,
            align: 'left',
            baseline: 'alphabetic',
            maxWidth: maxWidth
          });
        }

        if (!complete) {
          var blinkOn = (Date.now() % 800) < 400;
          if (blinkOn) {
            var cursorLine = currentLine;
            var partialText = lines[cursorLine].substring(0, currentChar);
            Renderer.drawText('▌', textX + partialText.length * fontSize * 0.55, textY + (cursorLine - startLine) * lineHeight, {
              fontSize: fontSize,
              color: Renderer.COLORS.amber,
              align: 'left',
              baseline: 'alphabetic'
            });
          }
        } else {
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
      },

      skip: function() {
        if (lines.length === 0) return;
        currentLine = lines.length - 1;
        currentChar = lines[currentLine].length;
        complete = true;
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

__modules["js/ui/selection-panel.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');

var state = {
  visible: false,
  title: '',
  items: [],
  selectedIds: [],
  multiple: false,
  minSelect: 1,
  maxSelect: 1,
  page: 0,
  pageSize: 8,
  columns: 2,
  cardHeight: 210,
  confirmText: '确认',
  notice: '',
  onConfirm: null,
  onCancel: null,
  regionIds: []
};

var PANEL_X = 24;
var PANEL_Y = 44;
var PANEL_W = 702;
var PANEL_H = 1246;
var CONTENT_Y = 148;
var CONTENT_H = 920;
var CARD_GAP = 16;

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

function getPageCount() {
  return Math.max(1, Math.ceil(state.items.length / state.pageSize));
}

function getCardRect(indexOnPage) {
  var column = indexOnPage % state.columns;
  var row = Math.floor(indexOnPage / state.columns);
  var cardW = (PANEL_W - 48 - (state.columns - 1) * CARD_GAP) / state.columns;
  return {
    x: PANEL_X + 24 + column * (cardW + CARD_GAP),
    y: CONTENT_Y + row * (state.cardHeight + CARD_GAP),
    w: cardW,
    h: state.cardHeight
  };
}

function toggleItem(item) {
  if (item.disabled) {
    state.notice = item.disabledReason || '当前不可选择';
    return;
  }
  var index = state.selectedIds.indexOf(item.id);
  if (!state.multiple) {
    state.selectedIds = [item.id];
    state.notice = '';
    return;
  }
  if (index !== -1) {
    state.selectedIds.splice(index, 1);
    state.notice = '';
    return;
  }
  if (state.selectedIds.length >= state.maxSelect) {
    state.notice = '最多选择' + state.maxSelect + '项';
    return;
  }
  state.selectedIds.push(item.id);
  state.notice = '';
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, function () {});

  var start = state.page * state.pageSize;
  var end = Math.min(start + state.pageSize, state.items.length);
  for (var i = start; i < end; i++) {
    var rect = getCardRect(i - start);
    (function (item, itemIndex, cardRect) {
      addRegion('dialog_btn_select_card_' + itemIndex, cardRect.x, cardRect.y, cardRect.w, cardRect.h, function () {
        toggleItem(item);
      });
    })(state.items[i], i, rect);
  }

  var pageCount = getPageCount();
  if (state.page > 0) {
    addRegion('dialog_btn_select_prev', 48, 1188, 72, 64, function () {
      state.page--;
      state.notice = '';
      registerRegions();
    });
  }
  if (state.page < pageCount - 1) {
    addRegion('dialog_btn_select_next', 136, 1188, 72, 64, function () {
      state.page++;
      state.notice = '';
      registerRegions();
    });
  }
  addRegion('dialog_btn_select_cancel', 390, 1188, 140, 64, function () {
    var callback = state.onCancel;
    SelectionPanel.hide();
    if (callback) callback();
  });
  addRegion('dialog_btn_select_confirm', 546, 1188, 156, 64, function () {
    if (state.selectedIds.length < state.minSelect) {
      state.notice = '请至少选择' + state.minSelect + '项';
      return;
    }
    var selected = [];
    for (var i = 0; i < state.items.length; i++) {
      if (contains(state.selectedIds, state.items[i].id)) selected.push(state.items[i]);
    }
    var callback = state.onConfirm;
    SelectionPanel.hide();
    if (callback) callback(selected);
  });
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

function drawCard(item, rect) {
  var selected = contains(state.selectedIds, item.id);
  var bg = item.disabled ? 'rgba(24,28,26,0.92)' : (selected ? 'rgba(82,108,79,0.4)' : 'rgba(31,38,35,0.98)');
  var border = item.disabled ? Renderer.COLORS.grayDark : (selected ? Renderer.COLORS.success : 'rgba(174,157,111,0.34)');
  Renderer.drawRoundRect(rect.x, rect.y, rect.w, rect.h, 8, bg, border);
  Renderer.fillRect(rect.x, rect.y, 5, rect.h, selected ? Renderer.COLORS.success : (item.badgeColor || Renderer.COLORS.grayDark));

  if (item.badge) {
    Renderer.drawRoundRect(rect.x + 14, rect.y + 14, 48, 42, 6, item.badgeColor || Renderer.COLORS.grayDark, null);
    Renderer.drawText(item.badge, rect.x + 38, rect.y + 35, {
      fontSize: 18, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true,
      maxWidth: 42
    });
  }

  var titleX = rect.x + (item.badge ? 76 : 16);
  var titleWidth = rect.w - (item.badge ? 126 : 66);
  Renderer.drawText(item.title || '', titleX, rect.y + 18, {
    fontSize: 23, color: item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.white,
    bold: true, maxWidth: titleWidth
  });
  Renderer.drawRoundRect(rect.x + rect.w - 38, rect.y + 18, 22, 22, 3,
    selected ? Renderer.COLORS.success : null, selected ? null : Renderer.COLORS.grayMid);
  if (selected) {
    Renderer.drawLine([
      { x: rect.x + rect.w - 33, y: rect.y + 29 },
      { x: rect.x + rect.w - 28, y: rect.y + 34 },
      { x: rect.x + rect.w - 20, y: rect.y + 24 }
    ], Renderer.COLORS.white, 3);
  }

  if (item.subtitle) {
    Renderer.drawText(item.subtitle, rect.x + 16, rect.y + 62, {
      fontSize: 19, color: item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.amber,
      maxWidth: rect.w - 32
    });
  }
  var lines = item.lines || [];
  var lineY = rect.y + 94;
  var lineHeight = 27;
  var maxLines = Math.floor((rect.h - 105) / lineHeight);
  for (var i = 0; i < Math.min(lines.length, maxLines); i++) {
    Renderer.drawText(lines[i], rect.x + 16, lineY + i * lineHeight, {
      fontSize: 18,
      color: item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.grayLight,
      maxWidth: rect.w - 32
    });
  }
}

var SelectionPanel = {
  show: function (opts) {
    SelectionPanel.hide();
    state.visible = true;
    state.title = opts.title || '选择';
    state.items = opts.items || [];
    state.selectedIds = (opts.selectedIds || []).slice();
    state.multiple = !!opts.multiple;
    state.minSelect = opts.minSelect === undefined ? 1 : opts.minSelect;
    state.maxSelect = opts.maxSelect || (state.multiple ? state.items.length : 1);
    state.page = 0;
    state.columns = opts.columns || 2;
    state.pageSize = opts.pageSize || (state.columns === 1 ? 3 : 8);
    state.cardHeight = opts.cardHeight || (state.columns === 1 ? 250 : 210);
    state.confirmText = opts.confirmText || '确认';
    state.notice = opts.notice || '';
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
    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.72)');
    Renderer.drawPanel(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, {
      bg: 'rgba(20,26,23,0.99)', border: Renderer.COLORS.panelBorder, radius: 6
    });
    Renderer.fillRect(PANEL_X, PANEL_Y, 6, PANEL_H, Renderer.COLORS.danger);
    Renderer.drawText('TACTICAL SELECTION', PANEL_X + 26, PANEL_Y + 16, {
      fontSize: 13, color: Renderer.COLORS.amber, bold: true
    });
    Renderer.drawText(state.title, PANEL_X + 26, PANEL_Y + 40, {
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: 480
    });
    var maxText = state.multiple ? '/' + state.maxSelect : '';
    Renderer.drawText('已选 ' + state.selectedIds.length + maxText, PANEL_X + PANEL_W - 28, PANEL_Y + 32, {
      fontSize: 20, color: Renderer.COLORS.grayLight, align: 'right'
    });

    if (state.items.length === 0) {
      Renderer.drawText('没有符合条件的选项', Renderer.designWidth / 2, 560, {
        fontSize: 24, color: Renderer.COLORS.grayMid, align: 'center'
      });
    } else {
      var start = state.page * state.pageSize;
      var end = Math.min(start + state.pageSize, state.items.length);
      for (var i = start; i < end; i++) drawCard(state.items[i], getCardRect(i - start));
    }

    var pageCount = getPageCount();
    if (state.page > 0) drawButton(48, 1188, 72, 64, '‹', Renderer.COLORS.panelBg, true);
    if (state.page < pageCount - 1) drawButton(136, 1188, 72, 64, '›', Renderer.COLORS.panelBg, true);
    if (pageCount > 1) {
      Renderer.drawText((state.page + 1) + '/' + pageCount, 250, 1220, {
        fontSize: 20, color: Renderer.COLORS.grayLight, align: 'center', baseline: 'middle'
      });
    }
    if (state.notice) {
      Renderer.drawText(state.notice, PANEL_X + 26, 1138, {
        fontSize: 19, color: Renderer.COLORS.amber, maxWidth: 330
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
    addRegion('dialog_btn_upgrade_salvage', 48, 1166, 316, 68, function () { finish(state.onSalvage); });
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
      Renderer.drawText('今日营地回收剩余 ' + state.salvageRemaining + ' 次', 48, 1122, {
        fontSize: 19, color: Renderer.COLORS.grayLight
      });
      drawButton(48, 1166, 316, 68, '回收缺少材料', Renderer.COLORS.militaryGreen);
    } else {
      drawButton(48, 1166, 316, 68, '立即升级', Renderer.COLORS.danger);
    }
    drawButton(386, 1166, 148, 68, '材料来源', Renderer.COLORS.surfaceRaised);
    drawButton(552, 1166, 150, 68, '关闭', Renderer.COLORS.grayDark);
  },

  isVisible: function () {
    return state.visible;
  }
};

module.exports = UpgradePanel;

};

__modules["js/ui/ui-manager.js"] = function(module, exports, require) {
var Dialog = require('./dialog');
var TextBox = require('./text-box');
var SelectionPanel = require('./selection-panel');
var UpgradePanel = require('./upgrade-panel');

var activeTextBox = null;

var UI = {
  showDialog: function(opts) {
    SelectionPanel.hide();
    UpgradePanel.hide();
    Dialog.show(opts);
  },

  hideDialog: function() {
    Dialog.hide();
  },

  showSelectionPanel: function(opts) {
    Dialog.hide();
    UpgradePanel.hide();
    SelectionPanel.show(opts);
  },

  hideSelectionPanel: function() {
    SelectionPanel.hide();
  },

  showUpgradePanel: function(opts) {
    Dialog.hide();
    SelectionPanel.hide();
    UpgradePanel.show(opts);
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
  },

  hasOverlay: function() {
    var hasTextBox = activeTextBox && activeTextBox.isVisible();
    return Dialog.isVisible() || SelectionPanel.isVisible() || UpgradePanel.isVisible() || hasTextBox;
  },

  clear: function() {
    Dialog.hide();
    SelectionPanel.hide();
    UpgradePanel.hide();
    if (activeTextBox) {
      activeTextBox.destroy();
      activeTextBox = null;
    }
  }
};

module.exports = UI;

};

__modules["js/data/story-scripts.js"] = function(module, exports, require) {
module.exports = [
  {
    id: 'quest_001', day: 1, title: '序章：末日降临',
    triggerType: 'day', triggerValue: 1,
    narrative: [
      '病毒爆发后的第14天...',
      '你带着两名幸存者在废墟中找到了一块空地。',
      '"我们需要建立一个营地，才能在这个末日中活下去。"',
      '你看了看周围的断壁残垣，决定就地扎营。'
    ],
    rewards: { money: 50 },
    unlocks: {},
    nextQuest: 'quest_002'
  },
  {
    id: 'quest_002', day: 3, title: '发现废弃电台',
    triggerType: 'day', triggerValue: 3,
    narrative: [
      '搜索附近区域时，你发现了一台废弃的军用电台。',
      '"如果能修好它，也许能联系到其他幸存者..."',
      '你决定把它搬回营地。'
    ],
    rewards: { gems: 10 },
    unlocks: { building: 'radio' },
    nextQuest: 'quest_003'
  },
  {
    id: 'quest_003', day: 5, title: '第一次尸潮',
    triggerType: 'day', triggerValue: 5,
    narrative: [
      '入夜后，远处传来密集的脚步声和嘶吼。',
      '"不好！是尸潮！大量丧尸正在逼近！"',
      '你意识到营地的防御远远不够。',
      '"我们必须修建哨塔，才能在尸潮中活下来。"'
    ],
    rewards: { money: 100, wood: 20 },
    unlocks: { building: 'tower' },
    nextQuest: 'quest_004'
  },
  {
    id: 'quest_004', day: 7, title: '武器蓝图',
    triggerType: 'day', triggerValue: 7,
    narrative: [
      '一名幸存者在废弃工厂里找到了一份武器改造蓝图。',
      '"有了这个，我们就能制造更强的武器了！"',
      '你立刻决定建造工坊来研发装备。',
      '末日之中，拥有更好的武器意味着更多生存的希望。'
    ],
    rewards: { steel: 15, gems: 5 },
    unlocks: { building: 'workshop' },
    nextQuest: 'quest_005'
  },
  {
    id: 'quest_005', day: 10, title: '军事基地线索',
    triggerType: 'day', triggerValue: 10,
    narrative: [
      '电台偶然接收到一段微弱的军方信号。',
      '"这里是...区域指挥部...在城市北部..."',
      '信号中提到了一个军事基地的坐标。',
      '"也许那里还有物资和幸存者，我们应该派人去侦察。"',
      '你决定开放特殊探索任务。'
    ],
    rewards: { money: 200, medkit: 3 },
    unlocks: { feature: 'special_missions' },
    nextQuest: 'quest_006'
  },
  {
    id: 'quest_006', day: 15, title: '尸潮升级',
    triggerType: 'day', triggerValue: 15,
    narrative: [
      '最近几天，丧尸数量明显增多，而且出现了变异个体。',
      '"这些变异丧尸比普通的强壮太多了..."',
      '你决定修筑围墙来加强营地的整体防御。',
      '"没有围墙，下一次尸潮我们可能撑不住。"'
    ],
    rewards: { wood: 30, steel: 20 },
    unlocks: { building: 'wall' },
    nextQuest: 'quest_007'
  },
  {
    id: 'quest_007', day: 20, title: '电台修复',
    triggerType: 'day', triggerValue: 20,
    narrative: [
      '经过多天的努力，营地的电台终于修复完成。',
      '"信号稳定了！我们可以向外界发送求救信号了！"',
      '你拿起话筒，深吸一口气。',
      '"这里是末日营地，请求支援，如有人收到请回复..."',
      'SOS信号开始向四面八方扩散。'
    ],
    rewards: { gems: 20 },
    unlocks: { feature: 'sos_signal' },
    nextQuest: 'quest_008'
  },
  {
    id: 'quest_008', day: 25, title: '收到回应',
    triggerType: 'day', triggerValue: 25,
    narrative: [
      '电台突然响起刺耳的噪音，随后传来一个声音。',
      '"收到你们的信号...我们是安全区救援队..."',
      '"预计15天后可以派直升机接应，你们需要准备降落场。"',
      '营地里欢呼声一片，但你知道接下来的日子不会轻松。'
    ],
    rewards: { money: 300, gems: 10 },
    unlocks: { feature: 'landing_zone' },
    nextQuest: 'quest_009'
  },
  {
    id: 'quest_009', day: 30, title: '变异首领',
    triggerType: 'day', triggerValue: 30,
    narrative: [
      '一个前所未见的巨型变异丧尸出现在营地附近。',
      '它的身高超过三米，皮肤覆盖着坚硬的甲壳。',
      '"这是...变异首领！我们的战斗力必须达到500以上才有机会！"',
      '你下令全营进入最高战备状态。'
    ],
    rewards: { steel: 30, medkit: 5, gems: 15 },
    unlocks: { feature: 'boss_battle' },
    nextQuest: 'quest_010'
  },
  {
    id: 'quest_010', day: 40, title: '病毒起源',
    triggerType: 'day', triggerValue: 40,
    narrative: [
      '侦察队在军事基地废墟中找到了一份绝密档案。',
      '"项目代号「创世纪」...生化武器实验...意外泄露..."',
      '原来这场末日灾难是人为造成的。',
      '"档案里还提到了一种实验性血清，也许能制造解药。"',
      '你把文件小心收好，这也许是拯救世界的关键。'
    ],
    rewards: { gems: 25 },
    unlocks: { feature: 'virus_clue' },
    nextQuest: 'quest_011'
  },
  {
    id: 'quest_011', day: 50, title: '最终准备',
    triggerType: 'day', triggerValue: 50,
    narrative: [
      '"距离直升机到达还有10天，我们必须做好最后的准备。"',
      '你检查了营地的每一处防御工事。',
      '所有武器都经过了保养和强化。',
      '"丧尸的数量越来越多，它们好像感知到了什么..."',
      '你握紧了手中的武器，为最后的战斗做好了准备。'
    ],
    rewards: { money: 500, steel: 30, medkit: 10 },
    unlocks: {},
    nextQuest: 'quest_012'
  },
  {
    id: 'quest_012', day: 60, title: '终章：最后的防线',
    triggerType: 'day', triggerValue: 60,
    narrative: [
      '天空中传来直升机的轰鸣声。',
      '"它来了！救援直升机来了！但是——"',
      '地平线上涌来了前所未有的丧尸大军，铺天盖地。',
      '"所有人进入战斗位置！我们只需要撑过最后10波攻击！"',
      '你站在围墙上，看着远方的火光和直升机的探照灯。',
      '"活下去，我们一定能活下去！"'
    ],
    rewards: { gems: 100 },
    unlocks: { feature: 'final_battle' },
    nextQuest: null
  }
];

};

__modules["js/systems/story.js"] = function(module, exports, require) {
var StoryScripts = require('../data/story-scripts');
var EconomySystem = require('./economy');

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

  isGameComplete: function (gameState) {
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

    Renderer.drawText('🎉 通关！', DW / 2, 250, {
      fontSize: 56, color: COLORS.amber, align: 'center', bold: true,
    });

    Renderer.drawText('你成功坚持到了直升机到来！', DW / 2, 370, {
      fontSize: 28, color: COLORS.white, align: 'center',
    });

    Renderer.drawText('存活天数: ' + state.day + '天', DW / 2, 450, {
      fontSize: 32, color: COLORS.militaryGreen, align: 'center', bold: true,
    });
    Renderer.drawText('击杀丧尸: ' + (state.stats.totalZombiesKilled || 0), DW / 2, 500, {
      fontSize: 26, color: COLORS.grayLight, align: 'center',
    });
    Renderer.drawText('招募成员: ' + (state.stats.totalMembersRecruited || 0), DW / 2, 545, {
      fontSize: 26, color: COLORS.grayLight, align: 'center',
    });

    Renderer.drawText('--- 无尽模式已解锁 ---', DW / 2, 660, {
      fontSize: 30, color: COLORS.bloodRed, align: 'center', bold: true,
    });
    Renderer.drawText('丧尸会越来越强，看你能撑多久！', DW / 2, 720, {
      fontSize: 24, color: COLORS.grayLight, align: 'center',
    });
    Renderer.drawText('每10天一次超级尸潮', DW / 2, 760, {
      fontSize: 22, color: COLORS.grayMid, align: 'center',
    });

    var btnW = 400;
    var btnX = (DW - btnW) / 2;
    Renderer.drawRoundRect(btnX, 900, btnW, 80, 12, COLORS.militaryGreen, null);
    Renderer.drawText('继续挑战', DW / 2, 940, {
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
    Renderer.drawText('进入第' + state.day + '天', btnX + btnW / 2, btnY + btnH / 2, {
      fontSize: 25, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
  }

  function registerContinueButton() {
    var btnX = 24;
    var btnY = DH - 118;
    var btnW = 702;
    var btnH = 72;

    Input.addTouchRegion('night_continue', btnX, btnY, btnW, btnH, function () {
      if (StorySystem.isGameComplete(state)) {
        var VictoryScene = require('./victory-scene');
        GameLoop.replaceScene(VictoryScene.create(state));
      } else {
        var CampScene = require('./camp-scene');
        GameLoop.replaceScene(CampScene.create(state));
      }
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
    fragments: count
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
    if (gameState.members[i].charId === char.id) {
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

    var results = [];
    var hasHighRarity = false;
    for (var i = 0; i < count; i++) {
      var guarantee = count === 10 && i === 9 && !hasHighRarity ? 'SR' : null;
      var result = doPull(gameState, guarantee);
      results.push(result);
      if (result.rarity === 'SR' || result.rarity === 'SSR') hasHighRarity = true;
    }
    return results;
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
  }
};

module.exports = MerchantSystem;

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

var MAX_DAILY_RUNS = 2;
var FOOD_COST = 1;
var STAMINA_COST = 20;

var MATERIALS = {
  wood: { name: '木材', min: 6, max: 10, source: '拆解废弃家具与木制品' },
  cloth: { name: '布料', min: 4, max: 7, source: '整理旧衣物与帐篷布' },
  steel: { name: '钢铁', min: 3, max: 5, source: '回收车辆与金属构件' },
  electronics: { name: '电子元件', min: 1, max: 2, source: '拆解损坏电器与终端' },
  medkit: { name: '医疗包', min: 1, max: 2, source: '整理废弃医疗用品' }
};

function findMember(state, memberId) {
  var members = state.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId) return members[i];
  }
  return null;
}

function getTracker(state) {
  if (!state.salvage || state.salvage.day !== (state.day || 1)) {
    state.salvage = { day: state.day || 1, runs: 0 };
  }
  return state.salvage;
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
      if (MemberSystem.isAvailable(members[i]) && members[i].stamina >= STAMINA_COST) result.push(members[i]);
    }
    return result;
  },

  canSalvage: function (state, memberId, material) {
    if (!MATERIALS[material]) return { success: false, reason: '未知材料类型' };
    if (this.getRemainingRuns(state) <= 0) return { success: false, reason: '今日回收次数已用完' };
    if (!state.inventory || (state.inventory.food || 0) < FOOD_COST) {
      return { success: false, reason: '食物不足，需要1份食物' };
    }
    var member = findMember(state, memberId);
    if (!member || !MemberSystem.isAvailable(member) || member.stamina < STAMINA_COST) {
      return { success: false, reason: '成员当前无法执行回收' };
    }
    return { success: true, member: member };
  },

  salvage: function (state, memberId, material) {
    var check = this.canSalvage(state, memberId, material);
    if (!check.success) return check;
    var info = MATERIALS[material];
    var amount = info.min + Math.floor(Math.random() * (info.max - info.min + 1));
    MemberSystem.consumeStamina(check.member, STAMINA_COST);
    EconomySystem.spendMaterials(state, { food: FOOD_COST });
    EconomySystem.addMaterial(state, material, amount);
    getTracker(state).runs++;
    return {
      success: true,
      member: check.member,
      material: material,
      materialName: info.name,
      amount: amount,
      staminaCost: STAMINA_COST,
      foodCost: FOOD_COST,
      remainingRuns: this.getRemainingRuns(state)
    };
  },

  getRules: function () {
    return { maxDailyRuns: MAX_DAILY_RUNS, foodCost: FOOD_COST, staminaCost: STAMINA_COST };
  }
};

module.exports = SalvageSystem;

};

__modules["js/scenes/camp-scene.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var Storage = require('../core/storage');
var GameLoop = require('../core/game-loop');
var NightEventSystem = require('../systems/night-event');
var NightScene = require('./night-scene');
var StorySystem = require('../systems/story');
var UI = require('../ui/ui-manager');
var MemberSystem = require('../systems/member');
var AvatarLoader = require('../core/avatar-loader');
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
var NAV_Y = 1194;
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
  wood: '木材', steel: '钢铁', cloth: '布料', food: '食物',
  medkit: '医疗包', electronics: '电子元件',
  lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹', money: '金币'
};

function drawRoundedImageCover(image, x, y, w, h, radius) {
  if (!image) return false;
  var ctx = Renderer.ctx;
  if (!ctx) return false;
  var iw = image.width || 0;
  var ih = image.height || 0;
  if (!iw || !ih) return false;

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

function create(gameState) {
  var state = gameState;
  var gachaOverlayRender = null;
  var gachaOverlayActive = false;
  var gachaRevealState = null;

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
    if (gachaOverlayActive && gachaOverlayRender) {
      gachaOverlayRender();
    }
    UI.render();
  }

  // --- Rendering ---

  function renderBackground() {
    CampVisuals.drawCampBackdrop(state.day || 1);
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

    CampVisuals.drawResourceIcon('gems', 548, 28, 24, '#7da6a9');
    Renderer.drawText(state.gems || 0, 570, 17, {
      fontSize: 21, color: COLORS.grayLight
    });
    CampVisuals.drawResourceIcon('money', 548, 61, 24, COLORS.amber);
    Renderer.drawText(state.money || 0, 570, 50, {
      fontSize: 21, color: COLORS.grayLight
    });

    Renderer.drawRoundRect(DW - 70, 17, 48, 48, 4, COLORS.surface, 'rgba(174,157,111,0.34)');
    CampVisuals.drawNavIcon('settings', DW - 46, 41, COLORS.grayLight);
  }

  function renderResourceBar() {
    var resources = [
      { key: 'food', label: '食物', value: state.inventory && state.inventory.food || 0, color: '#9b9b65' },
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
    var forecast = 150 + (state.day || 1) * 45;
    var ratio = forecast > 0 ? Math.min(1, defense / forecast) : 1;
    var ready = defense >= forecast;
    Renderer.drawRoundRect(24, THREAT_Y, 702, THREAT_H, 5, 'rgba(25,31,28,0.96)', ready ? 'rgba(111,152,112,0.65)' : 'rgba(201,81,61,0.72)');
    Renderer.fillRect(24, THREAT_Y, 7, THREAT_H, ready ? COLORS.success : COLORS.danger);
    Renderer.drawText(ready ? '防线稳定' : '夜袭风险', 48, THREAT_Y + 16, {
      fontSize: 24, color: ready ? COLORS.success : COLORS.danger, bold: true
    });
    Renderer.drawText('营地防御 ' + defense, 48, THREAT_Y + 53, {
      fontSize: 18, color: COLORS.grayLight
    });
    Renderer.drawText('威胁预估 ' + forecast, 702, THREAT_Y + 18, {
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
      return { primary: free ? '免费招募可用' : '等待新信号', secondary: 'SR ' + Math.round((data.srRate || 0) * 100) + '% · SSR ' + Math.round((data.ssrRate || 0) * 100) + '%', attention: free };
    }
    if (key === 'tower') {
      var guards = DefenseSystem.getGuards(state).length;
      return { primary: guards + '/' + DefenseSystem.getGuardCapacity(state) + ' 守卫值勤', secondary: '哨塔防御 ' + (data.defense || 0), attention: guards < DefenseSystem.getGuardCapacity(state) };
    }
    if (key === 'canteen') {
      var ate = state.lastMealDay === (state.day || 1);
      return { primary: (state.inventory && state.inventory.food || 0) + ' 份食物', secondary: ate ? '今日已完成用餐' : '今日尚未用餐', attention: !ate };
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
    var stats = [
      { label: '空闲成员', value: idle },
      { label: '远征小队', value: (state.activeMissions || []).length },
      { label: '待治伤员', value: injured },
      { label: '今日回收', value: SalvageSystem.getRemainingRuns(state) }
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
    Renderer.fillRect(0, NAV_Y - 12, DW, NAV_H + 40, 'rgba(11,14,13,0.98)');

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
      buttons.push({ text: hasFreeRecruit ? '免费单抽' : '单抽(10💎)', callback: function () {
        handleGachaPull(1);
      }});
      buttons.push({ text: '十连(90💎)', callback: function () { handleGachaPull(10); } });
    } else if (key === 'canteen') {
      lines.push('库存食物: ' + (state.inventory && state.inventory.food || 0));
      lines.push(state.lastMealDay === (state.day || 1) ? '今日已用餐' : '今日尚未用餐');
      buttons.push({ text: '集体用餐', callback: function () { handleMeal(); } });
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
        '治疗速度: ' + Math.round(levelData.healSpeedMod * 100) + '% · 感染治疗: ' + (levelData.canTreatInfection ? '可用' : '不可用')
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
        '用餐体力: +' + levelData.mealStamina + ' · 士气: +' + levelData.mealMorale,
        '临时战力: +' + Math.round(levelData.mealPower * 100) + '%'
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
        { label: '感染治疗', current: current.canTreatInfection ? '已解锁' : '未解锁', next: next.canTreatInfection ? '已解锁' : '未解锁' }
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
        { label: '用餐体力', current: '+' + current.mealStamina, next: '+' + next.mealStamina },
        { label: '临时战力', current: '+' + Math.round(current.mealPower * 100) + '%', next: '+' + Math.round(next.mealPower * 100) + '%' },
        { label: '用餐士气', current: '+' + current.mealMorale, next: '+' + next.mealMorale }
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
          '消耗 20体力 · 1食物'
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
    var equipment = member.equipment || {};
    var weapon = equipment.weapon ? equipment.weapon.name : '无';
    var armor = equipment.armor ? equipment.armor.name : '无';
    if (member.injury) status += ' · ' + (INJURY_NAMES[member.injury] || member.injury);
    return {
      id: member.id,
      value: member,
      title: member.name,
      badge: member.rarity || 'N',
      badgeColor: RARITY_BG[member.rarity] || RARITY_BG.N,
      subtitle: status + ' · ' + specialty,
      lines: [
        '体力 ' + Math.floor(member.stamina || 0) + '  士气 ' + Math.floor(member.morale || 0),
        '战力 ' + MemberSystem.getCombatPower(member, state),
        '装备 ' + weapon + ' / ' + armor
      ]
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
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (patients.indexOf(members[i].id) !== -1) patientMembers.push(members[i]);
      else if (members[i].injury && members[i].status !== 'mission' && members[i].status !== 'guard') candidates.push(members[i]);
    }
    var buttons = [];
    if (candidates.length > 0 && patients.length < TreatmentSystem.getCapacity(state)) {
      buttons.push({ text: '收治', callback: function () {
        showMemberPicker('⛺ 选择患者', candidates, 0, function (member) {
          var result = TreatmentSystem.admit(state, member.id);
          Storage.save(state);
          UI.showDialog({ title: '医疗帐篷', message: result.success ? member.name + '已开始治疗。' : result.reason, buttons: [{ text: '确定' }] });
        });
      }});
    }
    if (patientMembers.length > 0) {
      buttons.push({ text: '办理出院', callback: function () {
        showMemberPicker('⛺ 选择出院成员', patientMembers, 0, function (member) {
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

  function handleMeal() {
    var result = CanteenSystem.serveMeal(state);
    if (result.success) Storage.save(state);
    var message = result.success
      ? result.diners + '名成员完成用餐，消耗' + result.food + '份食物。\n体力、士气和战斗力获得临时提升。'
      : result.reason;
    UI.showDialog({ title: '营地食堂', message: message, buttons: [{ text: '确定' }] });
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
      items.push({
        id: blueprints[i].id,
        value: blueprints[i],
        title: blueprints[i].name,
        badge: 'Lv.' + blueprints[i].workshopLevel,
        badgeColor: Renderer.COLORS.militaryGreen,
        subtitle: canCraft ? '材料充足' : '材料不足',
        lines: ['消耗 ' + formatCost(blueprints[i].cost)],
        disabled: !canCraft,
        disabledReason: '制造材料不足'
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
    var bag = state.equipmentBag || [];
    if (bag.length === 0) {
      UI.showDialog({ title: '装备仓库', message: '当前没有可分配装备。', buttons: [{ text: '确定' }] });
      return;
    }
    var equipmentItems = [];
    for (var b = 0; b < bag.length; b++) {
      var bagItem = bag[b];
      var bonusParts = [];
      var bonusKeys = Object.keys(bagItem.bonus || {});
      for (var k = 0; k < bonusKeys.length; k++) {
        bonusParts.push((EQUIPMENT_BONUS_NAMES[bonusKeys[k]] || bonusKeys[k]) + '+' + bagItem.bonus[bonusKeys[k]]);
      }
      var ammoLine = bagItem.firearm ? '弹药 ' + (state.inventory[bagItem.ammoType] || 0) : '无需弹药';
      equipmentItems.push({
        id: bagItem.instanceId || bagItem.id + '_' + b,
        value: bagItem,
        title: bagItem.name,
        badge: bagItem.tier || 'N',
        badgeColor: RARITY_BG[bagItem.tier] || RARITY_BG.N,
        subtitle: bagItem.desc || '',
        lines: [bonusParts.join('  '), ammoLine]
      });
    }
    UI.showSelectionPanel({
      title: '装备选择',
      items: equipmentItems,
      confirmText: '分配装备',
      onConfirm: function (selected) {
        var item = selected[0].value;
        var slot = item.type === 'armor' || item.id.indexOf('arm_') === 0 ? 'armor' : 'weapon';
        var equipmentCandidates = [];
        var members = state.members || [];
        for (var i = 0; i < members.length; i++) {
          if (members[i].status !== 'mission') equipmentCandidates.push(members[i]);
        }
        showMemberPicker('🧰 分配' + item.name, equipmentCandidates, 0, function (member) {
          var removed = EconomySystem.removeItem(state, item.instanceId || item.id);
          if (!removed) return;
          var previous = MemberSystem.equipItem(member, removed, slot);
          if (previous) EconomySystem.addItem(state, previous);
          Storage.save(state);
          UI.showDialog({ title: '装备完成', message: member.name + '已装备' + item.name + '。', buttons: [{ text: '确定' }] });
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
        badge: difficulty,
        badgeColor: missions[i].difficulty === 'hard' || missions[i].difficulty === 'extreme'
          ? Renderer.COLORS.bloodRed : Renderer.COLORS.militaryGreen,
        subtitle: MissionSystem.getTypeLabel(missions[i].type) + '任务',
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
    var plans = MissionSystem.getSupplyPlans();
    var items = [];
    for (var i = 0; i < plans.length; i++) {
      items.push({
        id: plans[i].id,
        value: plans[i],
        title: plans[i].name + '补给',
        badge: '🎒',
        badgeColor: Renderer.COLORS.militaryGreen,
        subtitle: '消耗 ' + formatCost(plans[i].costs),
        lines: [
          '战力加成 ' + Math.round((plans[i].powerBonus || 0) * 100) + '%',
          '危险降低 ' + Math.round((plans[i].encounterReduction || 0) * 100) + '%'
        ]
      });
    }
    UI.showSelectionPanel({
      title: '任务补给',
      items: items,
      columns: 1,
      pageSize: 3,
      cardHeight: 250,
      confirmText: '确认派遣',
      onConfirm: function (selected) {
        doDispatch(mission, memberIds, selected[0].id);
      }
    });
  }

  function doDispatch(mission, memberIds, supplyPlanId) {
    var result = MissionSystem.dispatch(state, mission.offerId || mission.id, memberIds, supplyPlanId);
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
        message: names.join('、') + ' 已出发执行\n' + mission.name + '！\n预计耗时: ' + mission.durationDays + '天',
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
    var label = isLast ? '完成' : '下一个 ' + (current + 1) + '/' + results.length;
    showGachaReveal(results[current], function () {
      if (!isLast) showGachaResults(results, current + 1);
    }, label);
  }

  function showGachaReveal(result, onClose, actionLabel) {
    closeTeamOverlay();
    closeGachaOverlay();

    var charId = result.charId || result.id;
    var source = findCharacterById(charId);
    var rarity = result.rarity || (source && source.rarity) || 'N';
    var name = result.name || (source && source.name) || '未知幸存者';
    var desc = result.desc || (source && source.desc) || '';
    var age = result.age || (source && source.age) || 25;
    var specialty = result.specialty || (source && source.specialty) || '';
    var baseStats = result.baseStats || (source && source.baseStats) || { atk: 0, def: 0, hp: 0 };
    var fakeMember = {
      baseStats: baseStats,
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
      baseStats: baseStats,
      power: power,
      duplicate: !!result.duplicate,
      capacityFull: !!result.capacityFull,
      fragments: result.fragments || 0,
      charId: charId,
      actionLabel: actionLabel || '收下'
    };

    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, function() {});
    Input.addTouchRegion('dialog_btn_gacha_ok', DW / 2 - 80, Renderer.designHeight - 220, 160, 64, function() {
      if (!gachaRevealState || gachaRevealState.phase !== 'reveal') return;
      closeGachaOverlay();
      if (onClose) onClose();
    });

    gachaOverlayRender = function() {
      if (!gachaRevealState) return;
      var cx = DW / 2;
      var panelW = 660;
      var panelH = 980;
      var panelX = (DW - panelW) / 2;
      var panelY = 160;
      var rarityColor = RARITY_BG[gachaRevealState.rarity] || '#555555';

      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.78)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 16, COLORS.bgDeep, rarityColor);
      Renderer.drawText('📡 电台招募', cx, panelY + 28, {
        fontSize: 30, color: COLORS.white, align: 'center', bold: true
      });

      if (gachaRevealState.phase === 'rolling') {
        var t = gachaRevealState.elapsed || 0;
        var dots = '';
        var n = Math.floor(t * 4) % 4;
        for (var i = 0; i < n; i++) dots += ' .';
        var pulse = 0.5 + 0.5 * Math.sin(t * 10);
        var alpha = 0.35 + pulse * 0.35;
        var radarY = panelY + 180;
        var radarSize = 260;
        Renderer.drawRoundRect(cx - radarSize / 2, radarY, radarSize, radarSize, 130, 'rgba(74,124,89,' + alpha + ')', rarityColor);
        Renderer.drawRoundRect(cx - 86, radarY + 86, 172, 172, 86, 'rgba(22,33,62,0.95)', 'rgba(255,255,255,0.35)');
        Renderer.drawText('信号搜索中' + dots, cx, panelY + 500, {
          fontSize: 30, color: COLORS.amber, align: 'center', bold: true
        });
        Renderer.drawText('正在锁定幸存者频段', cx, panelY + 560, {
          fontSize: 22, color: COLORS.grayLight, align: 'center'
        });
        return;
      }

      var avatarX = cx - 130;
      var avatarY = panelY + 90;
      var avatarW = 260;
      var avatarH = 300;
      Renderer.drawRoundRect(avatarX, avatarY, avatarW, avatarH, 12, rarityColor, null);
      var avatar = AvatarLoader.load(gachaRevealState.charId);
      var hasAvatar = drawRoundedImageCover(avatar, avatarX + 6, avatarY + 6, avatarW - 12, avatarH - 12, 10);
      if (!hasAvatar) {
        Renderer.drawText(gachaRevealState.rarity, cx, avatarY + 120, {
          fontSize: 74, color: '#fff', align: 'center', baseline: 'middle', bold: true
        });
        Renderer.drawText((SPECIALTY_NAMES[gachaRevealState.specialty] || gachaRevealState.specialty || ''), cx, avatarY + 230, {
          fontSize: 24, color: 'rgba(255,255,255,0.9)', align: 'center'
        });
      }

      Renderer.drawText('[' + gachaRevealState.rarity + '] ' + gachaRevealState.name, cx, panelY + 425, {
        fontSize: 34, color: rarityColor, align: 'center', bold: true
      });
      Renderer.drawText('年龄:' + gachaRevealState.age + '  专精:' + (SPECIALTY_NAMES[gachaRevealState.specialty] || gachaRevealState.specialty || '-'), cx, panelY + 472, {
        fontSize: 22, color: COLORS.grayLight, align: 'center'
      });

      var statY = panelY + 530;
      Renderer.drawRoundRect(panelX + 40, statY, panelW - 80, 190, 10, 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.18)');
      Renderer.drawText('攻击: ' + (gachaRevealState.baseStats.atk || 0), panelX + 70, statY + 26, { fontSize: 24, color: COLORS.white });
      Renderer.drawText('防御: ' + (gachaRevealState.baseStats.def || 0), panelX + 300, statY + 26, { fontSize: 24, color: COLORS.white });
      Renderer.drawText('生命: ' + (gachaRevealState.baseStats.hp || 0), panelX + 70, statY + 76, { fontSize: 24, color: COLORS.white });
      Renderer.drawText('战力: ' + gachaRevealState.power, panelX + 300, statY + 76, { fontSize: 24, color: COLORS.amber, bold: true });

      if (gachaRevealState.duplicate) {
        var fragmentReason = gachaRevealState.capacityFull ? '宿舍已满' : '重复角色';
        Renderer.drawText(fragmentReason + '：转化碎片 +' + gachaRevealState.fragments, cx, statY + 136, {
          fontSize: 22, color: COLORS.bloodRed, align: 'center', bold: true
        });
      } else {
        Renderer.drawText('已加入小队', cx, statY + 136, {
          fontSize: 22, color: '#4CAF50', align: 'center', bold: true
        });
      }

      if (gachaRevealState.desc) {
        Renderer.drawText(gachaRevealState.desc, cx, panelY + 752, {
          fontSize: 20, color: COLORS.grayLight, align: 'center', maxWidth: panelW - 90
        });
      }

      Renderer.drawRoundRect(cx - 80, Renderer.designHeight - 220, 160, 64, 10, COLORS.bloodRed, null);
      Renderer.drawText(gachaRevealState.actionLabel, cx, Renderer.designHeight - 188, {
        fontSize: 30, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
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

  function handleTeam() {
    var members = state.members || [];
    if (members.length === 0) {
      UI.showDialog({ title: '小队', message: '当前没有队员。', buttons: [{ text: '确定' }] });
      return;
    }
    showTeamCards(members, 0);
  }

  function showTeamCards(members, page) {
    var CARDS_PER_PAGE = 5;
    var totalPages = Math.ceil(members.length / CARDS_PER_PAGE);
    if (page < 0) page = 0;
    if (page >= totalPages) page = totalPages - 1;

    var SPECIALTY_NAMES = {
      warrior: '战斗', doctor: '医疗', artisan: '工匠',
      scout: '侦察', chef: '烹饪', leader: '领导',
      shooter: '射击', lucky: '幸运'
    };
    var RARITY_BG = {
      N: '#555555', R: '#2A5EA8', SR: '#6E3B9E', SSR: '#C77E0A'
    };

    var startIdx = page * CARDS_PER_PAGE;
    var endIdx = Math.min(startIdx + CARDS_PER_PAGE, members.length);
    var pageMembers = members.slice(startIdx, endIdx);

    var panelW = 700;
    var cardH = 100;
    var cardGap = 10;
    var contentH = pageMembers.length * (cardH + cardGap);
    var panelH = contentH + 160;
    var panelX = (DW - panelW) / 2;
    var panelY = (Renderer.designHeight - panelH) / 2;

    // Clear old team touch regions (use dialog_btn_ prefix so input.js priority works)
    var oldIds = ['dialog_overlay', 'dialog_btn_tprev', 'dialog_btn_tclose', 'dialog_btn_tnext'];
    for (var r = 0; r < oldIds.length; r++) Input.removeTouchRegion(oldIds[r]);

    // Overlay blocker
    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, function() {});

    var customRender = function() {
      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.7)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 16, COLORS.bgDeep, COLORS.panelBorder);

      // Title
      Renderer.drawText('小队（' + members.length + '/' + ResidenceSystem.getCapacity(state) + '人）',
        DW / 2, panelY + 36, { fontSize: 28, color: COLORS.white, align: 'center', bold: true });

      for (var i = 0; i < pageMembers.length; i++) {
        var m = pageMembers[i];
        var cy = panelY + 66 + i * (cardH + cardGap);
        var cx = panelX + 16;
        var cw = panelW - 32;
        var rarBg = RARITY_BG[m.rarity] || '#555';

        // Card background
        Renderer.drawRoundRect(cx, cy, cw, cardH, 10, 'rgba(30,30,50,0.95)', rarBg);

        // === Left: avatar block ===
        var avW = 78, avH = cardH - 16;
        Renderer.drawRoundRect(cx + 8, cy + 8, avW, avH, 8, rarBg, null);
        var avatarId = m.charId || m.id;
        var avatar = AvatarLoader.load(avatarId);
        var hasAvatar = drawRoundedImageCover(avatar, cx + 8, cy + 8, avW, avH, 8);
        if (!hasAvatar) {
          // Fallback when no matching image is provided.
          Renderer.drawText(m.rarity, cx + 8 + avW / 2, cy + 8 + avH * 0.4, {
            fontSize: 30, color: '#fff', align: 'center', baseline: 'middle', bold: true
          });
          var specLabel = SPECIALTY_NAMES[m.specialty] || m.specialty || '';
          Renderer.drawText(specLabel, cx + 8 + avW / 2, cy + 8 + avH * 0.72, {
            fontSize: 14, color: 'rgba(255,255,255,0.85)', align: 'center', baseline: 'middle'
          });
        }

        // === Right: info rows ===
        var ix = cx + avW + 24;
        var rowH = 24;

        // Row 1: Name + Age
        var memberAge = m.age || 25;
        Renderer.drawText(m.name + '  ' + memberAge + '岁', ix, cy + 14, {
          fontSize: 20, color: COLORS.white, bold: true
        });

        // Row 2: Status
        var hasInjury = !!m.injury;
        var normalizedStatus = m.status || 'idle';
        if (hasInjury) normalizedStatus = 'injured';
        if (!hasInjury && normalizedStatus === 'injured') normalizedStatus = 'idle';
        var sText = MEMBER_STATUS_NAMES[normalizedStatus] || normalizedStatus || '空闲';
        if (hasInjury) sText += '（' + (INJURY_NAMES[m.injury] || m.injury) + '）';
        var sColor = normalizedStatus === 'idle' ? '#4CAF50' : (hasInjury ? '#F44336' : '#FFC107');
        Renderer.drawText('状态:' + sText + '  体力:' + Math.floor(m.stamina || 0) + '/100  士气:' + Math.floor(m.morale || 0) + '/100', ix, cy + 14 + rowH, {
          fontSize: 17, color: sColor
        });

        // Row 3: Combat stats
        var es = MemberSystem.getEffectiveStats(m, state);
        var cp = MemberSystem.getCombatPower(m, state);
        Renderer.drawText('攻:' + es.atk + '  防:' + es.def + '  血:' + es.hp + '  战力:' + cp, ix, cy + 14 + rowH * 2, {
          fontSize: 17, color: COLORS.grayLight
        });
      }

      // === Bottom nav buttons ===
      var btnY2 = panelY + panelH - 56;
      var btnW2 = 110, btnH2 = 42;
      // Close (always)
      Renderer.drawRoundRect(DW / 2 - btnW2 / 2, btnY2, btnW2, btnH2, 8, COLORS.bloodRed, null);
      Renderer.drawText('关闭', DW / 2, btnY2 + btnH2 / 2, {
          fontSize: 22, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
        });
      // Prev
      if (page > 0) {
        Renderer.drawRoundRect(panelX + 30, btnY2, btnW2, btnH2, 8, COLORS.panelBg, COLORS.panelBorder);
        Renderer.drawText('< 上一页', panelX + 30 + btnW2 / 2, btnY2 + btnH2 / 2, {
            fontSize: 18, color: COLORS.white, align: 'center', baseline: 'middle'
          });
      }
      // Next
      if (page < totalPages - 1) {
        Renderer.drawRoundRect(panelX + panelW - 30 - btnW2, btnY2, btnW2, btnH2, 8, COLORS.panelBg, COLORS.panelBorder);
        Renderer.drawText('下一页 >', panelX + panelW - 30 - btnW2 / 2, btnY2 + btnH2 / 2, {
            fontSize: 18, color: COLORS.white, align: 'center', baseline: 'middle'
          });
      }
    };

    // Register button regions with dialog_btn_ prefix for input priority
    var btnY2 = panelY + panelH - 62;
    var btnW2 = 110, btnH2 = 46;

    Input.addTouchRegion('dialog_btn_tclose', DW / 2 - btnW2 / 2, btnY2, btnW2, btnH2, function() {
      closeTeamOverlay();
    });
    if (page > 0) {
      Input.addTouchRegion('dialog_btn_tprev', panelX + 30, btnY2, btnW2, btnH2, function() {
        closeTeamOverlay();
        showTeamCards(members, page - 1);
      });
    }
    if (page < totalPages - 1) {
      Input.addTouchRegion('dialog_btn_tnext', panelX + panelW - 30 - btnW2, btnY2, btnW2, btnH2, function() {
        closeTeamOverlay();
        showTeamCards(members, page + 1);
      });
    }

    teamOverlayRender = customRender;
    teamOverlayActive = true;
  }

  var teamOverlayRender = null;
  var teamOverlayActive = false;

  function closeTeamOverlay() {
    teamOverlayActive = false;
    teamOverlayRender = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_tprev');
    Input.removeTouchRegion('dialog_btn_tclose');
    Input.removeTouchRegion('dialog_btn_tnext');
  }

  function closeGachaOverlay() {
    gachaOverlayActive = false;
    gachaOverlayRender = null;
    gachaRevealState = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_gacha_ok');
  }

  function handleBag() {
    var MATERIAL_NAMES = {
      wood: '🪵木材', steel: '⚙️钢铁', cloth: '🧵布料',
      food: '🍖食物', medkit: '💊医疗包', electronics: '📱电子元件',
      lightAmmo: '🔸轻型子弹', rifleAmmo: '🔹步枪子弹'
    };
    var inv = state.inventory || {};
    var keys = Object.keys(inv);
    var lines = [];
    lines.push('💰金币: ' + (state.money || 0));
    lines.push('💎宝石: ' + (state.gems || 0));
    for (var i = 0; i < keys.length; i++) {
      if (inv[keys[i]] > 0) {
        var label = MATERIAL_NAMES[keys[i]] || keys[i];
        lines.push(label + ': ' + inv[keys[i]]);
      }
    }
    lines.push('🧰装备: ' + (state.equipmentBag || []).length + '件');
    if (lines.length === 2 && keys.length === 0) {
      lines.push('背包空空如也...');
    }
    UI.showDialog({ title: '物资仓库', message: lines.join('\n'), buttons: [{ text: '确定' }] });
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
              GameLoop.replaceScene(CampScene.create(loaded));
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

__modules["js/game-title.js"] = function(module, exports, require) {
var Renderer = require('./core/renderer');
var Input = require('./core/input');
var Storage = require('./core/storage');
var GameLoop = require('./core/game-loop');
var CampVisuals = require('./ui/camp-visuals');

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
              var CampScene = require('./scenes/camp-scene');
              GameLoop.replaceScene(CampScene.create(gameState));
            },
            onBack: function () {
              GameLoop.replaceScene(createTitleScene());
            }
          }));
        });
      }

      Input.addTouchRegion('btn_new', btnX, startY + (hasSave ? 92 : 0), btnW, btnH, function () {
        var gameState = Storage.getDefaultState();
        var CampScene = require('./scenes/camp-scene');
        GameLoop.replaceScene(CampScene.create(gameState));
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
      Renderer.drawText('黑雨后的第七处幸存者营地', 48, 245, {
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

Renderer.init();
Input.init();

GameLoop.init();
GameLoop.pushScene(GameTitle.createTitleScene());

};

__require("game.js");
})();