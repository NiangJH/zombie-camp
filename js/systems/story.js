var StoryScripts = require('../data/story-scripts');
var EconomySystem = require('./economy');
var SURVIVAL_TARGET_DAY = 45;

var StorySystem = {
  checkTrigger: function (gameState) {
    var day = gameState.day || 1;
    var mainQuest = gameState.story && gameState.story.mainQuest;
    if (!mainQuest) return null;

    for (var i = 0; i < StoryScripts.length; i++) {
      var quest = StoryScripts[i];
      if (quest.id === mainQuest && day >= quest.triggerValue) {
        return quest;
      }
    }
    return null;
  },

  completeQuest: function (gameState, questId) {
    var quest = this.getQuestById(questId);
    if (!quest) return;

    // Apply rewards
    var rewards = quest.rewards || {};
    if (rewards.money) EconomySystem.addMoney(gameState, rewards.money);
    if (rewards.gems) EconomySystem.addGems(gameState, rewards.gems);

    var rewardKeys = Object.keys(rewards);
    for (var i = 0; i < rewardKeys.length; i++) {
      var key = rewardKeys[i];
      if (key !== 'money' && key !== 'gems') {
        EconomySystem.addMaterial(gameState, key, rewards[key]);
      }
    }

    // Process unlocks
    var unlocks = quest.unlocks || {};
    if (unlocks.building) {
      if (!gameState.buildings) gameState.buildings = {};
      if (!gameState.buildings[unlocks.building]) {
        gameState.buildings[unlocks.building] = { level: 1 };
      } else {
        gameState.buildings[unlocks.building].level = Math.max(1, gameState.buildings[unlocks.building].level);
      }
    }

    // Advance main quest
    if (!gameState.story) gameState.story = {};
    gameState.story.mainQuest = quest.nextQuest;
    if (!gameState.story.completedQuests) gameState.story.completedQuests = [];
    gameState.story.completedQuests.push(questId);
  },

  getCurrentQuest: function (gameState) {
    var mainQuest = gameState.story && gameState.story.mainQuest;
    if (!mainQuest) return null;
    return this.getQuestById(mainQuest);
  },

  getSurvivalTargetDay: function () {
    return SURVIVAL_TARGET_DAY;
  },

  getSurvivalProgress: function (gameState) {
    var day = gameState && gameState.day || 1;
    return {
      currentDay: Math.min(day, SURVIVAL_TARGET_DAY),
      targetDay: SURVIVAL_TARGET_DAY,
      remainingDays: Math.max(0, SURVIVAL_TARGET_DAY - day)
    };
  },

  isGameComplete: function (gameState) {
    if (gameState && gameState.endlessMode) return false;
    if (gameState && (gameState.day || 1) > SURVIVAL_TARGET_DAY) return true;
    var completed = gameState.story && gameState.story.completedQuests;
    if (!completed) return false;
    var lastQuest = StoryScripts[StoryScripts.length - 1];
    for (var i = 0; i < completed.length; i++) {
      if (completed[i] === lastQuest.id) return true;
    }
    return false;
  },

  getQuestById: function (questId) {
    for (var i = 0; i < StoryScripts.length; i++) {
      if (StoryScripts[i].id === questId) return StoryScripts[i];
    }
    return null;
  }
};

module.exports = StorySystem;
