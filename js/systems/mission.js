var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var BuildingSystem = require('./building');
var CombatSystem = require('./combat');
var TreatmentSystem = require('./treatment');
var MissionInteractionSystem = require('./mission-interaction');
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
var BATTLE_RESULT_LABELS = {
  great_victory: '大获全胜',
  narrow_victory: '险胜',
  narrow_defeat: '惜败',
  crushing_defeat: '惨败'
};
var AMMO_LABELS = { lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹' };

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

function getMissionActionLabel(type) {
  if (type === 'rescue') return '救援行动';
  if (type === 'collect') return '收集行动';
  if (type === 'explore') return '探索行动';
  if (type === 'eliminate') return '歼灭行动';
  return '任务行动';
}

function getMissionEncounterRate(members, mission) {
  var encounterRate = mission.encounterRate || 0;
  if (hasSpecialty(members, 'scout')) encounterRate -= 0.12;
  encounterRate -= getBestTraitEffect(members, 'encounterReduction') / 100;
  return Math.max(0.05, Math.min(0.95, encounterRate));
}

function getMissionBasePower(gameState, members) {
  var total = 0;
  var ammoRemaining = clone(gameState.inventory || {});
  for (var i = 0; i < members.length; i++) {
    var weapon = members[i].equipment && members[i].equipment.weapon;
    var powerState = gameState;
    if (weapon && weapon.firearm && weapon.ammoType) {
      var hasAmmo = (ammoRemaining[weapon.ammoType] || 0) > 0;
      if (hasAmmo) ammoRemaining[weapon.ammoType]--;
      powerState = { inventory: {} };
      powerState.inventory[weapon.ammoType] = hasAmmo ? 1 : 0;
    }
    total += MemberSystem.getMissionPower(members[i], powerState);
  }
  return total;
}

function getMissionReadiness(gameState, mission, members, supplies, conditions) {
  members = members || [];
  var normalizedSupplies = normalizeSupplies(supplies);
  var recommendation = MissionSystem.getSupplyRecommendation(mission, members.length);
  var basePower = getMissionBasePower(gameState, members);
  var memberCountBonus = Math.min(0.18, Math.max(0, members.length - 1) * 0.06);
  var foodCoverage = recommendation.food > 0
    ? Math.min(1, normalizedSupplies.food / recommendation.food) : 1;
  var medkitCoverage = recommendation.medkit > 0
    ? Math.min(1, normalizedSupplies.medkit / recommendation.medkit) : 1;
  var supplyBonus = foodCoverage * 0.08 + medkitCoverage * 0.04;
  var hungerPenalty = Math.min(0.55, conditions && conditions.hungerPenalty || 0);
  var choicePowerBonus = Math.max(0, conditions && conditions.choicePowerBonus || 0);
  var effectivePower = Math.max(0, Math.floor(basePower * (1 + memberCountBonus + supplyBonus + choicePowerBonus) * (1 - hungerPenalty)));
  var enemyPower = Math.max(0, Math.floor((mission.enemyPower || mission.requiredPower || 0) *
    (1 + (gameState.day || 1) * 0.02)));
  var encounterRate = getMissionEncounterRate(members, mission);
  encounterRate = Math.max(0.05, Math.min(0.95, encounterRate + (conditions && conditions.encounterModifier || 0)));
  var battleWinRate = CombatSystem.calculateWinRate(effectivePower, enemyPower);
  var overallSuccessRate = 1 - encounterRate * (1 - battleWinRate);

  return {
    basePower: basePower,
    effectivePower: effectivePower,
    enemyPower: enemyPower,
    memberCountBonus: memberCountBonus,
    supplyBonus: supplyBonus,
    choicePowerBonus: choicePowerBonus,
    foodCoverage: foodCoverage,
    medkitCoverage: medkitCoverage,
    hungerPenalty: hungerPenalty,
    encounterRate: encounterRate,
    battleWinRate: battleWinRate,
    overallSuccessRate: Math.max(0.05, Math.min(0.99, overallSuccessRate))
  };
}

function getMissionOutcome(mission, result) {
  if (!result.success) {
    if (result.battleResult) {
      var assessmentText = result.assessment
        ? '综合战力' + result.assessment.effectivePower + '对敌方' + result.assessment.enemyPower +
          '（胜算' + Math.round(result.assessment.battleWinRate * 100) + '%），'
        : '';
      return '遭遇敌情，' + assessmentText + '队伍战斗' +
        (BATTLE_RESULT_LABELS[result.battleResult] || result.battleResult) +
        '，无法继续执行' + getMissionActionLabel(mission.type) + '，已撤回营地';
    }
    return '行动未能达成目标，小队已撤回营地';
  }
  if (mission.type === 'rescue') return '救援目标已安全撤离，幸存者得到妥善安置';
  if (mission.type === 'collect') return '目标区域搜集完成，可用物资已运回营地';
  if (mission.type === 'explore') return '目标区域勘察完成，关键路线已经记录';
  if (mission.type === 'eliminate') return '任务区域威胁已清除，周边暂时恢复安全';
  return '任务目标已经完成，小队安全返营';
}

function localizeLogText(text, memberNames) {
  var result = MissionInteractionSystem.normalizeMemberText(text, memberNames);
  if (result.indexOf('远程联络：') === 0) result = result.substring('远程联络：'.length);
  var battleKeys = Object.keys(BATTLE_RESULT_LABELS);
  for (var i = 0; i < battleKeys.length; i++) {
    result = result.split(battleKeys[i]).join(BATTLE_RESULT_LABELS[battleKeys[i]]);
  }
  var ammoKeys = Object.keys(AMMO_LABELS);
  for (var j = 0; j < ammoKeys.length; j++) {
    result = result.split(ammoKeys[j]).join(AMMO_LABELS[ammoKeys[j]]);
  }
  result = result.split('这次开场情况已经被完整记录，后续遭遇将沿着本次决定产生的线索继续发展，而不是重新抽取无关事件。').join('');
  result = result.split('这一节点明确承接前一天的决定，队伍只会根据已经获得的线索和当前任务环境继续推进，不会跳转到无关遭遇。').join('');
  result = result.split('，之后每天会继续汇报同一条线索。').join('。');
  result = result.replace(/我们确认这仍是[^。]+行动的同一条线索，现在有三种后续方案；/, '现场情况有了变化；');
  if (result === '今日现场变化将作为同一条事件线索汇报，等待营地选择后再继续推进。') return '';
  if (result === '队伍正在等待营地决定。') return '';
  if (result.indexOf('事件线索继续：') === 0 || result.indexOf('事件线索收束：') === 0) return '';
  return result;
}

function isMissionStatusLog(text) {
  var value = String(text || '');
  var prefixes = [
    '队伍消耗', '队伍立即消耗', '口粮耗尽', '消耗1个医疗包',
    '没有医疗包可用', '绕路导致行程延误', '战斗消耗',
    '队伍因持续饥饿', '返营伤员已自动进入医疗帐篷', '医疗床位已满'
  ];
  for (var i = 0; i < prefixes.length; i++) {
    if (value.indexOf(prefixes[i]) === 0) return true;
  }
  return value.indexOf('未得到治疗，生命-') !== -1 ||
    value.indexOf('伤口发生感染，之后每天') !== -1 ||
    value.indexOf('体力与士气下降，任务战力-') !== -1;
}

function groupMissionLogs(lines, memberNames) {
  var groups = { story: [], status: [] };
  lines = lines || [];
  for (var i = 0; i < lines.length; i++) {
    var localized = localizeLogText(lines[i], memberNames);
    if (!localized) continue;
    if (isMissionStatusLog(localized)) groups.status.push(localized);
    else groups.story.push(localized);
  }
  return groups;
}

function findBattleResult(events) {
  var lines = events || [];
  var battleKeys = Object.keys(BATTLE_RESULT_LABELS);
  for (var i = 0; i < lines.length; i++) {
    var line = String(lines[i] || '');
    for (var j = 0; j < battleKeys.length; j++) {
      if (line.indexOf(battleKeys[j]) !== -1 || line.indexOf(BATTLE_RESULT_LABELS[battleKeys[j]]) !== -1) {
        return battleKeys[j];
      }
    }
  }
  return null;
}

function getReportOutcome(report) {
  if (report.success) return report.outcome || '任务目标已经完成，小队安全返营';
  var battleResult = report.battleResult || findBattleResult(report.events);
  if (!battleResult) return report.outcome || '行动未能达成目标，小队已撤回营地';
  return getMissionOutcome({ type: report.type }, {
    success: false,
    battleResult: battleResult,
    assessment: report.assessment || null
  });
}

function settleMissionSupplies(gameState, activeMission, ammoUsed) {
  var initial = normalizeSupplies(activeMission.initialSupplies || activeMission.supplies);
  var remaining = normalizeSupplies(activeMission.supplies);
  var consumed = {};
  var returned = {};

  for (var i = 0; i < SUPPLY_KEYS.length; i++) {
    var key = SUPPLY_KEYS[i];
    var used = Math.max(0, (initial[key] || 0) - (remaining[key] || 0));
    if (used > 0) consumed[key] = used;
    if (remaining[key] > 0) {
      returned[key] = remaining[key];
      EconomySystem.addMaterial(gameState, key, remaining[key]);
    }
  }

  var ammoKeys = Object.keys(ammoUsed || {});
  for (var j = 0; j < ammoKeys.length; j++) {
    if (ammoUsed[ammoKeys[j]] > 0) consumed[ammoKeys[j]] = ammoUsed[ammoKeys[j]];
  }
  return { consumed: consumed, returned: returned };
}

function queueMissionReport(gameState, activeMission, mission, members, result, supplySettlement) {
  if (!gameState.pendingMissionReports) gameState.pendingMissionReports = [];
  var patientIds = TreatmentSystem.getPatients(gameState);
  var conditions = [];
  var memberNames = [];

  for (var i = 0; i < members.length; i++) {
    var member = members[i];
    memberNames.push(member.name);
    conditions.push({
      memberId: member.id,
      name: member.name,
      injury: member.injury || null,
      injuryLabel: member.injury ? injuryLabel(member.injury) : '无伤',
      currentHp: MemberSystem.getCurrentHealth(member, gameState),
      maxHp: MemberSystem.getMaxHealth(member, gameState),
      treatment: member.injury
        ? (patientIds.indexOf(member.id) !== -1 ? '已进入医疗帐篷' : '等待治疗床位')
        : '无需治疗'
    });
  }

  var reportEvents = (activeMission.eventLog || []).concat(result.log || []);
  for (var e = 0; e < reportEvents.length; e++) reportEvents[e] = localizeLogText(reportEvents[e], memberNames);

  var reportedRewards = clone(result.rewards || {});
  var interactionRewards = activeMission.interactionRewards || {};
  var interactionRewardKeys = Object.keys(interactionRewards);
  for (var ir = 0; ir < interactionRewardKeys.length; ir++) {
    var rewardKey = interactionRewardKeys[ir];
    reportedRewards[rewardKey] = (reportedRewards[rewardKey] || 0) + interactionRewards[rewardKey];
  }

  gameState.pendingMissionReports.push({
    id: (activeMission.offerId || mission.id) + '_return_' + (gameState.day || 1),
    missionId: mission.id,
    name: mission.name,
    type: mission.type,
    difficulty: mission.difficulty,
    success: result.success,
    battleResult: result.battleResult,
    returnDay: gameState.day || 1,
    memberNames: memberNames,
    outcome: getMissionOutcome(mission, result),
    rewards: reportedRewards,
    interactionRewards: clone(interactionRewards),
    suppliesConsumed: clone(supplySettlement.consumed),
    suppliesReturned: clone(supplySettlement.returned),
    assessment: result.assessment ? clone(result.assessment) : null,
    events: clone(reportEvents),
    memberConditions: conditions
  });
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
    var projectedMembers = clone(members);
    for (var p = 0; p < projectedMembers.length; p++) {
      MemberSystem.consumeStamina(projectedMembers[p], mission.staminaCost || 0);
    }
    var foodGap = Math.max(0, recommendation.food - supplies.food);
    var medGap = Math.max(0, recommendation.medkit - supplies.medkit);
    var projectedConditions = { hungerPenalty: Math.min(0.55, foodGap * 0.18) };
    var readiness = getMissionReadiness(gameState, mission, projectedMembers, supplies, projectedConditions);
    var successPercent = Math.round(readiness.overallSuccessRate * 100);
    var score = successPercent >= 90 ? 0 : (successPercent >= 75 ? 1 : (successPercent >= 60 ? 3 : 5));
    var level = score >= 5 ? '极高' : (score >= 3 ? '高' : (score > 0 ? '中等' : '较低'));
    return {
      level: level,
      score: score,
      teamPower: readiness.effectivePower,
      successRate: readiness.overallSuccessRate,
      battleWinRate: readiness.battleWinRate,
      encounterRate: readiness.encounterRate,
      recommendation: recommendation,
      foodGap: foodGap,
      medGap: medGap,
      lines: [
        '综合战力 ' + readiness.effectivePower + ' / 敌方战力 ' + readiness.enemyPower +
          ' · 预计成功率 ' + successPercent + '%',
        '遭遇概率 ' + Math.round(readiness.encounterRate * 100) + '% · 遭遇战胜算 ' +
          Math.round(readiness.battleWinRate * 100) + '%',
        members.length > 1
          ? '队伍协作 +' + Math.round(readiness.memberCountBonus * 100) + '% · 补给准备 +' +
            Math.round(readiness.supplyBonus * 100) + '%'
          : '单人行动 · 补给准备 +' + Math.round(readiness.supplyBonus * 100) + '%',
        foodGap > 0 ? '口粮不足：预计缺少' + foodGap + '次进食，饥饿会降低战力' : '口粮可覆盖预计任务时长',
        medGap > 0 ? '医疗不足：伤势可能恶化并转为感染' : '医疗储备可处理常规意外'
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
      interactionRewards: {},
      interactionsUsed: [],
      eventChain: null,
      lastInteractionElapsedDay: 0,
      awaitingInteractionId: null,
      daysElapsed: 0,
      startDay: gameState.day || 1,
      remainingDays: check.mission.durationDays
    });
    return { success: true, mission: check.mission, supplies: check.supplies };
  },

  getActiveMissions: function (gameState) {
    return gameState.activeMissions || [];
  },

  advanceMissionDay: function (gameState, activeMission) {
    activeMission.daysElapsed = (activeMission.daysElapsed || 0) + 1;
    var dailyLog = this.processMissionDay(gameState, activeMission);
    activeMission.remainingDays = Math.max(0, (activeMission.remainingDays || 1) - 1);
    var interaction = MissionInteractionSystem.queueInteraction(gameState, activeMission);
    if (interaction) {
      for (var i = 0; i < interaction.logLines.length; i++) dailyLog.push(interaction.logLines[i]);
      return {
        completed: false,
        awaitingDecision: true,
        remainingDays: activeMission.remainingDays,
        mission: activeMission.mission,
        dailyLog: dailyLog,
        interaction: interaction
      };
    }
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
    var log = MissionInteractionSystem.buildDailyStory(gameState, activeMission);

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
    var readiness = getMissionReadiness(gameState, mission, members,
      activeMission.initialSupplies || activeMission.supplies, conditions);
    var encountered = Math.random() < readiness.encounterRate;
    var battleResult = 'great_victory';
    var result = {
      success: true,
      log: [],
      rewards: {},
      injuries: [],
      battleResult: null,
      assessment: readiness
    };
    var ammoUsed = {};

    if (readiness.hungerPenalty > 0) {
      result.log.push('队伍因持续饥饿，最终战力降低' + Math.round(readiness.hungerPenalty * 100) + '%。');
    }

    if (encountered) {
      ammoUsed = consumeFirearmAmmo(gameState, members);
      battleResult = CombatSystem.rollBattle(readiness.battleWinRate);
      result.battleResult = battleResult;
      result.success = battleResult === 'great_victory' || battleResult === 'narrow_victory';
      result.log.push('战力评估：队伍' + readiness.effectivePower + ' / 敌方' + readiness.enemyPower +
        '，遭遇战胜算' + Math.round(readiness.battleWinRate * 100) + '%。');
      result.log.push('队伍在' + mission.name + '中遭遇敌情，战斗结果：' + BATTLE_RESULT_LABELS[battleResult] + '。');
      var ammoTypes = Object.keys(ammoUsed);
      for (var au = 0; au < ammoTypes.length; au++) {
        result.log.push('战斗消耗' + ammoUsed[ammoTypes[au]] + '发' + (AMMO_LABELS[ammoTypes[au]] || ammoTypes[au]) + '。');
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
    if (mission.specialReward === 'free_recruit' && result.success) {
      gameState.freeRecruit = true;
      result.log.push('救援行动带回一名幸存者，获得一次免费招募。');
    }
    var supplySettlement = settleMissionSupplies(gameState, activeMission, ammoUsed);
    result.suppliesConsumed = supplySettlement.consumed;
    result.suppliesReturned = supplySettlement.returned;
    var admission = TreatmentSystem.autoAdmitInjured(gameState);
    if (admission.admitted.length > 0) {
      result.log.push('返营伤员已自动进入医疗帐篷：' + admission.admitted.map(function (member) { return member.name; }).join('、') + '。');
    }
    if (admission.waiting.length > 0) {
      result.log.push('医疗床位已满，等待治疗：' + admission.waiting.map(function (member) { return member.name; }).join('、') + '。');
    }
    queueMissionReport(gameState, activeMission, mission, members, result, supplySettlement);
    removeActiveMission(gameState, activeMission);
    return result;
  },

  resumeAfterInteraction: function (gameState, activeMissionId) {
    var activeMission = MissionInteractionSystem.findActiveMission(gameState, activeMissionId);
    if (!activeMission) return { completed: false, reason: '远征任务已不存在' };
    if (activeMission.awaitingInteractionId) return { completed: false, reason: '仍有远征抉择等待处理' };
    if ((activeMission.remainingDays || 0) > 0) {
      return { completed: false, remainingDays: activeMission.remainingDays };
    }
    return { completed: true, result: this.resolveMission(gameState, activeMission) };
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
  },

  getBattleResultLabel: function (battleResult) {
    return BATTLE_RESULT_LABELS[battleResult] || battleResult;
  },

  localizeLogText: function (text, memberNames) {
    return localizeLogText(text, memberNames);
  },

  groupMissionLogs: function (lines, memberNames) {
    return groupMissionLogs(lines, memberNames);
  },

  getReportOutcome: function (report) {
    return getReportOutcome(report);
  },

  getMissionReadiness: function (gameState, mission, members, supplies, conditions) {
    return getMissionReadiness(gameState, mission, members, supplies, conditions);
  }
};

module.exports = MissionSystem;
