var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var Storage = require('../core/storage');
var CampScene = require('./camp-scene');
var NightEventSystem = require('../systems/night-event');
var NightScene = require('./night-scene');
var UI = require('../ui/ui-manager');
var StorySystem = require('../systems/story');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

function create(gameState) {
  var state = gameState;

  function init() {
    state.story.mainQuest = null;
    state.endlessMode = true;
  }

  function onEnter() {
    Input.clearAllRegions();

    Input.addTouchRegion('endless_continue', (DW - 400) / 2, 900, 400, 80, function () {
      GameLoop.replaceScene(CampScene.create(state));
    });
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update(dt) {}

  function render() {
    Renderer.clear();
    Renderer.fillRect(0, 0, DW, DH, COLORS.bgDark);
    Renderer.fillRect(0, 0, DW, 4, COLORS.amber);

    Renderer.drawText('广播完成', DW / 2, 250, {
      fontSize: 56, color: COLORS.amber, align: 'center', bold: true,
    });

    Renderer.drawText('七号营地坚守45天，黑雨真相已经越过封锁线。', DW / 2, 370, {
      fontSize: 28, color: COLORS.white, align: 'center',
    });

    Renderer.drawText('生存目标: ' + StorySystem.getSurvivalTargetDay() + ' / ' + StorySystem.getSurvivalTargetDay() + '天', DW / 2, 450, {
      fontSize: 32, color: COLORS.militaryGreen, align: 'center', bold: true,
    });
    Renderer.drawText('击杀丧尸: ' + (state.stats.totalZombiesKilled || 0), DW / 2, 500, {
      fontSize: 26, color: COLORS.grayLight, align: 'center',
    });
    Renderer.drawText('招募成员: ' + (state.stats.totalMembersRecruited || 0), DW / 2, 545, {
      fontSize: 26, color: COLORS.grayLight, align: 'center',
    });

    Renderer.drawText('留守模式已解锁', DW / 2, 660, {
      fontSize: 30, color: COLORS.bloodRed, align: 'center', bold: true,
    });
    Renderer.drawText('摆渡人会继续接应幸存者，白塔也不会停止追踪。', DW / 2, 720, {
      fontSize: 24, color: COLORS.grayLight, align: 'center',
    });
    Renderer.drawText('每10天可能出现一次超级尸潮', DW / 2, 760, {
      fontSize: 22, color: COLORS.grayMid, align: 'center',
    });

    var btnW = 400;
    var btnX = (DW - btnW) / 2;
    Renderer.drawRoundRect(btnX, 900, btnW, 80, 12, COLORS.militaryGreen, null);
    Renderer.drawText('继续守夜', DW / 2, 940, {
      fontSize: 34, color: COLORS.white, align: 'center', baseline: 'middle', bold: true,
    });
  }

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit,
  };
}

module.exports = { create: create };
