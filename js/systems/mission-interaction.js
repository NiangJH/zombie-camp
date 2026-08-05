var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var CombatSystem = require('./combat');
var InteractionData = require('../data/mission-interactions');

var MATERIAL_NAMES = {
  wood: '木材', steel: '钢铁', cloth: '布料', food: '任务口粮', medkit: '医疗包',
  herb: '草药', electronics: '电子元件', lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹',
  money: '金币', gems: '钻石'
};
var BATTLE_RESULT_NAMES = {
  great_victory: '大获全胜', narrow_victory: '险胜',
  narrow_defeat: '惜败', crushing_defeat: '惨败'
};
var CONTENT_VERSION = 3;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function ensureQueue(gameState) {
  if (!Array.isArray(gameState.pendingMissionInteractions)) gameState.pendingMissionInteractions = [];
  return gameState.pendingMissionInteractions;
}

function getMembers(gameState, activeMission) {
  var members = gameState.members || [];
  var ids = activeMission.memberIds || [];
  var result = [];
  for (var i = 0; i < ids.length; i++) {
    for (var j = 0; j < members.length; j++) {
      if (members[j].id === ids[i] || members[j].charId === ids[i]) {
        result.push(members[j]);
        break;
      }
    }
  }
  return result;
}

function getContext(activeMission, members) {
  var mission = activeMission.mission || {};
  var leaderName = members[0] ? members[0].name : '队长';
  return {
    leader: leaderName,
    partner: members[1] ? members[1].name : leaderName,
    unit: members.length <= 1 ? leaderName : '小队',
    food: Math.max(0, activeMission.supplies && activeMission.supplies.food || 0),
    medkit: Math.max(0, activeMission.supplies && activeMission.supplies.medkit || 0),
    mission: mission.name || '远征任务'
  };
}

function formatText(text, context) {
  var result = String(text || '');
  var keys = Object.keys(context || {});
  for (var i = 0; i < keys.length; i++) {
    result = result.split('{' + keys[i] + '}').join(context[keys[i]]);
  }
  return result;
}

function formatStoryDialogue(dialogue, context, memberCount) {
  var source = Array.isArray(dialogue) ? dialogue : [dialogue];
  var result = [];
  if (memberCount <= 1) {
    var selected = '';
    for (var i = 0; i < source.length; i++) {
      if (String(source[i] || '').indexOf('{leader}') !== -1) {
        selected = source[i];
        break;
      }
    }
    if (!selected && source.length > 0) selected = source[0];
    if (selected) result.push(formatText(selected, context));
    return result;
  }
  for (var j = 0; j < source.length; j++) result.push(formatText(source[j], context));
  return result;
}

function normalizeMemberText(text, memberNames) {
  var result = String(text || '');
  if (!memberNames || memberNames.length !== 1) return result;
  result = result.split('队员：“').join(memberNames[0] + '：“');
  result = result.split('队长：“').join(memberNames[0] + '：“');
  return result;
}

function findActiveMission(gameState, activeMissionId) {
  var missions = gameState.activeMissions || [];
  for (var i = 0; i < missions.length; i++) {
    var id = missions[i].offerId || missions[i].missionId;
    if (id === activeMissionId) return missions[i];
  }
  return null;
}

function findEventTemplate(templateId) {
  for (var i = 0; i < InteractionData.events.length; i++) {
    if (InteractionData.events[i].id === templateId) return InteractionData.events[i];
  }
  return null;
}

function countTagMatches(first, second) {
  var matches = 0;
  first = first || [];
  second = second || [];
  for (var i = 0; i < first.length; i++) {
    if (second.indexOf(first[i]) !== -1) matches++;
  }
  return matches;
}

function getEventMatchScore(event, mission) {
  if (!event || !mission) return -1;
  if (event.types && event.types.indexOf(mission.type) === -1) return -1;
  var score = event.weight || 1;
  if (event.missionIds && event.missionIds.length > 0) {
    if (event.missionIds.indexOf(mission.id) === -1) return -1;
    score += 100;
  }
  score += countTagMatches(event.locationTags, mission.locationTags) * 14;
  score += countTagMatches(event.peopleTags, mission.peopleTags) * 9;
  score += countTagMatches(event.contentTags, mission.contentTags) * 7;
  return score;
}

