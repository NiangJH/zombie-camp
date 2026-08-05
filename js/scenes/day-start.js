var StorySystem = require('../systems/story');

function create(gameState) {
  if (gameState.pendingMissionInteractions && gameState.pendingMissionInteractions.length > 0) {
    var MissionInteractionScene = require('./mission-interaction-scene');
    return MissionInteractionScene.create(gameState);
  }
  if (gameState.pendingMissionReports && gameState.pendingMissionReports.length > 0) {
    var MissionReportScene = require('./mission-report-scene');
    return MissionReportScene.create(gameState);
  }
  if (StorySystem.isGameComplete(gameState)) {
    var VictoryScene = require('./victory-scene');
    return VictoryScene.create(gameState);
  }
  var CampScene = require('./camp-scene');
  return CampScene.create(gameState);
}

module.exports = { create: create };
