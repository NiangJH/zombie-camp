module.exports = {
  tent: {
    name: '帐篷', emoji: '⛺', desc: '治疗伤病的成员',
    category: 'medical',
    unlockDay: 0,
    levels: [
      null,
      { desc: '同时治疗3人，可制作基础药品', treatSlots: 3, healSpeedMod: 1.0, medicineTier: 1, canTreatInfection: false, cost: null },
      { desc: '同时治疗4人，治疗速度+30%，可制作医疗包', treatSlots: 4, healSpeedMod: 1.3, medicineTier: 2, canTreatInfection: false, cost: { wood: 20, cloth: 10 } },
      { desc: '同时治疗5人，治疗速度+70%，可治感染', treatSlots: 5, healSpeedMod: 1.7, medicineTier: 3, canTreatInfection: true, cost: { wood: 40, cloth: 20, medkit: 5 } },
      { desc: '同时治疗7人，治疗速度+120%', treatSlots: 7, healSpeedMod: 2.2, medicineTier: 4, canTreatInfection: true, cost: { steel: 20, medkit: 15 } }
    ]
  },

  dormitory: {
    name: '宿舍', emoji: '🏠', desc: '成员休息恢复体力',
    category: 'rest',
    unlockDay: 0,
    levels: [
      null,
      { desc: '最多20名成员，每晚恢复20体力', capacity: 20, staminaRecovery: 20, moraleBonus: 0, cost: null },
      { desc: '最多30名成员，每晚恢复30体力', capacity: 30, staminaRecovery: 30, moraleBonus: 2, cost: { wood: 15, cloth: 15 } },
      { desc: '最多40名成员，每晚恢复40体力', capacity: 40, staminaRecovery: 40, moraleBonus: 4, cost: { wood: 30, steel: 10 } },
      { desc: '最多50名成员，每晚恢复50体力，士气+6', capacity: 50, staminaRecovery: 50, moraleBonus: 6, cost: { steel: 25 } }
    ]
  },

  command: {
    name: '指挥所', emoji: '🏛️', desc: '派遣任务的中心',
    category: 'mission',
    unlockDay: 0,
    levels: [
      null,
      { desc: '每日刷新3个任务，同时执行5个', missionSlots: 5, dailyMissionCount: 3, highRewardChance: 0.05, cost: null },
      { desc: '同时执行7个，高奖励任务概率+12%', missionSlots: 7, dailyMissionCount: 3, highRewardChance: 0.12, cost: { wood: 25, steel: 10 } },
      { desc: '同时执行9个，高奖励任务概率+20%', missionSlots: 9, dailyMissionCount: 3, highRewardChance: 0.20, cost: { steel: 30, electronics: 5 } },
      { desc: '同时执行12个，高奖励任务概率+30%', missionSlots: 12, dailyMissionCount: 3, highRewardChance: 0.30, cost: { steel: 50, electronics: 15 } }
    ]
  },

  radio: {
    name: '电台', emoji: '📻', desc: '招募新成员',
    category: 'recruit',
    unlockDay: 0,
    levels: [
      null,
      { desc: '基础概率：SR 6% / SSR 1%', freePull: 0, srRate: 0.06, ssrRate: 0.01, cost: { wood: 10, electronics: 2 } },
      { desc: '概率提升：SR 12% / SSR 3%', freePull: 0, srRate: 0.12, ssrRate: 0.03, cost: { wood: 20, electronics: 5 } },
      { desc: 'SR 18% / SSR 7%，每日免费1次', freePull: 1, srRate: 0.18, ssrRate: 0.07, cost: { steel: 20, electronics: 15 } },
      { desc: '最高概率：SR 23% / SSR 12%', freePull: 1, srRate: 0.23, ssrRate: 0.12, cost: { steel: 40, electronics: 30 } }
    ]
  },

  tower: {
    name: '哨塔', emoji: '🗼', desc: '主动防御与预警',
    category: 'defense',
    unlockDay: 0,
    levels: [
      null,
      { desc: '可部署3名守卫，基础防御+100', guardSlots: 3, defense: 100, guardPowerRate: 1.0, cost: { wood: 20, steel: 5 } },
      { desc: '可部署5名守卫，基础防御+170', guardSlots: 5, defense: 170, guardPowerRate: 1.15, cost: { wood: 30, steel: 15 } },
      { desc: '可部署7名守卫，基础防御+280', guardSlots: 7, defense: 280, guardPowerRate: 1.3, cost: { steel: 40, electronics: 10 } },
      { desc: '可部署10名守卫，基础防御+450', guardSlots: 10, defense: 450, guardPowerRate: 1.5, cost: { steel: 60, electronics: 20 } }
    ]
  },

  canteen: {
    name: '食堂', emoji: '🍲', desc: '制作餐食并组织全员用餐',
    category: 'logistics',
    unlockDay: 0,
    levels: [
      null,
      { desc: '可制作粗粮杂烩', recipeCount: 1, recipeName: '粗粮杂烩', mealTier: 1, cost: null },
      { desc: '解锁罐头浓汤', recipeCount: 2, recipeName: '罐头浓汤', mealTier: 2, cost: { wood: 15 } },
      { desc: '解锁药草炖肉', recipeCount: 3, recipeName: '药草炖肉', mealTier: 3, cost: { steel: 20 } },
      { desc: '解锁营地庆功宴', recipeCount: 4, recipeName: '营地庆功宴', mealTier: 4, cost: { steel: 30 } }
    ]
  },

  workshop: {
    name: '工坊', emoji: '🔨', desc: '制造武器与装备',
    category: 'craft',
    unlockDay: 0,
    levels: [
      null,
      { desc: '制造基础武器(木棒、简易弓)', craftTier: 'basic', canEnhance: false, canStarUp: false, cost: { wood: 20 } },
      { desc: '中级武器+护甲', craftTier: 'medium', canEnhance: false, canStarUp: false, cost: { steel: 15 } },
      { desc: '高级武器，可强化', craftTier: 'advanced', canEnhance: true, canStarUp: false, cost: { steel: 30 } },
      { desc: '特殊武器，可升星', craftTier: 'special', canEnhance: true, canStarUp: true, cost: { steel: 50 } }
    ]
  },

  wall: {
    name: '围墙', emoji: '🧱', desc: '被动防御设施',
    category: 'defense',
    unlockDay: 0,
    levels: [
      null,
      { desc: '木栅栏，营地防御+50', defense: 50, autoDamage: 0, cost: { wood: 30 } },
      { desc: '加固围墙，防御+100', defense: 100, autoDamage: 0, cost: { wood: 50, steel: 10 } },
      { desc: '钢铁围墙，防御+200', defense: 200, autoDamage: 0, cost: { steel: 40 } },
      { desc: '电网围墙，防御+350，自动伤害', defense: 350, autoDamage: 1, cost: { steel: 60, electronics: 20 } }
    ]
  }
};
