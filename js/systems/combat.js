var MemberSystem = require('./member');

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

var CombatSystem = {
  calculateWinRate: function(teamPower, enemyPower) {
    if (teamPower + enemyPower <= 0) return 0.5;
    return teamPower / (teamPower + enemyPower);
  },

  rollBattle: function(winRate) {
    var roll = Math.random();
    if (winRate > 0.7 && roll < winRate) return 'great_victory';
    if (roll < winRate) return 'narrow_victory';
    if (winRate > 0.3) return 'narrow_defeat';
    return 'crushing_defeat';
  },

  calculateRewards: function(mission, battleResult) {
    var rewards = {};
    var multiplier = 1;

    if (battleResult === 'great_victory') multiplier = 1.5;
    else if (battleResult === 'narrow_victory') multiplier = 1;
    else if (battleResult === 'narrow_defeat') multiplier = 0.3;
    else multiplier = 0;

    var rewardDef = mission.rewards;
    for (var key in rewardDef) {
      if (!rewardDef.hasOwnProperty(key)) continue;
      var range = rewardDef[key];
      var base = randInt(range[0], range[1]);
      var final = Math.floor(base * multiplier);
      if (final > 0) rewards[key] = final;
    }

    return rewards;
  },

  calculateInjuries: function(members, battleResult) {
    var injuries = [];
    if (!members || members.length === 0 || battleResult === 'great_victory') return injuries;

    var pool = members.slice();
    if (battleResult === 'narrow_victory') {
      var count = randInt(1, Math.min(2, pool.length));
      for (var i = 0; i < count; i++) {
        var idx = Math.floor(Math.random() * pool.length);
        injuries.push({ memberId: pool[idx].id, type: 'light' });
        pool.splice(idx, 1);
        if (pool.length === 0) break;
      }
    } else if (battleResult === 'narrow_defeat') {
      var count = randInt(1, Math.min(2, pool.length));
      for (var i = 0; i < count; i++) {
        var idx = Math.floor(Math.random() * pool.length);
        injuries.push({ memberId: pool[idx].id, type: 'heavy' });
        pool.splice(idx, 1);
        if (pool.length === 0) break;
      }
    } else if (battleResult === 'crushing_defeat') {
      for (var i = 0; i < pool.length; i++) {
        var roll = Math.random();
        var type;
        if (roll < 0.15) type = 'infected';
        else if (roll < 0.5) type = 'heavy';
        else type = 'light';
        injuries.push({ memberId: pool[i].id, type: type });
      }
    }

    return injuries;
  },

  getZombieAttackPower: function(day, isHorde) {
    var base = 50 + day * 5;
    return isHorde ? base * 3 : base;
  },

  generateNightDefense: function(gameState, defenseTotal, attackPower) {
    var log = [];
    var damages = [];
    var ratio = defenseTotal / (defenseTotal + attackPower);
    var roll = Math.random();
    var survived = roll < ratio + 0.1;
    var isHorde = gameState.day % 7 === 0;

    if (isHorde) {
      log.push('【尸潮来袭！】大量丧尸向营地涌来！');
    } else {
      log.push('夜幕降临，丧尸开始靠近营地...');
    }

    log.push('营地防御力: ' + defenseTotal + ' | 丧尸攻击力: ' + attackPower);

    if (survived) {
      if (ratio > 0.7) {
        log.push('防御工事坚固，丧尸几乎无法靠近。');
        log.push('营地安然度过了这一夜。');
      } else if (ratio > 0.4) {
        log.push('丧尸冲击了防线，经过激烈战斗成功击退。');
        var foodLoss = randInt(2, 5);
        damages.push({ type: 'material', detail: { food: -foodLoss } });
        log.push('战斗中损失了' + foodLoss + '次进食机会。');
      } else {
        log.push('防线差点被突破！勉强守住了营地。');
        var foodLoss = randInt(5, 10);
        var woodLoss = randInt(3, 6);
        damages.push({ type: 'material', detail: { food: -foodLoss, wood: -woodLoss } });
        log.push('损失了' + foodLoss + '次进食机会和' + woodLoss + '木材。');

        if (gameState.members && gameState.members.length > 0) {
          var unlucky = pick(gameState.members);
          damages.push({ type: 'injury', detail: { memberId: unlucky.id, injuryType: 'light' } });
          log.push(unlucky.name + '在防御战中受了轻伤。');
        }
      }
    } else {
      log.push('丧尸突破了防线！营地遭到严重破坏！');
      var foodLoss = randInt(10, 20);
      var woodLoss = randInt(5, 10);
      damages.push({ type: 'material', detail: { food: -foodLoss, wood: -woodLoss } });
      log.push('损失了' + foodLoss + '次进食机会和' + woodLoss + '木材。');

      if (gameState.members) {
        var injuredCount = Math.min(randInt(1, 3), gameState.members.length);
        var pool = gameState.members.slice();
        for (var i = 0; i < injuredCount; i++) {
          var idx = Math.floor(Math.random() * pool.length);
          var m = pool[idx];
          var injType = Math.random() < 0.3 ? 'heavy' : 'light';
          damages.push({ type: 'injury', detail: { memberId: m.id, injuryType: injType } });
          log.push(m.name + '受了' + (injType === 'heavy' ? '重伤' : '轻伤') + '！');
          pool.splice(idx, 1);
          if (pool.length === 0) break;
        }
      }
    }

    return { survived: survived, log: log, damages: damages };
  }
};

module.exports = CombatSystem;
