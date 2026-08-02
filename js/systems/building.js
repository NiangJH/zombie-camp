var BuildingData = require('../data/buildings');

var MAX_LEVEL = 4;

var BuildingSystem = {
  getLevel: function (gameState, key) {
    var b = gameState.buildings && gameState.buildings[key];
    if (!b) return 0;
    return b.level || 0;
  },

  getData: function (key, level) {
    var building = BuildingData[key];
    if (!building || level < 1 || level > MAX_LEVEL) return null;
    return building.levels[level];
  },

  isUnlocked: function (gameState, key) {
    return this.getLevel(gameState, key) > 0;
  },

  canBuild: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return false;
    var currentLevel = this.getLevel(gameState, key);
    if (currentLevel > 0) return false;
    var data = building.levels[1];
    if (!data.cost) return true;
    return this._hasResources(gameState, data.cost);
  },

  canUpgrade: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return false;
    var currentLevel = this.getLevel(gameState, key);
    var nextLevel = currentLevel + 1;
    if (nextLevel > MAX_LEVEL) return false;
    var data = building.levels[nextLevel];
    if (!data || !data.cost) return false;
    return this._hasResources(gameState, data.cost);
  },

  getUpgradePreview: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return null;
    var currentLevel = this.getLevel(gameState, key);
    var nextLevel = currentLevel + 1;
    if (currentLevel < 1 || nextLevel > MAX_LEVEL) {
      return {
        key: key,
        currentLevel: currentLevel,
        nextLevel: null,
        current: currentLevel > 0 ? building.levels[currentLevel] : null,
        next: null,
        cost: null,
        materials: [],
        canUpgrade: false,
        maxLevel: currentLevel >= MAX_LEVEL
      };
    }
    var next = building.levels[nextLevel];
    var cost = next && next.cost || {};
    var inventory = gameState.inventory || {};
    var materials = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var owned = inventory[keys[i]] || 0;
      materials.push({
        material: keys[i],
        required: cost[keys[i]],
        owned: owned,
        missing: Math.max(0, cost[keys[i]] - owned)
      });
    }
    return {
      key: key,
      currentLevel: currentLevel,
      nextLevel: nextLevel,
      current: building.levels[currentLevel],
      next: next,
      cost: cost,
      materials: materials,
      canUpgrade: this._hasResources(gameState, cost),
      maxLevel: false
    };
  },

  upgrade: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return false;

    var currentLevel = this.getLevel(gameState, key);
    var nextLevel = currentLevel + 1;
    if (nextLevel > MAX_LEVEL) return false;

    var data = building.levels[nextLevel];
    if (!data) return false;

    if (data.cost) {
      if (!this._hasResources(gameState, data.cost)) return false;
      this._deductResources(gameState, data.cost);
    }

    if (!gameState.buildings) gameState.buildings = {};
    if (!gameState.buildings[key]) gameState.buildings[key] = {};
    gameState.buildings[key].level = nextLevel;
    return true;
  },

  build: function (gameState, key) {
    var building = BuildingData[key];
    if (!building) return false;
    if (this.getLevel(gameState, key) > 0) return false;

    var data = building.levels[1];
    if (data.cost) {
      if (!this._hasResources(gameState, data.cost)) return false;
      this._deductResources(gameState, data.cost);
    }

    if (!gameState.buildings) gameState.buildings = {};
    if (!gameState.buildings[key]) gameState.buildings[key] = {};
    gameState.buildings[key].level = 1;
    return true;
  },

  getDefenseTotal: function (gameState) {
    var total = 0;
    var towerLv = this.getLevel(gameState, 'tower');
    if (towerLv > 0) {
      total += BuildingData.tower.levels[towerLv].defense;
    }
    var wallLv = this.getLevel(gameState, 'wall');
    if (wallLv > 0) {
      total += BuildingData.wall.levels[wallLv].defense;
    }
    return total;
  },

  getDormCapacity: function (gameState) {
    var lv = this.getLevel(gameState, 'dormitory');
    if (lv === 0) return 0;
    return BuildingData.dormitory.levels[lv].capacity;
  },

  getTreatSlots: function (gameState) {
    var lv = this.getLevel(gameState, 'tent');
    if (lv === 0) return 0;
    return BuildingData.tent.levels[lv].treatSlots;
  },

  getMissionSlots: function (gameState) {
    var lv = this.getLevel(gameState, 'command');
    if (lv === 0) return 0;
    return BuildingData.command.levels[lv].missionSlots;
  },

  getStaminaRecovery: function (gameState) {
    var lv = this.getLevel(gameState, 'dormitory');
    if (lv === 0) return 0;
    return BuildingData.dormitory.levels[lv].staminaRecovery;
  },

  getAllStatus: function (gameState) {
    var result = [];
    var keys = Object.keys(BuildingData);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var building = BuildingData[key];
      var lv = this.getLevel(gameState, key);
      result.push({
        key: key,
        name: building.name,
        emoji: building.emoji,
        level: lv,
        maxLevel: MAX_LEVEL,
        unlocked: lv > 0,
        unlockDay: building.unlockDay,
        canUpgrade: lv > 0 ? this.canUpgrade(gameState, key) : false,
        canBuild: lv === 0 ? this.canBuild(gameState, key) : false
      });
    }
    return result;
  },

  _hasResources: function (gameState, cost) {
    var res = gameState.inventory || {};
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      if ((res[keys[i]] || 0) < cost[keys[i]]) return false;
    }
    return true;
  },

  _deductResources: function (gameState, cost) {
    if (!gameState.inventory) gameState.inventory = {};
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      gameState.inventory[keys[i]] = (gameState.inventory[keys[i]] || 0) - cost[keys[i]];
    }
  }
};

module.exports = BuildingSystem;
