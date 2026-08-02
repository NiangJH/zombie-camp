var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var BuildingSystem = require('./building');
var CombatSystem = require('./combat');
var missionData = require('../data/missions');

var SUPPLY_PLANS = {
  light: { id: 'light', name: '轻装', costs: { food: 1 }, powerBonus: 0, encounterReduction: 0 },
  standard: { id: 'standard', name: '标准', costs: { food: 2, medkit: 1 }, powerBonus: 0.10, encounterReduction: 0.08 },
  full: { id: 'full', name: '充足', costs: { food: 4, medkit: 2 }, powerBonus: 0.20, encounterReduction: 0.16 }
};

var DIFFICULTY_LABELS = { easy: '简单', normal: '普通', hard: '困难', extreme: '极危' };
var TYPE_LABELS = { collect: '收集', rescue: '救援', explore: '探索', eliminate: '歼灭' };

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getMissionById(id) {
  for (var i = 0; i < missionData.length; i++) {
    if (missionData[i].id === id) return missionData[i];
  }
  return null;
}

function getMemberMap(members) {
  var result = {};
  for (var i = 0; i < members.length; i++) result['$' + members[i].id] = members[i];
  return result;
}

function getAssignedMemberIds(activeMissions) {
  var result = {};
  for (var i = 0; i < activeMissions.length; i++) {
    var ids = activeMissions[i].memberIds || [];
    for (var j = 0; j < ids.length; j++) result['$' + ids[j]] = true;
  }
  return result;
}

function removeActiveMission(gameState, activeMission) {
  var active = gameState.activeMissions || [];
  var index = active.indexOf(activeMission);
  if (index !== -1) active.splice(index, 1);
}

function pickMission(difficulty, usedTypes) {
  var pool = [];
  for (var i = 0; i < missionData.length; i++) {
    if (missionData[i].difficulty === difficulty) pool.push(missionData[i]);
  }
  var preferred = [];
  for (var j = 0; j < pool.length; j++) {
    if (!usedTypes[pool[j].type]) preferred.push(pool[j]);
  }
  var source = preferred.length > 0 ? preferred : pool;
  return source[Math.floor(Math.random() * source.length)];
}

function multiplyRewards(rewards, multiplier) {
  var result = {};
  var keys = Object.keys(rewards || {});
  for (var i = 0; i < keys.length; i++) {
    result[keys[i]] = [
      Math.floor(rewards[keys[i]][0] * multiplier),
      Math.floor(rewards[keys[i]][1] * multiplier)
    ];
  }
  return result;
}

function hasSpecialty(members, specialty) {
  for (var i = 0; i < members.length; i++) {
    if (members[i].specialty === specialty) return true;
  }
  return false;
}

function consumeFirearmAmmo(gameState, members) {
  var consumed = {};
  for (var i = 0; i < members.length; i++) {
    var weapon = members[i].equipment && members[i].equipment.weapon;
    if (!weapon || !weapon.firearm || !weapon.ammoType) continue;
    var available = gameState.inventory && gameState.inventory[weapon.ammoType] || 0;
    if (available <= 0) continue;
    gameState.inventory[weapon.ammoType]--;
    consumed[weapon.ammoType] = (consumed[weapon.ammoType] || 0) + 1;
  }
  return consumed;
}

