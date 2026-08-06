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
