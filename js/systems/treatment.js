var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');

var REQUIRED_PROGRESS = { light: 1, heavy: 3, infected: 5 };
var INJURY_PRIORITY = { light: 1, heavy: 2, infected: 3 };
var MEDICINE_RECIPES = [
  {
    id: 'bandage', name: '简易绷带', level: 1, amount: 2,
    cost: { cloth: 2 }, desc: '处理轻伤，少量推进重伤治疗'
  },
  {
    id: 'herbalMedicine', name: '药草敷剂', level: 1, amount: 1,
    cost: { herb: 3, cloth: 1 }, desc: '稳定重伤并恢复较多生命'
  },
  {
    id: 'medkit', name: '医疗包', level: 2, amount: 1,
    cost: { bandage: 2, herb: 2 }, desc: '显著推进伤病治疗，帐篷Lv.2解锁'
  }
];
var MEDICINE_EFFECTS = {
  bandage: { name: '简易绷带', progress: 1, healthPercent: 0.12, injuries: ['light', 'heavy'] },
  herbalMedicine: { name: '药草敷剂', progress: 1.5, healthPercent: 0.22, injuries: ['light', 'heavy'] },
  medkit: { name: '医疗包', progress: 2.5, healthPercent: 0.35, injuries: ['light', 'heavy', 'infected'] }
};

function getBuilding(gameState) {
  if (!gameState.buildings) gameState.buildings = {};
  if (!gameState.buildings.tent) gameState.buildings.tent = { level: 0, patients: [] };
  if (!gameState.buildings.tent.patients) gameState.buildings.tent.patients = [];
  return gameState.buildings.tent;
}

function getMember(gameState, memberId) {
  var members = gameState.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId || members[i].charId === memberId) return members[i];
  }
  return null;
}

function getHealSpeedBonus(gameState) {
  var members = gameState.members || [];
  var best = 0;
  for (var i = 0; i < members.length; i++) {
    if (members[i].status === 'mission') continue;
    best = Math.max(best, MemberSystem.getTraitEffect(members[i], 'healSpeedPercent'));
  }
  return best;
}

