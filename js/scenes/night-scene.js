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
      x: 50,
      y: 400,
      w: 650,
      h: 700,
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
    Renderer.fillRect(0, 0, DW, DH, '#0a0a1a');

    Renderer.drawText('🌙', DW - 100, 60, {
      fontSize: 60, align: 'center'
    });

    for (var i = 0; i < 12; i++) {
      var sx = Math.floor(((i * 137 + 53) % DW));
      var sy = Math.floor(((i * 89 + 31) % 300) + 20);
      Renderer.drawText('✦', sx, sy, {
        fontSize: 12, color: 'rgba(255,255,255,0.3)'
      });
    }
  }

  function renderTitle() {
    var title = '【第' + (result.nightDay || state.day) + '天 夜间报告】';
    Renderer.drawPanel(30, 300, DW - 60, 80, {
      bg: 'rgba(10, 10, 30, 0.8)',
      border: COLORS.bloodRed,
      title: title,
      titleSize: 32,
      titleColor: COLORS.bloodRed
    });
  }

  function renderContinueButton() {
    var btnX = DW / 2 - 150;
    var btnY = DH - 160;
    var btnW = 300;
    var btnH = 80;

    Renderer.drawRoundRect(btnX, btnY, btnW, btnH, 16, COLORS.militaryGreen, COLORS.amber);
    Renderer.drawText('☀️ 天亮了，继续', btnX + btnW / 2, btnY + btnH / 2, {
      fontSize: 28, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
  }

  function registerContinueButton() {
    var btnX = DW / 2 - 150;
    var btnY = DH - 160;
    var btnW = 300;
    var btnH = 80;

    Input.addTouchRegion('night_continue', btnX, btnY, btnW, btnH, function () {
      if (StorySystem.isGameComplete(state)) {
        var VictoryScene = require('./victory-scene');
        GameLoop.replaceScene(VictoryScene.create(state));
      } else {
        var CampScene = require('./camp-scene');
        GameLoop.replaceScene(CampScene.create(state));
      }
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
