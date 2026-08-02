var LEGACY_SAVE_KEY = 'saveData';
var SAVE_KEY_PREFIX = 'saveData_slot_';
var MAX_SAVE_SLOTS = 3;
var CURRENT_VERSION = '2.0';

function getDefaultState() {
  return {
    version: CURRENT_VERSION,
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
    inventory: {
      wood: 10,
      steel: 0,
      cloth: 5,
      food: 20,
      medkit: 1,
      electronics: 0,
      lightAmmo: 0,
      rifleAmmo: 0,
    },
    equipmentBag: [],
    unlockedBlueprints: ['bp_club', 'bp_bow', 'bp_light_ammo'],
    activeMissions: [],
    dailyMissions: [],
    missionRefreshDay: 0,
    lastMealDay: 0,
    salvage: { day: 0, runs: 0 },
    merchantAvailable: false,
    merchantShop: [],
    gacha: {
      totalPulls: 0,
      srPity: 0,
      ssrPity: 0,
    },
    story: {
      mainQuest: 'quest_001',
      completedQuests: [],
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
    gameState.lastSavedAt = Date.now();
    tap.setStorageSync(slotKey(slot), JSON.stringify(gameState));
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
    var state = JSON.parse(raw);
    return migrate(state);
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

function migrate(state) {
  if (!state || typeof state !== 'object') return getDefaultState();
  mergeMissing(state, getDefaultState());

  var buildingKeys = ['tent', 'dormitory', 'command', 'radio', 'tower', 'canteen', 'workshop', 'wall'];
  if (!state.buildings) state.buildings = {};
  for (var i = 0; i < buildingKeys.length; i++) {
    var key = buildingKeys[i];
    if (!state.buildings[key]) state.buildings[key] = { level: 1 };
    if (!state.buildings[key].level || state.buildings[key].level < 1) {
      state.buildings[key].level = 1;
    }
  }

  var members = state.members || [];
  for (var j = 0; j < members.length; j++) {
    if (!members[j].id) members[j].id = members[j].charId;
    if (!members[j].equipment) members[j].equipment = { weapon: null, armor: null };
    if (!members[j].relationships) {
      members[j].relationships = { spouse: null, children: [], affinity: {} };
    }
    if (typeof members[j].stamina !== 'number') members[j].stamina = 100;
    if (typeof members[j].morale !== 'number') members[j].morale = 80;
    if (members[j].injury) {
      members[j].status = 'injured';
    } else if (!members[j].status || members[j].status === 'injured') {
      members[j].status = 'idle';
    }
  }

  var activeMissions = state.activeMissions || [];
  for (var k = 0; k < activeMissions.length; k++) {
    if (typeof activeMissions[k].remainingDays !== 'number') activeMissions[k].remainingDays = 1;
    if (!activeMissions[k].supplies) activeMissions[k].supplies = {};
  }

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
