var TraitCatalog = require('./traits');

var characters = [
  // ===== SSR (5) =====
  {
    id: 'char_001', name: '赵铁柱', rarity: 'SSR', specialty: 'warrior', age: 38,
    desc: '沉默寡言的退役特种兵。末日前夜刚退伍回乡，妻女已成丧尸。他发誓不再失去任何人。',
    baseStats: { atk: 55, def: 45, hp: 180 }
  },
  {
    id: 'char_002', name: '林薇安', rarity: 'SSR', specialty: 'doctor', age: 34,
    desc: '冷静到近乎冷酷的外科主任。病毒爆发时正在手术台上，亲手终结了变异的患者。理性是她最后的武器。',
    baseStats: { atk: 20, def: 35, hp: 140 }
  },
  {
    id: 'char_003', name: '老王', rarity: 'SSR', specialty: 'artisan', age: 52,
    desc: '乐天派的退休军械师，口头禅是"这还不简单"。用一把扳手从丧尸堆里修出一辆卡车逃生。',
    baseStats: { atk: 30, def: 40, hp: 160 }
  },
  {
    id: 'char_004', name: '幽灵', rarity: 'SSR', specialty: 'shooter', age: 29,
    desc: '没人知道他的真名和过去。独来独往，只在夜晚出现。据说黑雨降临前就已在猎杀什么东西了。',
    baseStats: { atk: 65, def: 25, hp: 120 }
  },
  {
    id: 'char_005', name: '陈局长', rarity: 'SSR', specialty: 'leader', age: 48,
    desc: '前副市长，强势而有担当。灾变时组织撤离救了三百人，却没能救下自己的家人。靠秩序撑过每一天。',
    baseStats: { atk: 25, def: 50, hp: 170 }
  },

  // ===== SR (7) =====
  {
    id: 'char_006', name: '小护士阿楠', rarity: 'SR', specialty: 'doctor', age: 24,
    desc: '温柔但倔强的急诊护士。灾变当天背着受伤的陌生老人跑了三条街，从不放弃任何伤员。',
    baseStats: { atk: 18, def: 28, hp: 110 }
  },
  {
    id: 'char_007', name: '猎人张三', rarity: 'SR', specialty: 'scout', age: 35,
    desc: '沉稳的山区猎人，话少但从不说废话。靠一把柴刀和直觉在深山独自生存了两周。',
    baseStats: { atk: 35, def: 22, hp: 100 }
  },
  {
    id: 'char_008', name: '铁匠老李', rarity: 'SR', specialty: 'artisan', age: 45,
    desc: '暴脾气的祖传铁匠，对手艺有极致执念。嫌弃所有工业流水线产品，坚持手工锻造。',
    baseStats: { atk: 28, def: 35, hp: 120 }
  },
  {
    id: 'char_009', name: '大厨刘哥', rarity: 'SR', specialty: 'chef', age: 40,
    desc: '豁达幽默的前五星酒店主厨。"末日也不能亏待胃。"他坚信一顿好饭能救人心。',
    baseStats: { atk: 15, def: 25, hp: 110 }
  },
  {
    id: 'char_010', name: '女警赵颖', rarity: 'SR', specialty: 'warrior', age: 28,
    desc: '正义感极强的前特警。灾变中失去了整个小队，独自杀出重围，眼神里再没有笑意。',
    baseStats: { atk: 40, def: 30, hp: 115 }
  },
  {
    id: 'char_011', name: '技师小周', rarity: 'SR', specialty: 'artisan', age: 27,
    desc: '社恐但天才的电子工程师。能用废旧零件拼出任何电子设备，跟人说话却会脸红。',
    baseStats: { atk: 22, def: 28, hp: 105 }
  },
  {
    id: 'char_012', name: '幸运星小美', rarity: 'SR', specialty: 'lucky', age: 22,
    desc: '没心没肺的乐天派大学生。丧尸追她时踩到井盖摔下去了，她觉得末日也挺刺激的。',
    baseStats: { atk: 20, def: 20, hp: 95 }
  },

  // ===== R (8) =====
  {
    id: 'char_013', name: '快递员小杨', rarity: 'R', specialty: 'scout', age: 26,
    desc: '闲不住的前快递员，熟悉城市每条巷子。末日第一天还在想着把最后一单送完。',
    baseStats: { atk: 20, def: 18, hp: 85 }
  },
  {
    id: 'char_014', name: '退伍兵刘强', rarity: 'R', specialty: 'warrior', age: 32,
    desc: '退伍后当了三年保镖，沉默可靠。不爱说大话，但每次都站在最危险的位置。',
    baseStats: { atk: 25, def: 20, hp: 90 }
  },
  {
    id: 'char_015', name: '兽医孙芳', rarity: 'R', specialty: 'doctor', age: 30,
    desc: '心软的动物医生，看到受伤的人比看到丧尸还难受。"能治狗就能治人，大概吧。"',
    baseStats: { atk: 15, def: 18, hp: 80 }
  },
  {
    id: 'char_016', name: '烧烤摊老陈', rarity: 'R', specialty: 'chef', age: 42,
    desc: '江湖气十足的夜市摊主，讲义气。用烧烤签子捅死过三只丧尸，事后还嫌弄脏了签子。',
    baseStats: { atk: 18, def: 16, hp: 75 }
  },
  {
    id: 'char_017', name: '保安大哥', rarity: 'R', specialty: 'warrior', age: 36,
    desc: '尽职尽责的老实人，灾变时锁好了小区每一扇门才撤离。做事慢但从不偷懒。',
    baseStats: { atk: 22, def: 22, hp: 88 }
  },
  {
    id: 'char_018', name: '电工小马', rarity: 'R', specialty: 'artisan', age: 31,
    desc: '话痨型技术宅，修东西时停不下来地念叨。虽然烦人，但他接的线从没出过事故。',
    baseStats: { atk: 16, def: 17, hp: 78 }
  },
  {
    id: 'char_019', name: '药剂师何姐', rarity: 'R', specialty: 'doctor', age: 37,
    desc: '严谨到强迫症的前药房主管。清点药品时谁都不许打扰她，但关键时刻总能找到救命药。',
    baseStats: { atk: 15, def: 15, hp: 72 }
  },
  {
    id: 'char_020', name: '猎手阿贵', rarity: 'R', specialty: 'shooter', age: 33,
    desc: '粗犷豪爽的乡下猎户，好酒量。"以前打野猪，现在打丧尸，没啥区别。"',
    baseStats: { atk: 24, def: 16, hp: 82 }
  },

  // ===== N (10) =====
  {
    id: 'char_021', name: '路人甲', rarity: 'N', specialty: 'warrior', age: 28,
    desc: '连名字都懒得说的普通人。"活着就行，别的以后再说。"',
    baseStats: { atk: 12, def: 10, hp: 60 }
  },
  {
    id: 'char_022', name: '流浪汉老赵', rarity: 'N', specialty: 'scout', age: 50,
    desc: '在桥洞住了十年的流浪者，反而最先适应末日。"有啥好怕的，我一直活在末日里。"',
    baseStats: { atk: 10, def: 12, hp: 65 }
  },
  {
    id: 'char_023', name: '小学生豆豆', rarity: 'N', specialty: 'lucky', age: 11,
    desc: '父母下落不明的勇敢小孩。眼尖手快，总能在废墟里翻出被大人忽略的好东西。',
    baseStats: { atk: 8, def: 8, hp: 50 }
  },
  {
    id: 'char_024', name: '超市收银员', rarity: 'N', specialty: 'chef', age: 25,
    desc: '胆小但细心的姑娘，记得每种食品的保质期。末日里她的记忆力比任何检测仪都好使。',
    baseStats: { atk: 9, def: 10, hp: 55 }
  },
  {
    id: 'char_025', name: '外卖小哥', rarity: 'N', specialty: 'scout', age: 23,
    desc: '跑单跑出了超强方向感，骑电动车甩掉过一群丧尸。"这单超时了，但人还在。"',
    baseStats: { atk: 11, def: 9, hp: 58 }
  },
  {
    id: 'char_026', name: '大学生小林', rarity: 'N', specialty: 'artisan', age: 21,
    desc: '理想主义的工科生，坚信科学能拯救世界。动手能力差但学东西极快，给他时间就行。',
    baseStats: { atk: 10, def: 10, hp: 55 }
  },
  {
    id: 'char_027', name: '广场舞大妈', rarity: 'N', specialty: 'leader', age: 55,
    desc: '嗓门震天的社区风云人物。管不了丧尸但管得了人，营地秩序被她安排得明明白白。',
    baseStats: { atk: 8, def: 12, hp: 62 }
  },
  {
    id: 'char_028', name: '网吧少年', rarity: 'N', specialty: 'shooter', age: 17,
    desc: '两千小时FPS游戏经验的辍学少年。第一次摸真枪手抖得厉害，但瞄准直觉惊人。',
    baseStats: { atk: 14, def: 8, hp: 52 }
  },
  {
    id: 'char_029', name: '健身教练', rarity: 'N', specialty: 'warrior', age: 30,
    desc: '自恋的肌肉男，末日前还在发健身自拍。体能过硬但怕血，正在努力克服。',
    baseStats: { atk: 15, def: 12, hp: 63 }
  },
  {
    id: 'char_030', name: '退休老中医', rarity: 'N', specialty: 'doctor', age: 65,
    desc: '固执的老头，坚持用草药治病。跑得慢脾气倔，但他配的止血散确实管用。',
    baseStats: { atk: 8, def: 10, hp: 55 }
  }
];

