var Renderer = require('../core/renderer');
var Input = require('../core/input');

var state = {
  visible: false,
  title: '',
  message: '',
  buttons: [],
  buttonIds: []
};

function clearButtons() {
  for (var i = 0; i < state.buttonIds.length; i++) {
    Input.removeTouchRegion(state.buttonIds[i]);
  }
  Input.removeTouchRegion('dialog_overlay');
  state.buttonIds = [];
}

function getButtonLayout(panelX, panelY, panelW, panelH, btnCount) {
  var columns = btnCount <= 3 ? Math.max(1, btnCount) : 2;
  var rows = Math.ceil(btnCount / columns);
  var gapX = 16;
  var gapY = 14;
  var btnH = 64;
  var btnW = Math.min(200, (panelW - 40 - (columns - 1) * gapX) / columns);
  var gridW = columns * btnW + (columns - 1) * gapX;
  var gridH = rows * btnH + (rows - 1) * gapY;
  return {
    columns: columns,
    rows: rows,
    gapX: gapX,
    gapY: gapY,
    btnW: btnW,
    btnH: btnH,
    startX: panelX + (panelW - gridW) / 2,
    startY: panelY + panelH - gridH - 30
  };
}

var Dialog = {
  show: function(opts) {
    clearButtons();

    state.visible = true;
    state.title = opts.title || '';
    state.message = opts.message || '';
    state.buttons = opts.buttons || [];

    // Auto-size panel based on message lines
    var msgLines = state.message ? state.message.split('\n') : [];
    var lineH = 30;
    var msgH = Math.max(80, msgLines.length * lineH + 40);
    var btnRows = state.buttons.length <= 3 ? 1 : Math.ceil(state.buttons.length / 2);
    var panelH = Math.min(900, 100 + msgH + 100 + (btnRows - 1) * 78);

    // Full-screen overlay to block clicks on scene behind
    Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, function () {});

    var panelW = 560;
    var panelX = (Renderer.designWidth - panelW) / 2;
    var panelY = (Renderer.designHeight - panelH) / 2;

    // Store computed dimensions for render
    state._panelW = panelW;
    state._panelH = panelH;
    state._panelX = panelX;
    state._panelY = panelY;

    var layout = getButtonLayout(panelX, panelY, panelW, panelH, state.buttons.length);

    for (var i = 0; i < state.buttons.length; i++) {
      var id = 'dialog_btn_' + i + '_' + Date.now();
      var column = i % layout.columns;
      var row = Math.floor(i / layout.columns);
      var bx = layout.startX + column * (layout.btnW + layout.gapX);
      var by = layout.startY + row * (layout.btnH + layout.gapY);
      state.buttonIds.push(id);
      (function(btnDef, btnId) {
        Input.addTouchRegion(btnId, bx, by, layout.btnW, layout.btnH, function() {
          if (state.visible) {
            Dialog.hide();
            if (btnDef.callback) btnDef.callback();
            else if (btnDef.onClick) btnDef.onClick();
          }
        });
      })(state.buttons[i], id);
    }
  },

  hide: function() {
    clearButtons();
    state.visible = false;
  },

  render: function() {
    if (!state.visible) return;

    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.6)');

    var panelW = state._panelW || 560;
    var panelH = state._panelH || 360;
    var panelX = state._panelX || (Renderer.designWidth - panelW) / 2;
    var panelY = state._panelY || (Renderer.designHeight - panelH) / 2;

    Renderer.drawPanel(panelX, panelY, panelW, panelH, {
      bg: Renderer.COLORS.panelBg,
      border: Renderer.COLORS.panelBorder,
      radius: 6
    });
    Renderer.fillRect(panelX, panelY, 6, panelH, Renderer.COLORS.danger);
    Renderer.fillRect(panelX + 6, panelY + 76, panelW - 6, 1, 'rgba(174,157,111,0.24)');
    Renderer.drawText('FIELD CONSOLE', panelX + 28, panelY + 14, {
      fontSize: 13, color: Renderer.COLORS.amber, bold: true
    });
    Renderer.drawText(state.title, panelX + 28, panelY + 36, {
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: panelW - 56
    });

    // Render message with multiline support
    if (state.message) {
      var msgLines = state.message.split('\n');
      var lineH = 30;
      var startY = panelY + 104;
      for (var i = 0; i < msgLines.length; i++) {
        Renderer.drawText(msgLines[i], panelX + 30, startY + i * lineH, {
          fontSize: 22,
          color: Renderer.COLORS.grayLight,
          align: 'left',
          baseline: 'middle',
          maxWidth: panelW - 60
        });
      }
    }

    var btnCount = state.buttons.length;
    if (btnCount === 0) return;

    var layout = getButtonLayout(panelX, panelY, panelW, panelH, btnCount);

    for (var i = 0; i < state.buttons.length; i++) {
      var btn = state.buttons[i];
      var column = i % layout.columns;
      var row = Math.floor(i / layout.columns);
      var bx = layout.startX + column * (layout.btnW + layout.gapX);
      var by = layout.startY + row * (layout.btnH + layout.gapY);
      var isSecondary = i > 0 || btn.text === '关闭' || btn.text === '取消' || btn.text === '返回';
      var bgColor = btn.color || (isSecondary ? Renderer.COLORS.surfaceRaised : Renderer.COLORS.danger);
      var buttonText = btn.text || '';
      var fontSize = buttonText.length > 10 ? 18 : (buttonText.length > 7 ? 20 : 24);
      Renderer.drawRoundRect(bx, by, layout.btnW, layout.btnH, 5, bgColor,
        isSecondary ? 'rgba(174,157,111,0.34)' : null);
      Renderer.drawText(buttonText, bx + layout.btnW / 2, by + layout.btnH / 2, {
        fontSize: fontSize,
        color: Renderer.COLORS.white,
        align: 'center',
        baseline: 'middle',
        bold: true,
        maxWidth: layout.btnW - 16
      });
    }
  },

  isVisible: function() {
    return state.visible;
  }
};

module.exports = Dialog;
