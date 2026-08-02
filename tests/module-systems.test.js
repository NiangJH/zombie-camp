'use strict';

var assert = require('assert');
var Storage = require('../js/core/storage');
var CombatSystem = require('../js/systems/combat');
var GachaSystem = require('../js/systems/gacha');
var MemberSystem = require('../js/systems/member');
var MerchantSystem = require('../js/systems/merchant');
var MissionSystem = require('../js/systems/mission');
var ResidenceSystem = require('../js/systems/residence');
var TreatmentSystem = require('../js/systems/treatment');
var DefenseSystem = require('../js/systems/defense');
var CanteenSystem = require('../js/systems/canteen');
var WorkshopSystem = require('../js/systems/workshop');
var BuildingSystem = require('../js/systems/building');
var SalvageSystem = require('../js/systems/salvage');

var failures = 0;

function test(name, fn) {
  try {
    fn();
    console.log('PASS ' + name);
  } catch (error) {
    failures++;
    console.error('FAIL ' + name);
    console.error(error.stack || error);
  }
}

function freshState() {
  return Storage.getDefaultState();
}

function withRandom(value, fn) {
  var original = Math.random;
  Math.random = function () { return value; };
  try {
    return fn();
  } finally {
    Math.random = original;
  }
}

test('new game uses version 2 building capacities', function () {
  var state = freshState();

  assert.strictEqual(state.version, '2.0');
  assert.strictEqual(ResidenceSystem.getCapacity(state), 20);
  assert.strictEqual(DefenseSystem.getGuardCapacity(state), 3);
  assert.strictEqual(state.buildings.command.level, 1);
});

test('building upgrade preview reports material shortages', function () {
  var state = freshState();
  var preview = BuildingSystem.getUpgradePreview(state, 'dormitory');

  assert.strictEqual(preview.currentLevel, 1);
  assert.strictEqual(preview.nextLevel, 2);
  assert.strictEqual(preview.canUpgrade, false);
  assert.strictEqual(preview.materials[0].material, 'wood');
  assert.strictEqual(preview.materials[0].missing, 5);
});

test('salvage provides targeted upgrade material with daily limit', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  state.members.push(member);
  var woodBefore = state.inventory.wood;
  var foodBefore = state.inventory.food;
  var result = withRandom(0, function () { return SalvageSystem.salvage(state, member.id, 'wood'); });

  assert.strictEqual(result.success, true);
  assert.strictEqual(state.inventory.wood, woodBefore + 6);
  assert.strictEqual(state.inventory.food, foodBefore - 1);
  assert.strictEqual(member.stamina, 80);
  assert.strictEqual(SalvageSystem.getRemainingRuns(state), 1);
  member.stamina = 100;
  withRandom(0, function () { SalvageSystem.salvage(state, member.id, 'cloth'); });
  assert.strictEqual(SalvageSystem.getRemainingRuns(state), 0);
  assert.strictEqual(SalvageSystem.salvage(state, member.id, 'steel').success, false);
});

test('building upgrade spends the previewed materials', function () {
  var state = freshState();
  state.inventory.wood = 15;
  state.inventory.cloth = 15;

  assert.strictEqual(BuildingSystem.canUpgrade(state, 'dormitory'), true);
  assert.strictEqual(BuildingSystem.upgrade(state, 'dormitory'), true);
  assert.strictEqual(state.buildings.dormitory.level, 2);
  assert.strictEqual(state.inventory.wood, 0);
  assert.strictEqual(state.inventory.cloth, 0);
});

test('radio upgrades increase SR and SSR rates', function () {
  var low = freshState();
  var high = freshState();
  high.buildings.radio.level = 4;

  var lowRates = GachaSystem.getPoolInfo(low).rates;
  var highRates = GachaSystem.getPoolInfo(high).rates;
  assert.ok(highRates.SR > lowRates.SR);
  assert.ok(highRates.SSR > lowRates.SSR);
});

test('ten pull always contains SR or SSR', function () {
  var state = freshState();
  state.gems = 90;
  var results = withRandom(0.1, function () { return GachaSystem.pull(state, 10); });
  var hasHighRarity = false;
  for (var i = 0; i < results.length; i++) {
    if (results[i].rarity === 'SR' || results[i].rarity === 'SSR') hasHighRarity = true;
  }

  assert.strictEqual(results.length, 10);
  assert.strictEqual(hasHighRarity, true);
  assert.strictEqual(state.gems, 0);
});

test('full dormitory converts new recruit to fragments', function () {
  var state = freshState();
  state.gems = 10;
  for (var i = 0; i < 20; i++) state.members.push({ id: 'dummy_' + i, charId: 'dummy_' + i });
  var result = withRandom(0.2, function () { return GachaSystem.pull(state, 1)[0]; });

  assert.strictEqual(result.capacityFull, true);
  assert.strictEqual(state.members.length, 20);
});

test('mission recruit consumes reward without spending gems', function () {
  var state = freshState();
  state.gems = 0;
  state.freeRecruit = true;
  var result = GachaSystem.useMissionRecruit(state);

  assert.ok(result);
  assert.strictEqual(state.freeRecruit, false);
  assert.strictEqual(state.members.length, 1);
  assert.strictEqual(state.gems, 0);
});

test('tent only heals admitted patients at configured speed', function () {
  var state = freshState();
  state.buildings.tent.level = 2;
  var member = MemberSystem.createMember('char_021');
  state.members.push(member);
  MemberSystem.applyInjury(member, 'heavy');

  assert.strictEqual(TreatmentSystem.admit(state, member.id).success, true);
  TreatmentSystem.processNight(state);
  TreatmentSystem.processNight(state);
  assert.strictEqual(member.injury, 'heavy');
  TreatmentSystem.processNight(state);
  assert.strictEqual(member.injury, null);
  assert.deepStrictEqual(TreatmentSystem.getPatients(state), []);
});

