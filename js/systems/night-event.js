var CombatSystem = require('./combat');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var SocialSystem = require('./social');
var MissionSystem = require('./mission');
var ResidenceSystem = require('./residence');
var TreatmentSystem = require('./treatment');
var DefenseSystem = require('./defense');
var CanteenSystem = require('./canteen');
var Events = require('../data/events');
var Storage = require('../core/storage');

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getThreatChances(day) {
  day = Math.max(1, day || 1);
  var dayStage = Math.min(5, Math.floor((day - 1) / 10));
  var horde = Math.min(0.30, 0.06 + day * 0.004 + dayStage * 0.03);
  var raider = day < 4 ? 0 : Math.min(0.22, 0.06 + (day - 4) * 0.003 + dayStage * 0.02);
  var zombie = Math.max(0.20, 0.34 - dayStage * 0.025);
  var calm = Math.max(0.05, 1 - horde - raider - zombie);
  return { calm: calm, zombie: zombie, horde: horde, raider: raider };
}

function selectNightThreat(state) {
  var chances = getThreatChances(state.day || 1);
  var roll = Math.random();
  if (roll < chances.horde) return { type: 'zombie', isHorde: true, chances: chances };
  if (roll < chances.horde + chances.raider) return { type: 'raider', isHorde: false, chances: chances };
  if (roll < chances.horde + chances.raider + chances.zombie) {
    return { type: 'zombie', isHorde: false, chances: chances };
  }
  return { type: 'calm', isHorde: false, chances: chances };
}

function formatMissionProgress(entries) {
  if (!entries || entries.length === 0) return [];
  var lines = ['', '【派遣任务进展 · ' + entries.length + '项】'];
  for (var i = 0; i < entries.length; i++) {
    if (i > 0) lines.push('');
    lines.push('〔' + (i + 1) + '〕' + entries[i].name);
    var dailyLog = entries[i].dailyLog || [];
    var groupedLog = MissionSystem.groupMissionLogs(dailyLog);
    if (groupedLog.story.length > 0) {
      lines.push('【事件经过】');
      for (var j = 0; j < groupedLog.story.length; j++) lines.push('· ' + groupedLog.story[j]);
    }
    if (groupedLog.status.length > 0) {
      lines.push('【补给与状态】');
      for (var s = 0; s < groupedLog.status.length; s++) lines.push('· ' + groupedLog.status[s]);
    }
    if (entries[i].completed) {
      lines.push('状态：小队已返营，详细物资、事件与伤情将在日出后汇报。');
    } else if (entries[i].awaitingDecision) {
      lines.push('状态：远征队正在等待营地的远程决策。');
    } else {
      lines.push('状态：任务进行中 · 剩余' + entries[i].remainingDays + '天。');
    }
  }
  return lines;
}

