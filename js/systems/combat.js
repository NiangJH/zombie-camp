var MemberSystem = require('./member');
var Items = require('../data/items');

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getCampMembers(gameState) {
  var members = gameState.members || [];
  return members.filter(function (member) { return member.status !== 'mission'; });
}

function getRaidEquipment(day) {
  var groups = [Items.weapons, Items.armors];
  var pool = [];
  for (var g = 0; g < groups.length; g++) {
    for (var i = 0; i < groups[g].length; i++) {
      if (groups[g][i].tier === 'N' || (day >= 8 && groups[g][i].tier === 'R')) pool.push(groups[g][i]);
    }
  }
  return pool.length > 0 ? clone(pick(pool)) : null;
}

function formatRaidLoot(loot) {
  var names = {
    steel: '钢铁', cloth: '布料', food: '任务口粮', medkit: '医疗包',
    lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹'
  };
  var parts = [];
  var keys = Object.keys(loot.materials || {});
  for (var i = 0; i < keys.length; i++) {
    if (loot.materials[keys[i]] > 0) parts.push((names[keys[i]] || keys[i]) + '+' + loot.materials[keys[i]]);
  }
  if (loot.equipment) parts.push(loot.equipment.name + '×1');
  return parts.join('、');
}

function interpolate(value, start, end, min, max) {
  if (end <= start) return max;
  return min + (value - start) / (end - start) * (max - min);
}

function getBreachChance(defenseTotal, attackPower) {
  if (attackPower <= 0) return 0;
  if (defenseTotal <= 0) return 0.95;

  var pressure = attackPower / defenseTotal;
  if (pressure <= 0.45) return 0;
  if (pressure <= 0.7) return interpolate(pressure, 0.45, 0.7, 0, 0.04);
  if (pressure <= 1) return interpolate(pressure, 0.7, 1, 0.04, 0.18);
  if (pressure <= 1.3) return interpolate(pressure, 1, 1.3, 0.18, 0.42);
  if (pressure <= 1.8) return interpolate(pressure, 1.3, 1.8, 0.42, 0.72);
  return Math.min(0.92, interpolate(pressure, 1.8, 2.8, 0.72, 0.92));
}

function getCappedLoss(gameState, material, min, max) {
  var inventory = gameState.inventory || {};
  var available = Math.max(0, inventory[material] || 0);
  if (available === 0 || max <= 0) return 0;
  min = Math.max(0, Math.min(min, max));
  return Math.min(available, randInt(min, max));
}

function addMaterialDamage(damages, foodLoss, woodLoss) {
  var detail = {};
  if (foodLoss > 0) detail.food = -foodLoss;
  if (woodLoss > 0) detail.wood = -woodLoss;
  if (foodLoss > 0 || woodLoss > 0) {
    damages.push({ type: 'material', detail: detail });
  }
}

function describeLoss(foodLoss, woodLoss) {
  var parts = [];
  if (foodLoss > 0) parts.push(foodLoss + '次进食机会');
  if (woodLoss > 0) parts.push(woodLoss + '木材');
  if (parts.length === 0) return '物资储备未受进一步损失。';
  return '损失了' + parts.join('和') + '。';
}

function getCampaignThreatBase(day) {
  day = Math.max(1, day || 1);
  var campaignDay = Math.min(45, day);
  var elapsed = campaignDay - 1;
  var base = 38 + elapsed * 2.8 + elapsed * elapsed * 0.035;
  if (day > 45) base += (day - 45) * 7;
  return Math.floor(base);
}

