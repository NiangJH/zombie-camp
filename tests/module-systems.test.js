'use strict';

var assert = require('assert');
var Renderer = require('../js/core/renderer');
var Storage = require('../js/core/storage');
var CombatSystem = require('../js/systems/combat');
var GachaSystem = require('../js/systems/gacha');
var MemberSystem = require('../js/systems/member');
var StarSystem = require('../js/systems/star');
var MerchantSystem = require('../js/systems/merchant');
var MissionSystem = require('../js/systems/mission');
var MissionInteractionSystem = require('../js/systems/mission-interaction');
var StorySystem = require('../js/systems/story');
var ResidenceSystem = require('../js/systems/residence');
var TreatmentSystem = require('../js/systems/treatment');
var DefenseSystem = require('../js/systems/defense');
var NightEventSystem = require('../js/systems/night-event');
var CanteenSystem = require('../js/systems/canteen');
var EconomySystem = require('../js/systems/economy');
var WorkshopSystem = require('../js/systems/workshop');
var BuildingSystem = require('../js/systems/building');
var SalvageSystem = require('../js/systems/salvage');
var InventorySystem = require('../js/systems/inventory');
var TeamViewSystem = require('../js/systems/team-view');
var AdSystem = require('../js/systems/ad');
var Characters = require('../js/data/characters');
var MissionInteractions = require('../js/data/mission-interactions');
var StoryScripts = require('../js/data/story-scripts');
var World = require('../js/data/world');
var Events = require('../js/data/events');
var BuildInfo = require('../js/config/build-info');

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

function withRandomSequence(values, fn) {
  var original = Math.random;
  var index = 0;
  Math.random = function () {
    var value = values[Math.min(index, values.length - 1)];
    index++;
    return value;
  };
  try {
    return fn();
  } finally {
    Math.random = original;
  }
}

test('viewport layout centers the fixed design on tall and wide screens', function () {
  var iqoo = Renderer.calculateViewportLayout(1440, 3168);
  assert.strictEqual(iqoo.scale, 1.92);
  assert.strictEqual(iqoo.offsetX, 0);
  assert.ok(iqoo.offsetY > 300);
  assert.ok(Math.abs(iqoo.offsetY * 2 + iqoo.contentHeight - 3168) < 0.001);

  var standard = Renderer.calculateViewportLayout(750, 1334);
  assert.strictEqual(standard.scale, 1);
  assert.strictEqual(standard.offsetX, 0);
  assert.strictEqual(standard.offsetY, 0);

  var landscape = Renderer.calculateViewportLayout(1920, 1080);
  assert.strictEqual(landscape.offsetY, 0);
  assert.ok(landscape.offsetX > 600);
});

test('build metadata exposes a visible package identifier', function () {
  assert.ok(BuildInfo.version);
  assert.ok(BuildInfo.id.indexOf(BuildInfo.version + '+') === 0);
  assert.ok(BuildInfo.builtAt);
});

test('rewarded ten-pull keeps its daily entry state before ad configuration', function () {
  var state = freshState();
  AdSystem.configure('');
  assert.strictEqual(AdSystem.isConfigured(), false);
  assert.strictEqual(AdSystem.getRemainingCount('rewarded_ten_pull', state), 1);
  AdSystem.recordAdView('rewarded_ten_pull', state);
  assert.strictEqual(AdSystem.getRemainingCount('rewarded_ten_pull', state), 0);
});

test('new game uses version 2 building capacities', function () {
  var state = freshState();

  assert.strictEqual(state.version, '2.0');
  assert.strictEqual(ResidenceSystem.getCapacity(state), 20);
  assert.strictEqual(DefenseSystem.getGuardCapacity(state), 3);
  assert.strictEqual(state.buildings.command.level, 1);
});

test('new game prologue establishes the forty-five day black rain campaign', function () {
  assert.strictEqual(World.name, '黑雨协议');
  assert.ok(World.prologue.length >= 6);
  assert.ok(World.prologue.join('').length >= 300);
  assert.ok(World.prologue.join('').indexOf('四十五') !== -1);
  assert.ok(World.prologue.join('').indexOf('七号') !== -1);
  assert.strictEqual(StoryScripts.length, 12);
  assert.strictEqual(StoryScripts[StoryScripts.length - 1].day, 45);
  assert.ok(StoryScripts[StoryScripts.length - 1].narrative.join('').indexOf('名字') !== -1);
});

test('all survivors have complete versioned personality profiles', function () {
  assert.strictEqual(Characters.length, 30);
  var ids = {};
  var names = {};
  var faceTypes = {};
  var hairStyles = {};
  for (var i = 0; i < Characters.length; i++) {
    var character = Characters[i];
    assert.ok(!ids[character.id], 'duplicate character id: ' + character.id);
    ids[character.id] = true;
    assert.strictEqual(character.profileVersion, 5);
    assert.ok(!names[character.name], 'duplicate character name: ' + character.name);
    names[character.name] = true;
    assert.ok(character.desc.length >= 45);
    assert.ok(character.personality);
    assert.ok(character.trait && character.trait.name && character.trait.desc);
    assert.ok(character.trait.effects && Object.keys(character.trait.effects).length > 0);
    assert.ok(character.appearance && character.appearance.skin && character.appearance.outfit);
    assert.ok(character.voice && character.voice.style);
    assert.ok(character.voice.contact && character.voice.decision && character.voice.travel && character.voice.camp);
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
  assert.ok(MemberSystem.getUnlockedTraits(member).some(function (trait) { return trait.name === '冷面止损'; }));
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

test('one-click star upgrade promotes every eligible survivor as far as fragments allow', function () {
  var state = freshState();
  var first = MemberSystem.createMember('char_001');
  var second = MemberSystem.createMember('char_002');
  var third = MemberSystem.createMember('char_003');
  state.members.push(first, second, third);
  state.fragments[first.charId] = 60;
  state.fragments[second.charId] = 20;
  state.fragments[third.charId] = 19;

  var result = StarSystem.upgradeAll(state, state.members);

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.memberCount, 2);
  assert.strictEqual(result.upgrades, 3);
  assert.strictEqual(result.spent, 80);
  assert.strictEqual(first.star, 3);
  assert.strictEqual(second.star, 2);
  assert.strictEqual(third.star, 1);
  assert.strictEqual(state.fragments[first.charId], 0);
  assert.strictEqual(state.fragments[second.charId], 0);
  assert.strictEqual(state.fragments[third.charId], 19);
  assert.strictEqual(StarSystem.upgradeAll(state, state.members).success, false);
});

test('team view filters by star unlocked trait and effective member status', function () {
  var state = freshState();
  var first = MemberSystem.createMember('char_004');
  var second = MemberSystem.createMember('char_001');
  var third = MemberSystem.createMember('char_003');
  first.star = 2;
  second.status = 'mission';
  third.status = 'guard';
  third.injury = 'light';
  state.members.push(first, second, third);

  assert.deepStrictEqual(TeamViewSystem.apply(state, state.members, { star: 2 }).map(function (member) { return member.id; }), [first.id]);
  assert.deepStrictEqual(TeamViewSystem.apply(state, state.members, { trait: '冷面止损' }).map(function (member) { return member.id; }), [first.id]);
  assert.deepStrictEqual(TeamViewSystem.apply(state, state.members, { status: 'mission' }).map(function (member) { return member.id; }), [second.id]);
  assert.deepStrictEqual(TeamViewSystem.apply(state, state.members, { status: 'injured' }).map(function (member) { return member.id; }), [third.id]);
  assert.strictEqual(TeamViewSystem.getStatus(third), 'injured');
});

test('team view sorts by star and combat power in both directions', function () {
  var state = freshState();
  var first = MemberSystem.createMember('char_001');
  var second = MemberSystem.createMember('char_002');
  var third = MemberSystem.createMember('char_003');
  first.star = 1;
  second.star = 3;
  third.star = 2;
  state.members.push(first, second, third);

  assert.deepStrictEqual(TeamViewSystem.apply(state, state.members, { sort: 'star_desc' }).map(function (member) { return member.star; }), [3, 2, 1]);
  assert.deepStrictEqual(TeamViewSystem.apply(state, state.members, { sort: 'star_asc' }).map(function (member) { return member.star; }), [1, 2, 3]);
  var powerAsc = TeamViewSystem.apply(state, state.members, { sort: 'power_asc' }).map(function (member) { return MemberSystem.getCombatPower(member, state); });
  var powerDesc = TeamViewSystem.apply(state, state.members, { sort: 'power_desc' }).map(function (member) { return MemberSystem.getCombatPower(member, state); });
  assert.deepStrictEqual(powerAsc.slice().reverse(), powerDesc);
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
  assert.strictEqual(state.inventory.wood, woodBefore + 12);
  assert.strictEqual(state.inventory.food, foodBefore - 1);
  assert.strictEqual(member.stamina, 85);
  assert.strictEqual(SalvageSystem.getRemainingRuns(state), 3);
  withRandom(0, function () { SalvageSystem.salvage(state, member.id, 'cloth'); });
  withRandom(0, function () { SalvageSystem.salvage(state, member.id, 'steel'); });
  withRandom(0, function () { SalvageSystem.salvage(state, member.id, 'electronics'); });
  assert.strictEqual(SalvageSystem.getRemainingRuns(state), 0);
  assert.strictEqual(SalvageSystem.salvage(state, member.id, 'steel').success, false);
});

test('one day of average salvage can fund a demanding level one upgrade', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  state.members.push(member);
  var preview = BuildingSystem.getUpgradePreview(state, 'tower');

  var result = withRandom(0.5, function () {
    return SalvageSystem.autoSalvage(state, preview.materials);
  });

  assert.strictEqual(result.runsUsed, 4);
  assert.strictEqual(BuildingSystem.canUpgrade(state, 'tower'), true);
});

test('one-click salvage selects members and consumes all available runs', function () {
  var state = freshState();
  var engineer = MemberSystem.createMember('char_003');
  var worker = MemberSystem.createMember('char_001');
  engineer.stamina = 20;
  state.members.push(worker, engineer);
  var foodBefore = state.inventory.food;
  var woodBefore = state.inventory.wood;
  var clothBefore = state.inventory.cloth;
  var gemsBefore = state.gems;

  var result = withRandom(0, function () {
    return SalvageSystem.autoSalvage(state, [
      { material: 'wood', missing: 10 },
      { material: 'cloth', missing: 5 }
    ]);
  });

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.runsUsed, 4);
  assert.strictEqual(result.remainingRuns, 0);
  assert.strictEqual(result.results[0].member.id, engineer.id);
  assert.strictEqual(result.results[1].member.id, worker.id);
  assert.ok(state.inventory.wood >= woodBefore + 40);
  assert.strictEqual(state.inventory.cloth, clothBefore + 8);
  assert.strictEqual(state.inventory.food, foodBefore - 4);
  assert.strictEqual(result.gems, 1);
  assert.strictEqual(state.gems, gemsBefore + 1);
  assert.strictEqual(engineer.stamina, 5);
  assert.strictEqual(worker.stamina, 55);
});

