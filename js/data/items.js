module.exports = {
  weapons: [
    // Tier 1 - N
    { id: 'wpn_001', name: '木棒', tier: 'N', bonus: { atk: 5 }, desc: '聊胜于无' },
    { id: 'wpn_002', name: '菜刀', tier: 'N', bonus: { atk: 8 }, desc: '厨房里顺来的' },
    { id: 'wpn_003', name: '简易弓', tier: 'N', bonus: { atk: 7 }, desc: '树枝和绳子做的' },
    // Tier 2 - R
    { id: 'wpn_004', name: '铁管', tier: 'R', bonus: { atk: 12 }, desc: '结实耐用的铁管' },
    { id: 'wpn_005', name: '弩', tier: 'R', bonus: { atk: 15 }, desc: '安静高效的远程武器' },
    { id: 'wpn_006', name: '匕首', tier: 'R', bonus: { atk: 10, def: 3 }, desc: '近身格斗利器' },
    // Tier 3 - SR
    { id: 'wpn_007', name: '武士刀', tier: 'SR', bonus: { atk: 22 }, desc: '锋利无比的冷兵器' },
    { id: 'wpn_008', name: '改装步枪', tier: 'SR', type: 'weapon', firearm: true, ammoType: 'rifleAmmo', bonus: { atk: 28 }, desc: '民间改装的半自动步枪' },
    { id: 'wpn_009', name: '战斧', tier: 'SR', bonus: { atk: 25, hp: 20 }, desc: '劈僵尸如砍瓜切菜' },
    // Tier 4 - SSR
    { id: 'wpn_010', name: '军用突击步枪', tier: 'SSR', type: 'weapon', firearm: true, ammoType: 'rifleAmmo', bonus: { atk: 40 }, desc: '制式军用武器' },
    { id: 'wpn_011', name: '狙击枪', tier: 'SSR', type: 'weapon', firearm: true, ammoType: 'rifleAmmo', bonus: { atk: 50 }, desc: '千米之外取敌首级' },
    { id: 'wpn_012', name: '电锯', tier: 'SSR', bonus: { atk: 45, hp: 30 }, desc: '暴力美学的终极体现' }
  ],

  armors: [
    // Tier 1 - N
    { id: 'arm_001', name: '布衣', tier: 'N', bonus: { def: 5 }, desc: '普通衣服' },
    { id: 'arm_002', name: '皮外套', tier: 'N', bonus: { def: 8 }, desc: '厚实的皮夹克' },
    // Tier 2 - R
    { id: 'arm_003', name: '防刺服', tier: 'R', bonus: { def: 12 }, desc: '能挡住僵尸的抓咬' },
    { id: 'arm_004', name: '头盔', tier: 'R', bonus: { def: 10, hp: 15 }, desc: '保护要害部位' },
    // Tier 3 - SR
    { id: 'arm_005', name: '防弹衣', tier: 'SR', bonus: { def: 22, hp: 20 }, desc: '警用防弹背心' },
    { id: 'arm_006', name: '军用护甲', tier: 'SR', bonus: { def: 25 }, desc: '正规军事装备' },
    // Tier 4 - SSR
    { id: 'arm_007', name: '特种作战服', tier: 'SSR', bonus: { def: 38, hp: 40 }, desc: '特种部队专用装备' },
    { id: 'arm_008', name: '动力装甲', tier: 'SSR', bonus: { def: 45, hp: 50, atk: 10 }, desc: '传说中的动力外骨骼' }
  ]
};
