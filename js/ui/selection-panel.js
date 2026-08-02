var Renderer = require('../core/renderer');
var Input = require('../core/input');

var state = {
  visible: false,
  title: '',
  items: [],
  selectedIds: [],
  multiple: false,
  minSelect: 1,
  maxSelect: 1,
  page: 0,
  pageSize: 8,
  columns: 2,
  cardHeight: 210,
  confirmText: '确认',
  notice: '',
  onConfirm: null,
  onCancel: null,
  regionIds: []
};

var PANEL_X = 24;
var PANEL_Y = 44;
var PANEL_W = 702;
var PANEL_H = 1246;
var CONTENT_Y = 148;
var CONTENT_H = 920;
var CARD_GAP = 16;

function contains(values, value) {
  return values.indexOf(value) !== -1;
}

function clearRegions() {
  for (var i = 0; i < state.regionIds.length; i++) {
    Input.removeTouchRegion(state.regionIds[i]);
  }
  Input.removeTouchRegion('dialog_overlay');
  state.regionIds = [];
}

function addRegion(id, x, y, w, h, callback) {
  state.regionIds.push(id);
  Input.addTouchRegion(id, x, y, w, h, callback);
}

function getPageCount() {
  return Math.max(1, Math.ceil(state.items.length / state.pageSize));
}

function getCardRect(indexOnPage) {
  var column = indexOnPage % state.columns;
  var row = Math.floor(indexOnPage / state.columns);
  var cardW = (PANEL_W - 48 - (state.columns - 1) * CARD_GAP) / state.columns;
  return {
    x: PANEL_X + 24 + column * (cardW + CARD_GAP),
    y: CONTENT_Y + row * (state.cardHeight + CARD_GAP),
    w: cardW,
    h: state.cardHeight
  };
}

function toggleItem(item) {
  if (item.disabled) {
    state.notice = item.disabledReason || '当前不可选择';
    return;
  }
  var index = state.selectedIds.indexOf(item.id);
  if (!state.multiple) {
    state.selectedIds = [item.id];
    state.notice = '';
    return;
  }
  if (index !== -1) {
    state.selectedIds.splice(index, 1);
    state.notice = '';
    return;
  }
  if (state.selectedIds.length >= state.maxSelect) {
    state.notice = '最多选择' + state.maxSelect + '项';
    return;
  }
  state.selectedIds.push(item.id);
  state.notice = '';
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, function () {});

  var start = state.page * state.pageSize;
  var end = Math.min(start + state.pageSize, state.items.length);
  for (var i = start; i < end; i++) {
    var rect = getCardRect(i - start);
    (function (item, itemIndex, cardRect) {
      addRegion('dialog_btn_select_card_' + itemIndex, cardRect.x, cardRect.y, cardRect.w, cardRect.h, function () {
        toggleItem(item);
      });
    })(state.items[i], i, rect);
  }

  var pageCount = getPageCount();
  if (state.page > 0) {
    addRegion('dialog_btn_select_prev', 48, 1188, 72, 64, function () {
      state.page--;
      state.notice = '';
      registerRegions();
    });
  }
  if (state.page < pageCount - 1) {
    addRegion('dialog_btn_select_next', 136, 1188, 72, 64, function () {
      state.page++;
      state.notice = '';
      registerRegions();
    });
  }
  addRegion('dialog_btn_select_cancel', 390, 1188, 140, 64, function () {
    var callback = state.onCancel;
    SelectionPanel.hide();
    if (callback) callback();
  });
  addRegion('dialog_btn_select_confirm', 546, 1188, 156, 64, function () {
    if (state.selectedIds.length < state.minSelect) {
      state.notice = '请至少选择' + state.minSelect + '项';
      return;
    }
    var selected = [];
    for (var i = 0; i < state.items.length; i++) {
      if (contains(state.selectedIds, state.items[i].id)) selected.push(state.items[i]);
    }
    var callback = state.onConfirm;
    SelectionPanel.hide();
    if (callback) callback(selected);
  });
}

function drawButton(x, y, w, h, text, color, enabled) {
  Renderer.drawRoundRect(x, y, w, h, 8, enabled ? color : Renderer.COLORS.grayDark, null);
  Renderer.drawText(text, x + w / 2, y + h / 2, {
    fontSize: 23,
    color: enabled ? Renderer.COLORS.white : Renderer.COLORS.grayMid,
    align: 'center',
    baseline: 'middle',
    bold: true,
    maxWidth: w - 16
  });
}