var CombatSystem = {
  calculateWinRate: function(teamPower, enemyPower) {
    if (teamPower + enemyPower <= 0) return 0.5;
    if (enemyPower <= 0) return 0.98;
    if (teamPower <= 0) return 0.05;

    var ratio = teamPower / enemyPower;
    if (ratio <= 0.5) return interpolate(ratio, 0, 0.5, 0.05, 0.20);
    if (ratio <= 0.75) return interpolate(ratio, 0.5, 0.75, 0.20, 0.45);
    if (ratio <= 1) return interpolate(ratio, 0.75, 1, 0.45, 0.70);
    if (ratio <= 1.25) return interpolate(ratio, 1, 1.25, 0.70, 0.84);
    if (ratio <= 1.5) return interpolate(ratio, 1.25, 1.5, 0.84, 0.92);
    return Math.min(0.97, interpolate(ratio, 1.5, 2, 0.92, 0.97));
  },

  rollBattle: function(winRate) {
    var roll = Math.random();
    if (roll < winRate) {
      if (winRate >= 0.75 && roll < winRate * 0.65) return 'great_victory';
      return 'narrow_victory';
    }
    if (winRate >= 0.35 || roll < 0.9) return 'narrow_defeat';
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
    day = Math.max(1, day || 1);
    var base = getCampaignThreatBase(day);
    if (!isHorde) return base;

    var multiplier = 1.45 + Math.min(0.90, (day - 1) * 0.017);
    return Math.floor(base * multiplier);
  },

  getNightThreatForecast: function(day) {
    day = Math.max(1, day || 1);
    var zombie = this.getZombieAttackPower(day, false);
    var horde = this.getZombieAttackPower(day, true);
    var raider = day < 4 ? 0 : this.getRaiderAttackPower(day);
    return {
      min: raider > 0 ? Math.min(zombie, raider) : zombie,
      max: Math.max(zombie, horde, raider),
      zombie: zombie,
      horde: horde,
      raider: raider
    };
  },

  getZombieWaveLabel: function(day, isHorde) {
    if (!isHorde) return '零散尸群';
    if (day <= 14) return '小型尸潮';
    if (day <= 35) return '中型尸潮';
    return '大型尸潮';
  },

  generateNightDefense: function(gameState, defenseTotal, attackPower, options) {
    var log = [];
    var damages = [];
    var day = Math.max(1, gameState.day || 1);
    var dayStage = Math.min(5, Math.floor((day - 1) / 10));
    var pressure = defenseTotal > 0 ? attackPower / defenseTotal : attackPower > 0 ? 99 : 0;
    var breachChance = getBreachChance(defenseTotal, attackPower);
    var roll = Math.random();
    var survived = roll >= breachChance;
    var isHorde = options && typeof options.isHorde === 'boolean' ? options.isHorde : day % 7 === 0;
    var outcome = survived ? (pressure <= 0.55 ? 'secure' : pressure <= 0.9 ? 'pressured' : 'strained') : 'breached';
    var waveLabel = this.getZombieWaveLabel(day, isHorde);

    if (isHorde) {
      log.push('【' + waveLabel + '来袭！】成群丧尸向营地涌来！');
    } else {
      log.push('夜幕降临，' + waveLabel + '开始靠近营地...');
    }

    log.push('营地防御力: ' + defenseTotal + ' | 丧尸攻击力: ' + attackPower);
    log.push('防线压力: ' + Math.round(pressure * 100) + '% | 突破风险: ' + Math.round(breachChance * 100) + '%');

    if (survived) {
      if (outcome === 'secure') {
        log.push('防御工事坚固，丧尸几乎无法靠近。');
        log.push('营地安然度过了这一夜。');
      } else if (outcome === 'pressured') {
        log.push('丧尸冲击了防线，经过激烈战斗成功击退。');
        var foodLoss = getCappedLoss(gameState, 'food', 0, 1 + dayStage + (isHorde ? 1 : 0));
        addMaterialDamage(damages, foodLoss, 0);
        log.push(describeLoss(foodLoss, 0));
      } else {
        log.push('防线差点被突破！勉强守住了营地。');
        var foodLoss = getCappedLoss(gameState, 'food', 1, 2 + dayStage + (isHorde ? 1 : 0));
        var woodLoss = getCappedLoss(gameState, 'wood', 0, 1 + dayStage + (isHorde ? 1 : 0));
        addMaterialDamage(damages, foodLoss, woodLoss);
        log.push(describeLoss(foodLoss, woodLoss));

        var strainedInjuryChance = Math.min(0.65, 0.15 + dayStage * 0.08 + Math.max(0, pressure - 0.9) * 0.25);
        var campMembers = getCampMembers(gameState);
        if (campMembers.length > 0 && Math.random() < strainedInjuryChance) {
          var unlucky = pick(campMembers);
          damages.push({ type: 'injury', detail: { memberId: unlucky.id, injuryType: 'light' } });
          log.push(unlucky.name + '在防御战中受了轻伤。');
        }
      }
    } else {
      log.push('丧尸突破了防线！守备队正在组织营地撤退与反击！');
      var foodLoss = getCappedLoss(gameState, 'food', 1 + dayStage, 3 + dayStage * 2 + (isHorde ? 1 : 0));
      var woodLoss = getCappedLoss(gameState, 'wood', dayStage > 0 ? 1 : 0, 1 + dayStage + (isHorde ? 1 : 0));
      addMaterialDamage(damages, foodLoss, woodLoss);
      log.push(describeLoss(foodLoss, woodLoss));

      var injuryChance = Math.min(0.9, 0.4 + dayStage * 0.08 + Math.min(0.25, pressure * 0.1));
      var campMembers = getCampMembers(gameState);
      if (campMembers.length > 0 && Math.random() < injuryChance) {
        var maxInjured = Math.min(campMembers.length, 1 + Math.floor(dayStage / 2));
        var injuredCount = randInt(1, maxInjured);
        var pool = campMembers.slice();
        for (var i = 0; i < injuredCount; i++) {
          var idx = Math.floor(Math.random() * pool.length);
          var m = pool[idx];
          var heavyChance = Math.min(0.45, 0.05 + dayStage * 0.07 + (pressure > 1.3 ? 0.12 : 0));
          var injType = Math.random() < heavyChance ? 'heavy' : 'light';
          damages.push({ type: 'injury', detail: { memberId: m.id, injuryType: injType } });
          log.push(m.name + '受了' + (injType === 'heavy' ? '重伤' : '轻伤') + '！');
          pool.splice(idx, 1);
          if (pool.length === 0) break;
        }
      }
    }

    return {
      survived: survived,
      outcome: outcome,
      pressure: pressure,
      breachChance: breachChance,
      waveLabel: waveLabel,
      log: log,
      damages: damages
    };
  },

  getRaiderAttackPower: function(day) {
    day = Math.max(1, day || 1);
    var campaignDay = Math.min(45, day);
    var elapsed = campaignDay - 1;
    var power = 44 + elapsed * 2.7 + elapsed * elapsed * 0.025;
    if (day > 45) power += (day - 45) * 6;
    return Math.floor(power);
  },

  generateRaiderDefense: function(gameState, defenseTotal, attackPower) {
    var log = ['【敌对势力入侵】武装掠夺者趁夜逼近营地！'];
    var damages = [];
    var day = Math.max(1, gameState.day || 1);
    var dayStage = Math.min(5, Math.floor((day - 1) / 10));
    var pressure = defenseTotal > 0 ? attackPower / defenseTotal : attackPower > 0 ? 99 : 0;
    var breachChance = getBreachChance(defenseTotal, attackPower);
    var survived = Math.random() >= breachChance;
    var outcome = survived ? (pressure <= 0.55 ? 'secure' : pressure <= 0.9 ? 'pressured' : 'strained') : 'breached';
    var loot = { materials: {}, equipment: null };

    log.push('营地防御力: ' + defenseTotal + ' | 敌对势力战力: ' + attackPower);
    log.push('防线压力: ' + Math.round(pressure * 100) + '% | 失守风险: ' + Math.round(breachChance * 100) + '%');

    if (survived) {
      log.push(outcome === 'secure'
        ? '守备队提前发现敌踪，以交叉火力击溃了入侵者。'
        : '守备队经过交火击退了入侵者，营地防线仍然完整。');
      loot.materials.steel = randInt(1, 2 + dayStage);
      loot.materials.cloth = randInt(1, 2 + dayStage);
      if (Math.random() < 0.65) {
        var ammoType = day >= 12 && Math.random() < 0.45 ? 'rifleAmmo' : 'lightAmmo';
        loot.materials[ammoType] = randInt(1, 3 + dayStage);
      }
      if (Math.random() < Math.min(0.45, 0.25 + dayStage * 0.04)) {
        loot.equipment = getRaidEquipment(day);
      }
      log.push('清理战场后缴获：' + formatRaidLoot(loot) + '。');
    } else {
      log.push('敌对势力突破外围防线，抢走部分储备后撤离！');
      var foodLoss = getCappedLoss(gameState, 'food', 1, 2 + dayStage);
      var medkitLoss = getCappedLoss(gameState, 'medkit', 0, 1 + Math.floor(dayStage / 2));
      var steelLoss = getCappedLoss(gameState, 'steel', 0, 1 + dayStage);
      var detail = {};
      if (foodLoss > 0) detail.food = -foodLoss;
      if (medkitLoss > 0) detail.medkit = -medkitLoss;
      if (steelLoss > 0) detail.steel = -steelLoss;
      if (Object.keys(detail).length > 0) damages.push({ type: 'material', detail: detail });
      var lossParts = [];
      if (foodLoss > 0) lossParts.push(foodLoss + '份任务口粮');
      if (medkitLoss > 0) lossParts.push(medkitLoss + '个医疗包');
      if (steelLoss > 0) lossParts.push(steelLoss + '钢铁');
      log.push(lossParts.length > 0 ? '物资损失：' + lossParts.join('、') + '。' : '仓库及时封锁，物资没有进一步损失。');

      var defenders = getCampMembers(gameState);
      if (defenders.length > 0 && Math.random() < Math.min(0.8, 0.35 + pressure * 0.18)) {
        var injured = pick(defenders);
        var injuryType = pressure > 1.35 && Math.random() < 0.35 ? 'heavy' : 'light';
        damages.push({ type: 'injury', detail: { memberId: injured.id, injuryType: injuryType } });
        log.push(injured.name + '在抵抗入侵时受到' + (injuryType === 'heavy' ? '重伤' : '轻伤') + '。');
      }
    }

    return {
      survived: survived,
      outcome: outcome,
      pressure: pressure,
      breachChance: breachChance,
      log: log,
      damages: damages,
      loot: loot
    };
  }
};

module.exports = CombatSystem;
