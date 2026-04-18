var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var BuildingSystem = require('./building');
var CombatSystem = require('./combat');
var missionData = require('../data/missions');

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getMissionById(id) {
  for (var i = 0; i < missionData.length; i++) {
    if (missionData[i].id === id) return missionData[i];
  }
  return null;
}

function hasScout(members) {
  for (var i = 0; i < members.length; i++) {
    if (members[i].specialty === 'scout') return true;
  }
  return false;
}

function hasLucky(members) {
  for (var i = 0; i < members.length; i++) {
    if (members[i].specialty === 'lucky') return true;
  }
  return false;
}

var MissionSystem = {
  getAvailableMissions: function(gameState) {
    var day = gameState.day || 1;
    var commandLevel = BuildingSystem.getLevel(gameState, 'command') || 0;
    var available = [];

    for (var i = 0; i < missionData.length; i++) {
      var m = missionData[i];
      if (day < m.unlockDay) continue;
      if (m.unlockCommandLevel && commandLevel < m.unlockCommandLevel) continue;

      if (m.type === 'special') {
        var alreadyActive = false;
        var actives = gameState.activeMissions || [];
        for (var j = 0; j < actives.length; j++) {
          if (actives[j].missionId === m.id) { alreadyActive = true; break; }
        }
        if (alreadyActive) continue;
        if (Math.random() > 0.3) continue;
      }

      available.push(m);
    }

    return available;
  },

  canDispatch: function(gameState, missionId, memberIds) {
    var mission = getMissionById(missionId);
    if (!mission) return { ok: false, reason: '任务不存在' };

    var slots = BuildingSystem.getMissionSlots(gameState);
    var actives = gameState.activeMissions || [];
    if (actives.length >= slots) return { ok: false, reason: '任务槽已满' };

    if (!memberIds || memberIds.length === 0) return { ok: false, reason: '至少需要1名成员' };
    if (memberIds.length > 4) return { ok: false, reason: '最多派遣4名成员' };

    var members = [];
    for (var i = 0; i < memberIds.length; i++) {
      var found = null;
      for (var j = 0; j < (gameState.members || []).length; j++) {
        if (gameState.members[j].id === memberIds[i]) { found = gameState.members[j]; break; }
      }
      if (!found) return { ok: false, reason: '成员不存在: ' + memberIds[i] };
      if (!MemberSystem.isAvailable(found)) return { ok: false, reason: found.name + '当前无法出战' };

      for (var k = 0; k < actives.length; k++) {
        var ids = actives[k].memberIds;
        for (var l = 0; l < ids.length; l++) {
          if (ids[l] === memberIds[i]) return { ok: false, reason: found.name + '正在执行任务' };
        }
      }

      members.push(found);
    }

    var teamPower = MemberSystem.getTeamPower(members);
    if (teamPower < mission.requiredPower * 0.5) {
      return { ok: false, reason: '队伍战力过低，太危险了' };
    }

    return { ok: true, members: members };
  },

  dispatch: function(gameState, missionId, memberIds) {
    var check = this.canDispatch(gameState, missionId, memberIds);
    if (!check.ok) return { success: false, reason: check.reason };

    var mission = getMissionById(missionId);
    for (var i = 0; i < check.members.length; i++) {
      MemberSystem.consumeStamina(check.members[i], mission.staminaCost);
      check.members[i].status = 'mission';
    }

    if (!gameState.activeMissions) gameState.activeMissions = [];
    gameState.activeMissions.push({
      missionId: missionId,
      memberIds: memberIds,
      startDay: gameState.day || 1
    });

    return { success: true, message: '队伍已出发执行: ' + mission.name };
  },

  getActiveMissions: function(gameState) {
    return gameState.activeMissions || [];
  },

  resolveMission: function(gameState, activeMission) {
    var mission = getMissionById(activeMission.missionId);
    if (!mission) return null;

    var members = [];
    for (var i = 0; i < activeMission.memberIds.length; i++) {
      for (var j = 0; j < (gameState.members || []).length; j++) {
        if (gameState.members[j].id === activeMission.memberIds[i]) {
          members.push(gameState.members[j]);
          break;
        }
      }
    }

    var teamPower = MemberSystem.getTeamPower(members);
    var scoutBonus = hasScout(members) ? 0.15 : 0;
    var luckyBonus = hasLucky(members);
    var adjustedEncounterRate = Math.max(0, mission.encounterRate - scoutBonus);
    var encountered = Math.random() < adjustedEncounterRate;

    var result = {
      success: true,
      log: [],
      rewards: {},
      injuries: [],
      battleResult: null
    };

    if (!encountered) {
      result.log.push('队伍顺利完成了' + mission.name + '，没有遭遇危险。');
      result.rewards = CombatSystem.calculateRewards(mission, 'great_victory');
      if (luckyBonus) {
        for (var key in result.rewards) {
          if (result.rewards.hasOwnProperty(key)) {
            result.rewards[key] = Math.floor(result.rewards[key] * 1.25);
          }
        }
        result.log.push('幸运加成！获得了额外物资。');
      }
    } else {
      var adjustedEnemyPower = mission.enemyPower * (1 + (gameState.day || 1) * 0.02);
      var winRate = CombatSystem.calculateWinRate(teamPower, adjustedEnemyPower);
      var battleResult = CombatSystem.rollBattle(winRate);
      result.battleResult = battleResult;

      var battleLog = this.generateBattleLog(mission, members, battleResult);
      for (var i = 0; i < battleLog.length; i++) {
        result.log.push(battleLog[i]);
      }

      result.rewards = CombatSystem.calculateRewards(mission, battleResult);
      if (luckyBonus && (battleResult === 'great_victory' || battleResult === 'narrow_victory')) {
        for (var key in result.rewards) {
          if (result.rewards.hasOwnProperty(key)) {
            result.rewards[key] = Math.floor(result.rewards[key] * 1.25);
          }
        }
      }

      result.injuries = CombatSystem.calculateInjuries(members, battleResult);
      result.success = battleResult === 'great_victory' || battleResult === 'narrow_victory';
    }

    for (var key in result.rewards) {
      if (!result.rewards.hasOwnProperty(key)) continue;
      if (key === 'money') {
        EconomySystem.addMoney(gameState, result.rewards[key]);
      } else {
        EconomySystem.addMaterial(gameState, key, result.rewards[key]);
      }
    }

    for (var i = 0; i < result.injuries.length; i++) {
      var inj = result.injuries[i];
      for (var j = 0; j < members.length; j++) {
        if (members[j].id === inj.memberId) {
          MemberSystem.applyInjury(members[j], inj.type);
          break;
        }
      }
    }

    for (var i = 0; i < members.length; i++) {
      if (members[i].status === 'mission') {
        members[i].status = members[i].injury ? 'injured' : 'idle';
      }
    }

    var idx = (gameState.activeMissions || []).indexOf(activeMission);
    if (idx !== -1) gameState.activeMissions.splice(idx, 1);

    if (mission.specialReward === 'free_recruit' && result.success) {
      result.log.push('成功救出了一名幸存者！可以免费招募。');
      gameState.freeRecruit = true;
    }

    return result;
  },

  generateBattleLog: function(mission, members, battleResult) {
    var log = [];
    var leader = members[0];
    var names = [];
    for (var i = 0; i < members.length; i++) names.push(members[i].name);
    var teamStr = names.join('、');

    log.push(teamStr + '抵达了' + mission.name + '的目标区域。');

    var encounterLines = [
      '前方发现一群丧尸挡住了去路！',
      '突然从暗处冲出大量丧尸！',
      '警报！四周出现了丧尸的身影！',
      '拐角处传来低吼声，丧尸群出现了！'
    ];
    log.push(pick(encounterLines));

    if (battleResult === 'great_victory') {
      log.push(leader.name + '指挥若定，队伍配合默契。');
      if (members.length > 1) {
        log.push(members[1].name + '的攻击精准有力，丧尸纷纷倒下。');
      }
      log.push('战斗结束，大获全胜！所有人毫发无损。');
      log.push('队伍搜集了大量物资满载而归。');
    } else if (battleResult === 'narrow_victory') {
      log.push('战斗异常激烈，' + leader.name + '拼尽全力抵挡。');
      if (members.length > 1) {
        var injured = members[Math.floor(Math.random() * members.length)];
        log.push(injured.name + '在混战中被丧尸抓伤。');
      }
      log.push('经过苦战，终于击退了丧尸群。');
      log.push('虽然有些狼狈，但任务勉强完成了。');
    } else if (battleResult === 'narrow_defeat') {
      log.push('丧尸数量超出预期，' + leader.name + '下令撤退！');
      if (members.length > 1) {
        log.push(members[members.length - 1].name + '为掩护队友受了重伤。');
      }
      log.push('队伍被迫放弃大部分物资，仓皇撤离。');
      log.push('任务失败，只带回了少量物资。');
    } else {
      log.push('丧尸的数量和力量远超想象！');
      log.push(leader.name + '拼死抵抗，但防线迅速崩溃。');
      if (members.length > 1) {
        log.push('多名队员在混乱中受伤，有人可能被感染...');
      }
      log.push('队伍溃败，几乎空手而归。这是一场灾难。');
    }

    return log;
  }
};

module.exports = MissionSystem;
