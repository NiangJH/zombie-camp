'use strict';

var assert = require('assert');
var Storage = require('../js/core/storage');
var CombatSystem = require('../js/systems/combat');
var GachaSystem = require('../js/systems/gacha');
var MemberSystem = require('../js/systems/member');
var StarSystem = require('../js/systems/star');
var MerchantSystem = require('../js/systems/merchant');
var MissionSystem = require('../js/systems/mission');
var StorySystem = require('../js/systems/story');
var ResidenceSystem = require('../js/systems/residence');
var TreatmentSystem = require('../js/systems/treatment');
var DefenseSystem = require('../js/systems/defense');
var CanteenSystem = require('../js/systems/canteen');
var EconomySystem = require('../js/systems/economy');
var WorkshopSystem = require('../js/systems/workshop');
var BuildingSystem = require('../js/systems/building');
var SalvageSystem = require('../js/systems/salvage');
var InventorySystem = require('../js/systems/inventory');
var Characters = require('../js/data/characters');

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

test('all survivors have complete versioned personality profiles', function () {
  assert.strictEqual(Characters.length, 30);
  var ids = {};
  var faceTypes = {};
  var hairStyles = {};
  for (var i = 0; i < Characters.length; i++) {
    var character = Characters[i];
    assert.ok(!ids[character.id], 'duplicate character id: ' + character.id);
    ids[character.id] = true;
    assert.strictEqual(character.profileVersion, 4);
    assert.ok(character.personality);
    assert.ok(character.trait && character.trait.name && character.trait.desc);
    assert.ok(character.trait.effects && Object.keys(character.trait.effects).length > 0);
    assert.ok(character.appearance && character.appearance.skin && character.appearance.outfit);
    faceTypes[character.appearance.face] = (faceTypes[character.appearance.face] || 0) + 1;
    hairStyles[character.appearance.hairStyle] = (hairStyles[character.appearance.hairStyle] || 0) + 1;
    assert.ok(character.baseStats.atk > 0 && character.baseStats.def > 0 && character.baseStats.hp > 0);
  }
  assert.ok(faceTypes.v >= 3 && faceTypes.square >= 3);
  assert.ok(hairStyles.long >= 2 && hairStyles.twintail >= 2 && hairStyles.braid >= 1);
});

test('member traits affect combat power and stamina cost', function () {
  var hunter = MemberSystem.createMember('char_004');
  var rawPower = hunter.baseStats.atk + hunter.baseStats.def + Math.floor(hunter.baseStats.hp / 5);
  assert.ok(MemberSystem.getCombatPower(hunter) > rawPower);

  var courier = MemberSystem.createMember('char_013');
  assert.strictEqual(MemberSystem.consumeStamina(courier, 20), 18);
  assert.strictEqual(courier.stamina, 82);
});

test('rarity controls trait capacity and initial unlock count', function () {
  var rare = MemberSystem.createMember('char_020');
  var superRare = MemberSystem.createMember('char_007');
  var ssr = MemberSystem.createMember('char_004');

  assert.strictEqual(MemberSystem.getTraits(rare).length, 2);
  assert.strictEqual(MemberSystem.getTraits(superRare).length, 3);
  assert.strictEqual(MemberSystem.getTraits(ssr).length, 4);
  assert.strictEqual(MemberSystem.getUnlockedTraits(rare).length, 1);
  assert.strictEqual(MemberSystem.getUnlockedTraits(superRare).length, 2);
  assert.strictEqual(MemberSystem.getUnlockedTraits(ssr).length, 2);
});

test('star levels unlock configured survivor traits', function () {
  var member = MemberSystem.createMember('char_004');
  assert.deepStrictEqual(MemberSystem.getLockedTraits(member).map(function (trait) { return trait.unlockStar; }), [2, 4]);

  member.star = 2;
  assert.ok(MemberSystem.getUnlockedTraits(member).some(function (trait) { return trait.name === '冷血判断'; }));
  member.star = 4;
  assert.strictEqual(MemberSystem.getUnlockedTraits(member).length, 4);
});

