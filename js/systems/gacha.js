var Characters = require('../data/characters');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var ResidenceSystem = require('./residence');

var RARITY_ORDER = ['N', 'R', 'SR', 'SSR'];
var RADIO_RATES = {
  1: { N: 0.64, R: 0.29, SR: 0.06, SSR: 0.01 },
  2: { N: 0.55, R: 0.30, SR: 0.12, SSR: 0.03 },
  3: { N: 0.45, R: 0.30, SR: 0.18, SSR: 0.07 },
  4: { N: 0.35, R: 0.30, SR: 0.23, SSR: 0.12 }
};
var SINGLE_COST = 10;
var TEN_PULL_COST = 90;
var SR_PITY = 10;
var SSR_PITY = 50;

function getCharsByRarity(rarity) {
  var result = [];
  for (var i = 0; i < Characters.length; i++) {
    if (Characters[i].rarity === rarity) result.push(Characters[i]);
  }
  return result;
}

function getRadioLevel(gameState) {
  var radio = gameState.buildings && gameState.buildings.radio;
  if (typeof radio === 'number') return radio;
  if (radio && typeof radio.level === 'number') return radio.level;
  return 1;
}

function getRates(gameState) {
  return RADIO_RATES[getRadioLevel(gameState)] || RADIO_RATES[1];
}

function initGachaState(gameState) {
  if (!gameState.gacha) {
    gameState.gacha = { totalPulls: 0, srPity: 0, ssrPity: 0, lastFreePullDay: 0 };
  }
  if (typeof gameState.gacha.totalPulls !== 'number') gameState.gacha.totalPulls = 0;
  if (typeof gameState.gacha.srPity !== 'number') gameState.gacha.srPity = 0;
  if (typeof gameState.gacha.ssrPity !== 'number') gameState.gacha.ssrPity = 0;
  if (typeof gameState.gacha.lastFreePullDay !== 'number') gameState.gacha.lastFreePullDay = 0;
  if (!gameState.members) gameState.members = [];
  if (!gameState.fragments) gameState.fragments = {};
}

function isValidPullCount(count) {
  return typeof count === 'number' && isFinite(count) && count >= 1 && count === Math.floor(count);
}

function rollRarity(gameState, minimumRarity) {
  var gacha = gameState.gacha;
  var rates = getRates(gameState);

  if (gacha.ssrPity >= SSR_PITY - 1) return 'SSR';
  if (gacha.srPity >= SR_PITY - 1) minimumRarity = 'SR';

  if (minimumRarity === 'SR') {
    var highRate = rates.SR + rates.SSR;
    return Math.random() < rates.SSR / highRate ? 'SSR' : 'SR';
  }

  var rand = Math.random();
  var cumulative = 0;
  for (var i = 0; i < RARITY_ORDER.length; i++) {
    var r = RARITY_ORDER[i];
    cumulative += rates[r];
    if (rand < cumulative) return r;
  }
  return 'N';
}

function addFragments(gameState, char, rarity, capacityFull) {
  var fragCount = { N: 5, R: 10, SR: 30, SSR: 80 };
  var count = fragCount[rarity] || 5;
  gameState.fragments[char.id] = (gameState.fragments[char.id] || 0) + count;
  return {
    duplicate: true,
    capacityFull: !!capacityFull,
    charId: char.id,
    name: char.name,
    rarity: rarity,
    fragments: count,
    totalFragments: gameState.fragments[char.id]
  };
}

function doPull(gameState, minimumRarity) {
  var gacha = gameState.gacha;
  var rarity = rollRarity(gameState, minimumRarity);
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
    if ((gameState.members[i].charId || gameState.members[i].id) === char.id) {
      isDuplicate = true;
      break;
    }
  }

  if (isDuplicate) {
    return addFragments(gameState, char, rarity, false);
  }
  if (!ResidenceSystem.canRecruit(gameState)) {
    return addFragments(gameState, char, rarity, true);
  }

  var member = MemberSystem.createMember(char.id);
  gameState.members.push(member);
  return member;
}

function performPull(gameState, count) {
  var results = [];
  var hasHighRarity = false;
  for (var i = 0; i < count; i++) {
    var guarantee = count === 10 && i === 9 && !hasHighRarity ? 'SR' : null;
    var result = doPull(gameState, guarantee);
    results.push(result);
    if (result.rarity === 'SR' || result.rarity === 'SSR') hasHighRarity = true;
  }
  return results;
}

var GachaSystem = {
  canPull: function (gameState, count) {
    if (!isValidPullCount(count)) return false;
    initGachaState(gameState);
    var cost = count === 10 ? TEN_PULL_COST : SINGLE_COST * count;
    return (gameState.gems || 0) >= cost;
  },

  pull: function (gameState, count) {
    if (!isValidPullCount(count)) return null;
    initGachaState(gameState);
    var cost = count === 10 ? TEN_PULL_COST : SINGLE_COST * count;
    if (!EconomySystem.spendGems(gameState, cost)) return null;

    return performPull(gameState, count);
  },

  useRewardedTenPull: function (gameState) {
    initGachaState(gameState);
    return performPull(gameState, 10);
  },

  getPoolInfo: function (gameState) {
    initGachaState(gameState);
    var rates = getRates(gameState);
    return {
      rates: rates,
      availableRarities: RARITY_ORDER.slice(),
      singleCost: SINGLE_COST,
      tenPullCost: TEN_PULL_COST,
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
    var radioLevel = getRadioLevel(gameState);
    if (radioLevel < 3) return false;
    return gameState.gacha.lastFreePullDay !== (gameState.day || 1);
  },

  useFreePull: function (gameState) {
    if (!this.hasFreePull(gameState)) return null;
    gameState.gacha.lastFreePullDay = gameState.day || 1;
    return doPull(gameState);
  },

  useMissionRecruit: function (gameState) {
    initGachaState(gameState);
    if (!gameState.freeRecruit) return null;
    gameState.freeRecruit = false;
    return doPull(gameState);
  }
};

module.exports = GachaSystem;