test('one-click salvage stops when no action food remains', function () {
  var state = freshState();
  state.inventory.food = 1;
  state.members.push(MemberSystem.createMember('char_001'));

  var result = withRandom(0, function () {
    return SalvageSystem.autoSalvage(state, [{ material: 'steel', missing: 10 }]);
  });

  assert.strictEqual(result.runsUsed, 1);
  assert.strictEqual(result.remainingRuns, 3);
  assert.strictEqual(result.reason, '食物不足，无法继续派遣');
});

test('one-click herb gathering assigns members and uses every remaining run', function () {
  var state = freshState();
  var first = MemberSystem.createMember('char_001');
  var second = MemberSystem.createMember('char_002');
  state.members.push(first, second);
  var foodBefore = state.inventory.food;
  var gemsBefore = state.gems;

  var result = withRandom(0, function () {
    return SalvageSystem.autoSalvageMaterial(state, 'herb');
  });

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.runsUsed, 4);
  assert.strictEqual(result.remainingRuns, 0);
  assert.strictEqual(result.materials.herb, 20);
  assert.strictEqual(state.inventory.herb, 20);
  assert.strictEqual(state.inventory.food, foodBefore - 4);
  assert.strictEqual(result.totalStaminaCost, 60);
  assert.strictEqual(result.gems, 0);
  assert.strictEqual(state.gems, gemsBefore);
  assert.strictEqual(SalvageSystem.autoSalvageMaterial(state, 'herb').reason, '今日采集次数已用完');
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

test('rewarded ten pull is free and still guarantees SR or SSR', function () {
  var state = freshState();
  state.gems = 0;
  var results = withRandom(0.1, function () { return GachaSystem.useRewardedTenPull(state); });

  assert.strictEqual(results.length, 10);
  assert.ok(results.some(function (result) { return result.rarity === 'SR' || result.rarity === 'SSR'; }));
  assert.strictEqual(state.gems, 0);
});

test('rewarded ten pull ad can only be claimed once per game day', function () {
  var state = freshState();
  AdSystem.configure('test_rewarded_ad');

  assert.strictEqual(AdSystem.canShowAd('rewarded_ten_pull', state), true);
  AdSystem.recordAdView('rewarded_ten_pull', state);
  assert.strictEqual(AdSystem.canShowAd('rewarded_ten_pull', state), false);
  assert.strictEqual(AdSystem.getRemainingCount('rewarded_ten_pull', state), 0);
  state.day++;
  assert.strictEqual(AdSystem.canShowAd('rewarded_ten_pull', state), true);
  assert.strictEqual(AdSystem.getRemainingCount('rewarded_ten_pull', state), 1);
  AdSystem.configure('');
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

test('tent upgrades increase both treatment slots and healing speed', function () {
  var BuildingData = require('../js/data/buildings');
  var levels = BuildingData.tent.levels;

  for (var level = 2; level < levels.length; level++) {
    assert.ok(levels[level].treatSlots > levels[level - 1].treatSlots);
    assert.ok(levels[level].healSpeedMod > levels[level - 1].healSpeedMod);
  }

  var state = freshState();
  state.buildings.tent.level = 2;
  var member = MemberSystem.createMember('char_021');
  state.members.push(member);
  MemberSystem.applyInjury(member, 'heavy');
  TreatmentSystem.admit(state, member.id);
  TreatmentSystem.processNight(state);
  assert.strictEqual(member.healProgress, 1.3);
});

test('medical tent crafts medicine from gathered materials', function () {
  var state = freshState();
  state.inventory.cloth = 5;
  state.inventory.herb = 6;

  var bandage = TreatmentSystem.craftMedicine(state, 'bandage');
  var herbal = TreatmentSystem.craftMedicine(state, 'herbalMedicine');

  assert.strictEqual(bandage.success, true);
  assert.strictEqual(bandage.amount, 2);
  assert.strictEqual(herbal.success, true);
  assert.strictEqual(state.inventory.bandage, 2);
  assert.strictEqual(state.inventory.herbalMedicine, 1);
  assert.strictEqual(state.inventory.cloth, 2);
  assert.strictEqual(state.inventory.herb, 3);
  assert.strictEqual(TreatmentSystem.craftMedicine(state, 'medkit').success, false);
});

test('medicine advances treatment and stronger medicine heals heavy injury', function () {
  var state = freshState();
  state.buildings.tent.level = 2;
  state.inventory.herbalMedicine = 1;
  state.inventory.medkit = 1;
  var member = MemberSystem.createMember('char_021');
  state.members.push(member);
  MemberSystem.applyInjury(member, 'heavy');
  TreatmentSystem.admit(state, member.id);

  var first = TreatmentSystem.useMedicine(state, member.id, 'herbalMedicine');
  var second = TreatmentSystem.useMedicine(state, member.id, 'medkit');

  assert.strictEqual(first.success, true);
  assert.strictEqual(first.healed, false);
  assert.strictEqual(first.progress, 1.5);
  assert.strictEqual(second.success, true);
  assert.strictEqual(second.healed, true);
  assert.strictEqual(member.injury, null);
  assert.deepStrictEqual(TreatmentSystem.getPatients(state), []);
});

test('tent automatically admits the most urgent treatable patient', function () {
  var state = freshState();
  var light = MemberSystem.createMember('char_001');
  var heavy = MemberSystem.createMember('char_002');
  var infected = MemberSystem.createMember('char_003');
  var anotherLight = MemberSystem.createMember('char_004');
  state.members.push(light, heavy, infected, anotherLight);
  MemberSystem.applyInjury(light, 'light');
  MemberSystem.applyInjury(heavy, 'heavy');
  MemberSystem.applyInjury(infected, 'infected');
  MemberSystem.applyInjury(anotherLight, 'light');

  var admission = TreatmentSystem.autoAdmitInjured(state);

  assert.strictEqual(TreatmentSystem.getCapacity(state), 3);
  assert.deepStrictEqual(TreatmentSystem.getPatients(state), [heavy.id, light.id, anotherLight.id]);
  assert.deepStrictEqual(admission.admitted.map(function (member) { return member.id; }), [heavy.id, light.id, anotherLight.id]);
  assert.deepStrictEqual(admission.waiting.map(function (member) { return member.id; }), [infected.id]);
  assert.strictEqual(TreatmentSystem.admit(state, infected.id).reason, '当前帐篷等级无法治疗感染');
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

test('guard shift localizes firearm ammunition names', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  member.equipment.weapon = {
    id: 'test_rifle', name: '测试步枪', type: 'weapon', firearm: true,
    ammoType: 'rifleAmmo', bonus: { atk: 12 }
  };
  state.members.push(member);
  state.inventory.rifleAmmo = 1;
  assert.strictEqual(DefenseSystem.assignGuard(state, member.id).success, true);

  var logs = DefenseSystem.processGuardShift(state);

  assert.ok(logs.indexOf(member.name + '站岗消耗1发步枪子弹。') !== -1);
  assert.ok(logs.every(function (line) { return line.indexOf('rifleAmmo') === -1; }));
  assert.strictEqual(state.inventory.rifleAmmo, 0);
});

test('strong defense cannot be breached by a much weaker zombie group', function () {
  var state = freshState();
  state.day = 6;
  var result = withRandom(0, function () {
    return CombatSystem.generateNightDefense(state, 211, 80);
  });

  assert.strictEqual(result.survived, true);
  assert.strictEqual(result.outcome, 'secure');
  assert.strictEqual(result.breachChance, 0);
  assert.deepStrictEqual(result.damages, []);
});

test('early hordes stay small and early breaches have bounded losses', function () {
  var state = freshState();
  state.day = 7;
  state.inventory.food = 99;
  state.inventory.wood = 99;
  state.members.push(MemberSystem.createMember('char_001'), MemberSystem.createMember('char_002'));
  var earlyAttack = CombatSystem.getZombieAttackPower(7, true);
  var laterAttack = CombatSystem.getZombieAttackPower(21, true);
  var result = withRandomSequence([0, 0.999, 0.999, 0.999], function () {
    return CombatSystem.generateNightDefense(state, 40, earlyAttack);
  });
  var material = result.damages.filter(function (damage) { return damage.type === 'material'; })[0];
  var injuries = result.damages.filter(function (damage) { return damage.type === 'injury'; });

  assert.ok(earlyAttack <= 100);
  assert.ok(laterAttack > earlyAttack);
  assert.strictEqual(result.waveLabel, '小型尸潮');
  assert.strictEqual(result.survived, false);
  assert.ok(-material.detail.food <= 4);
  assert.ok(-material.detail.wood <= 2);
  assert.ok(injuries.length <= 1);
});

test('night threat forecast grows smoothly across the forty-five day campaign', function () {
  var dayOne = CombatSystem.getNightThreatForecast(1);
  var dayEight = CombatSystem.getNightThreatForecast(8);
  var dayFifteen = CombatSystem.getNightThreatForecast(15);
  var dayThirty = CombatSystem.getNightThreatForecast(30);
  var dayFortyFive = CombatSystem.getNightThreatForecast(45);
  var milestones = [dayOne, dayEight, dayFifteen, dayThirty, dayFortyFive];

  assert.ok(dayEight.min < dayEight.max);
  assert.ok(dayEight.max < 100);
  assert.ok(dayFifteen.max < 160);
  assert.ok(dayThirty.max < 320);
  assert.ok(dayFortyFive.max >= 450 && dayFortyFive.max <= 520);
  for (var i = 1; i < milestones.length; i++) {
    assert.ok(milestones[i].min > milestones[i - 1].min);
    assert.ok(milestones[i].max > milestones[i - 1].max);
  }

  var previous = dayOne.max;
  for (var day = 2; day <= 45; day++) {
    var current = CombatSystem.getNightThreatForecast(day).max;
    assert.ok(current >= previous);
    assert.ok(current - previous <= 20);
    previous = current;
  }
});

test('night threats are random and become more dangerous over time', function () {
  var early = NightEventSystem.getThreatChances(1);
  var later = NightEventSystem.getThreatChances(30);
  var earlyTotal = early.calm + early.zombie + early.horde + early.raider;
  var laterTotal = later.calm + later.zombie + later.horde + later.raider;

  assert.ok(Math.abs(earlyTotal - 1) < 0.0001);
  assert.ok(Math.abs(laterTotal - 1) < 0.0001);
  assert.ok(early.calm > early.horde);
  assert.strictEqual(early.raider, 0);
  assert.ok(later.horde > early.horde);
  assert.ok(later.raider > 0);
  assert.strictEqual(withRandom(0.99, function () {
    return NightEventSystem.selectNightThreat({ day: 1 }).type;
  }), 'calm');
  assert.strictEqual(withRandom(0, function () {
    return NightEventSystem.selectNightThreat({ day: 1 }).isHorde;
  }), true);

  var dayTen = NightEventSystem.getThreatChances(10);
  var raiderRoll = dayTen.horde + dayTen.raider / 2;
  assert.strictEqual(withRandom(raiderRoll, function () {
    return NightEventSystem.selectNightThreat({ day: 10 }).type;
  }), 'raider');
});

test('repelled raiders yield materials and may drop equipment', function () {
  var state = freshState();
  state.day = 10;
  state.inventory.steel = 0;
  state.inventory.cloth = 0;
  state.inventory.lightAmmo = 0;
  var result = withRandomSequence([0.99, 0, 0, 0, 0, 0], function () {
    return CombatSystem.generateRaiderDefense(state, 300, 70);
  });

  assert.strictEqual(result.survived, true);
  assert.ok(result.loot.materials.steel > 0);
  assert.ok(result.loot.materials.cloth > 0);
  assert.ok(result.loot.equipment);

  withRandom(0, function () { NightEventSystem._applyRaidLoot(state, result.loot, state.day); });
  assert.strictEqual(state.inventory.steel, result.loot.materials.steel);
  assert.strictEqual(state.inventory.cloth, result.loot.materials.cloth);
  assert.strictEqual(state.equipmentBag.length, 1);
  assert.ok(state.equipmentBag[0].instanceId.indexOf('_raid_10_') !== -1);
});

test('raider threat resolves through the night report and grants loot', function () {
  var state = freshState();
  state.day = 10;
  state.inventory.steel = 0;
  var chances = NightEventSystem.getThreatChances(state.day);
  var raiderRoll = chances.horde + chances.raider / 2;
  var originalSave = Storage.save;
  var report;
  Storage.save = function () { return true; };
  try {
    report = withRandomSequence([raiderRoll, 0.99, 0, 0, 0.99, 0.99], function () {
      return NightEventSystem.processNight(state);
    });
  } finally {
    Storage.save = originalSave;
  }

  assert.ok(report.events.some(function (event) { return event.type === 'raider_defense'; }));
  assert.ok(report.log.some(function (line) { return line.indexOf('敌对势力入侵') !== -1; }));
  assert.ok(state.inventory.steel > 0);
});

test('camp defense cannot injure members who are away on missions', function () {
  var state = freshState();
  var defender = MemberSystem.createMember('char_001');
  var away = MemberSystem.createMember('char_002');
  away.status = 'mission';
  state.members.push(defender, away);
  state.inventory.food = 10;
  state.inventory.wood = 10;
  var result = withRandomSequence([0, 0, 0, 0, 0, 0, 0], function () {
    return CombatSystem.generateNightDefense(state, 0, 100, { isHorde: true });
  });
  var injuries = result.damages.filter(function (damage) { return damage.type === 'injury'; });

  assert.ok(injuries.length > 0);
  assert.ok(injuries.every(function (damage) { return damage.detail.memberId === defender.id; }));
});

test('only a secure defense can trigger the peaceful night event', function () {
  for (var i = 0; i <= 20; i++) {
    var event = withRandom(i / 20, function () {
      return NightEventSystem.pickRandomEvent({ defenseSurvived: false, defenseOutcome: 'breached' });
    });
    assert.notStrictEqual(event.id, 'peaceful');
  }

  var strainedEvent = withRandom(0.7, function () {
    return NightEventSystem.pickRandomEvent({ defenseSurvived: true, defenseOutcome: 'strained' });
  });
  assert.notStrictEqual(strainedEvent.id, 'peaceful');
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
  var template = MissionSystem.getMissionById(missions[0].id);
  var rewardKey = Object.keys(template.rewards)[0];
  missions[0].rewards[rewardKey] = [1, 1];

  var restored = MissionSystem.getAvailableMissions(state);

  assert.deepStrictEqual(restored[0].rewards[rewardKey], template.rewards[rewardKey]);
  assert.ok(restored[1].rewards.gems[0] > 0);
  assert.ok(restored[2].rewards.gems[0] > 0);
});

test('every mission now guarantees diamonds with rewards scaled by difficulty', function () {
  var ids = [
    'search_easy', 'collect_farm', 'rescue_house',
    'explore_market', 'rescue_station', 'eliminate_block',
    'explore_lab', 'collect_arsenal', 'eliminate_horde',
    'explore_base', 'rescue_convoy', 'eliminate_nest'
  ];
  for (var i = 0; i < ids.length; i++) {
    var mission = MissionSystem.getMissionById(ids[i]);
    assert.ok(mission.rewards.gems && mission.rewards.gems[0] > 0, ids[i] + ' should reward diamonds');
  }
  assert.ok(MissionSystem.getMissionById('explore_market').rewards.gems[0] > MissionSystem.getMissionById('search_easy').rewards.gems[0]);
  assert.ok(MissionSystem.getMissionById('explore_lab').rewards.gems[0] >= 12);
  assert.ok(MissionSystem.getMissionById('eliminate_horde').rewards.gems[1] >= 24);
  assert.ok(MissionSystem.getMissionById('explore_base').rewards.gems[0] > MissionSystem.getMissionById('explore_lab').rewards.gems[0]);
});

test('mission difficulty exposes a four-star display scale', function () {
  assert.strictEqual(MissionSystem.getDifficultyStars('easy'), '★☆☆☆');
  assert.strictEqual(MissionSystem.getDifficultyStars('normal'), '★★☆☆');
  assert.strictEqual(MissionSystem.getDifficultyStars('hard'), '★★★☆');
  assert.strictEqual(MissionSystem.getDifficultyStars('extreme'), '★★★★');
});

test('mission win rate gives a clear advantage to the stronger side', function () {
  assert.strictEqual(Math.round(CombatSystem.calculateWinRate(100, 100) * 100), 70);
  assert.strictEqual(Math.round(CombatSystem.calculateWinRate(50, 100) * 100), 20);
  assert.ok(CombatSystem.calculateWinRate(150, 100) >= 0.92);
  assert.ok(CombatSystem.calculateWinRate(200, 100) <= 0.97);
});

test('mission readiness combines team size supplies and member condition', function () {
  var state = freshState();
  var first = MemberSystem.createMember('char_001');
  var second = MemberSystem.createMember('char_002');
  state.members.push(first, second);
  var mission = MissionSystem.getMissionById('explore_lab');
  var soloSupplies = MissionSystem.getSupplyRecommendation(mission, 1);
  var teamSupplies = MissionSystem.getSupplyRecommendation(mission, 2);
  var soloReady = MissionSystem.getMissionReadiness(state, mission, [first], soloSupplies, null);
  var soloUnprepared = MissionSystem.getMissionReadiness(state, mission, [first], { food: 0, medkit: 0 }, null);
  var teamReady = MissionSystem.getMissionReadiness(state, mission, [first, second], teamSupplies, null);

  assert.ok(soloReady.effectivePower > soloUnprepared.effectivePower);
  assert.ok(teamReady.memberCountBonus > 0);
  assert.ok(teamReady.effectivePower > soloReady.effectivePower);
  assert.ok(teamReady.overallSuccessRate > soloReady.overallSuccessRate);

  var preparedRisk = MissionSystem.getSupplyRisk(state, mission, [first.id], soloSupplies);
  var unpreparedRisk = MissionSystem.getSupplyRisk(state, mission, [first.id], { food: 0, medkit: 0 });
  assert.ok(preparedRisk.successRate > unpreparedRisk.successRate);
  assert.ok(preparedRisk.lines[0].indexOf('预计成功率') !== -1);

  first.stamina = 20;
  first.morale = 20;
  first.currentHp = Math.floor(MemberSystem.getMaxHealth(first, state) / 2);
  var exhausted = MissionSystem.getMissionReadiness(state, mission, [first], soloSupplies, null);
  assert.ok(exhausted.effectivePower < soloReady.effectivePower);
  assert.ok(exhausted.battleWinRate < soloReady.battleWinRate);
});

test('mission readiness only counts firearms with available ammunition', function () {
  var state = freshState();
  var first = MemberSystem.createMember('char_001');
  var second = MemberSystem.createMember('char_002');
  var firearm = { firearm: true, ammoType: 'lightAmmo', bonus: { atk: 80 } };
  first.equipment.weapon = firearm;
  second.equipment.weapon = firearm;
  var mission = MissionSystem.getMissionById('eliminate_block');

  state.inventory.lightAmmo = 1;
  var oneRound = MissionSystem.getMissionReadiness(state, mission, [first, second], { food: 2, medkit: 1 }, null);
  state.inventory.lightAmmo = 2;
  var twoRounds = MissionSystem.getMissionReadiness(state, mission, [first, second], { food: 2, medkit: 1 }, null);

  assert.ok(twoRounds.basePower > oneRound.basePower);
});

test('mission battle logs are fully localized including legacy reports', function () {
  assert.strictEqual(MissionSystem.getBattleResultLabel('great_victory'), '大获全胜');
  assert.strictEqual(MissionSystem.getBattleResultLabel('narrow_defeat'), '惜败');
  assert.strictEqual(
    MissionSystem.localizeLogText('战斗结果：narrow_defeat。消耗1发lightAmmo。'),
    '战斗结果：惜败。消耗1发轻型子弹。'
  );
  assert.strictEqual(
    MissionSystem.getReportOutcome({
      type: 'rescue',
      success: false,
      outcome: '行动未能达成目标，小队已撤回营地',
      events: ['战斗结果：narrow_defeat。']
    }),
    '遭遇敌情，队伍战斗惜败，无法继续执行救援行动，已撤回营地'
  );
  assert.strictEqual(
    MissionSystem.localizeLogText('农场外围出现新的脚印。这一节点明确承接前一天的决定，队伍只会根据已经获得的线索和当前任务环境继续推进，不会跳转到无关遭遇。'),
    '农场外围出现新的脚印。'
  );
  assert.strictEqual(
    MissionSystem.localizeLogText('事件线索继续：下一次联络将承接本次决定。'),
    ''
  );
  assert.strictEqual(
    MissionSystem.localizeLogText('今日现场变化将作为同一条事件线索汇报，等待营地选择后再继续推进。'),
    ''
  );
  assert.strictEqual(MissionSystem.localizeLogText('队伍正在等待营地决定。'), '');
});

test('failed mission report records a localized battle cause', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  member.status = 'mission';
  state.members.push(member);
  var active = {
    missionId: 'failed_rescue_test',
    offerId: 'failed_rescue_test_day_1',
    mission: {
      id: 'failed_rescue_test',
      name: '测试救援行动',
      type: 'rescue',
      difficulty: 'normal',
      rewards: {},
      encounterRate: 1,
      enemyPower: 160
    },
    memberIds: [member.id],
    initialSupplies: { food: 0, medkit: 0 },
    supplies: { food: 0, medkit: 0 },
    conditions: { hungerPenalty: 0 },
    eventLog: ['战斗结果：narrow_defeat。']
  };
  state.activeMissions.push(active);

  var result = withRandomSequence([0, 0.99, 0.99, 0.99], function () {
    return MissionSystem.resolveMission(state, active);
  });
  var report = state.pendingMissionReports[0];

  assert.strictEqual(result.battleResult, 'narrow_defeat');
  assert.strictEqual(report.battleResult, 'narrow_defeat');
  assert.ok(report.outcome.indexOf('队伍战斗惜败') !== -1);
  assert.ok(report.events.every(function (line) { return line.indexOf('narrow_defeat') === -1; }));
});

test('night report groups multiple dispatched missions in one section', function () {
  var lines = NightEventSystem.formatMissionProgress([
    { name: '清理废弃农场', dailyLog: ['消耗1份任务口粮。'], completed: false, remainingDays: 2 },
    { name: '搜寻失踪人员', dailyLog: ['战斗结果：narrow_victory。'], completed: true, remainingDays: 0 }
  ]);
  var headings = lines.filter(function (line) { return line.indexOf('【派遣任务进展') === 0; });

  assert.strictEqual(headings.length, 1);
  assert.strictEqual(lines.some(function (line) { return line.indexOf('【任务途中') === 0; }), false);
  assert.ok(lines.indexOf('〔1〕清理废弃农场') !== -1);
  assert.ok(lines.indexOf('〔2〕搜寻失踪人员') !== -1);
  assert.ok(lines.some(function (line) { return line.indexOf('险胜') !== -1; }));
});

test('mission reports keep narrative together and move supply logs into a separate section', function () {
  var mixed = [
    '途中纪事：队伍抵达废弃农场。',
    '高驰：“谷仓里有人，我们先确认情况。”',
    '队伍消耗1份任务口粮，剩余2份。',
    '远程联络：谷仓门后传来回应。',
    '高驰：“营地，请决定下一步。”',
    '消耗1个医疗包处理轻伤，剩余0个。'
  ];
  var grouped = MissionSystem.groupMissionLogs(mixed, ['高驰']);

  assert.deepStrictEqual(grouped.story, [mixed[0], mixed[1], '谷仓门后传来回应。', mixed[4]]);
  assert.deepStrictEqual(grouped.status, [mixed[2], mixed[5]]);

  var lines = NightEventSystem.formatMissionProgress([
    { name: '清理废弃农场', dailyLog: mixed, completed: false, awaitingDecision: true, remainingDays: 0 }
  ]);
  assert.ok(lines.indexOf('【事件经过】') < lines.indexOf('【补给与状态】'));
  assert.ok(lines.indexOf('· ' + mixed[4]) < lines.indexOf('· ' + mixed[2]));
});

test('night report marks expedition contacts that need a player decision', function () {
  var lines = NightEventSystem.formatMissionProgress([
    { name: '探索废弃超市', dailyLog: ['远程联络：发现敌对营地。'], completed: false, awaitingDecision: true, remainingDays: 1 }
  ]);

  assert.ok(lines.some(function (line) { return line.indexOf('等待营地的远程决策') !== -1; }));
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
  var progress = withRandom(0.9, function () {
    return MissionSystem.advanceMissionDay(state, state.activeMissions[0]);
  });
  assert.strictEqual(progress.completed, false);
  assert.strictEqual(progress.awaitingDecision, true);
  assert.strictEqual(state.pendingMissionInteractions.length, 1);
  assert.ok(progress.dailyLog.some(function (line) { return line.indexOf('途中纪事：') === 0; }));
  assert.ok(progress.dailyLog.some(function (line) { return line.indexOf('：“') !== -1; }));
  assert.ok(progress.dailyLog.every(function (line) { return line.indexOf('队员：“') === -1; }));

  var interaction = state.pendingMissionInteractions[0];
  var safeChoice = interaction.choices[interaction.choices.length - 1];
  var decision = MissionInteractionSystem.resolveChoice(state, interaction.id, safeChoice.id);
  assert.strictEqual(decision.success, true);
  assert.strictEqual(state.pendingMissionInteractions.length, 0);
  var completion = withRandom(0.9, function () {
    return MissionSystem.resumeAfterInteraction(state, interaction.activeMissionId);
  });
  assert.strictEqual(completion.completed, true);
  assert.strictEqual(state.pendingMissionReports.length, 1);
});

test('solo mission stories only use the dispatched survivor as speaker', function () {
  var state = freshState();
  var courier = MemberSystem.createMember('char_025');
  courier.status = 'mission';
  state.members.push(courier);
  var active = {
    missionId: 'collect_farm', offerId: 'collect_farm_day_1',
    mission: MissionSystem.getMissionById('collect_farm'),
    memberIds: [courier.id], supplies: { food: 2, medkit: 0 },
    initialSupplies: { food: 2, medkit: 0 }, conditions: {}, eventLog: [],
    interactionsUsed: [], interactionRewards: {}, remainingDays: 1, daysElapsed: 1
  };
  state.activeMissions.push(active);

  var story = MissionInteractionSystem.buildDailyStory(state, active);
  assert.strictEqual(story.length, 3);
  assert.ok(story[1].indexOf('高驰：“') === 0);
  assert.ok(story[2].indexOf('高驰：“') === 0);
  assert.ok(story.every(function (line) { return line.indexOf('队员：“') === -1; }));

  var interaction = MissionInteractionSystem.queueInteraction(state, active, 'abandoned_clinic');
  assert.ok(interaction.dialogue.indexOf('高驰：“') === 0);
  assert.strictEqual(MissionSystem.localizeLogText('队员：“收到，我继续前进。”', ['高驰']), '高驰：“收到，我继续前进。”');
});

test('mission interactions contain substantial narrative context', function () {
  var forbiddenText = [
    '这一节点', '事件分支', '不会跳转', '重新抽取',
    '同一条线索', '线索继续', '线索收束', '下一阶段拥有'
  ];
  var storyTypes = Object.keys(MissionInteractions.travelStories);
  for (var i = 0; i < storyTypes.length; i++) {
    var stories = MissionInteractions.travelStories[storyTypes[i]];
    for (var j = 0; j < stories.length; j++) {
      assert.ok(stories[j].narrative.length >= 70, storyTypes[i] + ' story is too short');
      assert.ok(stories[j].dialogue.length >= 2, storyTypes[i] + ' story needs character dialogue');
    }
  }
  for (var e = 0; e < MissionInteractions.events.length; e++) {
    var event = MissionInteractions.events[e];
    assert.ok(event.narrative.length >= 70, event.id + ' event is too short');
    assert.ok(event.dialogue.length >= 50, event.id + ' dialogue is too short');
    var visibleText = event.narrative + event.dialogue;
    for (var c = 0; c < event.choices.length; c++) {
      visibleText += event.choices[c].label + event.choices[c].risk + event.choices[c].desc;
      var effect = event.choices[c].effect || {};
      visibleText += effect.winText || '';
      visibleText += effect.failText || '';
      visibleText += effect.resultText || '';
    }
    for (var f = 0; f < forbiddenText.length; f++) {
      assert.strictEqual(visibleText.indexOf(forbiddenText[f]), -1, event.id + ' exposes system copy: ' + forbiddenText[f]);
    }
  }
});

test('mission contact dialogue connects the scene assessment to the leader approach', function () {
  var state = freshState();
  var leader = MemberSystem.createMember('char_004');
  leader.status = 'mission';
  state.members.push(leader);
  var mission = MissionSystem.getMissionById('collect_arsenal');
  var active = {
    missionId: mission.id, offerId: mission.id + '_coherent_contact', mission: mission,
    memberIds: [leader.id], supplies: { food: 2, medkit: 0 }, initialSupplies: { food: 2, medkit: 0 },
    conditions: {}, eventLog: [], interactionsUsed: [], interactionRewards: {}, remainingDays: 2, daysElapsed: 1
  };
  state.activeMissions.push(active);

  var interaction = MissionInteractionSystem.queueInteraction(state, active, 'root_collect_arsenal');
  var assessmentIndex = interaction.dialogue.indexOf('目标物资周围出现新的人员活动');
  var approachIndex = interaction.dialogue.indexOf('我会先确认目标和射界');
  var choiceIndex = interaction.dialogue.indexOf('下一步由营地确认');

  assert.ok(assessmentIndex !== -1 && approachIndex > assessmentIndex && choiceIndex > approachIndex);
  assert.strictEqual(interaction.dialogue.indexOf('我会扣下第一枪，直到看清目标'), -1);
  assert.strictEqual(interaction.logLines[0].indexOf('远程联络：'), -1);
  assert.strictEqual(interaction.logLines[0], interaction.narrative);
});

test('rescuing stranded survivors requires real expedition food', function () {
  var state = freshState();
  state.gems = 0;
  var courier = MemberSystem.createMember('char_025');
  courier.status = 'mission';
  state.members.push(courier);
  var active = {
    missionId: 'collect_farm', offerId: 'collect_farm_day_1',
    mission: MissionSystem.getMissionById('collect_farm'),
    memberIds: [courier.id], supplies: { food: 0, medkit: 0 },
    initialSupplies: { food: 1, medkit: 0 }, conditions: {}, eventLog: [],
    interactionsUsed: [], interactionRewards: {}, remainingDays: 1
  };
  state.activeMissions.push(active);
  var interaction = MissionInteractionSystem.queueInteraction(state, active, 'stranded_family');
  interaction.contentVersion = 0;
  interaction.narrative = '旧版求救描述';
  interaction.dialogue = '队员：“旧版联络。”';
  interaction.logLines = ['远程联络：旧版求救描述', interaction.dialogue, '队伍正在等待营地决定。'];
  active.eventLog = interaction.logLines.slice();
  MissionInteractionSystem.getPending(state);
  assert.strictEqual(interaction.contentVersion, 8);
  assert.ok(interaction.narrative.length >= 85);
  assert.ok(interaction.dialogue.indexOf('只剩0份') !== -1);
  assert.ok(active.eventLog[0].indexOf('旧版求救描述') === -1);
  assert.strictEqual(active.eventLog[0].indexOf('远程联络：'), -1);
  var helpChoice = interaction.choices[0];
  delete helpChoice.requirements;

  var availability = MissionInteractionSystem.getChoiceAvailability(state, interaction, helpChoice);
  assert.strictEqual(availability.available, false);
  assert.ok(availability.reason.indexOf('任务口粮 0/1') !== -1);
  var blocked = MissionInteractionSystem.resolveChoice(state, interaction.id, 'help');
  assert.strictEqual(blocked.success, false);
  assert.strictEqual(blocked.blocked, true);
  assert.strictEqual(state.gems, 0);
  assert.strictEqual(state.pendingMissionInteractions.length, 1);
  assert.strictEqual(active.awaitingInteractionId, interaction.id);

  active.supplies.food = 1;
  assert.strictEqual(MissionInteractionSystem.getChoiceAvailability(state, interaction, helpChoice).available, true);
  var resolved = withRandom(0, function () {
    return MissionInteractionSystem.resolveChoice(state, interaction.id, 'help');
  });
  assert.strictEqual(resolved.success, true);
  assert.strictEqual(active.supplies.food, 0);
  assert.ok(resolved.rewards.gems >= 2);
});

test('hostile outpost interaction can grant bonus diamonds and write the decision story', function () {
  var state = freshState();
  state.gems = 0;
  var first = MemberSystem.createMember('char_003');
  var second = MemberSystem.createMember('char_004');
  first.status = 'mission';
  second.status = 'mission';
  state.members.push(first, second);
  var active = {
    missionId: 'explore_market', offerId: 'explore_market_day_1',
    mission: MissionSystem.getMissionById('explore_market'),
    memberIds: [first.id, second.id], supplies: { food: 2, medkit: 1 },
    initialSupplies: { food: 2, medkit: 1 }, conditions: {}, eventLog: [],
    interactionsUsed: [], interactionRewards: {}, remainingDays: 1
  };
  state.activeMissions.push(active);
  var interaction = withRandom(0, function () {
    return MissionInteractionSystem.queueInteraction(state, active, 'hostile_outpost');
  });
  var result = withRandom(0, function () {
    return MissionInteractionSystem.resolveChoice(state, interaction.id, 'assault');
  });

  assert.strictEqual(result.success, true);
  assert.ok(result.rewards.gems >= 2);
  assert.strictEqual(state.gems, result.rewards.gems);
  assert.strictEqual(active.interactionRewards.gems, result.rewards.gems);
  assert.ok(active.eventLog.some(function (line) { return line.indexOf('营地抉择：歼灭武装人员') === 0; }));
  assert.ok(active.eventLog.some(function (line) { return line.indexOf('途中收获：') === 0; }));
});

test('combat choices produce a complete scene-specific battle story', function () {
  var state = freshState();
  var leader = MemberSystem.createMember('char_003');
  var partner = MemberSystem.createMember('char_004');
  leader.status = 'mission';
  partner.status = 'mission';
  leader.equipment.weapon = {
    id: 'story_rifle', name: '改装步枪', firearm: true,
    ammoType: 'rifleAmmo', bonus: { atk: 28 }
  };
  partner.equipment.weapon = { id: 'story_pipe', name: '铁管', bonus: { atk: 12 } };
  state.inventory.rifleAmmo = 3;
  state.members.push(leader, partner);
  var mission = MissionSystem.getMissionById('eliminate_block');
  var active = {
    missionId: mission.id, offerId: mission.id + '_story_win', mission: mission,
    memberIds: [leader.id, partner.id], supplies: { food: 2, medkit: 1 },
    initialSupplies: { food: 2, medkit: 1 }, conditions: {}, eventLog: [],
    interactionsUsed: [], interactionRewards: {}, remainingDays: 2, daysElapsed: 2
  };
  state.activeMissions.push(active);
  var interaction = withRandom(0, function () {
    return MissionInteractionSystem.queueInteraction(state, active, 'root_eliminate_block');
  });
  var result = withRandom(0, function () {
    return MissionInteractionSystem.resolveChoice(state, interaction.id, 'direct');
  });

  assert.strictEqual(result.success, true);
  assert.ok(result.text.length >= 180);
  assert.ok(result.text.indexOf('主动诱敌集中歼灭') !== -1);
  assert.ok(result.text.indexOf(interaction.title) !== -1);
  assert.ok(result.text.indexOf(leader.name) !== -1);
  assert.ok(result.text.indexOf(partner.name) !== -1);
  assert.ok(result.text.indexOf('改装步枪') !== -1);
  assert.strictEqual(result.text.indexOf('战力'), -1);
  assert.strictEqual(result.text.indexOf('方案执行完毕'), -1);
  assert.strictEqual(result.text.indexOf('队伍按照营地指令抢占关键位置'), -1);
});

test('combat story assigns sensible roles for three and four member teams', function () {
  function runCombat(memberCount) {
    var state = freshState();
    var characterIds = ['char_001', 'char_002', 'char_003', 'char_004'];
    var members = [];
    for (var i = 0; i < memberCount; i++) {
      var member = MemberSystem.createMember(characterIds[i]);
      member.status = 'mission';
      members.push(member);
      state.members.push(member);
    }
    var mission = MissionSystem.getMissionById('eliminate_block');
    var active = {
      missionId: mission.id, offerId: mission.id + '_roles_' + memberCount, mission: mission,
      memberIds: members.map(function (member) { return member.id; }),
      supplies: { food: 2, medkit: 1 }, initialSupplies: { food: 2, medkit: 1 },
      conditions: {}, eventLog: [], interactionsUsed: [], interactionRewards: {},
      remainingDays: 2, daysElapsed: 1
    };
    state.activeMissions.push(active);
    var interaction = MissionInteractionSystem.queueInteraction(state, active, 'root_eliminate_block');
    var result = withRandom(0, function () {
      return MissionInteractionSystem.resolveChoice(state, interaction.id, 'direct');
    });
    return { result: result, members: members };
  }

  var three = runCombat(3);
  assert.ok(three.result.text.indexOf(three.members[2].name + '守在队尾') !== -1);
  assert.strictEqual(three.result.text.indexOf('其余1人分成前后两组'), -1);

  var four = runCombat(4);
  assert.ok(four.result.text.indexOf(four.members[2].name + '守住撤离线') !== -1);
  assert.ok(four.result.text.indexOf(four.members[3].name + '在前后位置之间') !== -1);
  assert.strictEqual(four.result.text.indexOf('其余2人分成前后两组'), -1);
});

test('failed combat story explains how a solo survivor retreats', function () {
  var state = freshState();
  state.day = 30;
  var member = MemberSystem.createMember('char_001');
  member.status = 'mission';
  member.baseStats = { atk: 1, def: 1, hp: 20 };
  member.currentHp = 20;
  state.members.push(member);
  var mission = MissionSystem.getMissionById('collect_arsenal');
  var active = {
    missionId: mission.id, offerId: mission.id + '_story_loss', mission: mission,
    memberIds: [member.id], supplies: { food: 1, medkit: 0 },
    initialSupplies: { food: 1, medkit: 0 }, conditions: {}, eventLog: [],
    interactionsUsed: [], interactionRewards: {}, remainingDays: 1, daysElapsed: 3
  };
  state.activeMissions.push(active);
  var interaction = withRandom(0, function () {
    return MissionInteractionSystem.queueInteraction(state, active, 'root_collect_arsenal');
  });
  var result = withRandom(0.99, function () {
    return MissionInteractionSystem.resolveChoice(state, interaction.id, 'direct');
  });

  assert.strictEqual(result.success, true);
  assert.ok(result.battleResult === 'narrow_defeat' || result.battleResult === 'crushing_defeat');
  assert.ok(result.text.length >= 180);
  assert.ok(result.text.indexOf(member.name) !== -1);
  assert.ok(result.text.indexOf('撤离') !== -1 || result.text.indexOf('脱离') !== -1);
  assert.ok(result.text.indexOf('没有队友接应') !== -1);
  assert.strictEqual(result.text.indexOf('战力'), -1);
});

test('mission event library provides linked three-choice nodes for every mission', function () {
  assert.ok(MissionInteractions.events.length >= 64);
  var missions = require('../js/data/missions');
  for (var i = 0; i < missions.length; i++) {
    var rootId = 'root_' + missions[i].id;
    var root = MissionInteractions.events.filter(function (event) { return event.id === rootId; })[0];
    var missionRoots = MissionInteractions.events.filter(function (event) {
      return event.root && event.missionIds.indexOf(missions[i].id) !== -1;
    });
    var openingTexts = {};
    for (var mr = 0; mr < missionRoots.length; mr++) openingTexts[missionRoots[mr].narrative] = true;
    assert.ok(root, 'missing mission root: ' + rootId);
    assert.ok(missionRoots.length >= 3, 'mission needs at least three openings: ' + missions[i].id);
    assert.strictEqual(Object.keys(openingTexts).length, missionRoots.length);
    assert.strictEqual(root.root, true);
    assert.strictEqual(root.stage, 1);
    assert.strictEqual(root.choices.length, 3);
    assert.ok(root.locationTags.length > 0 && root.peopleTags.length > 0 && root.contentTags.length > 0);
    for (var c = 0; c < root.choices.length; c++) assert.ok(root.choices[c].nextEvents.length >= 2);
  }
  for (var e = 0; e < MissionInteractions.events.length; e++) {
    assert.ok(MissionInteractions.events[e].choices.length >= 3, MissionInteractions.events[e].id + ' needs choices');
  }
});

test('repeated missions cannot use the same opening twice in a row', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  member.status = 'mission';
  state.members.push(member);
  var mission = MissionSystem.getMissionById('collect_farm');

  function createActive(suffix) {
    return {
      missionId: mission.id, offerId: mission.id + '_' + suffix, mission: mission,
      memberIds: [member.id], supplies: { food: 2, medkit: 0 }, initialSupplies: { food: 2, medkit: 0 },
      conditions: {}, eventLog: [], interactionsUsed: [], interactionRewards: {},
      remainingDays: 2, daysElapsed: 1
    };
  }

  var first = createActive('first');
  var second = createActive('second');
  state.activeMissions.push(first, second);
  var firstOpening = withRandom(0, function () { return MissionInteractionSystem.queueInteraction(state, first); });
  var secondOpening = withRandom(0, function () { return MissionInteractionSystem.queueInteraction(state, second); });

  assert.strictEqual(firstOpening.templateId, 'root_collect_farm');
  assert.notStrictEqual(secondOpening.templateId, firstOpening.templateId);
  assert.strictEqual(state.missionOpeningHistory[mission.id], secondOpening.templateId);
});

test('repeated mission chains avoid the previous event at each stage', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  member.status = 'mission';
  state.members.push(member);
  var mission = MissionSystem.getMissionById('collect_farm');

  function createStageTwoActive(suffix) {
    return {
      missionId: mission.id, offerId: mission.id + '_' + suffix, mission: mission,
      memberIds: [member.id], supplies: { food: 2, medkit: 0 }, initialSupplies: { food: 2, medkit: 0 },
      conditions: {}, eventLog: [], interactionsUsed: ['root_collect_farm'], interactionRewards: {},
      remainingDays: 2, daysElapsed: 2,
      eventChain: {
        chainId: mission.id, currentEventId: 'root_collect_farm',
        nextEventIds: ['collect_pressure_2', 'collect_trace_2'], history: []
      }
    };
  }

  var first = createStageTwoActive('chain_first');
  var second = createStageTwoActive('chain_second');
  var firstEvent = withRandom(0, function () { return MissionInteractionSystem.queueInteraction(state, first); });
  var secondEvent = withRandom(0, function () { return MissionInteractionSystem.queueInteraction(state, second); });

  assert.notStrictEqual(secondEvent.templateId, firstEvent.templateId);
  assert.strictEqual(state.missionEventHistory[mission.id + '_stage_2'], secondEvent.templateId);
});

test('mission travel stories avoid immediate repetition', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  state.members.push(member);
  var mission = MissionSystem.getMissionById('explore_market');
  var active = {
    missionId: mission.id, offerId: mission.id + '_travel', mission: mission,
    memberIds: [member.id], supplies: { food: 2, medkit: 0 }, daysElapsed: 1
  };

  var first = withRandom(0, function () { return MissionInteractionSystem.buildDailyStory(state, active); });
  active.daysElapsed = 2;
  var second = withRandom(0, function () { return MissionInteractionSystem.buildDailyStory(state, active); });

  assert.notStrictEqual(first[0], second[0]);
  assert.notStrictEqual(active.lastTravelStoryIndex, 0);
});

