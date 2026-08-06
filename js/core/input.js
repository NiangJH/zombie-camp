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
