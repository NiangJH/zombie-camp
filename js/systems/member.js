var Characters = require('../data/characters');

var SPECIALTY_BONUS = {
  warrior:  { label: '战斗专精', combatAtkPercent: 15 },
  doctor:   { label: '医疗专精', healEfficiency: 30 },
  artisan:  { label: '工匠专精', buildSpeed: 25 },
  scout:    { label: '侦察专精', exploreRange: 20 },
  chef:     { label: '烹饪专精', foodSave: 20 },
  leader:   { label: '领导专精', teamMoraleBoost: 10 },
  shooter:  { label: '射击专精', critRate: 20 },
  lucky:    { label: '幸运专精', dropBonus: 25 }
};

var MemberSystem = {
  createMember: function (charId) {
    var charData = null;
    for (var i = 0; i < Characters.length; i++) {
      if (Characters[i].id === charId) {
        charData = Characters[i];
        break;
      }
    }
    if (!charData) return null;

    return {
      id: charData.id,
      charId: charData.id,
      name: charData.name,
      rarity: charData.rarity,
      specialty: charData.specialty,
      age: charData.age || 25,
      desc: charData.desc,
      baseStats: {
        atk: charData.baseStats.atk,
        def: charData.baseStats.def,
        hp: charData.baseStats.hp
      },
      level: 1,
      exp: 0,
      stamina: 100,
      morale: 80,
      injury: null,
      equipment: { weapon: null, armor: null },
      status: 'idle',
      relationships: { spouse: null, children: [], affinity: {} }
    };
  },

  getEffectiveStats: function (member, gameState) {
    var base = member.baseStats || member.stats || { atk: 10, def: 10, hp: 50 };
    var stats = {
      atk: typeof base.atk === 'number' ? base.atk : 10,
      def: typeof base.def === 'number' ? base.def : 10,
      hp: typeof base.hp === 'number' ? base.hp : 50
    };

    var equipment = member.equipment || {};
    var slots = ['weapon', 'armor'];
    for (var s = 0; s < slots.length; s++) {
      var item = equipment[slots[s]];
      if (item && item.bonus) {
        if (item.firearm && (!gameState || !gameState.inventory || !gameState.inventory[item.ammoType])) continue;
        var keys = Object.keys(item.bonus);
        for (var k = 0; k < keys.length; k++) {
          stats[keys[k]] = (stats[keys[k]] || 0) + item.bonus[keys[k]];
        }
      }
    }

    return stats;
  },

  getCombatPower: function (member, gameState) {
    var s = this.getEffectiveStats(member, gameState);
    var power = s.atk + s.def + Math.floor(s.hp / 5);
    return Math.floor(power * (1 + (member.mealPowerBonus || 0)));
  },

  equipItem: function (member, item, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return null;
    if (!member.equipment) member.equipment = { weapon: null, armor: null };
    var previous = member.equipment[slot];
    member.equipment[slot] = item;
    return previous;
  },

  unequipItem: function (member, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return null;
    if (!member.equipment) member.equipment = { weapon: null, armor: null };
    var item = member.equipment[slot];
    member.equipment[slot] = null;
    return item;
  },

  applyInjury: function (member, type) {
    if (type !== 'light' && type !== 'heavy' && type !== 'infected') return;
    member.injury = type;
    member.status = 'injured';
    if (type === 'light') {
      member.stamina = Math.max(0, member.stamina - 20);
    } else if (type === 'heavy') {
      member.stamina = Math.max(0, member.stamina - 50);
    } else if (type === 'infected') {
      member.stamina = 0;
      member.morale = Math.max(0, member.morale - 30);
    }
  },

  healMember: function (member) {
    if (!member.injury) return false;
    member.injury = null;
    member.stamina = Math.min(100, member.stamina + 30);
    if (!member.status || member.status === 'injured') {
      member.status = 'idle';
    }
    return true;
  },

  isAvailable: function (member) {
    if (member.status && member.status !== 'idle') return false;
    if (member.injury) return false;
    if (member.stamina < 30) return false;
    return true;
  },

  consumeStamina: function (member, amount) {
    member.stamina = Math.max(0, member.stamina - amount);
  },

  recoverStamina: function (member, amount) {
    member.stamina = Math.min(100, member.stamina + amount);
  },

  updateMorale: function (member, delta) {
    member.morale = Math.max(0, Math.min(100, member.morale + delta));
  },

  getSpecialtyBonus: function (specialty) {
    return SPECIALTY_BONUS[specialty] || null;
  },

  getTeamPower: function (members, gameState) {
    var total = 0;
    for (var i = 0; i < members.length; i++) {
      total += this.getCombatPower(members[i], gameState);
    }
    return total;
  }
};

module.exports = MemberSystem;
