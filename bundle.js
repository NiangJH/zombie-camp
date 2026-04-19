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
var CURRENT_VERSION = '1.0';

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
    },
    equipmentBag: [],
    activeMissions: [],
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
  if (!state || !state.version) return state;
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
    if (members[j].injury) {
      members[j].status = 'injured';
    } else if (!members[j].status || members[j].status === 'injured') {
      members[j].status = 'idle';
    }
  }

  return state;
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

__modules["js/scenes/save-slots-scene.js"] = function(module, exports, require) {
var Renderer = require('../core/renderer');
var Input = require('../core/input');
var Storage = require('../core/storage');
var GameLoop = require('../core/game-loop');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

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

    var rowX = 40;
    var rowW = DW - 80;
    var rowH = 120;
    var gap = 18;
    var startY = 300;

    for (var i = 0; i < slots.length; i++) {
      (function (index) {
        var y = startY + index * (rowH + gap);
        Input.addTouchRegion('save_slot_' + index, rowX, y, rowW, rowH, function () {
          handleSlotTap(slots[index]);
        });
      })(i);
    }

    Input.addTouchRegion('save_back', (DW - 220) / 2, DH - 130, 220, 64, function () {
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
    Renderer.fillRect(0, 0, DW, DH, COLORS.bgDark);
    Renderer.fillRect(0, 0, DW, 4, COLORS.bloodRed);

    Renderer.drawText(titleText(), DW / 2, 110, {
      fontSize: 46, color: COLORS.white, align: 'center', bold: true
    });
    Renderer.drawText(actionHint(), DW / 2, 180, {
      fontSize: 22, color: COLORS.grayLight, align: 'center'
    });

    var rowX = 40;
    var rowW = DW - 80;
    var rowH = 120;
    var gap = 18;
    var startY = 300;

    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var y = startY + i * (rowH + gap);
      var bg = slot.hasSave ? COLORS.panelBg : 'rgba(30, 30, 40, 0.7)';
      var border = slot.hasSave ? COLORS.panelBorder : COLORS.grayDark;
      Renderer.drawRoundRect(rowX, y, rowW, rowH, 12, bg, border);

      Renderer.drawText(slot.slot + '号位', rowX + 18, y + 14, {
        fontSize: 28, color: COLORS.white, bold: true
      });

      if (slot.hasSave) {
        Renderer.drawText('存档时间：' + formatTime(slot.savedAt), rowX + 18, y + 52, {
          fontSize: 20, color: COLORS.grayLight
        });
        Renderer.drawText('天数：第' + slot.day + '天   队伍：' + slot.members + '人', rowX + 18, y + 82, {
          fontSize: 20, color: COLORS.grayLight
        });
      } else {
        Renderer.drawText('空档位', rowX + 18, y + 62, {
          fontSize: 24, color: COLORS.grayMid
        });
      }
    }

    Renderer.drawRoundRect((DW - 220) / 2, DH - 130, 220, 64, 10, COLORS.bloodRed, null);
    Renderer.drawText('返回', DW / 2, DH - 98, {
      fontSize: 28, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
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
    { id: 'wpn_008', name: '改装步枪', tier: 'SR', bonus: { atk: 28 }, desc: '民间改装的半自动步枪' },
    { id: 'wpn_009', name: '战斧', tier: 'SR', bonus: { atk: 25, hp: 20 }, desc: '劈僵尸如砍瓜切菜' },
    // Tier 4 - SSR
    { id: 'wpn_010', name: '军用突击步枪', tier: 'SSR', bonus: { atk: 40 }, desc: '制式军用武器' },
    { id: 'wpn_011', name: '狙击枪', tier: 'SSR', bonus: { atk: 50 }, desc: '千米之外取敌首级' },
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

__modules["js/systems/member.js"] = function(module, exports, require) {
var Characters = require('../data/characters');
var Items = require('../data/items');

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

  getEffectiveStats: function (member) {
    var base = member.baseStats || member.stats || { atk: 10, def: 10, hp: 50 };
    var stats = {
      atk: base.atk || 10,
      def: base.def || 10,
      hp: base.hp || 50
    };

    var slots = ['weapon', 'armor'];
    for (var s = 0; s < slots.length; s++) {
      var item = member.equipment[slots[s]];
      if (item && item.bonus) {
        var keys = Object.keys(item.bonus);
        for (var k = 0; k < keys.length; k++) {
          stats[keys[k]] = (stats[keys[k]] || 0) + item.bonus[keys[k]];
        }
      }
    }

    return stats;
  },

  getCombatPower: function (member) {
    var s = this.getEffectiveStats(member);
    return s.atk + s.def + Math.floor(s.hp / 5);
  },

  equipItem: function (member, item, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return null;
    var previous = member.equipment[slot];
    member.equipment[slot] = item;
    return previous;
  },

  unequipItem: function (member, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return null;
    var item = member.equipment[slot];
    member.equipment[slot] = null;
    return item;
  },

  applyInjury: function (member, type) {
    if (type !== 'light' && type !== 'heavy' && type !== 'infected') return;
    member.injury = type;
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

  getTeamPower: function (members) {
    var total = 0;
    for (var i = 0; i < members.length; i++) {
      total += this.getCombatPower(members[i]);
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
    if (battleResult === 'great_victory') return injuries;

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

__modules["js/data/buildings.js"] = function(module, exports, require) {
module.exports = {
  tent: {
    name: '帐篷', emoji: '⛺', desc: '治疗伤病的成员',
    category: 'medical',
    unlockDay: 0,
    levels: [
      null,
      { desc: '同时治疗1人，轻伤1天/重伤3天', treatSlots: 1, healSpeedMod: 1.0, canTreatInfection: false, cost: null },
      { desc: '同时治疗2人，速度+20%', treatSlots: 2, healSpeedMod: 1.2, canTreatInfection: false, cost: { wood: 20, cloth: 10 } },
      { desc: '同时治疗3人，速度+40%，可治感染', treatSlots: 3, healSpeedMod: 1.4, canTreatInfection: true, cost: { wood: 40, cloth: 20, medkit: 5 } },
      { desc: '同时治疗4人，速度+60%', treatSlots: 4, healSpeedMod: 1.6, canTreatInfection: true, cost: { steel: 20, medkit: 15 } }
    ]
  },

  dormitory: {
    name: '宿舍', emoji: '🏠', desc: '成员休息恢复体力',
    category: 'rest',
    unlockDay: 0,
    levels: [
      null,
      { desc: '容纳4人，每晚恢复20体力', capacity: 4, staminaRecovery: 20, moraleBonus: 0, cost: null },
      { desc: '容纳6人，每晚恢复30体力', capacity: 6, staminaRecovery: 30, moraleBonus: 0, cost: { wood: 15, cloth: 15 } },
      { desc: '容纳8人，每晚恢复40体力', capacity: 8, staminaRecovery: 40, moraleBonus: 0, cost: { wood: 30, steel: 10 } },
      { desc: '容纳10人，每晚恢复50体力，士气+5', capacity: 10, staminaRecovery: 50, moraleBonus: 5, cost: { steel: 25 } }
    ]
  },

  command: {
    name: '指挥所', emoji: '🏛️', desc: '派遣任务的中心',
    category: 'mission',
    unlockDay: 0,
    levels: [
      null,
      { desc: '同时执行1个任务', missionSlots: 1, taskTier: 'easy', cost: null },
      { desc: '同时2个任务，解锁中级任务', missionSlots: 2, taskTier: 'medium', cost: { wood: 25, steel: 10 } },
      { desc: '同时3个任务，解锁困难任务', missionSlots: 3, taskTier: 'hard', cost: { steel: 30, electronics: 5 } },
      { desc: '同时4个任务，解锁特殊任务', missionSlots: 4, taskTier: 'special', cost: { steel: 50, electronics: 15 } }
    ]
  },

  radio: {
    name: '电台', emoji: '📻', desc: '招募新成员',
    category: 'recruit',
    unlockDay: 0,
    levels: [
      null,
      { desc: '基础招募池(N+R)', pool: ['N', 'R'], freePull: 0, pityBonus: 0, cost: { wood: 10, electronics: 2 } },
      { desc: '解锁SR招募池', pool: ['N', 'R', 'SR'], freePull: 0, pityBonus: 0, cost: { wood: 20, electronics: 5 } },
      { desc: '解锁SSR池，每日1次免费招募', pool: ['N', 'R', 'SR', 'SSR'], freePull: 1, pityBonus: 0, cost: { steel: 20, electronics: 15 } },
      { desc: '改善保底机制，额外碎片奖励', pool: ['N', 'R', 'SR', 'SSR'], freePull: 1, pityBonus: 1, cost: { steel: 40, electronics: 30 } }
    ]
  },

  tower: {
    name: '哨塔', emoji: '🗼', desc: '主动防御与预警',
    category: 'defense',
    unlockDay: 0,
    levels: [
      null,
      { desc: '1名守卫，防御+100', guardSlots: 1, defense: 100, earlyWarning: false, searchlight: false, autoTraps: false, cost: { wood: 20, steel: 5 } },
      { desc: '2名守卫，防御+150，预警', guardSlots: 2, defense: 150, earlyWarning: true, searchlight: false, autoTraps: false, cost: { wood: 30, steel: 15 } },
      { desc: '3名守卫，防御+250，探照灯', guardSlots: 3, defense: 250, earlyWarning: true, searchlight: true, autoTraps: false, cost: { steel: 40, electronics: 10 } },
      { desc: '4名守卫，防御+450，自动陷阱', guardSlots: 4, defense: 450, earlyWarning: true, searchlight: true, autoTraps: true, cost: { steel: 60, electronics: 20 } }
    ]
  },

  canteen: {
    name: '食堂', emoji: '🍲', desc: '管理食物与烹饪',
    category: 'logistics',
    unlockDay: 0,
    levels: [
      null,
      { desc: '每人每天消耗1食物', foodRate: 1, canCook: false, storageMod: 1.0, spoilageMod: 1.0, feast: false, cost: null },
      { desc: '可烹饪增益食物', foodRate: 1, canCook: true, storageMod: 1.0, spoilageMod: 1.0, feast: false, cost: { wood: 15 } },
      { desc: '储量+50%，减少腐坏', foodRate: 1, canCook: true, storageMod: 1.5, spoilageMod: 0.5, feast: false, cost: { steel: 20 } },
      { desc: '宴会功能，大幅提升士气', foodRate: 1, canCook: true, storageMod: 1.5, spoilageMod: 0.5, feast: true, cost: { steel: 30 } }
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
      if (gameState.equipmentBag[i].id === itemId) {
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

__modules["js/systems/social.js"] = function(module, exports, require) {
var Characters = require('../data/characters');
var MemberSystem = require('./member');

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

__modules["js/data/missions.js"] = function(module, exports, require) {
module.exports = [
  {
    id: 'search_easy', type: 'search', name: '搜索附近街区', difficulty: 'easy',
    requiredPower: 50, staminaCost: 30, unlockDay: 1,
    rewards: { wood: [5, 10], food: [3, 5], money: [10, 30] },
    encounterRate: 0.3, enemyPower: 40,
    desc: '在营地附近的街区搜寻物资'
  },
  {
    id: 'search_normal', type: 'search', name: '探索废弃超市', difficulty: 'normal',
    requiredPower: 100, staminaCost: 40, unlockDay: 3, unlockCommandLevel: 1,
    rewards: { wood: [10, 20], steel: [3, 5], cloth: [3, 5], money: [30, 60] },
    encounterRate: 0.5, enemyPower: 80,
    desc: '超市里或许还有不少物资'
  },
  {
    id: 'search_hard', type: 'search', name: '突入军事仓库', difficulty: 'hard',
    requiredPower: 200, staminaCost: 50, unlockDay: 7, unlockCommandLevel: 2,
    rewards: { steel: [10, 15], electronics: [2, 3], money: [60, 100] },
    encounterRate: 0.7, enemyPower: 180,
    desc: '军事仓库里有高级物资，但也很危险'
  },
  {
    id: 'search_extreme', type: 'search', name: '深入地下实验室', difficulty: 'extreme',
    requiredPower: 350, staminaCost: 60, unlockDay: 15, unlockCommandLevel: 3,
    rewards: { steel: [15, 25], electronics: [5, 8], medkit: [2, 4], money: [100, 200] },
    encounterRate: 0.85, enemyPower: 320,
    desc: '传闻地下有个废弃的研究所'
  },
  {
    id: 'special_survivor', type: 'special', name: '幸存者求援', difficulty: 'normal',
    requiredPower: 80, staminaCost: 35, unlockDay: 5,
    rewards: { money: [20, 40] }, specialReward: 'free_recruit',
    encounterRate: 0.4, enemyPower: 70,
    desc: '收到无线电求救信号'
  },
  {
    id: 'special_convoy', type: 'special', name: '商队护送', difficulty: 'hard',
    requiredPower: 180, staminaCost: 45, unlockDay: 10,
    rewards: { money: [200, 400] },
    encounterRate: 0.6, enemyPower: 160,
    desc: '帮流浪商队护送物资换取报酬'
  },
  {
    id: 'special_base', type: 'special', name: '军事基地探索', difficulty: 'extreme',
    requiredPower: 300, staminaCost: 55, unlockDay: 10,
    rewards: { steel: [20, 30], electronics: [8, 12], money: [150, 300] },
    encounterRate: 0.8, enemyPower: 280,
    desc: '高风险高回报的军事基地'
  }
];

};

__modules["js/systems/mission.js"] = function(module, exports, require) {
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var BuildingSystem = require('./building');
var CombatSystem = require('./combat');
var missionData = require('../data/missions');

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getMissionById(id) {
  for (var i = 0; i < missionData.length; i++) {
    if (missionData[i].id === id) return missionData[i];
  }
  return null;
}

function hasScout(members) {
  for (var i = 0; i < members.length; i++) {
    if (members[i].specialty === 'scout') return true;
  }
  return false;
}

function hasLucky(members) {
  for (var i = 0; i < members.length; i++) {
    if (members[i].specialty === 'lucky') return true;
  }
  return false;
}

var MissionSystem = {
  getAvailableMissions: function(gameState) {
    var day = gameState.day || 1;
    var commandLevel = BuildingSystem.getLevel(gameState, 'command') || 0;
    var available = [];

    for (var i = 0; i < missionData.length; i++) {
      var m = missionData[i];
      if (day < m.unlockDay) continue;
      if (m.unlockCommandLevel && commandLevel < m.unlockCommandLevel) continue;

      if (m.type === 'special') {
        var alreadyActive = false;
        var actives = gameState.activeMissions || [];
        for (var j = 0; j < actives.length; j++) {
          if (actives[j].missionId === m.id) { alreadyActive = true; break; }
        }
        if (alreadyActive) continue;
        if (Math.random() > 0.3) continue;
      }

      available.push(m);
    }

    return available;
  },

  canDispatch: function(gameState, missionId, memberIds) {
    var mission = getMissionById(missionId);
    if (!mission) return { ok: false, reason: '任务不存在' };

    var slots = BuildingSystem.getMissionSlots(gameState);
    var actives = gameState.activeMissions || [];
    if (actives.length >= slots) return { ok: false, reason: '任务槽已满' };

    if (!memberIds || memberIds.length === 0) return { ok: false, reason: '至少需要1名成员' };
    if (memberIds.length > 4) return { ok: false, reason: '最多派遣4名成员' };

    var members = [];
    for (var i = 0; i < memberIds.length; i++) {
      var found = null;
      for (var j = 0; j < (gameState.members || []).length; j++) {
        if (gameState.members[j].id === memberIds[i]) { found = gameState.members[j]; break; }
      }
      if (!found) return { ok: false, reason: '成员不存在: ' + memberIds[i] };
      if (!MemberSystem.isAvailable(found)) return { ok: false, reason: found.name + '当前无法出战' };

      for (var k = 0; k < actives.length; k++) {
        var ids = actives[k].memberIds;
        for (var l = 0; l < ids.length; l++) {
          if (ids[l] === memberIds[i]) return { ok: false, reason: found.name + '正在执行任务' };
        }
      }

      members.push(found);
    }

    var teamPower = MemberSystem.getTeamPower(members);
    if (teamPower < mission.requiredPower * 0.5) {
      return { ok: false, reason: '队伍战力过低，太危险了' };
    }

    return { ok: true, members: members };
  },

  dispatch: function(gameState, missionId, memberIds) {
    var check = this.canDispatch(gameState, missionId, memberIds);
    if (!check.ok) return { success: false, reason: check.reason };

    var mission = getMissionById(missionId);
    for (var i = 0; i < check.members.length; i++) {
      MemberSystem.consumeStamina(check.members[i], mission.staminaCost);
      check.members[i].status = 'mission';
    }

    if (!gameState.activeMissions) gameState.activeMissions = [];
    gameState.activeMissions.push({
      missionId: missionId,
      memberIds: memberIds,
      startDay: gameState.day || 1
    });

    return { success: true, message: '队伍已出发执行: ' + mission.name };
  },

  getActiveMissions: function(gameState) {
    return gameState.activeMissions || [];
  },

  resolveMission: function(gameState, activeMission) {
    var mission = getMissionById(activeMission.missionId);
    if (!mission) return null;

    var members = [];
    for (var i = 0; i < activeMission.memberIds.length; i++) {
      for (var j = 0; j < (gameState.members || []).length; j++) {
        if (gameState.members[j].id === activeMission.memberIds[i]) {
          members.push(gameState.members[j]);
          break;
        }
      }
    }

    var teamPower = MemberSystem.getTeamPower(members);
    var scoutBonus = hasScout(members) ? 0.15 : 0;
    var luckyBonus = hasLucky(members);
    var adjustedEncounterRate = Math.max(0, mission.encounterRate - scoutBonus);
    var encountered = Math.random() < adjustedEncounterRate;

    var result = {
      success: true,
      log: [],
      rewards: {},
      injuries: [],
      battleResult: null
    };

    if (!encountered) {
      result.log.push('队伍顺利完成了' + mission.name + '，没有遭遇危险。');
      result.rewards = CombatSystem.calculateRewards(mission, 'great_victory');
      if (luckyBonus) {
        for (var key in result.rewards) {
          if (result.rewards.hasOwnProperty(key)) {
            result.rewards[key] = Math.floor(result.rewards[key] * 1.25);
          }
        }
        result.log.push('幸运加成！获得了额外物资。');
      }
    } else {
      var adjustedEnemyPower = mission.enemyPower * (1 + (gameState.day || 1) * 0.02);
      var winRate = CombatSystem.calculateWinRate(teamPower, adjustedEnemyPower);
      var battleResult = CombatSystem.rollBattle(winRate);
      result.battleResult = battleResult;

      var battleLog = this.generateBattleLog(mission, members, battleResult);
      for (var i = 0; i < battleLog.length; i++) {
        result.log.push(battleLog[i]);
      }

      result.rewards = CombatSystem.calculateRewards(mission, battleResult);
      if (luckyBonus && (battleResult === 'great_victory' || battleResult === 'narrow_victory')) {
        for (var key in result.rewards) {
          if (result.rewards.hasOwnProperty(key)) {
            result.rewards[key] = Math.floor(result.rewards[key] * 1.25);
          }
        }
      }

      result.injuries = CombatSystem.calculateInjuries(members, battleResult);
      result.success = battleResult === 'great_victory' || battleResult === 'narrow_victory';
    }

    for (var key in result.rewards) {
      if (!result.rewards.hasOwnProperty(key)) continue;
      if (key === 'money') {
        EconomySystem.addMoney(gameState, result.rewards[key]);
      } else {
        EconomySystem.addMaterial(gameState, key, result.rewards[key]);
      }
    }

    for (var i = 0; i < result.injuries.length; i++) {
      var inj = result.injuries[i];
      for (var j = 0; j < members.length; j++) {
        if (members[j].id === inj.memberId) {
          MemberSystem.applyInjury(members[j], inj.type);
          break;
        }
      }
    }

    for (var i = 0; i < members.length; i++) {
      if (members[i].status === 'mission') {
        members[i].status = members[i].injury ? 'injured' : 'idle';
      }
    }

    var idx = (gameState.activeMissions || []).indexOf(activeMission);
    if (idx !== -1) gameState.activeMissions.splice(idx, 1);

    if (mission.specialReward === 'free_recruit' && result.success) {
      result.log.push('成功救出了一名幸存者！可以免费招募。');
      gameState.freeRecruit = true;
    }

    return result;
  },

  generateBattleLog: function(mission, members, battleResult) {
    var log = [];
    var leader = members[0];
    var names = [];
    for (var i = 0; i < members.length; i++) names.push(members[i].name);
    var teamStr = names.join('、');

    log.push(teamStr + '抵达了' + mission.name + '的目标区域。');

    var encounterLines = [
      '前方发现一群丧尸挡住了去路！',
      '突然从暗处冲出大量丧尸！',
      '警报！四周出现了丧尸的身影！',
      '拐角处传来低吼声，丧尸群出现了！'
    ];
    log.push(pick(encounterLines));

    if (battleResult === 'great_victory') {
      log.push(leader.name + '指挥若定，队伍配合默契。');
      if (members.length > 1) {
        log.push(members[1].name + '的攻击精准有力，丧尸纷纷倒下。');
      }
      log.push('战斗结束，大获全胜！所有人毫发无损。');
      log.push('队伍搜集了大量物资满载而归。');
    } else if (battleResult === 'narrow_victory') {
      log.push('战斗异常激烈，' + leader.name + '拼尽全力抵挡。');
      if (members.length > 1) {
        var injured = members[Math.floor(Math.random() * members.length)];
        log.push(injured.name + '在混战中被丧尸抓伤。');
      }
      log.push('经过苦战，终于击退了丧尸群。');
      log.push('虽然有些狼狈，但任务勉强完成了。');
    } else if (battleResult === 'narrow_defeat') {
      log.push('丧尸数量超出预期，' + leader.name + '下令撤退！');
      if (members.length > 1) {
        log.push(members[members.length - 1].name + '为掩护队友受了重伤。');
      }
      log.push('队伍被迫放弃大部分物资，仓皇撤离。');
      log.push('任务失败，只带回了少量物资。');
    } else {
      log.push('丧尸的数量和力量远超想象！');
      log.push(leader.name + '拼死抵抗，但防线迅速崩溃。');
      if (members.length > 1) {
        log.push('多名队员在混乱中受伤，有人可能被感染...');
      }
      log.push('队伍溃败，几乎空手而归。这是一场灾难。');
    }

    return log;
  }
};

module.exports = MissionSystem;

};

__modules["js/data/events.js"] = function(module, exports, require) {
var EconomySystem = require('../systems/economy');
var MemberSystem = require('../systems/member');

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
        got.push(mat + '+' + amt);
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
var BuildingSystem = require('./building');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var SocialSystem = require('./social');
var MissionSystem = require('./mission');
var Events = require('../data/events');
var MissionData = require('../data/missions');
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
    var defenseTotal = BuildingSystem.getDefenseTotal(state);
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
    var foodResult = EconomySystem.consumeFood(state, members.length);
    log.push('');
    if (foodResult.fed) {
      log.push('消耗了' + members.length + '份食物，所有人吃饱了。');
    } else {
      log.push('食物不足！缺少' + foodResult.shortage + '份，所有人士气下降。');
      for (var i = 0; i < members.length; i++) {
        MemberSystem.updateMorale(members[i], -10);
      }
      events.push({ type: 'food_shortage', shortage: foodResult.shortage });
    }

    // 4. Stamina recovery for dormitory residents
    var staminaAmt = BuildingSystem.getStaminaRecovery(state);
    if (staminaAmt > 0) {
      var dormCap = BuildingSystem.getDormCapacity(state);
      var recovered = 0;
      for (var i = 0; i < members.length && recovered < dormCap; i++) {
        if (!members[i].injury && members[i].status !== 'guard') {
          MemberSystem.recoverStamina(members[i], staminaAmt);
          recovered++;
        }
      }
      if (recovered > 0) {
        log.push(recovered + '名成员在宿舍休息，恢复了' + staminaAmt + '点体力。');
      }
    }

    // 5. Heal check for tent patients
    var treatSlots = BuildingSystem.getTreatSlots(state);
    if (treatSlots > 0) {
      var healed = 0;
      for (var i = 0; i < members.length && healed < treatSlots; i++) {
        if (members[i].injury) {
          if (members[i].injury === 'light') {
            MemberSystem.healMember(members[i]);
            log.push(members[i].name + '的轻伤已经痊愈。');
            healed++;
          } else if (members[i].injury === 'heavy') {
            if (!members[i].healProgress) members[i].healProgress = 0;
            members[i].healProgress++;
            if (members[i].healProgress >= 3) {
              MemberSystem.healMember(members[i]);
              members[i].healProgress = 0;
              log.push(members[i].name + '的重伤经过治疗已经痊愈。');
            } else {
              log.push(members[i].name + '的重伤正在恢复中（' + members[i].healProgress + '/3）。');
            }
            healed++;
          } else if (members[i].injury === 'infected') {
            if (!members[i].healProgress) members[i].healProgress = 0;
            members[i].healProgress++;
            if (members[i].healProgress >= 5) {
              MemberSystem.healMember(members[i]);
              members[i].healProgress = 0;
              log.push(members[i].name + '的感染已被治愈！');
            } else {
              log.push(members[i].name + '正在接受感染治疗（' + members[i].healProgress + '/5）。');
            }
            healed++;
          }
        }
      }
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

    // 7. Guard stamina penalty
    for (var i = 0; i < members.length; i++) {
      if (members[i].status === 'guard') {
        MemberSystem.consumeStamina(members[i], 30);
        log.push(members[i].name + '值夜班守卫，消耗30点体力。');
      }
    }

    // 8. Resolve active missions
    var activeMissions = MissionSystem.getActiveMissions(state).slice();
    for (var i = 0; i < activeMissions.length; i++) {
      var activeMission = activeMissions[i];
      var missionName = '未知任务';
      for (var mi = 0; mi < MissionData.length; mi++) {
        if (MissionData[mi].id === activeMission.missionId) {
          missionName = MissionData[mi].name;
          break;
        }
      }
      var missionResult = MissionSystem.resolveMission(state, activeMission);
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
    var panelH = Math.min(800, 100 + msgH + 100); // title + message + buttons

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

    var btnCount = state.buttons.length;
    var btnW = btnCount > 0 ? Math.min(200, (panelW - 40 - (btnCount - 1) * 20) / btnCount) : 0;
    var btnH = 70;
    var btnY = panelY + panelH - btnH - 30;
    var totalBtnW = btnCount * btnW + (btnCount - 1) * 20;
    var btnStartX = panelX + (panelW - totalBtnW) / 2;

    for (var i = 0; i < state.buttons.length; i++) {
      var id = 'dialog_btn_' + i + '_' + Date.now();
      var bx = btnStartX + i * (btnW + 20);
      state.buttonIds.push(id);
      (function(btnDef, btnId) {
        Input.addTouchRegion(btnId, bx, btnY, btnW, btnH, function() {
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
      radius: 12,
      title: state.title,
      titleSize: 30,
      titleColor: Renderer.COLORS.white
    });

    // Render message with multiline support
    if (state.message) {
      var msgLines = state.message.split('\n');
      var lineH = 30;
      var startY = panelY + 100;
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

    var btnW = Math.min(200, (panelW - 40 - (btnCount - 1) * 20) / btnCount);
    var btnH = 70;
    var btnY = panelY + panelH - btnH - 30;
    var totalBtnW = btnCount * btnW + (btnCount - 1) * 20;
    var btnStartX = panelX + (panelW - totalBtnW) / 2;

    for (var i = 0; i < state.buttons.length; i++) {
      var btn = state.buttons[i];
      var bx = btnStartX + i * (btnW + 20);
      var bgColor = btn.color || Renderer.COLORS.bloodRed;
      Renderer.drawRoundRect(bx, btnY, btnW, btnH, 8, bgColor, null);
      Renderer.drawText(btn.text || '', bx + btnW / 2, btnY + btnH / 2, {
        fontSize: 24,
        color: Renderer.COLORS.white,
        align: 'center',
        baseline: 'middle',
        bold: true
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

    var lineHeight = 36;
    var padding = 20;
    var fontSize = 24;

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

        Renderer.drawRoundRect(x, y, w, h, 8, 'rgba(10,10,15,0.92)', Renderer.COLORS.militaryGreen);

        var textX = x + padding;
        var textY = y + padding + fontSize;
        var maxWidth = w - padding * 2;

        var endLine = complete ? lines.length - 1 : currentLine;
        for (var i = 0; i <= endLine && i < lines.length; i++) {
          var displayText;
          if (i < currentLine || complete) {
            displayText = lines[i];
          } else {
            displayText = lines[i].substring(0, currentChar);
          }

          var textColor = (i % 2 === 0) ? Renderer.COLORS.militaryGreen : Renderer.COLORS.amber;

          Renderer.drawText(displayText, textX, textY + i * lineHeight, {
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
            Renderer.drawText('▌', textX + partialText.length * fontSize * 0.55, textY + cursorLine * lineHeight, {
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

__modules["js/ui/ui-manager.js"] = function(module, exports, require) {
var Dialog = require('./dialog');
var TextBox = require('./text-box');

var activeTextBox = null;

var UI = {
  showDialog: function(opts) {
    Dialog.show(opts);
  },

  hideDialog: function() {
    Dialog.hide();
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
  },

  hasOverlay: function() {
    var hasTextBox = activeTextBox && activeTextBox.isVisible();
    return Dialog.isVisible() || hasTextBox;
  },

  clear: function() {
    Dialog.hide();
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
      x: 50,
      y: 400,
      w: 650,
      h: 700,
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
    Renderer.fillRect(0, 0, DW, DH, '#0a0a1a');

    Renderer.drawText('🌙', DW - 100, 60, {
      fontSize: 60, align: 'center'
    });

    for (var i = 0; i < 12; i++) {
      var sx = Math.floor(((i * 137 + 53) % DW));
      var sy = Math.floor(((i * 89 + 31) % 300) + 20);
      Renderer.drawText('✦', sx, sy, {
        fontSize: 12, color: 'rgba(255,255,255,0.3)'
      });
    }
  }

  function renderTitle() {
    var title = '【第' + (result.nightDay || state.day) + '天 夜间报告】';
    Renderer.drawPanel(30, 300, DW - 60, 80, {
      bg: 'rgba(10, 10, 30, 0.8)',
      border: COLORS.bloodRed,
      title: title,
      titleSize: 32,
      titleColor: COLORS.bloodRed
    });
  }

  function renderContinueButton() {
    var btnX = DW / 2 - 150;
    var btnY = DH - 160;
    var btnW = 300;
    var btnH = 80;

    Renderer.drawRoundRect(btnX, btnY, btnW, btnH, 16, COLORS.militaryGreen, COLORS.amber);
    Renderer.drawText('☀️ 天亮了，继续', btnX + btnW / 2, btnY + btnH / 2, {
      fontSize: 28, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
  }

  function registerContinueButton() {
    var btnX = DW / 2 - 150;
    var btnY = DH - 160;
    var btnW = 300;
    var btnH = 80;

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

var RATES = { N: 0.60, R: 0.25, SR: 0.12, SSR: 0.03 };
var RARITY_ORDER = ['N', 'R', 'SR', 'SSR'];
var SINGLE_COST = 10;
var TEN_PULL_COST = 90;
var SR_PITY = 5;
var SSR_PITY = 10;

function getCharsByRarity(rarity) {
  var result = [];
  for (var i = 0; i < Characters.length; i++) {
    if (Characters[i].rarity === rarity) result.push(Characters[i]);
  }
  return result;
}

function getAvailableRarities(gameState) {
  var radioLevel = (gameState.buildings && gameState.buildings.radio) || 1;
  if (radioLevel >= 3) return ['N', 'R', 'SR', 'SSR'];
  if (radioLevel === 2) return ['N', 'R', 'SR'];
  return ['N', 'R'];
}

function initGachaState(gameState) {
  if (!gameState.gacha) {
    gameState.gacha = { totalPulls: 0, srPity: 0, ssrPity: 0, lastFreePullDay: 0 };
  }
  if (!gameState.members) gameState.members = [];
  if (!gameState.fragments) gameState.fragments = {};
}

function rollRarity(gameState) {
  var available = getAvailableRarities(gameState);
  var gacha = gameState.gacha;

  if (gacha.ssrPity >= SSR_PITY - 1 && available.indexOf('SSR') !== -1) return 'SSR';
  if (gacha.srPity >= SR_PITY - 1 && available.indexOf('SR') !== -1) return 'SR';

  var rand = Math.random();
  var cumulative = 0;

  for (var i = RARITY_ORDER.length - 1; i >= 0; i--) {
    var r = RARITY_ORDER[i];
    if (available.indexOf(r) === -1) continue;
    cumulative += RATES[r];
    if (rand < cumulative) return r;
  }
  return available[0];
}

function doPull(gameState) {
  var gacha = gameState.gacha;
  var rarity = rollRarity(gameState);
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
    var fragCount = { N: 5, R: 10, SR: 30, SSR: 80 };
    gameState.fragments[char.id] = (gameState.fragments[char.id] || 0) + (fragCount[rarity] || 5);
    return { duplicate: true, charId: char.id, name: char.name, rarity: rarity, fragments: fragCount[rarity] };
  }

  var member = MemberSystem.createMember(char.id);
  gameState.members.push(member);
  return member;
}

var GachaSystem = {
  canPull: function (gameState, count) {
    initGachaState(gameState);
    var cost = count === 10 ? TEN_PULL_COST : SINGLE_COST * count;
    return (gameState.gems || 0) >= cost;
  },

  pull: function (gameState, count) {
    initGachaState(gameState);
    var cost = count === 10 ? TEN_PULL_COST : SINGLE_COST * count;
    if (!EconomySystem.spendGems(gameState, cost)) return null;

    var results = [];
    for (var i = 0; i < count; i++) {
      results.push(doPull(gameState));
    }
    return results;
  },

  getPoolInfo: function (gameState) {
    initGachaState(gameState);
    var available = getAvailableRarities(gameState);
    var rates = {};
    for (var i = 0; i < available.length; i++) {
      rates[available[i]] = RATES[available[i]];
    }
    return {
      rates: rates,
      availableRarities: available,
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
    var radioLevel = (gameState.buildings && gameState.buildings.radio) || 1;
    if (radioLevel < 3) return false;
    return gameState.gacha.lastFreePullDay !== (gameState.day || 1);
  },

  useFreePull: function (gameState) {
    if (!this.hasFreePull(gameState)) return null;
    gameState.gacha.lastFreePullDay = gameState.day || 1;
    return doPull(gameState);
  }
};

module.exports = GachaSystem;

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

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;

// Building definitions
var BUILDING_DEFS = [
  { key: 'tent',      emoji: '⛺', name: '帐篷' },
  { key: 'dormitory', emoji: '🏠', name: '宿舍' },
  { key: 'command',   emoji: '🏢', name: '指挥所' },
  { key: 'radio',     emoji: '📡', name: '电台' },
  { key: 'tower',     emoji: '🗼', name: '哨塔' },
  { key: 'canteen',   emoji: '🍳', name: '食堂' },
  { key: 'workshop',  emoji: '🔨', name: '工坊' },
  { key: 'wall',      emoji: '🧱', name: '围墙' },
];

// Layout constants
var STATUS_BAR_Y = 15;
var STATUS_BAR_H = 70;

var GRID_TOP = 100;
var GRID_BOTTOM = 900;
var GRID_COLS = 2;
var GRID_ROWS = 4;
var GRID_PAD_X = 30;
var GRID_PAD_Y = 20;
var GRID_GAP_X = 20;
var GRID_GAP_Y = 16;

var NAV_Y = 1180;
var NAV_H = 100;
var NAV_PAD_X = 30;
var NAV_GAP = 20;

var NAV_BUTTONS = [
  { id: 'nav_team',    label: '👥小队' },
  { id: 'nav_bag',     label: '📦背包' },
  { id: 'nav_save',    label: '💾存档' },
  { id: 'nav_endday',  label: '🌙结束一天' },
];

var SPECIALTY_NAMES = {
  warrior: '战斗', doctor: '医疗', artisan: '工匠',
  scout: '侦察', chef: '烹饪', leader: '领导',
  shooter: '射击', lucky: '幸运'
};

var RARITY_BG = {
  N: '#555555', R: '#2A5EA8', SR: '#6E3B9E', SSR: '#C77E0A'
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
    renderBuildingGrid();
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
    Renderer.fillRect(0, 0, DW, Renderer.designHeight, COLORS.bgDark);
  }

   function renderStatusBar() {
    Renderer.fillRect(0, 0, DW, STATUS_BAR_Y + STATUS_BAR_H, COLORS.bgDeep);

    // Left: day + time of day
    var dayText = '第' + state.day + '天';
    Renderer.drawText(dayText, 24, STATUS_BAR_Y + 10, {
      fontSize: 32, color: COLORS.white, bold: true,
    });
    Renderer.drawText('☀️白天', 24, STATUS_BAR_Y + 48, {
      fontSize: 22, color: COLORS.amber,
    });

    // Center-right: money and gems
    var moneyText = '💰' + state.money;
    var gemText = '💎' + state.gems;
    Renderer.drawText(gemText, DW - 90, STATUS_BAR_Y + 10, {
      fontSize: 26, color: COLORS.grayLight, align: 'right',
    });
    Renderer.drawText(moneyText, DW - 90, STATUS_BAR_Y + 46, {
      fontSize: 26, color: COLORS.amber, align: 'right',
    });

    // Settings button (top-right)
    Renderer.drawRoundRect(DW - 72, STATUS_BAR_Y + 10, 56, 56, 8, 'rgba(255,255,255,0.1)', COLORS.grayMid);
    Renderer.drawText('⚙️', DW - 44, STATUS_BAR_Y + 38, {
      fontSize: 28, align: 'center', baseline: 'middle',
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

      // Slot background
      var bgColor = locked ? 'rgba(30, 30, 50, 0.7)' : COLORS.panelBg;
      var borderColor = locked ? COLORS.grayDark : COLORS.panelBorder;
      Renderer.drawRoundRect(r.x, r.y, r.w, r.h, 14, bgColor, borderColor);

      var cx = r.x + r.w / 2;

      if (locked) {
        // Locked state
        Renderer.drawText('🔒', cx, r.y + r.h * 0.25, {
          fontSize: 40, color: COLORS.grayMid, align: 'center',
        });
        Renderer.drawText(def.name, cx, r.y + r.h * 0.55, {
          fontSize: 24, color: COLORS.grayMid, align: 'center',
        });
        Renderer.drawText('未解锁', cx, r.y + r.h * 0.78, {
          fontSize: 20, color: COLORS.grayDark, align: 'center',
        });
      } else {
        // Unlocked state
        Renderer.drawText(def.emoji, cx, r.y + r.h * 0.18, {
          fontSize: 44, align: 'center',
        });
        Renderer.drawText(def.name, cx, r.y + r.h * 0.55, {
          fontSize: 26, color: COLORS.white, align: 'center', bold: true,
        });
        Renderer.drawText('Lv.' + level, cx, r.y + r.h * 0.78, {
          fontSize: 20, color: COLORS.amber, align: 'center',
        });
      }
    }
  }

  function renderNavBar() {
    // Nav background strip
    Renderer.fillRect(0, NAV_Y - 12, DW, NAV_H + 24, COLORS.bgDeep);

    for (var i = 0; i < NAV_BUTTONS.length; i++) {
      var btn = NAV_BUTTONS[i];
      var r = getNavRect(i);
      Renderer.drawRoundRect(r.x, r.y, r.w, r.h, 12, COLORS.panelBg, COLORS.panelBorder);
      Renderer.drawText(btn.label, r.x + r.w / 2, r.y + r.h / 2, {
        fontSize: 28, color: COLORS.white, align: 'center', baseline: 'middle', bold: true,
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
          title: data.emoji + ' 建造' + data.name,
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
          title: '🔒 ' + data.name,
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
      var patients = (building.patients || []).length;
      lines.push('治疗中: ' + patients + ' / ' + (levelData.treatSlots || 1));
    } else if (key === 'command') {
      var active = (state.activeMissions || []).length;
      var slots = levelData.missionSlots || 1;
      lines.push('进行中: ' + active + ' / ' + slots);
      buttons.push({ text: '派遣', callback: function () { handleMissionDispatch(); } });
    } else if (key === 'radio') {
      buttons.push({ text: '招募(10💎)', callback: function () { handleGachaPull(); } });
    } else if (key === 'canteen') {
      lines.push('存粮: ' + (building.food || 0));
    } else if (key === 'tower') {
      var guards = (building.guards || []).length;
      lines.push('守卫: ' + guards + '人');
    }

    // Upgrade button
    if (level < 4 && BuildingSystem.canUpgrade(state, key)) {
      var nextCost = data.levels[level + 1].cost;
      buttons.push({ text: '升级(' + formatCost(nextCost) + ')', callback: function () {
        BuildingSystem.upgrade(state, key);
        Storage.save(state);
      }});
    }

    buttons.push({ text: '关闭' });

    UI.showDialog({
      title: data.emoji + ' ' + data.name + ' Lv.' + level,
      message: lines.join('\n'),
      buttons: buttons
    });
  }

  function handleMissionDispatch() {
    var missions = MissionSystem.getAvailableMissions(state);
    if (!missions || missions.length === 0) {
      UI.showDialog({ title: '📋 派遣', message: '当前没有可用任务', buttons: [{ text: '确定' }] });
      return;
    }
    // Show mission list for selection
    showMissionSelect(missions);
  }

  function showMissionSelect(missions) {
    var lines = [];
    var buttons = [];
    var maxShow = Math.min(missions.length, 3);
    for (var i = 0; i < maxShow; i++) {
      var m = missions[i];
      lines.push((i + 1) + '. ' + m.name + ' (难度:' + m.difficulty + ')');
      lines.push('   ' + m.desc);
    }
    for (var i = 0; i < maxShow; i++) {
      (function(mission) {
        buttons.push({ text: mission.name, callback: function() {
          showMemberSelect(mission, []);
        }});
      })(missions[i]);
    }
    buttons.push({ text: '取消' });
    UI.showDialog({ title: '📋 选择任务', message: lines.join('\n'), buttons: buttons });
  }

  function showMemberSelect(mission, selectedIds) {
    var idleMembers = [];
    for (var i = 0; i < state.members.length; i++) {
      var m = state.members[i];
      var isIdle = !m.status || m.status === 'idle';
      var isAvail = MemberSystem.isAvailable(m);
      if (isIdle && isAvail && selectedIds.indexOf(m.id) === -1) {
        idleMembers.push(m);
      }
    }
    if (idleMembers.length === 0 && selectedIds.length === 0) {
      UI.showDialog({ title: '📋 派遣', message: '没有空闲的队员可派遣', buttons: [{ text: '确定' }] });
      return;
    }

    var lines = ['任务: ' + mission.name, '难度: ' + mission.difficulty, ''];
    if (selectedIds.length > 0) {
      var names = [];
      for (var i = 0; i < selectedIds.length; i++) {
        for (var j = 0; j < state.members.length; j++) {
          if (state.members[j].id === selectedIds[i]) {
            names.push(state.members[j].name);
            break;
          }
        }
      }
      lines.push('已选: ' + names.join('、'));
      lines.push('');
    }
    lines.push('选择队员:');

    var buttons = [];
    var maxShow = Math.min(idleMembers.length, 3);
    for (var i = 0; i < maxShow; i++) {
      (function(member) {
        var cp = MemberSystem.getCombatPower(member);
        buttons.push({
          text: member.name + '(' + cp + ')',
          callback: function() {
            var newSelected = selectedIds.slice();
            newSelected.push(member.id);
            if (newSelected.length < 4 && idleMembers.length > 1) {
              showMemberConfirm(mission, newSelected);
            } else {
              doDispatch(mission, newSelected);
            }
          }
        });
      })(idleMembers[i]);
    }
    buttons.push({ text: '取消' });
    UI.showDialog({ title: '📋 选择队员', message: lines.join('\n'), buttons: buttons });
  }

  function showMemberConfirm(mission, selectedIds) {
    var names = [];
    var totalPower = 0;
    for (var i = 0; i < selectedIds.length; i++) {
      for (var j = 0; j < state.members.length; j++) {
        if (state.members[j].id === selectedIds[i]) {
          names.push(state.members[j].name);
          totalPower += MemberSystem.getCombatPower(state.members[j]);
          break;
        }
      }
    }
    var lines = [
      '任务: ' + mission.name,
      '队伍: ' + names.join('、'),
      '总战力: ' + totalPower,
      '',
      '继续添加队员还是出发？'
    ];
    UI.showDialog({
      title: '📋 确认派遣',
      message: lines.join('\n'),
      buttons: [
        { text: '出发', callback: function() { doDispatch(mission, selectedIds); } },
        { text: '加人', callback: function() { showMemberSelect(mission, selectedIds); } },
        { text: '取消' }
      ]
    });
  }

  function doDispatch(mission, memberIds) {
    var result = MissionSystem.dispatch(state, mission.id, memberIds);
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
        title: '📋 派遣成功',
        message: names.join('、') + ' 已出发执行\n' + mission.name + '！',
        buttons: [{ text: '确定' }]
      });
    } else {
      UI.showDialog({
        title: '📋 派遣失败',
        message: result ? result.reason : '未知错误',
        buttons: [{ text: '确定' }]
      });
    }
  }

  function handleGachaPull() {
    if (state.gems < 10) {
      UI.showDialog({ title: '📡 电台', message: '宝石不足(需要10💎)', buttons: [{ text: '确定' }] });
      return;
    }
    var results = GachaSystem.pull(state, 1);
    if (!results || results.length === 0) {
      UI.showDialog({ title: '📡 电台', message: '招募失败', buttons: [{ text: '确定' }] });
      return;
    }
    var result = results[0];
    Storage.save(state);
    showGachaReveal(result);
  }

  function findCharacterById(charId) {
    if (!charId) return null;
    for (var i = 0; i < Characters.length; i++) {
      if (Characters[i].id === charId) return Characters[i];
    }
    return null;
  }

  function showGachaReveal(result) {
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
      fragments: result.fragments || 0,
      charId: charId
    };

    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, function() {});
    Input.addTouchRegion('dialog_btn_gacha_ok', DW / 2 - 80, Renderer.designHeight - 220, 160, 64, function() {
      if (!gachaRevealState || gachaRevealState.phase !== 'reveal') return;
      closeGachaOverlay();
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
        Renderer.drawText('重复角色：转化碎片 +' + gachaRevealState.fragments, cx, statY + 136, {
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
      Renderer.drawText('收下', cx, Renderer.designHeight - 188, {
        fontSize: 30, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
    };

    gachaOverlayActive = true;
  }

  function formatCost(cost) {
    var COST_NAMES = {
      wood: '木材', steel: '钢铁', cloth: '布料',
      food: '食物', medkit: '医疗包', electronics: '电子元件'
    };
    var parts = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var label = COST_NAMES[keys[i]] || keys[i];
      parts.push(label + '×' + cost[keys[i]]);
    }
    return parts.join(' ');
  }

  function handleTeam() {
    var members = state.members || [];
    if (members.length === 0) {
      UI.showDialog({ title: '👥 小队', message: '当前没有队员。', buttons: [{ text: '确定' }] });
      return;
    }
    showTeamCards(members, 0);
  }

  function showTeamCards(members, page) {
    var CARDS_PER_PAGE = 5;
    var totalPages = Math.ceil(members.length / CARDS_PER_PAGE);
    if (page < 0) page = 0;
    if (page >= totalPages) page = totalPages - 1;

    var STATUS_NAMES = {
      idle: '空闲', mission: '任务中', guard: '守卫中',
      injured: '受伤', growing: '成长中', resting: '休息中'
    };
    var INJURY_NAMES = { light: '轻伤', heavy: '重伤', infected: '感染' };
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
      Renderer.drawText('小队（' + members.length + '人）',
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
        var sText = STATUS_NAMES[normalizedStatus] || normalizedStatus || '空闲';
        if (hasInjury) sText += '（' + (INJURY_NAMES[m.injury] || m.injury) + '）';
        var sColor = normalizedStatus === 'idle' ? '#4CAF50' : (hasInjury ? '#F44336' : '#FFC107');
        Renderer.drawText('状态:' + sText + '  体力:' + Math.floor(m.stamina || 0) + '/100  士气:' + Math.floor(m.morale || 0) + '/100', ix, cy + 14 + rowH, {
          fontSize: 17, color: sColor
        });

        // Row 3: Combat stats
        var es = MemberSystem.getEffectiveStats(m);
        var cp = MemberSystem.getCombatPower(m);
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
      food: '🍖食物', medkit: '💊医疗包', electronics: '📱电子元件'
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
    if (lines.length === 2 && keys.length === 0) {
      lines.push('背包空空如也...');
    }
    UI.showDialog({ title: '📦 背包', message: lines.join('\n'), buttons: [{ text: '确定' }] });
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
      title: '🌙 结束一天',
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
    Input.addTouchRegion('btn_settings', DW - 72, STATUS_BAR_Y + 10, 56, 56, function () {
      if (UI.hasOverlay() || teamOverlayActive) return;
      handleSettings();
    });
  }

  function handleSettings() {
    UI.showDialog({
      title: '⚙️ 设置',
      message: '',
      buttons: [
        { text: '返回主菜单', callback: function () {
          UI.showDialog({
            title: '⚠️ 确认',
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
            UI.showDialog({ title: '⚙️ 读档', message: '没有找到存档', buttons: [{ text: '确定' }] });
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
      var btnW = 360;
      var btnH = 80;
      var btnX = (DW - btnW) / 2;
      var startY = hasSave ? 700 : 780;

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

      Input.addTouchRegion('btn_new', btnX, startY + (hasSave ? 100 : 0), btnW, btnH, function () {
        var gameState = Storage.getDefaultState();
        var CampScene = require('./scenes/camp-scene');
        GameLoop.replaceScene(CampScene.create(gameState));
      });

      if (hasSave) {
        Input.addTouchRegion('btn_delete', btnX, startY + 200, btnW, btnH, function () {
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
      Renderer.fillRect(0, 0, DW, DH, COLORS.bgDark);
      Renderer.fillRect(0, 0, DW, 4, COLORS.bloodRed);

      Renderer.drawText('守夜人：黎明之前', DW / 2, 330, {
        fontSize: 60, color: COLORS.bloodRed, align: 'center', bold: true,
      });
      Renderer.drawText('末日生存营地经营', DW / 2, 430, {
        fontSize: 28, color: COLORS.grayLight, align: 'center',
      });

      var btnW = 360;
      var btnH = 80;
      var btnX = (DW - btnW) / 2;
      var startY = hasSave ? 700 : 780;

      if (hasSave) {
        Renderer.drawRoundRect(btnX, startY, btnW, btnH, 12, COLORS.bloodRed, null);
        Renderer.drawText('继续游戏', DW / 2, startY + btnH / 2, {
          fontSize: 34, color: COLORS.white, align: 'center', baseline: 'middle', bold: true,
        });

        var count = 0;
        for (var i = 0; i < slotSummaries.length; i++) {
          if (slotSummaries[i].hasSave) count++;
        }
        Renderer.drawText('已有存档：' + count + '/' + Storage.maxSaveSlots + ' 个档位', DW / 2, startY - 20, {
          fontSize: 20, color: COLORS.grayMid, align: 'center',
        });
      }

      var newY = startY + (hasSave ? 100 : 0);
      Renderer.drawRoundRect(btnX, newY, btnW, btnH, 12,
        hasSave ? null : COLORS.bloodRed,
        hasSave ? COLORS.amber : null);
      Renderer.drawText('开始新游戏', DW / 2, newY + btnH / 2, {
        fontSize: 34, color: hasSave ? COLORS.amber : COLORS.white, align: 'center', baseline: 'middle', bold: true,
      });

      if (hasSave) {
        var delY = startY + 200;
        Renderer.drawRoundRect(btnX, delY, btnW, btnH, 12, null, COLORS.grayMid);
        Renderer.drawText('删除存档', DW / 2, delY + btnH / 2, {
          fontSize: 30, color: COLORS.grayMid, align: 'center', baseline: 'middle',
        });
      }

      Renderer.drawText('v0.1.0', DW / 2, DH - 60, {
        fontSize: 20, color: COLORS.grayMid, align: 'center',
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