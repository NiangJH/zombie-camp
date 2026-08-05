var CanteenSystem = require('./canteen');
var MemberSystem = require('./member');
var EconomySystem = require('./economy');

var MATERIALS = [
  { key: 'food', name: '基础食材', category: '生存物资', detail: '用于制作餐食、行动口粮与夜间配给', color: '#9b9b65' },
  { key: 'wood', name: '木材', category: '建造材料', detail: '建筑升级与基础装备制造', color: '#aa7958' },
  { key: 'steel', name: '钢铁', category: '建造材料', detail: '高级建筑与武器制造', color: '#8b9894' },
  { key: 'cloth', name: '布料', category: '建造材料', detail: '帐篷、宿舍与护具制造', color: '#8f8577' },
  { key: 'herb', name: '草药', category: '医疗原料', detail: '在医疗帐篷制作药草敷剂和医疗包', color: '#71976a' },
  { key: 'bandage', name: '简易绷带', category: '医疗物资', detail: '处理轻伤，并推进重伤治疗', color: '#d1c7b2' },
  { key: 'herbalMedicine', name: '药草敷剂', category: '医疗物资', detail: '稳定重伤并恢复生命', color: '#799b77' },
  { key: 'medkit', name: '医疗包', category: '医疗物资', detail: '任务治疗、感染控制与建筑升级', color: '#b96759' },
  { key: 'electronics', name: '电子元件', category: '精密材料', detail: '电台、指挥所与高级设施升级', color: '#6f9191' },
  { key: 'lightAmmo', name: '轻型子弹', category: '弹药', detail: '轻型枪械射击所需弹药', color: '#d4a44d' },
  { key: 'rifleAmmo', name: '步枪子弹', category: '弹药', detail: '步枪、突击步枪与狙击枪弹药', color: '#c9513d' }
];
var TIER_ORDER = { SSR: 4, SR: 3, R: 2, N: 1 };

function cloneEntry(entry) {
  var copy = {};
  var keys = Object.keys(entry);
  for (var i = 0; i < keys.length; i++) copy[keys[i]] = entry[keys[i]];
  return copy;
}

function getEquipmentType(item, slot) {
  if (slot === 'weapon' || slot === 'armor') return slot;
  if (item && item.type === 'armor') return 'armor';
  if (item && item.type === 'weapon') return 'weapon';
  return item && item.id && item.id.indexOf('arm_') === 0 ? 'armor' : 'weapon';
}

function addEquipment(groups, item, location, owner, slot) {
  if (!item) return;
  var id = item.id || item.name || 'unknown';
  if (!groups[id]) {
    groups[id] = {
      id: id,
      name: item.name || '未知装备',
      tier: item.tier || 'N',
      type: getEquipmentType(item, slot),
      desc: item.desc || '',
      bonus: item.bonus || {},
      firearm: !!item.firearm,
      ammoType: item.ammoType || '',
      storage: 0,
      equipped: 0,
      owners: []
    };
  }
  if (location === 'storage') groups[id].storage++;
  else {
    groups[id].equipped++;
    if (owner && groups[id].owners.indexOf(owner) === -1) groups[id].owners.push(owner);
  }
}

function findMember(gameState, memberId) {
  var members = gameState.members || [];
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === memberId || members[i].charId === memberId) return members[i];
  }
  return null;
}

