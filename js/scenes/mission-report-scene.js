var Renderer = require('../core/renderer');
var Input = require('../core/input');
var GameLoop = require('../core/game-loop');
var Storage = require('../core/storage');
var MissionSystem = require('../systems/mission');

var COLORS = Renderer.COLORS;
var DW = Renderer.designWidth;
var DH = Renderer.designHeight;
var CONTENT_TOP = 226;
var CONTENT_BOTTOM = 1172;
var CONTENT_HEIGHT = CONTENT_BOTTOM - CONTENT_TOP;
var CARD_X = 24;
var CARD_W = DW - 48;
var MATERIAL_ORDER = ['wood', 'steel', 'cloth', 'food', 'medkit', 'electronics', 'lightAmmo', 'rifleAmmo', 'money', 'gems'];
var MATERIAL_NAMES = {
  wood: '木材', steel: '钢铁', cloth: '布料', food: '任务口粮', medkit: '医疗包',
  electronics: '电子元件', lightAmmo: '轻型子弹', rifleAmmo: '步枪子弹', money: '金币', gems: '钻石'
};

function formatMaterials(values) {
  var map = values || {};
  var parts = [];
  for (var i = 0; i < MATERIAL_ORDER.length; i++) {
    var key = MATERIAL_ORDER[i];
    if (map[key] > 0) parts.push((MATERIAL_NAMES[key] || key) + ' ×' + map[key]);
  }
  var extraKeys = Object.keys(map);
  for (var j = 0; j < extraKeys.length; j++) {
    if (MATERIAL_ORDER.indexOf(extraKeys[j]) === -1 && map[extraKeys[j]] > 0) {
      parts.push(extraKeys[j] + ' ×' + map[extraKeys[j]]);
    }
  }
  return parts.length ? parts.join(' · ') : '无';
}

function addWrappedLines(lines, text, style) {
  var wrapped = Renderer.wrapText(text, CARD_W - 48, { fontSize: 18, bold: style === 'decision' });
  for (var i = 0; i < wrapped.length; i++) lines.push({ text: wrapped[i], style: style || 'body' });
}

function buildCard(report) {
  var lines = [];
  lines.push({ text: '行动结果', style: 'section' });
  addWrappedLines(lines, MissionSystem.getReportOutcome(report), report.success ? 'success' : 'danger');

  lines.push({ text: '返营人员', style: 'section' });
  addWrappedLines(lines, (report.memberNames || []).join('、') || '无人员记录', 'body');

  lines.push({ text: '获得物资', style: 'section' });
  addWrappedLines(lines, formatMaterials(report.rewards), 'reward');

  lines.push({ text: '补给结算', style: 'section' });
  addWrappedLines(lines, '实际消耗：' + formatMaterials(report.suppliesConsumed), 'body');
  addWrappedLines(lines, '剩余带回：' + formatMaterials(report.suppliesReturned), 'muted');

  lines.push({ text: '途中故事与抉择', style: 'section' });
  var events = report.events || [];
  var groupedEvents = MissionSystem.groupMissionLogs(events, report.memberNames);
  if (groupedEvents.story.length === 0) {
    lines.push({ text: '途中未记录异常事件', style: 'muted' });
  } else {
    for (var e = 0; e < groupedEvents.story.length; e++) {
      var eventText = groupedEvents.story[e];
      var eventStyle = 'body';
      var prefix = '· ';
      if (eventText.indexOf('途中纪事：') === 0) {
        eventStyle = 'story';
        prefix = '';
      } else if (eventText.indexOf('：“') !== -1 || eventText.indexOf('。”') !== -1) {
        eventStyle = 'dialogue';
        prefix = '';
      } else if (eventText.indexOf('营地抉择：') === 0) {
        eventStyle = 'decision';
        prefix = '';
      } else if (eventText.indexOf('途中收获：') === 0) {
        eventStyle = 'reward';
        prefix = '';
      }
      addWrappedLines(lines, prefix + eventText, eventStyle);
    }
  }

  if (groupedEvents.status.length > 0) {
    lines.push({ text: '途中补给与状态', style: 'section' });
    for (var statusIndex = 0; statusIndex < groupedEvents.status.length; statusIndex++) {
      addWrappedLines(lines, '· ' + groupedEvents.status[statusIndex], 'muted');
    }
  }

  lines.push({ text: '成员状态', style: 'section' });
  var conditions = report.memberConditions || [];
  var injured = false;
  for (var c = 0; c < conditions.length; c++) {
    var condition = conditions[c];
    if (!condition.injury) continue;
    injured = true;
    addWrappedLines(lines,
      condition.name + '：' + condition.injuryLabel + ' · 生命 ' + condition.currentHp + '/' + condition.maxHp + ' · ' + condition.treatment,
      condition.treatment === '已进入医疗帐篷' ? 'reward' : 'danger');
  }
  if (!injured) lines.push({ text: '全员平安返营，无新增伤情', style: 'success' });

  var height = 108;
  for (var i = 0; i < lines.length; i++) height += lines[i].style === 'section' ? 49 : 34;
  height += 26;
  return { report: report, lines: lines, height: height };
}

