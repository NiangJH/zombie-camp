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
    var lineSources = [];
    var currentLine = 0;
    var currentChar = 0;
    var charTimer = 0;
    var complete = false;
    var visible = false;
    var tapId = 'textbox_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    var scrollOffset = 0;
    var dragStartY = 0;
    var dragStartOffset = 0;
    var tapStartedComplete = false;

    var lineHeight = 31;
    var padding = 24;
    var fontSize = 20;

    function getViewportHeight() {
      return Math.max(lineHeight, h - padding * 2 - 44);
    }

    function getMaxScroll() {
      return Math.max(0, lines.length * lineHeight - getViewportHeight());
    }

    function clampScroll(value) {
      return Math.max(0, Math.min(getMaxScroll(), value));
    }

    Input.addDragRegion(tapId, x, y, w, h, function(posX, posY, phase) {
      if (!visible) return;
      if (phase === 'start') {
        tapStartedComplete = complete;
        if (!complete) tb.skip();
        dragStartY = posY;
        dragStartOffset = scrollOffset;
      } else if (phase === 'move') {
        scrollOffset = clampScroll(dragStartOffset + dragStartY - posY);
      } else if (phase === 'end') {
        scrollOffset = clampScroll(dragStartOffset + dragStartY - posY);
        if (Math.abs(posY - dragStartY) <= 10 && tapStartedComplete && onComplete) onComplete();
      }
    });

    var tb = {
      setText: function(newLines) {
        lines = [];
        lineSources = [];
        var sourceLines = newLines || [];
        var maxWidth = w - padding * 2;
        for (var i = 0; i < sourceLines.length; i++) {
          var wrapped = Renderer.wrapText(sourceLines[i], maxWidth, { fontSize: fontSize });
          for (var j = 0; j < wrapped.length; j++) {
            lines.push(wrapped[j]);
            lineSources.push(i);
          }
        }
        currentLine = 0;
        currentChar = 0;
        charTimer = 0;
        complete = false;
        visible = true;
        scrollOffset = 0;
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
          scrollOffset = clampScroll((currentLine + 1) * lineHeight - getViewportHeight());
        }
      },

      render: function() {
        if (!visible || lines.length === 0) return;

        Renderer.drawRoundRect(x, y, w, h, 6, 'rgba(20,26,23,0.98)', Renderer.COLORS.panelBorder);
        Renderer.fillRect(x, y, 6, h, Renderer.COLORS.danger);

        var textX = x + padding;
        var textY = y + padding + fontSize;
        var endLine = complete ? lines.length - 1 : currentLine;
        var viewportHeight = getViewportHeight();
        var startLine = Math.floor(scrollOffset / lineHeight);
        var lineOffset = scrollOffset % lineHeight;
        var ctx = Renderer.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.rect(Renderer.s(textX), Renderer.s(y + padding), Renderer.s(w - padding * 2), Renderer.s(viewportHeight));
        ctx.clip();
        for (var i = startLine; i <= endLine && i < lines.length; i++) {
          var displayText;
          if (i < currentLine || complete) {
            displayText = lines[i];
          } else {
            displayText = lines[i].substring(0, currentChar);
          }

          var textColor = ((lineSources[i] || 0) % 2 === 0) ? Renderer.COLORS.grayLight : Renderer.COLORS.amber;

          Renderer.drawText(displayText, textX, textY - lineOffset + (i - startLine) * lineHeight, {
            fontSize: fontSize,
            color: textColor,
            align: 'left',
            baseline: 'alphabetic'
          });
        }

        if (!complete) {
          var blinkOn = (Date.now() % 800) < 400;
          if (blinkOn) {
            var cursorLine = currentLine;
            var partialText = lines[cursorLine].substring(0, currentChar);
            Renderer.drawText('▌', textX + Renderer.measureText(partialText, { fontSize: fontSize }), textY - lineOffset + (cursorLine - startLine) * lineHeight, {
              fontSize: fontSize,
              color: Renderer.COLORS.amber,
              align: 'left',
              baseline: 'alphabetic'
            });
          }
        }
        ctx.restore();

        if (complete) {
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
        var maxScroll = getMaxScroll();
        if (maxScroll > 0) {
          var trackHeight = viewportHeight;
          var thumbHeight = Math.max(58, trackHeight * viewportHeight / (lines.length * lineHeight));
          var thumbY = y + padding + scrollOffset / maxScroll * (trackHeight - thumbHeight);
          Renderer.drawRoundRect(x + w - 10, thumbY, 4, thumbHeight, 2, Renderer.COLORS.amber, null);
        }
      },

      skip: function() {
        if (lines.length === 0) return;
        currentLine = lines.length - 1;
        currentChar = lines[currentLine].length;
        complete = true;
        scrollOffset = 0;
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
