var Renderer = require('./core/renderer');
var Input = require('./core/input');
var Storage = require('./core/storage');
var GameLoop = require('./core/game-loop');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

function createTitleScene() {
  var hasSave = Storage.hasSave();
  var slotSummaries = Storage.getSaveSlots();

  function refreshSaveState() {
    hasSave = Storage.hasSave();
    slotSummaries = Storage.getSaveSlots();
  }

  var scene = {
    init: function () {
      this._setupButtons();
    },

    _setupButtons: function () {
      var btnW = 360;
      var btnH = 80;
      var btnX = (DW - btnW) / 2;
      var startY = hasSave ? 700 : 780;

      if (hasSave) {
        Input.addTouchRegion('btn_continue', btnX, startY, btnW, btnH, function () {
          var SaveSlotsScene = require('./scenes/save-slots-scene');
          GameLoop.replaceScene(SaveSlotsScene.create({
            mode: 'load',
            onLoad: function (gameState) {
              var CampScene = require('./scenes/camp-scene');
              GameLoop.replaceScene(CampScene.create(gameState));
            },
            onBack: function () {
              GameLoop.replaceScene(createTitleScene());
            }
          }));
        });
      }

      Input.addTouchRegion('btn_new', btnX, startY + (hasSave ? 100 : 0), btnW, btnH, function () {
        var gameState = Storage.getDefaultState();
        var CampScene = require('./scenes/camp-scene');
        GameLoop.replaceScene(CampScene.create(gameState));
      });

      if (hasSave) {
        Input.addTouchRegion('btn_delete', btnX, startY + 200, btnW, btnH, function () {
          var SaveSlotsScene = require('./scenes/save-slots-scene');
          GameLoop.replaceScene(SaveSlotsScene.create({
            mode: 'delete',
            onDeleted: function () {
              refreshSaveState();
            },
            onBack: function () {
              GameLoop.replaceScene(createTitleScene());
            }
          }));
        });
      }
    },

    update: function (dt) {},

    render: function () {
      Renderer.clear();
      Renderer.fillRect(0, 0, DW, DH, COLORS.bgDark);
      Renderer.fillRect(0, 0, DW, 4, COLORS.bloodRed);

      Renderer.drawText('守夜人：黎明之前', DW / 2, 330, {
        fontSize: 60, color: COLORS.bloodRed, align: 'center', bold: true,
      });
      Renderer.drawText('末日生存营地经营', DW / 2, 430, {
        fontSize: 28, color: COLORS.grayLight, align: 'center',
      });

      var btnW = 360;
      var btnH = 80;
      var btnX = (DW - btnW) / 2;
      var startY = hasSave ? 700 : 780;

      if (hasSave) {
        Renderer.drawRoundRect(btnX, startY, btnW, btnH, 12, COLORS.bloodRed, null);
        Renderer.drawText('继续游戏', DW / 2, startY + btnH / 2, {
          fontSize: 34, color: COLORS.white, align: 'center', baseline: 'middle', bold: true,
        });

        var count = 0;
        for (var i = 0; i < slotSummaries.length; i++) {
          if (slotSummaries[i].hasSave) count++;
        }
        Renderer.drawText('已有存档：' + count + '/' + Storage.maxSaveSlots + ' 个档位', DW / 2, startY - 20, {
          fontSize: 20, color: COLORS.grayMid, align: 'center',
        });
      }

      var newY = startY + (hasSave ? 100 : 0);
      Renderer.drawRoundRect(btnX, newY, btnW, btnH, 12,
        hasSave ? null : COLORS.bloodRed,
        hasSave ? COLORS.amber : null);
      Renderer.drawText('开始新游戏', DW / 2, newY + btnH / 2, {
        fontSize: 34, color: hasSave ? COLORS.amber : COLORS.white, align: 'center', baseline: 'middle', bold: true,
      });

      if (hasSave) {
        var delY = startY + 200;
        Renderer.drawRoundRect(btnX, delY, btnW, btnH, 12, null, COLORS.grayMid);
        Renderer.drawText('删除存档', DW / 2, delY + btnH / 2, {
          fontSize: 30, color: COLORS.grayMid, align: 'center', baseline: 'middle',
        });
      }

      Renderer.drawText('v0.1.0', DW / 2, DH - 60, {
        fontSize: 20, color: COLORS.grayMid, align: 'center',
      });
    },

    onEnter: function () {
      refreshSaveState();
      Input.clearAllRegions();
      this._setupButtons();
    },
    onExit: function () {},
  };

  return scene;
}

module.exports = {
  createTitleScene: createTitleScene
};