var PROFILE_VERSION = 4;
var PROFILE_ROWS = [
  ['char_001', '克制坚定，保护欲极强', '最后防线', '驻防时战力提高20%', { guardPowerPercent: 20 }, [58, 52, 190], ['male', '#b97855', '#28221f', 'buzz', '#3f4a42', '#c9513d', 'square', 'stern', 'scar']],
  ['char_002', '冷静理性，凡事结果优先', '战地手术', '营地治疗速度提高35%', { healSpeedPercent: 35 }, [32, 44, 175], ['female', '#e2ad88', '#342c2a', 'long', '#d8d5ca', '#6f9870', 'v', 'calm', 'mask']],
  ['char_003', '乐观健谈，对机械近乎偏执', '废土工程师', '执行材料回收时产量提高35%', { salvageYieldPercent: 35 }, [40, 50, 185], ['male', '#c98b63', '#5c5148', 'bald', '#6b5846', '#d4a44d', 'round', 'warm', 'goggles']],
  ['char_004', '疏离警觉，只相信自己的判断', '夜行猎手', '个人战力提高16%', { combatPowerPercent: 16 }, [68, 30, 145], ['male', '#9f694d', '#191817', 'hood', '#252b2b', '#8fa3a1', 'long', 'wary', 'eyepatch']],
  ['char_005', '强势自律，把秩序看得高于一切', '重建秩序', '士气不会低于45', { moraleFloor: 45 }, [38, 58, 190], ['male', '#b77d5e', '#34302b', 'side', '#4c5550', '#d4a44d', 'square', 'stern', 'scarf']],

  ['char_006', '温柔倔强，无法放弃任何伤员', '急救本能', '营地治疗速度提高20%', { healSpeedPercent: 20 }, [26, 36, 145], ['female', '#e3b18d', '#30251f', 'twintail', '#d9d8cf', '#c9513d', 'v', 'warm', 'bandage']],
  ['char_007', '沉默谨慎，习惯先观察再行动', '山野追踪', '任务遭遇危险概率降低12%', { encounterReduction: 12 }, [45, 32, 130], ['male', '#ae7651', '#2a251f', 'cap', '#4c5c45', '#b78b52', 'long', 'wary', 'scarf']],
  ['char_008', '脾气暴躁，对手艺绝不妥协', '精炼回收', '执行材料回收时产量提高20%', { salvageYieldPercent: 20 }, [38, 44, 150], ['male', '#b87b56', '#302721', 'crop', '#5c4a3e', '#d4a44d', 'square', 'stern', 'goggles']],
  ['char_009', '豁达幽默，认为热饭能稳住人心', '慰藉料理', '全员用餐额外恢复3点士气', { mealMoraleBonus: 3 }, [28, 38, 145], ['male', '#c98f67', '#3a3029', 'cap', '#6d5c42', '#d4a44d', 'round', 'cheerful', 'apron']],
  ['char_010', '正义感强，危险时永远站在前排', '战术警戒', '驻防时战力提高12%', { guardPowerPercent: 12 }, [52, 40, 145], ['female', '#d7a17d', '#272321', 'pony', '#34433f', '#c9513d', 'square', 'stern', 'scar']],
  ['char_011', '社交拘谨，面对设备时异常自信', '精密拆解', '执行材料回收时产量提高20%', { salvageYieldPercent: 20 }, [36, 34, 125], ['male', '#d2a17f', '#24211f', 'messy', '#394749', '#6f9191', 'long', 'calm', 'glasses']],
  ['char_012', '大胆乐观，总能把坏事变成机会', '逆境好运', '任务奖励提高15%', { missionRewardPercent: 15 }, [35, 28, 120], ['female', '#e7b68f', '#5a3929', 'long', '#66524c', '#d4a44d', 'v', 'cheerful', 'headset']],

  ['char_013', '闲不下来，路线记忆极好', '熟路快行', '体力消耗降低10%', { staminaCostReduction: 10 }, [31, 24, 105], ['male', '#c78b67', '#302824', 'cap', '#4b5650', '#d4a44d', 'oval', 'alert', 'headset']],
  ['char_014', '沉稳可靠，从不夸大承诺', '标准警戒', '驻防时战力提高8%', { guardPowerPercent: 8 }, [38, 30, 120], ['male', '#b77855', '#26221e', 'buzz', '#414a43', '#8b8170', 'square', 'calm', 'scar']],
  ['char_015', '心软细致，对伤痛格外敏感', '兽医经验', '营地治疗速度提高12%', { healSpeedPercent: 12 }, [25, 30, 110], ['female', '#d9a47f', '#46342c', 'braid', '#cbc7b9', '#6f9870', 'oval', 'warm', 'glasses']],
  ['char_016', '讲义气，越混乱越能活跃气氛', '烟火气', '全员用餐额外恢复2点士气', { mealMoraleBonus: 2 }, [29, 26, 112], ['male', '#ad704c', '#29221e', 'crop', '#604a3c', '#c9513d', 'round', 'cheerful', 'apron']],
  ['char_017', '尽职保守，习惯把风险挡在门外', '守门人', '驻防时战力提高6%', { guardPowerPercent: 6 }, [34, 38, 130], ['male', '#c18965', '#31302b', 'crop', '#3f4642', '#d4a44d', 'square', 'calm', 'cap']],
  ['char_018', '话多手快，拆东西比解释更擅长', '线路回收', '执行材料回收时产量提高12%', { salvageYieldPercent: 12 }, [28, 29, 105], ['male', '#c98f6c', '#3d3129', 'messy', '#3f5150', '#6f9191', 'oval', 'alert', 'goggles']],
  ['char_019', '严谨克制，对药品数量极度敏感', '剂量管理', '营地治疗速度提高10%', { healSpeedPercent: 10 }, [23, 27, 100], ['female', '#d6a07c', '#312722', 'bob', '#d4d0c3', '#c9513d', 'v', 'stern', 'glasses']],
  ['char_020', '粗犷直接，面对猎物毫不迟疑', '猎物直觉', '个人战力提高8%', { combatPowerPercent: 8 }, [39, 25, 108], ['male', '#9f6548', '#29231f', 'cap', '#4e493c', '#b78b52', 'square', 'wary', 'scarf']],

  ['char_021', '现实随和，只想踏实活下去', '求生反应', '个人战力提高3%', { combatPowerPercent: 3 }, [22, 18, 82], ['male', '#c78a64', '#342b26', 'short', '#494c46', '#8b8170', 'oval', 'wary', 'bandage']],
  ['char_022', '看似消沉，实际极懂城市缝隙', '桥下生存', '任务遭遇危险概率降低5%', { encounterReduction: 5 }, [18, 24, 95], ['male', '#9c674b', '#50483f', 'messy', '#544c43', '#8b8170', 'long', 'calm', 'hood']],
  ['char_023', '勇敢好奇，总能看到被忽略的东西', '小小发现家', '任务奖励提高8%', { missionRewardPercent: 8 }, [14, 15, 72], ['male', '#e0ad83', '#33271f', 'cap', '#596153', '#d4a44d', 'round', 'cheerful', 'bandage']],
  ['char_024', '胆小细心，对库存变化非常敏锐', '保质期记忆', '全员用餐额外恢复1点士气', { mealMoraleBonus: 1 }, [16, 20, 80], ['female', '#dfac86', '#3c2d27', 'twintail', '#55615b', '#c9513d', 'round', 'wary', 'scarf']],
  ['char_025', '急性子，方向感和耐力都很可靠', '跑单体能', '体力消耗降低8%', { staminaCostReduction: 8 }, [24, 17, 85], ['male', '#c98a63', '#25211f', 'helmet', '#47594f', '#d4a44d', 'oval', 'alert', 'headset']],
  ['char_026', '理想主义，愿意反复试错学习', '快速学习', '执行材料回收时产量提高8%', { salvageYieldPercent: 8 }, [18, 18, 82], ['male', '#d8a47f', '#332a24', 'messy', '#465359', '#6f9191', 'long', 'calm', 'glasses']],
  ['char_027', '热心强势，天然喜欢组织所有人', '社区主心骨', '士气不会低于30', { moraleFloor: 30 }, [17, 25, 92], ['female', '#bf815f', '#4b4038', 'bun', '#665349', '#d4a44d', 'square', 'stern', 'scarf']],
  ['char_028', '嘴硬胆小，但对射击有惊人直觉', '屏息瞄准', '个人战力提高5%', { combatPowerPercent: 5 }, [29, 14, 76], ['male', '#d3a17d', '#27231f', 'hood', '#383f45', '#6f9191', 'long', 'wary', 'headset']],
  ['char_029', '自信外向，体能好但仍在适应血腥', '耐力训练', '体力消耗降低5%', { staminaCostReduction: 5 }, [30, 22, 100], ['male', '#a96f50', '#241f1c', 'buzz', '#4d5147', '#c9513d', 'square', 'cheerful', 'bandage']],
  ['char_030', '固执慢热，相信经验胜过新设备', '草药止血', '营地治疗速度提高8%', { healSpeedPercent: 8 }, [15, 23, 88], ['male', '#b77e5d', '#70675e', 'bald', '#5d5749', '#6f9870', 'long', 'calm', 'glasses']]
];

