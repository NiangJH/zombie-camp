var Renderer = require('../core/renderer');
var Input = require('../core/input');
var AvatarLoader = require('../core/avatar-loader');
var List = require('./list');

var state = {
  visible: false,
  title: '',
  items: [],
  selectedIds: [],
  multiple: false,
  minSelect: 1,
  maxSelect: 1,
  cardHeight: 210,
  showAvatar: false,
  confirmText: '确认',
  notice: '',
  noticeItemId: null,
  noticeTone: 'info',
  onConfirm: null,
  onCancel: null,
  regionIds: [],
  list: null
};

var PANEL_X = 24;
var PANEL_Y = 44;
var PANEL_W = 702;
var PANEL_H = 1246;
var CONTENT_Y = 148;
var CONTENT_H = 924;
var CONTENT_X = PANEL_X + 24;
var CONTENT_W = PANEL_W - 48;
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

function toggleItem(item) {
  if (item.disabled) {
    state.notice = item.disabledReason || '当前不可选择';
    state.noticeItemId = item.id;
    state.noticeTone = 'danger';
    return;
  }
  var index = state.selectedIds.indexOf(item.id);
  if (!state.multiple) {
    state.selectedIds = [item.id];
    state.notice = '';
    state.noticeItemId = null;
    return;
  }
  if (index !== -1) {
    state.selectedIds.splice(index, 1);
    state.notice = '';
    state.noticeItemId = null;
    return;
  }
  if (state.selectedIds.length >= state.maxSelect) {
    state.notice = '最多选择' + state.maxSelect + '项';
    state.noticeItemId = item.id;
    state.noticeTone = 'danger';
    return;
  }
  state.selectedIds.push(item.id);
  state.notice = '';
  state.noticeItemId = null;
}

