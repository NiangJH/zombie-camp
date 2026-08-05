var Renderer = require('../core/renderer');
var Input = require('../core/input');
var List = require('./list');

var state = {
  visible: false,
  tab: 'materials',
  materials: [],
  equipment: [],
  summary: {},
  list: null,
  regionIds: [],
  onClose: null
};

var PANEL_X = 24;
var PANEL_Y = 44;
var PANEL_W = 702;
var PANEL_H = 1246;
var LIST_X = 48;
var LIST_Y = 330;
var LIST_W = 654;
var LIST_H = 916;
var TIER_COLORS = { N: '#555555', R: '#2A5EA8', SR: '#6E3B9E', SSR: '#C77E0A' };
var BONUS_NAMES = { atk: '攻击', def: '防御', hp: '生命' };
var AMMO_NAMES = { lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹' };

function clearRegions() {
  for (var i = 0; i < state.regionIds.length; i++) Input.removeTouchRegion(state.regionIds[i]);
  Input.removeTouchRegion('dialog_overlay');
  state.regionIds = [];
}

function addRegion(id, x, y, w, h, callback) {
  state.regionIds.push(id);
  Input.addTouchRegion(id, x, y, w, h, callback);
}

function close() {
  var callback = state.onClose;
  InventoryPanel.hide();
  if (callback) callback();
}

function formatBonus(bonus) {
  var parts = [];
  var keys = Object.keys(bonus || {});
  for (var i = 0; i < keys.length; i++) {
    parts.push((BONUS_NAMES[keys[i]] || keys[i]) + ' +' + bonus[keys[i]]);
  }
  return parts.length > 0 ? parts.join(' · ') : '无属性加成';
}

function drawBowlIcon(cx, cy, color) {
  Renderer.drawLine([{ x: cx - 16, y: cy + 1 }, { x: cx + 16, y: cy + 1 }], color, 4);
  Renderer.drawPolygon([
    { x: cx - 15, y: cy + 4 }, { x: cx + 15, y: cy + 4 },
    { x: cx + 9, y: cy + 17 }, { x: cx - 9, y: cy + 17 }
  ], color);
  Renderer.drawLine([{ x: cx - 9, y: cy - 6 }, { x: cx - 4, y: cy - 13 }, { x: cx - 5, y: cy - 20 }], color, 3);
  Renderer.drawLine([{ x: cx + 5, y: cy - 6 }, { x: cx + 10, y: cy - 13 }, { x: cx + 9, y: cy - 20 }], color, 3);
}

function drawWoodIcon(cx, cy, color) {
  Renderer.drawLine([{ x: cx - 16, y: cy + 15 }, { x: cx + 12, y: cy - 13 }], color, 11);
  Renderer.drawLine([{ x: cx - 11, y: cy - 15 }, { x: cx + 16, y: cy + 12 }], color, 11);
  Renderer.drawCircle(cx + 12, cy - 13, 6, '#17201c', color, 3);
  Renderer.drawCircle(cx + 16, cy + 12, 6, '#17201c', color, 3);
}

function drawSteelIcon(cx, cy, color) {
  Renderer.drawPolygon([
    { x: cx - 20, y: cy + 6 }, { x: cx + 2, y: cy + 6 },
    { x: cx + 9, y: cy + 17 }, { x: cx - 14, y: cy + 17 }
  ], color, '#d6ddd9', 2);
  Renderer.drawPolygon([
    { x: cx - 8, y: cy - 12 }, { x: cx + 14, y: cy - 12 },
    { x: cx + 21, y: cy - 1 }, { x: cx - 2, y: cy - 1 }
  ], color, '#d6ddd9', 2);
}

function drawClothIcon(cx, cy, color) {
  Renderer.drawPolygon([
    { x: cx - 19, y: cy - 17 }, { x: cx + 10, y: cy - 17 },
    { x: cx + 19, y: cy - 8 }, { x: cx + 19, y: cy + 17 },
    { x: cx - 19, y: cy + 17 }
  ], color, '#d9d1c2', 2);
  Renderer.drawLine([{ x: cx + 9, y: cy - 16 }, { x: cx + 9, y: cy - 7 }, { x: cx + 18, y: cy - 7 }], '#d9d1c2', 2);
  Renderer.drawLine([{ x: cx - 11, y: cy + 7 }, { x: cx + 11, y: cy + 7 }], '#d9d1c2', 2);
}

function drawMedkitIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 20, cy - 15, 40, 32, 4, color, '#e0d9cc');
  Renderer.drawLine([{ x: cx - 9, y: cy - 15 }, { x: cx - 9, y: cy - 21 }, { x: cx + 9, y: cy - 21 }, { x: cx + 9, y: cy - 15 }], color, 4);
  Renderer.fillRect(cx - 3, cy - 9, 6, 20, '#f1e9dc');
  Renderer.fillRect(cx - 10, cy - 2, 20, 6, '#f1e9dc');
}

