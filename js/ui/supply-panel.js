var Renderer = require('../core/renderer');
var Input = require('../core/input');

var state = {
  visible: false,
  title: '',
  subtitle: '',
  resources: [],
  values: {},
  getRisk: null,
  onConfirm: null,
  onCancel: null,
  regionIds: []
};

var PANEL_X = 24;
var PANEL_Y = 64;
var PANEL_W = 702;
var PANEL_H = 1206;
var SLIDER_X = 120;
var SLIDER_W = 510;
var SLIDER_START_Y = 332;
var SLIDER_ROW_H = 188;

function clearRegions() {
  for (var i = 0; i < state.regionIds.length; i++) Input.removeTouchRegion(state.regionIds[i]);
  Input.removeTouchRegion('dialog_overlay');
  state.regionIds = [];
}

function addRegion(id, x, y, w, h, callback, drag) {
  state.regionIds.push(id);
  if (drag) Input.addDragRegion(id, x, y, w, h, callback);
  else Input.addTouchRegion(id, x, y, w, h, callback);
}

function cancel() {
  var callback = state.onCancel;
  SupplyPanel.hide();
  if (callback) callback();
}

function setSliderValue(resource, touchX) {
  var ratio = Math.max(0, Math.min(1, (touchX - SLIDER_X) / SLIDER_W));
  state.values[resource.key] = Math.round(ratio * resource.max);
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, cancel);

  addRegion('dialog_btn_supply_close', PANEL_X + PANEL_W - 74, PANEL_Y + 14, 56, 56, cancel);
  addRegion('dialog_btn_supply_cancel', 386, 1172, 142, 66, cancel);
  addRegion('dialog_btn_supply_confirm', 546, 1172, 156, 66, function () {
    var callback = state.onConfirm;
    var values = {};
    var keys = Object.keys(state.values);
    for (var i = 0; i < keys.length; i++) values[keys[i]] = state.values[keys[i]];
    SupplyPanel.hide();
    if (callback) callback(values);
  });

  for (var i = 0; i < state.resources.length; i++) {
    (function (resource, index) {
      var trackY = SLIDER_START_Y + index * SLIDER_ROW_H + 106;
      addRegion('dialog_supply_slider_' + resource.key, SLIDER_X - 16, trackY - 34, SLIDER_W + 32, 68,
        function (x) { setSliderValue(resource, x); }, true);
      addRegion('dialog_btn_supply_minus_' + resource.key, 48, trackY - 26, 52, 52, function () {
        state.values[resource.key] = Math.max(0, state.values[resource.key] - 1);
      });
      addRegion('dialog_btn_supply_plus_' + resource.key, 650, trackY - 26, 52, 52, function () {
        state.values[resource.key] = Math.min(resource.max, state.values[resource.key] + 1);
      });
    })(state.resources[i], i);
  }

  addRegion('dialog_btn_supply_panel', PANEL_X, PANEL_Y, PANEL_W, PANEL_H, function () {});
}

function drawButton(x, y, w, h, text, color) {
  Renderer.drawRoundRect(x, y, w, h, 7, color, null);
  Renderer.drawText(text, x + w / 2, y + h / 2, {
    fontSize: 23, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true,
    maxWidth: w - 18
  });
}

function drawSlider(resource, index) {
  var rowY = SLIDER_START_Y + index * SLIDER_ROW_H;
  var value = state.values[resource.key] || 0;
  var ratio = resource.max > 0 ? value / resource.max : 0;
  var recommendedRatio = resource.max > 0 ? Math.min(1, resource.recommended / resource.max) : 0;

  Renderer.drawRoundRect(48, rowY, 654, 166, 7, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.34)');
  Renderer.drawText(resource.label, 70, rowY + 22, {
    fontSize: 24, color: Renderer.COLORS.white, bold: true
  });
  Renderer.drawText(value + ' / ' + resource.owned, 680, rowY + 22, {
    fontSize: 24, color: value >= resource.recommended ? Renderer.COLORS.success : Renderer.COLORS.amber,
    align: 'right', bold: true
  });
  Renderer.drawText('建议 ' + resource.recommended + ' · 库存 ' + resource.owned, 70, rowY + 61, {
    fontSize: 18, color: Renderer.COLORS.grayLight
  });

  var trackY = rowY + 106;
  Renderer.drawRoundRect(SLIDER_X, trackY - 8, SLIDER_W, 16, 8, Renderer.COLORS.grayDark, null);
  if (ratio > 0) {
    Renderer.drawRoundRect(SLIDER_X, trackY - 8, Math.max(16, SLIDER_W * ratio), 16, 8,
      resource.color || Renderer.COLORS.militaryGreen, null);
  }
  if (resource.recommended > 0 && resource.recommended <= resource.max) {
    var markerX = SLIDER_X + SLIDER_W * recommendedRatio;
    Renderer.fillRect(markerX - 2, trackY - 22, 4, 44, Renderer.COLORS.amber);
  }
  var knobX = SLIDER_X + SLIDER_W * ratio;
  Renderer.drawRoundRect(knobX - 17, trackY - 17, 34, 34, 17, Renderer.COLORS.white,
    resource.color || Renderer.COLORS.militaryGreen);
  Renderer.drawText('-', 74, trackY, {
    fontSize: 30, color: Renderer.COLORS.grayLight, align: 'center', baseline: 'middle', bold: true
  });
  Renderer.drawText('+', 676, trackY, {
    fontSize: 28, color: Renderer.COLORS.grayLight, align: 'center', baseline: 'middle', bold: true
  });
}

