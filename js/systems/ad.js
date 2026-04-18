var AD_UNIT_ID = 'zombie_camp_reward_01';

var AD_TYPES = {
  extra_pull:        { limit: 3,  label: '额外抽卡' },
  double_reward:     { limit: 5,  label: '双倍奖励' },
  stamina_recover:   { limit: 3,  label: '恢复体力' },
  merchant_discount: { limit: 1,  label: '商人折扣' },
  heal_speed:        { limit: 2,  label: '加速治疗' },
  free_gems:         { limit: 5,  label: '免费钻石' }
};

var rewardedAd = null;

var AdSystem = {
  init: function () {
    try {
      rewardedAd = tap.createRewardedVideoAd({ adUnitId: AD_UNIT_ID });
      rewardedAd.load();
      rewardedAd.onLoad(function () {
        console.log('[Ad] Rewarded video loaded');
      });
      rewardedAd.onError(function (err) {
        console.error('[Ad] Load error:', err);
      });
    } catch (e) {
      console.error('[Ad] Init failed:', e);
    }
  },

  showRewardedAd: function (callback) {
    if (!rewardedAd) {
      if (callback) callback(false);
      return;
    }

    var handled = false;
    function onClose(res) {
      if (handled) return;
      handled = true;
      rewardedAd.offClose(onClose);
      var success = res && res.isEnded;
      if (callback) callback(success);
      rewardedAd.load();
    }

    rewardedAd.onClose(onClose);

    rewardedAd.show().catch(function () {
      rewardedAd.load();
      rewardedAd.show().catch(function () {
        handled = true;
        rewardedAd.offClose(onClose);
        if (callback) callback(false);
      });
    });
  },

  canShowAd: function (type, gameState) {
    var def = AD_TYPES[type];
    if (!def) return false;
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
    var used = (gameState.adCounts && gameState.adCounts[type]) || 0;
    return Math.max(0, def.limit - used);
  },

  getAdTypes: function (gameState) {
    this._resetIfNewDay(gameState);
    var result = [];
    var counts = gameState.adCounts || {};
    var keys = Object.keys(AD_TYPES);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var def = AD_TYPES[key];
      result.push({
        type: key,
        label: def.label,
        limit: def.limit,
        used: counts[key] || 0,
        remaining: def.limit - (counts[key] || 0)
      });
    }
    return result;
  },

  _resetIfNewDay: function (gameState) {
    if (!gameState.adCounts) {
      gameState.adCounts = { lastResetDay: gameState.day || 1 };
      return;
    }
    var currentDay = gameState.day || 1;
    if (gameState.adCounts.lastResetDay !== currentDay) {
      var keys = Object.keys(AD_TYPES);
      for (var i = 0; i < keys.length; i++) {
        gameState.adCounts[keys[i]] = 0;
      }
      gameState.adCounts.lastResetDay = currentDay;
    }
  }
};

module.exports = AdSystem;
