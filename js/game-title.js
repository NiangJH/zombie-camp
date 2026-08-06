var Renderer = require('./core/renderer');
var Input = require('./core/input');
var Storage = require('./core/storage');
var GameLoop = require('./core/game-loop');
var CampVisuals = require('./ui/camp-visuals');
var BuildInfo = require('./config/build-info');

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
      var btnW = 640;
      var btnH = 76;
      var btnX = (DW - btnW) / 2;
      var startY = hasSave ? 890 : 980;

      if (hasSave) {
        Input.addTouchRegion('btn_continue', btnX, startY, btnW, btnH, function () {
          var SaveSlotsScene = require('./scenes/save-slots-scene');
          GameLoop.replaceScene(SaveSlotsScene.create({
            mode: 'load',
            onLoad: function (gameState) {
              var DayStart = require('./scenes/day-start');
              GameLoop.replaceScene(DayStart.create(gameState));
            },
            onBack: function () {
              GameLoop.replaceScene(createTitleScene());
            }
          }));
        });
      }

      Input.addTouchRegion('btn_new', btnX, startY + (hasSave ? 92 : 0), btnW, btnH, function () {
        var gameState = Storage.getDefaultState();
        var PrologueScene = require('./scenes/prologue-scene');
        GameLoop.replaceScene(PrologueScene.create(gameState));
      });

      if (hasSave) {
        Input.addTouchRegion('btn_delete', btnX, startY + 184, btnW, btnH, function () {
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
      CampVisuals.drawTitleArtwork();

      Renderer.drawText('BLACK RAIN / CAMP 07', 46, 54, {
        fontSize: 18, color: COLORS.amber, bold: true
      });
      Renderer.drawText('守夜人', 46, 105, {
        fontSize: 64, color: COLORS.white, bold: true
      });
      Renderer.drawText('黎明之前', 46, 182, {
        fontSize: 38, color: COLORS.danger, bold: true
      });
      Renderer.drawText('一座营地 · 四十五天 · 一次说出真相的机会', 48, 245, {
        fontSize: 23, color: COLORS.grayLight
      });

      Renderer.drawRoundRect(46, 704, 658, 62, 4, 'rgba(15,19,17,0.84)', 'rgba(212,164,77,0.45)');
      Renderer.drawText('守住物资 · 派遣小队 · 熬过每一个夜晚', DW / 2, 735, {
        fontSize: 22, color: COLORS.grayLight, align: 'center', baseline: 'middle'
      });

      var btnW = 640;
      var btnH = 76;
      var btnX = (DW - btnW) / 2;
      var startY = hasSave ? 890 : 980;

      if (hasSave) {
        drawTitleButton(btnX, startY, btnW, btnH, '继续驻守', '载入已有营地', COLORS.danger, COLORS.white);

        var count = 0;
        for (var i = 0; i < slotSummaries.length; i++) {
          if (slotSummaries[i].hasSave) count++;
        }
        Renderer.drawText('营地档案 ' + count + '/' + Storage.maxSaveSlots, btnX, startY - 34, {
          fontSize: 18, color: COLORS.grayMid
        });
      }

      var newY = startY + (hasSave ? 92 : 0);
      drawTitleButton(btnX, newY, btnW, btnH, '建立新营地', '从黑雨第一天开始',
        hasSave ? COLORS.surfaceRaised : COLORS.danger, hasSave ? COLORS.amber : COLORS.white);

      if (hasSave) {
        var delY = startY + 184;
        drawTitleButton(btnX, delY, btnW, btnH, '管理营地档案', '读取或删除存档', COLORS.surface, COLORS.grayLight);
      }

      Renderer.drawText('PROTOTYPE 0.2 / LOCAL OUTPOST', 46, DH - 44, {
        fontSize: 16, color: COLORS.grayMid
      });
      Renderer.drawText('BUILD ' + BuildInfo.id, DW - 46, DH - 44, {
        fontSize: 16, color: COLORS.grayMid, align: 'right', maxWidth: 310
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

function drawTitleButton(x, y, w, h, title, subtitle, fill, textColor) {
  Renderer.drawRoundRect(x, y, w, h, 6, fill, 'rgba(174,157,111,0.42)');
  Renderer.fillRect(x, y, 6, h, textColor === COLORS.white ? COLORS.amber : COLORS.grayMid);
  Renderer.drawText(title, x + 28, y + 15, {
    fontSize: 25, color: textColor, bold: true, maxWidth: 280
  });
  Renderer.drawText(subtitle, x + w - 26, y + 25, {
    fontSize: 18, color: COLORS.grayLight, align: 'right', maxWidth: 260
  });
}

module.exports = {
  createTitleScene: createTitleScene
};
