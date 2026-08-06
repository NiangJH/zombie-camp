var Renderer = require('../core/renderer');
var Input = require('../core/input');
var AvatarLoader = require('../core/avatar-loader');
var List = require('./list');

var state = {
  visible: false,
  title: '',
  allItems: [],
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
  filterable: false,
  filterState: null,
  filterOptions: null,
  activeFilterKey: null,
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
var FILTER_Y = 126;
var FILTER_H = 62;
var FILTER_GAP = 8;
var FILTER_W = (CONTENT_W - FILTER_GAP * 3) / 4;
var FILTERED_CONTENT_Y = 202;
var FILTERED_CONTENT_H = 870;

var FILTER_LABELS = {
  sort: '排序',
  rarity: '稀有度',
  specialty: '专精',
  status: '状态'
};

function getContentY() {
  return state.filterable ? FILTERED_CONTENT_Y : CONTENT_Y;
}

function getContentH() {
  return state.filterable ? FILTERED_CONTENT_H : CONTENT_H;
}

function addUniqueOption(options, value, label) {
  for (var i = 0; i < options.length; i++) {
    if (options[i].value === value) return;
  }
  options.push({ value: value, label: label });
}

function buildFilterOptions(items) {
  var options = {
    sort: [
      { value: 'default', label: '默认顺序' },
      { value: 'power_desc', label: '战力从高到低' },
      { value: 'star_desc', label: '星级从高到低' }
    ],
    rarity: [{ value: 'all', label: '全部稀有度' }],
    specialty: [{ value: 'all', label: '全部专精' }],
    status: [{ value: 'all', label: '全部状态' }]
  };
  for (var i = 0; i < items.length; i++) {
    var data = items[i].filterData;
    if (!data) continue;
    addUniqueOption(options.rarity, data.rarity || 'N', data.rarity || 'N');
    addUniqueOption(options.specialty, data.specialty || 'none', data.specialtyLabel || data.specialty || '无专精');
    addUniqueOption(options.status, data.status || 'idle', data.statusLabel || data.status || '空闲');
  }
  var rarityOrder = { N: 1, R: 2, SR: 3, SSR: 4 };
  options.rarity = [options.rarity[0]].concat(options.rarity.slice(1).sort(function (first, second) {
    return (rarityOrder[first.value] || 99) - (rarityOrder[second.value] || 99);
  }));
  options.specialty = [options.specialty[0]].concat(options.specialty.slice(1).sort(function (first, second) {
    return first.label.localeCompare(second.label);
  }));
  return options;
}

function getFilterOption(key, value) {
  var options = state.filterOptions && state.filterOptions[key] || [];
  for (var i = 0; i < options.length; i++) {
    if (options[i].value === value) return options[i];
  }
  return options[0] || { value: value, label: String(value || '') };
}

function applyFilters() {
  if (!state.filterable) {
    state.items = state.allItems.slice();
    return;
  }
  var filters = state.filterState;
  state.items = state.allItems.filter(function (item) {
    var data = item.filterData || {};
    if (filters.rarity !== 'all' && data.rarity !== filters.rarity) return false;
    if (filters.specialty !== 'all' && data.specialty !== filters.specialty) return false;
    if (filters.status !== 'all' && data.status !== filters.status) return false;
    return true;
  });
  if (filters.sort === 'default') return;
  var sortKey = filters.sort === 'star_desc' ? 'star' : 'power';
  state.items.sort(function (first, second) {
    var firstValue = first.filterData && first.filterData[sortKey] || 0;
    var secondValue = second.filterData && second.filterData[sortKey] || 0;
    if (firstValue !== secondValue) return secondValue - firstValue;
    return String(first.title || '').localeCompare(String(second.title || ''));
  });
}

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
    for (var i = 0; i < state.allItems.length; i++) {
      if (contains(state.selectedIds, state.allItems[i].id)) selected.push(state.allItems[i]);
    }
    var callback = state.onConfirm;
    SelectionPanel.hide();
    if (callback) callback(selected);
  });
  if (state.filterable) {
    var filterKeys = ['sort', 'rarity', 'specialty', 'status'];
    function addFilterButton(key, index) {
      addRegion('dialog_btn_select_filter_' + key,
        CONTENT_X + index * (FILTER_W + FILTER_GAP), FILTER_Y, FILTER_W, FILTER_H, function () {
          state.activeFilterKey = state.activeFilterKey === key ? null : key;
          if (state.list) state.list.destroy();
          state.list = null;
          registerRegions();
          if (!state.activeFilterKey) createScrollList();
        });
    }
    for (var f = 0; f < filterKeys.length; f++) addFilterButton(filterKeys[f], f);
    if (state.activeFilterKey) {
      var activeOptions = state.filterOptions[state.activeFilterKey] || [];
      var popup = getFilterPopupRect(activeOptions.length);
      function addFilterOption(option, optionIndex) {
        addRegion('dialog_btn_select_filter_option_' + optionIndex,
          popup.x + 8, popup.y + 48 + optionIndex * 58, popup.w - 16, 54, function () {
            state.filterState[state.activeFilterKey] = option.value;
            state.activeFilterKey = null;
            applyFilters();
            if (state.list) state.list.destroy();
            state.list = null;
            registerRegions();
            createScrollList();
          });
      }
      for (var o = 0; o < activeOptions.length; o++) addFilterOption(activeOptions[o], o);
      addRegion('dialog_btn_select_filter_popup', popup.x, popup.y, popup.w, popup.h, function () {});
      addRegion('dialog_btn_select_filter_dismiss', PANEL_X, FILTERED_CONTENT_Y, PANEL_W, FILTERED_CONTENT_H, function () {
        state.activeFilterKey = null;
        registerRegions();
        createScrollList();
      });
    }
  }
  // Register the panel blocker last so actionable controls receive taps first.
  addRegion('dialog_btn_select_panel', PANEL_X, PANEL_Y, PANEL_W, PANEL_H, function () {});
}

