var Renderer = require('../core/renderer');
var Input = require('../core/input');
var Storage = require('../core/storage');
var GameLoop = require('../core/game-loop');
var NightEventSystem = require('../systems/night-event');
var CombatSystem = require('../systems/combat');
var NightScene = require('./night-scene');
var StorySystem = require('../systems/story');
var UI = require('../ui/ui-manager');
var List = require('../ui/list');
var MemberSystem = require('../systems/member');
var StarSystem = require('../systems/star');
var AvatarLoader = require('../core/avatar-loader');
var TraitIconLoader = require('../core/trait-icon-loader');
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
var InventorySystem = require('../systems/inventory');
var TeamViewSystem = require('../systems/team-view');
var AdSystem = require('../systems/ad');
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
var NAV_Y = 1218;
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
  wood: '木材', steel: '钢铁', cloth: '布料', food: '基础食材',
  medkit: '医疗包', bandage: '简易绷带', herb: '草药', herbalMedicine: '药草敷剂', electronics: '电子元件',
  lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹', money: '金币', gems: '钻石'
};

function measureDesignText(text, fontSize, bold) {
  if (!Renderer.ctx || !text) return 0;
  var ctx = Renderer.ctx;
  ctx.save();
  ctx.font = (bold ? 'bold ' : '') + Renderer.s(fontSize) + 'px sans-serif';
  var width = ctx.measureText(text).width / Renderer.scale;
  ctx.restore();
  return width;
}

function drawRatedName(name, rating, x, y, maxWidth, nameSize, ratingSize) {
  var gap = 10;
  var ratingWidth = measureDesignText(rating, ratingSize, true);
  var nameWidth = Math.max(20, maxWidth - ratingWidth - gap);
  var naturalNameWidth = Math.min(nameWidth, measureDesignText(name, nameSize, true));
  Renderer.drawText(name, x, y, {
    fontSize: nameSize, color: COLORS.white, bold: true, maxWidth: nameWidth
  });
  Renderer.drawText(rating, x + naturalNameWidth + gap, y + Math.max(1, Math.round((nameSize - ratingSize) / 2)), {
    fontSize: ratingSize, color: COLORS.amber, bold: true, maxWidth: ratingWidth
  });
}