var NightEventSystem = {
  processNight: function (state) {
    var log = [];
    var events = [];
    var day = state.day || 1;
    var members = state.members || [];

    log.push('【第' + day + '天 夜间报告】');

    // 1. Night threat
    var threat = selectNightThreat(state);
    var defenseTotal = DefenseSystem.getDefenseTotal(state);
    var defenseContext = { defenseSurvived: true, defenseOutcome: 'secure', noThreat: threat.type === 'calm' };
    if (threat.type === 'calm') {
      log.push('【夜间动向：无外部威胁】哨兵没有发现接近营地的敌人。');
      events.push({ type: 'night_threat', threat: 'calm' });
    } else if (threat.type === 'raider') {
      var raiderPower = CombatSystem.getRaiderAttackPower(day);
      var raidResult = CombatSystem.generateRaiderDefense(state, defenseTotal, raiderPower);
      for (var rl = 0; rl < raidResult.log.length; rl++) log.push(raidResult.log[rl]);
      this._applyDamages(state, raidResult.damages);
      this._applyRaidLoot(state, raidResult.loot, day);
      defenseContext.defenseSurvived = raidResult.survived;
      defenseContext.defenseOutcome = raidResult.outcome;
      events.push({
        type: 'raider_defense',
        survived: raidResult.survived,
        outcome: raidResult.outcome,
        pressure: raidResult.pressure,
        breachChance: raidResult.breachChance,
        loot: raidResult.loot
      });
    } else {
      var isSuperHorde = state.endlessMode && threat.isHorde && day >= 50 && Math.random() < 0.15;
      var attackPower = CombatSystem.getZombieAttackPower(day, threat.isHorde);
      if (isSuperHorde) {
        attackPower = Math.floor(attackPower * 5);
        log.push('【超级尸潮】远超常规规模的尸群正在接近！');
      }
      var defenseResult = CombatSystem.generateNightDefense(state, defenseTotal, attackPower, {
        isHorde: threat.isHorde
      });
      for (var dl = 0; dl < defenseResult.log.length; dl++) log.push(defenseResult.log[dl]);
      this._applyDamages(state, defenseResult.damages);
      defenseContext.defenseSurvived = defenseResult.survived;
      defenseContext.defenseOutcome = defenseResult.outcome;
      events.push({
        type: 'defense',
        threat: threat.isHorde ? 'horde' : 'zombie',
        survived: defenseResult.survived,
        outcome: defenseResult.outcome,
        pressure: defenseResult.pressure,
        breachChance: defenseResult.breachChance
      });
    }

    // 2. Random night event
    var nightEvent = this.pickRandomEvent(defenseContext);
    if (nightEvent) {
      var eventMsg = nightEvent.effect(state);
      if (eventMsg) {
        log.push('');
        log.push('【随机事件: ' + nightEvent.name + '】');
        var eventLines = String(eventMsg).split('\n');
        for (var el = 0; el < eventLines.length; el++) {
          if (eventLines[el]) log.push(eventLines[el]);
        }
        events.push({ type: 'random', id: nightEvent.id, message: eventMsg });
      }
    }

    // 3. Food consumption
    var campMemberCount = 0;
    for (var cm = 0; cm < members.length; cm++) {
      if (members[cm].status !== 'mission') campMemberCount++;
    }
    var foodResult = EconomySystem.consumeFood(state, campMemberCount);
    log.push('');
    if (campMemberCount === 0) {
      log.push('营地当前无人需要进食。');
    } else if (foodResult.fed) {
      log.push('消耗1份基础口粮，' + campMemberCount + '名成员完成晚餐。');
    } else {
      log.push('基础口粮不足！所有人士气下降。');
      for (var i = 0; i < members.length; i++) {
        MemberSystem.updateMorale(members[i], -10);
      }
      events.push({ type: 'food_shortage', shortage: foodResult.shortage });
    }

    // 4. Dormitory recovery
    var residenceResult = ResidenceSystem.recoverAtNight(state);
    if (residenceResult.recovered > 0) {
      log.push(residenceResult.recovered + '名成员在宿舍休息，恢复了' + residenceResult.stamina + '点体力。');
    }

    // 5. Tent treatment
    var treatmentLogs = TreatmentSystem.processNight(state);
    for (var tl = 0; tl < treatmentLogs.length; tl++) {
      log.push(treatmentLogs[tl]);
    }

    // 6. Social updates
    SocialSystem.dailyAffinityUpdate(state);
    var pregnancies = SocialSystem.checkPregnancy(state);
    for (var i = 0; i < pregnancies.length; i++) {
      log.push(pregnancies[i].name + '怀孕了！');
      events.push({ type: 'pregnancy', member: pregnancies[i].name });
    }

    for (var i = 0; i < members.length; i++) {
      var m = members[i];
      if (m.relationships && m.relationships.pregnant && m.relationships.pregnancyDay) {
        var pregDays = day - m.relationships.pregnancyDay;
        if (pregDays >= 10) {
          var child = SocialSystem.processBirth(state, m);
          if (child) {
            log.push('喜讯！' + m.name + '生下了一个孩子：' + child.name + '！');
            events.push({ type: 'birth', mother: m.name, child: child.name });
          }
        }
      }
    }

    // 7. Guard shift
    var guardLogs = DefenseSystem.processGuardShift(state);
    for (var gl = 0; gl < guardLogs.length; gl++) {
      log.push(guardLogs[gl]);
    }

    // 8. Resolve active missions
    var activeMissions = MissionSystem.getActiveMissions(state).slice();
    var missionProgressEntries = [];
    for (var i = 0; i < activeMissions.length; i++) {
      var activeMission = activeMissions[i];
      var missionName = activeMission.mission && activeMission.mission.name || activeMission.missionId || '未知任务';
      var progress = MissionSystem.advanceMissionDay(state, activeMission);
      var dailyMissionLog = progress.dailyLog || [];
      missionProgressEntries.push({
        name: missionName,
        dailyLog: dailyMissionLog,
        completed: progress.completed,
        awaitingDecision: progress.awaitingDecision,
        remainingDays: progress.remainingDays || 0
      });
      if (!progress.completed) {
        events.push({ type: 'mission_progress', id: activeMission.missionId, remainingDays: progress.remainingDays });
        continue;
      }
      var missionResult = progress.result;
      if (missionResult && missionResult.log) {
        events.push({ type: 'mission', id: activeMission.missionId, result: missionResult });
      }
    }
    var missionProgressLog = formatMissionProgress(missionProgressEntries);
    for (var mpl = 0; mpl < missionProgressLog.length; mpl++) log.push(missionProgressLog[mpl]);

    // 9. Increment day
    state.day = day + 1;
    CanteenSystem.clearMealBuffs(state);
    if (state.stats) {
      state.stats.maxSurvivalDays = Math.max(state.stats.maxSurvivalDays || 0, state.day);
    }

    log.push('');
    log.push('天亮了，迎来了第' + state.day + '天。');

    // 10. Auto-save
    Storage.save(state);

    return { log: log, events: events, nightDay: day };
  },

  pickRandomEvent: function (context) {
    var availableEvents = [];
    context = context || {};
    for (var i = 0; i < Events.length; i++) {
      var isCalmNight = context.noThreat === true && context.defenseOutcome === 'secure';
      if (Events[i].requiresCalmNight && !isCalmNight) continue;
      availableEvents.push(Events[i]);
    }

    if (availableEvents.length === 0) return null;
    var totalWeight = 0;
    for (var i = 0; i < availableEvents.length; i++) {
      totalWeight += availableEvents[i].weight;
    }
    var roll = Math.random() * totalWeight;
    var cumulative = 0;
    for (var i = 0; i < availableEvents.length; i++) {
      cumulative += availableEvents[i].weight;
      if (roll < cumulative) {
        return availableEvents[i];
      }
    }
    return availableEvents[availableEvents.length - 1];
  },

  formatMissionProgress: function (entries) {
    return formatMissionProgress(entries);
  },

  getThreatChances: function (day) {
    return getThreatChances(day);
  },

  selectNightThreat: function (state) {
    return selectNightThreat(state);
  },

  _applyRaidLoot: function (state, loot, day) {
    if (!loot) return;
    var materials = loot.materials || {};
    var keys = Object.keys(materials);
    for (var i = 0; i < keys.length; i++) {
      if (materials[keys[i]] > 0) EconomySystem.addMaterial(state, keys[i], materials[keys[i]]);
    }
    if (loot.equipment) {
      var equipment = JSON.parse(JSON.stringify(loot.equipment));
      equipment.instanceId = equipment.id + '_raid_' + day + '_' + Math.floor(Math.random() * 100000);
      EconomySystem.addItem(state, equipment);
    }
  },

  _applyDamages: function (state, damages) {
    if (!damages) return;
    for (var i = 0; i < damages.length; i++) {
      var dmg = damages[i];
      if (dmg.type === 'material') {
        var detail = dmg.detail;
        for (var key in detail) {
          if (!detail.hasOwnProperty(key)) continue;
          if (!state.inventory) state.inventory = {};
          state.inventory[key] = Math.max(0, (state.inventory[key] || 0) + detail[key]);
        }
      } else if (dmg.type === 'injury') {
        var members = state.members || [];
        for (var j = 0; j < members.length; j++) {
          if (members[j].id === dmg.detail.memberId || members[j].charId === dmg.detail.memberId) {
            MemberSystem.applyInjury(members[j], dmg.detail.injuryType);
            break;
          }
        }
      }
    }
  }
};

module.exports = NightEventSystem;
