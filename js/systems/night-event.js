var CombatSystem = require('./combat');
var BuildingSystem = require('./building');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var SocialSystem = require('./social');
var MissionSystem = require('./mission');
var Events = require('../data/events');
var MissionData = require('../data/missions');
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
    var defenseTotal = BuildingSystem.getDefenseTotal(state);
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
    var foodResult = EconomySystem.consumeFood(state, members.length);
    log.push('');
    if (foodResult.fed) {
      log.push('消耗了' + members.length + '份食物，所有人吃饱了。');
    } else {
      log.push('食物不足！缺少' + foodResult.shortage + '份，所有人士气下降。');
      for (var i = 0; i < members.length; i++) {
        MemberSystem.updateMorale(members[i], -10);
      }
      events.push({ type: 'food_shortage', shortage: foodResult.shortage });
    }

    // 4. Stamina recovery for dormitory residents
    var staminaAmt = BuildingSystem.getStaminaRecovery(state);
    if (staminaAmt > 0) {
      var dormCap = BuildingSystem.getDormCapacity(state);
      var recovered = 0;
      for (var i = 0; i < members.length && recovered < dormCap; i++) {
        if (!members[i].injury && members[i].status !== 'guard') {
          MemberSystem.recoverStamina(members[i], staminaAmt);
          recovered++;
        }
      }
      if (recovered > 0) {
        log.push(recovered + '名成员在宿舍休息，恢复了' + staminaAmt + '点体力。');
      }
    }

    // 5. Heal check for tent patients
    var treatSlots = BuildingSystem.getTreatSlots(state);
    if (treatSlots > 0) {
      var healed = 0;
      for (var i = 0; i < members.length && healed < treatSlots; i++) {
        if (members[i].injury) {
          if (members[i].injury === 'light') {
            MemberSystem.healMember(members[i]);
            log.push(members[i].name + '的轻伤已经痊愈。');
            healed++;
          } else if (members[i].injury === 'heavy') {
            if (!members[i].healProgress) members[i].healProgress = 0;
            members[i].healProgress++;
            if (members[i].healProgress >= 3) {
              MemberSystem.healMember(members[i]);
              members[i].healProgress = 0;
              log.push(members[i].name + '的重伤经过治疗已经痊愈。');
            } else {
              log.push(members[i].name + '的重伤正在恢复中（' + members[i].healProgress + '/3）。');
            }
            healed++;
          } else if (members[i].injury === 'infected') {
            if (!members[i].healProgress) members[i].healProgress = 0;
            members[i].healProgress++;
            if (members[i].healProgress >= 5) {
              MemberSystem.healMember(members[i]);
              members[i].healProgress = 0;
              log.push(members[i].name + '的感染已被治愈！');
            } else {
              log.push(members[i].name + '正在接受感染治疗（' + members[i].healProgress + '/5）。');
            }
            healed++;
          }
        }
      }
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

    // 7. Guard stamina penalty
    for (var i = 0; i < members.length; i++) {
      if (members[i].status === 'guard') {
        MemberSystem.consumeStamina(members[i], 30);
        log.push(members[i].name + '值夜班守卫，消耗30点体力。');
      }
    }

    // 8. Resolve active missions
    var activeMissions = MissionSystem.getActiveMissions(state).slice();
    for (var i = 0; i < activeMissions.length; i++) {
      var activeMission = activeMissions[i];
      var missionName = '未知任务';
      for (var mi = 0; mi < MissionData.length; mi++) {
        if (MissionData[mi].id === activeMission.missionId) {
          missionName = MissionData[mi].name;
          break;
        }
      }
      var missionResult = MissionSystem.resolveMission(state, activeMission);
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