function drawHerbIcon(cx, cy, color) {
  Renderer.drawLine([{ x: cx - 13, y: cy + 20 }, { x: cx + 12, y: cy - 19 }], color, 4);
  Renderer.drawPolygon([
    { x: cx - 8, y: cy + 4 }, { x: cx - 21, y: cy - 5 },
    { x: cx - 14, y: cy - 15 }, { x: cx + 1, y: cy - 6 }
  ], color);
  Renderer.drawPolygon([
    { x: cx + 1, y: cy - 5 }, { x: cx + 10, y: cy - 20 },
    { x: cx + 22, y: cy - 13 }, { x: cx + 14, y: cy + 1 }
  ], color);
}

function drawBandageIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 24, cy - 10, 48, 20, 8, color, '#f0e4cf');
  Renderer.drawRoundRect(cx - 8, cy - 13, 16, 26, 3, '#b99f84');
  Renderer.drawCircle(cx - 3, cy - 4, 2, '#705b49');
  Renderer.drawCircle(cx + 4, cy + 4, 2, '#705b49');
}

function drawHerbalMedicineIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 15, cy - 13, 30, 32, 5, color, '#d5dfce');
  Renderer.drawRoundRect(cx - 10, cy - 21, 20, 9, 2, '#aa9476');
  Renderer.drawLine([{ x: cx, y: cy - 8 }, { x: cx, y: cy + 12 }], '#e8eee1', 4);
  Renderer.drawLine([{ x: cx - 8, y: cy + 2 }, { x: cx + 8, y: cy + 2 }], '#e8eee1', 4);
}

function drawChipIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 15, cy - 15, 30, 30, 3, color, '#c6d8d6');
  Renderer.drawRoundRect(cx - 7, cy - 7, 14, 14, 2, '#17201c');
  for (var i = -10; i <= 10; i += 10) {
    Renderer.drawLine([{ x: cx + i, y: cy - 21 }, { x: cx + i, y: cy - 15 }], color, 3);
    Renderer.drawLine([{ x: cx + i, y: cy + 15 }, { x: cx + i, y: cy + 21 }], color, 3);
    Renderer.drawLine([{ x: cx - 21, y: cy + i }, { x: cx - 15, y: cy + i }], color, 3);
    Renderer.drawLine([{ x: cx + 15, y: cy + i }, { x: cx + 21, y: cy + i }], color, 3);
  }
}

function drawAmmoIcon(cx, cy, color, rifle) {
  var height = rifle ? 36 : 30;
  var offsets = rifle ? [-9, 9] : [-8, 8];
  for (var i = 0; i < offsets.length; i++) {
    var bx = cx + offsets[i];
    Renderer.drawPolygon([
      { x: bx - 5, y: cy - height / 2 + 8 }, { x: bx, y: cy - height / 2 },
      { x: bx + 5, y: cy - height / 2 + 8 }, { x: bx + 5, y: cy + height / 2 },
      { x: bx - 5, y: cy + height / 2 }
    ], color);
    Renderer.drawLine([{ x: bx - 6, y: cy + height / 2 - 5 }, { x: bx + 6, y: cy + height / 2 - 5 }], '#f0d49b', 2);
  }
}

function drawFragmentIcon(cx, cy, color) {
  Renderer.drawPolygon([
    { x: cx - 4, y: cy - 22 }, { x: cx + 18, y: cy - 7 },
    { x: cx + 7, y: cy + 21 }, { x: cx - 17, y: cy + 10 }
  ], color, '#ddc7eb', 2);
  Renderer.drawLine([{ x: cx - 4, y: cy - 20 }, { x: cx + 1, y: cy + 5 }, { x: cx + 16, y: cy - 6 }], '#ddc7eb', 2);
}