var SupplyPanel = {
  show: function (opts) {
    SupplyPanel.hide();
    state.visible = true;
    state.title = opts.title || '任务补给';
    state.subtitle = opts.subtitle || '';
    state.resources = opts.resources || [];
    state.values = {};
    for (var i = 0; i < state.resources.length; i++) {
      var resource = state.resources[i];
      resource.max = Math.max(0, resource.max || 0);
      resource.owned = Math.max(0, resource.owned || 0);
      resource.recommended = Math.max(0, resource.recommended || 0);
      state.values[resource.key] = Math.max(0, Math.min(resource.max,
        typeof resource.value === 'number' ? resource.value : resource.recommended));
    }
    state.getRisk = opts.getRisk || null;
    state.onConfirm = opts.onConfirm || null;
    state.onCancel = opts.onCancel || null;
    registerRegions();
  },

  hide: function () {
    clearRegions();
    state.visible = false;
  },

  render: function () {
    if (!state.visible) return;
    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.74)');
    Renderer.drawPanel(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, {
      bg: 'rgba(20,26,23,0.99)', border: Renderer.COLORS.panelBorder, radius: 7
    });
    Renderer.fillRect(PANEL_X, PANEL_Y, 6, PANEL_H, Renderer.COLORS.danger);
    Renderer.drawText('EXPEDITION LOADOUT', 48, PANEL_Y + 17, {
      fontSize: 13, color: Renderer.COLORS.amber, bold: true
    });
    Renderer.drawText(state.title, 48, PANEL_Y + 43, {
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: 520
    });
    var closeX = PANEL_X + PANEL_W - 74;
    var closeY = PANEL_Y + 14;
    Renderer.drawRoundRect(closeX, closeY, 56, 56, 6, Renderer.COLORS.surfaceRaised, 'rgba(174,157,111,0.34)');
    Renderer.drawLine([{ x: closeX + 17, y: closeY + 17 }, { x: closeX + 39, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);
    Renderer.drawLine([{ x: closeX + 39, y: closeY + 17 }, { x: closeX + 17, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);

    Renderer.drawRoundRect(48, 152, 654, 142, 7, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.34)');
    Renderer.drawText(state.subtitle, 70, 176, {
      fontSize: 22, color: Renderer.COLORS.white, bold: true, maxWidth: 610
    });
    Renderer.drawText('任务途中按日结算基础补给。', 70, 220, {
      fontSize: 18, color: Renderer.COLORS.grayLight, maxWidth: 610
    });
    Renderer.drawText('突发事件可能额外消耗口粮或医疗包。', 70, 252, {
      fontSize: 18, color: Renderer.COLORS.amber, maxWidth: 610
    });

    for (var i = 0; i < state.resources.length; i++) drawSlider(state.resources[i], i);

    var risk = state.getRisk ? state.getRisk(state.values) : null;
    var riskY = 724;
    var riskColor = risk && risk.color || Renderer.COLORS.amber;
    Renderer.drawRoundRect(48, riskY, 654, 342, 7, 'rgba(31,38,35,0.98)', riskColor);
    Renderer.drawText('途中风险 · ' + (risk && risk.level || '待评估'), 70, riskY + 24, {
      fontSize: 24, color: riskColor, bold: true
    });
    var lines = risk && risk.lines || [];
    for (var r = 0; r < lines.length; r++) {
      Renderer.drawText(lines[r], 70, riskY + 72 + r * 42, {
        fontSize: 19, color: r === 0 ? Renderer.COLORS.white : Renderer.COLORS.grayLight,
        maxWidth: 610
      });
    }

    drawButton(386, 1172, 142, 66, '取消', Renderer.COLORS.surfaceRaised);
    drawButton(546, 1172, 156, 66, '确认派遣', Renderer.COLORS.danger);
  },

  isVisible: function () {
    return state.visible;
  }
};

module.exports = SupplyPanel;
