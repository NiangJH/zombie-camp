var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var BuildingSystem = require('./building');
var CombatSystem = require('./combat');
var missionData = require('../data/missions');

var LEGACY_SUPPLY_PLANS = {
  light: { id: 'light', name: '轻装', costs: { food: 1 }, powerBonus: 0, encounterReduction: 0 },
  standard: { id: 'standard', name: '标准', costs: { food: 2, medkit: 1 }, powerBonus: 0.10, encounterReduction: 0.08 },
  full: { id: 'full', name: '充足', costs: { food: 4, medkit: 2 }, powerBonus: 0.20, encounterReduction: 0.16 }
};

var SUPPLY_KEYS = ['food', 'medkit'];

var DIFFICULTY_LABELS = { easy: '简单', normal: '普通', hard: '困难', extreme: '极危' };
var DIFFICULTY_STARS = { easy: 1, normal: 2, hard: 3, extreme: 4 };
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

function syncDailyMissionRewards(missions) {
  for (var i = 0; i < missions.length; i++) {
    var mission = missions[i];
    var template = getMissionById(mission.id);
    if (!template || !template.rewards) continue;
    if (!mission.rewards) mission.rewards = {};
    var templateKeys = Object.keys(template.rewards);
    for (var j = 0; j < templateKeys.length; j++) {
      var key = templateKeys[j];
      if (mission.rewards[key] !== undefined) continue;
      var multiplier = mission.highReward ? 1.5 : 1;
      mission.rewards[key] = [
        Math.floor(template.rewards[key][0] * multiplier),
        Math.floor(template.rewards[key][1] * multiplier)
      ];
    }
  }
  return missions;
}

function hasSpecialty(members, specialty) {
  for (var i = 0; i < members.length; i++) {
    if (members[i].specialty === specialty) return true;
  }
  return false;
}

