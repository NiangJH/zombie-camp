var Characters = require('../data/characters');
var StarSystem = require('./star');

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

function findCharacter(charId) {
  for (var i = 0; i < Characters.length; i++) {
    if (Characters[i].id === charId) return Characters[i];
  }
  return null;
}

function cloneValue(value) {
  if (!value || typeof value !== 'object') return value;
  return JSON.parse(JSON.stringify(value));
}

var MemberSystem = {
  createMember: function (charId) {
    var charData = findCharacter(charId);
    if (!charData) return null;

    return {
      id: charData.id,
      charId: charData.id,
      name: charData.name,
      rarity: charData.rarity,
      specialty: charData.specialty,
      age: charData.age || 25,
      desc: charData.desc,
      profileVersion: charData.profileVersion || 1,
      personality: charData.personality || '沉着务实',
      trait: cloneValue(charData.trait),
      traits: cloneValue(charData.traits || [charData.trait]),
      appearance: cloneValue(charData.appearance),
      baseStats: {
        atk: charData.baseStats.atk,
        def: charData.baseStats.def,
        hp: charData.baseStats.hp
      },
      level: 1,
      star: 1,
      exp: 0,
      stamina: 100,
      morale: 80,
      currentHp: charData.baseStats.hp,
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
    var starBonus = StarSystem.getBonus(member);
    stats.atk = Math.floor(stats.atk * (1 + starBonus.statPercent / 100));
    stats.def = Math.floor(stats.def * (1 + starBonus.statPercent / 100));
    stats.hp = Math.floor(stats.hp * (1 + starBonus.statPercent / 100));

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
    var traitBonus = this.getTraitEffect(member, 'combatPowerPercent') / 100;
    var shootingBonus = this.getTraitEffect(member, 'shootingAccuracyPercent') / 100;
    var healthRatio = this.getHealthRatio(member, gameState);
    var injuryMultiplier = member.injury === 'infected' ? 0.55 : (member.injury === 'heavy' ? 0.7 : (member.injury === 'light' ? 0.9 : 1));
    var healthMultiplier = 0.45 + healthRatio * 0.55;
    var starPowerBonus = StarSystem.getBonus(member).combatPowerPercent / 100;
    return Math.floor(power * (1 + (member.mealPowerBonus || 0)) * (1 + traitBonus + shootingBonus) * (1 + starPowerBonus) * injuryMultiplier * healthMultiplier);
  },

  getMaxHealth: function (member, gameState) {
    return Math.max(1, this.getEffectiveStats(member, gameState).hp || 1);
  },

  getCurrentHealth: function (member, gameState) {
    var maxHealth = this.getMaxHealth(member, gameState);
    if (typeof member.currentHp !== 'number') member.currentHp = maxHealth;
    member.currentHp = Math.max(0, Math.min(maxHealth, member.currentHp));
    return member.currentHp;
  },

  getHealthRatio: function (member, gameState) {
    return this.getCurrentHealth(member, gameState) / this.getMaxHealth(member, gameState);
  },

  damageHealth: function (member, amount, gameState) {
    var current = this.getCurrentHealth(member, gameState);
    member.currentHp = Math.max(0, current - Math.max(0, amount || 0));
    return member.currentHp;
  },

  recoverHealth: function (member, amount, gameState) {
    var maxHealth = this.getMaxHealth(member, gameState);
    member.currentHp = Math.min(maxHealth, this.getCurrentHealth(member, gameState) + Math.max(0, amount || 0));
    return member.currentHp;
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

  applyInjury: function (member, type, keepStatus) {
    if (type !== 'light' && type !== 'heavy' && type !== 'infected') return;
    var ranks = { light: 1, heavy: 2, infected: 3 };
    if (!member.injury || ranks[type] > ranks[member.injury]) member.injury = type;
    if (!keepStatus) member.status = 'injured';
    if (member.injury === 'light') {
      member.stamina = Math.max(0, member.stamina - 20);
      this.damageHealth(member, 6);
    } else if (member.injury === 'heavy') {
      member.stamina = Math.max(0, member.stamina - 50);
      this.damageHealth(member, 14);
    } else if (member.injury === 'infected') {
      member.stamina = 0;
      member.morale = Math.max(0, member.morale - 30);
      this.damageHealth(member, 20);
    }
  },

  treatFieldInjury: function (member, gameState) {
    if (!member.injury) return false;
    if (member.injury === 'infected') member.injury = 'heavy';
    else if (member.injury === 'heavy') member.injury = 'light';
    else member.injury = null;
    this.recoverHealth(member, Math.ceil(this.getMaxHealth(member, gameState) * 0.18), gameState);
    return true;
  },

  healMember: function (member) {
    if (!member.injury) return false;
    member.injury = null;
    member.stamina = Math.min(100, member.stamina + 30);
    this.recoverHealth(member, Math.ceil(this.getMaxHealth(member) * 0.5));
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
    var reduction = this.getTraitEffect(member, 'staminaCostReduction');
    var actual = Math.max(0, Math.ceil(amount * (1 - Math.min(50, reduction) / 100)));
    member.stamina = Math.max(0, member.stamina - actual);
    return actual;
  },

  recoverStamina: function (member, amount) {
    member.stamina = Math.min(100, member.stamina + amount);
  },

  updateMorale: function (member, delta) {
    if (delta < 0) {
      var lossReduction = Math.min(70, this.getTraitEffect(member, 'moraleLossReduction')) / 100;
      delta = Math.ceil(delta * (1 - lossReduction));
    }
    var floor = this.getTraitEffect(member, 'moraleFloor');
    member.morale = Math.max(floor, Math.min(100, member.morale + delta));
  },

  getSpecialtyBonus: function (specialty) {
    return SPECIALTY_BONUS[specialty] || null;
  },

  getCharacterData: function (charId) {
    return findCharacter(charId);
  },

  getVoiceLine: function (member, key) {
    var profile = member && findCharacter(member.charId || member.id);
    var voice = profile && profile.voice || member && member.voice;
    if (voice && voice[key]) return voice[key];
    var fallback = {
      contact: '营地，收到请回答。',
      decision: '把情况说清，我们再做决定。',
      travel: '保持队形，记住返程路线。',
      camp: '今晚也要有人把灯守住。'
    };
    return fallback[key] || '';
  },

  getTrait: function (member) {
    var traits = this.getTraits(member);
    return traits.length > 0 ? traits[0] : null;
  },

  getTraits: function (member) {
    if (!member) return [];
    if (member.traits && member.traits.length) return member.traits;
    var profile = findCharacter(member.charId || member.id);
    if (profile && profile.traits) return profile.traits;
    if (member.trait) return [member.trait];
    return profile && profile.trait ? [profile.trait] : [];
  },

  getUnlockedTraits: function (member) {
    var star = StarSystem.getStar(member);
    return this.getTraits(member).filter(function (trait) {
      return (trait.unlockStar || 1) <= star;
    });
  },

  getLockedTraits: function (member) {
    var star = StarSystem.getStar(member);
    return this.getTraits(member).filter(function (trait) {
      return (trait.unlockStar || 1) > star;
    });
  },

  getTraitEffect: function (member, key) {
    var traits = this.getUnlockedTraits(member);
    var value = 0;
    for (var i = 0; i < traits.length; i++) {
      var effect = traits[i].effects && traits[i].effects[key];
      if (typeof effect === 'number') value += effect;
    }
    value *= StarSystem.getBonus(member).traitMultiplier;
    if (key === 'staminaCostReduction') value += StarSystem.getBonus(member).staminaReduction;
    return value;
  },

  getMissionPower: function (member, gameState) {
    var bonus = this.getTraitEffect(member, 'missionPowerPercent') / 100;
    var staminaRatio = Math.max(0, Math.min(1, (member.stamina || 0) / 100));
    var moraleRatio = Math.max(0, Math.min(1, (member.morale || 0) / 100));
    var staminaMultiplier = 0.8 + staminaRatio * 0.2;
    var moraleMultiplier = 0.9 + moraleRatio * 0.1;
    return Math.floor(this.getCombatPower(member, gameState) * (1 + bonus) * staminaMultiplier * moraleMultiplier);
  },

  getTeamMissionPower: function (members, gameState) {
    var total = 0;
    for (var i = 0; i < members.length; i++) total += this.getMissionPower(members[i], gameState);
    return total;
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
