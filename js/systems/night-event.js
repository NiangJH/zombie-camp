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

var NightEventSystem = {
  processNight: function (state) {
    var log = [];
    var events = [];
    var day = state.day || 1;
    var members = state.members || [];

    log.push('【第' + day + '天 夜间报告】');

    // 1. Zombie attack
    var isHorde = day % 7 === 0;
    var isSuperHorde = state.endlessMode && day % 10 === 0;
    var attackPower = CombatSystem.getZombieAttackPower(day, isHorde);
    if (isSuperHorde) {
      attackPower = Math.floor(attackPower * 5);
      log.push('⚠️ 超级尸潮来袭！！！');
    }
    var defenseTotal = DefenseSystem.getDefenseTotal(state);
    var defenseResult = CombatSystem.generateNightDefense(state, defenseTotal, attackPower);

    for (var i = 0; i < defenseResult.log.length; i++) {
      log.push(defenseResult.log[i]);
    }
    this._applyDamages(state, defenseResult.damages);
    events.push({ type: 'defense', survived: defenseResult.survived });

    // 2. Random night event
    var nightEvent = this.pickRandomEvent();
    if (nightEvent) {
      var eventMsg = nightEvent.effect(state);
      if (eventMsg) {
        log.push('');
        log.push('【随机事件: ' + nightEvent.name + '】');
        log.push(eventMsg);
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
    for (var i = 0; i < activeMissions.length; i++) {
      var activeMission = activeMissions[i];
      var missionName = activeMission.mission && activeMission.mission.name || activeMission.missionId || '未知任务';
      var progress = MissionSystem.advanceMissionDay(state, activeMission);
      log.push('【任务途中: ' + missionName + '】');
      var dailyMissionLog = progress.dailyLog || [];
      for (var dl = 0; dl < dailyMissionLog.length; dl++) log.push(dailyMissionLog[dl]);
      if (!progress.completed) {
        log.push('任务继续进行，剩余' + progress.remainingDays + '天。');
        events.push({ type: 'mission_progress', id: activeMission.missionId, remainingDays: progress.remainingDays });
        continue;
      }
      var missionResult = progress.result;
      if (missionResult && missionResult.log) {
        log.push('');
        log.push('【任务完成: ' + missionName + '】');
        for (var j = 0; j < missionResult.log.length; j++) {
          log.push(missionResult.log[j]);
        }
        events.push({ type: 'mission', id: activeMission.missionId, result: missionResult });
      }
    }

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

  pickRandomEvent: function () {
    var totalWeight = 0;
    for (var i = 0; i < Events.length; i++) {
      totalWeight += Events[i].weight;
    }
    var roll = Math.random() * totalWeight;
    var cumulative = 0;
    for (var i = 0; i < Events.length; i++) {
      cumulative += Events[i].weight;
      if (roll < cumulative) {
        return Events[i];
      }
    }
    return Events[Events.length - 1];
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
