var EconomySystem = require('../systems/economy');
var MemberSystem = require('../systems/member');
var ResidenceSystem = require('../systems/residence');

var MATERIAL_NAMES = { wood: '木材', steel: '钢铁', food: '食物', cloth: '布料' };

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

var characters = require('./characters');

module.exports = [
  {
    id: 'wanderer', name: '流浪者来访', weight: 10,
    effect: function(state) {
      if (!ResidenceSystem.canRecruit(state)) {
        return '一名流浪者来到营地，但宿舍已满，无法接纳新成员';
      }
      var pool = [];
      for (var i = 0; i < characters.length; i++) {
        if (characters[i].rarity === 'N' || characters[i].rarity === 'R') pool.push(characters[i]);
      }
      var char = pick(pool);
      var member = MemberSystem.createMember(char.id);
      if (!state.members) state.members = [];
      state.members.push(member);
      return '一名叫' + member.name + '的流浪者加入了营地';
    }
  },
  {
    id: 'airdrop', name: '物资空投', weight: 5,
    effect: function(state) {
      var items = ['wood', 'steel', 'food', 'cloth'];
      var got = [];
      for (var i = 0; i < 3; i++) {
        var mat = pick(items);
        var amt = randInt(5, 15);
        EconomySystem.addMaterial(state, mat, amt);
        got.push((MATERIAL_NAMES[mat] || mat) + '+' + amt);
      }
      return '发现一个物资空投箱！获得了: ' + got.join(', ');
    }
  },
  {
    id: 'conflict', name: '内部矛盾', weight: 10,
    effect: function(state) {
      if (!state.members || state.members.length < 2) return '营地相安无事';
      var pair = pickTwo(state.members);
      MemberSystem.updateMorale(pair[0], -15);
      MemberSystem.updateMorale(pair[1], -15);
      return pair[0].name + '和' + pair[1].name + '发生了激烈争吵，士气下降';
    }
  },
  {
    id: 'chat', name: '成员夜谈', weight: 15,
    effect: function(state) {
      if (!state.members || state.members.length < 2) return '夜晚平静地过去了';
      var pair = pickTwo(state.members);
      if (!pair[0].affinity) pair[0].affinity = {};
      if (!pair[1].affinity) pair[1].affinity = {};
      pair[0].affinity[pair[1].id] = (pair[0].affinity[pair[1].id] || 0) + 10;
      pair[1].affinity[pair[0].id] = (pair[1].affinity[pair[0].id] || 0) + 10;
      MemberSystem.updateMorale(pair[0], 5);
      MemberSystem.updateMorale(pair[1], 5);
      return pair[0].name + '和' + pair[1].name + '彻夜长谈，关系更近了';
    }
  },
  {
    id: 'animal', name: '野生动物', weight: 8,
    effect: function(state) {
      if (Math.random() < 0.6) {
        var food = randInt(5, 15);
        EconomySystem.addMaterial(state, 'food', food);
        return '捕获了野生动物，获得' + food + '次进食机会';
      } else {
        if (state.members && state.members.length > 0) {
          var m = pick(state.members);
          MemberSystem.applyInjury(m, 'light');
          return m.name + '在追赶野生动物时受了轻伤';
        }
        return '发现野生动物，但没能捕获';
      }
    }
  },
  {
    id: 'storm', name: '暴风雨', weight: 8,
    effect: function(state) {
      var dayStage = Math.min(5, Math.floor((Math.max(1, state.day || 1) - 1) / 10));
      var inventory = state.inventory || {};
      var foodLoss = Math.min(inventory.food || 0, randInt(1 + dayStage, 2 + dayStage * 2));
      var woodLoss = Math.min(inventory.wood || 0, randInt(dayStage > 0 ? 1 : 0, 1 + dayStage));
      inventory.food = Math.max(0, (inventory.food || 0) - foodLoss);
      inventory.wood = Math.max(0, (inventory.wood || 0) - woodLoss);
      state.inventory = inventory;
      if (foodLoss === 0 && woodLoss === 0) return '暴风雨冲击了营地，但物资储备没有进一步损失';
      var losses = [];
      if (foodLoss > 0) losses.push(foodLoss + '次进食机会');
      if (woodLoss > 0) losses.push(woodLoss + '木材');
      return '暴风雨来袭！损失了' + losses.join('和');
    }
  },
  {
    id: 'signal', name: '神秘电台信号', weight: 3,
    effect: function(state) {
      if (!state.storyFlags) state.storyFlags = {};
      state.storyFlags.mysterySignal = (state.storyFlags.mysterySignal || 0) + 1;
      var hints = [
        '电台收到了一段神秘信号..."这里是...基地...还有幸存者..."',
        '信号断断续续："北方...安全区...快来..."',
        '电台噪音中隐约听到坐标数字...'
      ];
      return pick(hints);
    }
  },
  {
    id: 'peaceful', name: '平安夜晚', weight: 31, requiresCalmNight: true,
    effect: function(state) {
      if (state.members) {
        for (var i = 0; i < state.members.length; i++) {
          MemberSystem.updateMorale(state.members[i], 3);
        }
      }
      return '平安度过了一晚，所有人都休息得不错';
    }
  },
  {
    id: 'nightmare', name: '噩梦', weight: 5,
    effect: function(state) {
      if (!state.members || state.members.length === 0) return '夜晚平静地过去了';
      var m = pick(state.members);
      MemberSystem.updateMorale(m, -10);
      return m.name + '做了噩梦，精神状态不太好';
    }
  },
  {
    id: 'merchant', name: '流浪商人到来', weight: 5,
    effect: function(state) {
      state.merchantAvailable = true;
      return '远处传来了驼铃声...一位流浪商人来到了营地';
    }
  }
];