function drawRoundedImageCover(image, x, y, w, h, radius) {
  if (!image) return false;
  var ctx = Renderer.ctx;
  var iw = image.width || 0;
  var ih = image.height || 0;
  if (!ctx || !iw || !ih) return false;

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

function drawCharacterPortrait(subject, x, y, w, h, radius) {
  var charId = subject && (subject.charId || subject.id);
  var image = AvatarLoader.load(charId);
  if (drawRoundedImageCover(image, x, y, w, h, radius)) return;
  Renderer.fillGradientRect(x, y, w, h, COLORS.surfaceRaised, COLORS.bgDeep);
  Renderer.drawRoundRect(x, y, w, h, radius || 0, null, RARITY_BG[subject && subject.rarity] || COLORS.grayMid);
}

function drawTraitIcon(subject, x, y, size, borderColor, trait, locked) {
  var charId = subject && (subject.charId || subject.id);
  var image = TraitIconLoader.loadTrait(charId, trait);
  Renderer.drawRoundRect(x, y, size, size, 7, COLORS.bgDeep, locked ? COLORS.grayDark : (borderColor || COLORS.panelBorder));
  if (image) {
    var drawContext = Renderer.ctx;
    drawContext.save();
    if (locked) drawContext.filter = 'grayscale(1) brightness(0.42)';
    Renderer.drawImage(image, x + 4, y + 4, size - 8, size - 8);
    drawContext.restore();
  }
  if (locked) {
    Renderer.fillRect(x + 3, y + 3, size - 6, size - 6, 'rgba(8,11,10,0.38)');
    Renderer.drawRoundRect(x + size - 27, y + 4, 23, 18, 3, COLORS.grayDark, null);
    Renderer.drawText((trait && trait.unlockStar || 1) + '★', x + size - 15, y + 13, {
      fontSize: 10, color: COLORS.grayLight, align: 'center', baseline: 'middle', bold: true
    });
  }
}

function create(gameState) {
  var state = gameState;
  var gachaOverlayRender = null;
  var gachaOverlayActive = false;
  var gachaRevealState = null;
  var teamList = null;
  var teamViewState = { sort: 'default', star: 0, trait: 'all', status: 'all' };
  var starOverlayRender = null;
  var starOverlayState = null;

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
    var admission = TreatmentSystem.autoAdmitInjured(state);
    if (admission.admitted.length > 0) Storage.save(state);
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
    if (teamOverlayActive && teamList) teamList.update(dt || 0);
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
    if (starOverlayState && starOverlayRender) {
      starOverlayRender();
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

  function renderCurrencyChip(type, label, value, x, y, color) {
    Renderer.drawRoundRect(x, y, 130, 28, 4, 'rgba(27,34,31,0.98)', 'rgba(174,157,111,0.42)');
    CampVisuals.drawResourceIcon(type, x + 17, y + 14, 17, color);
    Renderer.drawText(label + ' ' + String(Math.max(0, Number(value) || 0)), x + 32, y + 5, {
      fontSize: 16, color: COLORS.white, bold: true, maxWidth: 92
    });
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
    Renderer.drawText('最终目标 · 坚持到第' + StorySystem.getSurvivalTargetDay() + '天', 230, 48, {
      fontSize: 15, color: COLORS.amber, bold: true, maxWidth: 270
    });

    renderCurrencyChip('gems', '钻石', state.gems, 500, 10, '#7da6a9');
    renderCurrencyChip('money', '金币', state.money, 500, 44, COLORS.amber);

    Renderer.drawRoundRect(DW - 70, 17, 48, 48, 4, COLORS.surface, 'rgba(174,157,111,0.34)');
    CampVisuals.drawNavIcon('settings', DW - 46, 41, COLORS.grayLight);
  }

  function renderResourceBar() {
    var resources = [
      { key: 'food', label: '食材', value: state.inventory && state.inventory.food || 0, color: '#9b9b65' },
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
    var forecast = CombatSystem.getNightThreatForecast(state.day || 1);
    var ratio = forecast.max > 0 ? Math.min(1, defense / forecast.max) : 1;
    var ready = defense >= forecast.max;
    Renderer.drawRoundRect(24, THREAT_Y, 702, THREAT_H, 5, 'rgba(25,31,28,0.96)', ready ? 'rgba(111,152,112,0.65)' : 'rgba(201,81,61,0.72)');
    Renderer.fillRect(24, THREAT_Y, 7, THREAT_H, ready ? COLORS.success : COLORS.danger);
    Renderer.drawText(ready ? '防线稳定' : '夜袭风险', 48, THREAT_Y + 16, {
      fontSize: 24, color: ready ? COLORS.success : COLORS.danger, bold: true
    });
    Renderer.drawText('营地防御 ' + defense, 48, THREAT_Y + 53, {
      fontSize: 18, color: COLORS.grayLight
    });
    Renderer.drawText('威胁预估 ' + forecast.min + '-' + forecast.max, 702, THREAT_Y + 18, {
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
      var adPull = AdSystem.getRemainingCount('rewarded_ten_pull', state) > 0;
      return {
        primary: free ? '免费招募可用' : (adPull ? '广告免费十连可用' : '等待新信号'),
        secondary: 'SR ' + Math.round((data.srRate || 0) * 100) + '% · SSR ' + Math.round((data.ssrRate || 0) * 100) + '%',
        attention: free || adPull
      };
    }
    if (key === 'tower') {
      var guards = DefenseSystem.getGuards(state).length;
      return { primary: guards + '/' + DefenseSystem.getGuardCapacity(state) + ' 守卫值勤', secondary: '哨塔防御 ' + (data.defense || 0), attention: guards < DefenseSystem.getGuardCapacity(state) };
    }
    if (key === 'canteen') {
      var ate = state.lastMealDay === (state.day || 1);
      return {
        primary: CanteenSystem.getTotalMealStock(state) + ' 份餐食已备',
        secondary: ate ? '今日已完成用餐' : '食材 ' + (state.inventory && state.inventory.food || 0) + ' · 等待开餐',
        attention: !ate
      };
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
    var survival = StorySystem.getSurvivalProgress(state);
    var stats = [
      { label: '空闲成员', value: idle },
      { label: '远征小队', value: (state.activeMissions || []).length },
      { label: '待治伤员', value: injured },
      { label: '生存目标', value: survival.currentDay + ' / ' + survival.targetDay }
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
    Renderer.fillRect(0, NAV_Y - 12, DW, NAV_H + 28, 'rgba(11,14,13,0.98)');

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
      var adTenPullRemaining = AdSystem.getRemainingCount('rewarded_ten_pull', state);
      var adTenPullAvailable = adTenPullRemaining > 0;
      lines.push(adTenPullAvailable ? '广告免费十连: 今日剩余1次' : '广告免费十连: 今日已领取');
      buttons.push({ text: hasFreeRecruit ? '免费单抽' : '单抽(10💎)', callback: function () {
        handleGachaPull(1);
      }});
      buttons.push({ text: '十连(90💎)', callback: function () { handleGachaPull(10); } });
      if (adTenPullAvailable) {
        buttons.push({ text: '观看广告 · 免费十连', callback: handleRewardedTenPull });
      }
    } else if (key === 'canteen') {
      lines.push('基础食材: ' + (state.inventory && state.inventory.food || 0));
      lines.push('已制作餐食: ' + CanteenSystem.getTotalMealStock(state) + '份');
      lines.push('当前解锁菜谱: ' + (levelData.recipeCount || 1) + '/4');
      lines.push(state.lastMealDay === (state.day || 1) ? '今日已用餐' : '今日尚未用餐');
      buttons.push({ text: '制作餐食', callback: function () { handleMealCraft(); } });
      buttons.push({ text: '选择用餐', callback: function () { handleMealServe(); } });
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
        '治疗速度: ' + Math.round(levelData.healSpeedMod * 100) + '% · 感染治疗: ' + (levelData.canTreatInfection ? '可用' : '不可用'),
        '药品制作: ' + (levelData.medicineTier >= 2 ? '绷带、药草敷剂、医疗包' : '绷带、药草敷剂')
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
        '可制作菜品: ' + levelData.recipeCount + '种',
        '最高菜品等级: Lv.' + levelData.mealTier + ' · ' + levelData.recipeName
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
        { label: '感染治疗', current: current.canTreatInfection ? '已解锁' : '未解锁', next: next.canTreatInfection ? '已解锁' : '未解锁' },
        { label: '医疗包制作', current: current.medicineTier >= 2 ? '已解锁' : '未解锁', next: next.medicineTier >= 2 ? '已解锁' : '未解锁' }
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
        { label: '可制作菜品', current: current.recipeCount + '种', next: next.recipeCount + '种' },
        { label: '最高菜品等级', current: 'Lv.' + current.mealTier, next: 'Lv.' + next.mealTier },
        { label: '解锁新菜谱', current: '-', next: next.recipeName }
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
      onAutoSalvage: function () { performAutoSalvage(key); },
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
      '草药: 医疗帐篷派人采集，可用于制作治疗药品',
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
          '消耗 ' + SalvageSystem.getRules().staminaCost + '体力 · ' + SalvageSystem.getRules().foodCost + '食物'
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

  function performAutoSalvage(key) {
    var preview = BuildingSystem.getUpgradePreview(state, key);
    var result = SalvageSystem.autoSalvage(state, preview && preview.materials || []);
    if (result.success) Storage.save(state);

    var lines = [];
    if (result.success) {
      lines.push('已自动执行' + result.runsUsed + '次材料回收。');
      for (var i = 0; i < result.results.length; i++) {
        var action = result.results[i];
        lines.push(action.member.name + ' · ' + action.materialName + ' +' + action.amount + ' · 体力 -' + action.staminaCost);
      }
      lines.push('共消耗食物' + result.totalFoodCost + '份，体力' + result.totalStaminaCost + '点。');
      if (result.gems > 0) lines.push('回收途中发现少量钻石 +' + result.gems + '。');
      if (result.remainingRuns === 0) lines.push('今日可回收次数已全部使用。');
      else if (result.reason) lines.push(result.reason + '，剩余' + result.remainingRuns + '次。');
    } else {
      lines.push(result.reason || '当前无法执行一键回收。');
    }

    UI.showDialog({
      title: '一键回收结果',
      message: lines.join('\n'),
      buttons: [{ text: '返回升级', callback: function () { showUpgradePreview(key); } }]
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
    var filterStatus = TeamViewSystem.getStatus(member);
    var traits = MemberSystem.getTraits(member);
    var unlockedTraits = MemberSystem.getUnlockedTraits(member);
    if (member.injury) status += ' · ' + (INJURY_NAMES[member.injury] || member.injury);
    return {
      id: member.id,
      value: member,
      avatarId: member.charId || member.id,
      title: member.name,
      badge: member.rarity || 'N',
      badgeColor: RARITY_BG[member.rarity] || RARITY_BG.N,
      subtitle: member.personality || '沉着务实',
      lines: [
        status + ' · ' + specialty + '专精',
        '特质 ' + unlockedTraits.length + '/' + traits.length + '  ' + unlockedTraits.map(function (trait) { return trait.name; }).join('·'),
        '生命 ' + MemberSystem.getCurrentHealth(member, state) + '/' + MemberSystem.getMaxHealth(member, state) + '  战力 ' + MemberSystem.getCombatPower(member, state),
        '体力 ' + Math.floor(member.stamina || 0) + '  士气 ' + Math.floor(member.morale || 0)
      ],
      titleAccessory: StarSystem.getStarsText(member),
      titleAccessoryColor: COLORS.amber,
      filterData: {
        rarity: member.rarity || 'N',
        specialty: member.specialty || 'none',
        specialtyLabel: specialty + '专精',
        status: filterStatus,
        statusLabel: filterStatus === 'injured' ? '受伤' : (MEMBER_STATUS_NAMES[filterStatus] || filterStatus),
        star: StarSystem.getStar(member),
        power: MemberSystem.getCombatPower(member, state)
      }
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
    var injuredMembers = [];
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if (members[i].injury && members[i].status !== 'mission' && members[i].status !== 'guard') injuredMembers.push(members[i]);
      if (patients.indexOf(members[i].id) !== -1) patientMembers.push(members[i]);
      else if (members[i].injury && members[i].status !== 'mission' && members[i].status !== 'guard') candidates.push(members[i]);
    }
    var buttons = [];
    buttons.push({ text: '制作药品', callback: function () { handleMedicineCraft(); } });
    buttons.push({ text: '采集草药', callback: function () { handleHerbGatherMenu(); } });
    if (injuredMembers.length > 0) {
      buttons.push({ text: '使用药品', callback: function () {
        showMemberPicker('选择需要用药的伤员', injuredMembers, 0, function (member) {
          handleMedicineUse(member);
        });
      }});
    }
    if (candidates.length > 0 && patients.length < TreatmentSystem.getCapacity(state)) {
      buttons.push({ text: '收治', callback: function () {
        showMemberPicker('选择患者', candidates, 0, function (member) {
          var result = TreatmentSystem.admit(state, member.id);
          Storage.save(state);
          UI.showDialog({ title: '医疗帐篷', message: result.success ? member.name + '已开始治疗。' : result.reason, buttons: [{ text: '确定' }] });
        });
      }});
    }
    if (patientMembers.length > 0) {
      buttons.push({ text: '办理出院', callback: function () {
        showMemberPicker('选择出院成员', patientMembers, 0, function (member) {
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

  function handleHerbGatherMenu() {
    var rules = SalvageSystem.getRules();
    var remaining = SalvageSystem.getRemainingRuns(state);
    UI.showDialog({
      title: '草药采集',
      message: '今日剩余采集: ' + remaining + '/' + rules.maxDailyRuns +
        '\n单次消耗: ' + rules.staminaCost + '体力 · ' + rules.foodCost + '食物' +
        '\n当前草药: ' + (state.inventory && state.inventory.herb || 0),
      buttons: [
        { text: '单次采集', callback: function () { handleHerbGather(); } },
        { text: '一键采集', callback: function () { handleAutoHerbGather(); } },
        { text: '返回治疗', callback: function () { handleTreatment(); } }
      ]
    });
  }

  function handleHerbGather() {
    var candidates = SalvageSystem.getEligibleMembers(state);
    if (SalvageSystem.getRemainingRuns(state) <= 0) {
      UI.showDialog({
        title: '草药采集',
        message: '今日材料采集次数已用完，明天会恢复' + SalvageSystem.getRules().maxDailyRuns + '次。',
        buttons: [{ text: '返回采集', callback: function () { handleHerbGatherMenu(); } }]
      });
      return;
    }
    if (candidates.length === 0) {
      UI.showDialog({
        title: '草药采集',
        message: '没有体力充足的空闲成员。',
        buttons: [{ text: '返回采集', callback: function () { handleHerbGatherMenu(); } }]
      });
      return;
    }
    showMemberPicker('选择草药采集成员', candidates, 0, function (member) {
      var result = SalvageSystem.salvage(state, member.id, 'herb');
      if (result.success) Storage.save(state);
      UI.showDialog({
        title: result.success ? '采集完成' : '无法采集',
        message: result.success
          ? member.name + '采集到草药 ×' + result.amount + '\n消耗体力 ' + result.staminaCost + ' · 食物 ' + result.foodCost + '\n今日剩余采集 ' + result.remainingRuns + '次'
          : result.reason,
        buttons: [
          { text: '继续采集', callback: function () { handleHerbGather(); } },
          { text: '一键采集', callback: function () { handleAutoHerbGather(); } },
          { text: '制作药品', callback: function () { handleMedicineCraft(); } }
        ]
      });
    });
  }

  function handleAutoHerbGather() {
    var result = SalvageSystem.autoSalvageMaterial(state, 'herb');
    if (result.success) Storage.save(state);
    var message = result.reason || '';
    if (result.success) {
      var memberNames = [];
      for (var i = 0; i < result.results.length; i++) {
        var name = result.results[i].member.name;
        if (memberNames.indexOf(name) === -1) memberNames.push(name);
      }
      message = '自动派遣: ' + memberNames.join('、') +
        '\n完成采集: ' + result.runsUsed + '次 · 草药 +' + (result.materials.herb || 0) +
        '\n总消耗: ' + result.totalStaminaCost + '体力 · ' + result.totalFoodCost + '食物' +
        '\n今日剩余采集: ' + result.remainingRuns + '次';
      if (result.reason) message += '\n停止原因: ' + result.reason;
    }
    UI.showDialog({
      title: result.success ? '一键采集完成' : '无法一键采集',
      message: message,
      buttons: [
        { text: '制作药品', callback: function () { handleMedicineCraft(); } },
        { text: '返回采集', callback: function () { handleHerbGatherMenu(); } }
      ]
    });
  }

  function handleMedicineCraft() {
    var entries = TreatmentSystem.getMedicineRecipes(state);
    var items = [];
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var recipe = entry.recipe;
      var disabledReason = '';
      if (!entry.unlocked) disabledReason = '医疗帐篷达到Lv.' + recipe.level + '后解锁';
      else if (!entry.canCraft) disabledReason = '材料不足：需要 ' + formatCost(recipe.cost) + '，现有 ' + formatOwnedCost(recipe.cost);
      items.push({
        id: recipe.id,
        value: recipe,
        title: recipe.name,
        badge: '×' + recipe.amount,
        badgeColor: recipe.id === 'medkit' ? COLORS.bloodRed : COLORS.militaryGreen,
        subtitle: entry.unlocked ? '当前库存 ' + entry.stock : 'Lv.' + recipe.level + ' 解锁',
        lines: ['消耗 ' + formatCost(recipe.cost), recipe.desc],
        disabled: !entry.canCraft,
        disabledReason: disabledReason
      });
    }
    UI.showSelectionPanel({
      title: '医疗帐篷 · 制作药品',
      items: items,
      confirmText: '制作',
      onCancel: function () { handleTreatment(); },
      onConfirm: function (selected) {
        var result = TreatmentSystem.craftMedicine(state, selected[0].value.id);
        if (result.success) Storage.save(state);
        UI.showDialog({
          title: result.success ? '制作完成' : '制作失败',
          message: result.success ? '获得' + result.name + ' ×' + result.amount + '\n当前库存：' + result.stock : result.reason,
          buttons: [
            { text: '继续制作', callback: function () { handleMedicineCraft(); } },
            { text: '返回治疗', callback: function () { handleTreatment(); } }
          ]
        });
      }
    });
  }

  function handleMedicineUse(member) {
    var options = TreatmentSystem.getMedicineOptions(state, member.id);
    var items = [];
    for (var i = 0; i < options.length; i++) {
      var option = options[i];
      items.push({
        id: option.id,
        value: option.id,
        title: option.effect.name,
        badge: '×' + option.stock,
        badgeColor: option.usable ? COLORS.militaryGreen : COLORS.grayDark,
        subtitle: '用于' + option.effect.injuries.map(function (injury) { return INJURY_NAMES[injury] || injury; }).join('、'),
        lines: [
          '治疗进度 +' + option.effect.progress,
          '恢复最大生命 ' + Math.round(option.effect.healthPercent * 100) + '%'
        ],
        disabled: !option.usable,
        disabledReason: option.reason
      });
    }
    UI.showSelectionPanel({
      title: member.name + ' · ' + (INJURY_NAMES[member.injury] || member.injury),
      items: items,
      confirmText: '立即使用',
      onCancel: function () { handleTreatment(); },
      onConfirm: function (selected) {
        var result = TreatmentSystem.useMedicine(state, member.id, selected[0].value);
        if (result.success) Storage.save(state);
        var message = result.reason || '';
        if (result.success) {
          message = member.name + '使用了' + result.medicineName + '。\n恢复生命 ' + result.recoveredHealth + ' 点。';
          message += result.healed ? '\n伤势已经痊愈。' : '\n治疗进度：' + result.progress + '/' + result.required;
        }
        UI.showDialog({
          title: result.success ? '用药完成' : '无法用药',
          message: message,
          buttons: [{ text: '返回治疗', callback: function () { handleTreatment(); } }]
        });
      }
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
      showAvatar: true,
      cardHeight: 238,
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

  function getMealEffectLines(recipe) {
    var lines = [
      '全员体力 +' + recipe.stamina + ' · 士气 +' + recipe.morale,
      '临时战力 +' + Math.round(recipe.power * 100) + '%'
    ];
    if (recipe.healthPercent > 0) lines.push('恢复最大生命 ' + recipe.healthPercent + '%');
    else lines.push('不提供生命恢复');
    return lines;
  }

  function getMealRecipeCards(mode) {
    var entries = CanteenSystem.getRecipes(state);
    var cooks = CanteenSystem.getEligibleCooks(state);
    var cards = [];
    var colors = [COLORS.grayMid, '#6f9191', '#7b9b75', COLORS.amber];
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var recipe = entry.recipe;
      var disabled = !entry.unlocked;
      var disabledReason = disabled ? '食堂达到 Lv.' + recipe.level + ' 后解锁' : '';
      var subtitle = disabled ? '尚未解锁' : '库存 ' + entry.stock + ' 份';
      var lines = getMealEffectLines(recipe);
      if (mode === 'craft' && entry.unlocked) {
        var bestCost = recipe.cost;
        var canCraft = false;
        if (cooks.length > 0) {
          bestCost = CanteenSystem.getCraftCost(recipe, cooks[0]);
          for (var c = 0; c < cooks.length; c++) {
            if (CanteenSystem.canCraft(state, recipe.id, cooks[c].id).success) {
              canCraft = true;
              break;
            }
          }
        }
        lines.unshift('基础消耗 ' + formatCost(recipe.cost) + (formatCost(bestCost) !== formatCost(recipe.cost) ? ' · 最低 ' + formatCost(bestCost) : ''));
        if (!canCraft) {
          disabled = true;
          disabledReason = cooks.length === 0 ? '当前没有可烹饪的成员' : '基础食材不足';
        }
      } else if (mode === 'serve' && entry.unlocked) {
        if (entry.stock < 1) {
          disabled = true;
          disabledReason = '该餐食尚未制作，请先前往制作';
        }
      }
      cards.push({
        id: recipe.id,
        value: recipe,
        title: recipe.name,
        badge: 'L' + recipe.level,
        badgeColor: colors[recipe.level - 1],
        subtitle: subtitle,
        lines: lines,
        disabled: disabled,
        disabledReason: disabledReason,
        warning: disabled
      });
    }
    return cards;
  }

  function handleMealCraft() {
    var cooks = CanteenSystem.getEligibleCooks(state);
    if (cooks.length === 0) {
      UI.showDialog({
        title: '制作餐食',
        message: '当前没有可烹饪的成员。\n制作人需要处于空闲状态且至少拥有10点体力。',
        buttons: [{ text: '确定' }]
      });
      return;
    }
    UI.showSelectionPanel({
      title: '选择要制作的菜品',
      items: getMealRecipeCards('craft'),
      multiple: false,
      cardHeight: 224,
      confirmText: '选择厨师',
      notice: '高等级食堂会解锁更强的菜品。烹饪专精可降低食材消耗。',
      onConfirm: function (selected) {
        showCookSelection(selected[0].value);
      }
    });
  }

  function showCookSelection(recipe) {
    var cooks = CanteenSystem.getEligibleCooks(state);
    var items = [];
    var baseFood = recipe.cost.food || 0;
    for (var i = 0; i < cooks.length; i++) {
      var cook = cooks[i];
      var savePercent = CanteenSystem.getCookSavePercent(cook);
      var cost = CanteenSystem.getCraftCost(recipe, cook);
      var check = CanteenSystem.canCraft(state, recipe.id, cook.id);
      items.push({
        id: cook.id,
        value: cook,
        avatarId: cook.charId || cook.id,
        title: cook.name,
        badge: cook.rarity || 'N',
        badgeColor: RARITY_BG[cook.rarity] || RARITY_BG.N,
        subtitle: savePercent > 0 ? '烹饪专精 · 食材消耗 -' + savePercent + '%' : '普通烹饪',
        lines: [
          '制作 ' + recipe.name,
          '食材消耗 ' + baseFood + (cost.food !== baseFood ? ' → ' + cost.food : ''),
          '制作消耗体力 ' + CanteenSystem.getRules().cookStaminaCost
        ],
        disabled: !check.success,
        disabledReason: check.reason,
        warning: !check.success
      });
    }
    UI.showSelectionPanel({
      title: recipe.name + ' · 选择制作人',
      items: items,
      multiple: false,
      showAvatar: true,
      cardHeight: 238,
      confirmText: '开始制作',
      onCancel: handleMealCraft,
      onConfirm: function (selected) {
        var result = CanteenSystem.craftMeal(state, recipe.id, selected[0].value.id);
        if (!result.success) {
          UI.showDialog({
            title: '制作失败',
            message: result.reason,
            buttons: [{ text: '返回', callback: handleMealCraft }]
          });
          return;
        }
        Storage.save(state);
        var originalCost = recipe.cost.food || 0;
        var actualCost = result.cost.food || 0;
        var costText = actualCost + '份基础食材';
        if (actualCost < originalCost) costText += '（节省' + (originalCost - actualCost) + '份）';
        UI.showDialog({
          title: recipe.name + '制作完成',
          message: result.cook.name + '完成了烹饪。\n消耗' + costText + '，体力 -' + result.staminaCost + '。\n当前库存: ' + result.stock + '份',
          buttons: [
            { text: '继续制作', callback: handleMealCraft },
            { text: '去用餐', callback: handleMealServe },
            { text: '关闭' }
          ]
        });
      }
    });
  }

  function handleMealServe() {
    if (state.lastMealDay === (state.day || 1)) {
      var lastRecipe = CanteenSystem.getRecipe(state.lastMealRecipeId);
      UI.showDialog({
        title: '今日已经用餐',
        message: lastRecipe ? '今天已享用过「' + lastRecipe.name + '」。\n餐食增益将持续到入夜结算。' : '今天已经组织过集体用餐。',
        buttons: [{ text: '确定' }]
      });
      return;
    }
    UI.showSelectionPanel({
      title: '选择今日餐食',
      items: getMealRecipeCards('serve'),
      multiple: false,
      cardHeight: 218,
      confirmText: '全员开餐',
      notice: '一次用餐消耗1份已制作餐食，所有在营成员获得对应加成。',
      onConfirm: function (selected) {
        var result = CanteenSystem.serveMeal(state, selected[0].value.id);
        if (result.success) Storage.save(state);
        if (!result.success) {
          UI.showDialog({ title: '无法用餐', message: result.reason, buttons: [{ text: '确定' }] });
          return;
        }
        var recipe = result.recipe;
        var message = result.diners + '名在营成员享用了「' + recipe.name + '」。\n' +
          '全员体力 +' + recipe.stamina + '，士气 +' + (recipe.morale + result.moraleBonus) + '，战力 +' + Math.round(recipe.power * 100) + '%。';
        if (recipe.healthPercent > 0) message += '\n共恢复生命 ' + result.recoveredHealth + ' 点。';
        message += '\n剩余库存: ' + result.stock + '份';
        UI.showDialog({ title: '集体用餐完成', message: message, buttons: [{ text: '确定' }] });
      }
    });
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
      var inventoryText = formatOwnedCost(blueprints[i].cost);
      items.push({
        id: blueprints[i].id,
        value: blueprints[i],
        title: blueprints[i].name,
        badge: 'Lv.' + blueprints[i].workshopLevel,
        badgeColor: Renderer.COLORS.militaryGreen,
        subtitle: canCraft ? '材料充足' : '材料不足',
        lines: [
          '需求 ' + formatCost(blueprints[i].cost),
          '库存 ' + inventoryText
        ],
        disabled: !canCraft,
        warning: !canCraft,
        disabledReason: '无法制造：' + formatMissingCost(blueprints[i].cost)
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
    var equipmentOptions = InventorySystem.getEquipmentOptions(state);
    if (equipmentOptions.length === 0) {
      UI.showDialog({ title: '装备管理', message: '当前没有任何装备。', buttons: [{ text: '确定' }] });
      return;
    }
    var equipmentItems = [];
    for (var b = 0; b < equipmentOptions.length; b++) {
      var option = equipmentOptions[b];
      var bagItem = option.item;
      var bonusParts = [];
      var bonusKeys = Object.keys(bagItem.bonus || {});
      for (var k = 0; k < bonusKeys.length; k++) {
        bonusParts.push((EQUIPMENT_BONUS_NAMES[bonusKeys[k]] || bonusKeys[k]) + '+' + bagItem.bonus[bonusKeys[k]]);
      }
      var ammoLine = bagItem.firearm ? '弹药 ' + (state.inventory[bagItem.ammoType] || 0) : '无需弹药';
      equipmentItems.push({
        id: (option.location === 'equipped' ? 'member_' + option.ownerId + '_' : 'bag_') + (bagItem.instanceId || bagItem.id + '_' + b),
        value: option,
        title: bagItem.name,
        badge: option.locked ? '锁' : (bagItem.tier || 'N'),
        badgeColor: RARITY_BG[bagItem.tier] || RARITY_BG.N,
        subtitle: option.location === 'equipped'
          ? '已装备 · ' + option.owner + (option.locked ? ' · 任务中锁定' : '')
          : '仓库中 · 可分配',
        lines: [bagItem.desc || '营地装备', bonusParts.join('  '), ammoLine],
        disabled: option.locked,
        disabledReason: '任务中成员的装备无法转移'
      });
    }
    UI.showSelectionPanel({
      title: '装备选择',
      items: equipmentItems,
      confirmText: '分配装备',
      onConfirm: function (selected) {
        var option = selected[0].value;
        var item = option.item;
        var slot = option.slot;
        var equipmentCandidates = [];
        var members = state.members || [];
        for (var i = 0; i < members.length; i++) {
          if (members[i].status !== 'mission' && members[i].id !== option.ownerId) equipmentCandidates.push(members[i]);
        }
        showMemberPicker('🧰 分配' + item.name, equipmentCandidates, 0, function (member) {
          var result = InventorySystem.equipMember(state, member.id, item.instanceId || item.id, slot, option.ownerId);
          if (result.success) Storage.save(state);
          UI.showDialog({
            title: result.success ? '装备完成' : '装备失败',
            message: result.success
              ? member.name + '已装备' + item.name + (result.sourceMember ? '，装备从' + result.sourceMember.name + '处转移。' : '。')
              : result.reason,
            buttons: [{ text: '确定' }]
          });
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
        titleAccessory: MissionSystem.getDifficultyStars(missions[i].difficulty),
        titleAccessoryColor: missions[i].difficulty === 'hard' || missions[i].difficulty === 'extreme'
          ? Renderer.COLORS.bloodRed : Renderer.COLORS.amber,
        badgeColor: missions[i].difficulty === 'hard' || missions[i].difficulty === 'extreme'
          ? Renderer.COLORS.bloodRed : Renderer.COLORS.militaryGreen,
        subtitle: MissionSystem.getTypeLabel(missions[i].type) + '任务 · ' + difficulty,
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
    var recommendation = MissionSystem.getSupplyRecommendation(mission, memberIds.length);
    var inventory = state.inventory || {};
    UI.showSupplyPanel({
      title: '任务补给',
      subtitle: mission.name + ' · ' + mission.durationDays + '天 · ' + memberIds.length + '人',
      resources: [
        {
          key: 'food', label: '任务口粮', owned: inventory.food || 0, max: inventory.food || 0,
          recommended: recommendation.food, color: '#9b9b65'
        },
        {
          key: 'medkit', label: '医疗包', owned: inventory.medkit || 0, max: inventory.medkit || 0,
          recommended: recommendation.medkit, color: COLORS.danger
        }
      ],
      getRisk: function (values) {
        var risk = MissionSystem.getSupplyRisk(state, mission, memberIds, values);
        risk.color = risk.score === 0 ? COLORS.success : (risk.score >= 5 ? COLORS.danger : COLORS.amber);
        return risk;
      },
      onConfirm: function (supplies) {
        doDispatch(mission, memberIds, supplies);
      }
    });
  }

  function doDispatch(mission, memberIds, supplies) {
    var result = MissionSystem.dispatch(state, mission.offerId || mission.id, memberIds, supplies);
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
        message: names.join('、') + ' 已出发执行\n' + mission.name + '！\n预计耗时: ' + mission.durationDays + '天\n携带口粮: ' + (supplies.food || 0) + ' · 医疗包: ' + (supplies.medkit || 0),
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

  function handleRewardedTenPull() {
    if (!AdSystem.isConfigured()) {
      UI.showDialog({
        title: '广告免费十连',
        message: '广告服务暂未就绪，请稍后再试。',
        buttons: [{ text: '确定' }]
      });
      return;
    }
    if (!AdSystem.canShowAd('rewarded_ten_pull', state)) {
      UI.showDialog({ title: '广告免费十连', message: '今日奖励已领取，明天可以再次观看。', buttons: [{ text: '确定' }] });
      return;
    }
    AdSystem.showRewardedAd(function (completed, reason) {
      if (!completed) {
        UI.showDialog({ title: '未获得奖励', message: reason || '需要完整观看视频才能领取免费十连。', buttons: [{ text: '确定' }] });
        return;
      }
      if (!AdSystem.canShowAd('rewarded_ten_pull', state)) return;
      AdSystem.recordAdView('rewarded_ten_pull', state);
      var results = GachaSystem.useRewardedTenPull(state);
      Storage.save(state);
      showGachaResults(results, 0);
    });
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
    showGachaReveal(results[current], function () {
      if (isLast && results.length > 1) showGachaSummary(results);
      else if (!isLast) showGachaResults(results, current + 1);
    }, {
      index: current,
      total: results.length,
      actionLabel: isLast ? (results.length > 1 ? '查看招募记录' : '收下幸存者') : '接收下一频段'
    });
  }

  function findMemberByCharId(charId) {
    var members = state.members || [];
    for (var i = 0; i < members.length; i++) {
      if ((members[i].charId || members[i].id) === charId) return members[i];
    }
    return null;
  }

  function drawSignalProgress(x, y, w, index, total, color) {
    var gap = 6;
    var segmentW = (w - gap * (total - 1)) / total;
    for (var i = 0; i < total; i++) {
      var fill = i < index ? COLORS.success : (i === index ? color : 'rgba(255,255,255,0.12)');
      Renderer.drawRoundRect(x + i * (segmentW + gap), y, segmentW, 8, 4, fill, null);
    }
  }

  function showGachaReveal(result, onClose, meta) {
    closeTeamOverlay();
    closeStarOverlay();
    closeGachaOverlay();

    var charId = result.charId || result.id;
    var source = findCharacterById(charId);
    var rarity = result.rarity || (source && source.rarity) || 'N';
    var name = result.name || (source && source.name) || '未知幸存者';
    var desc = result.desc || (source && source.desc) || '';
    var age = result.age || (source && source.age) || 25;
    var specialty = result.specialty || (source && source.specialty) || '';
    var baseStats = result.baseStats || (source && source.baseStats) || { atk: 0, def: 0, hp: 0 };
    var personality = result.personality || (source && source.personality) || '沉着务实';
    var trait = result.trait || (source && source.trait) || null;
    var traits = result.traits || (source && source.traits) || (trait ? [trait] : []);
    var fakeMember = {
      baseStats: baseStats,
      trait: trait,
      traits: traits,
      star: 1,
      specialty: specialty,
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
      personality: personality,
      trait: trait,
      traits: traits,
      source: source || result,
      baseStats: baseStats,
      power: power,
      duplicate: !!result.duplicate,
      capacityFull: !!result.capacityFull,
      fragments: result.fragments || 0,
      totalFragments: result.totalFragments || (state.fragments && state.fragments[charId]) || 0,
      charId: charId,
      index: meta && meta.index || 0,
      total: meta && meta.total || 1,
      actionLabel: meta && meta.actionLabel || '收下'
    };

    var panelX = 24;
    var panelY = 76;
    var panelW = 702;
    var panelH = 1172;
    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_ok', panelX + 38, panelY + panelH - 90, panelW - 76, 64, function() {
      if (!gachaRevealState || gachaRevealState.phase !== 'reveal') return;
      closeGachaOverlay();
      if (onClose) onClose();
    });
    Input.addTouchRegion('dialog_btn_gacha_close', panelX + panelW - 66, panelY + 12, 52, 52, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_panel', panelX, panelY, panelW, panelH, function() {});

    gachaOverlayRender = function() {
      if (!gachaRevealState) return;
      var cx = DW / 2;
      var rarityColor = RARITY_BG[gachaRevealState.rarity] || '#555555';

      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.78)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 8, 'rgba(18,24,22,0.99)', rarityColor);
      Renderer.fillRect(panelX, panelY, 7, panelH, rarityColor);
      Renderer.drawText('RADIO CONTACT', panelX + 28, panelY + 20, {
        fontSize: 14, color: rarityColor, bold: true
      });
      Renderer.drawText('幸存者信号已锁定', panelX + 28, panelY + 45, {
        fontSize: 27, color: COLORS.white, bold: true
      });
      Renderer.drawText(('0' + (gachaRevealState.index + 1)).slice(-2) + ' / ' + ('0' + gachaRevealState.total).slice(-2), panelX + panelW - 86, panelY + 74, {
        fontSize: 16, color: COLORS.grayLight, align: 'right', bold: true
      });
      drawSignalProgress(panelX + 28, panelY + 100, panelW - 56, gachaRevealState.index, gachaRevealState.total, rarityColor);
      Renderer.drawRoundRect(panelX + panelW - 66, panelY + 12, 52, 52, 6, COLORS.surfaceRaised, 'rgba(255,255,255,0.16)');
      Renderer.drawLine([{ x: panelX + panelW - 50, y: panelY + 28 }, { x: panelX + panelW - 30, y: panelY + 48 }], COLORS.grayLight, 3);
      Renderer.drawLine([{ x: panelX + panelW - 30, y: panelY + 28 }, { x: panelX + panelW - 50, y: panelY + 48 }], COLORS.grayLight, 3);

      if (gachaRevealState.phase === 'rolling') {
        var t = gachaRevealState.elapsed || 0;
        var dots = '';
        var n = Math.floor(t * 4) % 4;
        for (var i = 0; i < n; i++) dots += ' .';
        var pulse = 0.5 + 0.5 * Math.sin(t * 10);
        var alpha = 0.35 + pulse * 0.35;
        var radarY = panelY + 260;
        var radarSize = 260;
        Renderer.drawRoundRect(cx - radarSize / 2, radarY, radarSize, radarSize, 130, 'rgba(74,124,89,' + alpha + ')', rarityColor);
        Renderer.drawRoundRect(cx - 86, radarY + 86, 172, 172, 86, 'rgba(22,33,62,0.95)', 'rgba(255,255,255,0.35)');
        Renderer.drawText('解析频段中' + dots, cx, panelY + 610, {
          fontSize: 30, color: COLORS.amber, align: 'center', bold: true
        });
        Renderer.drawText('识别身份与生命体征', cx, panelY + 666, {
          fontSize: 22, color: COLORS.grayLight, align: 'center'
        });
        return;
      }

      var avatarX = panelX + 28;
      var avatarY = panelY + 138;
      var avatarW = 286;
      var avatarH = 374;
      drawCharacterPortrait(gachaRevealState.source, avatarX, avatarY, avatarW, avatarH, 8);
      Renderer.fillRect(avatarX, avatarY + avatarH - 42, avatarW, 42, 'rgba(0,0,0,0.74)');
      Renderer.drawText(gachaRevealState.rarity + '  CONTACT', avatarX + 14, avatarY + avatarH - 31, {
        fontSize: 18, color: rarityColor, bold: true
      });

      var infoX = panelX + 340;
      var revealMember = findMemberByCharId(gachaRevealState.charId) || { star: 1 };
      drawRatedName(gachaRevealState.name, StarSystem.getStarsText(revealMember), infoX, panelY + 155, 320, 38, 18);
      Renderer.drawText(gachaRevealState.age + '岁 · ' + (SPECIALTY_NAMES[gachaRevealState.specialty] || gachaRevealState.specialty || '无') + '专精', infoX, panelY + 218, {
        fontSize: 20, color: COLORS.grayLight, maxWidth: 320
      });
      Renderer.drawText(gachaRevealState.personality, infoX, panelY + 258, {
        fontSize: 20, color: COLORS.white, maxWidth: 310
      });
      Renderer.drawLine([{ x: infoX, y: panelY + 308 }, { x: panelX + panelW - 28, y: panelY + 308 }], 'rgba(255,255,255,0.16)', 1);
      Renderer.drawText('攻击', infoX, panelY + 334, { fontSize: 16, color: COLORS.grayMid });
      Renderer.drawText(gachaRevealState.baseStats.atk || 0, infoX, panelY + 360, { fontSize: 27, color: COLORS.white, bold: true });
      Renderer.drawText('防御', infoX + 104, panelY + 334, { fontSize: 16, color: COLORS.grayMid });
      Renderer.drawText(gachaRevealState.baseStats.def || 0, infoX + 104, panelY + 360, { fontSize: 27, color: COLORS.white, bold: true });
      Renderer.drawText('生命', infoX + 208, panelY + 334, { fontSize: 16, color: COLORS.grayMid });
      Renderer.drawText(gachaRevealState.baseStats.hp || 0, infoX + 208, panelY + 360, { fontSize: 27, color: COLORS.white, bold: true });
      Renderer.drawText('基础战力 ' + gachaRevealState.power, infoX, panelY + 426, { fontSize: 20, color: COLORS.amber, bold: true });

      var traitY = panelY + 548;
      Renderer.drawRoundRect(panelX + 28, traitY, panelW - 56, 176, 7, 'rgba(255,255,255,0.045)', 'rgba(255,255,255,0.16)');

      if (gachaRevealState.trait) {
        var previewMember = { star: 1, trait: gachaRevealState.trait, traits: gachaRevealState.traits };
        var previewUnlocked = MemberSystem.getUnlockedTraits(previewMember);
        var previewLocked = MemberSystem.getLockedTraits(previewMember);
        drawTraitIcon(gachaRevealState.source, panelX + 48, traitY + 24, 70, rarityColor);
        Renderer.drawText('初始特质 ' + previewUnlocked.length + ' / 总特质 ' + gachaRevealState.traits.length, panelX + 138, traitY + 28, {
          fontSize: 22, color: rarityColor, bold: true
        });
        Renderer.drawText(previewUnlocked.map(function (item) { return item.name; }).join(' · '), panelX + 138, traitY + 70, {
          fontSize: 19, color: COLORS.white, bold: true, maxWidth: panelW - 196
        });
        if (previewLocked.length > 0) {
          Renderer.drawText('升星待解锁  ' + previewLocked.map(function (item) { return item.unlockStar + '★ ' + item.name; }).join('  '), panelX + 138, traitY + 111, {
            fontSize: 16, color: COLORS.grayMid, maxWidth: panelW - 196
          });
        }
      }

      var resultY = panelY + 748;
      Renderer.drawRoundRect(panelX + 28, resultY, panelW - 56, 126, 7,
        gachaRevealState.duplicate ? 'rgba(151,76,57,0.18)' : 'rgba(74,124,89,0.2)',
        gachaRevealState.duplicate ? COLORS.danger : COLORS.success);
      if (gachaRevealState.duplicate) {
        var fragmentReason = gachaRevealState.capacityFull ? '宿舍已满' : '重复角色';
        var starCost = StarSystem.getUpgradeCost(revealMember);
        Renderer.drawText(fragmentReason + ' · 已转化角色碎片 +' + gachaRevealState.fragments, panelX + 52, resultY + 22, {
          fontSize: 21, color: COLORS.danger, bold: true
        });
        Renderer.drawText(starCost ? '升星进度  ' + gachaRevealState.totalFragments + ' / ' + starCost : '该角色已达到五星', panelX + 52, resultY + 66, {
          fontSize: 19, color: COLORS.grayLight
        });
      } else {
        Renderer.drawText('NEW SURVIVOR', panelX + 52, resultY + 22, {
          fontSize: 15, color: COLORS.success, bold: true
        });
        Renderer.drawText('已加入营地小队 · 初始星级 1 星', panelX + 52, resultY + 57, {
          fontSize: 22, color: COLORS.white, bold: true
        });
      }

      if (gachaRevealState.desc) {
        Renderer.drawText(gachaRevealState.desc, panelX + 38, panelY + 910, {
          fontSize: 20, color: COLORS.grayLight, maxWidth: panelW - 76
        });
      }

      Renderer.drawRoundRect(panelX + 38, panelY + panelH - 90, panelW - 76, 64, 7, COLORS.danger, null);
      Renderer.drawText(gachaRevealState.actionLabel, cx, panelY + panelH - 58, {
        fontSize: 24, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
    };

    gachaOverlayActive = true;
  }

  function showGachaSummary(results) {
    closeGachaOverlay();
    var panelX = 24;
    var panelY = 76;
    var panelW = 702;
    var panelH = 1172;
    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_ok', panelX + 38, panelY + panelH - 86, panelW - 76, 60, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_close', panelX + panelW - 66, panelY + 12, 52, 52, closeGachaOverlay);
    Input.addTouchRegion('dialog_btn_gacha_panel', panelX, panelY, panelW, panelH, function() {});
    gachaRevealState = { phase: 'summary', elapsed: 0, results: results };
    gachaOverlayRender = function () {
      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.8)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 8, 'rgba(18,24,22,0.99)', COLORS.panelBorder);
      Renderer.fillRect(panelX, panelY, 7, panelH, COLORS.amber);
      Renderer.drawText('RECRUITMENT LOG', panelX + 28, panelY + 20, { fontSize: 14, color: COLORS.amber, bold: true });
      Renderer.drawText('本次接收  ' + results.length + ' 个幸存者信号', panelX + 28, panelY + 48, { fontSize: 27, color: COLORS.white, bold: true });
      Renderer.drawRoundRect(panelX + panelW - 66, panelY + 12, 52, 52, 6, COLORS.surfaceRaised, 'rgba(255,255,255,0.16)');
      Renderer.drawLine([{ x: panelX + panelW - 50, y: panelY + 28 }, { x: panelX + panelW - 30, y: panelY + 48 }], COLORS.grayLight, 3);
      Renderer.drawLine([{ x: panelX + panelW - 30, y: panelY + 28 }, { x: panelX + panelW - 50, y: panelY + 48 }], COLORS.grayLight, 3);

      var cardW = 315;
      var cardH = 162;
      var gapX = 16;
      var gapY = 12;
      for (var i = 0; i < results.length; i++) {
        var result = results[i];
        var charId = result.charId || result.id;
        var source = findCharacterById(charId) || result;
        var rarity = result.rarity || source.rarity || 'N';
        var color = RARITY_BG[rarity] || COLORS.grayMid;
        var col = i % 2;
        var row = Math.floor(i / 2);
        var x = panelX + 28 + col * (cardW + gapX);
        var y = panelY + 112 + row * (cardH + gapY);
        Renderer.drawRoundRect(x, y, cardW, cardH, 6, COLORS.surfaceRaised, color);
        drawCharacterPortrait(source, x + 8, y + 8, 104, cardH - 16, 4);
        Renderer.drawText(rarity, x + 126, y + 14, { fontSize: 15, color: color, bold: true });
        var summaryMember = findMemberByCharId(charId) || { star: 1 };
        drawRatedName(result.name || source.name, StarSystem.getStarsText(summaryMember), x + 126, y + 42, 174, 22, 12);
        Renderer.drawText(result.duplicate ? '碎片 +' + (result.fragments || 0) : '新成员', x + 126, y + 94, {
          fontSize: 18, color: result.duplicate ? COLORS.danger : COLORS.success, bold: true
        });
      }
      Renderer.drawRoundRect(panelX + 38, panelY + panelH - 86, panelW - 76, 60, 7, COLORS.danger, null);
      Renderer.drawText('收下全部', DW / 2, panelY + panelH - 56, { fontSize: 24, color: COLORS.white, align: 'center', baseline: 'middle', bold: true });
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

  function formatOwnedCost(cost) {
    var inventory = state.inventory || {};
    var parts = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var label = MATERIAL_NAMES[keys[i]] || keys[i];
      parts.push(label + '×' + (inventory[keys[i]] || 0));
    }
    return parts.join(' ');
  }

  function formatMissingCost(cost) {
    var inventory = state.inventory || {};
    var parts = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var owned = inventory[keys[i]] || 0;
      var required = cost[keys[i]];
      if (owned >= required) continue;
      var label = MATERIAL_NAMES[keys[i]] || keys[i];
      parts.push(label + ' ' + owned + '/' + required + '（缺' + (required - owned) + '）');
    }
    return parts.length > 0 ? parts.join(' · ') : '材料不足';
  }

  function handleTeam() {
    var members = state.members || [];
    if (members.length === 0) {
      UI.showDialog({ title: '小队', message: '当前没有队员。', buttons: [{ text: '确定' }] });
      return;
    }
    showTeamCards(members);
  }

  function showTeamCards(members) {
    var panelW = 702;
    var panelH = 1182;
    var panelX = (DW - panelW) / 2;
    var panelY = 76;
    var cardH = 286;
    var cardGap = 14;
    var closeSize = 56;
    var closeX = panelX + panelW - closeSize - 10;
    var closeY = panelY + 10;
    var listX = panelX + 12;
    var listY = panelY + 234;
    var listW = panelW - 24;
    var listH = panelH - 250;
    var upgradeButtonX = panelX + 364;
    var upgradeButtonY = panelY + 18;
    var upgradeButtonW = 252;
    var upgradeButtonH = 48;
    var filterX = panelX + 12;
    var filterY = panelY + 88;
    var filterGap = 10;
    var filterW = (panelW - 34) / 2;
    var filterH = 52;

    var sortLabels = {
      'default': '默认顺序', 'star_desc': '星级从高到低', 'star_asc': '星级从低到高',
      'power_desc': '战力从高到低', 'power_asc': '战力从低到高'
    };
    var statusLabels = {
      all: '全部状态', idle: '空闲', mission: '任务中', guard: '守卫中',
      injured: '受伤', growing: '成长中', resting: '休息中'
    };

    function getVisibleMembers() {
      return TeamViewSystem.apply(state, members, teamViewState);
    }

    function reopenTeam() {
      showTeamCards(state.members || []);
    }

    function openFilterPanel(title, items, key) {
      closeTeamOverlay();
      UI.showSelectionPanel({
        title: title,
        items: items,
        selectedIds: [String(teamViewState[key])],
        cardHeight: 126,
        confirmText: '应用',
        onCancel: reopenTeam,
        onConfirm: function (selected) {
          teamViewState[key] = selected[0].value;
          reopenTeam();
        }
      });
    }

    function openSortFilter() {
      var values = ['default', 'star_desc', 'star_asc', 'power_desc', 'power_asc'];
      openFilterPanel('小队排序', values.map(function (value) {
        return {
          id: value, value: value, title: sortLabels[value],
          subtitle: value === 'default' ? '保持角色原有顺序' : (value.indexOf('star') === 0 ? '按角色当前星级排列' : '按角色当前综合战力排列')
        };
      }), 'sort');
    }

    function openStarFilter() {
      var items = [{ id: '0', value: 0, title: '全部星级', subtitle: '不限制角色星级' }];
      for (var star = 1; star <= StarSystem.getMaxStar(); star++) {
        items.push({ id: String(star), value: star, title: star + '星角色', subtitle: '仅显示当前为' + star + '星的角色' });
      }
      openFilterPanel('筛选星级', items, 'star');
    }

    function openTraitFilter() {
      var names = TeamViewSystem.getTraitNames(members);
      var items = [{ id: 'all', value: 'all', title: '全部特质', subtitle: '不限制已解锁特质' }];
      for (var i = 0; i < names.length; i++) {
        items.push({ id: names[i], value: names[i], title: names[i], subtitle: '仅显示已解锁该特质的角色' });
      }
      openFilterPanel('筛选特质', items, 'trait');
    }

    function openStatusFilter() {
      var values = ['all', 'idle', 'mission', 'guard', 'injured', 'growing', 'resting'];
      openFilterPanel('筛选人物状态', values.map(function (value) {
        return { id: value, value: value, title: statusLabels[value], subtitle: value === 'all' ? '不限制人物状态' : '仅显示' + statusLabels[value] + '角色' };
      }), 'status');
    }

    function resetTeamFilters() {
      teamViewState = { sort: 'default', star: 0, trait: 'all', status: 'all' };
      showTeamCards(state.members || []);
    }

    function getUpgradeableMembers() {
      return members.filter(function (member) {
        return StarSystem.canUpgrade(state, member);
      });
    }

    function upgradeAllMembers() {
      var result = StarSystem.upgradeAll(state, members);
      if (!result.success) return;
      Storage.save(state);
      closeTeamOverlay();
      var details = result.members.map(function (entry) {
        return entry.name + '  ' + entry.previousStar + '★ → ' + entry.star + '★' +
          (entry.upgrades > 1 ? '（连续' + entry.upgrades + '次）' : '');
      });
      UI.showDialog({
        title: '一键升星完成',
        message: '已为' + result.memberCount + '名角色完成' + result.upgrades + '次升星，消耗' + result.spent + '枚角色碎片。\n\n' + details.join('\n'),
        buttons: [{ text: '返回小队', callback: function () { showTeamCards(state.members || []); } }]
      });
    }

    var oldIds = [
      'dialog_overlay', 'dialog_btn_team_panel', 'dialog_btn_tclose', 'dialog_btn_team_upgrade_all',
      'dialog_btn_team_sort', 'dialog_btn_team_star_filter', 'dialog_btn_team_trait_filter',
      'dialog_btn_team_status_filter', 'dialog_btn_team_filter_reset'
    ];
    for (var r = 0; r < oldIds.length; r++) Input.removeTouchRegion(oldIds[r]);
    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, closeTeamOverlay);
    Input.addTouchRegion('dialog_btn_tclose', closeX, closeY, closeSize, closeSize, closeTeamOverlay);
    if (getUpgradeableMembers().length > 0) {
      Input.addTouchRegion('dialog_btn_team_upgrade_all', upgradeButtonX, upgradeButtonY, upgradeButtonW, upgradeButtonH, upgradeAllMembers);
    }
    Input.addTouchRegion('dialog_btn_team_sort', filterX, filterY, filterW, filterH, openSortFilter);
    Input.addTouchRegion('dialog_btn_team_star_filter', filterX + filterW + filterGap, filterY, filterW, filterH, openStarFilter);
    Input.addTouchRegion('dialog_btn_team_trait_filter', filterX, filterY + filterH + 8, filterW, filterH, openTraitFilter);
    Input.addTouchRegion('dialog_btn_team_status_filter', filterX + filterW + filterGap, filterY + filterH + 8, filterW, filterH, openStatusFilter);
    Input.addTouchRegion('dialog_btn_team_filter_reset', panelX + panelW - 94, panelY + 201, 72, 28, resetTeamFilters);
    Input.addTouchRegion('dialog_btn_team_panel', panelX, panelY, panelW, panelH, function() {});

    function drawMemberCard(m, cx, cy, cw) {
      var rarBg = RARITY_BG[m.rarity] || '#555';
      var canUpgrade = StarSystem.canUpgrade(state, m);
      Renderer.drawRoundRect(cx, cy, cw, cardH, 7,
        canUpgrade ? 'rgba(52,48,29,0.98)' : COLORS.surfaceRaised,
        canUpgrade ? COLORS.amber : rarBg);
      if (canUpgrade) {
        Renderer.fillRect(cx, cy + 8, 7, cardH - 16, COLORS.amber);
        Renderer.drawLine([{ x: cx + 12, y: cy + 4 }, { x: cx + cw - 12, y: cy + 4 }], COLORS.amber, 3);
      }

      var avW = 164;
      var avH = cardH - 20;
      drawCharacterPortrait(m, cx + 10, cy + 10, avW, avH, 6);

      var ix = cx + avW + 28;
      var infoW = cw - avW - 42;
      var memberAge = m.age || 25;
      drawRatedName(m.name, StarSystem.getStarsText(m), ix, cy + 17, infoW - 150, 24, 15);
      Renderer.drawText(memberAge + '岁 · ' + (SPECIALTY_NAMES[m.specialty] || m.specialty || '无') + '专精', cx + cw - 14, cy + 20, {
        fontSize: 16, color: COLORS.grayLight, align: 'right'
      });

      var hasInjury = !!m.injury;
      var normalizedStatus = hasInjury ? 'injured' : (m.status || 'idle');
      if (!hasInjury && normalizedStatus === 'injured') normalizedStatus = 'idle';
      var sText = MEMBER_STATUS_NAMES[normalizedStatus] || normalizedStatus || '空闲';
      if (hasInjury) sText += '（' + (INJURY_NAMES[m.injury] || m.injury) + '）';
      var sColor = normalizedStatus === 'idle' ? COLORS.success : (hasInjury ? COLORS.danger : COLORS.amber);
      Renderer.drawText(sText + '  体力 ' + Math.floor(m.stamina || 0) + '  士气 ' + Math.floor(m.morale || 0), ix, cy + 53, {
        fontSize: 17, color: sColor, maxWidth: canUpgrade ? infoW - 106 : infoW
      });
      if (canUpgrade) {
        Renderer.drawRoundRect(cx + cw - 104, cy + 46, 90, 32, 5, COLORS.amber, null);
        Renderer.drawText('可升星 ↑', cx + cw - 59, cy + 62, {
          fontSize: 15, color: COLORS.bgDeep, align: 'center', baseline: 'middle', bold: true
        });
      }

      var es = MemberSystem.getEffectiveStats(m, state);
      var cp = MemberSystem.getCombatPower(m, state);
      Renderer.drawText('攻击 ' + es.atk + '   防御 ' + es.def + '   生命 ' + MemberSystem.getCurrentHealth(m, state) + '/' + es.hp + '   战力 ' + cp, ix, cy + 84, {
        fontSize: 17, color: COLORS.grayLight, maxWidth: infoW
      });
      Renderer.drawLine([{ x: ix, y: cy + 119 }, { x: cx + cw - 14, y: cy + 119 }], 'rgba(197,195,185,0.16)', 1);
      Renderer.drawText('性格', ix, cy + 133, { fontSize: 15, color: COLORS.grayMid, bold: true });
      Renderer.drawText(m.personality || '沉着务实', ix + 52, cy + 131, {
        fontSize: 17, color: COLORS.white, maxWidth: infoW - 52
      });

      var memberTraits = MemberSystem.getTraits(m);
      var unlockedTraits = MemberSystem.getUnlockedTraits(m);
      Renderer.drawText('特质档案  ' + unlockedTraits.length + '/' + memberTraits.length, ix, cy + 153, { fontSize: 14, color: COLORS.grayMid, bold: true });
      for (var traitIndex = 0; traitIndex < memberTraits.length; traitIndex++) {
        var cardTrait = memberTraits[traitIndex];
        var cardTraitLocked = (cardTrait.unlockStar || 1) > StarSystem.getStar(m);
        var cardTraitX = ix + traitIndex * 72;
        drawTraitIcon(m, cardTraitX, cy + 177, 52, rarBg, cardTrait, cardTraitLocked);
        Renderer.drawText(cardTrait.name, cardTraitX + 26, cy + 237, {
          fontSize: 11, color: cardTraitLocked ? COLORS.grayMid : COLORS.grayLight, align: 'center', bold: !cardTraitLocked, maxWidth: 64
        });
      }
      var cardEquipment = m.equipment || {};
      Renderer.drawText('武器 ' + (cardEquipment.weapon ? cardEquipment.weapon.name : '未装备') + ' · 护甲 ' + (cardEquipment.armor ? cardEquipment.armor.name : '未装备'), ix, cy + cardH - 29, {
        fontSize: 13, color: COLORS.grayMid
      });
      Renderer.drawRoundRect(cx + cw - 54, cy + cardH - 34, 40, 22, 3, rarBg, null);
      Renderer.drawText(m.rarity || 'N', cx + cw - 34, cy + cardH - 23, {
        fontSize: 13, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
    }

    teamList = List.create({
      x: listX,
      y: listY,
      w: listW,
      h: listH,
      itemHeight: cardH + cardGap,
      renderItem: function(member, index, x, y, w) {
        drawMemberCard(member, x, y + 2, w - 10);
      },
      onItemTap: function(member) {
        closeTeamOverlay();
        showStarPanel(member);
      }
    });
    teamList.setItems(getVisibleMembers());

    teamOverlayRender = function() {
      var upgradeableCount = getUpgradeableMembers().length;
      var visibleMembers = getVisibleMembers();
      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.74)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 8, COLORS.bgDeep, COLORS.panelBorder);
      Renderer.drawText('幸存者档案', panelX + 24, panelY + 24, {
        fontSize: 28, color: COLORS.white, bold: true
      });
      Renderer.drawText(members.length + '/' + ResidenceSystem.getCapacity(state), panelX + 228, panelY + 30, {
        fontSize: 19, color: COLORS.grayMid
      });
      Renderer.drawRoundRect(upgradeButtonX, upgradeButtonY, upgradeButtonW, upgradeButtonH, 6,
        upgradeableCount > 0 ? COLORS.danger : COLORS.grayDark,
        upgradeableCount > 0 ? COLORS.amber : 'rgba(255,255,255,0.1)');
      Renderer.drawText(upgradeableCount > 0 ? '↑ 一键升星 · ' + upgradeableCount + '人' : '暂无可升星角色',
        upgradeButtonX + upgradeButtonW / 2, upgradeButtonY + upgradeButtonH / 2, {
          fontSize: 17, color: upgradeableCount > 0 ? COLORS.white : COLORS.grayMid,
          align: 'center', baseline: 'middle', bold: true, maxWidth: upgradeButtonW - 20
        });
      Renderer.drawRoundRect(closeX, closeY, closeSize, closeSize, 6, COLORS.surfaceRaised, 'rgba(174,157,111,0.34)');
      Renderer.drawLine([{ x: closeX + 18, y: closeY + 18 }, { x: closeX + 38, y: closeY + 38 }], COLORS.grayLight, 3);
      Renderer.drawLine([{ x: closeX + 38, y: closeY + 18 }, { x: closeX + 18, y: closeY + 38 }], COLORS.grayLight, 3);
      function drawFilterButton(x, y, icon, label, value, active) {
        Renderer.drawRoundRect(x, y, filterW, filterH, 5,
          active ? 'rgba(77,91,64,0.72)' : COLORS.surfaceRaised,
          active ? COLORS.success : 'rgba(174,157,111,0.25)');
        Renderer.drawText(icon, x + 18, y + filterH / 2, {
          fontSize: 18, color: active ? COLORS.success : COLORS.amber, baseline: 'middle', bold: true
        });
        Renderer.drawText(label, x + 46, y + 8, { fontSize: 12, color: COLORS.grayMid, bold: true });
        Renderer.drawText(value + '  ▾', x + 46, y + 27, {
          fontSize: 16, color: COLORS.white, bold: true, maxWidth: filterW - 62
        });
      }
      drawFilterButton(filterX, filterY, '⇅', '排序', sortLabels[teamViewState.sort], teamViewState.sort !== 'default');
      drawFilterButton(filterX + filterW + filterGap, filterY, '★', '星级', teamViewState.star ? teamViewState.star + '星' : '全部星级', !!teamViewState.star);
      drawFilterButton(filterX, filterY + filterH + 8, '◆', '特质', teamViewState.trait === 'all' ? '全部特质' : teamViewState.trait, teamViewState.trait !== 'all');
      drawFilterButton(filterX + filterW + filterGap, filterY + filterH + 8, '●', '状态', statusLabels[teamViewState.status], teamViewState.status !== 'all');
      Renderer.drawText('显示 ' + visibleMembers.length + ' / ' + members.length + ' 名角色', panelX + 18, panelY + 205, {
        fontSize: 14, color: visibleMembers.length === 0 ? COLORS.danger : COLORS.grayMid, bold: true
      });
      Renderer.drawText('重置', panelX + panelW - 58, panelY + 205, {
        fontSize: 14, color: COLORS.amber, align: 'center', bold: true
      });
      if (visibleMembers.length === 0) {
        Renderer.drawText('没有符合当前条件的角色', DW / 2, listY + 118, {
          fontSize: 21, color: COLORS.grayMid, align: 'center', bold: true
        });
      }
      teamList.render();
    };
    teamOverlayActive = true;
  }

  var teamOverlayRender = null;
  var teamOverlayActive = false;

  function closeTeamOverlay() {
    teamOverlayActive = false;
    teamOverlayRender = null;
    if (teamList) teamList.destroy();
    teamList = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_team_panel');
    Input.removeTouchRegion('dialog_btn_tclose');
    Input.removeTouchRegion('dialog_btn_team_upgrade_all');
    Input.removeTouchRegion('dialog_btn_team_sort');
    Input.removeTouchRegion('dialog_btn_team_star_filter');
    Input.removeTouchRegion('dialog_btn_team_trait_filter');
    Input.removeTouchRegion('dialog_btn_team_status_filter');
    Input.removeTouchRegion('dialog_btn_team_filter_reset');
  }

  function showStarPanel(member) {
    closeStarOverlay();
    closeGachaOverlay();
    var panelX = 24;
    var panelY = 76;
    var panelW = 702;
    var panelH = 1172;
    starOverlayState = { member: member, notice: '' };

    function closeAndReturnToTeam() {
      closeStarOverlay();
      showTeamCards(state.members || []);
    }

    function clearStarRegions() {
      Input.removeTouchRegion('dialog_overlay');
      Input.removeTouchRegion('dialog_btn_star_upgrade');
      Input.removeTouchRegion('dialog_btn_star_close');
      Input.removeTouchRegion('dialog_btn_star_panel');
      Input.removeTouchRegion('dialog_btn_member_weapon');
      Input.removeTouchRegion('dialog_btn_member_armor');
      for (var clearTraitIndex = 0; clearTraitIndex < 4; clearTraitIndex++) {
        Input.removeTouchRegion('dialog_btn_star_trait_' + clearTraitIndex);
      }
    }

    function getEquipmentBonusText(item) {
      if (!item) return '当前槽位为空';
      var parts = [];
      var keys = Object.keys(item.bonus || {});
      for (var i = 0; i < keys.length; i++) {
        parts.push((EQUIPMENT_BONUS_NAMES[keys[i]] || keys[i]) + '+' + item.bonus[keys[i]]);
      }
      return parts.length > 0 ? parts.join('  ') : '无额外属性';
    }

    function openEquipmentEditor(slot) {
      if (member.status === 'mission') {
        starOverlayState.notice = '任务中的成员无法调整装备';
        return;
      }
      var equipment = member.equipment || {};
      var current = equipment[slot];
      var equipmentOptions = InventorySystem.getEquipmentOptions(state, slot);
      var slotLabel = slot === 'weapon' ? '武器' : '护甲';
      var items = [];
      for (var i = 0; i < equipmentOptions.length; i++) {
        var option = equipmentOptions[i];
        var item = option.item;
        var isCurrent = option.ownerId === member.id;
        items.push({
          id: (option.location === 'equipped' ? 'member_' + option.ownerId + '_' : 'bag_') + (item.instanceId || item.id + '_' + i),
          value: {
            action: isCurrent ? 'unequip' : 'equip',
            itemId: item.instanceId || item.id,
            sourceMemberId: option.ownerId
          },
          title: item.name,
          badge: isCurrent ? '卸' : (option.locked ? '锁' : (item.tier || 'N')),
          badgeColor: isCurrent ? COLORS.danger : (RARITY_BG[item.tier] || RARITY_BG.N),
          subtitle: isCurrent
            ? '当前由' + member.name + '装备 · 点击卸下'
            : (option.location === 'equipped'
              ? '由' + option.owner + '装备' + (option.locked ? ' · 任务中锁定' : ' · 选择后转移')
              : '仓库中 · 可直接装备'),
          lines: [item.desc || '营地装备', getEquipmentBonusText(item), item.firearm ? '弹药库存 ' + (state.inventory[item.ammoType] || 0) : '无需弹药'],
          disabled: option.locked && !isCurrent,
          disabledReason: '任务中成员的装备无法转移'
        });
      }
      clearStarRegions();
      if (items.length === 0) {
        UI.showDialog({
          title: slotLabel + '装备',
          message: '仓库中没有可用' + slotLabel + '。可前往维修工坊制造装备。',
          buttons: [{ text: '返回档案', callback: registerStarRegions }]
        });
        return;
      }
      UI.showSelectionPanel({
        title: member.name + ' · ' + slotLabel,
        items: items,
        confirmText: '应用装备',
        onCancel: registerStarRegions,
        onConfirm: function (selected) {
          var command = selected[0].value;
          var result = command.action === 'unequip'
            ? InventorySystem.unequipMember(state, member.id, slot)
            : InventorySystem.equipMember(state, member.id, command.itemId, slot, command.sourceMemberId);
          starOverlayState.notice = result.success
            ? (command.action === 'unequip'
              ? slotLabel + '已卸下并放回仓库'
              : '已装备' + result.equipped.name + (result.sourceMember ? ' · 来自' + result.sourceMember.name : ''))
            : result.reason;
          if (result.success) Storage.save(state);
          registerStarRegions();
        }
      });
    }

    function registerStarRegions() {
      clearStarRegions();
      Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, closeAndReturnToTeam);
      if (StarSystem.canUpgrade(state, member)) {
        Input.addTouchRegion('dialog_btn_star_upgrade', panelX + 38, panelY + panelH - 90, panelW - 76, 64, function () {
          var result = StarSystem.upgrade(state, member);
          if (!result.success) return;
          Storage.save(state);
          starOverlayState.notice = '升星成功 · ' + result.unlock;
          registerStarRegions();
        });
      }
      Input.addTouchRegion('dialog_btn_star_close', panelX + panelW - 66, panelY + 12, 52, 52, closeAndReturnToTeam);
      var traits = MemberSystem.getTraits(member);
      function addTraitRegion(trait, traitIndex) {
        Input.addTouchRegion('dialog_btn_star_trait_' + traitIndex, panelX + 268 + traitIndex * 72, panelY + 316, 62, 82, function () {
          var locked = (trait.unlockStar || 1) > StarSystem.getStar(member);
          clearStarRegions();
          UI.showDialog({
            title: trait.name,
            message: trait.desc + '\n\n' + (locked ? '解锁条件：角色达到 ' + trait.unlockStar + ' 星' : '当前状态：已解锁，效果已生效'),
            buttons: [{ text: '返回', callback: registerStarRegions }]
          });
        });
      }
      for (var traitIndex = 0; traitIndex < traits.length; traitIndex++) addTraitRegion(traits[traitIndex], traitIndex);
      if (member.status !== 'mission') {
        Input.addTouchRegion('dialog_btn_member_weapon', panelX + 28, panelY + 984, 316, 66, function () {
          openEquipmentEditor('weapon');
        });
        Input.addTouchRegion('dialog_btn_member_armor', panelX + 358, panelY + 984, 316, 66, function () {
          openEquipmentEditor('armor');
        });
      }
      Input.addTouchRegion('dialog_btn_star_panel', panelX, panelY, panelW, panelH, function() {});
    }

    registerStarRegions();
    starOverlayRender = function () {
      if (!starOverlayState) return;
      var currentStar = StarSystem.getStar(member);
      var maxStar = StarSystem.getMaxStar();
      var nextStar = Math.min(maxStar, currentStar + 1);
      var currentBonus = StarSystem.getBonus(currentStar);
      var nextBonus = StarSystem.getBonus(nextStar);
      var cost = StarSystem.getUpgradeCost(currentStar);
      var fragments = StarSystem.getFragments(state, member);
      var canUpgrade = StarSystem.canUpgrade(state, member);
      var rarityColor = RARITY_BG[member.rarity] || COLORS.grayMid;

      Renderer.fillRect(0, 0, DW, Renderer.designHeight, 'rgba(0,0,0,0.8)');
      Renderer.drawRoundRect(panelX, panelY, panelW, panelH, 8, 'rgba(18,24,22,0.99)', rarityColor);
      Renderer.fillRect(panelX, panelY, 7, panelH, rarityColor);
      Renderer.drawText('SURVIVOR DOSSIER', panelX + 28, panelY + 20, { fontSize: 14, color: COLORS.amber, bold: true });
      Renderer.drawText('幸存者档案', panelX + 28, panelY + 46, { fontSize: 29, color: COLORS.white, bold: true });
      Renderer.drawRoundRect(panelX + panelW - 66, panelY + 12, 52, 52, 6, COLORS.surfaceRaised, 'rgba(255,255,255,0.16)');
      Renderer.drawLine([{ x: panelX + panelW - 50, y: panelY + 28 }, { x: panelX + panelW - 30, y: panelY + 48 }], COLORS.grayLight, 3);
      Renderer.drawLine([{ x: panelX + panelW - 30, y: panelY + 28 }, { x: panelX + panelW - 50, y: panelY + 48 }], COLORS.grayLight, 3);

      drawCharacterPortrait(member, panelX + 28, panelY + 118, 210, 270, 7);
      drawRatedName(member.name, StarSystem.getStarsText(member), panelX + 268, panelY + 134, 370, 37, 18);
      Renderer.drawText((member.rarity || 'N') + ' · ' + (SPECIALTY_NAMES[member.specialty] || member.specialty || '无') + '专精', panelX + 268, panelY + 194, {
        fontSize: 19, color: rarityColor, bold: true
      });
      Renderer.drawText('当前战力 ' + MemberSystem.getCombatPower(member, state), panelX + panelW - 36, panelY + 194, {
        fontSize: 18, color: COLORS.white, align: 'right', bold: true
      });
      Renderer.drawText(member.personality || '沉着务实', panelX + 268, panelY + 242, { fontSize: 19, color: COLORS.grayLight, maxWidth: 370 });
      var allMemberTraits = MemberSystem.getTraits(member);
      Renderer.drawText('特质档案  ' + MemberSystem.getUnlockedTraits(member).length + '/' + allMemberTraits.length, panelX + 268, panelY + 286, {
        fontSize: 16, color: rarityColor, bold: true, maxWidth: 370
      });
      for (var traitIndex = 0; traitIndex < allMemberTraits.length; traitIndex++) {
        var panelTrait = allMemberTraits[traitIndex];
        var traitLocked = (panelTrait.unlockStar || 1) > currentStar;
        var traitX = panelX + 268 + traitIndex * 72;
        drawTraitIcon(member, traitX, panelY + 316, 54, rarityColor, panelTrait, traitLocked);
        Renderer.drawText(panelTrait.name, traitX + 27, panelY + 380, {
          fontSize: 11, color: traitLocked ? COLORS.grayMid : COLORS.grayLight, align: 'center', bold: !traitLocked, maxWidth: 66
        });
      }

      var progressY = panelY + 420;
      Renderer.drawRoundRect(panelX + 28, progressY, panelW - 56, 142, 7, 'rgba(255,255,255,0.045)', 'rgba(174,157,111,0.3)');
      Renderer.drawText(currentStar >= maxStar ? '已达到最高星级' : currentStar + ' 星  →  ' + nextStar + ' 星', panelX + 52, progressY + 20, {
        fontSize: 25, color: currentStar >= maxStar ? COLORS.success : COLORS.white, bold: true
      });
      Renderer.drawText(currentStar >= maxStar ? '该角色的全部能力均已解锁' : '角色碎片  ' + fragments + ' / ' + cost, panelX + panelW - 52, progressY + 23, {
        fontSize: 20, color: fragments >= cost ? COLORS.success : COLORS.amber, align: 'right', bold: true
      });
      Renderer.drawRoundRect(panelX + 52, progressY + 86, panelW - 104, 12, 6, COLORS.grayDark, null);
      if (currentStar >= maxStar || fragments > 0) {
        var progress = currentStar >= maxStar ? 1 : Math.min(1, fragments / cost);
        Renderer.drawRoundRect(panelX + 52, progressY + 86, Math.max(12, (panelW - 104) * progress), 12, 6,
          progress >= 1 ? COLORS.success : COLORS.amber, null);
      }

      Renderer.drawText('升星效果预览', panelX + 28, panelY + 592, { fontSize: 23, color: COLORS.white, bold: true });
      var rows = [
        { label: '基础属性', current: '+' + currentBonus.statPercent + '%', next: '+' + nextBonus.statPercent + '%' },
        { label: '专属特质', current: Math.round(currentBonus.traitMultiplier * 100) + '%', next: Math.round(nextBonus.traitMultiplier * 100) + '%' },
        { label: '解锁能力', current: currentStar >= maxStar ? '全部解锁' : '未解锁', next: currentStar >= maxStar ? '全部解锁' : StarSystem.getUnlock(nextStar, member) }
      ];
      for (var i = 0; i < rows.length; i++) {
        var rowY = panelY + 636 + i * 116;
        Renderer.drawRoundRect(panelX + 28, rowY, panelW - 56, 98, 6, COLORS.surfaceRaised, 'rgba(255,255,255,0.13)');
        Renderer.drawText(rows[i].label, panelX + 50, rowY + 17, { fontSize: 17, color: COLORS.grayMid, bold: true });
        Renderer.drawText(rows[i].current, panelX + 50, rowY + 51, { fontSize: 21, color: COLORS.grayLight, bold: true, maxWidth: 180 });
        Renderer.drawText('→', panelX + 250, rowY + 54, { fontSize: 25, color: COLORS.amber, align: 'center', baseline: 'middle' });
        Renderer.drawText(rows[i].next, panelX + 286, rowY + 51, { fontSize: i === 2 ? 17 : 22, color: COLORS.success, bold: true, maxWidth: 350 });
      }

      var memberEquipment = member.equipment || {};
      var equipmentLocked = member.status === 'mission';
      var weapon = memberEquipment.weapon;
      var armor = memberEquipment.armor;
      var equipmentY = panelY + 984;
      var weaponLabel = equipmentLocked ? '武器 · 任务中锁定' : '武器';
      if (weapon && weapon.firearm) weaponLabel += ' · 弹药 ' + (state.inventory[weapon.ammoType] || 0);
      Renderer.drawRoundRect(panelX + 28, equipmentY, 316, 66, 6,
        equipmentLocked ? 'rgba(31,35,33,0.92)' : COLORS.surfaceRaised,
        equipmentLocked ? COLORS.grayDark : (weapon ? rarityColor : 'rgba(255,255,255,0.13)'));
      Renderer.drawText(weaponLabel, panelX + 46, equipmentY + 10, {
        fontSize: 13, color: equipmentLocked ? COLORS.grayMid : COLORS.amber, bold: true
      });
      Renderer.drawText(weapon ? weapon.name : '未装备 · 点击选择', panelX + 46, equipmentY + 32, {
        fontSize: 17, color: equipmentLocked ? COLORS.grayMid : COLORS.white, bold: !!weapon
      });
      Renderer.drawRoundRect(panelX + 358, equipmentY, 316, 66, 6,
        equipmentLocked ? 'rgba(31,35,33,0.92)' : COLORS.surfaceRaised,
        equipmentLocked ? COLORS.grayDark : (armor ? rarityColor : 'rgba(255,255,255,0.13)'));
      Renderer.drawText(equipmentLocked ? '护甲 · 任务中锁定' : '护甲', panelX + 376, equipmentY + 10, {
        fontSize: 13, color: equipmentLocked ? COLORS.grayMid : COLORS.amber, bold: true
      });
      Renderer.drawText(armor ? armor.name : '未装备 · 点击选择', panelX + 376, equipmentY + 32, {
        fontSize: 17, color: equipmentLocked ? COLORS.grayMid : COLORS.white, bold: !!armor
      });

      if (starOverlayState.notice) {
        Renderer.drawText(starOverlayState.notice, panelX + 38, panelY + 1058, {
          fontSize: 17, color: COLORS.success, bold: true, maxWidth: panelW - 76
        });
      }
      var buttonColor = canUpgrade ? COLORS.danger : COLORS.grayDark;
      var buttonText = currentStar >= maxStar ? '已达最高星级' : (canUpgrade ? '消耗 ' + cost + ' 碎片升至 ' + nextStar + ' 星' : '碎片不足 · 还差 ' + Math.max(0, cost - fragments));
      Renderer.drawRoundRect(panelX + 38, panelY + panelH - 90, panelW - 76, 64, 7, buttonColor, null);
      Renderer.drawText(buttonText, DW / 2, panelY + panelH - 58, {
        fontSize: 22, color: canUpgrade ? COLORS.white : COLORS.grayLight, align: 'center', baseline: 'middle', bold: true, maxWidth: panelW - 110
      });
    };
  }

  function closeStarOverlay() {
    starOverlayRender = null;
    starOverlayState = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_star_upgrade');
    Input.removeTouchRegion('dialog_btn_star_close');
    Input.removeTouchRegion('dialog_btn_star_panel');
    Input.removeTouchRegion('dialog_btn_member_weapon');
    Input.removeTouchRegion('dialog_btn_member_armor');
    for (var traitIndex = 0; traitIndex < 4; traitIndex++) Input.removeTouchRegion('dialog_btn_star_trait_' + traitIndex);
  }

  function closeGachaOverlay() {
    gachaOverlayActive = false;
    gachaOverlayRender = null;
    gachaRevealState = null;
    Input.removeTouchRegion('dialog_overlay');
    Input.removeTouchRegion('dialog_btn_gacha_ok');
    Input.removeTouchRegion('dialog_btn_gacha_close');
    Input.removeTouchRegion('dialog_btn_gacha_panel');
  }

  function handleBag() {
    UI.showInventoryPanel({
      materials: InventorySystem.getMaterialEntries(state),
      equipment: InventorySystem.getEquipmentEntries(state),
      summary: InventorySystem.getSummary(state)
    });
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
              var DayStart = require('./day-start');
              GameLoop.replaceScene(DayStart.create(loaded));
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
