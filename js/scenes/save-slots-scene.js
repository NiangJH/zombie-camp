var Renderer = require('../core/renderer');
var Input = require('../core/input');
var Storage = require('../core/storage');
var GameLoop = require('../core/game-loop');
var CampVisuals = require('../ui/camp-visuals');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;
var SLOT_X = 24;
var SLOT_W = DW - 48;
var SLOT_H = 150;
var SLOT_GAP = 18;
var SLOT_TOP = 278;

function pad2(n) {
  return n < 10 ? '0' + n : '' + n;
}

function formatTime(ts) {
  if (!ts) return '--';
  var d = new Date(ts);
  if (isNaN(d.getTime())) return '--';
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
    ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

function create(opts) {
  var options = opts || {};
  var mode = options.mode || 'load'; // load | save | delete
  var stateToSave = options.gameState || null;
  var slots = [];

  function titleText() {
    if (mode === 'save') return '选择存档档位';
    if (mode === 'delete') return '删除存档';
    return '读取存档';
  }

  function actionHint() {
    if (mode === 'save') return '点击档位执行保存（会覆盖原档）';
    if (mode === 'delete') return '点击档位执行删除';
    return '点击档位读取存档';
  }

  function refreshSlots() {
    slots = Storage.getSaveSlots();
  }

  function goBack() {
    if (typeof options.onBack === 'function') {
      options.onBack();
    }
  }

  function handleSlotTap(slotInfo) {
    if (mode === 'load') {
      if (!slotInfo.hasSave) return;
      var loaded = Storage.load(slotInfo.slot);
      if (!loaded) return;
      if (typeof options.onLoad === 'function') {
        options.onLoad(loaded, slotInfo.slot);
      }
      return;
    }

    if (mode === 'save') {
      if (!stateToSave) return;
      var ok = Storage.save(stateToSave, slotInfo.slot);
      if (!ok) return;
      if (typeof options.onSaved === 'function') {
        options.onSaved(slotInfo.slot);
      } else {
        refreshSlots();
        registerRegions();
      }
      return;
    }

    if (mode === 'delete') {
      if (!slotInfo.hasSave) return;
      Storage.deleteSave(slotInfo.slot);
      refreshSlots();
      registerRegions();
      if (typeof options.onDeleted === 'function') {
        options.onDeleted(slotInfo.slot);
      }
    }
  }

  function registerRegions() {
    Input.clearAllRegions();

    for (var i = 0; i < slots.length; i++) {
      (function (index) {
        var y = SLOT_TOP + index * (SLOT_H + SLOT_GAP);
        Input.addTouchRegion('save_slot_' + index, SLOT_X, y, SLOT_W, SLOT_H, function () {
          handleSlotTap(slots[index]);
        });
      })(i);
    }

    Input.addTouchRegion('save_back', 24, DH - 118, 190, 68, function () {
      goBack();
    });
  }

  function init() {
    refreshSlots();
    registerRegions();
  }

  function onEnter() {
    refreshSlots();
    registerRegions();
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update() {}

  function render() {
    Renderer.clear();
    CampVisuals.drawCampBackdrop(1);
    Renderer.fillRect(0, 0, DW, 224, 'rgba(11,14,13,0.94)');
    Renderer.fillRect(24, 222, 702, 2, COLORS.danger);
    Renderer.drawText('OUTPOST ARCHIVE / 03 SLOTS', 24, 42, {
      fontSize: 17, color: COLORS.amber, bold: true
    });
    Renderer.drawText(titleText(), 24, 82, {
      fontSize: 44, color: COLORS.white, bold: true
    });
    Renderer.drawText(actionHint(), 24, 153, {
      fontSize: 21, color: COLORS.grayLight
    });

    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var y = SLOT_TOP + i * (SLOT_H + SLOT_GAP);
      var bg = slot.hasSave ? 'rgba(27,34,31,0.97)' : 'rgba(20,24,22,0.82)';
      var border = slot.hasSave ? COLORS.panelBorder : COLORS.grayDark;
      Renderer.drawRoundRect(SLOT_X, y, SLOT_W, SLOT_H, 5, bg, border);
      Renderer.fillRect(SLOT_X, y, 6, SLOT_H, slot.hasSave ? COLORS.amber : COLORS.grayDark);

      Renderer.drawText('0' + slot.slot, SLOT_X + 26, y + 24, {
        fontSize: 40, color: slot.hasSave ? COLORS.white : COLORS.grayMid, bold: true
      });
      Renderer.drawText(slot.hasSave ? '营地记录' : '空档案', SLOT_X + 102, y + 25, {
        fontSize: 24, color: slot.hasSave ? COLORS.white : COLORS.grayMid, bold: true
      });

      if (slot.hasSave) {
        Renderer.drawText('DAY ' + slot.day, SLOT_X + SLOT_W - 28, y + 25, {
          fontSize: 25, color: COLORS.amber, align: 'right', bold: true
        });
        Renderer.drawText(slot.members + ' 名幸存者', SLOT_X + 102, y + 68, {
          fontSize: 19, color: COLORS.grayLight
        });
        Renderer.drawText(formatTime(slot.savedAt), SLOT_X + 102, y + 103, {
          fontSize: 17, color: COLORS.grayMid
        });
        Renderer.drawText(mode === 'delete' ? '点击删除' : (mode === 'save' ? '点击覆盖' : '点击载入'), SLOT_X + SLOT_W - 28, y + 105, {
          fontSize: 17, color: mode === 'delete' ? COLORS.danger : COLORS.grayMid, align: 'right'
        });
      } else {
        Renderer.drawText(mode === 'save' ? '点击建立新记录' : '无可用数据', SLOT_X + 102, y + 78, {
          fontSize: 19, color: COLORS.grayMid
        });
      }
    }

    Renderer.drawRoundRect(24, DH - 118, 190, 68, 5, COLORS.surfaceRaised, COLORS.panelBorder);
    Renderer.drawText('返回', 119, DH - 84, {
      fontSize: 24, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
    Renderer.drawText('所有档案均保存在本机', DW - 24, DH - 91, {
      fontSize: 17, color: COLORS.grayMid, align: 'right'
    });
  }

  return {
    init: init,
    onEnter: onEnter,
    onExit: onExit,
    update: update,
    render: render
  };
}

module.exports = {
  create: create
};