function create(gameState) {
  var state = gameState;
  var reports = state.pendingMissionReports || [];
  var cards = [];
  var totalHeight = 0;
  var scrollOffset = 0;
  var dragStartY = 0;
  var dragStartOffset = 0;

  for (var i = 0; i < reports.length; i++) {
    var card = buildCard(reports[i]);
    cards.push(card);
    totalHeight += card.height + 18;
  }
  totalHeight = Math.max(0, totalHeight - 18);

  function clampOffset(value) {
    var minOffset = Math.min(0, CONTENT_HEIGHT - totalHeight - 18);
    return Math.max(minOffset, Math.min(0, value));
  }

  function registerRegions() {
    Input.clearAllRegions();
    Input.addDragRegion('mission_report_scroll', 0, CONTENT_TOP, DW, CONTENT_HEIGHT, function (x, y, phase) {
      if (phase === 'start') {
        dragStartY = y;
        dragStartOffset = scrollOffset;
      } else if (phase === 'move' || phase === 'end') {
        scrollOffset = clampOffset(dragStartOffset + y - dragStartY);
      }
    });
    Input.addTouchRegion('mission_report_confirm', 24, DH - 126, DW - 48, 78, function () {
      state.pendingMissionReports = [];
      Storage.save(state);
      var DayStart = require('./day-start');
      GameLoop.replaceScene(DayStart.create(state));
    });
  }

  function init() {}

  function onEnter() {
    registerRegions();
  }

  function onExit() {
    Input.clearAllRegions();
  }

  function update() {}

  function drawHeader() {
    Renderer.fillGradientRect(0, 0, DW, DH, '#19211e', '#090c0b');
    Renderer.fillRect(0, 0, 8, DH, COLORS.amber);
    Renderer.drawText('EXPEDITION / RETURN BRIEF', 24, 34, {
      fontSize: 17, color: COLORS.amber, bold: true
    });
    Renderer.drawText('远征返营汇总', 24, 76, {
      fontSize: 44, color: COLORS.white, bold: true
    });
    Renderer.drawText('第' + state.day + '天开始前 · ' + reports.length + '支小队已返营', 24, 143, {
      fontSize: 21, color: COLORS.grayLight
    });
    Renderer.drawText(totalHeight > CONTENT_HEIGHT ? '上下滑动查看全部记录' : '所有行动记录已完成归档', DW - 24, 184, {
      fontSize: 16, color: COLORS.grayMid, align: 'right'
    });
  }

  function drawCard(card, y) {
    var report = card.report;
    Renderer.drawRoundRect(CARD_X, y, CARD_W, card.height, 5, 'rgba(27,34,31,0.98)', COLORS.panelBorder);
    Renderer.fillRect(CARD_X, y, 6, card.height, report.success ? COLORS.success : COLORS.danger);
    Renderer.drawText(report.name, CARD_X + 24, y + 22, {
      fontSize: 29, color: COLORS.white, bold: true
    });
    var stars = MissionSystem.getDifficultyStars(report.difficulty);
    Renderer.drawText(stars, CARD_X + CARD_W - 22, y + 27, {
      fontSize: 18, color: COLORS.amber, align: 'right', bold: true
    });
    Renderer.drawText(MissionSystem.getTypeLabel(report.type) + '任务 · 第' + (report.returnDay || state.day) + '天返营', CARD_X + 24, y + 63, {
      fontSize: 17, color: COLORS.grayMid
    });

    var lineY = y + 100;
    for (var i = 0; i < card.lines.length; i++) {
      var line = card.lines[i];
      if (line.style === 'section') {
        lineY += 10;
        Renderer.fillRect(CARD_X + 24, lineY + 9, 12, 3, COLORS.amber);
        Renderer.drawText(line.text, CARD_X + 48, lineY, {
          fontSize: 19, color: COLORS.amber, bold: true
        });
        lineY += 39;
        continue;
      }
      var color = COLORS.grayLight;
      if (line.style === 'success') color = COLORS.success;
      else if (line.style === 'danger') color = COLORS.danger;
      else if (line.style === 'reward') color = COLORS.white;
      else if (line.style === 'story') color = '#c8d1cc';
      else if (line.style === 'dialogue') color = '#8fb4b2';
      else if (line.style === 'decision') color = COLORS.amber;
      else if (line.style === 'muted') color = COLORS.grayMid;
      Renderer.drawText(line.text, CARD_X + 24, lineY, {
        fontSize: 18, color: color, bold: line.style === 'decision'
      });
      lineY += 34;
    }
  }

  function drawContent() {
    var ctx = Renderer.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.rect(Renderer.s(0), Renderer.s(CONTENT_TOP), Renderer.s(DW), Renderer.s(CONTENT_HEIGHT));
    ctx.clip();
    var y = CONTENT_TOP + 10 + scrollOffset;
    for (var i = 0; i < cards.length; i++) {
      drawCard(cards[i], y);
      y += cards[i].height + 18;
    }
    ctx.restore();

    if (totalHeight > CONTENT_HEIGHT) {
      var trackH = CONTENT_HEIGHT - 24;
      var thumbH = Math.max(72, trackH * CONTENT_HEIGHT / totalHeight);
      var maxScroll = Math.max(1, totalHeight - CONTENT_HEIGHT + 18);
      var thumbY = CONTENT_TOP + 12 + (-scrollOffset / maxScroll) * (trackH - thumbH);
      Renderer.drawRoundRect(DW - 9, thumbY, 4, thumbH, 2, COLORS.amber, null);
    }
  }

  function drawFooter() {
    Renderer.fillRect(0, CONTENT_BOTTOM, DW, DH - CONTENT_BOTTOM, 'rgba(9,12,11,0.98)');
    Renderer.drawRoundRect(24, DH - 126, DW - 48, 78, 5, COLORS.militaryGreen, COLORS.amber);
    Renderer.drawText('确认报告 · 进入第' + state.day + '天', DW / 2, DH - 87, {
      fontSize: 25, color: COLORS.white, align: 'center', baseline: 'middle', bold: true
    });
  }

  function render() {
    Renderer.clear();
    drawHeader();
    drawContent();
    drawFooter();
  }

  return {
    init: init,
    update: update,
    render: render,
    onEnter: onEnter,
    onExit: onExit
  };
}

module.exports = { create: create };
