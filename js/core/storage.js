var LEGACY_SAVE_KEY = 'saveData';
var SAVE_KEY_PREFIX = 'saveData_slot_';
var MAX_SAVE_SLOTS = 3;
var CURRENT_VERSION = '2.0';
var Characters = require('../data/characters');

function getCharacterProfile(charId) {
  for (var i = 0; i < Characters.length; i++) {
    if (Characters[i].id === charId) return Characters[i];
  }
  return null;
}

function getDefaultState() {
  return {
    version: CURRENT_VERSION,
    saveSlot: 1,
    day: 1,
    money: 0,
    gems: 200,
    buildings: {
      tent: { level: 1, patients: [] },
      dormitory: { level: 1, residents: [] },
      command: { level: 1 },
      radio: { level: 1 },
      tower: { level: 1, guards: [] },
      canteen: { level: 1, food: 20 },
      workshop: { level: 1 },
      wall: { level: 1 },
    },
    members: [],
    fragments: {},
    preparedMeals: {},
    inventory: {
      wood: 10,
      steel: 0,
      cloth: 5,
      food: 20,
      medkit: 1,
      bandage: 0,
      herb: 0,
      herbalMedicine: 0,
      electronics: 0,
      lightAmmo: 0,
      rifleAmmo: 0,
    },
    equipmentBag: [],
    unlockedBlueprints: ['bp_club', 'bp_bow', 'bp_light_ammo'],
    activeMissions: [],
    pendingMissionInteractions: [],
    pendingMissionReports: [],
    dailyMissions: [],
    missionRefreshDay: 0,
    lastMealDay: 0,
    salvage: { day: 0, runs: 0 },
    merchantAvailable: false,
    merchantShop: [],
    missionOpeningHistory: {},
    missionEventHistory: {},
    missionTravelHistory: {},
    gacha: {
      totalPulls: 0,
      srPity: 0,
      ssrPity: 0,
    },
    adCounts: {
      lastResetDay: 0,
      rewarded_ten_pull: 0,
    },
    story: {
      mainQuest: 'quest_001',
      completedQuests: [],
      prologueSeen: false,
      flags: {},
    },
    stats: {
      maxSurvivalDays: 0,
      totalZombiesKilled: 0,
      totalMembersRecruited: 0,
    },
  };
}

function normalizeSlot(slot) {
  var n = parseInt(slot, 10);
  if (!n || n < 1 || n > MAX_SAVE_SLOTS) return 1;
  return n;
}

function slotKey(slot) {
  return SAVE_KEY_PREFIX + normalizeSlot(slot);
}

function migrateLegacySaveIfNeeded() {
  try {
    var legacyRaw = tap.getStorageSync(LEGACY_SAVE_KEY);
    if (!legacyRaw) return;
    var slot1Raw = tap.getStorageSync(slotKey(1));
    if (!slot1Raw) {
      tap.setStorageSync(slotKey(1), legacyRaw);
    }
    tap.setStorageSync(LEGACY_SAVE_KEY, '');
  } catch (e) {}
}

function save(gameState, slot) {
  try {
    migrateLegacySaveIfNeeded();
    if (!gameState) return false;
    var targetSlot = normalizeSlot(slot || gameState.saveSlot || 1);
    gameState.saveSlot = targetSlot;
    gameState.lastSavedAt = Date.now();
    tap.setStorageSync(slotKey(targetSlot), JSON.stringify(gameState));
    return true;
  } catch (e) {
    console.error('Save failed:', e);
    return false;
  }
}

function load(slot) {
  try {
    migrateLegacySaveIfNeeded();
    var raw = tap.getStorageSync(slotKey(slot));
    if (!raw) return null;
    var state = migrate(JSON.parse(raw));
    state.saveSlot = normalizeSlot(slot);
    var migratedRaw = JSON.stringify(state);
    if (migratedRaw !== raw) tap.setStorageSync(slotKey(slot), migratedRaw);
    return state;
  } catch (e) {
    console.error('Load failed:', e);
    return null;
  }
}