test('mission event chain matches context and follows the selected branch once per day', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  member.status = 'mission';
  state.members.push(member);
  var mission = MissionSystem.getMissionById('collect_farm');
  var active = {
    missionId: mission.id, offerId: mission.id + '_day_1', mission: mission,
    memberIds: [member.id], supplies: { food: 4, medkit: 1 }, initialSupplies: { food: 4, medkit: 1 },
    conditions: {}, eventLog: [], interactionsUsed: [], interactionRewards: {},
    remainingDays: 4, daysElapsed: 1
  };
  state.activeMissions.push(active);

  var root = withRandom(0, function () { return MissionInteractionSystem.queueInteraction(state, active); });
  assert.strictEqual(root.templateId, 'root_collect_farm');
  assert.strictEqual(root.choices.length, 3);
  assert.strictEqual(MissionInteractionSystem.queueInteraction(state, active), null);
  var nextCandidates = root.choices[2].nextEvents.slice();
  assert.strictEqual(MissionInteractionSystem.resolveChoice(state, root.id, 'chance').success, true);
  assert.deepStrictEqual(active.eventChain.nextEventIds, nextCandidates);

  active.daysElapsed = 2;
  var followUp = withRandom(0, function () { return MissionInteractionSystem.queueInteraction(state, active); });
  assert.ok(nextCandidates.indexOf(followUp.templateId) !== -1);
  assert.strictEqual(followUp.parentEventId, root.templateId);
  assert.strictEqual(followUp.stage, 2);
});