function drawCard(item, rect) {
  var selected = contains(state.selectedIds, item.id);
  var bg = item.disabled ? 'rgba(24,28,26,0.92)' : (selected ? 'rgba(82,108,79,0.4)' : 'rgba(31,38,35,0.98)');
  var border = item.disabled ? Renderer.COLORS.grayDark : (selected ? Renderer.COLORS.success : 'rgba(174,157,111,0.34)');
  Renderer.drawRoundRect(rect.x, rect.y, rect.w, rect.h, 8, bg, border);
  Renderer.fillRect(rect.x, rect.y, 5, rect.h, selected ? Renderer.COLORS.success : (item.badgeColor || Renderer.COLORS.grayDark));

  if (item.badge) {
    Renderer.drawRoundRect(rect.x + 14, rect.y + 14, 48, 42, 6, item.badgeColor || Renderer.COLORS.grayDark, null);
    Renderer.drawText(item.badge, rect.x + 38, rect.y + 35, {
      fontSize: 18, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true,
      maxWidth: 42
    });
  }

  var titleX = rect.x + (item.badge ? 76 : 16);
  var titleWidth = rect.w - (item.badge ? 126 : 66);
  Renderer.drawText(item.title || '', titleX, rect.y + 18, {
    fontSize: 23, color: item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.white,
    bold: true, maxWidth: titleWidth
  });
  Renderer.drawRoundRect(rect.x + rect.w - 38, rect.y + 18, 22, 22, 3,
    selected ? Renderer.COLORS.success : null, selected ? null : Renderer.COLORS.grayMid);
  if (selected) {
    Renderer.drawLine([
      { x: rect.x + rect.w - 33, y: rect.y + 29 },
      { x: rect.x + rect.w - 28, y: rect.y + 34 },
      { x: rect.x + rect.w - 20, y: rect.y + 24 }
    ], Renderer.COLORS.white, 3);
  }

  if (item.subtitle) {
    Renderer.drawText(item.subtitle, rect.x + 16, rect.y + 62, {
      fontSize: 19, color: item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.amber,
      maxWidth: rect.w - 32
    });
  }
  var lines = item.lines || [];
  var lineY = rect.y + 94;
  var lineHeight = 27;
  var maxLines = Math.floor((rect.h - 105) / lineHeight);
  for (var i = 0; i < Math.min(lines.length, maxLines); i++) {
    Renderer.drawText(lines[i], rect.x + 16, lineY + i * lineHeight, {
      fontSize: 18,
      color: item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.grayLight,
      maxWidth: rect.w - 32
    });
  }
}

var SelectionPanel = {
  show: function (opts) {
    SelectionPanel.hide();
    state.visible = true;
    state.title = opts.title || '选择';
    state.items = opts.items || [];
    state.selectedIds = (opts.selectedIds || []).slice();
    state.multiple = !!opts.multiple;
    state.minSelect = opts.minSelect === undefined ? 1 : opts.minSelect;
    state.maxSelect = opts.maxSelect || (state.multiple ? state.items.length : 1);
    state.page = 0;
    state.columns = opts.columns || 2;
    state.pageSize = opts.pageSize || (state.columns === 1 ? 3 : 8);
    state.cardHeight = opts.cardHeight || (state.columns === 1 ? 250 : 210);
    state.confirmText = opts.confirmText || '确认';
    state.notice = opts.notice || '';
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
    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.72)');
    Renderer.drawPanel(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, {
      bg: 'rgba(20,26,23,0.99)', border: Renderer.COLORS.panelBorder, radius: 6
    });
    Renderer.fillRect(PANEL_X, PANEL_Y, 6, PANEL_H, Renderer.COLORS.danger);
    Renderer.drawText('TACTICAL SELECTION', PANEL_X + 26, PANEL_Y + 16, {
      fontSize: 13, color: Renderer.COLORS.amber, bold: true
    });
    Renderer.drawText(state.title, PANEL_X + 26, PANEL_Y + 40, {
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: 480
    });
    var maxText = state.multiple ? '/' + state.maxSelect : '';
    Renderer.drawText('已选 ' + state.selectedIds.length + maxText, PANEL_X + PANEL_W - 28, PANEL_Y + 32, {
      fontSize: 20, color: Renderer.COLORS.grayLight, align: 'right'
    });

    if (state.items.length === 0) {
      Renderer.drawText('没有符合条件的选项', Renderer.designWidth / 2, 560, {
        fontSize: 24, color: Renderer.COLORS.grayMid, align: 'center'
      });
    } else {
      var start = state.page * state.pageSize;
      var end = Math.min(start + state.pageSize, state.items.length);
      for (var i = start; i < end; i++) drawCard(state.items[i], getCardRect(i - start));
    }

    var pageCount = getPageCount();
    if (state.page > 0) drawButton(48, 1188, 72, 64, '‹', Renderer.COLORS.panelBg, true);
    if (state.page < pageCount - 1) drawButton(136, 1188, 72, 64, '›', Renderer.COLORS.panelBg, true);
    if (pageCount > 1) {
      Renderer.drawText((state.page + 1) + '/' + pageCount, 250, 1220, {
        fontSize: 20, color: Renderer.COLORS.grayLight, align: 'center', baseline: 'middle'
      });
    }
    if (state.notice) {
      Renderer.drawText(state.notice, PANEL_X + 26, 1138, {
        fontSize: 19, color: Renderer.COLORS.amber, maxWidth: 330
      });
    }
    drawButton(390, 1188, 140, 64, '取消', Renderer.COLORS.surfaceRaised, true);
    drawButton(546, 1188, 156, 64, state.confirmText, Renderer.COLORS.danger, true);
  },

  isVisible: function () {
    return state.visible;
  }
};

module.exports = SelectionPanel;