function selectBestEvent(events, mission) {
  if (events.length === 0) return null;
  var scores = [];
  var best = -1;
  for (var i = 0; i < events.length; i++) {
    var score = getEventMatchScore(events[i], mission);
    scores.push(score);
    if (score > best) best = score;
  }
  var candidates = [];
  for (var j = 0; j < events.length; j++) {
    if (scores[j] < 0 || scores[j] < best - 10) continue;
    var copies = Math.max(1, scores[j] - best + 11);
    for (var w = 0; w < copies; w++) candidates.push(events[j]);
  }
  return candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : null;
}

function upgradeInteractionContent(gameState, interaction) {
  if (!interaction || (interaction.contentVersion || 0) >= CONTENT_VERSION) return interaction;
  var template = findEventTemplate(interaction.templateId);
  var activeMission = findActiveMission(gameState, interaction.activeMissionId);
  if (!template || !activeMission) return interaction;
  var members = getMembers(gameState, activeMission);
  var context = getContext(activeMission, members);
  var previousLogLines = interaction.logLines || [];
  interaction.title = template.title;
  interaction.narrative = formatText(template.narrative, context);
  interaction.dialogue = formatText(template.dialogue, context);
  interaction.memberNames = members.map(function (member) { return member.name; });
  interaction.choices = clone(template.choices);
  interaction.logLines = [
    '远程联络：' + interaction.narrative,
    interaction.dialogue,
    '队伍正在等待营地决定。'
  ];
  var eventLog = activeMission.eventLog || [];
  for (var i = 0; i < previousLogLines.length && i < interaction.logLines.length; i++) {
    var logIndex = eventLog.indexOf(previousLogLines[i]);
    if (logIndex !== -1) eventLog[logIndex] = interaction.logLines[i];
  }
  interaction.contentVersion = CONTENT_VERSION;
  return interaction;
}

function getChoiceRequirements(choice) {
  var requirements = clone(choice && choice.requirements || {});
  var effect = choice && choice.effect || {};
  if (effect.handler === 'support' && effect.foodCost > 0 && !requirements.food) {
    requirements.food = effect.foodCost;
  }
  return requirements;
}

function getChoiceAvailability(activeMission, choice) {
  if (!activeMission) return { available: false, reason: '远征队已经返营' };
  var requirements = getChoiceRequirements(choice);
  var supplies = activeMission.supplies || {};
  var keys = Object.keys(requirements);
  var missing = [];
  for (var i = 0; i < keys.length; i++) {
    var required = Math.max(0, requirements[keys[i]] || 0);
    var available = Math.max(0, supplies[keys[i]] || 0);
    if (available < required) {
      missing.push((MATERIAL_NAMES[keys[i]] || keys[i]) + ' ' + available + '/' + required);
    }
  }
  return {
    available: missing.length === 0,
    reason: missing.length > 0 ? '补给不足：' + missing.join('、') : '',
    requirements: requirements
  };
}

function getSupplyText(activeMission) {
  var supplies = activeMission && activeMission.supplies || {};
  return '剩余口粮 ' + Math.max(0, supplies.food || 0) + ' · 医疗包 ' + Math.max(0, supplies.medkit || 0);
}

function appendEventLog(activeMission, lines) {
  if (!activeMission.eventLog) activeMission.eventLog = [];
  for (var i = 0; i < lines.length; i++) activeMission.eventLog.push(lines[i]);
}

function addRewards(gameState, activeMission, rewardDefinition) {
  var rewards = {};
  var keys = Object.keys(rewardDefinition || {});
  if (!activeMission.interactionRewards) activeMission.interactionRewards = {};
  for (var i = 0; i < keys.length; i++) {
    var range = rewardDefinition[keys[i]];
    var amount = Array.isArray(range) ? randInt(range[0], range[1]) : Math.max(0, range || 0);
    if (amount <= 0) continue;
    rewards[keys[i]] = amount;
    activeMission.interactionRewards[keys[i]] = (activeMission.interactionRewards[keys[i]] || 0) + amount;
    if (keys[i] === 'money') EconomySystem.addMoney(gameState, amount);
    else if (keys[i] === 'gems') EconomySystem.addGems(gameState, amount);
    else EconomySystem.addMaterial(gameState, keys[i], amount);
  }
  return rewards;
}

function formatRewards(rewards) {
  var keys = Object.keys(rewards || {});
  var parts = [];
  for (var i = 0; i < keys.length; i++) {
    if (rewards[keys[i]] > 0) parts.push((MATERIAL_NAMES[keys[i]] || keys[i]) + '+' + rewards[keys[i]]);
  }
  return parts.join('、');
}

