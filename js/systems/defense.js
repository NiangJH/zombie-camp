var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');
var AMMO_NAMES = { lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹' };

function getMember(gameState, memberId) {
  var members = gameState.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId || members[i].charId === memberId) return members[i];
  }
  return null;
}

function getTower(gameState) {
  var tower = gameState.buildings && gameState.buildings.tower;
  if (!tower) return null;
  if (!tower.guards) tower.guards = [];
  return tower;
}

var DefenseSystem = {
  getGuardCapacity: function (gameState) {
    var tower = getTower(gameState);
    var data = tower && BuildingData.tower.levels[tower.level];
    return data ? data.guardSlots : 0;
  },

  getGuards: function (gameState) {
    var tower = getTower(gameState);
    if (!tower) return [];
    var valid = [];
    for (var i = 0; i < tower.guards.length; i++) {
      var member = getMember(gameState, tower.guards[i]);
      if (member && !member.injury) valid.push(member.id);
    }
    tower.guards = valid;
    return valid;
  },

  assignGuard: function (gameState, memberId) {
    var tower = getTower(gameState);
    var member = getMember(gameState, memberId);
    if (!tower || !member) return { success: false, reason: '成员不存在' };
    if (!MemberSystem.isAvailable(member)) return { success: false, reason: '成员当前无法站岗' };
    var guards = this.getGuards(gameState);
    if (guards.indexOf(member.id) !== -1) return { success: false, reason: '成员已经在站岗' };
    if (guards.length >= this.getGuardCapacity(gameState)) return { success: false, reason: '哨塔岗位已满' };
    tower.guards.push(member.id);
    member.status = 'guard';
    return { success: true };
  },

  removeGuard: function (gameState, memberId) {
    var tower = getTower(gameState);
    if (!tower) return false;
    var index = tower.guards.indexOf(memberId);
    if (index === -1) return false;
    tower.guards.splice(index, 1);
    var member = getMember(gameState, memberId);
    if (member && member.status === 'guard') member.status = member.injury ? 'injured' : 'idle';
    return true;
  },

  getDefenseTotal: function (gameState) {
    var tower = getTower(gameState);
    var towerData = tower && BuildingData.tower.levels[tower.level];
    var wall = gameState.buildings && gameState.buildings.wall;
    var wallData = wall && BuildingData.wall.levels[wall.level];
    var total = (towerData && towerData.defense || 0) + (wallData && wallData.defense || 0);
    var guards = this.getGuards(gameState);
    for (var i = 0; i < guards.length; i++) {
      var member = getMember(gameState, guards[i]);
      var guardBonus = MemberSystem.getTraitEffect(member, 'guardPowerPercent') / 100;
      total += Math.floor(MemberSystem.getCombatPower(member, gameState) * (towerData.guardPowerRate || 1) * (1 + guardBonus));
    }
    return total;
  },

  processGuardShift: function (gameState) {
    var guards = this.getGuards(gameState).slice();
    var logs = [];
    for (var i = 0; i < guards.length; i++) {
      var member = getMember(gameState, guards[i]);
      if (!member) continue;
      var weapon = member.equipment && member.equipment.weapon;
      if (weapon && weapon.firearm && weapon.ammoType && gameState.inventory && gameState.inventory[weapon.ammoType] > 0) {
        gameState.inventory[weapon.ammoType]--;
        logs.push(member.name + '站岗消耗1发' + (AMMO_NAMES[weapon.ammoType] || '弹药') + '。');
      }
      var staminaCost = MemberSystem.consumeStamina(member, 30);
      logs.push(member.name + '完成哨塔值守，消耗' + staminaCost + '点体力。');
      if (member.stamina < 30) {
        this.removeGuard(gameState, member.id);
        logs.push(member.name + '体力不足，已退出守卫岗位。');
      }
    }
    return logs;
  }
};

module.exports = DefenseSystem;
