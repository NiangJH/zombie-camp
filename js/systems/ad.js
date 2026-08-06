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