var profiles = {};
for (var p = 0; p < PROFILE_ROWS.length; p++) {
  var row = PROFILE_ROWS[p];
  profiles[row[0]] = {
    personality: row[1],
    trait: { name: row[2], desc: row[3], effects: row[4] },
    baseStats: { atk: row[5][0], def: row[5][1], hp: row[5][2] },
    appearance: {
      gender: row[6][0], skin: row[6][1], hair: row[6][2], hairStyle: row[6][3],
      outfit: row[6][4], accent: row[6][5], face: row[6][6], expression: row[6][7], accessory: row[6][8]
    }
  };
}

var EXTRA_TRAITS = {
  char_001: ['decisive', 'cold_blooded', 'sentry_instinct'],
  char_002: ['steady_hands', 'cold_blooded', 'decisive'],
  char_003: ['resourceful', 'hardiness', 'decisive'],
  char_004: ['accurate_shot', 'cold_blooded', 'silent_step'],
  char_005: ['decisive', 'iron_will', 'sentry_instinct'],
  char_006: ['steady_hands', 'warm_heart'],
  char_007: ['accurate_shot', 'silent_step'],
  char_008: ['resourceful', 'decisive'],
  char_009: ['ration_planner', 'warm_heart'],
  char_010: ['decisive', 'sentry_instinct'],
  char_011: ['resourceful', 'hardiness'],
  char_012: ['scavenger_eye', 'hardiness'],
  char_013: ['hardiness'],
  char_014: ['decisive'],
  char_015: ['steady_hands'],
  char_016: ['ration_planner'],
  char_017: ['sentry_instinct'],
  char_018: ['resourceful'],
  char_019: ['cold_blooded'],
  char_020: ['accurate_shot']
};

