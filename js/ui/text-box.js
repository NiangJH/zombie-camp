var Renderer = require('../core/renderer');
var Input = require('../core/input');

var CHARS_PER_SEC = 30;

var TextBox = {
  create: function(opts) {
    var x = opts.x || 50;
    var y = opts.y || 900;
    var w = opts.w || 650;
    var h = opts.h || 300;
    var onComplete = opts.onComplete || null;

    var lines = [];
    var currentLine = 0;
    var currentChar = 0;
    var charTimer = 0;
    var complete = false;
    var visible = false;
    var tapId = 'textbox_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);

    var lineHeight = 31;
    var padding = 24;
    var fontSize = 20;

    Input.addTouchRegion(tapId, x, y, w, h, function() {
      if (!visible) return;
      if (complete) {
        if (onComplete) onComplete();
      } else {
        tb.skip();
      }
    });

    var tb = {
      setText: function(newLines) {
        lines = newLines || [];
        currentLine = 0;
        currentChar = 0;
        charTimer = 0;
        complete = false;
        visible = true;
      },

      update: function(dt) {
        if (!visible || complete || lines.length === 0) return;

        charTimer += dt;
        var charsToAdd = Math.floor(charTimer * CHARS_PER_SEC);
        if (charsToAdd > 0) {
          charTimer -= charsToAdd / CHARS_PER_SEC;
          currentChar += charsToAdd;

          while (currentLine < lines.length && currentChar >= lines[currentLine].length) {
            currentChar -= lines[currentLine].length;
            currentLine++;
          }

          if (currentLine >= lines.length) {
            currentLine = lines.length - 1;
            currentChar = lines[currentLine].length;
            complete = true;
          }
        }
      },

      render: function() {
        if (!visible || lines.length === 0) return;

        Renderer.drawRoundRect(x, y, w, h, 6, 'rgba(20,26,23,0.98)', Renderer.COLORS.panelBorder);
        Renderer.fillRect(x, y, 6, h, Renderer.COLORS.danger);

        var textX = x + padding;
        var textY = y + padding + fontSize;
        var maxWidth = w - padding * 2;

        var endLine = complete ? lines.length - 1 : currentLine;
        var maxVisibleLines = Math.max(1, Math.floor((h - padding * 2 - 44) / lineHeight));
        var startLine = Math.max(0, endLine - maxVisibleLines + 1);
        for (var i = startLine; i <= endLine && i < lines.length; i++) {
          var displayText;
          if (i < currentLine || complete) {
            displayText = lines[i];
          } else {
            displayText = lines[i].substring(0, currentChar);
          }

          var textColor = (i % 2 === 0) ? Renderer.COLORS.grayLight : Renderer.COLORS.amber;

          Renderer.drawText(displayText, textX, textY + (i - startLine) * lineHeight, {
            fontSize: fontSize,
            color: textColor,
            align: 'left',
            baseline: 'alphabetic',
            maxWidth: maxWidth
          });
        }

        if (!complete) {
          var blinkOn = (Date.now() % 800) < 400;
          if (blinkOn) {
            var cursorLine = currentLine;
            var partialText = lines[cursorLine].substring(0, currentChar);
            Renderer.drawText('▌', textX + partialText.length * fontSize * 0.55, textY + (cursorLine - startLine) * lineHeight, {
              fontSize: fontSize,
              color: Renderer.COLORS.amber,
              align: 'left',
              baseline: 'alphabetic'
            });
          }
        } else {
          var tapHint = (Date.now() % 1200) < 800;
          if (tapHint) {
            Renderer.drawText('▼ 点击继续', x + w - padding, y + h - 12, {
              fontSize: 18,
              color: Renderer.COLORS.grayMid,
              align: 'right',
              baseline: 'bottom'
            });
          }
        }
      },

      skip: function() {
        if (lines.length === 0) return;
        currentLine = lines.length - 1;
        currentChar = lines[currentLine].length;
        complete = true;
      },

      isComplete: function() {
        return complete;
      },

      isVisible: function() {
        return visible;
      },

      hide: function() {
        visible = false;
      },

      destroy: function() {
        Input.removeTouchRegion(tapId);
        visible = false;
        lines = [];
      }
    };

    return tb;
  }
};

module.exports = TextBox;
