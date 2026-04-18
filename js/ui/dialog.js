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
    var panelH = Math.min(800, 100 + msgH + 100); // title + message + buttons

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

    var btnCount = state.buttons.length;
    var btnW = btnCount > 0 ? Math.min(200, (panelW - 40 - (btnCount - 1) * 20) / btnCount) : 0;
    var btnH = 70;
    var btnY = panelY + panelH - btnH - 30;
    var totalBtnW = btnCount * btnW + (btnCount - 1) * 20;
    var btnStartX = panelX + (panelW - totalBtnW) / 2;

    for (var i = 0; i < state.buttons.length; i++) {
      var id = 'dialog_btn_' + i + '_' + Date.now();
      var bx = btnStartX + i * (btnW + 20);
      state.buttonIds.push(id);
      (function(btnDef, btnId) {
        Input.addTouchRegion(btnId, bx, btnY, btnW, btnH, function() {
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
      radius: 12,
      title: state.title,
      titleSize: 30,
      titleColor: Renderer.COLORS.white
    });

    // Render message with multiline support
    if (state.message) {
      var msgLines = state.message.split('\n');
      var lineH = 30;
      var startY = panelY + 100;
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

    var btnW = Math.min(200, (panelW - 40 - (btnCount - 1) * 20) / btnCount);
    var btnH = 70;
    var btnY = panelY + panelH - btnH - 30;
    var totalBtnW = btnCount * btnW + (btnCount - 1) * 20;
    var btnStartX = panelX + (panelW - totalBtnW) / 2;

    for (var i = 0; i < state.buttons.length; i++) {
      var btn = state.buttons[i];
      var bx = btnStartX + i * (btnW + 20);
      var bgColor = btn.color || Renderer.COLORS.bloodRed;
      Renderer.drawRoundRect(bx, btnY, btnW, btnH, 8, bgColor, null);
      Renderer.drawText(btn.text || '', bx + btnW / 2, btnY + btnH / 2, {
        fontSize: 24,
        color: Renderer.COLORS.white,
        align: 'center',
        baseline: 'middle',
        bold: true
      });
    }
  },

  isVisible: function() {
    return state.visible;
  }
};

module.exports = Dialog;
