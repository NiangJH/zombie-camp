var Characters = require('../data/characters');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');

var RATES = { N: 0.60, R: 0.25, SR: 0.12, SSR: 0.03 };
var RARITY_ORDER = ['N', 'R', 'SR', 'SSR'];
var SINGLE_COST = 10;
var TEN_PULL_COST = 90;
var SR_PITY = 5;
var SSR_PITY = 10;

function getCharsByRarity(rarity) {
  var result = [];
  for (var i = 0; i < Characters.length; i++) {
    if (Characters[i].rarity === rarity) result.push(Characters[i]);
  }
  return result;
}

function getAvailableRarities(gameState) {
  var radioLevel = (gameState.buildings && gameState.buildings.radio) || 1;
  if (radioLevel >= 3) return ['N', 'R', 'SR', 'SSR'];
  if (radioLevel === 2) return ['N', 'R', 'SR'];
  return ['N', 'R'];
}

function initGachaState(gameState) {
  if (!gameState.gacha) {
    gameState.gacha = { totalPulls: 0, srPity: 0, ssrPity: 0, lastFreePullDay: 0 };
  }
  if (!gameState.members) gameState.members = [];
  if (!gameState.fragments) gameState.fragments = {};
}

function rollRarity(gameState) {
  var available = getAvailableRarities(gameState);
  var gacha = gameState.gacha;

  if (gacha.ssrPity >= SSR_PITY - 1 && available.indexOf('SSR') !== -1) return 'SSR';
  if (gacha.srPity >= SR_PITY - 1 && available.indexOf('SR') !== -1) return 'SR';

  var rand = Math.random();
  var cumulative = 0;

  for (var i = RARITY_ORDER.length - 1; i >= 0; i--) {
    var r = RARITY_ORDER[i];
    if (available.indexOf(r) === -1) continue;
    cumulative += RATES[r];
    if (rand < cumulative) return r;
  }
  return available[0];
}

function doPull(gameState) {
  var gacha = gameState.gacha;
  var rarity = rollRarity(gameState);
  var pool = getCharsByRarity(rarity);
  var char = pool[Math.floor(Math.random() * pool.length)];

  gacha.totalPulls++;

  if (rarity === 'SSR') {
    gacha.ssrPity = 0;
    gacha.srPity = 0;
  } else if (rarity === 'SR') {
    gacha.srPity = 0;
    gacha.ssrPity++;
  } else {
    gacha.srPity++;
    gacha.ssrPity++;
  }

  var isDuplicate = false;
  for (var i = 0; i < gameState.members.length; i++) {
    if (gameState.members[i].charId === char.id) {
      isDuplicate = true;
      break;
    }
  }

  if (isDuplicate) {
    var fragCount = { N: 5, R: 10, SR: 30, SSR: 80 };
    gameState.fragments[char.id] = (gameState.fragments[char.id] || 0) + (fragCount[rarity] || 5);
    return { duplicate: true, charId: char.id, name: char.name, rarity: rarity, fragments: fragCount[rarity] };
  }

  var member = MemberSystem.createMember(char.id);
  gameState.members.push(member);
  return member;
}

var GachaSystem = {
  canPull: function (gameState, count) {
    initGachaState(gameState);
    var cost = count === 10 ? TEN_PULL_COST : SINGLE_COST * count;
    return (gameState.gems || 0) >= cost;
  },

  pull: function (gameState, count) {
    initGachaState(gameState);
    var cost = count === 10 ? TEN_PULL_COST : SINGLE_COST * count;
    if (!EconomySystem.spendGems(gameState, cost)) return null;

    var results = [];
    for (var i = 0; i < count; i++) {
      results.push(doPull(gameState));
    }
    return results;
  },

  getPoolInfo: function (gameState) {
    initGachaState(gameState);
    var available = getAvailableRarities(gameState);
    var rates = {};
    for (var i = 0; i < available.length; i++) {
      rates[available[i]] = RATES[available[i]];
    }
    return {
      rates: rates,
      availableRarities: available,
      pityInfo: {
        srPity: gameState.gacha.srPity,
        srPityMax: SR_PITY,
        ssrPity: gameState.gacha.ssrPity,
        ssrPityMax: SSR_PITY
      }
    };
  },

  hasFreePull: function (gameState) {
    initGachaState(gameState);
    var radioLevel = (gameState.buildings && gameState.buildings.radio) || 1;
    if (radioLevel < 3) return false;
    return gameState.gacha.lastFreePullDay !== (gameState.day || 1);
  },

  useFreePull: function (gameState) {
    if (!this.hasFreePull(gameState)) return null;
    gameState.gacha.lastFreePullDay = gameState.day || 1;
    return doPull(gameState);
  }
};

module.exports = GachaSystem;