test('final mission choice returns members and queues the report immediately', function () {
  var state = freshState();
  state.day = 6;
  var member = MemberSystem.createMember('char_001');
  member.status = 'mission';
  state.members.push(member);
  var mission = MissionSystem.getMissionById('search_easy');
  var active = {
    missionId: mission.id, offerId: mission.id + '_day_6', mission: mission,
    memberIds: [member.id], supplies: { food: 1, medkit: 0 }, initialSupplies: { food: 1, medkit: 0 },
    conditions: {}, eventLog: [], interactionsUsed: [], interactionRewards: {},
    remainingDays: 0, daysElapsed: 1
  };
  state.activeMissions.push(active);
  var interaction = withRandom(0, function () { return MissionInteractionSystem.queueInteraction(state, active); });
  var decision = MissionInteractionSystem.resolveChoice(state, interaction.id, 'careful');
  assert.strictEqual(decision.shouldComplete, true);

  var completion = withRandom(0.9, function () {
    return MissionSystem.resumeAfterInteraction(state, interaction.activeMissionId);
  });
  assert.strictEqual(completion.completed, true);
  assert.strictEqual(state.activeMissions.length, 0);
  assert.notStrictEqual(member.status, 'mission');
  assert.strictEqual(state.pendingMissionReports.length, 1);
  assert.strictEqual(state.pendingMissionReports[0].returnDay, state.day);
});

