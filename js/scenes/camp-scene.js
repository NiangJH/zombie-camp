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

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;

// Building definitions
var BUILDING_DEFS = [
  { key: 'tent',      emoji: '⛺', name: '帐篷' },
  { key: 'dormitory', emoji: '🏠', name: '宿舍' },
  { key: 'command',   emoji: '🏢', name: '指挥所' },
  { key: 'radio',     emoji: '📡', name: '电台' },
  { key: 'tower',     emoji: '🗼', name: '哨塔' },
  { key: 'canteen',   emoji: '🍳', name: '食堂' },
  { key: 'workshop',  emoji: '🔨', name: '工坊' },
  { key: 'wall',      emoji: '🧱', name: '围墙' },
];

// Layout constants
var STATUS_BAR_Y = 15;
var STATUS_BAR_H = 70;

var GRID_TOP = 100;
var GRID_BOTTOM = 900;
var GRID_COLS = 2;
var GRID_ROWS = 4;
var GRID_PAD_X = 30;
var GRID_PAD_Y = 20;
var GRID_GAP_X = 20;
var GRID_GAP_Y = 16;

var NAV_Y = 1180;
var NAV_H = 100;
var NAV_PAD_X = 30;
var NAV_GAP = 20;

var NAV_BUTTONS = [
  { id: 'nav_team',    label: '👥小队' },
  { id: 'nav_bag',     label: '📦背包' },
  { id: 'nav_save',    label: '💾存档' },
  { id: 'nav_endday',  label: '🌙结束一天' },
];

var SPECIALTY_NAMES = {
  warrior: '战斗', doctor: '医疗', artisan: '工匠',
  scout: '侦察', chef: '烹饪', leader: '领导',
  shooter: '射击', lucky: '幸运'
};

