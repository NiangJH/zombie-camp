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
