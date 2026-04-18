module.exports = [
  {
    id: 'search_easy', type: 'search', name: '搜索附近街区', difficulty: 'easy',
    requiredPower: 50, staminaCost: 30, unlockDay: 1,
    rewards: { wood: [5, 10], food: [3, 5], money: [10, 30] },
    encounterRate: 0.3, enemyPower: 40,
    desc: '在营地附近的街区搜寻物资'
  },
  {
    id: 'search_normal', type: 'search', name: '探索废弃超市', difficulty: 'normal',
    requiredPower: 100, staminaCost: 40, unlockDay: 3, unlockCommandLevel: 1,
    rewards: { wood: [10, 20], steel: [3, 5], cloth: [3, 5], money: [30, 60] },
    encounterRate: 0.5, enemyPower: 80,
    desc: '超市里或许还有不少物资'
  },
  {
    id: 'search_hard', type: 'search', name: '突入军事仓库', difficulty: 'hard',
    requiredPower: 200, staminaCost: 50, unlockDay: 7, unlockCommandLevel: 2,
    rewards: { steel: [10, 15], electronics: [2, 3], money: [60, 100] },
    encounterRate: 0.7, enemyPower: 180,
    desc: '军事仓库里有高级物资，但也很危险'
  },
  {
    id: 'search_extreme', type: 'search', name: '深入地下实验室', difficulty: 'extreme',
    requiredPower: 350, staminaCost: 60, unlockDay: 15, unlockCommandLevel: 3,
    rewards: { steel: [15, 25], electronics: [5, 8], medkit: [2, 4], money: [100, 200] },
    encounterRate: 0.85, enemyPower: 320,
    desc: '传闻地下有个废弃的研究所'
  },
  {
    id: 'special_survivor', type: 'special', name: '幸存者求援', difficulty: 'normal',
    requiredPower: 80, staminaCost: 35, unlockDay: 5,
    rewards: { money: [20, 40] }, specialReward: 'free_recruit',
    encounterRate: 0.4, enemyPower: 70,
    desc: '收到无线电求救信号'
  },
  {
    id: 'special_convoy', type: 'special', name: '商队护送', difficulty: 'hard',
    requiredPower: 180, staminaCost: 45, unlockDay: 10,
    rewards: { money: [200, 400] },
    encounterRate: 0.6, enemyPower: 160,
    desc: '帮流浪商队护送物资换取报酬'
  },
  {
    id: 'special_base', type: 'special', name: '军事基地探索', difficulty: 'extreme',
    requiredPower: 300, staminaCost: 55, unlockDay: 10,
    rewards: { steel: [20, 30], electronics: [8, 12], money: [150, 300] },
    encounterRate: 0.8, enemyPower: 280,
    desc: '高风险高回报的军事基地'
  }
];