test('tower accepts three guards and includes their combat power', function () {
  var state = freshState();
  var ids = ['char_001', 'char_002', 'char_003', 'char_004'];
  for (var i = 0; i < ids.length; i++) state.members.push(MemberSystem.createMember(ids[i]));

  assert.strictEqual(DefenseSystem.assignGuard(state, ids[0]).success, true);
  assert.strictEqual(DefenseSystem.assignGuard(state, ids[1]).success, true);
  assert.strictEqual(DefenseSystem.assignGuard(state, ids[2]).success, true);
  assert.strictEqual(DefenseSystem.assignGuard(state, ids[3]).success, false);
  assert.ok(DefenseSystem.getDefenseTotal(state) > 150);
});

test('canteen meal consumes food and grants one-day power bonus', function () {
  var state = freshState();
  state.buildings.canteen.level = 2;
  var member = MemberSystem.createMember('char_001');
  state.members.push(member);
  var before = MemberSystem.getCombatPower(member, state);
  var meal = CanteenSystem.serveMeal(state);

  assert.strictEqual(meal.success, true);
  assert.strictEqual(state.inventory.food, 19);
  assert.ok(MemberSystem.getCombatPower(member, state) > before);
  assert.strictEqual(CanteenSystem.serveMeal(state).success, false);
});

test('daily command missions persist and use three difficulty bands', function () {
  var state = freshState();
  var first = withRandom(0.4, function () { return MissionSystem.getAvailableMissions(state); });
  var second = MissionSystem.getAvailableMissions(state);

  assert.strictEqual(first.length, 3);
  assert.deepStrictEqual(first.map(function (m) { return m.offerId; }), second.map(function (m) { return m.offerId; }));
  assert.deepStrictEqual(first.map(function (m) { return m.difficulty; }), ['easy', 'normal', 'hard']);
});

test('mission dispatch consumes selected supplies and advances by day', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  state.members.push(member);
  var mission = withRandom(0.4, function () { return MissionSystem.getAvailableMissions(state)[0]; });
  var foodBefore = state.inventory.food;
  var dispatch = MissionSystem.dispatch(state, mission.offerId, [member.id], 'light');

  assert.strictEqual(dispatch.success, true);
  assert.strictEqual(state.inventory.food, foodBefore - 1);
  assert.strictEqual(state.activeMissions.length, 1);
  assert.strictEqual(MissionSystem.advanceMissionDay(state, state.activeMissions[0]).completed, true);
});

test('workshop crafts ammo and firearm needs ammo for its attack bonus', function () {
  var state = freshState();
  state.inventory.steel = 10;
  var ammo = WorkshopSystem.craft(state, 'bp_light_ammo');
  assert.ok(ammo);
  assert.strictEqual(state.inventory.lightAmmo, 12);

  var member = MemberSystem.createMember('char_001');
  member.equipment.weapon = { id: 'test_gun', firearm: true, ammoType: 'rifleAmmo', bonus: { atk: 40 } };
  state.members.push(member);
  var withoutAmmo = MemberSystem.getCombatPower(member, state);
  state.inventory.rifleAmmo = 1;
  var withAmmo = MemberSystem.getCombatPower(member, state);
  assert.ok(withAmmo > withoutAmmo);
});

test('legacy save receives new fields without losing progress', function () {
  var legacy = { version: '1.0', day: 8, buildings: { dormitory: { level: 2 } }, members: [] };
  global.tap = {
    getStorageSync: function (key) { return key === 'saveData_slot_1' ? JSON.stringify(legacy) : ''; },
    setStorageSync: function () {}
  };
  var migrated = Storage.load(1);

  assert.strictEqual(migrated.version, '2.0');
  assert.strictEqual(migrated.day, 8);
  assert.strictEqual(migrated.buildings.dormitory.level, 2);
  assert.ok(Array.isArray(migrated.unlockedBlueprints));
  assert.ok(Array.isArray(migrated.dailyMissions));
});

test('legacy member without equipment still has effective stats', function () {
  var member = { baseStats: { atk: 0, def: 12, hp: 50 } };
  assert.deepStrictEqual(MemberSystem.getEffectiveStats(member), { atk: 0, def: 12, hp: 50 });
});

test('empty combat team produces no injuries', function () {
  assert.deepStrictEqual(CombatSystem.calculateInjuries([], 'narrow_defeat'), []);
});

test('merchant generates purchasable shop entries', function () {
  var state = { money: 10000, inventory: {}, equipmentBag: [] };
  var shop = MerchantSystem.generateShop(state);
  var price = shop[0].price;
  assert.ok(shop.length >= 3);
  assert.strictEqual(MerchantSystem.buy(state, 0), true);
  assert.strictEqual(state.money, 10000 - price);
});

test('wanderer event respects dormitory capacity', function () {
  var events = require('../js/data/events');
  var state = freshState();
  var wanderer = events.filter(function (event) { return event.id === 'wanderer'; })[0];
  while (state.members.length < 20) {
    state.members.push(MemberSystem.createMember('char_001'));
  }
  var before = state.members.length;
  var message = wanderer.effect(state);
  assert.strictEqual(state.members.length, before);
  assert.ok(message.indexOf('宿舍已满') !== -1);
});

if (failures > 0) process.exitCode = 1;
else console.log('All module system tests passed.');