function drawBlueprintIcon(cx, cy, color) {
  Renderer.drawRoundRect(cx - 18, cy - 21, 36, 42, 3, color, '#ead9b5');
  Renderer.drawLine([{ x: cx - 10, y: cy - 11 }, { x: cx + 10, y: cy - 11 }], '#3b362c', 3);
  Renderer.drawLine([{ x: cx - 10, y: cy }, { x: cx + 6, y: cy }], '#3b362c', 3);
  Renderer.drawLine([{ x: cx - 10, y: cy + 11 }, { x: cx + 10, y: cy + 11 }], '#3b362c', 3);
}

function drawMaterialIcon(item, cx, cy) {
  var color = item.color || Renderer.COLORS.grayLight;
  if (item.key === 'food' || item.key.indexOf('meal_') === 0) drawBowlIcon(cx, cy, color);
  else if (item.key === 'wood') drawWoodIcon(cx, cy, color);
  else if (item.key === 'steel') drawSteelIcon(cx, cy, color);
  else if (item.key === 'cloth') drawClothIcon(cx, cy, color);
  else if (item.key === 'herb') drawHerbIcon(cx, cy, color);
  else if (item.key === 'bandage') drawBandageIcon(cx, cy, color);
  else if (item.key === 'herbalMedicine') drawHerbalMedicineIcon(cx, cy, color);
  else if (item.key === 'medkit') drawMedkitIcon(cx, cy, color);
  else if (item.key === 'electronics') drawChipIcon(cx, cy, color);
  else if (item.key === 'lightAmmo') drawAmmoIcon(cx, cy, color, false);
  else if (item.key === 'rifleAmmo') drawAmmoIcon(cx, cy, color, true);
  else if (item.key === 'fragments') drawFragmentIcon(cx, cy, color);
  else if (item.key === 'blueprints') drawBlueprintIcon(cx, cy, color);
  else Renderer.drawCircle(cx, cy, 17, color);
}

function drawEquipmentIcon(item, cx, cy, color) {
  if (item.type === 'armor') {
    Renderer.drawPolygon([
      { x: cx - 20, y: cy - 15 }, { x: cx - 9, y: cy - 22 },
      { x: cx - 4, y: cy - 12 }, { x: cx + 4, y: cy - 12 },
      { x: cx + 9, y: cy - 22 }, { x: cx + 20, y: cy - 15 },
      { x: cx + 15, y: cy + 21 }, { x: cx - 15, y: cy + 21 }
    ], color, '#e1e4df', 2);
    Renderer.drawLine([{ x: cx, y: cy - 9 }, { x: cx, y: cy + 17 }], '#e1e4df', 2);
  } else if (item.firearm) {
    Renderer.fillRect(cx - 22, cy - 10, 38, 12, color);
    Renderer.drawPolygon([
      { x: cx + 14, y: cy - 9 }, { x: cx + 23, y: cy - 5 }, { x: cx + 23, y: cy }, { x: cx + 14, y: cy }
    ], color);
    Renderer.drawPolygon([
      { x: cx - 1, y: cy }, { x: cx + 9, y: cy }, { x: cx + 4, y: cy + 20 }, { x: cx - 5, y: cy + 20 }
    ], color);
    Renderer.drawLine([{ x: cx - 13, y: cy - 13 }, { x: cx + 3, y: cy - 13 }], color, 4);
  } else {
    Renderer.drawLine([{ x: cx - 16, y: cy + 19 }, { x: cx + 13, y: cy - 17 }], color, 7);
    Renderer.drawPolygon([
      { x: cx + 10, y: cy - 18 }, { x: cx + 21, y: cy - 24 }, { x: cx + 16, y: cy - 12 }
    ], color);
    Renderer.drawLine([{ x: cx - 20, y: cy + 11 }, { x: cx - 8, y: cy + 21 }], '#e1e4df', 4);
  }
}