var MissionSystem = {
  refreshDailyMissions: function (gameState) {
    var day = gameState.day || 1;
    if (gameState.missionRefreshDay === day && gameState.dailyMissions && gameState.dailyMissions.length === 3) {
      return gameState.dailyMissions;
    }

    var commandLevel = BuildingSystem.getLevel(gameState, 'command') || 1;
    var commandData = BuildingSystem.getData('command', commandLevel);
    var difficulties = ['easy', 'normal', 'hard'];
    if (commandLevel >= 3 && Math.random() < commandData.highRewardChance) difficulties[2] = 'extreme';

    var usedTypes = {};
    var missions = [];
    for (var i = 0; i < difficulties.length; i++) {
      var template = pickMission(difficulties[i], usedTypes);
      var mission = clone(template);
      mission.offerId = mission.id + '_day_' + day;
      mission.accepted = false;
      if (Math.random() < commandData.highRewardChance) {
        mission.highReward = true;
        mission.name = '高收益·' + mission.name;
        mission.rewards = multiplyRewards(mission.rewards, 1.5);
      }
      usedTypes[mission.type] = true;
      missions.push(mission);
    }
    gameState.dailyMissions = missions;
    gameState.missionRefreshDay = day;
    return missions;
  },

  getAvailableMissions: function (gameState) {
    var missions = this.refreshDailyMissions(gameState);
    var available = [];
    for (var i = 0; i < missions.length; i++) {
      if (!missions[i].accepted) available.push(missions[i]);
    }
    return available;
  },

  getMissionById: getMissionById,

  getSupplyPlans: function () {
    return [SUPPLY_PLANS.light, SUPPLY_PLANS.standard, SUPPLY_PLANS.full];
  },

  canDispatch: function (gameState, missionId, memberIds, supplyPlanId) {
    var daily = this.refreshDailyMissions(gameState);
    var mission = null;
    for (var i = 0; i < daily.length; i++) {
      if ((daily[i].offerId === missionId || daily[i].id === missionId) && !daily[i].accepted) mission = daily[i];
    }
    if (!mission) return { ok: false, reason: '任务不存在或已被领取' };

    var active = gameState.activeMissions || [];
    if (active.length >= BuildingSystem.getMissionSlots(gameState)) return { ok: false, reason: '任务槽已满' };
    if (!memberIds || memberIds.length === 0) return { ok: false, reason: '至少需要1名成员' };
    if (memberIds.length > 4) return { ok: false, reason: '最多派遣4名成员' };

    var plan = SUPPLY_PLANS[supplyPlanId] || SUPPLY_PLANS.light;
    if (!EconomySystem.hasMaterials(gameState, plan.costs)) return { ok: false, reason: '携带物资不足' };

    var memberMap = getMemberMap(gameState.members || []);
    var assigned = getAssignedMemberIds(active);
    var selected = {};
    var members = [];
    for (var j = 0; j < memberIds.length; j++) {
      var key = '$' + memberIds[j];
      if (selected[key]) return { ok: false, reason: '不能重复派遣同一名成员' };
      selected[key] = true;
      var member = memberMap[key];
      if (!member) return { ok: false, reason: '成员不存在: ' + memberIds[j] };
      if (!MemberSystem.isAvailable(member) || assigned[key]) return { ok: false, reason: member.name + '当前无法出战' };
      members.push(member);
    }
    var power = MemberSystem.getTeamPower(members, gameState) * (1 + plan.powerBonus);
    if (power < mission.requiredPower * 0.5) return { ok: false, reason: '队伍战力过低，太危险了' };
    return { ok: true, mission: mission, members: members, plan: plan };
  },

  dispatch: function (gameState, missionId, memberIds, supplyPlanId) {
    var check = this.canDispatch(gameState, missionId, memberIds, supplyPlanId);
    if (!check.ok) return { success: false, reason: check.reason };
    if (!EconomySystem.spendMaterials(gameState, check.plan.costs)) return { success: false, reason: '物资扣除失败' };

    for (var i = 0; i < check.members.length; i++) {
      MemberSystem.consumeStamina(check.members[i], check.mission.staminaCost);
      check.members[i].status = 'mission';
    }
    check.mission.accepted = true;
    if (!gameState.activeMissions) gameState.activeMissions = [];
    gameState.activeMissions.push({
      missionId: check.mission.id,
      offerId: check.mission.offerId,
      mission: clone(check.mission),
      memberIds: memberIds.slice(),
      supplies: clone(check.plan),
      startDay: gameState.day || 1,
      remainingDays: check.mission.durationDays
    });
    return { success: true, mission: check.mission, plan: check.plan };
  },

  getActiveMissions: function (gameState) {
    return gameState.activeMissions || [];
  },

  advanceMissionDay: function (gameState, activeMission) {
    activeMission.remainingDays = Math.max(0, (activeMission.remainingDays || 1) - 1);
    if (activeMission.remainingDays > 0) {
      return { completed: false, remainingDays: activeMission.remainingDays, mission: activeMission.mission };
    }
    return { completed: true, result: this.resolveMission(gameState, activeMission) };
  },

  resolveMission: function (gameState, activeMission) {
    var mission = activeMission.mission || getMissionById(activeMission.missionId);
    if (!mission) {
      removeActiveMission(gameState, activeMission);
      return { success: false, log: ['任务数据缺失，任务已终止。'], rewards: {}, injuries: [] };
    }

    var memberMap = getMemberMap(gameState.members || []);
    var members = [];
    var ids = activeMission.memberIds || [];
    for (var i = 0; i < ids.length; i++) {
      if (memberMap['$' + ids[i]]) members.push(memberMap['$' + ids[i]]);
    }
    if (members.length === 0) {
      removeActiveMission(gameState, activeMission);
      return { success: false, log: ['任务队伍已不存在，任务自动终止。'], rewards: {}, injuries: [] };
    }

    var plan = activeMission.supplies || SUPPLY_PLANS.light;
    var teamPower = MemberSystem.getTeamPower(members, gameState) * (1 + (plan.powerBonus || 0));
    var encounterRate = mission.encounterRate - (plan.encounterReduction || 0);
    if (hasSpecialty(members, 'scout')) encounterRate -= 0.12;
    var encountered = Math.random() < Math.max(0.05, encounterRate);
    var battleResult = 'great_victory';
    var result = { success: true, log: [], rewards: {}, injuries: [], battleResult: null };

    if (encountered) {
      var ammoUsed = consumeFirearmAmmo(gameState, members);
      var enemyPower = mission.enemyPower * (1 + (gameState.day || 1) * 0.02);
      battleResult = CombatSystem.rollBattle(CombatSystem.calculateWinRate(teamPower, enemyPower));
      result.battleResult = battleResult;
      result.success = battleResult === 'great_victory' || battleResult === 'narrow_victory';
      result.log.push('队伍在' + mission.name + '中遭遇敌情，战斗结果：' + battleResult + '。');
      var ammoTypes = Object.keys(ammoUsed);
      for (var au = 0; au < ammoTypes.length; au++) {
        result.log.push('战斗消耗' + ammoUsed[ammoTypes[au]] + '发' + ammoTypes[au] + '。');
      }
      result.injuries = CombatSystem.calculateInjuries(members, battleResult);
    } else {
      result.log.push('队伍顺利完成了' + mission.name + '，没有遭遇危险。');
    }

    result.rewards = CombatSystem.calculateRewards(mission, battleResult);
    if (hasSpecialty(members, 'lucky')) {
      var rewardKeys = Object.keys(result.rewards);
      for (var r = 0; r < rewardKeys.length; r++) {
        result.rewards[rewardKeys[r]] = Math.floor(result.rewards[rewardKeys[r]] * 1.25);
      }
    }
    var keys = Object.keys(result.rewards);
    for (var k = 0; k < keys.length; k++) {
      if (keys[k] === 'money') EconomySystem.addMoney(gameState, result.rewards[keys[k]]);
      else EconomySystem.addMaterial(gameState, keys[k], result.rewards[keys[k]]);
    }
    for (var n = 0; n < result.injuries.length; n++) {
      var injured = memberMap['$' + result.injuries[n].memberId];
      if (injured) MemberSystem.applyInjury(injured, result.injuries[n].type);
    }
    for (var m = 0; m < members.length; m++) {
      if (members[m].status === 'mission') members[m].status = members[m].injury ? 'injured' : 'idle';
    }
    removeActiveMission(gameState, activeMission);
    if (mission.specialReward === 'free_recruit' && result.success) {
      gameState.freeRecruit = true;
      result.log.push('救援行动带回一名幸存者，获得一次免费招募。');
    }
    return result;
  },

  getDifficultyLabel: function (difficulty) {
    return DIFFICULTY_LABELS[difficulty] || difficulty;
  },

  getTypeLabel: function (type) {
    return TYPE_LABELS[type] || type;
  }
};

module.exports = MissionSystem;
