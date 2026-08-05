var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var UI = require('../ui/ui-manager');
var StorySystem = require('../systems/story');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

function create(gameState, nightResult) {
  var state = gameState;
  var result = nightResult;
  var lines = result.log || [];
  var textBox = null;
  var showContinue = false;

  function init() {}

  function onEnter() {
    Input.clearAllRegions();

    textBox = UI.showTextBox({
      x: 24,
      y: 304,
      w: 702,
      h: 820,
      lines: lines,
      onComplete: function () {
        showContinue = true;
        registerContinueButton();
      }
    });
  }

  function onExit() {
    UI.hideTextBox();
    Input.clearAllRegions();
  }

  function update(dt) {
    UI.update(dt);
  }

  function render() {
    Renderer.clear();
    renderBackground();
    renderTitle();
    UI.render();

    if (showContinue) {
      renderContinueButton();
    }
  }

  function renderBackground() {
    Renderer.fillGradientRect(0, 0, DW, DH, '#151c1b', '#050707');
    for (var i = 0; i < 24; i++) {
      var sx = Math.floor(((i * 137 + 53) % DW));
      var sy = Math.floor(((i * 89 + 31) % 920) + 20);
      Renderer.drawLine([{ x: sx, y: sy }, { x: sx - 30, y: sy + 72 }], 'rgba(149,174,171,0.14)', 2);
    }
    Renderer.fillRect(0, 0, 8, DH, COLORS.danger);
  }

  function renderTitle() {
    Renderer.drawText('NIGHT WATCH / INCIDENT LOG', 24, 42, {
      fontSize: 17, color: COLORS.amber, bold: true
    });
    Renderer.drawText('第' + (result.nightDay || state.day) + '夜报告', 24, 86, {
      fontSize: 46, color: COLORS.white, bold: true
    });
    Renderer.drawText('防线结算 · 物资消耗 · 成员状态 · 远征进度', 24, 154, {
      fontSize: 20, color: COLORS.grayLight
    });
    Renderer.drawRoundRect(24, 214, 702, 66, 5, 'rgba(201,81,61,0.14)', 'rgba(201,81,61,0.55)');
    Renderer.drawText('所有夜间事件已写入营地档案', 48, 247, {
      fontSize: 20, color: COLORS.grayLight, baseline: 'middle'
    });
  }

  function renderContinueButton() {
    var btnX = 24;
    var btnY = DH - 118;
    var btnW = 702;
    var btnH = 72;

    Renderer.drawRoundRect(btnX, btnY, btnW, btnH, 5, COLORS.militaryGreen, COLORS.amber);
    var interactionCount = state.pendingMissionInteractions && state.pendingMissionInteractions.length || 0;
    var reportCount = state.pendingMissionReports && state.pendingMissionReports.length || 0;
    var buttonText = interactionCount > 0
      ? '处理' + interactionCount + '条远征联络'
      : reportCount > 0
      ? '查看' + reportCount + '份返营报告'
      : (StorySystem.isGameComplete(state)
        ? '完成' + StorySystem.getSurvivalTargetDay() + '天生存目标'
        : '进入第' + state.day + '天');
    Renderer.drawText(buttonText, btnX + btnW / 2, btnY + btnH / 2, {
      fontSize: 25, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
  }

  function registerContinueButton() {
    var btnX = 24;
    var btnY = DH - 118;
    var btnW = 702;
    var btnH = 72;

    Input.addTouchRegion('night_continue', btnX, btnY, btnW, btnH, function () {
      var DayStart = require('./day-start');
      GameLoop.replaceScene(DayStart.create(state));
    });
  }

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit
  };
}

module.exports = {
  create: create
};