function drawMaterial(item, x, y, w) {
  var h = 132;
  Renderer.drawRoundRect(x, y + 2, w - 10, h, 6, Renderer.COLORS.surfaceRaised, 'rgba(174,157,111,0.25)');
  Renderer.fillRect(x, y + 2, 5, h, item.color || Renderer.COLORS.grayDark);
  Renderer.drawRoundRect(x + 18, y + 22, 74, 74, 5, 'rgba(10,14,13,0.72)', item.color || Renderer.COLORS.grayDark);
  drawMaterialIcon(item, x + 55, y + 59);
  Renderer.drawText(item.name, x + 112, y + 18, { fontSize: 23, color: Renderer.COLORS.white, bold: true, maxWidth: w - 280 });
  Renderer.drawText(item.category, x + 112, y + 53, { fontSize: 17, color: item.color || Renderer.COLORS.amber, maxWidth: w - 270 });
  Renderer.drawText(item.detail, x + 112, y + 84, { fontSize: 16, color: Renderer.COLORS.grayLight, maxWidth: w - 150 });
  Renderer.drawText(String(item.value || 0), x + w - 30, y + 38, {
    fontSize: 34, color: (item.value || 0) > 0 ? Renderer.COLORS.white : Renderer.COLORS.grayMid, align: 'right', bold: true
  });
  Renderer.drawText('库存', x + w - 30, y + 80, { fontSize: 15, color: Renderer.COLORS.grayMid, align: 'right' });
}

function drawEquipment(item, x, y, w) {
  var h = 190;
  var color = TIER_COLORS[item.tier] || TIER_COLORS.N;
  Renderer.drawRoundRect(x, y + 2, w - 10, h, 6, Renderer.COLORS.surfaceRaised, color);
  Renderer.fillRect(x, y + 2, 6, h, color);
  Renderer.drawRoundRect(x + 20, y + 20, 76, 76, 5, 'rgba(10,14,13,0.72)', color);
  drawEquipmentIcon(item, x + 58, y + 58, color);
  Renderer.drawText(item.name, x + 116, y + 17, { fontSize: 25, color: Renderer.COLORS.white, bold: true, maxWidth: w - 290 });
  Renderer.drawText(item.tier + ' · ' + (item.type === 'armor' ? '护甲' : '武器'), x + 116, y + 55, { fontSize: 17, color: color, bold: true });
  Renderer.drawText(formatBonus(item.bonus), x + 116, y + 84, { fontSize: 18, color: Renderer.COLORS.amber, maxWidth: w - 150 });
  Renderer.drawText('总数 ' + item.total, x + w - 28, y + 19, { fontSize: 25, color: Renderer.COLORS.white, align: 'right', bold: true });
  Renderer.drawText('仓库 ' + item.storage + ' · 已装备 ' + item.equipped, x + w - 28, y + 58, { fontSize: 16, color: Renderer.COLORS.grayLight, align: 'right' });
  Renderer.drawLine([{ x: x + 20, y: y + 115 }, { x: x + w - 28, y: y + 115 }], 'rgba(255,255,255,0.13)', 1);
  Renderer.drawText(item.desc || '暂无装备说明', x + 20, y + 130, { fontSize: 17, color: Renderer.COLORS.grayLight, maxWidth: w - 60 });
  var footer = item.owners.length > 0 ? '装备者：' + item.owners.join('、') : '当前无人装备';
  if (item.firearm) footer += ' · ' + (AMMO_NAMES[item.ammoType] || '弹药') + ' ' + item.ammo;
  Renderer.drawText(footer, x + 20, y + 159, {
    fontSize: 16, color: item.firearm && item.ammo <= 0 ? Renderer.COLORS.danger : Renderer.COLORS.grayMid, maxWidth: w - 60
  });
}

function createList() {
  if (state.list) state.list.destroy();
  var equipmentMode = state.tab === 'equipment';
  state.list = List.create({
    x: LIST_X,
    y: LIST_Y,
    w: LIST_W,
    h: LIST_H,
    itemHeight: equipmentMode ? 206 : 146,
    renderItem: function (item, index, x, y, w) {
      if (equipmentMode) drawEquipment(item, x, y, w);
      else drawMaterial(item, x, y, w);
    }
  });
  state.list.setItems(equipmentMode ? state.equipment : state.materials);
}

function selectTab(tab) {
  if (state.tab === tab) return;
  state.tab = tab;
  createList();
}

