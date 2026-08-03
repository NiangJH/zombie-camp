var Renderer = require('../core/renderer');
var Input = require('../core/input');

var List = {
  create: function(opts) {
    var x = opts.x || 0;
    var y = opts.y || 0;
    var w = opts.w || 600;
    var h = opts.h || 800;
    var itemHeight = opts.itemHeight || 100;
    var renderItem = opts.renderItem || function() {};
    var onItemTap = opts.onItemTap || null;

    var items = [];
    var scrollY = 0;
    var scrollTarget = 0;
    var touchStartY = 0;
    var touchStartScroll = 0;
    var isDragging = false;
    var velocity = 0;
    var lastTouchY = 0;
    var lastTouchTime = 0;

    var dragId = 'list_drag_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    var tapId = 'list_tap_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);

    var dragThreshold = 8;
    var wasDrag = false;

    Input.addDragRegion(dragId, x, y, w, h, function(touchX, touchY, phase) {
      if (phase === 'start') {
        touchStartY = touchY;
        touchStartScroll = scrollY;
        isDragging = true;
        wasDrag = false;
        velocity = 0;
        lastTouchY = touchY;
        lastTouchTime = Date.now();
      } else if (phase === 'move' && isDragging) {
        var dy = touchY - touchStartY;
        if (Math.abs(dy) > dragThreshold) {
          wasDrag = true;
        }
        scrollY = touchStartScroll - dy;
        scrollY = clampScroll(scrollY);

        var now = Date.now();
        var elapsed = now - lastTouchTime;
        if (elapsed > 0) {
          velocity = (lastTouchY - touchY) / (elapsed / 1000);
        }
        lastTouchY = touchY;
        lastTouchTime = now;
      } else if (phase === 'end') {
        isDragging = false;
        if (!wasDrag && onItemTap) {
          var localY = touchY - y + scrollY;
          var index = Math.floor(localY / itemHeight);
          if (index >= 0 && index < items.length) {
            onItemTap(items[index], index);
          }
        }
        scrollTarget = scrollY;
      }
    });

    function clampScroll(val) {
      var maxScroll = Math.max(0, items.length * itemHeight - h);
      if (val < 0) return 0;
      if (val > maxScroll) return maxScroll;
      return val;
    }

    var list = {
      setItems: function(newItems) {
        items = newItems || [];
        scrollY = 0;
        scrollTarget = 0;
        velocity = 0;
      },

      update: function(dt) {
        if (!isDragging && Math.abs(velocity) > 1) {
          scrollY += velocity * dt;
          velocity *= 0.92;
          scrollY = clampScroll(scrollY);
          if (Math.abs(velocity) < 1) velocity = 0;
        }
      },

      render: function() {
        Renderer.drawRoundRect(x, y, w, h, 4, 'rgba(0,0,0,0.3)', null);

        var ctx = Renderer.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.rect(Renderer.s(x), Renderer.s(y), Renderer.s(w), Renderer.s(h));
        ctx.clip();

        var startIdx = Math.floor(scrollY / itemHeight);
        var endIdx = Math.min(items.length - 1, Math.ceil((scrollY + h) / itemHeight));

        for (var i = startIdx; i <= endIdx; i++) {
          var itemY = y + i * itemHeight - scrollY;
          if (itemY + itemHeight < y || itemY > y + h) continue;
          renderItem(items[i], i, x, itemY, w, itemHeight);
        }

        ctx.restore();

        if (items.length * itemHeight > h) {
          var totalHeight = items.length * itemHeight;
          var barHeight = Math.max(30, (h / totalHeight) * h);
          var barY = y + (scrollY / totalHeight) * h;
          Renderer.fillRect(x + w - 4, barY, 4, barHeight, 'rgba(255,255,255,0.3)');
        }
      },

      getScrollY: function() {
        return scrollY;
      },

      scrollTo: function(val) {
        scrollY = clampScroll(val);
        velocity = 0;
      },

      destroy: function() {
        Input.removeTouchRegion(dragId);
        items = [];
      }
    };

    return list;
  }
};

module.exports = List;