function cancelSelection() {
  var callback = state.onCancel;
  SelectionPanel.hide();
  if (callback) callback();
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, cancelSelection);
  addRegion('dialog_btn_select_close', PANEL_X + PANEL_W - 74, PANEL_Y + 14, 56, 56, cancelSelection);
  addRegion('dialog_btn_select_cancel', 390, 1188, 140, 64, function () {
    cancelSelection();
  });
  addRegion('dialog_btn_select_confirm', 546, 1188, 156, 64, function () {
    if (state.selectedIds.length < state.minSelect) {
      state.notice = '请至少选择' + state.minSelect + '项';
      state.noticeItemId = null;
      state.noticeTone = 'danger';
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
  // Register the panel blocker last so actionable controls receive taps first.
  addRegion('dialog_btn_select_panel', PANEL_X, PANEL_Y, PANEL_W, PANEL_H, function () {});
}

function drawImageCover(image, x, y, w, h, radius) {
  if (!image || !image.width || !image.height || !Renderer.ctx) return false;
  var sourceRatio = image.width / image.height;
  var targetRatio = w / h;
  var sx = 0;
  var sy = 0;
  var sw = image.width;
  var sh = image.height;
  if (sourceRatio > targetRatio) {
    sw = image.height * targetRatio;
    sx = (image.width - sw) / 2;
  } else {
    sh = image.width / targetRatio;
    sy = (image.height - sh) / 2;
  }

  var ctx = Renderer.ctx;
  var dx = Renderer.s(x);
  var dy = Renderer.s(y);
  var dw = Renderer.s(w);
  var dh = Renderer.s(h);
  var dr = Renderer.s(radius || 0);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dx + dr, dy);
  ctx.lineTo(dx + dw - dr, dy);
  ctx.arcTo(dx + dw, dy, dx + dw, dy + dr, dr);
  ctx.lineTo(dx + dw, dy + dh - dr);
  ctx.arcTo(dx + dw, dy + dh, dx + dw - dr, dy + dh, dr);
  ctx.lineTo(dx + dr, dy + dh);
  ctx.arcTo(dx, dy + dh, dx, dy + dh - dr, dr);
  ctx.lineTo(dx, dy + dr);
  ctx.arcTo(dx, dy, dx + dr, dy, dr);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
  return true;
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

function measureText(text, fontSize, bold) {
  if (!Renderer.ctx || !text) return 0;
  var ctx = Renderer.ctx;
  ctx.save();
  ctx.font = (bold ? 'bold ' : '') + Renderer.s(fontSize) + 'px sans-serif';
  var width = ctx.measureText(text).width / Renderer.scale;
  ctx.restore();
  return width;
}

function drawCard(item, rect) {
  var selected = contains(state.selectedIds, item.id);
  var alerted = state.noticeItemId === item.id;
  var warning = !!item.warning;
  var bg = item.disabled
    ? (alerted ? 'rgba(92,37,31,0.94)' : 'rgba(34,30,27,0.96)')
    : (selected ? 'rgba(82,108,79,0.4)' : 'rgba(31,38,35,0.98)');
  var border = item.disabled
    ? (alerted || warning ? Renderer.COLORS.danger : Renderer.COLORS.grayDark)
    : (selected ? Renderer.COLORS.success : 'rgba(174,157,111,0.34)');
  Renderer.drawRoundRect(rect.x, rect.y, rect.w, rect.h, 8, bg, border);
  Renderer.fillRect(rect.x, rect.y, 5, rect.h,
    selected ? Renderer.COLORS.success : (warning ? Renderer.COLORS.danger : (item.badgeColor || Renderer.COLORS.grayDark)));

  var contentX = rect.x + 16;
  var contentW = rect.w - 32;
  if (state.showAvatar && item.avatarId) {
    var avatarW = 138;
    var avatarH = rect.h - 24;
    var avatarX = rect.x + 14;
    var avatarY = rect.y + 12;
    var avatar = AvatarLoader.load(item.avatarId);
    if (!drawImageCover(avatar, avatarX, avatarY, avatarW, avatarH, 6)) {
      Renderer.drawRoundRect(avatarX, avatarY, avatarW, avatarH, 6, Renderer.COLORS.bgDeep, item.badgeColor || Renderer.COLORS.grayDark);
    }
    contentX = avatarX + avatarW + 18;
    contentW = rect.x + rect.w - contentX - 16;
  }

  if (item.badge) {
    Renderer.drawRoundRect(rect.x + rect.w - 92, rect.y + 14, 44, 34, 5, item.badgeColor || Renderer.COLORS.grayDark, null);
    Renderer.drawText(item.badge, rect.x + rect.w - 70, rect.y + 31, {
      fontSize: 18, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true,
      maxWidth: 38
    });
  }

  var accessoryWidth = item.titleAccessory ? measureText(item.titleAccessory, 19, true) + 12 : 0;
  var titleWidth = contentW - (item.badge ? 98 : 46) - accessoryWidth;
  Renderer.drawText(item.title || '', contentX, rect.y + 18, {
    fontSize: 23, color: item.disabled && !alerted ? Renderer.COLORS.grayLight : Renderer.COLORS.white,
    bold: true, maxWidth: titleWidth
  });
  if (item.titleAccessory) {
    var naturalTitleWidth = Math.min(titleWidth, measureText(item.title || '', 23, true));
    Renderer.drawText(item.titleAccessory, contentX + naturalTitleWidth + 10, rect.y + 21, {
      fontSize: 19,
      color: item.titleAccessoryColor || Renderer.COLORS.amber,
      bold: true,
      maxWidth: accessoryWidth
    });
  }
  Renderer.drawRoundRect(rect.x + rect.w - 38, rect.y + 18, 22, 22, 3,
    selected ? Renderer.COLORS.success : null,
    selected ? null : (warning ? Renderer.COLORS.danger : Renderer.COLORS.grayMid));
  if (selected) {
    Renderer.drawLine([
      { x: rect.x + rect.w - 33, y: rect.y + 29 },
      { x: rect.x + rect.w - 28, y: rect.y + 34 },
      { x: rect.x + rect.w - 20, y: rect.y + 24 }
    ], Renderer.COLORS.white, 3);
  } else if (warning) {
    Renderer.drawText('!', rect.x + rect.w - 27, rect.y + 29, {
      fontSize: 18, color: Renderer.COLORS.danger, align: 'center', baseline: 'middle', bold: true
    });
  }

  if (item.subtitle) {
    Renderer.drawText(item.subtitle, contentX, rect.y + 57, {
      fontSize: 19, color: warning ? Renderer.COLORS.danger : (item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.amber),
      bold: warning, maxWidth: contentW
    });
  }
  var lines = item.lines || [];
  var lineY = rect.y + 91;
  var lineHeight = 30;
  var maxLines = Math.floor((rect.h - 102) / lineHeight);
  for (var i = 0; i < Math.min(lines.length, maxLines); i++) {
    Renderer.drawText(lines[i], contentX, lineY + i * lineHeight, {
      fontSize: 18,
      color: item.disabled ? Renderer.COLORS.grayMid : Renderer.COLORS.grayLight,
      maxWidth: contentW
    });
  }
}

function createScrollList() {
  if (state.list) state.list.destroy();
  state.list = List.create({
    x: CONTENT_X,
    y: CONTENT_Y,
    w: CONTENT_W,
    h: CONTENT_H,
    itemHeight: state.cardHeight + CARD_GAP,
    renderItem: function (item, index, x, y, w) {
      drawCard(item, { x: x, y: y + 2, w: w - 10, h: state.cardHeight });
    },
    onItemTap: function (item) {
      toggleItem(item);
    }
  });
  state.list.setItems(state.items);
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
    state.showAvatar = opts.showAvatar === undefined
      ? state.items.some(function (item) { return !!item.avatarId; })
      : !!opts.showAvatar;
    state.cardHeight = opts.cardHeight || (state.showAvatar ? 238 : 210);
    state.confirmText = opts.confirmText || '确认';
    state.notice = opts.notice || '';
    state.noticeItemId = null;
    state.noticeTone = opts.noticeTone || 'info';
    state.onConfirm = opts.onConfirm || null;
    state.onCancel = opts.onCancel || null;
    registerRegions();
    createScrollList();
  },

  hide: function () {
    if (state.list) state.list.destroy();
    state.list = null;
    clearRegions();
    state.visible = false;
  },

  update: function (dt) {
    if (state.visible && state.list) state.list.update(dt || 0);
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
      fontSize: 28, color: Renderer.COLORS.white, bold: true, maxWidth: 430
    });
    var maxText = state.multiple ? '/' + state.maxSelect : '';
    Renderer.drawText('已选 ' + state.selectedIds.length + maxText, PANEL_X + PANEL_W - 98, PANEL_Y + 53, {
      fontSize: 20, color: Renderer.COLORS.grayLight, align: 'right'
    });
    var closeX = PANEL_X + PANEL_W - 74;
    var closeY = PANEL_Y + 14;
    Renderer.drawRoundRect(closeX, closeY, 56, 56, 6, Renderer.COLORS.surfaceRaised, 'rgba(174,157,111,0.34)');
    Renderer.drawLine([{ x: closeX + 17, y: closeY + 17 }, { x: closeX + 39, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);
    Renderer.drawLine([{ x: closeX + 39, y: closeY + 17 }, { x: closeX + 17, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);

    if (state.items.length === 0) {
      Renderer.drawText('没有符合条件的选项', Renderer.designWidth / 2, 560, {
        fontSize: 24, color: Renderer.COLORS.grayMid, align: 'center'
      });
    } else {
      state.list.render();
    }

    if (state.notice) {
      var noticeDanger = state.noticeTone === 'danger';
      var noticeX = PANEL_X + 24;
      var noticeY = 1092;
      var noticeW = PANEL_W - 48;
      Renderer.drawRoundRect(noticeX, noticeY, noticeW, 72, 6,
        noticeDanger ? 'rgba(116,43,34,0.96)' : 'rgba(75,67,42,0.96)',
        noticeDanger ? Renderer.COLORS.danger : Renderer.COLORS.amber);
      Renderer.fillRect(noticeX, noticeY, 6, 72, noticeDanger ? Renderer.COLORS.danger : Renderer.COLORS.amber);
      Renderer.drawText(noticeDanger ? '!' : 'i', noticeX + 30, noticeY + 36, {
        fontSize: 26, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
      Renderer.drawText(state.notice, noticeX + 54, noticeY + 23, {
        fontSize: 19, color: Renderer.COLORS.white, bold: noticeDanger, maxWidth: noticeW - 72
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