function useExpeditionFood(activeMission, amount) {
  if (!activeMission.supplies) activeMission.supplies = {};
  var available = activeMission.supplies.food || 0;
  var used = Math.min(available, amount || 0);
  activeMission.supplies.food = available - used;
  return used;
}

function applyLightInjury(gameState, members) {
  if (members.length === 0) return null;
  var member = members[Math.floor(Math.random() * members.length)];
  MemberSystem.applyInjury(member, 'light', true);
  return member;
}

function applyAvoid(gameState, activeMission, members, effect) {
  var foodCost = Math.max(0, effect.foodCost || 0);
  var used = useExpeditionFood(activeMission, foodCost);
  var conditions = activeMission.conditions || {};
  activeMission.conditions = conditions;
  conditions.encounterModifier = (conditions.encounterModifier || 0) - (effect.encounterReduction || 0);
  if (used < foodCost) {
    for (var i = 0; i < members.length; i++) {
      MemberSystem.consumeStamina(members[i], 6);
      MemberSystem.updateMorale(members[i], -2);
    }
    return {
      title: '饥饿中的绕行',
      text: '口粮不足以支撑计划中的绕行。队员只能放弃休息，借废车和建筑阴影避开危险区域。路线虽然保住了，但持续空腹让体力与士气进一步下降。',
      rewards: {}
    };
  }
  return {
    title: effect.outcomeTitle || '队伍安全绕行',
    text: effect.resultText || (foodCost > 0
      ? '接到营地指令后，小队拆分' + foodCost + '份任务口粮补充体力，沿视野盲区绕开危险地带。虽然放弃了眼前的物资，但后续路线的遭遇风险已经降低。'
      : '接到营地指令后，小队关闭照明并保持无线电静默，从威胁侧翼悄然撤离。没有额外消耗，也没有把未知敌人引向任务路线。'),
    rewards: {}
  };
}

function applyPrepare(gameState, activeMission, members, effect) {
  var conditions = activeMission.conditions || {};
  activeMission.conditions = conditions;
  conditions.choicePowerBonus = (conditions.choicePowerBonus || 0) + (effect.powerBonus || 0);
  conditions.encounterModifier = (conditions.encounterModifier || 0) - (effect.encounterReduction || 0);
  return {
    title: effect.outcomeTitle || '危险坐标已经标记',
    text: effect.resultText || '小队没有贸然深入，而是记录出入口、声源和可疑活动痕迹，再把完整坐标传回营地。队员保留了体力，也为任务最后阶段争取到更可靠的路线与战术优势。',
    rewards: {}
  };
}

function applySupport(gameState, activeMission, members, effect) {
  var used = useExpeditionFood(activeMission, effect.foodCost || 0);
  for (var i = 0; i < members.length; i++) MemberSystem.updateMorale(members[i], effect.morale || 0);
  var rewards = addRewards(gameState, activeMission, effect.rewards);
  return {
    title: effect.outcomeTitle || '求救者已经脱险',
    text: effect.resultText || ('小队清理掉收费站楼梯口的游荡者，把受困者带到封闭值班室，并分出' + used + '份任务口粮。恢复体力后，一家人交出保存完好的数据晶片和附近小路情报。这个决定消耗了补给，却让队员重新相信营地仍值得守护。'),
    rewards: rewards
  };
}

function applySearch(gameState, activeMission, members, effect) {
  var injured = Math.random() < (effect.injuryRisk || 0) ? applyLightInjury(gameState, members) : null;
  var rewards = addRewards(gameState, activeMission, effect.rewards);
  var conditions = activeMission.conditions || {};
  activeMission.conditions = conditions;
  conditions.choicePowerBonus = (conditions.choicePowerBonus || 0) + (effect.powerBonus || 0);
  var text = effect.resultText || '队员按营地方案封住退路，逐个清理现场威胁，再把能用的物资集中装包。';
  if (injured) text += '撤离时，' + injured.name + '被暗处扑出的感染者擦伤，但仍随队带着物资脱离。';
  else text += members.length === 1 ? members[0].name + '确认现场没有追兵后安全撤出。' : '所有人相互掩护，在更多威胁靠近前安全撤出。';
  return { title: effect.outcomeTitle || '搜索行动完成', text: text, rewards: rewards };
}