test('new behavioral traits affect shooting missions and morale loss', function () {
  var shooter = MemberSystem.createMember('char_004');
  assert.ok(MemberSystem.getTraitEffect(shooter, 'shootingAccuracyPercent') > 0);

  var decisive = MemberSystem.createMember('char_014');
  decisive.star = 3;
  assert.ok(MemberSystem.getMissionPower(decisive) > MemberSystem.getCombatPower(decisive));

  var pharmacist = MemberSystem.createMember('char_019');
  pharmacist.star = 3;
  pharmacist.morale = 80;
  MemberSystem.updateMorale(pharmacist, -10);
  assert.ok(pharmacist.morale > 70);
});

test('duplicate fragments upgrade survivor stars and unlock abilities', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  state.members.push(member);
  state.fragments[member.charId] = 20;
  var before = MemberSystem.getEffectiveStats(member, state);
  var result = StarSystem.upgrade(state, member);
  var after = MemberSystem.getEffectiveStats(member, state);

  assert.strictEqual(result.success, true);
  assert.strictEqual(member.star, 2);
  assert.strictEqual(state.fragments[member.charId], 0);
  assert.ok(after.atk > before.atk && after.def > before.def && after.hp > before.hp);
  assert.ok(StarSystem.getUnlockedAbilities(member)[0].indexOf('特质强化') !== -1);
});

