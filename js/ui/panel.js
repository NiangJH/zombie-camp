var Renderer = require('../core/renderer');
var Input = require('../core/input');

var Panel = {
  create: function(opts) {
    var x = opts.x || 0;
    var y = opts.y || 0;
    var w = opts.w || 600;
    var h = opts.h || 800;
    var title = opts.title || '';
    var radius = opts.radius !== undefined ? opts.radius : 12;
    var onClose = opts.onClose || null;
    var visible = true;
    var contentFn = null;
    var closeId = 'panel_close_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);

    var closeBtnSize = 60;
    var closeBtnX = x + w - closeBtnSize - 10;
    var closeBtnY = y + 10;
    var titleBarHeight = 60;

    if (onClose) {
      Input.addTouchRegion(closeId, closeBtnX, closeBtnY, closeBtnSize, closeBtnSize, function() {
        if (visible && onClose) {
          onClose();
        }
      });
    }

    var panel = {
      render: function() {
        if (!visible) return;

        Renderer.drawPanel(x, y, w, h, {
          bg: Renderer.COLORS.panelBg,
          border: Renderer.COLORS.panelBorder,
          radius: radius,
          title: title,
          titleSize: 32,
          titleColor: Renderer.COLORS.white
        });

        if (onClose) {
          Renderer.drawText('✕', closeBtnX + closeBtnSize / 2, closeBtnY + closeBtnSize / 2, {
            fontSize: 28,
            color: Renderer.COLORS.bloodRed,
            align: 'center',
            baseline: 'middle',
            bold: true
          });
        }

        if (contentFn) {
          var contentY = y + titleBarHeight + 10;
          var contentH = h - titleBarHeight - 20;
          contentFn(x + 20, contentY, w - 40, contentH);
        }
      },

      addContent: function(renderFn) {
        contentFn = renderFn;
      },

      show: function() {
        visible = true;
        if (onClose) {
          Input.addTouchRegion(closeId, closeBtnX, closeBtnY, closeBtnSize, closeBtnSize, function() {
            if (visible && onClose) {
              onClose();
            }
          });
        }
      },

      hide: function() {
        visible = false;
        if (onClose) {
          Input.removeTouchRegion(closeId);
        }
      },

      isVisible: function() {
        return visible;
      },

      destroy: function() {
        if (onClose) {
          Input.removeTouchRegion(closeId);
        }
        contentFn = null;
      }
    };

    return panel;
  }
};

module.exports = Panel;
