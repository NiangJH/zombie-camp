module.exports = [
  {
    id: 'search_easy', type: 'collect', name: '搜索附近街区', difficulty: 'easy', durationDays: 1,
    locationTags: ['residential', 'street'], peopleTags: ['scavenger'], contentTags: ['wood', 'food'],
    requiredPower: 45, staminaCost: 20, rewards: { wood: [14, 22], food: [8, 12], gems: [1, 2], money: [30, 50] },
    encounterRate: 0.25, enemyPower: 35, desc: '收集木材与食物'
  },
  {
    id: 'collect_farm', type: 'collect', name: '清理废弃农场', difficulty: 'easy', durationDays: 1,
    locationTags: ['farm', 'rural'], peopleTags: ['farmer', 'scavenger'], contentTags: ['food', 'cloth'],
    requiredPower: 55, staminaCost: 22, rewards: { food: [14, 22], cloth: [6, 10], gems: [1, 2], money: [25, 45] },
    encounterRate: 0.28, enemyPower: 42, desc: '收集食物和布料'
  },
  {
    id: 'rescue_house', type: 'rescue', name: '营救受困住户', difficulty: 'easy', durationDays: 1,
    locationTags: ['residential', 'apartment'], peopleTags: ['civilian', 'family'], contentTags: ['rescue', 'medical'],
    requiredPower: 60, staminaCost: 25, rewards: { medkit: [2, 3], cloth: [4, 8], gems: [2, 3], money: [35, 60] },
    encounterRate: 0.32, enemyPower: 48, specialReward: 'free_recruit', desc: '救出被困的幸存者'
  },
  {
    id: 'explore_market', type: 'explore', name: '探索废弃超市', difficulty: 'normal', durationDays: 2,
    locationTags: ['market', 'urban'], peopleTags: ['scavenger', 'civilian'], contentTags: ['map', 'food'],
    requiredPower: 95, staminaCost: 35, rewards: { food: [22, 34], steel: [8, 14], gems: [2, 4], money: [65, 110] },
    encounterRate: 0.45, enemyPower: 80, desc: '深入超市搜索稀缺资源'
  },
  {
    id: 'rescue_station', type: 'rescue', name: '车站救援行动', difficulty: 'normal', durationDays: 2,
    locationTags: ['station', 'transit'], peopleTags: ['civilian', 'survivor'], contentTags: ['rescue', 'transport'],
    requiredPower: 110, staminaCost: 38, rewards: { cloth: [12, 20], medkit: [2, 4], gems: [3, 5], money: [70, 120] },
    encounterRate: 0.50, enemyPower: 92, specialReward: 'free_recruit', desc: '响应车站的求救信号'
  },
  {
    id: 'eliminate_block', type: 'eliminate', name: '肃清商业街', difficulty: 'normal', durationDays: 2,
    locationTags: ['commercial', 'urban'], peopleTags: ['merchant', 'raider'], contentTags: ['horde', 'ammo'],
    requiredPower: 120, staminaCost: 40, rewards: { steel: [12, 20], lightAmmo: [5, 10], gems: [3, 6], money: [85, 145] },
    encounterRate: 0.70, enemyPower: 105, desc: '歼灭盘踞商业街的尸群'
  },
  {
    id: 'explore_lab', type: 'explore', name: '深入地下实验室', difficulty: 'hard', durationDays: 3,
    locationTags: ['laboratory', 'underground'], peopleTags: ['scientist', 'security'], contentTags: ['data', 'medical'],
    requiredPower: 190, staminaCost: 50, rewards: { electronics: [7, 12], medkit: [4, 7], gems: [12, 18], money: [150, 240] },
    encounterRate: 0.72, enemyPower: 175, desc: '探索危险的地下设施'
  },
  {
    id: 'collect_arsenal', type: 'collect', name: '突入军事仓库', difficulty: 'hard', durationDays: 3,
    locationTags: ['military', 'warehouse'], peopleTags: ['soldier', 'raider'], contentTags: ['ammo', 'steel'],
    requiredPower: 210, staminaCost: 52, rewards: { steel: [24, 38], rifleAmmo: [12, 24], gems: [13, 20], money: [140, 230] },
    encounterRate: 0.75, enemyPower: 190, desc: '夺取钢材和弹药'
  },
  {
    id: 'eliminate_horde', type: 'eliminate', name: '歼灭游荡尸群', difficulty: 'hard', durationDays: 3,
    locationTags: ['highway', 'outskirts'], peopleTags: ['raider', 'survivor'], contentTags: ['horde', 'defense'],
    requiredPower: 230, staminaCost: 55, rewards: { steel: [20, 32], electronics: [6, 10], gems: [15, 24], money: [180, 280] },
    encounterRate: 0.88, enemyPower: 215, desc: '主动清除营地周边威胁'
  },
  {
    id: 'explore_base', type: 'explore', name: '军事基地远征', difficulty: 'extreme', durationDays: 4,
    locationTags: ['military', 'airfield'], peopleTags: ['soldier', 'engineer'], contentTags: ['data', 'electronics'],
    requiredPower: 330, staminaCost: 65, rewards: { steel: [40, 62], electronics: [14, 24], gems: [20, 30], money: [280, 450] },
    encounterRate: 0.90, enemyPower: 310, desc: '高风险的远距离探索'
  },
  {
    id: 'rescue_convoy', type: 'rescue', name: '护送幸存者车队', difficulty: 'extreme', durationDays: 4,
    locationTags: ['highway', 'convoy'], peopleTags: ['civilian', 'driver'], contentTags: ['escort', 'rescue'],
    requiredPower: 350, staminaCost: 65, rewards: { food: [42, 65], medkit: [8, 14], gems: [22, 32], money: [300, 480] },
    encounterRate: 0.86, enemyPower: 325, specialReward: 'free_recruit', desc: '护送车队安全抵达营地'
  },
  {
    id: 'eliminate_nest', type: 'eliminate', name: '摧毁感染巢穴', difficulty: 'extreme', durationDays: 4,
    locationTags: ['nest', 'industrial'], peopleTags: ['scientist', 'cultist'], contentTags: ['infection', 'explosive'],
    requiredPower: 380, staminaCost: 70, rewards: { steel: [38, 58], electronics: [18, 28], gems: [28, 40], money: [360, 560] },
    encounterRate: 0.95, enemyPower: 360, desc: '摧毁大规模感染源'
  }
];