var InventorySystem = {
  getAvailableEquipment: function (gameState, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return [];
    var bag = gameState.equipmentBag || [];
    var result = [];
    for (var i = 0; i < bag.length; i++) {
      if (getEquipmentType(bag[i]) === slot) result.push(bag[i]);
    }
    return result;
  },

  getEquipmentOptions: function (gameState, slot) {
    var options = [];
    var bag = gameState.equipmentBag || [];
    for (var i = 0; i < bag.length; i++) {
      if (!slot || getEquipmentType(bag[i]) === slot) {
        options.push({
          item: bag[i],
          slot: getEquipmentType(bag[i]),
          location: 'storage',
          owner: null,
          ownerId: null,
          locked: false
        });
      }
    }
    var members = gameState.members || [];
    var slots = slot ? [slot] : ['weapon', 'armor'];
    for (var m = 0; m < members.length; m++) {
      var equipment = members[m].equipment || {};
      for (var s = 0; s < slots.length; s++) {
        var equipped = equipment[slots[s]];
        if (!equipped) continue;
        options.push({
          item: equipped,
          slot: slots[s],
          location: 'equipped',
          owner: members[m].name,
          ownerId: members[m].id,
          locked: members[m].status === 'mission'
        });
      }
    }
    return options;
  },

  equipMember: function (gameState, memberId, itemId, slot, sourceMemberId) {
    if (slot !== 'weapon' && slot !== 'armor') return { success: false, reason: '装备槽位无效' };
    var member = findMember(gameState, memberId);
    if (!member) return { success: false, reason: '未找到该成员' };
    if (member.status === 'mission') return { success: false, reason: '任务中的成员无法调整装备' };

    var removed = null;
    var sourceMember = null;
    if (sourceMemberId) {
      sourceMember = findMember(gameState, sourceMemberId);
      if (!sourceMember) return { success: false, reason: '未找到装备使用者' };
      if (sourceMember === member) return { success: false, reason: '该装备已由当前成员使用' };
      if (sourceMember.status === 'mission') return { success: false, reason: '任务中成员的装备无法转移' };
      var sourceEquipment = sourceMember.equipment || {};
      var sourceItem = sourceEquipment[slot];
      if (!sourceItem || (sourceItem.id !== itemId && sourceItem.instanceId !== itemId)) {
        return { success: false, reason: '原成员已不再使用该装备' };
      }
      removed = MemberSystem.unequipItem(sourceMember, slot);
    } else {
      var available = this.getAvailableEquipment(gameState, slot);
      var selected = null;
      for (var i = 0; i < available.length; i++) {
        if (available[i].id === itemId || available[i].instanceId === itemId) {
          selected = available[i];
          break;
        }
      }
      if (!selected) return { success: false, reason: '仓库中没有该装备' };
      removed = EconomySystem.removeItem(gameState, selected.instanceId || selected.id);
      if (!removed) return { success: false, reason: '装备取出失败' };
    }

    var previous = MemberSystem.equipItem(member, removed, slot);
    if (previous) EconomySystem.addItem(gameState, previous);
    return { success: true, member: member, equipped: removed, previous: previous, sourceMember: sourceMember };
  },

  unequipMember: function (gameState, memberId, slot) {
    if (slot !== 'weapon' && slot !== 'armor') return { success: false, reason: '装备槽位无效' };
    var member = findMember(gameState, memberId);
    if (!member) return { success: false, reason: '未找到该成员' };
    if (member.status === 'mission') return { success: false, reason: '任务中的成员无法调整装备' };
    var removed = MemberSystem.unequipItem(member, slot);
    if (!removed) return { success: false, reason: '该槽位当前没有装备' };
    EconomySystem.addItem(gameState, removed);
    return { success: true, member: member, removed: removed };
  },

  getMaterialEntries: function (gameState) {
    var inventory = gameState.inventory || {};
    var result = [];
    for (var i = 0; i < MATERIALS.length; i++) {
      var entry = cloneEntry(MATERIALS[i]);
      entry.value = inventory[entry.key] || 0;
      if (entry.value > 0) result.push(entry);
    }

    var meals = CanteenSystem.getRecipes(gameState);
    for (var m = 0; m < meals.length; m++) {
      if (meals[m].stock <= 0) continue;
      var recipe = meals[m].recipe;
      result.push({
        key: 'meal_' + recipe.id,
        name: recipe.name,
        category: '已制作餐食 · Lv.' + recipe.level,
        detail: '全员体力 +' + recipe.stamina + ' · 士气 +' + recipe.morale + ' · 战力 +' + Math.round(recipe.power * 100) + '%',
        value: meals[m].stock,
        color: '#7b9b75'
      });
    }

    var fragments = gameState.fragments || {};
    var fragmentKeys = Object.keys(fragments);
    var fragmentTotal = 0;
    var fragmentTypes = 0;
    for (var f = 0; f < fragmentKeys.length; f++) {
      if ((fragments[fragmentKeys[f]] || 0) <= 0) continue;
      fragmentTotal += fragments[fragmentKeys[f]];
      fragmentTypes++;
    }
    if (fragmentTotal > 0) {
      result.push({
        key: 'fragments', name: '角色碎片', category: '角色成长',
        detail: fragmentTypes + '名角色拥有可用碎片，可在角色档案中升星',
        value: fragmentTotal, color: '#8b6ca8'
      });
    }
    var blueprintCount = (gameState.unlockedBlueprints || []).length;
    if (blueprintCount > 0) {
      result.push({
        key: 'blueprints', name: '已解锁图纸', category: '工坊资料',
        detail: '在维修工坊中用于制造装备与弹药',
        value: blueprintCount, color: '#b69b68'
      });
    }
    return result;
  },

  getEquipmentEntries: function (gameState) {
    var groups = {};
    var bag = gameState.equipmentBag || [];
    for (var i = 0; i < bag.length; i++) addEquipment(groups, bag[i], 'storage');

    var members = gameState.members || [];
    for (var m = 0; m < members.length; m++) {
      var equipment = members[m].equipment || {};
      addEquipment(groups, equipment.weapon, 'equipped', members[m].name, 'weapon');
      addEquipment(groups, equipment.armor, 'equipped', members[m].name, 'armor');
    }

    var inventory = gameState.inventory || {};
    var ids = Object.keys(groups);
    var result = [];
    for (var g = 0; g < ids.length; g++) {
      var group = groups[ids[g]];
      group.total = group.storage + group.equipped;
      group.ammo = group.ammoType ? (inventory[group.ammoType] || 0) : null;
      result.push(group);
    }
    result.sort(function (a, b) {
      var tierDiff = (TIER_ORDER[b.tier] || 0) - (TIER_ORDER[a.tier] || 0);
      if (tierDiff !== 0) return tierDiff;
      return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
    });
    return result;
  },

  getSummary: function (gameState) {
    var equipment = this.getEquipmentEntries(gameState);
    var equipmentTotal = 0;
    var equippedTotal = 0;
    for (var i = 0; i < equipment.length; i++) {
      equipmentTotal += equipment[i].total;
      equippedTotal += equipment[i].equipped;
    }
    return {
      money: gameState.money || 0,
      gems: gameState.gems || 0,
      equipmentTotal: equipmentTotal,
      equippedTotal: equippedTotal
    };
  }
};

module.exports = InventorySystem;