var TreatmentSystem = {
  getMedicineRecipes: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    var tier = data ? data.medicineTier || 0 : 0;
    var inventory = gameState.inventory || {};
    var result = [];
    for (var i = 0; i < MEDICINE_RECIPES.length; i++) {
      var recipe = MEDICINE_RECIPES[i];
      result.push({
        recipe: recipe,
        unlocked: tier >= recipe.level,
        canCraft: tier >= recipe.level && EconomySystem.hasMaterials(gameState, recipe.cost),
        stock: inventory[recipe.id] || 0
      });
    }
    return result;
  },

  craftMedicine: function (gameState, recipeId) {
    var recipes = this.getMedicineRecipes(gameState);
    for (var i = 0; i < recipes.length; i++) {
      var entry = recipes[i];
      if (entry.recipe.id !== recipeId) continue;
      if (!entry.unlocked) {
        return { success: false, reason: '医疗帐篷达到Lv.' + entry.recipe.level + '后解锁' };
      }
      if (!entry.canCraft) return { success: false, reason: '制作材料不足' };
      EconomySystem.spendMaterials(gameState, entry.recipe.cost);
      EconomySystem.addMaterial(gameState, entry.recipe.id, entry.recipe.amount);
      return {
        success: true,
        recipe: entry.recipe,
        name: entry.recipe.name,
        amount: entry.recipe.amount,
        stock: gameState.inventory[entry.recipe.id]
      };
    }
    return { success: false, reason: '未知药品配方' };
  },

  getMedicineOptions: function (gameState, memberId) {
    var member = getMember(gameState, memberId);
    var inventory = gameState.inventory || {};
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    var result = [];
    var ids = Object.keys(MEDICINE_EFFECTS);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var effect = MEDICINE_EFFECTS[id];
      var stock = inventory[id] || 0;
      var reason = '';
      if (!member || !member.injury) reason = '该成员无需治疗';
      else if (effect.injuries.indexOf(member.injury) === -1) reason = effect.name + '不适用于当前伤势';
      else if (member.injury === 'infected' && (!data || !data.canTreatInfection)) reason = '帐篷Lv.3后才能治疗感染';
      else if (stock <= 0) reason = '库存不足，请先制作或收集';
      result.push({ id: id, effect: effect, stock: stock, usable: !reason, reason: reason });
    }
    return result;
  },

  useMedicine: function (gameState, memberId, medicineId) {
    var member = getMember(gameState, memberId);
    var options = this.getMedicineOptions(gameState, memberId);
    var option = null;
    for (var i = 0; i < options.length; i++) {
      if (options[i].id === medicineId) option = options[i];
    }
    if (!option) return { success: false, reason: '未知药品' };
    if (!option.usable) return { success: false, reason: option.reason };

    var injury = member.injury;
    var required = REQUIRED_PROGRESS[injury] || 1;
    EconomySystem.spendMaterials(gameState, (function () {
      var cost = {};
      cost[medicineId] = 1;
      return cost;
    })());
    member.healProgress = (member.healProgress || 0) + option.effect.progress;
    var recovered = Math.ceil(MemberSystem.getMaxHealth(member, gameState) * option.effect.healthPercent);
    var beforeHealth = MemberSystem.getCurrentHealth(member, gameState);
    MemberSystem.recoverHealth(member, recovered, gameState);
    var healed = member.healProgress >= required;
    if (healed) {
      MemberSystem.healMember(member);
      member.healProgress = 0;
      this.discharge(gameState, member.id);
    } else {
      member.status = 'injured';
    }
    return {
      success: true,
      member: member,
      medicineName: option.effect.name,
      healed: healed,
      injury: injury,
      progress: member.healProgress,
      required: required,
      recoveredHealth: MemberSystem.getCurrentHealth(member, gameState) - beforeHealth
    };
  },

  getCapacity: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    return data ? data.treatSlots : 0;
  },

  getPatients: function (gameState) {
    var building = getBuilding(gameState);
    var valid = [];
    for (var i = 0; i < building.patients.length; i++) {
      var member = getMember(gameState, building.patients[i]);
      if (member && member.injury) valid.push(member.id);
    }
    building.patients = valid;
    return valid;
  },

  autoAdmitInjured: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    var patients = this.getPatients(gameState);
    var members = gameState.members || [];
    var candidates = [];
    var capacity = this.getCapacity(gameState);

    for (var i = 0; i < members.length; i++) {
      var member = members[i];
      if (!member.injury || member.status === 'mission' || member.status === 'guard') continue;
      if (patients.indexOf(member.id) !== -1) continue;
      var treatable = member.injury !== 'infected' || data && data.canTreatInfection;
      candidates.push({ member: member, order: i, treatable: treatable });
    }

    candidates.sort(function (a, b) {
      if (a.treatable !== b.treatable) return a.treatable ? -1 : 1;
      var severity = (INJURY_PRIORITY[b.member.injury] || 0) - (INJURY_PRIORITY[a.member.injury] || 0);
      return severity || a.order - b.order;
    });

    var admitted = [];
    var waiting = [];
    for (var j = 0; j < candidates.length; j++) {
      if (candidates[j].treatable && patients.length < capacity) {
        var result = this.admit(gameState, candidates[j].member.id);
        if (result.success) {
          patients.push(candidates[j].member.id);
          admitted.push(candidates[j].member);
          continue;
        }
      }
      waiting.push(candidates[j].member);
    }
    return { admitted: admitted, waiting: waiting };
  },

  admit: function (gameState, memberId) {
    var member = getMember(gameState, memberId);
    if (!member || !member.injury) return { success: false, reason: '该成员无需治疗' };
    if (member.status === 'mission' || member.status === 'guard') {
      return { success: false, reason: '成员当前无法入院' };
    }
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    if (member.injury === 'infected' && (!data || !data.canTreatInfection)) {
      return { success: false, reason: '当前帐篷等级无法治疗感染' };
    }
    var patients = this.getPatients(gameState);
    if (patients.indexOf(member.id) !== -1) return { success: false, reason: '成员已在治疗中' };
    if (patients.length >= this.getCapacity(gameState)) return { success: false, reason: '治疗床位已满' };
    building.patients.push(member.id);
    member.status = 'injured';
    member.healProgress = member.healProgress || 0;
    return { success: true };
  },

  discharge: function (gameState, memberId) {
    var patients = this.getPatients(gameState);
    var index = patients.indexOf(memberId);
    if (index === -1) return false;
    getBuilding(gameState).patients.splice(index, 1);
    return true;
  },

  processNight: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    if (!data) return [];

    var logs = [];
    var admission = this.autoAdmitInjured(gameState);
    if (admission.admitted.length > 0) {
      logs.push('医疗帐篷自动收治：' + admission.admitted.map(function (member) { return member.name; }).join('、') + '。');
    }
    if (admission.waiting.length > 0) {
      logs.push('治疗床位已满，' + admission.waiting.map(function (member) { return member.name; }).join('、') + '正在等待。');
    }

    var patientIds = this.getPatients(gameState).slice();
    var healRate = 1 + getHealSpeedBonus(gameState) / 100;
    for (var i = 0; i < patientIds.length; i++) {
      var member = getMember(gameState, patientIds[i]);
      if (!member || !member.injury) continue;
      if (member.injury === 'infected' && !data.canTreatInfection) {
        logs.push(member.name + '的感染需要更高级的帐篷。');
        continue;
      }

      member.healProgress = (member.healProgress || 0) + data.healSpeedMod * healRate;
      var required = REQUIRED_PROGRESS[member.injury] || 1;
      if (member.healProgress >= required) {
        MemberSystem.healMember(member);
        member.healProgress = 0;
        this.discharge(gameState, member.id);
        logs.push(member.name + '治疗完成，已经恢复健康。');
      } else {
        logs.push(member.name + '治疗进度 ' + Math.floor(member.healProgress * 10) / 10 + '/' + required + '。');
      }
    }
    return logs;
  }
};

module.exports = TreatmentSystem;
