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
