module.exports = [
  {
    id: 'search_easy', type: 'collect', name: '搜索附近街区', difficulty: 'easy', durationDays: 1,
    requiredPower: 45, staminaCost: 20, rewards: { wood: [6, 12], food: [4, 8], money: [15, 30] },
    encounterRate: 0.25, enemyPower: 35, desc: '收集木材与食物'
  },
  {
    id: 'collect_farm', type: 'collect', name: '清理废弃农场', difficulty: 'easy', durationDays: 1,
    requiredPower: 55, staminaCost: 22, rewards: { food: [8, 14], cloth: [2, 5], money: [10, 25] },
    encounterRate: 0.28, enemyPower: 42, desc: '收集食物和布料'
  },
  {
    id: 'rescue_house', type: 'rescue', name: '营救受困住户', difficulty: 'easy', durationDays: 1,
    requiredPower: 60, staminaCost: 25, rewards: { medkit: [1, 2], money: [20, 35] },
    encounterRate: 0.32, enemyPower: 48, specialReward: 'free_recruit', desc: '救出被困的幸存者'
  },
  {
    id: 'explore_market', type: 'explore', name: '探索废弃超市', difficulty: 'normal', durationDays: 2,
    requiredPower: 95, staminaCost: 35, rewards: { food: [12, 22], steel: [3, 7], money: [35, 65] },
    encounterRate: 0.45, enemyPower: 80, desc: '深入超市搜索稀缺资源'
  },
  {
    id: 'rescue_station', type: 'rescue', name: '车站救援行动', difficulty: 'normal', durationDays: 2,
    requiredPower: 110, staminaCost: 38, rewards: { cloth: [6, 10], medkit: [1, 3], gems: [1, 2], money: [40, 75] },
    encounterRate: 0.50, enemyPower: 92, specialReward: 'free_recruit', desc: '响应车站的求救信号'
  },
  {
    id: 'eliminate_block', type: 'eliminate', name: '肃清商业街', difficulty: 'normal', durationDays: 2,
    requiredPower: 120, staminaCost: 40, rewards: { steel: [5, 9], gems: [1, 3], money: [55, 90] },
    encounterRate: 0.70, enemyPower: 105, desc: '歼灭盘踞商业街的尸群'
  },
  {
    id: 'explore_lab', type: 'explore', name: '深入地下实验室', difficulty: 'hard', durationDays: 3,
    requiredPower: 190, staminaCost: 50, rewards: { electronics: [3, 7], medkit: [2, 4], gems: [2, 4], money: [90, 150] },
    encounterRate: 0.72, enemyPower: 175, desc: '探索危险的地下设施'
  },
  {
    id: 'collect_arsenal', type: 'collect', name: '突入军事仓库', difficulty: 'hard', durationDays: 3,
    requiredPower: 210, staminaCost: 52, rewards: { steel: [14, 24], rifleAmmo: [6, 15], gems: [2, 5], money: [80, 140] },
    encounterRate: 0.75, enemyPower: 190, desc: '夺取钢材和弹药'
  },
  {
    id: 'eliminate_horde', type: 'eliminate', name: '歼灭游荡尸群', difficulty: 'hard', durationDays: 3,
    requiredPower: 230, staminaCost: 55, rewards: { steel: [10, 18], electronics: [2, 5], gems: [3, 6], money: [110, 180] },
    encounterRate: 0.88, enemyPower: 215, desc: '主动清除营地周边威胁'
  },
  {
    id: 'explore_base', type: 'explore', name: '军事基地远征', difficulty: 'extreme', durationDays: 4,
    requiredPower: 330, staminaCost: 65, rewards: { steel: [25, 40], electronics: [8, 14], gems: [5, 10], money: [180, 300] },
    encounterRate: 0.90, enemyPower: 310, desc: '高风险的远距离探索'
  },
  {
    id: 'rescue_convoy', type: 'rescue', name: '护送幸存者车队', difficulty: 'extreme', durationDays: 4,
    requiredPower: 350, staminaCost: 65, rewards: { food: [25, 40], medkit: [4, 8], gems: [5, 9], money: [200, 320] },
    encounterRate: 0.86, enemyPower: 325, specialReward: 'free_recruit', desc: '护送车队安全抵达营地'
  },
  {
    id: 'eliminate_nest', type: 'eliminate', name: '摧毁感染巢穴', difficulty: 'extreme', durationDays: 4,
    requiredPower: 380, staminaCost: 70, rewards: { steel: [22, 36], electronics: [10, 16], gems: [8, 15], money: [240, 380] },
    encounterRate: 0.95, enemyPower: 360, desc: '摧毁大规模感染源'
  }
];
