var EconomySystem = require('../systems/economy');
var MemberSystem = require('../systems/member');
var ResidenceSystem = require('../systems/residence');
var MerchantSystem = require('../systems/merchant');
var characters = require('./characters');

var MATERIAL_NAMES = { wood: '木材', steel: '钢铁', food: '进食机会', cloth: '布料' };

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickTwo(arr) {
  if (arr.length < 2) return arr.slice();
  var i = Math.floor(Math.random() * arr.length);
  var j;
  do { j = Math.floor(Math.random() * arr.length); } while (j === i);
  return [arr[i], arr[j]];
}

function voice(member, key) {
  return MemberSystem.getVoiceLine(member, key);
}

function joinStory(lines) {
  return lines.filter(function (line) { return !!line; }).join('\n');
}

module.exports = [
  {
    id: 'wanderer', name: '门外的真名', weight: 10,
    effect: function(state) {
      if (!ResidenceSystem.canRecruit(state)) {
        return joinStory([
          '后半夜，门外有人放下武器，隔着铁皮门报出自己的真名。营地逐张核对床位，最终没有找到一处能安全安置来客的空间。',
          '结果：宿舍已满，来访者带着一份附近道路草图离开。'
        ]);
      }
      var owned = {};
      var members = state.members || [];
      for (var i = 0; i < members.length; i++) owned[members[i].charId || members[i].id] = true;
      var pool = [];
      for (var j = 0; j < characters.length; j++) {
        if (!owned[characters[j].id] && (characters[j].rarity === 'N' || characters[j].rarity === 'R')) pool.push(characters[j]);
      }
      if (pool.length === 0) {
        return '门外的来客听完守夜簿上的名字，认出其中几位故人。他没有留下，只把沿途见到的尸群方向画在门板上。';
      }
      var member = MemberSystem.createMember(pick(pool).id);
      if (!state.members) state.members = [];
      state.members.push(member);
      return joinStory([
        '探照灯下的来客没有求食物，只请求营地把自己的名字写进守夜簿。他说，至少失踪时要有人知道该找谁。',
        member.name + '：“' + voice(member, 'camp') + '”',
        '结果：' + member.name + '加入七号营地。'
      ]);
    }
  },
  {
    id: 'airdrop', name: '没有署名的投放箱', weight: 5,
    effect: function(state) {
      var items = ['wood', 'steel', 'food', 'cloth'];
      var got = [];
      for (var i = 0; i < 3; i++) {
        var material = pick(items);
        var amount = randInt(5, 15);
        EconomySystem.addMaterial(state, material, amount);
        got.push((MATERIAL_NAMES[material] || material) + '+' + amount);
      }
      return joinStory([
        '凌晨，一只没有降落伞的灰色投放箱砸进营地外的泥地。箱锁已被震开，内部物资按旧救灾标准封装，标签上的发放单位却被刀刮得干干净净。',
        '守夜人确认箱体没有信标后才将物资运入仓库。',
        '收获：' + got.join('、') + '。'
      ]);
    }
  },
  {
    id: 'conflict', name: '守夜簿上的缺口', weight: 10,
    effect: function(state) {
      if (!state.members || state.members.length < 2) return '夜里没有人争执。守夜簿按时交到下一班手中，纸角被雨气卷得发软。';
      var pair = pickTwo(state.members);
      MemberSystem.updateMorale(pair[0], -15);
      MemberSystem.updateMorale(pair[1], -15);
      return joinStory([
        '换岗时，守夜簿少了一段弹药领取记录。' + pair[0].name + '认为必须立刻封库核查，' + pair[1].name + '则坚持先补上防线缺口。两个人的声音越过铁皮墙，引得整排宿舍都亮起灯。',
        pair[0].name + '：“' + voice(pair[0], 'decision') + '”',
        pair[1].name + '：“' + voice(pair[1], 'decision') + '”',
        '直到天快亮，缺失记录才在潮湿的桌脚下找到。争执有了答案，伤人的话却没能收回。',
        '结果：两人士气各下降15点。'
      ]);
    }
  },
  {
    id: 'chat', name: '屋顶的后半夜', weight: 15,
    effect: function(state) {
      if (!state.members || state.members.length < 2) return '后半夜没有警报。唯一的守夜人把远处每一次闪光都记进了簿子。';
      var pair = pickTwo(state.members);
      if (!pair[0].affinity) pair[0].affinity = {};
      if (!pair[1].affinity) pair[1].affinity = {};
      pair[0].affinity[pair[1].id] = (pair[0].affinity[pair[1].id] || 0) + 10;
      pair[1].affinity[pair[0].id] = (pair[1].affinity[pair[0].id] || 0) + 10;
      MemberSystem.updateMorale(pair[0], 5);
      MemberSystem.updateMorale(pair[1], 5);
      return joinStory([
        '后半夜的风吹散云层，临江市久违地露出几颗星。' + pair[0].name + '和' + pair[1].name + '隔着一盏低亮度营灯交接守夜簿，谁也没有急着下楼。',
        pair[0].name + '：“' + voice(pair[0], 'camp') + '”',
        pair[1].name + '：“' + voice(pair[1], 'camp') + '”',
        '他们没有谈论黎明会不会来，只约好下一次换岗仍替对方留半杯热水。',
        '结果：两人关系提升，士气各恢复5点。'
      ]);
    }
  },
  {
    id: 'animal', name: '围墙下的活物', weight: 8,
    effect: function(state) {
      if (Math.random() < 0.6) {
        var food = randInt(5, 15);
        EconomySystem.addMaterial(state, 'food', food);
        return joinStory([
          '围墙下的套索被拖出一道长痕。搜寻队循着痕迹找到一头闯进废弃菜圃的野鹿，在枪声可能引来尸群之前完成了处理。',
          '收获：增加' + food + '次进食机会。'
        ]);
      }
      if (state.members && state.members.length > 0) {
        var member = pick(state.members);
        MemberSystem.applyInjury(member, 'light');
        return joinStory([
          '围墙下传来幼兽的哀叫。' + member.name + '翻过矮墙检查时，一头受惊的野猪从暗处撞出；同伴及时拉住了人，裤腿仍被獠牙划开。',
          member.name + '：“' + voice(member, 'decision') + '”',
          '结果：' + member.name + '受到轻伤。'
        ]);
      }
      return '围墙外有活物在泥地上留下新鲜蹄印，但营地无人冒险追进黑暗。';
    }
  },
  {
    id: 'storm', name: '黑雨压顶', weight: 8,
    effect: function(state) {
      var dayStage = Math.min(5, Math.floor((Math.max(1, state.day || 1) - 1) / 10));
      var inventory = state.inventory || {};
      var foodLoss = Math.min(inventory.food || 0, randInt(1 + dayStage, 2 + dayStage * 2));
      var woodLoss = Math.min(inventory.wood || 0, randInt(dayStage > 0 ? 1 : 0, 1 + dayStage));
      inventory.food = Math.max(0, (inventory.food || 0) - foodLoss);
      inventory.wood = Math.max(0, (inventory.wood || 0) - woodLoss);
      state.inventory = inventory;
      var losses = [];
      if (foodLoss > 0) losses.push(foodLoss + '次进食机会');
      if (woodLoss > 0) losses.push(woodLoss + '木材');
      return joinStory([
        '午夜后，雨点在铁皮屋顶上骤然变重，积水呈现出灾变初夜同样的油黑色。值守人员封住蓄水口，整夜用木板加固仓库；雨水退去时，围墙外的感染者都朝电台方向转着头。',
        losses.length > 0 ? '损失：' + losses.join('、') + '。' : '结果：仓库封堵及时，没有进一步损失物资。'
      ]);
    }
  },
  {
    id: 'signal', name: '零号频段', weight: 3,
    effect: function(state) {
      if (!state.storyFlags) state.storyFlags = {};
      state.storyFlags.mysterySignal = (state.storyFlags.mysterySignal || 0) + 1;
      var hints = [
        '录音只重复七码坐标。每当数字播到第四位，围墙外的感染者都会同时停步半秒。',
        '一个经过变声处理的女声读出“七号样本仍在活动”，随后要求监听者不要相信第四十五天的撤离名单。',
        '底噪里藏着临江市气象台的旧台标；那段台标本应在黑雨前一周就停止使用。'
      ];
      return joinStory([
        '电台在所有旋钮归零后自行亮起。没有呼号，没有求救，只有一段精确插进静默间隙的窄频信号。',
        pick(hints),
        '结果：零号频段的异常记录被抄入守夜簿。'
      ]);
    }
  },
  {
    id: 'peaceful', name: '真正安静的一夜', weight: 31, requiresCalmNight: true,
    effect: function(state) {
      if (state.members) {
        for (var i = 0; i < state.members.length; i++) MemberSystem.updateMorale(state.members[i], 3);
      }
      var watcher = state.members && state.members.length > 0 ? pick(state.members) : null;
      return joinStory([
        '这一夜没有枪声，也没有东西撞击围墙。风从没有玻璃的窗口穿过，把食堂门帘吹得轻轻抬起；值守人员仍按时记录每一次换岗，因为平静只有被认真守住时才算平静。',
        watcher ? watcher.name + '：“' + voice(watcher, 'camp') + '”' : '',
        '结果：营地成员士气恢复3点。'
      ]);
    }
  },
  {
    id: 'nightmare', name: '雨落进梦里', weight: 5,
    effect: function(state) {
      if (!state.members || state.members.length === 0) return '空宿舍的床板在夜风里轻响，像有人翻了个身。';
      var member = pick(state.members);
      MemberSystem.updateMorale(member, -10);
      return joinStory([
        member.name + '在凌晨惊醒，鞋都没穿便冲向营门。他梦见黑雨第一夜仍有人在门外敲击，而自己又一次没能看清那张脸。守夜人没有追问，只陪着坐到广播里的整点报时结束。',
        member.name + '：“我知道那只是梦。可梦里的人知道我的名字。”',
        '结果：' + member.name + '士气下降10点。'
      ]);
    }
  },
  {
    id: 'merchant', name: '三短一长的敲门声', weight: 5,
    effect: function(state) {
      var shop = MerchantSystem.generateShop(state);
      return joinStory([
        '临近天亮，营门响起三短一长的敲击。门外的商人把双手放在探照灯下，身后的独轮车盖着防雨布；他先报出沿途见过的营地名字，才问七号营地愿不愿意做生意。',
        '结果：流浪商人带来了' + shop.length + '件新商品，将在白天开放交易。'
      ]);
    }
  }
];
