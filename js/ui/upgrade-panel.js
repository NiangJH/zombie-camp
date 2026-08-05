var Renderer = require('../core/renderer');
var Input = require('../core/input');

var state = {
  visible: false,
  title: '',
  currentLevel: 0,
  nextLevel: 0,
  materials: [],
  effects: [],
  canUpgrade: false,
  salvageRemaining: 0,
  onUpgrade: null,
  onSalvage: null,
  onAutoSalvage: null,
  onSources: null,
  onClose: null,
  regionIds: []
};

function addRegion(id, x, y, w, h, callback) {
  state.regionIds.push(id);
  Input.addTouchRegion(id, x, y, w, h, callback);
}

function clearRegions() {
  for (var i = 0; i < state.regionIds.length; i++) Input.removeTouchRegion(state.regionIds[i]);
  Input.removeTouchRegion('dialog_overlay');
  state.regionIds = [];
}

function finish(callback) {
  UpgradePanel.hide();
  if (callback) callback();
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, function () {});
  if (state.canUpgrade) {
    addRegion('dialog_btn_upgrade_action', 48, 1166, 316, 68, function () { finish(state.onUpgrade); });
  } else {
    addRegion('dialog_btn_upgrade_salvage', 48, 1126, 316, 60, function () { finish(state.onSalvage); });
    addRegion('dialog_btn_upgrade_auto_salvage', 386, 1126, 316, 60, function () { finish(state.onAutoSalvage); });
    addRegion('dialog_btn_upgrade_sources', 48, 1200, 316, 60, function () { finish(state.onSources); });
    addRegion('dialog_btn_upgrade_close', 386, 1200, 316, 60, function () { finish(state.onClose); });
    return;
  }
  addRegion('dialog_btn_upgrade_sources', 386, 1166, 148, 68, function () { finish(state.onSources); });
  addRegion('dialog_btn_upgrade_close', 552, 1166, 150, 68, function () { finish(state.onClose); });
}

function drawButton(x, y, w, h, text, color) {
  Renderer.drawRoundRect(x, y, w, h, 8, color, null);
  Renderer.drawText(text, x + w / 2, y + h / 2, {
    fontSize: 22, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true,
    maxWidth: w - 18
  });
}

function drawProgressBar(x, y, w, progress) {
  Renderer.drawRoundRect(x, y, w, 10, 5, Renderer.COLORS.grayDark, null);
  if (progress > 0) {
    Renderer.drawRoundRect(x, y, Math.max(10, w * Math.min(1, progress)), 10, 5,
      progress >= 1 ? Renderer.COLORS.success : Renderer.COLORS.amber, null);
  }
}

