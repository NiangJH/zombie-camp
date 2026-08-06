var MemberSystem = require('./member');
var EconomySystem = require('./economy');
var CombatSystem = require('./combat');
var InteractionData = require('../data/mission-interactions');

var MATERIAL_NAMES = {
  wood: '木材', steel: '钢铁', cloth: '布料', food: '任务口粮', medkit: '医疗包',
  herb: '草药', electronics: '电子元件', lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹',
  money: '金币', gems: '钻石'
};
var CONTENT_VERSION = 8;

var MISSION_ASSESSMENTS = {
  collect: '目标物资周围出现新的人员活动，抢先回收和隐蔽搜索各有代价。',
  rescue: '受困者附近出现简报外的威胁，救援速度和撤离安全无法同时保证。',
  explore: '目标区域出现未记录的活动痕迹，继续深入前必须判断它来自幸存者还是陷阱。',
  eliminate: '目标威胁的分布已经改变，贸然开火可能让包围线提前收紧。'
};

var SPECIALTY_APPROACHES = {
  warrior: '我先稳住正面，确保队伍不会被突然切开。',
  doctor: '我先确认伤员与撤离窗口，不能把人从一个险地带进另一个险地。',
  artisan: '我先检查结构和可利用设备，现场留下的东西可能比枪声更有用。',
  scout: '我先确认视野、足迹和退路，再判断哪条路线没有暴露。',
  chef: '我会盯住补给消耗，不能让一次冒进拖垮后半程。',
  leader: '我先统一队形和撤离顺序，避免决定下达后现场仍各自行动。',
  shooter: '我会先确认目标和射界，不让第一枪暴露撤离线。',
  lucky: '我先查清那些不合常理的细节，现场或许还有第三种解法。'
};

var BATTLE_STORY = {
  collect: {
    titleWin: '物资争夺已经平息', titleLose: '队伍撤出物资点',
    contact: '守在物资点另一侧的人影立刻还击，货架和铁皮箱被打得接连作响。',
    objective: '趁对方抬不起头，小队分出人手控制装卸口，把目标物资拖到预定撤离线上。'
  },
  rescue: {
    titleWin: '救援通道已经打开', titleLose: '救援通道被迫放弃',
    contact: '通道里的感染者被脚步声惊动，后方的陌生火力也开始向救援路线逼近。',
    objective: '小队用短促敲击提醒受困者伏低，再交替掩护，把最狭窄的一段出口强行打开。'
  },
  explore: {
    titleWin: '核心区域得到控制', titleLose: '侦察队脱离核心区',
    contact: '暗处的观察者率先暴露位置，随即与被声响引来的感染者一起堵住深入路线。',
    objective: '小队压住两侧入口，迅速越过开阔地，把关键门禁和撤离坐标控制在视野内。'
  },
  eliminate: {
    titleWin: '目标威胁已被压制', titleLose: '清剿行动暂时中止',
    contact: '诱饵声响起后，目标从街巷和掩体后同时涌出，原本安静的区域瞬间变成近距离交火区。',
    objective: '小队边打边收紧包围线，封住威胁回流的缺口，不让目标重新散进周围建筑。'
  }
};