function applyCombat(gameState, activeMission, members, effect) {
  var teamPower = MemberSystem.getTeamMissionPower(members, gameState);
  var enemyPower = Math.floor((effect.enemyPower || 60) * (1 + Math.max(0, (gameState.day || 1) - 1) * 0.025));
  var winRate = CombatSystem.calculateWinRate(teamPower, enemyPower);
  var battleResult = CombatSystem.rollBattle(winRate);
  var won = battleResult === 'great_victory' || battleResult === 'narrow_victory';
  var conditions = activeMission.conditions || {};
  activeMission.conditions = conditions;
  if (won) {
    conditions.choicePowerBonus = (conditions.choicePowerBonus || 0) + (effect.powerBonus || 0);
    var rewards = addRewards(gameState, activeMission, effect.rewards);
    return {
      title: effect.outcomeTitle || '武装据点已被清除',
      text: (effect.winText || '队伍利用换岗空隙切断瞭望台视野，成功完成正面行动。') + '战力' + teamPower + '对抗敌方' + enemyPower + '，结果为' + BATTLE_RESULT_NAMES[battleResult] + '。',
      rewards: rewards,
      battleResult: battleResult
    };
  }
  conditions.hungerPenalty = Math.min(0.55, (conditions.hungerPenalty || 0) + 0.08);
  var injured = applyLightInjury(gameState, members);
  return {
    title: effect.outcomeTitle || '突袭未能取得优势',
    text: (effect.failText || '敌方比观察时更警觉，队伍未能取得预期优势。') + '队伍以战力' + teamPower + '对抗敌方' + enemyPower + '，交火结果为' + BATTLE_RESULT_NAMES[battleResult] + '。' +
      (injured ? injured.name + '在掩护撤退时受了轻伤，' : '') + '小队只能放弃缴获，借桥墩脱离火力范围；这次失利会拖累后续任务状态。',
    rewards: {},
    battleResult: battleResult
  };
}

var EFFECT_HANDLERS = {
  avoid: applyAvoid,
  prepare: applyPrepare,
  support: applySupport,
  search: applySearch,
  combat: applyCombat
};

