var Renderer = require('../core/renderer');
var Input = require('../core/input');
var Storage = require('../core/storage');
var GameLoop = require('../core/game-loop');
var NightEventSystem = require('../systems/night-event');
var NightScene = require('./night-scene');
var StorySystem = require('../systems/story');
var UI = require('../ui/ui-manager');
var MemberSystem = require('../systems/member');
var AvatarLoader = require('../core/avatar-loader');
var Characters = require('../data/characters');
var BuildingSystem = require('../systems/building');
var BuildingData = require('../data/buildings');
var MissionSystem = require('../systems/mission');
var GachaSystem = require('../systems/gacha');
var MerchantSystem = require('../systems/merchant');
var ResidenceSystem = require('../systems/residence');
var TreatmentSystem = require('../systems/treatment');
var DefenseSystem = require('../systems/defense');
var CanteenSystem = require('../systems/canteen');
var WorkshopSystem = require('../systems/workshop');
var EconomySystem = require('../systems/economy');
var SalvageSystem = require('../systems/salvage');
var CampVisuals = require('../ui/camp-visuals');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;

// Building definitions
var BUILDING_DEFS = [
  { key: 'tent',      name: '医疗帐篷', code: 'MED', color: '#7b9b75' },
  { key: 'dormitory', name: '成员宿舍', code: 'HAB', color: '#b69b68' },
  { key: 'command',   name: '指挥中心', code: 'OPS', color: '#d4a44d' },
  { key: 'radio',     name: '短波电台', code: 'COM', color: '#6f9191' },
  { key: 'tower',     name: '警戒哨塔', code: 'SEC', color: '#c9513d' },
  { key: 'canteen',   name: '营地食堂', code: 'LOG', color: '#9b8c5c' },
  { key: 'workshop',  name: '维修工坊', code: 'ENG', color: '#9c806b' },
  { key: 'wall',      name: '外围防线', code: 'DEF', color: '#8b8170' },
];

// Layout constants
var STATUS_BAR_Y = 0;
var STATUS_BAR_H = 88;
var RESOURCE_Y = 96;
var RESOURCE_H = 60;
var THREAT_Y = 170;
var THREAT_H = 104;

var GRID_TOP = 304;
var GRID_BOTTOM = 1062;
var GRID_COLS = 2;
var GRID_ROWS = 4;
var GRID_PAD_X = 24;
var GRID_PAD_Y = 0;
var GRID_GAP_X = 14;
var GRID_GAP_Y = 14;

var OPS_Y = 1080;
var OPS_H = 94;
var NAV_Y = 1194;
var NAV_H = 100;
var NAV_PAD_X = 24;
var NAV_GAP = 12;

var NAV_BUTTONS = [
  { id: 'nav_team', icon: 'team', label: '小队' },
  { id: 'nav_bag', icon: 'bag', label: '物资' },
  { id: 'nav_save', icon: 'save', label: '存档' },
  { id: 'nav_endday', icon: 'endday', label: '入夜' },
];

var SPECIALTY_NAMES = {
  warrior: '战斗', doctor: '医疗', artisan: '工匠',
  scout: '侦察', chef: '烹饪', leader: '领导',
  shooter: '射击', lucky: '幸运'
};

var RARITY_BG = {
  N: '#555555', R: '#2A5EA8', SR: '#6E3B9E', SSR: '#C77E0A'
};

var MEMBER_STATUS_NAMES = {
  idle: '空闲', mission: '任务中', guard: '守卫中',
  injured: '受伤', growing: '成长中', resting: '休息中'
};

var INJURY_NAMES = { light: '轻伤', heavy: '重伤', infected: '感染' };
var EQUIPMENT_BONUS_NAMES = { atk: '攻击', def: '防御', hp: '生命' };
var MATERIAL_NAMES = {
  wood: '木材', steel: '钢铁', cloth: '布料', food: '食物',
  medkit: '医疗包', electronics: '电子元件',
  lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹', money: '金币'
};

function drawRoundedImageCover(image, x, y, w, h, radius) {
  if (!image) return false;
  var ctx = Renderer.ctx;
  if (!ctx) return false;
  var iw = image.width || 0;
  var ih = image.height || 0;
  if (!iw || !ih) return false;

  var srcX = 0;
  var srcY = 0;
  var srcW = iw;
  var srcH = ih;
  var targetRatio = w / h;
  var sourceRatio = iw / ih;
  if (sourceRatio > targetRatio) {
    srcW = ih * targetRatio;
    srcX = (iw - srcW) / 2;
  } else {
    srcH = iw / targetRatio;
    srcY = (ih - srcH) / 2;
  }

  var sx = Renderer.s(x);
  var sy = Renderer.s(y);
  var sw = Renderer.s(w);
  var sh = Renderer.s(h);
  var sr = Renderer.s(radius || 0);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(sx + sr, sy);
  ctx.lineTo(sx + sw - sr, sy);
  ctx.arcTo(sx + sw, sy, sx + sw, sy + sr, sr);
  ctx.lineTo(sx + sw, sy + sh - sr);
  ctx.arcTo(sx + sw, sy + sh, sx + sw - sr, sy + sh, sr);
  ctx.lineTo(sx + sr, sy + sh);
  ctx.arcTo(sx, sy + sh, sx, sy + sh - sr, sr);
  ctx.lineTo(sx, sy + sr);
  ctx.arcTo(sx, sy, sx + sr, sy, sr);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(image, srcX, srcY, srcW, srcH, sx, sy, sw, sh);
  ctx.restore();
  return true;
}

