var EconomySystem = {
  addMoney: function (gameState, amount) {
    gameState.money = (gameState.money || 0) + amount;
  },

  spendMoney: function (gameState, amount) {
    if ((gameState.money || 0) < amount) return false;
    gameState.money -= amount;
    return true;
  },

  addGems: function (gameState, amount) {
    gameState.gems = (gameState.gems || 0) + amount;
  },

  spendGems: function (gameState, amount) {
    if ((gameState.gems || 0) < amount) return false;
    gameState.gems -= amount;
    return true;
  },

  addMaterial: function (gameState, material, amount) {
    if (!gameState.inventory) gameState.inventory = {};
    gameState.inventory[material] = (gameState.inventory[material] || 0) + amount;
  },

  spendMaterials: function (gameState, costs) {
    if (!this.hasMaterials(gameState, costs)) return false;
    var keys = Object.keys(costs);
    for (var i = 0; i < keys.length; i++) {
      gameState.inventory[keys[i]] -= costs[keys[i]];
    }
    return true;
  },

  hasMaterials: function (gameState, costs) {
    if (!gameState.inventory) return false;
    var keys = Object.keys(costs);
    for (var i = 0; i < keys.length; i++) {
      if ((gameState.inventory[keys[i]] || 0) < costs[keys[i]]) return false;
    }
    return true;
  },

  addItem: function (gameState, item) {
    if (!gameState.equipmentBag) gameState.equipmentBag = [];
    gameState.equipmentBag.push(item);
  },

  removeItem: function (gameState, itemId) {
    if (!gameState.equipmentBag) return null;
    for (var i = 0; i < gameState.equipmentBag.length; i++) {
      if (gameState.equipmentBag[i].id === itemId || gameState.equipmentBag[i].instanceId === itemId) {
        return gameState.equipmentBag.splice(i, 1)[0];
      }
    }
    return null;
  },

  getInventorySummary: function (gameState) {
    var inv = gameState.inventory || {};
    var bag = gameState.equipmentBag || [];
    return {
      money: gameState.money || 0,
      gems: gameState.gems || 0,
      materials: {
        wood: inv.wood || 0,
        steel: inv.steel || 0,
        cloth: inv.cloth || 0,
        food: inv.food || 0,
        herb: inv.herb || 0,
        bandage: inv.bandage || 0,
        herbalMedicine: inv.herbalMedicine || 0,
        medkit: inv.medkit || 0,
        electronics: inv.electronics || 0
      },
      equipmentCount: bag.length
    };
  },

  consumeFood: function (gameState, memberCount) {
    if (!gameState.inventory) gameState.inventory = {};
    var diners = Math.max(0, memberCount || 0);
    if (diners === 0) return { fed: true, shortage: 0, consumed: 0, diners: 0 };
    var available = gameState.inventory.food || 0;
    if (available >= 1) {
      gameState.inventory.food -= 1;
      return { fed: true, shortage: 0, consumed: 1, diners: diners };
    }
    return { fed: false, shortage: 1, consumed: 0, diners: diners };
  }
};

module.exports = EconomySystem;