var UpgradePanel = {
  show: function (opts) {
    UpgradePanel.hide();
    state.visible = true;
    state.title = opts.title || '建筑升级';
    state.currentLevel = opts.currentLevel || 0;
    state.nextLevel = opts.nextLevel || state.currentLevel + 1;
    state.materials = opts.materials || [];
    state.effects = opts.effects || [];
    state.canUpgrade = !!opts.canUpgrade;
    state.salvageRemaining = opts.salvageRemaining || 0;
    state.onUpgrade = opts.onUpgrade || null;
    state.onSalvage = opts.onSalvage || null;
    state.onAutoSalvage = opts.onAutoSalvage || null;
    state.onSources = opts.onSources || null;
    state.onClose = opts.onClose || null;
    registerRegions();
  },

  hide: function () {
    clearRegions();
    state.visible = false;
  },

  render: function () {
    if (!state.visible) return;
    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.74)');
    Renderer.drawPanel(24, 44, 702, 1246, {
      bg: 'rgba(20,26,23,0.99)', border: Renderer.COLORS.panelBorder, radius: 6
    });
    Renderer.fillRect(24, 44, 6, 1246, Renderer.COLORS.danger);
    Renderer.drawText('FACILITY UPGRADE', 48, 62, {
      fontSize: 13, color: Renderer.COLORS.amber, bold: true
    });
    Renderer.drawText(state.title, 48, 85, {
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: 630
    });

    Renderer.drawRoundRect(48, 132, 654, 122, 6, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.34)');
    Renderer.drawText('Lv.' + state.currentLevel, 190, 188, {
      fontSize: 38, color: Renderer.COLORS.grayLight, align: 'center', baseline: 'middle', bold: true
    });
    Renderer.drawText('→', 375, 188, {
      fontSize: 40, color: Renderer.COLORS.amber, align: 'center', baseline: 'middle', bold: true
    });
    Renderer.drawText('Lv.' + state.nextLevel, 560, 188, {
      fontSize: 38, color: Renderer.COLORS.success, align: 'center', baseline: 'middle', bold: true
    });

    Renderer.drawText('升级材料', 48, 286, {
      fontSize: 23, color: Renderer.COLORS.white, bold: true
    });
    var materialY = 326;
    for (var i = 0; i < state.materials.length; i++) {
      var material = state.materials[i];
      var ready = material.owned >= material.required;
      Renderer.drawRoundRect(48, materialY, 654, 86, 8,
        ready ? 'rgba(82,108,79,0.3)' : 'rgba(31,38,35,0.98)',
        ready ? Renderer.COLORS.success : 'rgba(174,157,111,0.34)');
      Renderer.drawText(material.name, 68, materialY + 17, {
        fontSize: 21, color: Renderer.COLORS.white, bold: true
      });
      Renderer.drawText(material.owned + '/' + material.required, 682, materialY + 17, {
        fontSize: 21, color: ready ? Renderer.COLORS.success : Renderer.COLORS.amber, align: 'right', bold: true
      });
      drawProgressBar(68, materialY + 60, 614, material.required > 0 ? material.owned / material.required : 1);
      materialY += 102;
    }

    var effectsTitleY = materialY + 10;
    Renderer.drawText('升级效果', 48, effectsTitleY, {
      fontSize: 23, color: Renderer.COLORS.white, bold: true
    });
    var effectY = effectsTitleY + 40;
    for (var e = 0; e < state.effects.length; e++) {
      var effect = state.effects[e];
      Renderer.drawRoundRect(48, effectY, 654, 92, 6, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.34)');
      Renderer.drawText(effect.label, 68, effectY + 20, {
        fontSize: 21, color: Renderer.COLORS.grayLight, maxWidth: 220
      });
      Renderer.drawText(effect.current, 370, effectY + 46, {
        fontSize: 25, color: Renderer.COLORS.grayLight, align: 'right', baseline: 'middle', bold: true,
        maxWidth: 130
      });
      Renderer.drawText('→', 410, effectY + 46, {
        fontSize: 27, color: Renderer.COLORS.amber, align: 'center', baseline: 'middle'
      });
      Renderer.drawText(effect.next, 450, effectY + 46, {
        fontSize: 25, color: Renderer.COLORS.success, baseline: 'middle', bold: true, maxWidth: 220
      });
      effectY += 108;
    }

    if (!state.canUpgrade) {
      Renderer.drawText('今日营地回收剩余 ' + state.salvageRemaining + ' 次 · 每次消耗1食物', 48, 1088, {
        fontSize: 19, color: Renderer.COLORS.grayLight
      });
      drawButton(48, 1126, 316, 60, '选择回收', Renderer.COLORS.surfaceRaised);
      drawButton(386, 1126, 316, 60, '一键回收', Renderer.COLORS.militaryGreen);
      drawButton(48, 1200, 316, 60, '材料来源', Renderer.COLORS.surfaceRaised);
      drawButton(386, 1200, 316, 60, '关闭', Renderer.COLORS.grayDark);
    } else {
      drawButton(48, 1166, 316, 68, '立即升级', Renderer.COLORS.danger);
      drawButton(386, 1166, 148, 68, '材料来源', Renderer.COLORS.surfaceRaised);
      drawButton(552, 1166, 150, 68, '关闭', Renderer.COLORS.grayDark);
    }
  },

  isVisible: function () {
    return state.visible;
  }
};

module.exports = UpgradePanel;