function hasSave(slot) {
  try {
    migrateLegacySaveIfNeeded();
    if (slot) {
      return !!tap.getStorageSync(slotKey(slot));
    }
    for (var i = 1; i <= MAX_SAVE_SLOTS; i++) {
      if (tap.getStorageSync(slotKey(i))) return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}

function deleteSave(slot) {
  try {
    migrateLegacySaveIfNeeded();
    if (slot) {
      tap.setStorageSync(slotKey(slot), '');
    } else {
      for (var i = 1; i <= MAX_SAVE_SLOTS; i++) {
        tap.setStorageSync(slotKey(i), '');
      }
    }
    return true;
  } catch (e) {
    return false;
  }
}

function getSaveSlots() {
  migrateLegacySaveIfNeeded();
  var result = [];
  for (var i = 1; i <= MAX_SAVE_SLOTS; i++) {
    var raw = '';
    try {
      raw = tap.getStorageSync(slotKey(i));
    } catch (e) {
      raw = '';
    }
    if (!raw) {
      result.push({ slot: i, hasSave: false, savedAt: 0, day: 0, members: 0, summary: '空档' });
      continue;
    }
    try {
      var state = migrate(JSON.parse(raw));
      var day = state.day || 1;
      var members = (state.members || []).length;
      result.push({
        slot: i,
        hasSave: true,
        savedAt: state.lastSavedAt || 0,
        day: day,
        members: members,
        summary: '第' + day + '天 / 队员' + members + '人'
      });
    } catch (e) {
      result.push({ slot: i, hasSave: true, savedAt: 0, day: 0, members: 0, summary: '存档损坏' });
    }
  }
  return result;
}

function replaceMemberReference(list, oldId, newId) {
  if (!Array.isArray(list)) return;
  var result = [];
  for (var i = 0; i < list.length; i++) {
    var value = list[i] === oldId ? newId : list[i];
    if (result.indexOf(value) === -1) result.push(value);
  }
  list.length = 0;
  for (var j = 0; j < result.length; j++) list.push(result[j]);
}

function remapDuplicateReferences(state, duplicateId, primaryId) {
  var buildings = state.buildings || {};
  replaceMemberReference(buildings.tower && buildings.tower.guards, duplicateId, primaryId);
  replaceMemberReference(buildings.tent && buildings.tent.patients, duplicateId, primaryId);
  replaceMemberReference(buildings.dormitory && buildings.dormitory.residents, duplicateId, primaryId);
  var missions = state.activeMissions || [];
  for (var i = 0; i < missions.length; i++) {
    replaceMemberReference(missions[i].memberIds, duplicateId, primaryId);
  }
}

function preserveDuplicateEquipment(state, primary, duplicate) {
  if (!primary.equipment) primary.equipment = { weapon: null, armor: null };
  var duplicateEquipment = duplicate.equipment || {};
  var slots = ['weapon', 'armor'];
  for (var i = 0; i < slots.length; i++) {
    var slot = slots[i];
    var item = duplicateEquipment[slot];
    if (!item) continue;
    if (!primary.equipment[slot]) {
      primary.equipment[slot] = item;
    } else if (primary.equipment[slot].instanceId !== item.instanceId) {
      state.equipmentBag.push(item);
    }
  }
}

function normalizeAndDedupeMembers(state) {
  var members = state.members || [];
  var uniqueMembers = [];
  var ownedByCharacter = {};
  var fragmentRewards = { N: 5, R: 10, SR: 30, SSR: 80 };
  for (var i = 0; i < members.length; i++) {
    var member = members[i];
    var profile = getCharacterProfile(member.charId || member.id);
    if (!profile) {
      uniqueMembers.push(member);
      continue;
    }
    member.charId = profile.id;
    var primary = ownedByCharacter[profile.id];
    if (!primary) {
      ownedByCharacter[profile.id] = member;
      uniqueMembers.push(member);
      continue;
    }
    primary.star = Math.max(primary.star || 1, member.star || 1);
    primary.level = Math.max(primary.level || 1, member.level || 1);
    primary.exp = Math.max(primary.exp || 0, member.exp || 0);
    preserveDuplicateEquipment(state, primary, member);
    state.fragments[profile.id] = (state.fragments[profile.id] || 0) + (fragmentRewards[profile.rarity] || 5);
    remapDuplicateReferences(state, member.id, primary.id);
  }
  state.members = uniqueMembers;
}

function migrate(state) {
  if (!state || typeof state !== 'object') return getDefaultState();
  mergeMissing(state, getDefaultState());

  if (state.merchantAvailable && Array.isArray(state.merchantShop) && state.merchantShop.length > 0) {
    var hasUnsoldMerchantItem = false;
    for (var ms = 0; ms < state.merchantShop.length; ms++) {
      if (!state.merchantShop[ms].sold) {
        hasUnsoldMerchantItem = true;
        break;
      }
    }
    if (!hasUnsoldMerchantItem) state.merchantShop = [];
  }

  var buildingKeys = ['tent', 'dormitory', 'command', 'radio', 'tower', 'canteen', 'workshop', 'wall'];
  if (!state.buildings) state.buildings = {};
  for (var i = 0; i < buildingKeys.length; i++) {
    var key = buildingKeys[i];
    if (!state.buildings[key]) state.buildings[key] = { level: 1 };
    if (!state.buildings[key].level || state.buildings[key].level < 1) {
      state.buildings[key].level = 1;
    }
  }

  normalizeAndDedupeMembers(state);

  var members = state.members || [];
  for (var j = 0; j < members.length; j++) {
    if (!members[j].id) members[j].id = members[j].charId;
    if (!members[j].equipment) members[j].equipment = { weapon: null, armor: null };
    if (!members[j].relationships) {
      members[j].relationships = { spouse: null, children: [], affinity: {} };
    }
    if (typeof members[j].stamina !== 'number') members[j].stamina = 100;
    if (typeof members[j].morale !== 'number') members[j].morale = 80;
    if (typeof members[j].star !== 'number' || members[j].star < 1) members[j].star = 1;
    if (members[j].star > 5) members[j].star = 5;
    var needsCurrentHp = typeof members[j].currentHp !== 'number';
    var memberOnMission = false;
    var existingMissions = state.activeMissions || [];
    for (var am = 0; am < existingMissions.length; am++) {
      if ((existingMissions[am].memberIds || []).indexOf(members[j].id) !== -1) {
        memberOnMission = true;
        break;
      }
    }
    if (memberOnMission) {
      members[j].status = 'mission';
    } else if (members[j].injury) {
      members[j].status = 'injured';
    } else if (!members[j].status || members[j].status === 'injured') {
      members[j].status = 'idle';
    }

    var profile = getCharacterProfile(members[j].charId || members[j].id);
    if (profile) {
      var needsProfileUpgrade = (members[j].profileVersion || 0) < (profile.profileVersion || 1);
      if (needsProfileUpgrade) {
        members[j].baseStats = cloneValue(profile.baseStats);
        members[j].name = profile.name;
        members[j].rarity = profile.rarity;
        members[j].specialty = profile.specialty;
        members[j].age = profile.age;
        members[j].desc = profile.desc;
      }
      if (needsProfileUpgrade || !members[j].personality) members[j].personality = profile.personality;
      if (needsProfileUpgrade || !members[j].trait) members[j].trait = cloneValue(profile.trait);
      if (needsProfileUpgrade || !members[j].traits) members[j].traits = cloneValue(profile.traits);
      if (needsProfileUpgrade || !members[j].appearance) members[j].appearance = cloneValue(profile.appearance);
      members[j].profileVersion = profile.profileVersion || 1;
    }
    if (needsCurrentHp) {
      var memberStats = members[j].baseStats || members[j].stats || {};
      members[j].currentHp = typeof memberStats.hp === 'number' ? memberStats.hp : 50;
    }
  }

  var activeMissions = state.activeMissions || [];
  for (var k = 0; k < activeMissions.length; k++) {
    if (typeof activeMissions[k].remainingDays !== 'number') activeMissions[k].remainingDays = 1;
    if (!activeMissions[k].supplies) activeMissions[k].supplies = {};
    if (activeMissions[k].supplies.costs) activeMissions[k].supplies = cloneValue(activeMissions[k].supplies.costs);
    if (!activeMissions[k].conditions) activeMissions[k].conditions = { hungerDays: 0, hungerPenalty: 0 };
    if (!activeMissions[k].eventLog) activeMissions[k].eventLog = [];
    if (!activeMissions[k].initialSupplies) activeMissions[k].initialSupplies = cloneValue(activeMissions[k].supplies);
    if (!activeMissions[k].interactionRewards) activeMissions[k].interactionRewards = {};
    if (!activeMissions[k].interactionsUsed) activeMissions[k].interactionsUsed = [];
    if (typeof activeMissions[k].daysElapsed !== 'number') activeMissions[k].daysElapsed = 0;
    var missionType = activeMissions[k].mission && activeMissions[k].mission.type;
    var eventChain = activeMissions[k].eventChain;
    var nextEventIds = eventChain && eventChain.nextEventIds;
    if (missionType && Array.isArray(nextEventIds) && nextEventIds.length === 1) {
      var nextEventId = nextEventIds[0];
      if (nextEventId === missionType + '_pressure_2' || nextEventId === missionType + '_trace_2') {
        eventChain.nextEventIds = [missionType + '_pressure_2', missionType + '_trace_2'];
      } else if (nextEventId === missionType + '_threat_3' || nextEventId === missionType + '_opportunity_3') {
        eventChain.nextEventIds = [missionType + '_threat_3', missionType + '_opportunity_3'];
      } else if (nextEventId === missionType + '_resolution_4' || nextEventId === missionType + '_secret_4') {
        eventChain.nextEventIds = [missionType + '_resolution_4', missionType + '_secret_4'];
      }
    }
  }

  if (!Array.isArray(state.pendingMissionInteractions)) state.pendingMissionInteractions = [];
  if (!Array.isArray(state.pendingMissionReports)) state.pendingMissionReports = [];

  state.version = CURRENT_VERSION;

  return state;
}

function mergeMissing(target, defaults) {
  var keys = Object.keys(defaults);
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var defaultValue = defaults[key];
    if (typeof target[key] === 'undefined' || target[key] === null) {
      target[key] = cloneValue(defaultValue);
    } else if (isPlainObject(target[key]) && isPlainObject(defaultValue)) {
      mergeMissing(target[key], defaultValue);
    }
  }
}

function isPlainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function cloneValue(value) {
  if (!value || typeof value !== 'object') return value;
  return JSON.parse(JSON.stringify(value));
}

module.exports = {
  save: save,
  load: load,
  hasSave: hasSave,
  deleteSave: deleteSave,
  getSaveSlots: getSaveSlots,
  maxSaveSlots: MAX_SAVE_SLOTS,
  getDefaultState: getDefaultState,
};
