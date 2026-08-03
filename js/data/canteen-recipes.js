module.exports = [
  {
    id: 'grain_stew',
    name: '粗粮杂烩',
    level: 1,
    desc: '把能找到的谷物与罐头煮成一锅热食。',
    cost: { food: 5 },
    stamina: 18,
    morale: 3,
    power: 0.05,
    healthPercent: 0
  },
  {
    id: 'canned_soup',
    name: '罐头浓汤',
    level: 2,
    desc: '浓缩罐头配上干菜，能快速恢复行动能力。',
    cost: { food: 7 },
    stamina: 28,
    morale: 6,
    power: 0.08,
    healthPercent: 5
  },
  {
    id: 'herb_roast',
    name: '药草炖肉',
    level: 3,
    desc: '加入药草慢炖的肉食，可以缓解轻微伤痛。',
    cost: { food: 10 },
    stamina: 40,
    morale: 9,
    power: 0.12,
    healthPercent: 12
  },
  {
    id: 'camp_feast',
    name: '营地庆功宴',
    level: 4,
    desc: '只有稳定营地才能负担的丰盛宴席。',
    cost: { food: 14 },
    stamina: 60,
    morale: 15,
    power: 0.18,
    healthPercent: 20
  }
];