function registerRegions() {
  clearRegions();
  Input.addTouchRegion('dialog_overlay', 0, 0, Renderer.designWidth, Renderer.designHeight, close);
  addRegion('dialog_btn_inventory_materials', 48, 248, 316, 62, function () { selectTab('materials'); });
  addRegion('dialog_btn_inventory_equipment', 386, 248, 316, 62, function () { selectTab('equipment'); });
  addRegion('dialog_btn_inventory_close', PANEL_X + PANEL_W - 74, PANEL_Y + 14, 56, 56, close);
  addRegion('dialog_btn_inventory_panel', PANEL_X, PANEL_Y, PANEL_W, PANEL_H, function () {});
}

function drawMetric(x, label, value, color) {
  Renderer.drawText(label, x, 144, { fontSize: 15, color: Renderer.COLORS.grayMid, align: 'center' });
  Renderer.drawText(String(value || 0), x, 174, { fontSize: 29, color: color, align: 'center', bold: true });
}

var InventoryPanel = {
  show: function (opts) {
    InventoryPanel.hide();
    state.visible = true;
    state.tab = opts.tab || 'materials';
    state.materials = opts.materials || [];
    state.equipment = opts.equipment || [];
    state.summary = opts.summary || {};
    state.onClose = opts.onClose || null;
    registerRegions();
    createList();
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
    Renderer.fillRect(0, 0, Renderer.designWidth, Renderer.designHeight, 'rgba(0,0,0,0.74)');
    Renderer.drawPanel(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, {
      bg: 'rgba(20,26,23,0.99)', border: Renderer.COLORS.panelBorder, radius: 6
    });
    Renderer.fillRect(PANEL_X, PANEL_Y, 6, PANEL_H, Renderer.COLORS.amber);
    Renderer.drawText('CAMP INVENTORY', 48, PANEL_Y + 16, { fontSize: 13, color: Renderer.COLORS.amber, bold: true });
    Renderer.drawText('营地物资仓库', 48, PANEL_Y + 42, { fontSize: 29, color: Renderer.COLORS.white, bold: true });
    var closeX = PANEL_X + PANEL_W - 74;
    var closeY = PANEL_Y + 14;
    Renderer.drawRoundRect(closeX, closeY, 56, 56, 6, Renderer.COLORS.surfaceRaised, 'rgba(174,157,111,0.34)');
    Renderer.drawLine([{ x: closeX + 17, y: closeY + 17 }, { x: closeX + 39, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);
    Renderer.drawLine([{ x: closeX + 39, y: closeY + 17 }, { x: closeX + 17, y: closeY + 39 }], Renderer.COLORS.grayLight, 3);

    Renderer.drawRoundRect(48, 126, 654, 100, 6, 'rgba(31,38,35,0.98)', 'rgba(174,157,111,0.25)');
    drawMetric(148, '金币', state.summary.money, Renderer.COLORS.amber);
    drawMetric(326, '宝石', state.summary.gems, '#77a7a5');
    drawMetric(504, '装备总量', state.summary.equipmentTotal, Renderer.COLORS.white);
    drawMetric(628, '已装备', state.summary.equippedTotal, Renderer.COLORS.success);

    var materialActive = state.tab === 'materials';
    Renderer.drawRoundRect(48, 248, 316, 62, 6, materialActive ? Renderer.COLORS.militaryGreen : Renderer.COLORS.surfaceRaised, materialActive ? Renderer.COLORS.success : null);
    Renderer.drawRoundRect(386, 248, 316, 62, 6, materialActive ? Renderer.COLORS.surfaceRaised : Renderer.COLORS.militaryGreen, materialActive ? null : Renderer.COLORS.success);
    Renderer.drawText('物资  ' + state.materials.length, 206, 279, { fontSize: 22, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true });
    Renderer.drawText('装备  ' + state.equipment.length, 544, 279, { fontSize: 22, color: Renderer.COLORS.white, align: 'center', baseline: 'middle', bold: true });

    if ((materialActive ? state.materials : state.equipment).length === 0) {
      Renderer.drawText(materialActive ? '当前没有可用物资' : '仓库与成员身上均没有装备', Renderer.designWidth / 2, 680, {
        fontSize: 22, color: Renderer.COLORS.grayMid, align: 'center'
      });
    } else {
      state.list.render();
    }
  },

  isVisible: function () {
    return state.visible;
  }
};

module.exports = InventoryPanel;
