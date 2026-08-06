/**
 * TapTap Mini-Game API Browser Shim
 * Emulates the tap.* APIs so the game can run in Chrome for local testing.
 */
(function () {
  'use strict';

  // --- GameGlobal ---
  window.GameGlobal = window;
  GameGlobal.GameGlobal = GameGlobal;

  // --- Main canvas (first call returns on-screen, subsequent calls return off-screen) ---
  var mainCanvas = null;

  function createMainCanvas() {
    var canvas = document.createElement('canvas');
    var portraitRatio = window.innerHeight / Math.max(1, window.innerWidth);
    var isPhoneViewport = window.innerHeight > window.innerWidth &&
      (window.innerWidth <= 600 || portraitRatio >= 1.9);
    var isMobile = /Mobi|Android/i.test(navigator.userAgent) || isPhoneViewport;
    var w, h;

    if (isMobile) {
      w = window.innerWidth;
      h = window.innerHeight;
    } else {
      // Portrait 9:16 ratio, constrained to viewport height
      h = window.innerHeight;
      w = Math.floor(h * 9 / 16);
      if (w > window.innerWidth) {
        w = window.innerWidth;
        h = Math.floor(w * 16 / 9);
      }
    }

    canvas.width = w * window.devicePixelRatio;
    canvas.height = h * window.devicePixelRatio;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    document.body.appendChild(canvas);
    return canvas;
  }

  // --- Touch event helpers ---
  function wrapTouches(touchList, canvas) {
    var out = [];
    var rect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0 };
    for (var i = 0; i < touchList.length; i++) {
      var t = touchList[i];
      out.push({ clientX: t.clientX - rect.left, clientY: t.clientY - rect.top, identifier: t.identifier });
    }
    return out;
  }

  function makeMousePayload(e, canvas, includeTouches) {
    var rect = canvas.getBoundingClientRect();
    var touch = { clientX: e.clientX - rect.left, clientY: e.clientY - rect.top, identifier: 0 };
    return {
      touches: includeTouches ? [touch] : [],
      changedTouches: [touch],
      timeStamp: e.timeStamp,
    };
  }

  function makeTouchHandler(eventName) {
    var callbacks = [];
    var _canvas = null;
    return {
      register: function (cb) { callbacks.push(cb); },
      attach: function (canvas) {
        _canvas = canvas;
        canvas.addEventListener(eventName, function (e) {
          e.preventDefault();
          var payload = {
            touches: wrapTouches(e.touches, _canvas),
            changedTouches: wrapTouches(e.changedTouches, _canvas),
            timeStamp: e.timeStamp,
          };
          for (var i = 0; i < callbacks.length; i++) callbacks[i](payload);
        }, { passive: false });
      },
      fire: function (payload) {
        for (var i = 0; i < callbacks.length; i++) callbacks[i](payload);
      },
      getCanvas: function () { return _canvas; },
    };
  }

  var touchHandlers = {
    touchstart: makeTouchHandler('touchstart'),
    touchmove: makeTouchHandler('touchmove'),
    touchend: makeTouchHandler('touchend'),
    touchcancel: makeTouchHandler('touchcancel'),
  };

  // --- InnerAudioContext ---
  function InnerAudioContext() {
    var self = this;
    var audio = new Audio();
    var endedCbs = [];
    var errorCbs = [];

    Object.defineProperty(this, 'src', {
      get: function () { return audio.src; },
      set: function (v) { audio.src = v; },
    });
    Object.defineProperty(this, 'loop', {
      get: function () { return audio.loop; },
      set: function (v) { audio.loop = v; },
    });
    Object.defineProperty(this, 'volume', {
      get: function () { return audio.volume; },
      set: function (v) { audio.volume = v; },
    });
    Object.defineProperty(this, 'autoplay', {
      get: function () { return audio.autoplay; },
      set: function (v) { audio.autoplay = v; },
    });

    this.play = function () { audio.play().catch(function () {}); };
    this.pause = function () { audio.pause(); };
    this.stop = function () { audio.pause(); audio.currentTime = 0; };
    this.seek = function (pos) { audio.currentTime = pos; };
    this.destroy = function () { audio.pause(); audio.src = ''; };

    this.onEnded = function (cb) { endedCbs.push(cb); };
    this.offEnded = function (cb) {
      var idx = endedCbs.indexOf(cb);
      if (idx !== -1) endedCbs.splice(idx, 1);
    };
    this.onError = function (cb) { errorCbs.push(cb); };

    audio.addEventListener('ended', function () {
      for (var i = 0; i < endedCbs.length; i++) endedCbs[i]();
    });
    audio.addEventListener('error', function (e) {
      for (var i = 0; i < errorCbs.length; i++) errorCbs[i](e);
    });
  }

  // --- Rewarded Video Ad mock ---
  function MockRewardedVideoAd() {
    var loadCbs = [];
    var errorCbs = [];
    var closeCbs = [];

    this.load = function () {
      setTimeout(function () {
        for (var i = 0; i < loadCbs.length; i++) loadCbs[i]();
      }, 0);
      return Promise.resolve();
    };
    this.show = function () {
      setTimeout(function () {
        for (var i = 0; i < closeCbs.length; i++) closeCbs[i]({ isEnded: true });
      }, 0);
      return Promise.resolve({ isEnded: true });
    };
    this.onLoad = function (cb) { loadCbs.push(cb); };
    this.onError = function (cb) { errorCbs.push(cb); };
    this.onClose = function (cb) { closeCbs.push(cb); };
    this.offClose = function (cb) {
      var idx = closeCbs.indexOf(cb);
      if (idx !== -1) closeCbs.splice(idx, 1);
    };
    this.destroy = function () { loadCbs = []; errorCbs = []; closeCbs = []; };
  }

  // --- tap namespace ---
  window.tap = {
    __isBrowserShim: true,
    createCanvas: function () {
      if (!mainCanvas) {
        mainCanvas = createMainCanvas();
        // Attach touch listeners
        for (var key in touchHandlers) touchHandlers[key].attach(mainCanvas);
        // Mouse events for desktop browsers
        mainCanvas.addEventListener('mousedown', function (e) {
          touchHandlers.touchstart.fire(makeMousePayload(e, mainCanvas, true));
        });
        mainCanvas.addEventListener('mouseup', function (e) {
          touchHandlers.touchend.fire(makeMousePayload(e, mainCanvas, false));
        });
        mainCanvas.addEventListener('mousemove', function (e) {
          if (e.buttons) {
            touchHandlers.touchmove.fire(makeMousePayload(e, mainCanvas, true));
          }
        });
        return mainCanvas;
      }
      return document.createElement('canvas');
    },

    onTouchStart: function (cb) { touchHandlers.touchstart.register(cb); },
    onTouchMove: function (cb) { touchHandlers.touchmove.register(cb); },
    onTouchEnd: function (cb) { touchHandlers.touchend.register(cb); },
    onTouchCancel: function (cb) { touchHandlers.touchcancel.register(cb); },

    getSystemInfoSync: function () {
      var c = mainCanvas || { width: window.innerWidth, height: window.innerHeight };
      return {
        screenWidth: parseInt(c.style.width) || c.width,
        screenHeight: parseInt(c.style.height) || c.height,
        pixelRatio: window.devicePixelRatio || 1,
      };
    },

    setStorageSync: function (key, data) {
      try { localStorage.setItem(key, typeof data === 'string' ? data : JSON.stringify(data)); }
      catch (e) { console.warn('[tap-adapter] setStorageSync failed:', e); }
    },
    getStorageSync: function (key) {
      try { return localStorage.getItem(key) || ''; }
      catch (e) { return ''; }
    },
    removeStorageSync: function (key) {
      try { localStorage.removeItem(key); } catch (e) {}
    },

    createImage: function () { return new Image(); },

    createInnerAudioContext: function () { return new InnerAudioContext(); },

    createRewardedVideoAd: function (opts) { return new MockRewardedVideoAd(); },
  };

  // --- Ensure raf/timers are on GameGlobal (they already are on window) ---
  GameGlobal.requestAnimationFrame = window.requestAnimationFrame.bind(window);
  GameGlobal.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
  GameGlobal.setTimeout = window.setTimeout.bind(window);
  GameGlobal.setInterval = window.setInterval.bind(window);
  GameGlobal.clearTimeout = window.clearTimeout.bind(window);
  GameGlobal.clearInterval = window.clearInterval.bind(window);
})();
