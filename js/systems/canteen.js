var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');

var CanteenSystem = {
  serveMeal: function (gameState) {
    var day = gameState.day || 1;
    if (gameState.lastMealDay === day) return { success: false, reason: '今天已经用过餐了' };
    var building = gameState.buildings && gameState.buildings.canteen;
    var data = building && BuildingData.canteen.levels[building.level];
    if (!data) return { success: false, reason: '食堂尚未建造' };

    var members = gameState.members || [];
    var diners = [];
    for (var i = 0; i < members.length; i++) {
      if (members[i].status !== 'mission') diners.push(members[i]);
    }
    if (diners.length === 0) return { success: false, reason: '当前没有成员可以用餐' };
    var food = gameState.inventory && gameState.inventory.food || 0;
    if (food < diners.length) return { success: false, reason: '食物不足，需要' + diners.length + '份' };

    gameState.inventory.food -= diners.length;
    for (var j = 0; j < diners.length; j++) {
      MemberSystem.recoverStamina(diners[j], data.mealStamina);
      MemberSystem.updateMorale(diners[j], data.mealMorale);
      diners[j].mealPowerBonus = data.mealPower;
    }
    gameState.lastMealDay = day;
    return { success: true, diners: diners.length, food: diners.length, data: data };
  },

  clearMealBuffs: function (gameState) {
    var members = gameState.members || [];
    for (var i = 0; i < members.length; i++) delete members[i].mealPowerBonus;
  }
};

module.exports = CanteenSystem;