test('star upgrade validates fragments and improves later abilities', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_013');
  state.members.push(member);
  assert.strictEqual(StarSystem.upgrade(state, member).success, false);

  state.fragments[member.charId] = 60;
  assert.strictEqual(StarSystem.upgrade(state, member).success, true);
  assert.strictEqual(StarSystem.upgrade(state, member).success, true);
  member.stamina = 100;
  assert.ok(MemberSystem.consumeStamina(member, 20) < 18);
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

test('canteen recipes unlock by building level and chef saves ingredients', function () {
  var state = freshState();
  state.buildings.canteen.level = 2;
  var chef = MemberSystem.createMember('char_009');
  var regular = MemberSystem.createMember('char_001');
  var away = MemberSystem.createMember('char_003');
  away.status = 'mission';
  state.members.push(chef, regular, away);
  var recipes = CanteenSystem.getRecipes(state);

  assert.strictEqual(recipes[0].unlocked, true);
  assert.strictEqual(recipes[1].unlocked, true);
  assert.strictEqual(recipes[2].unlocked, false);
  var regularCost = CanteenSystem.getCraftCost('canned_soup', regular);
  var chefCost = CanteenSystem.getCraftCost('canned_soup', chef);
  assert.deepStrictEqual(regularCost, { food: 7 });
  assert.ok(chefCost.food < regularCost.food);
  assert.strictEqual(CanteenSystem.craftMeal(state, 'herb_roast', chef.id).success, false);

  var foodBefore = state.inventory.food;
  var craft = CanteenSystem.craftMeal(state, 'canned_soup', chef.id);
  assert.strictEqual(craft.success, true);
  assert.strictEqual(state.inventory.food, foodBefore - chefCost.food);
  assert.strictEqual(chef.stamina, 90);
  assert.strictEqual(CanteenSystem.getMealStock(state, 'canned_soup'), 1);

  var firstBefore = MemberSystem.getCombatPower(chef, state);
  var secondBefore = MemberSystem.getCombatPower(regular, state);
  var meal = CanteenSystem.serveMeal(state, 'canned_soup');

  assert.strictEqual(meal.success, true);
  assert.strictEqual(meal.diners, 2);
  assert.strictEqual(CanteenSystem.getMealStock(state, 'canned_soup'), 0);
  assert.ok(MemberSystem.getCombatPower(chef, state) > firstBefore);
  assert.ok(MemberSystem.getCombatPower(regular, state) > secondBefore);
  assert.strictEqual(away.mealPowerBonus, undefined);
  assert.strictEqual(CanteenSystem.serveMeal(state, 'canned_soup').success, false);
});

test('one food use feeds the whole camp at night', function () {
  var state = freshState();
  state.inventory.food = 1;
  var meal = EconomySystem.consumeFood(state, 20);

  assert.strictEqual(meal.fed, true);
  assert.strictEqual(meal.diners, 20);
  assert.strictEqual(meal.consumed, 1);
  assert.strictEqual(state.inventory.food, 0);
  assert.strictEqual(EconomySystem.consumeFood(state, 20).fed, false);
});

test('daily command missions persist and use three difficulty bands', function () {
  var state = freshState();
  var first = withRandom(0.4, function () { return MissionSystem.getAvailableMissions(state); });
  var second = MissionSystem.getAvailableMissions(state);

  assert.strictEqual(first.length, 3);
  assert.deepStrictEqual(first.map(function (m) { return m.offerId; }), second.map(function (m) { return m.offerId; }));
  assert.deepStrictEqual(first.map(function (m) { return m.difficulty; }), ['easy', 'normal', 'hard']);
});

test('cached daily missions receive newly configured gem rewards', function () {
  var state = freshState();
  var missions = withRandom(0.4, function () { return MissionSystem.getAvailableMissions(state); });
  delete missions[1].rewards.gems;
  delete missions[2].rewards.gems;

  var restored = MissionSystem.getAvailableMissions(state);

  assert.ok(restored[1].rewards.gems[0] > 0);
  assert.ok(restored[2].rewards.gems[0] > 0);
});

test('mission difficulty exposes a four-star display scale', function () {
  assert.strictEqual(MissionSystem.getDifficultyStars('easy'), '★☆☆☆');
  assert.strictEqual(MissionSystem.getDifficultyStars('normal'), '★★☆☆');
  assert.strictEqual(MissionSystem.getDifficultyStars('hard'), '★★★☆');
  assert.strictEqual(MissionSystem.getDifficultyStars('extreme'), '★★★★');
});

test('mission gem rewards credit currency instead of material inventory', function () {
  var state = freshState();
  state.gems = 0;
  var member = MemberSystem.createMember('char_001');
  member.status = 'mission';
  state.members.push(member);
  var active = {
    missionId: 'test_gem_reward',
    mission: {
      id: 'test_gem_reward',
      name: '测试钻石任务',
      difficulty: 'normal',
      rewards: { gems: [2, 2] },
      encounterRate: 0,
      enemyPower: 0
    },
    memberIds: [member.id],
    conditions: { hungerPenalty: 0 }
  };
  state.activeMissions.push(active);

  var result = withRandom(0.9, function () {
    return MissionSystem.resolveMission(state, active);
  });

  assert.ok(result.rewards.gems >= 2);
  assert.strictEqual(state.gems, result.rewards.gems);
  assert.strictEqual(state.inventory.gems, undefined);
});

test('campaign survival target completes after day forty-five', function () {
  var state = freshState();
  assert.strictEqual(StorySystem.getSurvivalTargetDay(), 45);

  state.day = 45;
  assert.strictEqual(StorySystem.isGameComplete(state), false);
  state.day = 46;
  assert.strictEqual(StorySystem.isGameComplete(state), true);
  state.endlessMode = true;
  assert.strictEqual(StorySystem.isGameComplete(state), false);
});

test('mission dispatch consumes selected supplies and advances by day', function () {
  var state = freshState();
  state.inventory.medkit = 4;
  var member = MemberSystem.createMember('char_001');
  state.members.push(member);
  var mission = withRandom(0.4, function () { return MissionSystem.getAvailableMissions(state)[0]; });
  var foodBefore = state.inventory.food;
  var medkitBefore = state.inventory.medkit;
  var dispatch = MissionSystem.dispatch(state, mission.offerId, [member.id], { food: 3, medkit: 2 });

  assert.strictEqual(dispatch.success, true);
  assert.strictEqual(state.inventory.food, foodBefore - 3);
  assert.strictEqual(state.inventory.medkit, medkitBefore - 2);
  assert.deepStrictEqual(state.activeMissions[0].supplies, { food: 3, medkit: 2 });
  assert.strictEqual(state.activeMissions.length, 1);
  assert.strictEqual(MissionSystem.advanceMissionDay(state, state.activeMissions[0]).completed, true);
});

test('mission hunger consumes stamina and reduces final combat power', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  state.members.push(member);
  var mission = withRandom(0.4, function () { return MissionSystem.getAvailableMissions(state)[0]; });
  assert.strictEqual(MissionSystem.dispatch(state, mission.offerId, [member.id], { food: 0, medkit: 0 }).success, true);
  var active = state.activeMissions[0];
  var staminaBefore = member.stamina;

  withRandom(0.9, function () { MissionSystem.processMissionDay(state, active); });

  assert.strictEqual(active.conditions.hungerDays, 1);
  assert.ok(active.conditions.hungerPenalty > 0);
  assert.ok(member.stamina < staminaBefore);
});

