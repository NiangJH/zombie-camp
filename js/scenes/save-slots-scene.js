var Renderer = require('../core/renderer');
var Input = require('../core/input');
var Storage = require('../core/storage');
var GameLoop = require('../core/game-loop');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;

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

    var rowX = 40;
    var rowW = DW - 80;
    var rowH = 120;
    var gap = 18;
    var startY = 300;

    for (var i = 0; i < slots.length; i++) {
      (function (index) {
        var y = startY + index * (rowH + gap);
        Input.addTouchRegion('save_slot_' + index, rowX, y, rowW, rowH, function () {
          handleSlotTap(slots[index]);
        });
      })(i);
    }

    Input.addTouchRegion('save_back', (DW - 220) / 2, DH - 130, 220, 64, function () {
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
    Renderer.fillRect(0, 0, DW, DH, COLORS.bgDark);
    Renderer.fillRect(0, 0, DW, 4, COLORS.bloodRed);

    Renderer.drawText(titleText(), DW / 2, 110, {
      fontSize: 46, color: COLORS.white, align: 'center', bold: true
    });
    Renderer.drawText(actionHint(), DW / 2, 180, {
      fontSize: 22, color: COLORS.grayLight, align: 'center'
    });

    var rowX = 40;
    var rowW = DW - 80;
    var rowH = 120;
    var gap = 18;
    var startY = 300;

    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var y = startY + i * (rowH + gap);
      var bg = slot.hasSave ? COLORS.panelBg : 'rgba(30, 30, 40, 0.7)';
      var border = slot.hasSave ? COLORS.panelBorder : COLORS.grayDark;
      Renderer.drawRoundRect(rowX, y, rowW, rowH, 12, bg, border);

      Renderer.drawText(slot.slot + '号位', rowX + 18, y + 14, {
        fontSize: 28, color: COLORS.white, bold: true
      });

      if (slot.hasSave) {
        Renderer.drawText('存档时间：' + formatTime(slot.savedAt), rowX + 18, y + 52, {
          fontSize: 20, color: COLORS.grayLight
        });
        Renderer.drawText('天数：第' + slot.day + '天   队伍：' + slot.members + '人', rowX + 18, y + 82, {
          fontSize: 20, color: COLORS.grayLight
        });
      } else {
        Renderer.drawText('空档位', rowX + 18, y + 62, {
          fontSize: 24, color: COLORS.grayMid
        });
      }
    }

    Renderer.drawRoundRect((DW - 220) / 2, DH - 130, 220, 64, 10, COLORS.bloodRed, null);
    Renderer.drawText('返回', DW / 2, DH - 98, {
      fontSize: 28, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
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

