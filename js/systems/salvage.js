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
      return { success: false, reason: '食物不足，需要1份行动口粮' };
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

  getRules: function () {
    return { maxDailyRuns: MAX_DAILY_RUNS, foodCost: FOOD_COST, staminaCost: STAMINA_COST };
  }
};

module.exports = SalvageSystem;
