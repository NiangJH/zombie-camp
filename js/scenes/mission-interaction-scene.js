var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var Storage = require('../core/storage');
var MissionSystem = require('../systems/mission');
var MissionInteractionSystem = require('../systems/mission-interaction');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;
var CHOICE_X = 24;
var CHOICE_W = DW - 48;
var CHOICE_H = 152;
var CHOICE_Y = 630;
var CHOICE_GAP = 14;

function wrapText(text, maxWidth, fontSize, bold) {
  return Renderer.wrapText(text, maxWidth, { fontSize: fontSize, bold: !!bold });
}

function create(gameState) {
  var state = gameState;
  var interaction = MissionInteractionSystem.getPending(state)[0];
  var selectedChoiceId = null;
  var resolved = null;
  var notice = '';

  function getChoiceRect(index) {
    return { x: CHOICE_X, y: CHOICE_Y + index * (CHOICE_H + CHOICE_GAP), w: CHOICE_W, h: CHOICE_H };
  }

  function continueFlow() {
    var DayStart = require('./day-start');
    GameLoop.replaceScene(DayStart.create(state));
  }

  function confirmChoice() {
    if (!selectedChoiceId || !interaction) return;
    var result = MissionInteractionSystem.resolveChoice(state, interaction.id, selectedChoiceId);
    if (!result.success && result.blocked) {
      notice = result.reason;
      selectedChoiceId = null;
      registerRegions();
      return;
    }
    resolved = result;
    if (resolved.success && resolved.shouldComplete) {
      MissionSystem.resumeAfterInteraction(state, interaction.activeMissionId);
    }
    Storage.save(state);
    registerRegions();
  }

  function registerRegions() {
    Input.clearAllRegions();
    if (resolved) {
      Input.addTouchRegion('interaction_continue', 24, DH - 126, DW - 48, 78, continueFlow);
      return;
    }
    if (!interaction) {
      Input.addTouchRegion('interaction_empty_continue', 24, DH - 126, DW - 48, 78, continueFlow);
      return;
    }
    for (var i = 0; i < interaction.choices.length; i++) {
      (function (choice, index) {
        var rect = getChoiceRect(index);
        var availability = MissionInteractionSystem.getChoiceAvailability(state, interaction, choice);
        if (!availability.available) return;
        Input.addTouchRegion('interaction_choice_' + choice.id, rect.x, rect.y, rect.w, rect.h, function () {
          selectedChoiceId = choice.id;
          notice = '';
        });
      })(interaction.choices[i], i);
    }
    Input.addTouchRegion('interaction_confirm', 24, DH - 126, DW - 48, 78, confirmChoice);
  }

  function init() {}

  function onEnter() {
    registerRegions();
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update() {}

  function drawBackground() {
    Renderer.fillGradientRect(0, 0, DW, DH, '#17201f', '#070a09');
    Renderer.fillRect(0, 0, 8, DH, '#6f9191');
    for (var i = 0; i < 7; i++) {
      var radius = 42 + i * 34;
      Renderer.drawCircle(DW - 72, 92, radius, null, 'rgba(111,145,145,' + (0.17 - i * 0.018) + ')', 2);
    }
  }

  function drawHeader() {
    Renderer.drawText('EXPEDITION / LIVE CONTACT', 24, 34, {
      fontSize: 17, color: '#8fb4b2', bold: true
    });
    Renderer.drawText('远征队远程联络', 24, 76, {
      fontSize: 42, color: COLORS.white, bold: true
    });
    var pendingCount = MissionInteractionSystem.getPending(state).length;
    Renderer.drawText('第' + state.day + '天开始前 · 待处理 ' + pendingCount + ' 条', 24, 139, {
      fontSize: 20, color: COLORS.grayLight
    });
    Renderer.drawRoundRect(24, 182, DW - 48, 74, 5, 'rgba(34,48,46,0.96)', 'rgba(111,145,145,0.55)');
    Renderer.drawCircle(61, 219, 15, '#6f9191');
    Renderer.drawCircle(61, 219, 5, COLORS.white);
    Renderer.drawText(interaction ? interaction.missionName : '远征通讯结束', 92, 200, {
      fontSize: 23, color: COLORS.white, bold: true, maxWidth: 470
    });
    var teamText = interaction
      ? (interaction.memberNames || []).join('、') + ' · ' + MissionInteractionSystem.getSupplyText(state, interaction)
      : '没有等待处理的联络';
    Renderer.drawText(teamText, 92, 231, {
      fontSize: 17, color: COLORS.grayMid, maxWidth: 570
    });
  }

  function drawStory() {
    if (!interaction) return;
    var memberNames = interaction.memberNames || [];
    Renderer.drawText(interaction.title, 24, 292, {
      fontSize: 31, color: COLORS.amber, bold: true, maxWidth: DW - 48
    });
    Renderer.drawRoundRect(24, 344, DW - 48, 266, 5, 'rgba(27,34,31,0.97)', COLORS.panelBorder);
    Renderer.fillRect(24, 344, 6, 266, COLORS.amber);
    var narrativeText = MissionInteractionSystem.normalizeMemberText(interaction.narrative, memberNames);
    var dialogueText = MissionInteractionSystem.normalizeMemberText(interaction.dialogue, memberNames);
    var narrative = wrapText(narrativeText, DW - 100, 20, false);
    var dialogue = wrapText(dialogueText, DW - 100, 20, true);
    var compact = narrative.length + dialogue.length > 6;
    var storyFontSize = compact ? 18 : 20;
    var storyLineHeight = compact ? 29 : 34;
    if (compact) {
      narrative = wrapText(narrativeText, DW - 100, storyFontSize, false);
      dialogue = wrapText(dialogueText, DW - 100, storyFontSize, true);
    }
    var y = 374;
    for (var i = 0; i < narrative.length; i++) {
      Renderer.drawText(narrative[i], 50, y, { fontSize: storyFontSize, color: COLORS.grayLight });
      y += storyLineHeight;
    }
    y += compact ? 6 : 12;
    for (var j = 0; j < dialogue.length; j++) {
      Renderer.drawText(dialogue[j], 50, y, { fontSize: storyFontSize, color: '#a9c7c5', bold: true });
      y += storyLineHeight;
    }
  }

  function drawChoices() {
    if (!interaction) return;
    for (var i = 0; i < interaction.choices.length; i++) {
      var choice = interaction.choices[i];
      var rect = getChoiceRect(i);
      var availability = MissionInteractionSystem.getChoiceAvailability(state, interaction, choice);
      var disabled = !availability.available;
      var selected = !disabled && choice.id === selectedChoiceId;
      Renderer.drawRoundRect(rect.x, rect.y, rect.w, rect.h, 6,
        selected ? 'rgba(70,96,72,0.72)' : (disabled ? 'rgba(18,22,21,0.92)' : 'rgba(27,34,31,0.98)'),
        selected ? COLORS.success : (disabled ? COLORS.grayDark : 'rgba(174,157,111,0.34)'));
      Renderer.fillRect(rect.x, rect.y, 7, rect.h, selected ? COLORS.success : COLORS.grayDark);
      Renderer.drawCircle(rect.x + 42, rect.y + 42, 15, selected ? COLORS.success : COLORS.bgDeep,
        selected ? COLORS.white : (disabled ? COLORS.grayDark : COLORS.grayMid), 2);
      if (selected) Renderer.drawCircle(rect.x + 42, rect.y + 42, 6, COLORS.white);
      Renderer.drawText(choice.label, rect.x + 72, rect.y + 24, {
        fontSize: 26, color: disabled ? COLORS.grayMid : COLORS.white, bold: true, maxWidth: rect.w - 110
      });
      Renderer.drawText(disabled ? availability.reason : choice.risk, rect.x + 72, rect.y + 65, {
        fontSize: 17, color: disabled ? COLORS.danger : (choice.effect && choice.effect.handler === 'combat' ? COLORS.danger : COLORS.amber),
        bold: true, maxWidth: rect.w - 110
      });
      var desc = wrapText(choice.desc, rect.w - 110, 18, false);
      for (var d = 0; d < desc.length; d++) {
        Renderer.drawText(desc[d], rect.x + 72, rect.y + 103 + d * 29, {
          fontSize: 18, color: disabled ? '#626963' : COLORS.grayLight
        });
      }
    }
    if (notice) Renderer.drawText(notice, DW / 2, DH - 174, { fontSize: 18, color: COLORS.danger, align: 'center', bold: true });
  }

  function drawResult() {
    var success = resolved && resolved.success;
    Renderer.drawText(success ? resolved.title : '联络处理失败', 24, 314, {
      fontSize: 38, color: success ? COLORS.success : COLORS.danger, bold: true, maxWidth: DW - 48
    });
    Renderer.drawRoundRect(24, 384, DW - 48, 440, 6, 'rgba(27,34,31,0.98)', success ? COLORS.success : COLORS.danger);
    Renderer.fillRect(24, 384, 7, 440, success ? COLORS.success : COLORS.danger);
    var resultLines = wrapText(success ? resolved.text : resolved.reason, DW - 108, 22, false);
    var y = 424;
    for (var i = 0; i < resultLines.length; i++) {
      Renderer.drawText(resultLines[i], 54, y, { fontSize: 22, color: COLORS.grayLight });
      y += 38;
    }
    y += 30;
    Renderer.drawText('营地决定', 54, y, { fontSize: 18, color: COLORS.amber, bold: true });
    Renderer.drawText(resolved.choice ? resolved.choice.label : '-', 54, y + 34, {
      fontSize: 26, color: COLORS.white, bold: true, maxWidth: DW - 108
    });
    Renderer.drawText('途中收获', 54, y + 94, { fontSize: 18, color: COLORS.amber, bold: true });
    Renderer.drawText(resolved.rewardText || '无额外物资', 54, y + 128, {
      fontSize: 22, color: resolved.rewardText ? COLORS.success : COLORS.grayMid, maxWidth: DW - 108
    });
  }

  function drawFooter() {
    Renderer.fillRect(0, DH - 158, DW, 158, 'rgba(7,10,9,0.98)');
    var enabled = resolved || !interaction || selectedChoiceId;
    Renderer.drawRoundRect(24, DH - 126, DW - 48, 78, 5,
      enabled ? COLORS.militaryGreen : COLORS.grayDark,
      enabled ? COLORS.amber : null);
    var label = resolved
      ? (MissionInteractionSystem.getPending(state).length > 0 ? '处理下一条联络' : '结束远程联络')
      : (!interaction ? '返回营地' : (selectedChoiceId ? '确认营地决定' : '选择行动方案'));
    Renderer.drawText(label, DW / 2, DH - 87, {
      fontSize: 25, color: enabled ? COLORS.white : COLORS.grayMid,
      align: 'center', baseline: 'middle', bold: true
    });
  }

  function render() {
    Renderer.clear();
    drawBackground();
    drawHeader();
    if (resolved) drawResult();
    else {
      drawStory();
      drawChoices();
    }
    drawFooter();
  }

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit
  };
}

module.exports = { create: create };