function getFilterPopupRect(optionCount) {
  var keyIndex = ['sort', 'rarity', 'specialty', 'status'].indexOf(state.activeFilterKey);
  var width = 360;
  var x = CONTENT_X + Math.max(0, keyIndex) * (FILTER_W + FILTER_GAP);
  x = Math.min(x, PANEL_X + PANEL_W - width - 18);
  return { x: x, y: FILTERED_CONTENT_Y, w: width, h: 58 + optionCount * 58 };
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

function drawFilters() {
  var keys = ['sort', 'rarity', 'specialty', 'status'];
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var value = state.filterState[key];
    var active = value !== (key === 'sort' ? 'default' : 'all');
    var x = CONTENT_X + i * (FILTER_W + FILTER_GAP);
    Renderer.drawRoundRect(x, FILTER_Y, FILTER_W, FILTER_H, 6,
      active ? 'rgba(72,91,66,0.92)' : Renderer.COLORS.surfaceRaised,
      state.activeFilterKey === key ? Renderer.COLORS.amber : (active ? Renderer.COLORS.success : 'rgba(174,157,111,0.28)'));
    Renderer.drawText(FILTER_LABELS[key], x + 12, FILTER_Y + 9, {
      fontSize: 13, color: Renderer.COLORS.grayMid, bold: true, maxWidth: FILTER_W - 24
    });
    Renderer.drawText(getFilterOption(key, value).label + ' ▾', x + 12, FILTER_Y + 32, {
      fontSize: 16, color: active ? Renderer.COLORS.white : Renderer.COLORS.grayLight,
      bold: active, maxWidth: FILTER_W - 24
    });
  }
  Renderer.drawText('显示 ' + state.items.length + '/' + state.allItems.length + ' 人', CONTENT_X, FILTERED_CONTENT_Y - 5, {
    fontSize: 13, color: state.items.length ? Renderer.COLORS.grayMid : Renderer.COLORS.danger
  });
}

function drawFilterPopup() {
  var options = state.filterOptions[state.activeFilterKey] || [];
  var currentValue = state.filterState[state.activeFilterKey];
  var popup = getFilterPopupRect(options.length);
  Renderer.drawRoundRect(popup.x, popup.y, popup.w, popup.h, 7, 'rgba(16,21,19,0.99)', Renderer.COLORS.amber);
  Renderer.drawText(FILTER_LABELS[state.activeFilterKey] + '筛选', popup.x + 18, popup.y + 15, {
    fontSize: 18, color: Renderer.COLORS.white, bold: true
  });
  for (var i = 0; i < options.length; i++) {
    var y = popup.y + 48 + i * 58;
    var selected = options[i].value === currentValue;
    Renderer.drawRoundRect(popup.x + 8, y, popup.w - 16, 54, 5,
      selected ? 'rgba(72,91,66,0.95)' : Renderer.COLORS.surfaceRaised,
      selected ? Renderer.COLORS.success : 'rgba(174,157,111,0.18)');
    Renderer.drawText(options[i].label, popup.x + 24, y + 27, {
      fontSize: 18, color: Renderer.COLORS.white, baseline: 'middle', bold: selected,
      maxWidth: popup.w - 76
    });
    if (selected) Renderer.drawText('✓', popup.x + popup.w - 36, y + 27, {
      fontSize: 20, color: Renderer.COLORS.success, align: 'center', baseline: 'middle', bold: true
    });
  }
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
    y: getContentY(),
    w: CONTENT_W,
    h: getContentH(),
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
    state.allItems = opts.items || [];
    state.filterable = opts.filterable === undefined
      ? state.allItems.some(function (item) { return !!item.filterData; })
      : !!opts.filterable;
    state.filterState = { sort: 'default', rarity: 'all', specialty: 'all', status: 'all' };
    state.filterOptions = buildFilterOptions(state.allItems);
    state.activeFilterKey = null;
    applyFilters();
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
    state.activeFilterKey = null;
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

    if (state.filterable) {
      drawFilters();
    }

    if (state.items.length === 0) {
      Renderer.drawText('没有符合条件的选项', Renderer.designWidth / 2, 560, {
        fontSize: 24, color: Renderer.COLORS.grayMid, align: 'center'
      });
    } else if (state.list) {
      state.list.render();
    }

    if (state.activeFilterKey) drawFilterPopup();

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