var EXTRA_UNLOCK_STARS = {
  R: [3],
  SR: [1, 3],
  SSR: [1, 2, 4]
};

function cloneTrait(trait) {
  return JSON.parse(JSON.stringify(trait));
}

function buildTraits(character, signatureTrait) {
  var primary = cloneTrait(signatureTrait);
  primary.id = 'signature_' + character.id;
  primary.unlockStar = 1;
  primary.signature = true;
  var result = [primary];
  var ids = EXTRA_TRAITS[character.id] || [];
  var unlockStars = EXTRA_UNLOCK_STARS[character.rarity] || [];
  for (var i = 0; i < ids.length; i++) {
    var definition = TraitCatalog[ids[i]];
    if (!definition) continue;
    var trait = cloneTrait(definition);
    trait.unlockStar = unlockStars[i] || 1;
    result.push(trait);
  }
  return result;
}

for (var i = 0; i < characters.length; i++) {
  var profile = profiles[characters[i].id];
  if (!profile) continue;
  characters[i].profileVersion = PROFILE_VERSION;
  characters[i].personality = profile.personality;
  characters[i].traits = buildTraits(characters[i], profile.trait);
  characters[i].trait = characters[i].traits[0];
  characters[i].baseStats = profile.baseStats;
  characters[i].appearance = profile.appearance;
}

module.exports = characters;