test('four-day expedition follows one connected event node per day', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_004');
  member.status = 'mission';
  state.members.push(member);
  var mission = MissionSystem.getMissionById('explore_base');
  var active = {
    missionId: mission.id, offerId: mission.id + '_day_1', mission: mission,
    memberIds: [member.id], supplies: { food: 8, medkit: 2 }, initialSupplies: { food: 8, medkit: 2 },
    conditions: {}, eventLog: [], interactionsUsed: [], interactionRewards: {},
    remainingDays: 4, daysElapsed: 0, lastInteractionElapsedDay: 0
  };
  state.activeMissions.push(active);

  var previous = null;
  for (var day = 1; day <= 4; day++) {
    active.daysElapsed = day;
    var interaction = withRandom(0, function () {
      return MissionInteractionSystem.queueInteraction(state, active);
    });
    assert.ok(interaction);
    assert.strictEqual(interaction.stage, day);
    assert.strictEqual(MissionInteractionSystem.queueInteraction(state, active), null);
    if (previous) assert.ok(previous.nextEvents.indexOf(interaction.templateId) !== -1);
    var choice = interaction.choices[day % interaction.choices.length];
    previous = { nextEvents: choice.nextEvents.slice() };
    assert.strictEqual(MissionInteractionSystem.resolveChoice(state, interaction.id, choice.id).success, true);
    assert.strictEqual(active.eventChain.history.length, day);
  }
  assert.strictEqual(active.interactionsUsed.length, 4);
  assert.deepStrictEqual(active.eventChain.nextEventIds, []);
});