function create(gameState) {
  var state = gameState;
  var gachaOverlayRender = null;
  var gachaOverlayActive = false;
  var gachaRevealState = null;

  // Pre-computed grid slot rects
  var slotWidth = (DW - GRID_PAD_X * 2 - GRID_GAP_X * (GRID_COLS - 1)) / GRID_COLS;
  var gridH = GRID_BOTTOM - GRID_TOP;
  var slotHeight = (gridH - GRID_PAD_Y * 2 - GRID_GAP_Y * (GRID_ROWS - 1)) / GRID_ROWS;

  function getSlotRect(col, row) {
    var x = GRID_PAD_X + col * (slotWidth + GRID_GAP_X);
    var y = GRID_TOP + GRID_PAD_Y + row * (slotHeight + GRID_GAP_Y);
    return { x: x, y: y, w: slotWidth, h: slotHeight };
  }

  // Nav button rects
  var navBtnW = (DW - NAV_PAD_X * 2 - NAV_GAP * (NAV_BUTTONS.length - 1)) / NAV_BUTTONS.length;

  function getNavRect(index) {
    var x = NAV_PAD_X + index * (navBtnW + NAV_GAP);
    return { x: x, y: NAV_Y, w: navBtnW, h: NAV_H };
  }

  // --- Scene methods ---

  function init() {}

  function onEnter() {
    Input.clearAllRegions();
    registerBuildingRegions();
    registerNavRegions();
    registerSettingsButton();
    if (MerchantSystem.isAvailable(state)) {
      handleMerchant(0);
    }
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update(dt) {
    if (gachaOverlayActive && gachaRevealState) {
      gachaRevealState.elapsed += dt || 0;
      if (gachaRevealState.elapsed >= 1.2) {
        gachaRevealState.phase = 'reveal';
      }
    }
    UI.update(dt);
  }

  function render() {
    Renderer.clear();
    renderBackground();
    renderStatusBar();
    renderResourceBar();
    renderThreatPanel();
    renderBuildingGrid();
    renderOperationsStrip();
    renderNavBar();
    if (teamOverlayActive && teamOverlayRender) {
      teamOverlayRender();
    }
    if (gachaOverlayActive && gachaOverlayRender) {
      gachaOverlayRender();
    }
    UI.render();
  }

  // --- Rendering ---

  function renderBackground() {
    CampVisuals.drawCampBackdrop(state.day || 1);
  }

  function renderStatusBar() {
    Renderer.fillRect(0, 0, DW, STATUS_BAR_H, 'rgba(13,16,15,0.96)');
    Renderer.fillRect(0, STATUS_BAR_H - 2, DW, 2, 'rgba(212,164,77,0.42)');
    Renderer.drawText('CAMP 07 / DAY ' + state.day, 24, 15, {
      fontSize: 18, color: COLORS.amber, bold: true
    });
    Renderer.drawText('白昼行动阶段', 24, 42, {
      fontSize: 27, color: COLORS.white, bold: true
    });

    CampVisuals.drawResourceIcon('gems', 548, 28, 24, '#7da6a9');
    Renderer.drawText(state.gems || 0, 570, 17, {
      fontSize: 21, color: COLORS.grayLight
    });
    CampVisuals.drawResourceIcon('money', 548, 61, 24, COLORS.amber);
    Renderer.drawText(state.money || 0, 570, 50, {
      fontSize: 21, color: COLORS.grayLight
    });

    Renderer.drawRoundRect(DW - 70, 17, 48, 48, 4, COLORS.surface, 'rgba(174,157,111,0.34)');
    CampVisuals.drawNavIcon('settings', DW - 46, 41, COLORS.grayLight);
  }

  function renderResourceBar() {
    var resources = [
      { key: 'food', label: '食物', value: state.inventory && state.inventory.food || 0, color: '#9b9b65' },
      { key: 'wood', label: '木材', value: state.inventory && state.inventory.wood || 0, color: '#aa7958' },
      { key: 'steel', label: '钢铁', value: state.inventory && state.inventory.steel || 0, color: '#8b9894' },
      { key: 'medkit', label: '医疗', value: state.inventory && state.inventory.medkit || 0, color: '#b96759' }
    ];
    var gap = 10;
    var chipW = (DW - 48 - gap * 3) / 4;
    for (var i = 0; i < resources.length; i++) {
      var x = 24 + i * (chipW + gap);
      Renderer.drawRoundRect(x, RESOURCE_Y, chipW, RESOURCE_H, 4, 'rgba(27,34,31,0.94)', 'rgba(174,157,111,0.26)');
      CampVisuals.drawResourceIcon(resources[i].key, x + 25, RESOURCE_Y + 30, 24, resources[i].color);
      Renderer.drawText(resources[i].label, x + 46, RESOURCE_Y + 9, {
        fontSize: 15, color: COLORS.grayMid
      });
      Renderer.drawText(resources[i].value, x + 46, RESOURCE_Y + 28, {
        fontSize: 22, color: COLORS.white, bold: true
      });
    }
  }

  function renderThreatPanel() {
    var defense = DefenseSystem.getDefenseTotal(state);
    var forecast = 150 + (state.day || 1) * 45;
    var ratio = forecast > 0 ? Math.min(1, defense / forecast) : 1;
    var ready = defense >= forecast;
    Renderer.drawRoundRect(24, THREAT_Y, 702, THREAT_H, 5, 'rgba(25,31,28,0.96)', ready ? 'rgba(111,152,112,0.65)' : 'rgba(201,81,61,0.72)');
    Renderer.fillRect(24, THREAT_Y, 7, THREAT_H, ready ? COLORS.success : COLORS.danger);
    Renderer.drawText(ready ? '防线稳定' : '夜袭风险', 48, THREAT_Y + 16, {
      fontSize: 24, color: ready ? COLORS.success : COLORS.danger, bold: true
    });
    Renderer.drawText('营地防御 ' + defense, 48, THREAT_Y + 53, {
      fontSize: 18, color: COLORS.grayLight
    });
    Renderer.drawText('威胁预估 ' + forecast, 702, THREAT_Y + 18, {
      fontSize: 18, color: COLORS.grayLight, align: 'right'
    });
    Renderer.drawRoundRect(318, THREAT_Y + 57, 384, 14, 7, COLORS.grayDark, null);
    Renderer.drawRoundRect(318, THREAT_Y + 57, Math.max(12, 384 * ratio), 14, 7,
      ready ? COLORS.success : COLORS.danger, null);
    Renderer.drawText(ready ? '预计可抵御今晚袭击' : '建议增加守卫或升级防线', 702, THREAT_Y + 78, {
      fontSize: 16, color: COLORS.grayMid, align: 'right'
    });
  }

  function renderBuildingGrid() {
    for (var i = 0; i < BUILDING_DEFS.length; i++) {
      var def = BUILDING_DEFS[i];
      var col = i % GRID_COLS;
      var row = Math.floor(i / GRID_COLS);
      var r = getSlotRect(col, row);
      var building = state.buildings[def.key];
      var level = building ? building.level : 0;
      var locked = level === 0;

      var status = getBuildingStatus(def.key, level);
      var bgColor = locked ? 'rgba(24, 27, 25, 0.78)' : 'rgba(27,34,31,0.96)';
      var borderColor = locked ? COLORS.grayDark : COLORS.panelBorder;
      Renderer.drawRoundRect(r.x, r.y, r.w, r.h, 5, bgColor, borderColor);
      Renderer.fillRect(r.x, r.y, 5, r.h, locked ? COLORS.grayDark : def.color);

      if (locked) {
        Renderer.drawText(def.code, r.x + 22, r.y + 20, {
          fontSize: 16, color: COLORS.grayMid, bold: true
        });
        Renderer.drawText(def.name, r.x + 22, r.y + 52, {
          fontSize: 24, color: COLORS.grayMid, bold: true
        });
        Renderer.drawText('设施未启用', r.x + 22, r.y + 100, {
          fontSize: 18, color: COLORS.grayDark
        });
      } else {
        Renderer.drawRoundRect(r.x + 18, r.y + 18, 82, 82, 4, 'rgba(8,12,10,0.55)', 'rgba(174,157,111,0.2)');
        CampVisuals.drawFacilityIcon(def.key, r.x + 59, r.y + 59, 62, def.color, COLORS.amber);
        Renderer.drawText(def.code, r.x + 18, r.y + 115, {
          fontSize: 14, color: def.color, bold: true
        });
        Renderer.drawText(def.name, r.x + 116, r.y + 18, {
          fontSize: 23, color: COLORS.white, bold: true, maxWidth: r.w - 182
        });
        Renderer.drawRoundRect(r.x + r.w - 60, r.y + 17, 44, 26, 3, 'rgba(212,164,77,0.14)', null);
        Renderer.drawText('L' + level, r.x + r.w - 38, r.y + 30, {
          fontSize: 15, color: COLORS.amber, align: 'center', baseline: 'middle', bold: true
        });
        Renderer.drawText(status.primary, r.x + 116, r.y + 58, {
          fontSize: 18, color: status.attention ? COLORS.amber : COLORS.grayLight, maxWidth: r.w - 132
        });
        Renderer.drawText(status.secondary, r.x + 116, r.y + 86, {
          fontSize: 15, color: COLORS.grayMid, maxWidth: r.w - 132
        });
        for (var bar = 0; bar < 4; bar++) {
          Renderer.fillRect(r.x + 116 + bar * 45, r.y + r.h - 25, 34, 5, bar < level ? def.color : COLORS.grayDark);
        }
        if (status.attention) Renderer.drawCircle(r.x + r.w - 22, r.y + r.h - 23, 5, COLORS.amber, null);
      }
    }
  }

  function getBuildingStatus(key, level) {
    var data = BuildingData[key] && BuildingData[key].levels[level] || {};
    var members = state.members || [];
    if (key === 'tent') {
      var patients = TreatmentSystem.getPatients(state).length;
      return { primary: patients + '/' + (data.treatSlots || 1) + ' 床位使用中', secondary: patients ? '伤员正在接受治疗' : '医疗床位可用', attention: patients > 0 };
    }
    if (key === 'dormitory') {
      return { primary: members.length + '/' + ResidenceSystem.getCapacity(state) + ' 居民', secondary: '每晚恢复 ' + (data.staminaRecovery || 0) + ' 体力', attention: members.length >= ResidenceSystem.getCapacity(state) };
    }
    if (key === 'command') {
      var missions = MissionSystem.getAvailableMissions(state).length;
      var active = (state.activeMissions || []).length;
      return { primary: missions + ' 个任务待派遣', secondary: active + '/' + (data.missionSlots || 5) + ' 小队执行中', attention: missions > 0 };
    }
    if (key === 'radio') {
      var free = !!state.freeRecruit || GachaSystem.hasFreePull(state);
      return { primary: free ? '免费招募可用' : '等待新信号', secondary: 'SR ' + Math.round((data.srRate || 0) * 100) + '% · SSR ' + Math.round((data.ssrRate || 0) * 100) + '%', attention: free };
    }
    if (key === 'tower') {
      var guards = DefenseSystem.getGuards(state).length;
      return { primary: guards + '/' + DefenseSystem.getGuardCapacity(state) + ' 守卫值勤', secondary: '哨塔防御 ' + (data.defense || 0), attention: guards < DefenseSystem.getGuardCapacity(state) };
    }
    if (key === 'canteen') {
      var ate = state.lastMealDay === (state.day || 1);
      return { primary: (state.inventory && state.inventory.food || 0) + ' 份食物', secondary: ate ? '今日已完成用餐' : '今日尚未用餐', attention: !ate };
    }
    if (key === 'workshop') {
      return { primary: WorkshopSystem.getBlueprints(state).length + ' 张图纸可用', secondary: (state.equipmentBag || []).length + ' 件装备待分配', attention: (state.equipmentBag || []).length > 0 };
    }
    return { primary: '营地总防御 ' + DefenseSystem.getDefenseTotal(state), secondary: data.autoDamage ? '电网自动伤害已启用' : '被动抵御夜间袭击', attention: false };
  }

  function renderOperationsStrip() {
    var idle = 0;
    var injured = 0;
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (!members[i].injury && (!members[i].status || members[i].status === 'idle')) idle++;
      if (members[i].injury) injured++;
    }
    var stats = [
      { label: '空闲成员', value: idle },
      { label: '远征小队', value: (state.activeMissions || []).length },
      { label: '待治伤员', value: injured },
      { label: '今日回收', value: SalvageSystem.getRemainingRuns(state) }
    ];
    Renderer.drawRoundRect(24, OPS_Y, 702, OPS_H, 4, 'rgba(20,26,23,0.94)', 'rgba(174,157,111,0.25)');
    for (var s = 0; s < stats.length; s++) {
      var x = 24 + s * 175.5;
      if (s > 0) Renderer.fillRect(x, OPS_Y + 18, 1, 58, 'rgba(174,157,111,0.2)');
      Renderer.drawText(stats[s].value, x + 88, OPS_Y + 16, {
        fontSize: 27, color: COLORS.white, align: 'center', bold: true
      });
      Renderer.drawText(stats[s].label, x + 88, OPS_Y + 54, {
        fontSize: 16, color: COLORS.grayMid, align: 'center'
      });
    }
  }

  function renderNavBar() {
    Renderer.fillRect(0, NAV_Y - 12, DW, NAV_H + 40, 'rgba(11,14,13,0.98)');

    for (var i = 0; i < NAV_BUTTONS.length; i++) {
      var btn = NAV_BUTTONS[i];
      var r = getNavRect(i);
      var isEnd = btn.id === 'nav_endday';
      Renderer.drawRoundRect(r.x, r.y, r.w, r.h, 5,
        isEnd ? 'rgba(201,81,61,0.9)' : COLORS.surface,
        isEnd ? COLORS.danger : 'rgba(174,157,111,0.34)');
      CampVisuals.drawNavIcon(btn.icon, r.x + r.w / 2, r.y + 34, isEnd ? COLORS.white : COLORS.grayLight);
      Renderer.drawText(btn.label, r.x + r.w / 2, r.y + 73, {
        fontSize: 19, color: isEnd ? COLORS.white : COLORS.grayLight, align: 'center', baseline: 'middle', bold: true,
      });
    }
  }

  // --- Input registration ---

  function registerBuildingRegions() {
    for (var i = 0; i < BUILDING_DEFS.length; i++) {
      (function (index) {
        var def = BUILDING_DEFS[index];
        var col = index % GRID_COLS;
        var row = Math.floor(index / GRID_COLS);
        var r = getSlotRect(col, row);
        Input.addTouchRegion('building_' + def.key, r.x, r.y, r.w, r.h, function () {
          if (UI.hasOverlay()) return;
          handleBuildingTap(def.key);
        });
      })(i);
    }
  }

  function handleBuildingTap(key) {
    var building = state.buildings[key];
    var level = building ? building.level : 0;
    var data = BuildingData[key];
    if (!data) return;

    if (level === 0) {
      // Try to build
      if (BuildingSystem.canBuild(state, key)) {
        var costData = data.levels[1].cost;
        var costText = costData ? formatCost(costData) : '免费';
        UI.showDialog({
          title: '建造 ' + data.name,
          message: data.desc + '\n消耗: ' + costText,
          buttons: [
            { text: '建造', callback: function () {
              BuildingSystem.build(state, key);
              Storage.save(state);
            }},
            { text: '取消' }
          ]
        });
      } else {
        UI.showDialog({
          title: data.name + '尚未启用',
          message: '暂时无法建造\n材料不足',
          buttons: [{ text: '确定' }]
        });
      }
      return;
    }

    // Already built — show building info
    var levelData = data.levels[level];
    var lines = [data.desc, '等级: Lv.' + level + ' / ' + 4, levelData.desc];

    var buttons = [];

    // Specific building actions
    if (key === 'tent') {
      var patients = TreatmentSystem.getPatients(state).length;
      lines.push('治疗中: ' + patients + ' / ' + (levelData.treatSlots || 1));
      buttons.push({ text: '管理治疗', callback: function () { handleTreatment(); } });
    } else if (key === 'dormitory') {
      lines.push('小队人数: ' + (state.members || []).length + ' / ' + ResidenceSystem.getCapacity(state));
      lines.push('每晚恢复体力: ' + levelData.staminaRecovery);
    } else if (key === 'command') {
      var active = (state.activeMissions || []).length;
      var slots = levelData.missionSlots || 5;
      lines.push('进行中: ' + active + ' / ' + slots);
      lines.push('今日剩余任务: ' + MissionSystem.getAvailableMissions(state).length + ' / 3');
      buttons.push({ text: '派遣', callback: function () { handleMissionDispatch(); } });
    } else if (key === 'radio') {
      var hasFreeRecruit = !!state.freeRecruit || GachaSystem.hasFreePull(state);
      buttons.push({ text: hasFreeRecruit ? '免费单抽' : '单抽(10💎)', callback: function () {
        handleGachaPull(1);
      }});
      buttons.push({ text: '十连(90💎)', callback: function () { handleGachaPull(10); } });
    } else if (key === 'canteen') {
      lines.push('库存食物: ' + (state.inventory && state.inventory.food || 0));
      lines.push(state.lastMealDay === (state.day || 1) ? '今日已用餐' : '今日尚未用餐');
      buttons.push({ text: '集体用餐', callback: function () { handleMeal(); } });
    } else if (key === 'tower') {
      var guards = DefenseSystem.getGuards(state).length;
      lines.push('守卫: ' + guards + ' / ' + DefenseSystem.getGuardCapacity(state));
      lines.push('当前营地防御: ' + DefenseSystem.getDefenseTotal(state));
      buttons.push({ text: '管理驻防', callback: function () { handleGuards(); } });
    } else if (key === 'workshop') {
      lines.push('已解锁图纸: ' + WorkshopSystem.getBlueprints(state).length);
      buttons.push({ text: '制造', callback: function () { handleWorkshop(0); } });
      if ((state.equipmentBag || []).length > 0) {
        buttons.push({ text: '装备', callback: function () { handleEquipmentBag(0); } });
      }
    } else if (key === 'wall') {
      lines.push('当前营地防御: ' + DefenseSystem.getDefenseTotal(state));
    }

    if (level < 4) {
      buttons.push({ text: '升级预览', callback: function () { showUpgradePreview(key); } });
    } else {
      lines.push('建筑已达到最高等级');
    }

    buttons.push({ text: '关闭' });

    UI.showDialog({
      title: data.name + ' · Lv.' + level,
      message: lines.join('\n'),
      buttons: buttons
    });
  }

  function getBuildingEffectLines(key, levelData) {
    if (!levelData) return [];
    if (key === 'tent') {
      return [
        '治疗床位: ' + levelData.treatSlots + '人',
        '治疗速度: ' + Math.round(levelData.healSpeedMod * 100) + '% · 感染治疗: ' + (levelData.canTreatInfection ? '可用' : '不可用')
      ];
    }
    if (key === 'dormitory') {
      return [
        '成员上限: ' + levelData.capacity + '人',
        '每晚体力: +' + levelData.staminaRecovery + ' · 士气: +' + (levelData.moraleBonus || 0)
      ];
    }
    if (key === 'command') {
      return [
        '同时任务: ' + levelData.missionSlots + '个 · 每日刷新: ' + levelData.dailyMissionCount + '个',
        '高奖励概率: ' + Math.round(levelData.highRewardChance * 100) + '%'
      ];
    }
    if (key === 'radio') {
      return [
        'SR概率: ' + Math.round(levelData.srRate * 100) + '% · SSR概率: ' + Math.round(levelData.ssrRate * 100) + '%',
        '每日免费招募: ' + (levelData.freePull || 0) + '次'
      ];
    }
    if (key === 'tower') {
      return [
        '守卫岗位: ' + levelData.guardSlots + '人 · 基础防御: ' + levelData.defense,
        '守卫战力系数: ' + Math.round(levelData.guardPowerRate * 100) + '%'
      ];
    }
    if (key === 'canteen') {
      return [
        '用餐体力: +' + levelData.mealStamina + ' · 士气: +' + levelData.mealMorale,
        '临时战力: +' + Math.round(levelData.mealPower * 100) + '%'
      ];
    }
    if (key === 'workshop') {
      var tiers = { basic: '基础', medium: '中级', advanced: '高级', special: '特殊' };
      return [
        '制造等级: ' + (tiers[levelData.craftTier] || levelData.craftTier),
        '强化: ' + (levelData.canEnhance ? '已解锁' : '未解锁') + ' · 升星: ' + (levelData.canStarUp ? '已解锁' : '未解锁')
      ];
    }
    if (key === 'wall') {
      return [
        '基础防御: ' + levelData.defense,
        '自动伤害: ' + (levelData.autoDamage ? '已启用' : '未启用')
      ];
    }
    return [levelData.desc || ''];
  }

  function getBuildingEffectChanges(key, current, next) {
    if (!current || !next) return [];
    if (key === 'tent') {
      return [
        { label: '治疗床位', current: current.treatSlots + '人', next: next.treatSlots + '人' },
        { label: '治疗速度', current: Math.round(current.healSpeedMod * 100) + '%', next: Math.round(next.healSpeedMod * 100) + '%' },
        { label: '感染治疗', current: current.canTreatInfection ? '已解锁' : '未解锁', next: next.canTreatInfection ? '已解锁' : '未解锁' }
      ];
    }
    if (key === 'dormitory') {
      return [
        { label: '成员上限', current: current.capacity + '人', next: next.capacity + '人' },
        { label: '每晚体力', current: '+' + current.staminaRecovery, next: '+' + next.staminaRecovery },
        { label: '每晚士气', current: '+' + (current.moraleBonus || 0), next: '+' + (next.moraleBonus || 0) }
      ];
    }
    if (key === 'command') {
      return [
        { label: '同时任务', current: current.missionSlots + '个', next: next.missionSlots + '个' },
        { label: '每日刷新', current: current.dailyMissionCount + '个', next: next.dailyMissionCount + '个' },
        { label: '高奖励概率', current: Math.round(current.highRewardChance * 100) + '%', next: Math.round(next.highRewardChance * 100) + '%' }
      ];
    }
    if (key === 'radio') {
      return [
        { label: 'SR概率', current: Math.round(current.srRate * 100) + '%', next: Math.round(next.srRate * 100) + '%' },
        { label: 'SSR概率', current: Math.round(current.ssrRate * 100) + '%', next: Math.round(next.ssrRate * 100) + '%' },
        { label: '每日免费招募', current: (current.freePull || 0) + '次', next: (next.freePull || 0) + '次' }
      ];
    }
    if (key === 'tower') {
      return [
        { label: '守卫岗位', current: current.guardSlots + '人', next: next.guardSlots + '人' },
        { label: '基础防御', current: current.defense, next: next.defense },
        { label: '战力系数', current: Math.round(current.guardPowerRate * 100) + '%', next: Math.round(next.guardPowerRate * 100) + '%' }
      ];
    }
    if (key === 'canteen') {
      return [
        { label: '用餐体力', current: '+' + current.mealStamina, next: '+' + next.mealStamina },
        { label: '临时战力', current: '+' + Math.round(current.mealPower * 100) + '%', next: '+' + Math.round(next.mealPower * 100) + '%' },
        { label: '用餐士气', current: '+' + current.mealMorale, next: '+' + next.mealMorale }
      ];
    }
    if (key === 'workshop') {
      var tiers = { basic: '基础', medium: '中级', advanced: '高级', special: '特殊' };
      return [
        { label: '制造等级', current: tiers[current.craftTier] || current.craftTier, next: tiers[next.craftTier] || next.craftTier },
        { label: '装备强化', current: current.canEnhance ? '已解锁' : '未解锁', next: next.canEnhance ? '已解锁' : '未解锁' },
        { label: '装备升星', current: current.canStarUp ? '已解锁' : '未解锁', next: next.canStarUp ? '已解锁' : '未解锁' }
      ];
    }
    if (key === 'wall') {
      return [
        { label: '基础防御', current: current.defense, next: next.defense },
        { label: '自动伤害', current: current.autoDamage ? '已启用' : '未启用', next: next.autoDamage ? '已启用' : '未启用' }
      ];
    }
    return [{ label: '建筑效果', current: current.desc || '-', next: next.desc || '-' }];
  }

  function showUpgradePreview(key) {
    var data = BuildingData[key];
    var preview = BuildingSystem.getUpgradePreview(state, key);
    if (!data || !preview) return;
    if (preview.maxLevel || !preview.next) {
      UI.showDialog({
        title: data.name,
        message: '当前等级: Lv.' + preview.currentLevel + '\n建筑已达到最高等级。',
        buttons: [{ text: '确定' }]
      });
      return;
    }

    var materials = [];
    for (var m = 0; m < preview.materials.length; m++) {
      var material = preview.materials[m];
      materials.push({
        material: material.material,
        name: MATERIAL_NAMES[material.material] || material.material,
        owned: material.owned,
        required: material.required,
        missing: material.missing
      });
    }

    UI.showUpgradePanel({
      title: data.name + '升级预览',
      currentLevel: preview.currentLevel,
      nextLevel: preview.nextLevel,
      materials: materials,
      effects: getBuildingEffectChanges(key, preview.current, preview.next),
      canUpgrade: preview.canUpgrade,
      salvageRemaining: SalvageSystem.getRemainingRuns(state),
      onUpgrade: function () { performBuildingUpgrade(key); },
      onSalvage: function () {
        if (SalvageSystem.getRemainingRuns(state) > 0) {
          showSalvageMaterialSelect(key);
          return;
        }
        UI.showDialog({
          title: '今日回收已完成',
          message: '营地每天最多回收' + SalvageSystem.getRules().maxDailyRuns + '次材料。\n可通过指挥所任务继续获取升级材料。',
          buttons: [
            { text: '返回预览', callback: function () { showUpgradePreview(key); } },
            { text: '关闭' }
          ]
        });
      },
      onSources: function () { showUpgradeMaterialSources(key); }
    });
  }

  function performBuildingUpgrade(key) {
    var data = BuildingData[key];
    var upgraded = BuildingSystem.upgrade(state, key);
    if (!upgraded) {
      showUpgradePreview(key);
      return;
    }
    if (key === 'workshop') WorkshopSystem.syncBlueprints(state);
    Storage.save(state);
    var level = BuildingSystem.getLevel(state, key);
    var effects = getBuildingEffectLines(key, BuildingSystem.getData(key, level));
    UI.showDialog({
      title: data.name + '升级完成',
      message: data.name + '已升至 Lv.' + level + '\n' + effects.join('\n'),
      buttons: [{ text: '确定' }]
    });
  }

  function showUpgradeMaterialSources(key) {
    var lines = [
      '木材、布料: 收集类任务、物资空投、营地回收',
      '钢铁: 探索或歼灭任务、军事仓库、营地回收',
      '电子元件: 困难探索或歼灭任务、营地回收',
      '医疗包: 救援或探索任务、营地回收',
      '',
      '指挥所任务卡会显示具体奖励范围。'
    ];
    UI.showDialog({
      title: '升级材料来源',
      message: lines.join('\n'),
      buttons: [
        { text: '返回预览', callback: function () { showUpgradePreview(key); } },
        { text: '关闭' }
      ]
    });
  }

  function showSalvageMaterialSelect(key) {
    var preview = BuildingSystem.getUpgradePreview(state, key);
    var items = [];
    if (!preview || !preview.materials) return;
    for (var i = 0; i < preview.materials.length; i++) {
      var material = preview.materials[i];
      if (material.missing <= 0) continue;
      var info = SalvageSystem.getMaterialInfo(material.material);
      if (!info) continue;
      items.push({
        id: material.material,
        value: material.material,
        title: info.name,
        badge: '缺' + material.missing,
        badgeColor: COLORS.bloodRed,
        subtitle: '库存 ' + material.owned + ' / 需求 ' + material.required,
        lines: [
          '预计获得 ' + info.min + '-' + info.max,
          info.source,
          '消耗 20体力 · 1食物'
        ]
      });
    }
    if (items.length === 0) {
      showUpgradePreview(key);
      return;
    }
    UI.showSelectionPanel({
      title: '营地材料回收',
      items: items,
      confirmText: '选择成员',
      onConfirm: function (selected) {
        showSalvageMemberSelect(key, selected[0].value);
      }
    });
  }

  function showSalvageMemberSelect(key, material) {
    var candidates = SalvageSystem.getEligibleMembers(state);
    if (candidates.length === 0) {
      UI.showDialog({
        title: '营地回收',
        message: '没有体力充足的空闲成员。',
        buttons: [{ text: '返回预览', callback: function () { showUpgradePreview(key); } }]
      });
      return;
    }
    showMemberPicker('♻️ 选择回收成员', candidates, 0, function (member) {
      var result = SalvageSystem.salvage(state, member.id, material);
      if (result.success) Storage.save(state);
      UI.showDialog({
        title: '回收结果',
        message: result.success
          ? member.name + '完成了材料回收。\n获得' + result.materialName + '×' + result.amount + '\n今日剩余回收' + result.remainingRuns + '次'
          : result.reason,
        buttons: [{ text: '返回升级', callback: function () { showUpgradePreview(key); } }]
      });
    });
  }

  function findMember(memberId) {
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (members[i].id === memberId || members[i].charId === memberId) return members[i];
    }
    return null;
  }

  function getMemberCard(member) {
    var status = MEMBER_STATUS_NAMES[member.status || 'idle'] || member.status || '空闲';
    var specialty = SPECIALTY_NAMES[member.specialty] || member.specialty || '无';
    var equipment = member.equipment || {};
    var weapon = equipment.weapon ? equipment.weapon.name : '无';
    var armor = equipment.armor ? equipment.armor.name : '无';
    if (member.injury) status += ' · ' + (INJURY_NAMES[member.injury] || member.injury);
    return {
      id: member.id,
      value: member,
      title: member.name,
      badge: member.rarity || 'N',
      badgeColor: RARITY_BG[member.rarity] || RARITY_BG.N,
      subtitle: status + ' · ' + specialty,
      lines: [
        '体力 ' + Math.floor(member.stamina || 0) + '  士气 ' + Math.floor(member.morale || 0),
        '战力 ' + MemberSystem.getCombatPower(member, state),
        '装备 ' + weapon + ' / ' + armor
      ]
    };
  }

  function getMemberCards(members) {
    var items = [];
    for (var i = 0; i < members.length; i++) items.push(getMemberCard(members[i]));
    return items;
  }

  function showMemberPicker(title, members, index, onSelect) {
    if (!members || members.length === 0) {
      UI.showDialog({ title: title, message: '没有符合条件的成员。', buttons: [{ text: '确定' }] });
      return;
    }
    UI.showSelectionPanel({
      title: title,
      items: getMemberCards(members),
      confirmText: '选择',
      onConfirm: function (selected) {
        onSelect(selected[0].value);
      }
    });
  }

  function handleTreatment() {
    var patients = TreatmentSystem.getPatients(state);
    var patientMembers = [];
    var candidates = [];
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (patients.indexOf(members[i].id) !== -1) patientMembers.push(members[i]);
      else if (members[i].injury && members[i].status !== 'mission' && members[i].status !== 'guard') candidates.push(members[i]);
    }
    var buttons = [];
    if (candidates.length > 0 && patients.length < TreatmentSystem.getCapacity(state)) {
      buttons.push({ text: '收治', callback: function () {
        showMemberPicker('⛺ 选择患者', candidates, 0, function (member) {
          var result = TreatmentSystem.admit(state, member.id);
          Storage.save(state);
          UI.showDialog({ title: '医疗帐篷', message: result.success ? member.name + '已开始治疗。' : result.reason, buttons: [{ text: '确定' }] });
        });
      }});
    }
    if (patientMembers.length > 0) {
      buttons.push({ text: '办理出院', callback: function () {
        showMemberPicker('⛺ 选择出院成员', patientMembers, 0, function (member) {
          TreatmentSystem.discharge(state, member.id);
          Storage.save(state);
          UI.showDialog({ title: '医疗帐篷', message: member.name + '已离开治疗床位。', buttons: [{ text: '确定' }] });
        });
      }});
    }
    buttons.push({ text: '关闭' });
    UI.showDialog({
      title: '治疗管理',
      message: '床位: ' + patients.length + '/' + TreatmentSystem.getCapacity(state) + '\n待治疗成员: ' + candidates.length,
      buttons: buttons
    });
  }

  function handleGuards() {
    var guardIds = DefenseSystem.getGuards(state);
    var eligible = [];
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (guardIds.indexOf(members[i].id) !== -1 || MemberSystem.isAvailable(members[i])) eligible.push(members[i]);
    }
    UI.showSelectionPanel({
      title: '驻防管理',
      items: getMemberCards(eligible),
      selectedIds: guardIds,
      multiple: true,
      minSelect: 0,
      maxSelect: DefenseSystem.getGuardCapacity(state),
      confirmText: '保存驻防',
      onConfirm: function (selected) {
        var nextIds = [];
        for (var i = 0; i < selected.length; i++) nextIds.push(selected[i].id);
        for (var g = 0; g < guardIds.length; g++) {
          if (nextIds.indexOf(guardIds[g]) === -1) DefenseSystem.removeGuard(state, guardIds[g]);
        }
        for (var n = 0; n < nextIds.length; n++) {
          if (guardIds.indexOf(nextIds[n]) === -1) DefenseSystem.assignGuard(state, nextIds[n]);
        }
        Storage.save(state);
        UI.showDialog({
          title: '驻防已更新',
          message: '守卫: ' + nextIds.length + '/' + DefenseSystem.getGuardCapacity(state) + '\n营地防御: ' + DefenseSystem.getDefenseTotal(state),
          buttons: [{ text: '确定' }]
        });
      }
    });
  }

  function handleMeal() {
    var result = CanteenSystem.serveMeal(state);
    if (result.success) Storage.save(state);
    var message = result.success
      ? result.diners + '名成员完成用餐，消耗' + result.food + '份食物。\n体力、士气和战斗力获得临时提升。'
      : result.reason;
    UI.showDialog({ title: '营地食堂', message: message, buttons: [{ text: '确定' }] });
  }

  function handleWorkshop(index) {
    var blueprints = WorkshopSystem.getBlueprints(state);
    if (blueprints.length === 0) {
      UI.showDialog({ title: '维修工坊', message: '当前没有已解锁图纸。', buttons: [{ text: '确定' }] });
      return;
    }
    var items = [];
    for (var i = 0; i < blueprints.length; i++) {
      var canCraft = WorkshopSystem.canCraft(state, blueprints[i].id);
      items.push({
        id: blueprints[i].id,
        value: blueprints[i],
        title: blueprints[i].name,
        badge: 'Lv.' + blueprints[i].workshopLevel,
        badgeColor: Renderer.COLORS.militaryGreen,
        subtitle: canCraft ? '材料充足' : '材料不足',
        lines: ['消耗 ' + formatCost(blueprints[i].cost)],
        disabled: !canCraft,
        disabledReason: '制造材料不足'
      });
    }
    UI.showSelectionPanel({
      title: '工坊制造',
      items: items,
      confirmText: '制造',
      onConfirm: function (selected) {
        var blueprint = selected[0].value;
        var crafted = WorkshopSystem.craft(state, blueprint.id);
        Storage.save(state);
        UI.showDialog({
          title: '制造完成',
          message: crafted ? '获得: ' + (crafted.name || blueprint.name) : '制造失败',
          buttons: [{ text: '继续制造', callback: function () { handleWorkshop(0); } }]
        });
      }
    });
  }

  function handleEquipmentBag(index) {
    var bag = state.equipmentBag || [];
    if (bag.length === 0) {
      UI.showDialog({ title: '装备仓库', message: '当前没有可分配装备。', buttons: [{ text: '确定' }] });
      return;
    }
    var equipmentItems = [];
    for (var b = 0; b < bag.length; b++) {
      var bagItem = bag[b];
      var bonusParts = [];
      var bonusKeys = Object.keys(bagItem.bonus || {});
      for (var k = 0; k < bonusKeys.length; k++) {
        bonusParts.push((EQUIPMENT_BONUS_NAMES[bonusKeys[k]] || bonusKeys[k]) + '+' + bagItem.bonus[bonusKeys[k]]);
      }
      var ammoLine = bagItem.firearm ? '弹药 ' + (state.inventory[bagItem.ammoType] || 0) : '无需弹药';
      equipmentItems.push({
        id: bagItem.instanceId || bagItem.id + '_' + b,
        value: bagItem,
        title: bagItem.name,
        badge: bagItem.tier || 'N',
        badgeColor: RARITY_BG[bagItem.tier] || RARITY_BG.N,
        subtitle: bagItem.desc || '',
        lines: [bonusParts.join('  '), ammoLine]
      });
    }
    UI.showSelectionPanel({
      title: '装备选择',
      items: equipmentItems,
      confirmText: '分配装备',
      onConfirm: function (selected) {
        var item = selected[0].value;
        var slot = item.type === 'armor' || item.id.indexOf('arm_') === 0 ? 'armor' : 'weapon';
        var equipmentCandidates = [];
        var members = state.members || [];
        for (var i = 0; i < members.length; i++) {
          if (members[i].status !== 'mission') equipmentCandidates.push(members[i]);
        }
        showMemberPicker('🧰 分配' + item.name, equipmentCandidates, 0, function (member) {
          var removed = EconomySystem.removeItem(state, item.instanceId || item.id);
          if (!removed) return;
          var previous = MemberSystem.equipItem(member, removed, slot);
          if (previous) EconomySystem.addItem(state, previous);
          Storage.save(state);
          UI.showDialog({ title: '装备完成', message: member.name + '已装备' + item.name + '。', buttons: [{ text: '确定' }] });
        });
      }
    });
  }

  function handleMissionDispatch() {
    var missions = MissionSystem.getAvailableMissions(state);
    if (!missions || missions.length === 0) {
      UI.showDialog({ title: '任务派遣', message: '当前没有可用任务', buttons: [{ text: '确定' }] });
      return;
    }
    // Show mission list for selection
    showMissionSelect(missions);
  }

  function formatMissionRewards(rewards) {
    var parts = [];
    var keys = Object.keys(rewards || {});
    for (var i = 0; i < keys.length; i++) {
      var range = rewards[keys[i]];
      var amount = Array.isArray(range) ? range[0] + '-' + range[1] : range;
      parts.push((MATERIAL_NAMES[keys[i]] || keys[i]) + amount);
    }
    return parts.join(' · ');
  }

  function showMissionSelect(missions, index) {
    var items = [];
    for (var i = 0; i < missions.length; i++) {
      var difficulty = MissionSystem.getDifficultyLabel(missions[i].difficulty);
      items.push({
        id: missions[i].offerId || missions[i].id,
        value: missions[i],
        title: missions[i].name,
        badge: difficulty,
        badgeColor: missions[i].difficulty === 'hard' || missions[i].difficulty === 'extreme'
          ? Renderer.COLORS.bloodRed : Renderer.COLORS.militaryGreen,
        subtitle: MissionSystem.getTypeLabel(missions[i].type) + '任务',
        lines: [
          '耗时 ' + missions[i].durationDays + '天  建议战力 ' + missions[i].requiredPower,
          '奖励 ' + formatMissionRewards(missions[i].rewards),
          missions[i].desc
        ]
      });
    }
    UI.showSelectionPanel({
      title: '今日任务',
      items: items,
      columns: 1,
      pageSize: 3,
      cardHeight: 270,
      confirmText: '选择任务',
      onConfirm: function (selected) {
        showMemberSelect(selected[0].value, []);
      }
    });
  }

  function showMemberSelect(mission, selectedIds) {
    var idleMembers = [];
    for (var i = 0; i < state.members.length; i++) {
      var m = state.members[i];
      var isIdle = !m.status || m.status === 'idle';
      var isAvail = MemberSystem.isAvailable(m);
      if (isIdle && isAvail) {
        idleMembers.push(m);
      }
    }
    if (idleMembers.length === 0 && selectedIds.length === 0) {
      UI.showDialog({ title: '任务派遣', message: '没有空闲的队员可派遣', buttons: [{ text: '确定' }] });
      return;
    }

    UI.showSelectionPanel({
      title: '📋 ' + mission.name,
      items: getMemberCards(idleMembers),
      selectedIds: selectedIds,
      multiple: true,
      maxSelect: 4,
      confirmText: '选择补给',
      onConfirm: function (selected) {
        var memberIds = [];
        for (var i = 0; i < selected.length; i++) memberIds.push(selected[i].id);
        showSupplySelect(mission, memberIds);
      }
    });
  }

  function showSupplySelect(mission, memberIds) {
    var plans = MissionSystem.getSupplyPlans();
    var items = [];
    for (var i = 0; i < plans.length; i++) {
      items.push({
        id: plans[i].id,
        value: plans[i],
        title: plans[i].name + '补给',
        badge: '🎒',
        badgeColor: Renderer.COLORS.militaryGreen,
        subtitle: '消耗 ' + formatCost(plans[i].costs),
        lines: [
          '战力加成 ' + Math.round((plans[i].powerBonus || 0) * 100) + '%',
          '危险降低 ' + Math.round((plans[i].encounterReduction || 0) * 100) + '%'
        ]
      });
    }
    UI.showSelectionPanel({
      title: '任务补给',
      items: items,
      columns: 1,
      pageSize: 3,
      cardHeight: 250,
      confirmText: '确认派遣',
      onConfirm: function (selected) {
        doDispatch(mission, memberIds, selected[0].id);
      }
    });
  }

  function doDispatch(mission, memberIds, supplyPlanId) {
    var result = MissionSystem.dispatch(state, mission.offerId || mission.id, memberIds, supplyPlanId);
    if (result && result.success) {
      Storage.save(state);
      var names = [];
      for (var i = 0; i < memberIds.length; i++) {
        for (var j = 0; j < state.members.length; j++) {
          if (state.members[j].id === memberIds[i]) {
            names.push(state.members[j].name);
            break;
          }
        }
      }
      UI.showDialog({
        title: '派遣成功',
        message: names.join('、') + ' 已出发执行\n' + mission.name + '！\n预计耗时: ' + mission.durationDays + '天',
        buttons: [{ text: '确定' }]
      });
    } else {
      UI.showDialog({
        title: '派遣失败',
        message: result ? result.reason : '未知错误',
        buttons: [{ text: '确定' }]
      });
    }
  }

  function handleGachaPull(count) {
    count = count === 10 ? 10 : 1;
    var hasMissionRecruit = count === 1 && !!state.freeRecruit;
    var hasDailyRecruit = count === 1 && GachaSystem.hasFreePull(state);
    var cost = count === 10 ? 90 : 10;
    if (!hasMissionRecruit && !hasDailyRecruit && state.gems < cost) {
      UI.showDialog({ title: '短波电台', message: '宝石不足（需要' + cost + '）', buttons: [{ text: '确定' }] });
      return;
    }

    var results = null;
    if (hasMissionRecruit) {
      results = [GachaSystem.useMissionRecruit(state)];
    } else if (hasDailyRecruit) {
      results = [GachaSystem.useFreePull(state)];
    } else {
      results = GachaSystem.pull(state, count);
    }
    if (!results || results.length === 0 || !results[0]) {
      UI.showDialog({ title: '短波电台', message: '招募失败', buttons: [{ text: '确定' }] });
      return;
    }
    Storage.save(state);
    showGachaResults(results, 0);
  }

  function findNextMerchantItem(shop, startIndex) {
    if (!shop || shop.length === 0) return -1;
    for (var offset = 0; offset < shop.length; offset++) {
      var index = (startIndex + offset) % shop.length;
      if (!shop[index].sold) return index;
    }
    return -1;
  }

  function handleMerchant(startIndex) {
    var shop = state.merchantShop || [];
    if (shop.length === 0) shop = MerchantSystem.generateShop(state);

    var index = findNextMerchantItem(shop, startIndex || 0);
    if (index === -1) {
      MerchantSystem.dismiss(state);
      Storage.save(state);
      UI.showDialog({ title: '流浪商人', message: '商品已经售罄。', buttons: [{ text: '确定' }] });
      return;
    }

    var entry = shop[index];
    var item = entry.item;
    var remaining = 0;
    for (var i = 0; i < shop.length; i++) {
      if (!shop[i].sold) remaining++;
    }

    var lines = [
      '金币: ' + (state.money || 0),
      '商品: ' + item.name,
      '价格: ' + entry.price + '金币',
      '剩余商品: ' + remaining
    ];
    var buttons = [];
    if (MerchantSystem.canBuy(state, index)) {
      buttons.push({ text: '购买', callback: function () {
        MerchantSystem.buy(state, index);
        Storage.save(state);
        handleMerchant(index + 1);
      }});
    }
    if (remaining > 1) {
      buttons.push({ text: '下一件', callback: function () {
        handleMerchant(index + 1);
      }});
    }
    buttons.push({ text: '离开', callback: function () {
      MerchantSystem.dismiss(state);
      Storage.save(state);
    }});

    UI.showDialog({ title: '流浪商人', message: lines.join('\n'), buttons: buttons });
  }

  function findCharacterById(charId) {
    if (!charId) return null;
    for (var i = 0; i < Characters.length; i++) {
      if (Characters[i].id === charId) return Characters[i];
    }
    return null;
  }

  function showGachaResults(results, index) {
    var current = index || 0;
    var isLast = current >= results.length - 1;
    var label = isLast ? '完成' : '下一个 ' + (current + 1) + '/' + results.length;
    showGachaReveal(results[current], function () {
      if (!isLast) showGachaResults(results, current + 1);
    }, label);
  }

  function showGachaReveal(result, onClose, actionLabel) {
    closeTeamOverlay();
    closeGachaOverlay();

    var charId = result.charId || result.id;
    var source = findCharacterById(charId);
    var rarity = result.rarity || (source && source.rarity) || 'N';
    var name = result.name || (source && source.name) || '未知幸存者';
    var desc = result.desc || (source && source.desc) || '';
    var age = result.age || (source && source.age) || 25;
    var specialty = result.specialty || (source && source.specialty) || '';
    var baseStats = result.baseStats || (source && source.baseStats) || { atk: 0, def: 0, hp: 0 };
    var fakeMember = {
      baseStats: baseStats,
      equipment: { weapon: null, armor: null }
    };
    var power = MemberSystem.getCombatPower(fakeMember);

    gachaRevealState = {
      phase: 'rolling',
      elapsed: 0,
      rarity: rarity,
      name: name,
      desc: desc,
      age: age,
      specialty: specialty,
      baseStats: baseStats,
      power: power,
      duplicate: !!result.duplicate,
      capacityFull: !!result.capacityFull,
      fragments: result.fragments || 0,
      charId: charId,
      actionLabel: actionLabel || '收下'
    };

    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, function() {});
    Input.addTouchRegion('dialog_btn_gacha_ok', DW / 2 - 80, Renderer.designHeight - 220, 160, 64, function() {
      if (!gachaRevealState || gachaRevealState.phase !== 'reveal') return;
      closeGachaOverlay();
      if (onClose) onClose();
    });

    gachaOverlayRender = function() {
      if (!gachaRevealState) return;
      var cx = DW / 2;
      var panelW = 660;
      var panelH = 980;
      var panelX = (DW - panelW) / 2;
      var panelY = 160;
      var rarityColor = RARITY_BG[gachaRevealState.rarity] || '#555555';

      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.78)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 16, COLORS.bgDeep, rarityColor);
      Renderer.drawText('📡 电台招募', cx, panelY + 28, {
        fontSize: 30, color: COLORS.white, align: 'center', bold: true
      });

      if (gachaRevealState.phase === 'rolling') {
        var t = gachaRevealState.elapsed || 0;
        var dots = '';
        var n = Math.floor(t * 4) % 4;
        for (var i = 0; i < n; i++) dots += ' .';
        var pulse = 0.5 + 0.5 * Math.sin(t * 10);
        var alpha = 0.35 + pulse * 0.35;
        var radarY = panelY + 180;
        var radarSize = 260;
        Renderer.drawRoundRect(cx - radarSize / 2, radarY, radarSize, radarSize, 130, 'rgba(74,124,89,' + alpha + ')', rarityColor);
        Renderer.drawRoundRect(cx - 86, radarY + 86, 172, 172, 86, 'rgba(22,33,62,0.95)', 'rgba(255,255,255,0.35)');
        Renderer.drawText('信号搜索中' + dots, cx, panelY + 500, {
          fontSize: 30, color: COLORS.amber, align: 'center', bold: true
        });
        Renderer.drawText('正在锁定幸存者频段', cx, panelY + 560, {
          fontSize: 22, color: COLORS.grayLight, align: 'center'
        });
        return;
      }

      var avatarX = cx - 130;
      var avatarY = panelY + 90;
      var avatarW = 260;
      var avatarH = 300;
      Renderer.drawRoundRect(avatarX, avatarY, avatarW, avatarH, 12, rarityColor, null);
      var avatar = AvatarLoader.load(gachaRevealState.charId);
      var hasAvatar = drawRoundedImageCover(avatar, avatarX + 6, avatarY + 6, avatarW - 12, avatarH - 12, 10);
      if (!hasAvatar) {
        Renderer.drawText(gachaRevealState.rarity, cx, avatarY + 120, {
          fontSize: 74, color: '#fff', align: 'center', baseline: 'middle', bold: true
        });
        Renderer.drawText((SPECIALTY_NAMES[gachaRevealState.specialty] || gachaRevealState.specialty || ''), cx, avatarY + 230, {
          fontSize: 24, color: 'rgba(255,255,255,0.9)', align: 'center'
        });
      }

      Renderer.drawText('[' + gachaRevealState.rarity + '] ' + gachaRevealState.name, cx, panelY + 425, {
        fontSize: 34, color: rarityColor, align: 'center', bold: true
      });
      Renderer.drawText('年龄:' + gachaRevealState.age + '  专精:' + (SPECIALTY_NAMES[gachaRevealState.specialty] || gachaRevealState.specialty || '-'), cx, panelY + 472, {
        fontSize: 22, color: COLORS.grayLight, align: 'center'
      });

      var statY = panelY + 530;
      Renderer.drawRoundRect(panelX + 40, statY, panelW - 80, 190, 10, 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.18)');
      Renderer.drawText('攻击: ' + (gachaRevealState.baseStats.atk || 0), panelX + 70, statY + 26, { fontSize: 24, color: COLORS.white });
      Renderer.drawText('防御: ' + (gachaRevealState.baseStats.def || 0), panelX + 300, statY + 26, { fontSize: 24, color: COLORS.white });
      Renderer.drawText('生命: ' + (gachaRevealState.baseStats.hp || 0), panelX + 70, statY + 76, { fontSize: 24, color: COLORS.white });
      Renderer.drawText('战力: ' + gachaRevealState.power, panelX + 300, statY + 76, { fontSize: 24, color: COLORS.amber, bold: true });

      if (gachaRevealState.duplicate) {
        var fragmentReason = gachaRevealState.capacityFull ? '宿舍已满' : '重复角色';
        Renderer.drawText(fragmentReason + '：转化碎片 +' + gachaRevealState.fragments, cx, statY + 136, {
          fontSize: 22, color: COLORS.bloodRed, align: 'center', bold: true
        });
      } else {
        Renderer.drawText('已加入小队', cx, statY + 136, {
          fontSize: 22, color: '#4CAF50', align: 'center', bold: true
        });
      }

      if (gachaRevealState.desc) {
        Renderer.drawText(gachaRevealState.desc, cx, panelY + 752, {
          fontSize: 20, color: COLORS.grayLight, align: 'center', maxWidth: panelW - 90
        });
      }

      Renderer.drawRoundRect(cx - 80, Renderer.designHeight - 220, 160, 64, 10, COLORS.bloodRed, null);
      Renderer.drawText(gachaRevealState.actionLabel, cx, Renderer.designHeight - 188, {
        fontSize: 30, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
    };

    gachaOverlayActive = true;
  }

  function formatCost(cost) {
    var parts = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var label = MATERIAL_NAMES[keys[i]] || keys[i];
      parts.push(label + '×' + cost[keys[i]]);
    }
    return parts.join(' ');
  }

  function handleTeam() {
    var members = state.members || [];
    if (members.length === 0) {
      UI.showDialog({ title: '小队', message: '当前没有队员。', buttons: [{ text: '确定' }] });
      return;
    }
    showTeamCards(members, 0);
  }

  function showTeamCards(members, page) {
    var CARDS_PER_PAGE = 5;
    var totalPages = Math.ceil(members.length / CARDS_PER_PAGE);
    if (page < 0) page = 0;
    if (page >= totalPages) page = totalPages - 1;

    var SPECIALTY_NAMES = {
      warrior: '战斗', doctor: '医疗', artisan: '工匠',
      scout: '侦察', chef: '烹饪', leader: '领导',
      shooter: '射击', lucky: '幸运'
    };
    var RARITY_BG = {
      N: '#555555', R: '#2A5EA8', SR: '#6E3B9E', SSR: '#C77E0A'
    };

    var startIdx = page * CARDS_PER_PAGE;
    var endIdx = Math.min(startIdx + CARDS_PER_PAGE, members.length);
    var pageMembers = members.slice(startIdx, endIdx);

    var panelW = 700;
    var cardH = 100;
    var cardGap = 10;
    var contentH = pageMembers.length * (cardH + cardGap);
    var panelH = contentH + 160;
    var panelX = (DW - panelW) / 2;
    var panelY = (Renderer.designHeight - panelH) / 2;

    // Clear old team touch regions (use dialog_btn_ prefix so input.js priority works)
    var oldIds = ['dialog_overlay', 'dialog_btn_tprev', 'dialog_btn_tclose', 'dialog_btn_tnext'];
    for (var r = 0; r < oldIds.length; r++) Input.removeTouchRegion(oldIds[r]);

    // Overlay blocker
    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, function() {});

    var customRender = function() {
      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.7)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 16, COLORS.bgDeep, COLORS.panelBorder);

      // Title
      Renderer.drawText('小队（' + members.length + '/' + ResidenceSystem.getCapacity(state) + '人）',
        DW / 2, panelY + 36, { fontSize: 28, color: COLORS.white, align: 'center', bold: true });

      for (var i = 0; i < pageMembers.length; i++) {
        var m = pageMembers[i];
        var cy = panelY + 66 + i * (cardH + cardGap);
        var cx = panelX + 16;
        var cw = panelW - 32;
        var rarBg = RARITY_BG[m.rarity] || '#555';

        // Card background
        Renderer.drawRoundRect(cx, cy, cw, cardH, 10, 'rgba(30,30,50,0.95)', rarBg);

        // === Left: avatar block ===
        var avW = 78, avH = cardH - 16;
        Renderer.drawRoundRect(cx + 8, cy + 8, avW, avH, 8, rarBg, null);
        var avatarId = m.charId || m.id;
        var avatar = AvatarLoader.load(avatarId);
        var hasAvatar = drawRoundedImageCover(avatar, cx + 8, cy + 8, avW, avH, 8);
        if (!hasAvatar) {
          // Fallback when no matching image is provided.
          Renderer.drawText(m.rarity, cx + 8 + avW / 2, cy + 8 + avH * 0.4, {
            fontSize: 30, color: '#fff', align: 'center', baseline: 'middle', bold: true
          });
          var specLabel = SPECIALTY_NAMES[m.specialty] || m.specialty || '';
          Renderer.drawText(specLabel, cx + 8 + avW / 2, cy + 8 + avH * 0.72, {
            fontSize: 14, color: 'rgba(255,255,255,0.85)', align: 'center', baseline: 'middle'
          });
        }

        // === Right: info rows ===
        var ix = cx + avW + 24;
        var rowH = 24;

        // Row 1: Name + Age
        var memberAge = m.age || 25;
        Renderer.drawText(m.name + '  ' + memberAge + '岁', ix, cy + 14, {
          fontSize: 20, color: COLORS.white, bold: true
        });

        // Row 2: Status
        var hasInjury = !!m.injury;
        var normalizedStatus = m.status || 'idle';
        if (hasInjury) normalizedStatus = 'injured';
        if (!hasInjury && normalizedStatus === 'injured') normalizedStatus = 'idle';
        var sText = MEMBER_STATUS_NAMES[normalizedStatus] || normalizedStatus || '空闲';
        if (hasInjury) sText += '（' + (INJURY_NAMES[m.injury] || m.injury) + '）';
        var sColor = normalizedStatus === 'idle' ? '#4CAF50' : (hasInjury ? '#F44336' : '#FFC107');
        Renderer.drawText('状态:' + sText + '  体力:' + Math.floor(m.stamina || 0) + '/100  士气:' + Math.floor(m.morale || 0) + '/100', ix, cy + 14 + rowH, {
          fontSize: 17, color: sColor
        });

        // Row 3: Combat stats
        var es = MemberSystem.getEffectiveStats(m, state);
        var cp = MemberSystem.getCombatPower(m, state);
        Renderer.drawText('攻:' + es.atk + '  防:' + es.def + '  血:' + es.hp + '  战力:' + cp, ix, cy + 14 + rowH * 2, {
          fontSize: 17, color: COLORS.grayLight
        });
      }

      // === Bottom nav buttons ===
      var btnY2 = panelY + panelH - 56;
      var btnW2 = 110, btnH2 = 42;
      // Close (always)
      Renderer.drawRoundRect(DW / 2 - btnW2 / 2, btnY2, btnW2, btnH2, 8, COLORS.bloodRed, null);
      Renderer.drawText('关闭', DW / 2, btnY2 + btnH2 / 2, {
          fontSize: 22, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
        });
      // Prev
      if (page > 0) {
        Renderer.drawRoundRect(panelX + 30, btnY2, btnW2, btnH2, 8, COLORS.panelBg, COLORS.panelBorder);
        Renderer.drawText('< 上一页', panelX + 30 + btnW2 / 2, btnY2 + btnH2 / 2, {
            fontSize: 18, color: COLORS.white, align: 'center', baseline: 'middle'
          });
      }
      // Next
      if (page < totalPages - 1) {
        Renderer.drawRoundRect(panelX + panelW - 30 - btnW2, btnY2, btnW2, btnH2, 8, COLORS.panelBg, COLORS.panelBorder);
        Renderer.drawText('下一页 >', panelX + panelW - 30 - btnW2 / 2, btnY2 + btnH2 / 2, {
            fontSize: 18, color: COLORS.white, align: 'center', baseline: 'middle'
          });
      }
    };

    // Register button regions with dialog_btn_ prefix for input priority
    var btnY2 = panelY + panelH - 62;
    var btnW2 = 110, btnH2 = 46;

    Input.addTouchRegion('dialog_btn_tclose', DW / 2 - btnW2 / 2, btnY2, btnW2, btnH2, function() {
      closeTeamOverlay();
    });
    if (page > 0) {
      Input.addTouchRegion('dialog_btn_tprev', panelX + 30, btnY2, btnW2, btnH2, function() {
        closeTeamOverlay();
        showTeamCards(members, page - 1);
      });
    }
    if (page < totalPages - 1) {
      Input.addTouchRegion('dialog_btn_tnext', panelX + panelW - 30 - btnW2, btnY2, btnW2, btnH2, function() {
        closeTeamOverlay();
        showTeamCards(members, page + 1);
      });
    }

    teamOverlayRender = customRender;
    teamOverlayActive = true;
  }

  var teamOverlayRender = null;
  var teamOverlayActive = false;

  function closeTeamOverlay() {
    teamOverlayActive = false;
    teamOverlayRender = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_tprev');
    Input.removeTouchRegion('dialog_btn_tclose');
    Input.removeTouchRegion('dialog_btn_tnext');
  }

  function closeGachaOverlay() {
    gachaOverlayActive = false;
    gachaOverlayRender = null;
    gachaRevealState = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_gacha_ok');
  }

  function handleBag() {
    var MATERIAL_NAMES = {
      wood: '🪵木材', steel: '⚙️钢铁', cloth: '🧵布料',
      food: '🍖食物', medkit: '💊医疗包', electronics: '📱电子元件',
      lightAmmo: '🔸轻型子弹', rifleAmmo: '🔹步枪子弹'
    };
    var inv = state.inventory || {};
    var keys = Object.keys(inv);
    var lines = [];
    lines.push('💰金币: ' + (state.money || 0));
    lines.push('💎宝石: ' + (state.gems || 0));
    for (var i = 0; i < keys.length; i++) {
      if (inv[keys[i]] > 0) {
        var label = MATERIAL_NAMES[keys[i]] || keys[i];
        lines.push(label + ': ' + inv[keys[i]]);
      }
    }
    lines.push('🧰装备: ' + (state.equipmentBag || []).length + '件');
    if (lines.length === 2 && keys.length === 0) {
      lines.push('背包空空如也...');
    }
    UI.showDialog({ title: '物资仓库', message: lines.join('\n'), buttons: [{ text: '确定' }] });
  }

  function handleSave() {
    var SaveSlotsScene = require('./save-slots-scene');
    GameLoop.replaceScene(SaveSlotsScene.create({
      mode: 'save',
      gameState: state,
      onSaved: function () {
        GameLoop.replaceScene(CampScene.create(state));
      },
      onBack: function () {
        GameLoop.replaceScene(CampScene.create(state));
      }
    }));
  }

  function handleEndDay() {
    var quest = StorySystem.checkTrigger(state);
    if (quest) {
      UI.showTextBox({
        lines: quest.narrative,
        onComplete: function () {
          StorySystem.completeQuest(state, quest.id);
          showEndDayConfirm();
        }
      });
    } else {
      showEndDayConfirm();
    }
  }

  function showEndDayConfirm() {
    UI.showDialog({
      title: '结束白昼行动',
      message: '确定要结束这一天吗？',
      buttons: [
        {
          text: '确定',
          callback: function () {
            var nightResult = NightEventSystem.processNight(state);
            GameLoop.replaceScene(NightScene.create(state, nightResult));
          }
        },
        { text: '取消' }
      ]
    });
  }

  function registerNavRegions() {
    var handlers = {
      nav_team: handleTeam,
      nav_bag: handleBag,
      nav_save: handleSave,
      nav_endday: handleEndDay
    };
    for (var i = 0; i < NAV_BUTTONS.length; i++) {
      (function (index) {
        var btn = NAV_BUTTONS[index];
        var r = getNavRect(index);
        Input.addTouchRegion(btn.id, r.x, r.y, r.w, r.h, function () {
          if (UI.hasOverlay() || teamOverlayActive) return;
          handlers[btn.id]();
        });
      })(i);
    }
  }

  function registerSettingsButton() {
    Input.addTouchRegion('btn_settings', DW - 70, 17, 48, 48, function () {
      if (UI.hasOverlay() || teamOverlayActive) return;
      handleSettings();
    });
  }

  function handleSettings() {
    UI.showDialog({
      title: '系统设置',
      message: '',
      buttons: [
        { text: '返回主菜单', callback: function () {
          UI.showDialog({
            title: '确认返回',
            message: '返回主菜单前会自动存档。\n确定要返回吗？',
            buttons: [
              { text: '确定', callback: function () {
                Storage.save(state);
                GameLoop.replaceScene(createTitleScene());
              }},
              { text: '取消' }
            ]
          });
        }},
        { text: '读取存档', callback: function () {
          if (!Storage.hasSave()) {
            UI.showDialog({ title: '读取存档', message: '没有找到存档', buttons: [{ text: '确定' }] });
            return;
          }
          var SaveSlotsScene = require('./save-slots-scene');
          GameLoop.replaceScene(SaveSlotsScene.create({
            mode: 'load',
            onLoad: function (loaded) {
              GameLoop.replaceScene(CampScene.create(loaded));
            },
            onBack: function () {
              GameLoop.replaceScene(CampScene.create(state));
            }
          }));
        }},
        { text: '取消' }
      ]
    });
  }

  function createTitleScene() {
    var game = require('../game-title');
    return game.createTitleScene();
  }

  // Self-reference for settings reload
  var CampScene = { create: create };

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit,
  };
}

module.exports = {
  create: create,
};