var RARITY_BG = {
  N: '#555555', R: '#2A5EA8', SR: '#6E3B9E', SSR: '#C77E0A'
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
    renderBuildingGrid();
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
    Renderer.fillRect(0, 0, DW, Renderer.designHeight, COLORS.bgDark);
  }

   function renderStatusBar() {
    Renderer.fillRect(0, 0, DW, STATUS_BAR_Y + STATUS_BAR_H, COLORS.bgDeep);

    // Left: day + time of day
    var dayText = '第' + state.day + '天';
    Renderer.drawText(dayText, 24, STATUS_BAR_Y + 10, {
      fontSize: 32, color: COLORS.white, bold: true,
    });
    Renderer.drawText('☀️白天', 24, STATUS_BAR_Y + 48, {
      fontSize: 22, color: COLORS.amber,
    });

    // Center-right: money and gems
    var moneyText = '💰' + state.money;
    var gemText = '💎' + state.gems;
    Renderer.drawText(gemText, DW - 90, STATUS_BAR_Y + 10, {
      fontSize: 26, color: COLORS.grayLight, align: 'right',
    });
    Renderer.drawText(moneyText, DW - 90, STATUS_BAR_Y + 46, {
      fontSize: 26, color: COLORS.amber, align: 'right',
    });

    // Settings button (top-right)
    Renderer.drawRoundRect(DW - 72, STATUS_BAR_Y + 10, 56, 56, 8, 'rgba(255,255,255,0.1)', COLORS.grayMid);
    Renderer.drawText('⚙️', DW - 44, STATUS_BAR_Y + 38, {
      fontSize: 28, align: 'center', baseline: 'middle',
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

      // Slot background
      var bgColor = locked ? 'rgba(30, 30, 50, 0.7)' : COLORS.panelBg;
      var borderColor = locked ? COLORS.grayDark : COLORS.panelBorder;
      Renderer.drawRoundRect(r.x, r.y, r.w, r.h, 14, bgColor, borderColor);

      var cx = r.x + r.w / 2;

      if (locked) {
        // Locked state
        Renderer.drawText('🔒', cx, r.y + r.h * 0.25, {
          fontSize: 40, color: COLORS.grayMid, align: 'center',
        });
        Renderer.drawText(def.name, cx, r.y + r.h * 0.55, {
          fontSize: 24, color: COLORS.grayMid, align: 'center',
        });
        Renderer.drawText('未解锁', cx, r.y + r.h * 0.78, {
          fontSize: 20, color: COLORS.grayDark, align: 'center',
        });
      } else {
        // Unlocked state
        Renderer.drawText(def.emoji, cx, r.y + r.h * 0.18, {
          fontSize: 44, align: 'center',
        });
        Renderer.drawText(def.name, cx, r.y + r.h * 0.55, {
          fontSize: 26, color: COLORS.white, align: 'center', bold: true,
        });
        Renderer.drawText('Lv.' + level, cx, r.y + r.h * 0.78, {
          fontSize: 20, color: COLORS.amber, align: 'center',
        });
      }
    }
  }

  function renderNavBar() {
    // Nav background strip
    Renderer.fillRect(0, NAV_Y - 12, DW, NAV_H + 24, COLORS.bgDeep);

    for (var i = 0; i < NAV_BUTTONS.length; i++) {
      var btn = NAV_BUTTONS[i];
      var r = getNavRect(i);
      Renderer.drawRoundRect(r.x, r.y, r.w, r.h, 12, COLORS.panelBg, COLORS.panelBorder);
      Renderer.drawText(btn.label, r.x + r.w / 2, r.y + r.h / 2, {
        fontSize: 28, color: COLORS.white, align: 'center', baseline: 'middle', bold: true,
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
          title: data.emoji + ' 建造' + data.name,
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
          title: '🔒 ' + data.name,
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
      var patients = (building.patients || []).length;
      lines.push('治疗中: ' + patients + ' / ' + (levelData.treatSlots || 1));
    } else if (key === 'command') {
      var active = (state.activeMissions || []).length;
      var slots = levelData.missionSlots || 1;
      lines.push('进行中: ' + active + ' / ' + slots);
      buttons.push({ text: '派遣', callback: function () { handleMissionDispatch(); } });
    } else if (key === 'radio') {
      buttons.push({ text: '招募(10💎)', callback: function () { handleGachaPull(); } });
    } else if (key === 'canteen') {
      lines.push('存粮: ' + (building.food || 0));
    } else if (key === 'tower') {
      var guards = (building.guards || []).length;
      lines.push('守卫: ' + guards + '人');
    }

    // Upgrade button
    if (level < 4 && BuildingSystem.canUpgrade(state, key)) {
      var nextCost = data.levels[level + 1].cost;
      buttons.push({ text: '升级(' + formatCost(nextCost) + ')', callback: function () {
        BuildingSystem.upgrade(state, key);
        Storage.save(state);
      }});
    }

    buttons.push({ text: '关闭' });

    UI.showDialog({
      title: data.emoji + ' ' + data.name + ' Lv.' + level,
      message: lines.join('\n'),
      buttons: buttons
    });
  }

  function handleMissionDispatch() {
    var missions = MissionSystem.getAvailableMissions(state);
    if (!missions || missions.length === 0) {
      UI.showDialog({ title: '📋 派遣', message: '当前没有可用任务', buttons: [{ text: '确定' }] });
      return;
    }
    // Show mission list for selection
    showMissionSelect(missions);
  }

  function showMissionSelect(missions) {
    var lines = [];
    var buttons = [];
    var maxShow = Math.min(missions.length, 3);
    for (var i = 0; i < maxShow; i++) {
      var m = missions[i];
      lines.push((i + 1) + '. ' + m.name + ' (难度:' + m.difficulty + ')');
      lines.push('   ' + m.desc);
    }
    for (var i = 0; i < maxShow; i++) {
      (function(mission) {
        buttons.push({ text: mission.name, callback: function() {
          showMemberSelect(mission, []);
        }});
      })(missions[i]);
    }
    buttons.push({ text: '取消' });
    UI.showDialog({ title: '📋 选择任务', message: lines.join('\n'), buttons: buttons });
  }

  function showMemberSelect(mission, selectedIds) {
    var idleMembers = [];
    for (var i = 0; i < state.members.length; i++) {
      var m = state.members[i];
      var isIdle = !m.status || m.status === 'idle';
      var isAvail = MemberSystem.isAvailable(m);
      if (isIdle && isAvail && selectedIds.indexOf(m.id) === -1) {
        idleMembers.push(m);
      }
    }
    if (idleMembers.length === 0 && selectedIds.length === 0) {
      UI.showDialog({ title: '📋 派遣', message: '没有空闲的队员可派遣', buttons: [{ text: '确定' }] });
      return;
    }

    var lines = ['任务: ' + mission.name, '难度: ' + mission.difficulty, ''];
    if (selectedIds.length > 0) {
      var names = [];
      for (var i = 0; i < selectedIds.length; i++) {
        for (var j = 0; j < state.members.length; j++) {
          if (state.members[j].id === selectedIds[i]) {
            names.push(state.members[j].name);
            break;
          }
        }
      }
      lines.push('已选: ' + names.join('、'));
      lines.push('');
    }
    lines.push('选择队员:');

    var buttons = [];
    var maxShow = Math.min(idleMembers.length, 3);
    for (var i = 0; i < maxShow; i++) {
      (function(member) {
        var cp = MemberSystem.getCombatPower(member);
        buttons.push({
          text: member.name + '(' + cp + ')',
          callback: function() {
            var newSelected = selectedIds.slice();
            newSelected.push(member.id);
            if (newSelected.length < 4 && idleMembers.length > 1) {
              showMemberConfirm(mission, newSelected);
            } else {
              doDispatch(mission, newSelected);
            }
          }
        });
      })(idleMembers[i]);
    }
    buttons.push({ text: '取消' });
    UI.showDialog({ title: '📋 选择队员', message: lines.join('\n'), buttons: buttons });
  }

  function showMemberConfirm(mission, selectedIds) {
    var names = [];
    var totalPower = 0;
    for (var i = 0; i < selectedIds.length; i++) {
      for (var j = 0; j < state.members.length; j++) {
        if (state.members[j].id === selectedIds[i]) {
          names.push(state.members[j].name);
          totalPower += MemberSystem.getCombatPower(state.members[j]);
          break;
        }
      }
    }
    var lines = [
      '任务: ' + mission.name,
      '队伍: ' + names.join('、'),
      '总战力: ' + totalPower,
      '',
      '继续添加队员还是出发？'
    ];
    UI.showDialog({
      title: '📋 确认派遣',
      message: lines.join('\n'),
      buttons: [
        { text: '出发', callback: function() { doDispatch(mission, selectedIds); } },
        { text: '加人', callback: function() { showMemberSelect(mission, selectedIds); } },
        { text: '取消' }
      ]
    });
  }

  function doDispatch(mission, memberIds) {
    var result = MissionSystem.dispatch(state, mission.id, memberIds);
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
        title: '📋 派遣成功',
        message: names.join('、') + ' 已出发执行\n' + mission.name + '！',
        buttons: [{ text: '确定' }]
      });
    } else {
      UI.showDialog({
        title: '📋 派遣失败',
        message: result ? result.reason : '未知错误',
        buttons: [{ text: '确定' }]
      });
    }
  }

  function handleGachaPull() {
    if (state.gems < 10) {
      UI.showDialog({ title: '📡 电台', message: '宝石不足(需要10💎)', buttons: [{ text: '确定' }] });
      return;
    }
    var results = GachaSystem.pull(state, 1);
    if (!results || results.length === 0) {
      UI.showDialog({ title: '📡 电台', message: '招募失败', buttons: [{ text: '确定' }] });
      return;
    }
    var result = results[0];
    Storage.save(state);
    showGachaReveal(result);
  }

  function findCharacterById(charId) {
    if (!charId) return null;
    for (var i = 0; i < Characters.length; i++) {
      if (Characters[i].id === charId) return Characters[i];
    }
    return null;
  }

  function showGachaReveal(result) {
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
      fragments: result.fragments || 0,
      charId: charId
    };

    Input.addTouchRegion('dialog_overlay', 0, 0, DW, Renderer.designHeight, function() {});
    Input.addTouchRegion('dialog_btn_gacha_ok', DW / 2 - 80, Renderer.designHeight - 220, 160, 64, function() {
      if (!gachaRevealState || gachaRevealState.phase !== 'reveal') return;
      closeGachaOverlay();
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
        Renderer.drawText('重复角色：转化碎片 +' + gachaRevealState.fragments, cx, statY + 136, {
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
      Renderer.drawText('收下', cx, Renderer.designHeight - 188, {
        fontSize: 30, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
      });
    };

    gachaOverlayActive = true;
  }

  function formatCost(cost) {
    var COST_NAMES = {
      wood: '木材', steel: '钢铁', cloth: '布料',
      food: '食物', medkit: '医疗包', electronics: '电子元件'
    };
    var parts = [];
    var keys = Object.keys(cost);
    for (var i = 0; i < keys.length; i++) {
      var label = COST_NAMES[keys[i]] || keys[i];
      parts.push(label + '×' + cost[keys[i]]);
    }
    return parts.join(' ');
  }

  function handleTeam() {
    var members = state.members || [];
    if (members.length === 0) {
      UI.showDialog({ title: '👥 小队', message: '当前没有队员。', buttons: [{ text: '确定' }] });
      return;
    }
    showTeamCards(members, 0);
  }

  function showTeamCards(members, page) {
    var CARDS_PER_PAGE = 5;
    var totalPages = Math.ceil(members.length / CARDS_PER_PAGE);
    if (page < 0) page = 0;
    if (page >= totalPages) page = totalPages - 1;

    var STATUS_NAMES = {
      idle: '空闲', mission: '任务中', guard: '守卫中',
      injured: '受伤', growing: '成长中', resting: '休息中'
    };
    var INJURY_NAMES = { light: '轻伤', heavy: '重伤', infected: '感染' };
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
      Renderer.drawText('小队（' + members.length + '人）',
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
        var sText = STATUS_NAMES[normalizedStatus] || normalizedStatus || '空闲';
        if (hasInjury) sText += '（' + (INJURY_NAMES[m.injury] || m.injury) + '）';
        var sColor = normalizedStatus === 'idle' ? '#4CAF50' : (hasInjury ? '#F44336' : '#FFC107');
        Renderer.drawText('状态:' + sText + '  体力:' + Math.floor(m.stamina || 0) + '/100  士气:' + Math.floor(m.morale || 0) + '/100', ix, cy + 14 + rowH, {
          fontSize: 17, color: sColor
        });

        // Row 3: Combat stats
        var es = MemberSystem.getEffectiveStats(m);
        var cp = MemberSystem.getCombatPower(m);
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
      food: '🍖食物', medkit: '💊医疗包', electronics: '📱电子元件'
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
    if (lines.length === 2 && keys.length === 0) {
      lines.push('背包空空如也...');
    }
    UI.showDialog({ title: '📦 背包', message: lines.join('\n'), buttons: [{ text: '确定' }] });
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
      title: '🌙 结束一天',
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
    Input.addTouchRegion('btn_settings', DW - 72, STATUS_BAR_Y + 10, 56, 56, function () {
      if (UI.hasOverlay() || teamOverlayActive) return;
      handleSettings();
    });
  }

  function handleSettings() {
    UI.showDialog({
      title: '⚙️ 设置',
      message: '',
      buttons: [
        { text: '返回主菜单', callback: function () {
          UI.showDialog({
            title: '⚠️ 确认',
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
            UI.showDialog({ title: '⚙️ 读档', message: '没有找到存档', buttons: [{ text: '确定' }] });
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