test('completed mission queues a return report and brings unused supplies home', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  member.status = 'mission';
  state.members.push(member);
  state.inventory.food = 5;
  state.inventory.medkit = 0;
  var active = {
    missionId: 'search_easy',
    offerId: 'search_easy_day_1',
    mission: MissionSystem.getMissionById('search_easy'),
    memberIds: [member.id],
    initialSupplies: { food: 3, medkit: 2 },
    supplies: { food: 1, medkit: 1 },
    conditions: { hungerDays: 0, hungerPenalty: 0 },
    eventLog: ['队伍绕开倒塌路段，安全抵达目标区域。']
  };
  state.activeMissions.push(active);
  var foodBefore = state.inventory.food;

  var result = withRandom(0.9, function () {
    return MissionSystem.resolveMission(state, active);
  });
  var report = state.pendingMissionReports[0];

  assert.strictEqual(state.activeMissions.length, 0);
  assert.strictEqual(state.pendingMissionReports.length, 1);
  assert.deepStrictEqual(report.suppliesConsumed, { food: 2, medkit: 1 });
  assert.deepStrictEqual(report.suppliesReturned, { food: 1, medkit: 1 });
  assert.strictEqual(state.inventory.food, foodBefore + result.rewards.food + 1);
  assert.strictEqual(state.inventory.medkit, 1);
  assert.ok(report.events.some(function (line) { return line.indexOf('倒塌路段') !== -1; }));
  assert.strictEqual(report.memberConditions[0].injuryLabel, '无伤');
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

test('team equipment editor filters, replaces and unequips gear', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  var knife = { id: 'test_knife', instanceId: 'knife_1', name: '测试短刀', type: 'weapon', bonus: { atk: 5 } };
  var bow = { id: 'test_bow', instanceId: 'bow_1', name: '测试长弓', type: 'weapon', bonus: { atk: 8 } };
  var vest = { id: 'arm_test_vest', instanceId: 'vest_1', name: '测试护甲', type: 'armor', bonus: { def: 6 } };
  state.members.push(member);
  state.equipmentBag = [knife, bow, vest];

  assert.deepStrictEqual(InventorySystem.getAvailableEquipment(state, 'weapon'), [knife, bow]);
  assert.deepStrictEqual(InventorySystem.getAvailableEquipment(state, 'armor'), [vest]);
  assert.strictEqual(InventorySystem.equipMember(state, member.id, knife.instanceId, 'weapon').success, true);
  assert.strictEqual(member.equipment.weapon, knife);
  assert.strictEqual(state.equipmentBag.indexOf(knife), -1);

  var replaced = InventorySystem.equipMember(state, member.id, bow.instanceId, 'weapon');
  assert.strictEqual(replaced.success, true);
  assert.strictEqual(replaced.previous, knife);
  assert.strictEqual(member.equipment.weapon, bow);
  assert.ok(state.equipmentBag.indexOf(knife) !== -1);

  var unequipped = InventorySystem.unequipMember(state, member.id, 'weapon');
  assert.strictEqual(unequipped.success, true);
  assert.strictEqual(member.equipment.weapon, null);
  assert.ok(state.equipmentBag.indexOf(bow) !== -1);
});

