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