var MissionInteractionSystem = {
  buildDailyStory: function (gameState, activeMission) {
    var mission = activeMission.mission || {};
    var stories = InteractionData.travelStories[mission.type] || InteractionData.travelStories.explore;
    var elapsed = Math.max(1, activeMission.daysElapsed || 1);
    var story = stories[(elapsed - 1) % stories.length];
    var members = getMembers(gameState, activeMission);
    var context = getContext(activeMission, members);
    var lines = ['途中纪事：' + formatText(story.narrative, context)];
    var dialogue = formatStoryDialogue(story.dialogue, context, members.length);
    for (var i = 0; i < dialogue.length; i++) lines.push(dialogue[i]);
    return lines;
  },

  queueInteraction: function (gameState, activeMission, requestedId) {
    var queue = ensureQueue(gameState);
    if (activeMission.awaitingInteractionId) return null;
    if (!activeMission.interactionsUsed) activeMission.interactionsUsed = [];
    var mission = activeMission.mission || {};
    var elapsedDay = Math.max(1, activeMission.daysElapsed || 1);
    if (!requestedId && activeMission.lastInteractionElapsedDay === elapsedDay) return null;

    var eligible = [];
    var chain = activeMission.eventChain || null;
    var nextEventIds = chain && chain.nextEventIds || [];
    for (var i = 0; i < InteractionData.events.length; i++) {
      var event = InteractionData.events[i];
      if (requestedId && event.id !== requestedId) continue;
      if (event.types.indexOf(mission.type) === -1) continue;
      if (activeMission.interactionsUsed.indexOf(event.id) !== -1) continue;
      if (!requestedId) {
        if (nextEventIds.length > 0 && nextEventIds.indexOf(event.id) === -1) continue;
        if (nextEventIds.length === 0 && (!event.root || event.legacyOnly)) continue;
      }
      eligible.push(event);
    }
    if (eligible.length === 0) return null;
    var selected = requestedId ? eligible[0] : selectBestEvent(eligible, mission);
    if (!selected) return null;
    var members = getMembers(gameState, activeMission);
    var context = getContext(activeMission, members);
    var activeMissionId = activeMission.offerId || activeMission.missionId;
    var interaction = {
      id: activeMissionId + '_' + selected.id + '_' + (gameState.day || 1),
      templateId: selected.id,
      activeMissionId: activeMissionId,
      missionName: mission.name || '远征任务',
      missionType: mission.type || 'explore',
      chainId: chain && chain.chainId || selected.chainId || selected.id,
      stage: selected.stage || elapsedDay,
      parentEventId: chain && chain.currentEventId || null,
      contactDay: gameState.day || 1,
      contentVersion: CONTENT_VERSION,
      title: selected.title,
      narrative: formatText(selected.narrative, context),
      dialogue: formatText(selected.dialogue, context),
      memberNames: members.map(function (member) { return member.name; }),
      choices: clone(selected.choices)
    };
    queue.push(interaction);
    activeMission.awaitingInteractionId = interaction.id;
    activeMission.interactionsUsed.push(selected.id);
    activeMission.lastInteractionElapsedDay = elapsedDay;
    if (!activeMission.eventChain) {
      activeMission.eventChain = {
        chainId: interaction.chainId,
        currentEventId: selected.id,
        nextEventIds: [],
        history: []
      };
    } else {
      activeMission.eventChain.currentEventId = selected.id;
    }
    var logLines = [
      '远程联络：' + interaction.narrative,
      interaction.dialogue,
      '队伍正在等待营地决定。'
    ];
    interaction.logLines = logLines;
    appendEventLog(activeMission, logLines);
    return interaction;
  },

  getPending: function (gameState) {
    var queue = ensureQueue(gameState);
    for (var i = 0; i < queue.length; i++) upgradeInteractionContent(gameState, queue[i]);
    return queue;
  },

  findActiveMission: function (gameState, activeMissionId) {
    return findActiveMission(gameState, activeMissionId);
  },

  normalizeMemberText: function (text, memberNames) {
    return normalizeMemberText(text, memberNames);
  },

  getChoiceAvailability: function (gameState, interaction, choice) {
    var activeMission = interaction && findActiveMission(gameState, interaction.activeMissionId);
    return getChoiceAvailability(activeMission, choice);
  },

  getSupplyText: function (gameState, interaction) {
    var activeMission = interaction && findActiveMission(gameState, interaction.activeMissionId);
    return getSupplyText(activeMission);
  },

  resolveChoice: function (gameState, interactionId, choiceId) {
    var queue = ensureQueue(gameState);
    var index = -1;
    var interaction = null;
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].id === interactionId) {
        index = i;
        interaction = queue[i];
        break;
      }
    }
    if (!interaction) return { success: false, reason: '远征联络已经失效' };
    var choice = null;
    for (var c = 0; c < interaction.choices.length; c++) {
      if (interaction.choices[c].id === choiceId) choice = interaction.choices[c];
    }
    if (!choice) return { success: false, reason: '请选择有效方案' };
    var activeMission = findActiveMission(gameState, interaction.activeMissionId);
    if (!activeMission) {
      queue.splice(index, 1);
      return { success: false, reason: '远征小队已经返营' };
    }
    var availability = getChoiceAvailability(activeMission, choice);
    if (!availability.available) return { success: false, blocked: true, reason: availability.reason };
    var members = getMembers(gameState, activeMission);
    var handler = EFFECT_HANDLERS[choice.effect && choice.effect.handler];
    if (!handler) return { success: false, reason: '该互动效果尚未接入' };
    var outcome = handler(gameState, activeMission, members, choice.effect || {});
    var nextEvents = clone(choice.nextEvents || []);
    if (!activeMission.eventChain) {
      activeMission.eventChain = { chainId: interaction.chainId || interaction.templateId, history: [] };
    }
    if (!activeMission.eventChain.history) activeMission.eventChain.history = [];
    activeMission.eventChain.history.push({
      eventId: interaction.templateId,
      choiceId: choice.id,
      resultTitle: outcome.title
    });
    activeMission.eventChain.currentEventId = interaction.templateId;
    activeMission.eventChain.nextEventIds = nextEvents;
    activeMission.awaitingInteractionId = null;
    queue.splice(index, 1);
    var decisionLines = [
      '营地抉择：' + choice.label + '。',
      outcome.text,
      nextEvents.length > 0 ? '事件线索继续：下一次联络将承接本次决定。' : '事件线索收束：该分支已经完成。'
    ];
    if (Object.keys(outcome.rewards || {}).length > 0) decisionLines.push('途中收获：' + formatRewards(outcome.rewards) + '。');
    appendEventLog(activeMission, decisionLines);
    return {
      success: true,
      interaction: interaction,
      choice: choice,
      title: outcome.title,
      text: outcome.text,
      rewards: outcome.rewards || {},
      rewardText: formatRewards(outcome.rewards),
      battleResult: outcome.battleResult || null,
      activeMission: activeMission,
      shouldComplete: (activeMission.remainingDays || 0) <= 0
    };
  }
};

module.exports = MissionInteractionSystem;