test('untreated mission injury loses health and can become infected', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  member.status = 'mission';
  MemberSystem.applyInjury(member, 'heavy', true);
  state.members.push(member);
  var healthBefore = MemberSystem.getCurrentHealth(member, state);
  var active = {
    missionId: 'explore_market',
    mission: MissionSystem.getMissionById('explore_market'),
    memberIds: [member.id],
    supplies: { food: 1, medkit: 0 },
    conditions: { hungerDays: 0, hungerPenalty: 0 },
    eventLog: []
  };

  withRandom(0, function () { MissionSystem.processMissionDay(state, active); });

  assert.strictEqual(member.injury, 'infected');
  assert.ok(MemberSystem.getCurrentHealth(member, state) < healthBefore);
  assert.ok(active.eventLog.some(function (line) { return line.indexOf('感染') !== -1; }));
  var infectedHealth = MemberSystem.getCurrentHealth(member, state);
  withRandom(0.9, function () { MissionSystem.processMissionDay(state, active); });
  assert.ok(MemberSystem.getCurrentHealth(member, state) < infectedHealth);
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

test('inventory aggregates stored and equipped item quantities', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  var club = { id: 'wpn_001', name: '木棒', tier: 'N', bonus: { atk: 5 }, desc: '聊胜于无' };
  member.equipment.weapon = JSON.parse(JSON.stringify(club));
  state.members.push(member);
  state.equipmentBag.push(JSON.parse(JSON.stringify(club)), JSON.parse(JSON.stringify(club)));
  state.equipmentBag.push({ id: 'arm_001', name: '布衣', tier: 'N', bonus: { def: 5 }, desc: '普通衣服' });

  var entries = InventorySystem.getEquipmentEntries(state);
  var clubs = entries.filter(function (item) { return item.id === 'wpn_001'; })[0];
  assert.strictEqual(clubs.total, 3);
  assert.strictEqual(clubs.storage, 2);
  assert.strictEqual(clubs.equipped, 1);
  assert.deepStrictEqual(clubs.owners, [member.name]);
  assert.strictEqual(InventorySystem.getSummary(state).equipmentTotal, 4);
  assert.ok(InventorySystem.getMaterialEntries(state).some(function (item) { return item.key === 'food'; }));
});

test('inventory hides every zero-stock material entry', function () {
  var state = freshState();
  var inventoryKeys = Object.keys(state.inventory);
  for (var i = 0; i < inventoryKeys.length; i++) state.inventory[inventoryKeys[i]] = 0;
  state.canteenMeals = {};
  state.fragments = {};
  state.unlockedBlueprints = [];

  assert.deepStrictEqual(InventorySystem.getMaterialEntries(state), []);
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

test('legacy survivor profile migrates without losing equipment or status', function () {
  var legacyMember = {
    id: 'char_004', charId: 'char_004', name: '旧角色', rarity: 'SSR', specialty: 'shooter',
    baseStats: { atk: 1, def: 1, hp: 1 }, stamina: 63, morale: 71, status: 'guard',
    equipment: { weapon: { id: 'legacy_weapon', bonus: { atk: 3 } }, armor: null }
  };
  var legacy = { version: '1.0', day: 9, members: [legacyMember] };
  global.tap = {
    getStorageSync: function (key) { return key === 'saveData_slot_1' ? JSON.stringify(legacy) : ''; },
    setStorageSync: function () {}
  };
  var migrated = Storage.load(1);
  var member = migrated.members[0];

  assert.strictEqual(member.profileVersion, 4);
  assert.ok(member.personality && member.trait && member.traits && member.appearance);
  assert.strictEqual(member.traits.length, 4);
  assert.deepStrictEqual(member.baseStats, Characters[3].baseStats);
  assert.strictEqual(member.equipment.weapon.id, 'legacy_weapon');
  assert.strictEqual(member.status, 'guard');
  assert.strictEqual(member.stamina, 63);
  assert.strictEqual(member.currentHp, Characters[3].baseStats.hp);
});

test('loaded save keeps writing to its original slot', function () {
  var savedKeys = [];
  var slotTwo = freshState();
  slotTwo.day = 6;
  global.tap = {
    getStorageSync: function (key) { return key === 'saveData_slot_2' ? JSON.stringify(slotTwo) : ''; },
    setStorageSync: function (key) { savedKeys.push(key); }
  };
  var loaded = Storage.load(2);
  Storage.save(loaded);

  assert.strictEqual(loaded.saveSlot, 2);
  assert.strictEqual(savedKeys[savedKeys.length - 1], 'saveData_slot_2');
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
