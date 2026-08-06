var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var TextBox = require('../ui/text-box');
var World = require('../data/world');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

function create(gameState) {
  var textBox = null;
  var buttonReady = false;
  var leaving = false;

  function enterCamp() {
    if (leaving) return;
    leaving = true;
    if (!gameState.story) gameState.story = {};
    gameState.story.prologueSeen = true;
    var CampScene = require('./camp-scene');
    GameLoop.replaceScene(CampScene.create(gameState));
  }

  function registerButton() {
    if (buttonReady) return;
    buttonReady = true;
    Input.addTouchRegion('prologue_enter_camp', 24, DH - 118, DW - 48, 72, enterCamp);
  }

  function onEnter() {
    Input.clearAllRegions();
    textBox = TextBox.create({
      x: 24,
      y: 262,
      w: DW - 48,
      h: 868,
      lines: World.prologue,
      onComplete: enterCamp
    });
    textBox.setText(World.prologue);
  }

  function onExit() {
    if (textBox) textBox.destroy();
    textBox = null;
    Input.clearAllRegions();
  }

  function update(dt) {
    if (!textBox) return;
    textBox.update(dt);
    if (textBox.isComplete()) registerButton();
  }

  function render() {
    Renderer.clear();
    Renderer.fillGradientRect(0, 0, DW, DH, '#18201d', '#050707');
    for (var i = 0; i < 28; i++) {
      var x = (i * 97 + 41) % DW;
      var y = (i * 151 + 23) % 1040;
      Renderer.drawLine([{ x: x, y: y }, { x: x - 22, y: y + 62 }], 'rgba(139,155,139,0.17)', 2);
    }
    Renderer.fillRect(0, 0, 8, DH, COLORS.danger);
    Renderer.drawText('PROLOGUE / BLACK RAIN DAY 14', 24, 38, {
      fontSize: 17, color: COLORS.amber, bold: true
    });
    Renderer.drawText('黑雨协议', 24, 78, {
      fontSize: 48, color: COLORS.white, bold: true
    });
    Renderer.drawText('七号营地守夜簿 · 第一页', 24, 148, {
      fontSize: 23, color: COLORS.grayLight
    });
    Renderer.drawRoundRect(24, 196, DW - 48, 42, 4, 'rgba(201,81,61,0.13)', 'rgba(201,81,61,0.5)');
    Renderer.drawText('天气预报：晴  /  实际观测：黑雨持续', 44, 217, {
      fontSize: 17, color: COLORS.danger, baseline: 'middle', bold: true
    });
    if (textBox) textBox.render();
    if (buttonReady) {
      Renderer.drawRoundRect(24, DH - 118, DW - 48, 72, 5, COLORS.militaryGreen, COLORS.amber);
      Renderer.drawText('接管七号营地', DW / 2, DH - 82, {
        fontSize: 26, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
    }
  }

  return { init: function () {}, onEnter: onEnter, onExit: onExit, update: update, render: render };
}

module.exports = { create: create };
