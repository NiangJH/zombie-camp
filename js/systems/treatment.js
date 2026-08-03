var BuildingData = require('../data/buildings');
var MemberSystem = require('./member');

var REQUIRED_PROGRESS = { light: 1, heavy: 3, infected: 5 };

function getBuilding(gameState) {
  if (!gameState.buildings) gameState.buildings = {};
  if (!gameState.buildings.tent) gameState.buildings.tent = { level: 0, patients: [] };
  if (!gameState.buildings.tent.patients) gameState.buildings.tent.patients = [];
  return gameState.buildings.tent;
}

function getMember(gameState, memberId) {
  var members = gameState.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId || members[i].charId === memberId) return members[i];
  }
  return null;
}

function getHealSpeedBonus(gameState) {
  var members = gameState.members || [];
  var best = 0;
  for (var i = 0; i < members.length; i++) {
    if (members[i].status === 'mission') continue;
    best = Math.max(best, MemberSystem.getTraitEffect(members[i], 'healSpeedPercent'));
  }
  return best;
}

var TreatmentSystem = {
  getCapacity: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    return data ? data.treatSlots : 0;
  },

  getPatients: function (gameState) {
    var building = getBuilding(gameState);
    var valid = [];
    for (var i = 0; i < building.patients.length; i++) {
      var member = getMember(gameState, building.patients[i]);
      if (member && member.injury) valid.push(member.id);
    }
    building.patients = valid;
    return valid;
  },

  admit: function (gameState, memberId) {
    var member = getMember(gameState, memberId);
    if (!member || !member.injury) return { success: false, reason: '该成员无需治疗' };
    if (member.status === 'mission' || member.status === 'guard') {
      return { success: false, reason: '成员当前无法入院' };
    }
    var patients = this.getPatients(gameState);
    if (patients.indexOf(member.id) !== -1) return { success: false, reason: '成员已在治疗中' };
    if (patients.length >= this.getCapacity(gameState)) return { success: false, reason: '治疗床位已满' };
    getBuilding(gameState).patients.push(member.id);
    member.status = 'injured';
    member.healProgress = member.healProgress || 0;
    return { success: true };
  },

  discharge: function (gameState, memberId) {
    var patients = this.getPatients(gameState);
    var index = patients.indexOf(memberId);
    if (index === -1) return false;
    getBuilding(gameState).patients.splice(index, 1);
    return true;
  },

  processNight: function (gameState) {
    var building = getBuilding(gameState);
    var data = BuildingData.tent.levels[building.level];
    if (!data) return [];

    var patientIds = this.getPatients(gameState).slice();
    var logs = [];
    var healRate = 1 + getHealSpeedBonus(gameState) / 100;
    for (var i = 0; i < patientIds.length; i++) {
      var member = getMember(gameState, patientIds[i]);
      if (!member || !member.injury) continue;
      if (member.injury === 'infected' && !data.canTreatInfection) {
        logs.push(member.name + '的感染需要更高级的帐篷。');
        continue;
      }

      member.healProgress = (member.healProgress || 0) + data.healSpeedMod * healRate;
      var required = REQUIRED_PROGRESS[member.injury] || 1;
      if (member.healProgress >= required) {
        MemberSystem.healMember(member);
        member.healProgress = 0;
        this.discharge(gameState, member.id);
        logs.push(member.name + '治疗完成，已经恢复健康。');
      } else {
        logs.push(member.name + '治疗进度 ' + Math.floor(member.healProgress * 10) / 10 + '/' + required + '。');
      }
    }
    return logs;
  }
};

module.exports = TreatmentSystem;