test('equipment options keep equipped gear visible with its owner', function () {
  var state = freshState();
  var first = MemberSystem.createMember('char_001');
  var second = MemberSystem.createMember('char_002');
  var knife = { id: 'test_owned_knife', instanceId: 'owned_knife_1', name: '佩戴中的短刀', type: 'weapon', bonus: { atk: 5 } };
  var bow = { id: 'test_stored_bow', instanceId: 'stored_bow_1', name: '仓库长弓', type: 'weapon', bonus: { atk: 8 } };
  first.equipment.weapon = knife;
  state.members.push(first, second);
  state.equipmentBag = [bow];

  var options = InventorySystem.getEquipmentOptions(state, 'weapon');
  assert.strictEqual(options.length, 2);
  assert.strictEqual(options[0].location, 'storage');
  assert.strictEqual(options[1].location, 'equipped');
  assert.strictEqual(options[1].owner, first.name);
  assert.strictEqual(options[1].ownerId, first.id);
});

test('equipped gear can transfer between members while replaced gear returns to storage', function () {
  var state = freshState();
  var source = MemberSystem.createMember('char_001');
  var target = MemberSystem.createMember('char_002');
  var sourceWeapon = { id: 'test_source_weapon', instanceId: 'source_weapon_1', name: '来源武器', type: 'weapon', bonus: { atk: 9 } };
  var targetWeapon = { id: 'test_target_weapon', instanceId: 'target_weapon_1', name: '原有武器', type: 'weapon', bonus: { atk: 4 } };
  source.equipment.weapon = sourceWeapon;
  target.equipment.weapon = targetWeapon;
  state.members.push(source, target);

  var result = InventorySystem.equipMember(state, target.id, sourceWeapon.instanceId, 'weapon', source.id);
  assert.strictEqual(result.success, true);
  assert.strictEqual(result.sourceMember, source);
  assert.strictEqual(source.equipment.weapon, null);
  assert.strictEqual(target.equipment.weapon, sourceWeapon);
  assert.ok(state.equipmentBag.indexOf(targetWeapon) !== -1);
});

