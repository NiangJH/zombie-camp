var Renderer = require('../core/renderer');
var Input = require('../core/input');

var Button = {
  create: function(opts) {
    var id = opts.id || ('btn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6));
    var x = opts.x || 0;
    var y = opts.y || 0;
    var w = opts.w || 200;
    var h = opts.h || 80;
    var text = opts.text || '';
    var fontSize = opts.fontSize || 28;
    var color = opts.color || Renderer.COLORS.white;
    var bgColor = opts.bgColor || Renderer.COLORS.bloodRed;
    var borderColor = opts.borderColor || null;
    var radius = opts.radius !== undefined ? opts.radius : 8;
    var onClick = opts.onClick || null;
    var enabled = true;
    var pressed = false;

    function handleTap() {
      if (enabled && onClick) {
        onClick();
      }
    }

    Input.addTouchRegion(id, x, y, w, h, handleTap);

    var btn = {
      render: function() {
        var bg = enabled ? bgColor : Renderer.COLORS.grayDark;
        var txtColor = enabled ? color : Renderer.COLORS.grayMid;
        var border = borderColor || null;
        Renderer.drawRoundRect(x, y, w, h, radius, bg, border);
        Renderer.drawText(text, x + w / 2, y + h / 2, {
          fontSize: fontSize,
          color: txtColor,
          align: 'center',
          baseline: 'middle',
          bold: true
        });
      },

      enable: function() {
        enabled = true;
      },

      disable: function() {
        enabled = false;
      },

      isEnabled: function() {
        return enabled;
      },

      setText: function(t) {
        text = t;
      },

      setPosition: function(nx, ny) {
        x = nx;
        y = ny;
        Input.removeTouchRegion(id);
        Input.addTouchRegion(id, x, y, w, h, handleTap);
      },

      destroy: function() {
        Input.removeTouchRegion(id);
      }
    };

    return btn;
  }
};

module.exports = Button;
