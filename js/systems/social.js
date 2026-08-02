var Characters = require('../data/characters');
var MemberSystem = require('./member');
var ResidenceSystem = require('./residence');

var RARITY_ORDER = ['N', 'R', 'SR', 'SSR'];
var MARRIAGE_AFFINITY = 100;
var MARRIAGE_MORALE = 60;
var PREGNANCY_CHANCE = 0.30;
var PREGNANCY_MIN_DAYS = 10;
var CHILD_GROW_DAYS = 5;

function ensureRelationships(member) {
  if (!member.relationships) {
    member.relationships = { affinity: {}, spouse: null, children: [] };
  }
  if (!member.relationships.affinity) member.relationships.affinity = {};
  if (!member.relationships.children) member.relationships.children = [];
}

function pairKey(id1, id2) {
  return id1 < id2 ? id1 + ':' + id2 : id2 + ':' + id1;
}

function rarityIndex(rarity) {
  return RARITY_ORDER.indexOf(rarity);
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

var SocialSystem = {
  addAffinity: function (member1, member2, amount) {
    ensureRelationships(member1);
    ensureRelationships(member2);
    var id1 = member1.charId;
    var id2 = member2.charId;
    member1.relationships.affinity[id2] = (member1.relationships.affinity[id2] || 0) + amount;
    member2.relationships.affinity[id1] = (member2.relationships.affinity[id1] || 0) + amount;
  },

  getAffinity: function (member1, member2) {
    ensureRelationships(member1);
    return member1.relationships.affinity[member2.charId] || 0;
  },

  canMarry: function (member1, member2) {
    ensureRelationships(member1);
    ensureRelationships(member2);
    if (member1.relationships.spouse || member2.relationships.spouse) return false;
    if (member1.morale < MARRIAGE_MORALE || member2.morale < MARRIAGE_MORALE) return false;
    var affinity = member1.relationships.affinity[member2.charId] || 0;
    return affinity >= MARRIAGE_AFFINITY;
  },

  marry: function (member1, member2) {
    if (!this.canMarry(member1, member2)) return false;
    ensureRelationships(member1);
    ensureRelationships(member2);
    member1.relationships.spouse = member2.charId;
    member2.relationships.spouse = member1.charId;
    member1.relationships.marriedDay = member1.relationships.marriedDay || 0;
    member2.relationships.marriedDay = member2.relationships.marriedDay || 0;
    return true;
  },

  checkPregnancy: function (gameState) {
    var members = gameState.members || [];
    var currentDay = gameState.day || 1;
    var pregnancies = [];

    var checked = {};
    for (var i = 0; i < members.length; i++) {
      var m = members[i];
      ensureRelationships(m);
      if (!m.relationships.spouse) continue;

      var key = pairKey(m.charId, m.relationships.spouse);
      if (checked[key]) continue;
      checked[key] = true;

      var spouse = null;
      for (var j = 0; j < members.length; j++) {
        if (members[j].charId === m.relationships.spouse) {
          spouse = members[j];
          break;
        }
      }
      if (!spouse) continue;

      var marriedDay = m.relationships.marriedDay || 0;
      if (currentDay - marriedDay < PREGNANCY_MIN_DAYS) continue;

      if (m.relationships.pregnant || spouse.relationships.pregnant) continue;

      if (Math.random() < PREGNANCY_CHANCE) {
        var mother = m;
        if (Math.random() < 0.5) mother = spouse;
        mother.relationships.pregnant = true;
        mother.relationships.pregnancyDay = currentDay;
        pregnancies.push(mother);
      }
    }
    return pregnancies;
  },

  processBirth: function (gameState, mother) {
    ensureRelationships(mother);
    if (!mother.relationships.pregnant) return null;
    if (!ResidenceSystem.canRecruit(gameState)) return null;

    var members = gameState.members || [];
    var father = null;
    for (var i = 0; i < members.length; i++) {
      if (members[i].charId === mother.relationships.spouse) {
        father = members[i];
        break;
      }
    }
    if (!father) return null;

    var p1Idx = rarityIndex(mother.rarity);
    var p2Idx = rarityIndex(father.rarity);
    var maxIdx = Math.max(p1Idx, p2Idx);
    var childRarityIdx = Math.max(0, maxIdx - 1);
    if (Math.random() < 0.10) childRarityIdx = maxIdx;
    var childRarity = RARITY_ORDER[childRarityIdx];

    var specialty = Math.random() < 0.5 ? mother.specialty : father.specialty;

    var factor1 = randomRange(0.4, 0.6);
    var factor2 = randomRange(0.4, 0.6);
    var variance = function () { return Math.floor(randomRange(-3, 3)); };

    var mBase = mother.baseStats || mother.stats || { atk: 10, def: 10, hp: 50 };
    var fBase = father.baseStats || father.stats || { atk: 10, def: 10, hp: 50 };
    var childStats = {
      atk: Math.max(1, Math.floor(mBase.atk * factor1 + fBase.atk * factor2) + variance()),
      def: Math.max(1, Math.floor(mBase.def * factor1 + fBase.def * factor2) + variance()),
      hp: Math.max(10, Math.floor(mBase.hp * factor1 + fBase.hp * factor2) + variance())
    };

    var childId = 'child_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    var child = {
      charId: childId,
      name: mother.name.charAt(0) + father.name.charAt(0) + '的孩子',
      rarity: childRarity,
      specialty: specialty,
      desc: mother.name + '和' + father.name + '的孩子',
      baseStats: childStats,
      level: 1,
      exp: 0,
      stamina: 100,
      morale: 100,
      injury: null,
      equipment: { weapon: null, armor: null },
      status: 'growing',
      growDaysLeft: CHILD_GROW_DAYS,
      parents: [mother.charId, father.charId]
    };

    ensureRelationships(child);

    gameState.members.push(child);
    mother.relationships.children.push(childId);
    ensureRelationships(father);
    father.relationships.children.push(childId);

    mother.relationships.pregnant = false;
    delete mother.relationships.pregnancyDay;

    return child;
  },

  getRelationships: function (gameState) {
    var members = gameState.members || [];
    var marriages = [];
    var children = [];
    var seen = {};

    for (var i = 0; i < members.length; i++) {
      var m = members[i];
      ensureRelationships(m);

      if (m.relationships.spouse) {
        var key = pairKey(m.charId, m.relationships.spouse);
        if (!seen[key]) {
          seen[key] = true;
          marriages.push({ member1: m.charId, member2: m.relationships.spouse });
        }
      }

      if (m.parents) {
        children.push({ childId: m.charId, parents: m.parents });
      }
    }

    return { marriages: marriages, children: children };
  },

  dailyAffinityUpdate: function (gameState) {
    var members = gameState.members || [];
    for (var i = 0; i < members.length; i++) {
      for (var j = i + 1; j < members.length; j++) {
        if (members[i].status === 'growing' || members[j].status === 'growing') continue;
        this.addAffinity(members[i], members[j], 1);
      }
    }

    for (var k = 0; k < members.length; k++) {
      if (members[k].status === 'growing') {
        members[k].growDaysLeft = (members[k].growDaysLeft || 0) - 1;
        if (members[k].growDaysLeft <= 0) {
          members[k].status = 'idle';
        }
      }
    }
  }
};

module.exports = SocialSystem;
