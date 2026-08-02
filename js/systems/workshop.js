var Blueprints = require('../data/blueprints');
var Items = require('../data/items');
var EconomySystem = require('./economy');

function findItem(itemId) {
  var groups = [Items.weapons, Items.armors];
  for (var g = 0; g < groups.length; g++) {
    for (var i = 0; i < groups[g].length; i++) {
      if (groups[g][i].id === itemId) return groups[g][i];
    }
  }
  return null;
}

var WorkshopSystem = {
  syncBlueprints: function (gameState) {
    if (!gameState.unlockedBlueprints) gameState.unlockedBlueprints = [];
    var building = gameState.buildings && gameState.buildings.workshop;
    var level = building && building.level || 0;
    for (var i = 0; i < Blueprints.length; i++) {
      if (Blueprints[i].workshopLevel <= level && gameState.unlockedBlueprints.indexOf(Blueprints[i].id) === -1) {
        gameState.unlockedBlueprints.push(Blueprints[i].id);
      }
    }
    return gameState.unlockedBlueprints;
  },

  getBlueprints: function (gameState) {
    var unlocked = this.syncBlueprints(gameState);
    var result = [];
    for (var i = 0; i < Blueprints.length; i++) {
      if (unlocked.indexOf(Blueprints[i].id) !== -1) result.push(Blueprints[i]);
    }
    return result;
  },

  canCraft: function (gameState, blueprintId) {
    var blueprints = this.getBlueprints(gameState);
    for (var i = 0; i < blueprints.length; i++) {
      if (blueprints[i].id === blueprintId) {
        return EconomySystem.hasMaterials(gameState, blueprints[i].cost);
      }
    }
    return false;
  },

  craft: function (gameState, blueprintId) {
    var blueprints = this.getBlueprints(gameState);
    var blueprint = null;
    for (var i = 0; i < blueprints.length; i++) {
      if (blueprints[i].id === blueprintId) blueprint = blueprints[i];
    }
    if (!blueprint || !EconomySystem.spendMaterials(gameState, blueprint.cost)) return null;

    if (blueprint.material) {
      EconomySystem.addMaterial(gameState, blueprint.material, blueprint.amount);
      return { type: 'material', name: blueprint.name, amount: blueprint.amount };
    }
    var item = findItem(blueprint.itemId);
    if (!item) return null;
    var crafted = JSON.parse(JSON.stringify(item));
    crafted.instanceId = item.id + '_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    EconomySystem.addItem(gameState, crafted);
    return crafted;
  }
};

module.exports = WorkshopSystem;