var BATTLE_STAGE_BEATS = [
  '先绕着外围确认风向、声源和撤离口，随后贴着掩体接近第一处警戒点。',
  '沿前次留下的标记返回现场，避开已经暴露的入口，从侧面切入对方尚未封死的通道。',
  '根据连续几次联络得到的线索调整队形，把对方可能增援的方向也纳入火力范围。',
  '把此前确认的路线、掩体和敌情全部压进最后一次推进，队伍不再给目标转移的时间。'
];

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
  var leader = members[0] || null;
  var partner = members[1] || leader;
  return {
    leader: leaderName,
    partner: partner ? partner.name : leaderName,
    unit: members.length <= 1 ? leaderName : '小队',
    food: Math.max(0, activeMission.supplies && activeMission.supplies.food || 0),
    medkit: Math.max(0, activeMission.supplies && activeMission.supplies.medkit || 0),
    mission: mission.name || '远征任务',
    leaderAssessment: MISSION_ASSESSMENTS[mission.type] || MISSION_ASSESSMENTS.explore,
    leaderApproach: SPECIALTY_APPROACHES[leader && leader.specialty] || '我先确认队形和撤离线，再执行营地决定。',
    leaderContact: MemberSystem.getVoiceLine(leader, 'contact'),
    leaderDecision: MemberSystem.getVoiceLine(leader, 'decision'),
    leaderTravel: MemberSystem.getVoiceLine(leader, 'travel'),
    partnerDecision: MemberSystem.getVoiceLine(partner, 'decision')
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

function selectTravelStory(gameState, activeMission, mission, stories) {
  if (stories.length <= 1) return stories[0];
  if (!gameState.missionTravelHistory) gameState.missionTravelHistory = {};
  var historyKey = mission.id || mission.type || 'explore';
  var lastIndex = gameState.missionTravelHistory[historyKey];
  var candidates = [];
  for (var i = 0; i < stories.length; i++) {
    if (i !== lastIndex) candidates.push(i);
  }
  if (candidates.length === 0) candidates.push(0);
  var selectedIndex = candidates[Math.floor(Math.random() * candidates.length)];
  gameState.missionTravelHistory[historyKey] = selectedIndex;
  activeMission.lastTravelStoryIndex = selectedIndex;
  return stories[selectedIndex];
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
    interaction.narrative,
    interaction.dialogue
  ];
  var eventLog = activeMission.eventLog || [];
  for (var i = previousLogLines.length - 1; i >= 0; i--) {
    var logIndex = eventLog.indexOf(previousLogLines[i]);
    if (logIndex === -1) continue;
    if (i < interaction.logLines.length) eventLog[logIndex] = interaction.logLines[i];
    else eventLog.splice(logIndex, 1);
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

function getMemberWeaponAction(gameState, member) {
  if (!member) return '队伍利用废弃车辆和墙角交替掩护，逐步缩短接触距离。';
  var weapon = member.equipment && member.equipment.weapon;
  if (!weapon) return member.name + '贴着掩体向前移动，等目标进入近处才突然发起攻击。';
  if (weapon.firearm) {
    var ammo = gameState.inventory && gameState.inventory[weapon.ammoType] || 0;
    if (ammo > 0) return member.name + '架起' + weapon.name + '进行短点射，先压住最危险的火力方向。';
    return member.name + '发现' + weapon.name + '已经没有可用弹药，立即压低枪口，改用掩体和近身动作继续推进。';
  }
  if (weapon.name.indexOf('弓') !== -1 || weapon.name.indexOf('弩') !== -1) {
    return member.name + '用' + weapon.name + '先处理外围目标，尽量不让声响惊动更远处的威胁。';
  }
  return member.name + '握紧' + weapon.name + '守住近身距离，借障碍物逐个截住扑来的目标。';
}

function getTeamCoverAction(members) {
  if (members.length <= 1) return '没有队友接应，他只能每推进一段就重新确认退路，始终把撤离方向留在身后。';
  var text = members[1].name + '负责观察侧翼，在第一轮接触后立刻补上暴露的缺口。';
  if (members.length === 3) {
    text += members[2].name + '守在队尾，负责警戒撤离线并接应前方。';
  } else if (members.length === 4) {
    text += members[2].name + '守住撤离线，' + members[3].name + '在前后位置之间传递物资和信号。';
  } else if (members.length > 4) {
    text += '其余' + (members.length - 2) + '人分为前方接应和后方警戒两组，轮流搬运物资并守住撤离线。';
  }
  return text;
}

function getBattleEnding(battleResult, injured) {
  if (battleResult === 'great_victory') {
    return '第一轮压制奏效后，对方的抵抗很快失去组织。小队没有追击逃散目标，而是按原定路线完成收尾，确认周围再无动静后才发回安全信号。';
  }
  if (battleResult === 'narrow_victory') {
    return '对方一度从侧面逼近撤离线，小队被迫退回第二处掩体。队员稳住阵脚后集中力量打穿缺口，最终守住目标区域，但几乎耗尽了预留的周旋空间。';
  }
  if (battleResult === 'narrow_defeat') {
    return '小队曾推进到目标附近，但侧翼不断出现新的威胁，撤离线也开始被压缩。' +
      (injured ? injured.name + '在转移掩体时受伤，' : '') +
      '队伍只得放弃眼前目标，互相掩护着退回先前确认的安全路线。';
  }
  return '第一轮接触后，威胁数量和火力远超侦察结果，队形很快被切断。' +
    (injured ? injured.name + '在混乱中受伤，' : '') +
    '队伍连续放弃两处掩体才重新会合，最后借建筑阴影脱离现场，没有余力带走任何缴获。';
}

function buildBattleNarrative(gameState, activeMission, members, interaction, choice, battleResult, injured) {
  var mission = activeMission.mission || {};
  var story = BATTLE_STORY[mission.type] || BATTLE_STORY.explore;
  var stage = Math.max(1, Math.min(4, interaction && interaction.stage || activeMission.daysElapsed || 1));
  var sceneName = interaction && interaction.title || mission.name || '任务现场';
  var choiceLabel = choice && choice.label || '正面推进';
  var leaderName = members[0] ? members[0].name : '远征队员';
  var opening = leaderName + '收到“' + choiceLabel + '”的指令，在“' + sceneName + '”外围重新划定集合点。' +
    leaderName + '：“' + MemberSystem.getVoiceLine(members[0], 'decision') + '”' + BATTLE_STAGE_BEATS[stage - 1];
  var action = getMemberWeaponAction(gameState, members[0]) + getTeamCoverAction(members);
  var ending = getBattleEnding(battleResult, injured);
  return opening + story.contact + action + story.objective + ending;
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

function applyCombat(gameState, activeMission, members, effect, interaction, choice) {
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
    var winStory = BATTLE_STORY[activeMission.mission && activeMission.mission.type] || BATTLE_STORY.explore;
    return {
      title: winStory.titleWin,
      text: buildBattleNarrative(gameState, activeMission, members, interaction, choice, battleResult, null),
      rewards: rewards,
      battleResult: battleResult
    };
  }
  conditions.hungerPenalty = Math.min(0.55, (conditions.hungerPenalty || 0) + 0.08);
  var injured = applyLightInjury(gameState, members);
  var loseStory = BATTLE_STORY[activeMission.mission && activeMission.mission.type] || BATTLE_STORY.explore;
  return {
    title: loseStory.titleLose,
    text: buildBattleNarrative(gameState, activeMission, members, interaction, choice, battleResult, injured),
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
    var story = selectTravelStory(gameState, activeMission, mission, stories);
    var members = getMembers(gameState, activeMission);
    var context = getContext(activeMission, members);
    var lines = ['途中纪事：' + formatText(story.narrative, context)];
    var dialogue = formatStoryDialogue(story.dialogue, context, members.length);
    for (var i = 0; i < dialogue.length; i++) lines.push(dialogue[i]);
    if (members.length > 0) lines.push(members[0].name + '：“' + context.leaderTravel + '”');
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
    if (!requestedId && !chain && eligible.length > 1) {
      if (!gameState.missionOpeningHistory) gameState.missionOpeningHistory = {};
      var previousOpening = gameState.missionOpeningHistory[mission.id];
      if (previousOpening) {
        var unusedOpenings = eligible.filter(function (event) {
          return event.id !== previousOpening;
        });
        if (unusedOpenings.length > 0) eligible = unusedOpenings;
      }
    }
    var eventHistoryKey = null;
    if (!requestedId && chain && eligible.length > 1) {
      if (!gameState.missionEventHistory) gameState.missionEventHistory = {};
      eventHistoryKey = mission.id + '_stage_' + (eligible[0].stage || 0);
      var previousEvent = gameState.missionEventHistory[eventHistoryKey];
      if (previousEvent) {
        var unusedEvents = eligible.filter(function (event) {
          return event.id !== previousEvent;
        });
        if (unusedEvents.length > 0) eligible = unusedEvents;
      }
    }
    var selected = requestedId ? eligible[0] : selectBestEvent(eligible, mission);
    if (!selected) return null;
    if (!requestedId && !chain && selected.root) {
      if (!gameState.missionOpeningHistory) gameState.missionOpeningHistory = {};
      gameState.missionOpeningHistory[mission.id] = selected.id;
    }
    if (!requestedId && eventHistoryKey) {
      gameState.missionEventHistory[eventHistoryKey] = selected.id;
    }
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
      interaction.narrative,
      interaction.dialogue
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
    var outcome = handler(gameState, activeMission, members, choice.effect || {}, interaction, choice);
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
      outcome.text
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