function getBestTraitEffect(members, key) {
  var best = 0;
  for (var i = 0; i < members.length; i++) {
    best = Math.max(best, MemberSystem.getTraitEffect(members[i], key));
  }
  return best;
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

function normalizeSupplies(selection) {
  var source = selection;
  if (typeof selection === 'string') {
    source = LEGACY_SUPPLY_PLANS[selection] && LEGACY_SUPPLY_PLANS[selection].costs || {};
  } else if (selection && selection.costs) {
    source = selection.costs;
  }
  source = source || {};
  var result = {};
  for (var i = 0; i < SUPPLY_KEYS.length; i++) {
    var value = Math.floor(Number(source[SUPPLY_KEYS[i]]) || 0);
    result[SUPPLY_KEYS[i]] = Math.max(0, value);
  }
  return result;
}

function getMissionMembers(gameState, activeMission) {
  var memberMap = getMemberMap(gameState.members || []);
  var ids = activeMission.memberIds || [];
  var members = [];
  for (var i = 0; i < ids.length; i++) {
    if (memberMap['$' + ids[i]]) members.push(memberMap['$' + ids[i]]);
  }
  return members;
}

function useSupply(activeMission, key, amount) {
  if (!activeMission.supplies) activeMission.supplies = {};
  var available = activeMission.supplies[key] || 0;
  var used = Math.min(available, amount || 1);
  activeMission.supplies[key] = available - used;
  return used;
}

function applyHunger(members, conditions, severe) {
  conditions.hungerDays = (conditions.hungerDays || 0) + 1;
  conditions.hungerPenalty = Math.min(0.55, (conditions.hungerPenalty || 0) + (severe ? 0.18 : 0.12));
  for (var i = 0; i < members.length; i++) {
    MemberSystem.consumeStamina(members[i], severe ? 14 : 8);
    MemberSystem.updateMorale(members[i], severe ? -8 : -4);
  }
}

function injuryLabel(type) {
  return type === 'infected' ? '感染' : (type === 'heavy' ? '重伤' : '轻伤');
}

var MissionSystem = {
  refreshDailyMissions: function (gameState) {
    var day = gameState.day || 1;
    if (gameState.missionRefreshDay === day && gameState.dailyMissions && gameState.dailyMissions.length === 3) {
      return syncDailyMissionRewards(gameState.dailyMissions);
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
    return [LEGACY_SUPPLY_PLANS.light, LEGACY_SUPPLY_PLANS.standard, LEGACY_SUPPLY_PLANS.full];
  },

  getSupplyRecommendation: function (mission, memberCount) {
    var duration = Math.max(1, mission.durationDays || 1);
    var dangerExtra = mission.difficulty === 'extreme' ? 2 : (mission.difficulty === 'hard' ? 1 : 0);
    return {
      food: duration + dangerExtra,
      medkit: Math.min(Math.max(1, memberCount || 1), Math.max(1, Math.ceil((mission.encounterRate || 0.25) * duration)))
    };
  },

  getSupplyRisk: function (gameState, mission, memberIds, selection) {
    var supplies = normalizeSupplies(selection);
    var recommendation = this.getSupplyRecommendation(mission, memberIds.length);
    var memberMap = getMemberMap(gameState.members || []);
    var members = [];
    for (var i = 0; i < memberIds.length; i++) {
      if (memberMap['$' + memberIds[i]]) members.push(memberMap['$' + memberIds[i]]);
    }
    var teamPower = MemberSystem.getTeamMissionPower(members, gameState);
    var foodGap = Math.max(0, recommendation.food - supplies.food);
    var medGap = Math.max(0, recommendation.medkit - supplies.medkit);
    var score = foodGap * 2 + medGap + (teamPower < mission.requiredPower ? 2 : 0);
    var level = score >= 5 ? '极高' : (score >= 3 ? '高' : (score > 0 ? '中等' : '较低'));
    return {
      level: level,
      score: score,
      teamPower: teamPower,
      recommendation: recommendation,
      foodGap: foodGap,
      medGap: medGap,
      lines: [
        '当前战力 ' + teamPower + ' / 建议战力 ' + mission.requiredPower,
        foodGap > 0 ? '口粮不足：预计缺少' + foodGap + '次进食，饥饿会降低战力' : '口粮可覆盖预计任务时长',
        medGap > 0 ? '医疗不足：伤势可能恶化并转为感染' : '医疗储备可处理常规意外',
        '途中事件会随机额外消耗口粮或医疗包'
      ]
    };
  },

  canDispatch: function (gameState, missionId, memberIds, supplySelection) {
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

    var supplies = normalizeSupplies(supplySelection);
    if (!EconomySystem.hasMaterials(gameState, supplies)) return { ok: false, reason: '携带物资超过当前库存' };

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
    var power = MemberSystem.getTeamMissionPower(members, gameState);
    if (power < mission.requiredPower * 0.5) return { ok: false, reason: '队伍战力过低，太危险了' };
    return { ok: true, mission: mission, members: members, supplies: supplies };
  },

  dispatch: function (gameState, missionId, memberIds, supplySelection) {
    var check = this.canDispatch(gameState, missionId, memberIds, supplySelection);
    if (!check.ok) return { success: false, reason: check.reason };
    if (!EconomySystem.spendMaterials(gameState, check.supplies)) return { success: false, reason: '物资扣除失败' };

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
      supplies: clone(check.supplies),
      initialSupplies: clone(check.supplies),
      conditions: { hungerDays: 0, hungerPenalty: 0 },
      eventLog: [],
      startDay: gameState.day || 1,
      remainingDays: check.mission.durationDays
    });
    return { success: true, mission: check.mission, supplies: check.supplies };
  },

  getActiveMissions: function (gameState) {
    return gameState.activeMissions || [];
  },

  advanceMissionDay: function (gameState, activeMission) {
    var dailyLog = this.processMissionDay(gameState, activeMission);
    activeMission.remainingDays = Math.max(0, (activeMission.remainingDays || 1) - 1);
    if (activeMission.remainingDays > 0) {
      return { completed: false, remainingDays: activeMission.remainingDays, mission: activeMission.mission, dailyLog: dailyLog };
    }
    return { completed: true, result: this.resolveMission(gameState, activeMission), dailyLog: dailyLog };
  },

  processMissionDay: function (gameState, activeMission) {
    var mission = activeMission.mission || getMissionById(activeMission.missionId) || {};
    var members = getMissionMembers(gameState, activeMission);
    var conditions = activeMission.conditions || { hungerDays: 0, hungerPenalty: 0 };
    activeMission.conditions = conditions;
    activeMission.supplies = normalizeSupplies(activeMission.supplies);
    var log = [];

    if (useSupply(activeMission, 'food', 1)) {
      log.push('队伍消耗1份任务口粮，剩余' + activeMission.supplies.food + '份。');
    } else {
      applyHunger(members, conditions, true);
      log.push('口粮耗尽，队伍忍饥前进：体力与士气下降，任务战力-' + Math.round(conditions.hungerPenalty * 100) + '%。');
    }

    for (var i = 0; i < members.length; i++) {
      var member = members[i];
      if (!member.injury) continue;
      if (useSupply(activeMission, 'medkit', 1)) {
        var previousInjury = member.injury;
        MemberSystem.treatFieldInjury(member, gameState);
        log.push('消耗1个医疗包处理' + member.name + '的' + injuryLabel(previousInjury) + '，剩余' + activeMission.supplies.medkit + '个。');
      } else {
        var damage = member.injury === 'infected' ? 18 : (member.injury === 'heavy' ? 12 : 6);
        MemberSystem.damageHealth(member, damage, gameState);
        log.push(member.name + '的' + injuryLabel(member.injury) + '未得到治疗，生命-' + damage + '（剩余' + MemberSystem.getCurrentHealth(member, gameState) + '）。');
        var infectionChance = member.injury === 'heavy' ? 0.28 : 0.10;
        if (member.injury !== 'infected' && Math.random() < infectionChance) {
          MemberSystem.applyInjury(member, 'infected', true);
          log.push(member.name + '的伤口发生感染，之后每天将持续损失生命。');
        }
      }
    }

    var eventRoll = Math.random();
    if (members.length > 0 && eventRoll < Math.min(0.42, (mission.encounterRate || 0.25) * 0.45)) {
      var target = members[Math.floor(Math.random() * members.length)];
      var severeRoll = Math.random();
      var injuryType = severeRoll < 0.22 ? 'heavy' : 'light';
      MemberSystem.applyInjury(target, injuryType, true);
      log.push('途中突发意外：' + target.name + '受到' + injuryLabel(injuryType) + '。');
      if (useSupply(activeMission, 'medkit', 1)) {
        MemberSystem.treatFieldInjury(target, gameState);
        log.push('队伍立即消耗1个医疗包处理伤势，剩余' + activeMission.supplies.medkit + '个。');
      } else {
        log.push('没有医疗包可用，伤口将在后续行程中继续恶化。');
      }
    } else if (eventRoll < 0.62) {
      if (useSupply(activeMission, 'food', 1)) {
        log.push('绕路避开危险区域，额外消耗1份任务口粮。');
      } else {
        applyHunger(members, conditions, false);
        log.push('绕路导致行程延误且无口粮补充，饥饿惩罚进一步加重。');
      }
    } else {
      log.push('今日行程平稳，未发生额外补给消耗。');
    }

    if (!activeMission.eventLog) activeMission.eventLog = [];
    for (var l = 0; l < log.length; l++) activeMission.eventLog.push(log[l]);
    return log;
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

    var conditions = activeMission.conditions || {};
    var hungerPenalty = Math.min(0.55, conditions.hungerPenalty || 0);
    var teamPower = MemberSystem.getTeamMissionPower(members, gameState) * (1 - hungerPenalty);
    var encounterRate = mission.encounterRate;
    if (hasSpecialty(members, 'scout')) encounterRate -= 0.12;
    encounterRate -= getBestTraitEffect(members, 'encounterReduction') / 100;
    var encountered = Math.random() < Math.max(0.05, encounterRate);
    var battleResult = 'great_victory';
    var result = { success: true, log: [], rewards: {}, injuries: [], battleResult: null };

    if (hungerPenalty > 0) {
      result.log.push('队伍因持续饥饿，最终战力降低' + Math.round(hungerPenalty * 100) + '%。');
    }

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
    var traitRewardBonus = getBestTraitEffect(members, 'missionRewardPercent') / 100;
    if (traitRewardBonus > 0) {
      var traitRewardKeys = Object.keys(result.rewards);
      for (var tr = 0; tr < traitRewardKeys.length; tr++) {
        result.rewards[traitRewardKeys[tr]] = Math.floor(result.rewards[traitRewardKeys[tr]] * (1 + traitRewardBonus));
      }
    }
    var keys = Object.keys(result.rewards);
    for (var k = 0; k < keys.length; k++) {
      if (keys[k] === 'money') EconomySystem.addMoney(gameState, result.rewards[keys[k]]);
      else if (keys[k] === 'gems') EconomySystem.addGems(gameState, result.rewards[keys[k]]);
      else EconomySystem.addMaterial(gameState, keys[k], result.rewards[keys[k]]);
    }
    for (var n = 0; n < result.injuries.length; n++) {
      var injured = memberMap['$' + result.injuries[n].memberId];
      if (injured) MemberSystem.applyInjury(injured, result.injuries[n].type, true);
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

  getDifficultyStars: function (difficulty) {
    var stars = DIFFICULTY_STARS[difficulty] || 1;
    return new Array(stars + 1).join('★') + new Array(5 - stars).join('☆');
  },

  getTypeLabel: function (type) {
    return TYPE_LABELS[type] || type;
  }
};

module.exports = MissionSystem;