test('mission members cannot change equipment', function () {
  var state = freshState();
  var member = MemberSystem.createMember('char_001');
  var weapon = { id: 'test_weapon', instanceId: 'weapon_1', name: '测试武器', type: 'weapon', bonus: { atk: 5 } };
  state.members.push(member);
  state.equipmentBag = [weapon];
  member.status = 'mission';

  assert.strictEqual(InventorySystem.equipMember(state, member.id, weapon.instanceId, 'weapon').success, false);
  assert.strictEqual(member.equipment.weapon, null);
  assert.strictEqual(state.equipmentBag.length, 1);
});

test('mission member equipment stays visible but cannot be transferred', function () {
  var state = freshState();
  var source = MemberSystem.createMember('char_001');
  var target = MemberSystem.createMember('char_002');
  var weapon = { id: 'test_locked_weapon', instanceId: 'locked_weapon_1', name: '任务武器', type: 'weapon', bonus: { atk: 5 } };
  source.equipment.weapon = weapon;
  source.status = 'mission';
  state.members.push(source, target);

  var option = InventorySystem.getEquipmentOptions(state, 'weapon')[0];
  assert.strictEqual(option.owner, source.name);
  assert.strictEqual(option.locked, true);
  assert.strictEqual(InventorySystem.equipMember(state, target.id, weapon.instanceId, 'weapon', source.id).success, false);
  assert.strictEqual(source.equipment.weapon, weapon);
  assert.strictEqual(target.equipment.weapon, null);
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
  assert.ok(Array.isArray(migrated.pendingMissionReports));
  assert.ok(Array.isArray(migrated.pendingMissionInteractions));
  assert.strictEqual(migrated.inventory.herb, 0);
  assert.strictEqual(migrated.inventory.bandage, 0);
  assert.strictEqual(migrated.inventory.herbalMedicine, 0);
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

  assert.strictEqual(member.profileVersion, 5);
  assert.ok(member.personality && member.trait && member.traits && member.appearance);
  assert.strictEqual(member.traits.length, 4);
  assert.deepStrictEqual(member.baseStats, Characters[3].baseStats);
  assert.strictEqual(member.equipment.weapon.id, 'legacy_weapon');
  assert.strictEqual(member.status, 'guard');
  assert.strictEqual(member.stamina, 63);
  assert.strictEqual(member.currentHp, Characters[3].baseStats.hp);
});

test('legacy duplicate survivors merge into one member and award fragments', function () {
  var first = MemberSystem.createMember('char_015');
  var duplicate = MemberSystem.createMember('char_015');
  delete first.charId;
  first.star = 1;
  first.equipment.weapon = { id: 'legacy_knife', instanceId: 'legacy_knife_1', name: '旧匕首' };
  duplicate.star = 2;
  duplicate.equipment.armor = { id: 'legacy_coat', instanceId: 'legacy_coat_1', name: '旧外套' };
  var legacy = {
    version: '1.0', day: 6, members: [first, duplicate], fragments: {},
    buildings: { tower: { level: 1, guards: ['char_015', 'char_015'] } }
  };
  global.tap = {
    getStorageSync: function (key) { return key === 'saveData_slot_1' ? JSON.stringify(legacy) : ''; },
    setStorageSync: function () {}
  };
  var migrated = Storage.load(1);
  var member = migrated.members[0];

  assert.strictEqual(migrated.members.length, 1);
  assert.strictEqual(member.charId, 'char_015');
  assert.strictEqual(member.star, 2);
  assert.strictEqual(member.equipment.weapon.id, 'legacy_knife');
  assert.strictEqual(member.equipment.armor.id, 'legacy_coat');
  assert.strictEqual(migrated.fragments.char_015, 10);
  assert.deepStrictEqual(migrated.buildings.tower.guards, ['char_015']);
});

test('legacy saves refresh exhausted merchants and expand fixed mission branches', function () {
  var legacy = freshState();
  legacy.merchantAvailable = true;
  legacy.merchantShop = [{ item: { id: 'old_item' }, price: 10, sold: true }];
  legacy.activeMissions = [{
    missionId: 'collect_farm', offerId: 'collect_farm_legacy',
    mission: MissionSystem.getMissionById('collect_farm'), memberIds: [],
    supplies: {}, conditions: {}, eventLog: [], interactionsUsed: [],
    eventChain: {
      chainId: 'collect_farm', currentEventId: 'root_collect_farm',
      nextEventIds: ['collect_pressure_2'], history: []
    },
    remainingDays: 2, daysElapsed: 1
  }];
  global.tap = {
    getStorageSync: function (key) { return key === 'saveData_slot_1' ? JSON.stringify(legacy) : ''; },
    setStorageSync: function () {}
  };

  var migrated = Storage.load(1);
  assert.deepStrictEqual(migrated.merchantShop, []);
  assert.deepStrictEqual(migrated.activeMissions[0].eventChain.nextEventIds, ['collect_pressure_2', 'collect_trace_2']);
});

test('gacha recognizes legacy members without charId as duplicates', function () {
  var state = freshState();
  state.members = [{ id: 'char_015', name: '孙芳菲' }];
  var result = withRandomSequence([0.7, 0.26], function () {
    return GachaSystem.pull(state, 1)[0];
  });

  assert.strictEqual(result.duplicate, true);
  assert.strictEqual(result.charId, 'char_015');
  assert.strictEqual(state.members.length, 1);
  assert.strictEqual(state.fragments.char_015, 10);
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

test('each merchant arrival replaces exhausted stock with new unsold goods', function () {
  var state = { money: 1000, inventory: {}, equipmentBag: [], merchantAvailable: false, merchantShop: [] };
  var firstShop = withRandom(0, function () { return MerchantSystem.generateShop(state); });
  for (var i = 0; i < firstShop.length; i++) firstShop[i].sold = true;
  var merchantEvent = Events.filter(function (event) { return event.id === 'merchant'; })[0];
  var message = withRandom(0.5, function () { return merchantEvent.effect(state); });

  assert.strictEqual(state.merchantAvailable, true);
  assert.ok(state.merchantShop.length >= 3);
  assert.ok(state.merchantShop.every(function (entry) { return entry.sold === false; }));
  assert.ok(message.indexOf('新商品') !== -1);
  MerchantSystem.dismiss(state);
  assert.strictEqual(state.merchantAvailable, false);
  assert.deepStrictEqual(state.merchantShop, []);
});

test('wanderer event respects dormitory capacity', function () {
  var state = freshState();
  var wanderer = Events.filter(function (event) { return event.id === 'wanderer'; })[0];
  while (state.members.length < 20) {
    state.members.push(MemberSystem.createMember('char_001'));
  }
  var before = state.members.length;
  var message = wanderer.effect(state);
  assert.strictEqual(state.members.length, before);
  assert.ok(message.indexOf('宿舍已满') !== -1);
});

test('camp events tell a scene with character dialogue before the result', function () {
  var state = freshState();
  state.members.push(MemberSystem.createMember('char_001'));
  state.members.push(MemberSystem.createMember('char_009'));
  var conflict = Events.filter(function (event) { return event.id === 'conflict'; })[0];
  var message = withRandomSequence([0, 0.9], function () { return conflict.effect(state); });
  var lines = message.split('\n');

  assert.ok(lines.length >= 4);
  assert.ok(lines.some(function (line) { return line.indexOf('：“') !== -1; }));
  assert.ok(lines[lines.length - 1].indexOf('结果：') === 0);
});

if (failures > 0) process.exitCode = 1;
else console.log('All module system tests passed.');
