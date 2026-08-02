var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');

function getLevelData(gameState) {
  var building = gameState.buildings && gameState.buildings.dormitory;
  var level = building && building.level || 0;
  return level > 0 ? BuildingData.dormitory.levels[level] : null;
}

var ResidenceSystem = {
  getCapacity: function (gameState) {
    var data = getLevelData(gameState);
    return data ? data.capacity : 0;
  },

  canRecruit: function (gameState) {
    return (gameState.members || []).length < this.getCapacity(gameState);
  },

  recoverAtNight: function (gameState) {
    var data = getLevelData(gameState);
    if (!data) return { recovered: 0, stamina: 0, morale: 0 };

    var members = gameState.members || [];
    var recovered = 0;
    for (var i = 0; i < members.length; i++) {
      var member = members[i];
      if (member.injury || member.status === 'mission' || member.status === 'guard') continue;
      MemberSystem.recoverStamina(member, data.staminaRecovery);
      if (data.moraleBonus) MemberSystem.updateMorale(member, data.moraleBonus);
      recovered++;
    }
    return { recovered: recovered, stamina: data.staminaRecovery, morale: data.moraleBonus || 0 };
  }
};

module.exports = ResidenceSystem;
