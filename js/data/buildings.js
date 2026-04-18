module.exports = {
  tent: {
    name: '帐篷', emoji: '⛺', desc: '治疗伤病的成员',
    category: 'medical',
    unlockDay: 0,
    levels: [
      null,
      { desc: '同时治疗1人，轻伤1天/重伤3天', treatSlots: 1, healSpeedMod: 1.0, canTreatInfection: false, cost: null },
      { desc: '同时治疗2人，速度+20%', treatSlots: 2, healSpeedMod: 1.2, canTreatInfection: false, cost: { wood: 20, cloth: 10 } },
      { desc: '同时治疗3人，速度+40%，可治感染', treatSlots: 3, healSpeedMod: 1.4, canTreatInfection: true, cost: { wood: 40, cloth: 20, medkit: 5 } },
      { desc: '同时治疗4人，速度+60%', treatSlots: 4, healSpeedMod: 1.6, canTreatInfection: true, cost: { steel: 20, medkit: 15 } }
    ]
  },

  dormitory: {
    name: '宿舍', emoji: '🏠', desc: '成员休息恢复体力',
    category: 'rest',
    unlockDay: 0,
    levels: [
      null,
      { desc: '容纳4人，每晚恢复20体力', capacity: 4, staminaRecovery: 20, moraleBonus: 0, cost: null },
      { desc: '容纳6人，每晚恢复30体力', capacity: 6, staminaRecovery: 30, moraleBonus: 0, cost: { wood: 15, cloth: 15 } },
      { desc: '容纳8人，每晚恢复40体力', capacity: 8, staminaRecovery: 40, moraleBonus: 0, cost: { wood: 30, steel: 10 } },
      { desc: '容纳10人，每晚恢复50体力，士气+5', capacity: 10, staminaRecovery: 50, moraleBonus: 5, cost: { steel: 25 } }
    ]
  },

  command: {
    name: '指挥所', emoji: '🏛️', desc: '派遣任务的中心',
    category: 'mission',
    unlockDay: 0,
    levels: [
      null,
      { desc: '同时执行1个任务', missionSlots: 1, taskTier: 'easy', cost: null },
      { desc: '同时2个任务，解锁中级任务', missionSlots: 2, taskTier: 'medium', cost: { wood: 25, steel: 10 } },
      { desc: '同时3个任务，解锁困难任务', missionSlots: 3, taskTier: 'hard', cost: { steel: 30, electronics: 5 } },
      { desc: '同时4个任务，解锁特殊任务', missionSlots: 4, taskTier: 'special', cost: { steel: 50, electronics: 15 } }
    ]
  },

  radio: {
    name: '电台', emoji: '📻', desc: '招募新成员',
    category: 'recruit',
    unlockDay: 0,
    levels: [
      null,
      { desc: '基础招募池(N+R)', pool: ['N', 'R'], freePull: 0, pityBonus: 0, cost: { wood: 10, electronics: 2 } },
      { desc: '解锁SR招募池', pool: ['N', 'R', 'SR'], freePull: 0, pityBonus: 0, cost: { wood: 20, electronics: 5 } },
      { desc: '解锁SSR池，每日1次免费招募', pool: ['N', 'R', 'SR', 'SSR'], freePull: 1, pityBonus: 0, cost: { steel: 20, electronics: 15 } },
      { desc: '改善保底机制，额外碎片奖励', pool: ['N', 'R', 'SR', 'SSR'], freePull: 1, pityBonus: 1, cost: { steel: 40, electronics: 30 } }
    ]
  },

  tower: {
    name: '哨塔', emoji: '🗼', desc: '主动防御与预警',
    category: 'defense',
    unlockDay: 0,
    levels: [
      null,
      { desc: '1名守卫，防御+100', guardSlots: 1, defense: 100, earlyWarning: false, searchlight: false, autoTraps: false, cost: { wood: 20, steel: 5 } },
      { desc: '2名守卫，防御+150，预警', guardSlots: 2, defense: 150, earlyWarning: true, searchlight: false, autoTraps: false, cost: { wood: 30, steel: 15 } },
      { desc: '3名守卫，防御+250，探照灯', guardSlots: 3, defense: 250, earlyWarning: true, searchlight: true, autoTraps: false, cost: { steel: 40, electronics: 10 } },
      { desc: '4名守卫，防御+450，自动陷阱', guardSlots: 4, defense: 450, earlyWarning: true, searchlight: true, autoTraps: true, cost: { steel: 60, electronics: 20 } }
    ]
  },

  canteen: {
    name: '食堂', emoji: '🍲', desc: '管理食物与烹饪',
    category: 'logistics',
    unlockDay: 0,
    levels: [
      null,
      { desc: '每人每天消耗1食物', foodRate: 1, canCook: false, storageMod: 1.0, spoilageMod: 1.0, feast: false, cost: null },
      { desc: '可烹饪增益食物', foodRate: 1, canCook: true, storageMod: 1.0, spoilageMod: 1.0, feast: false, cost: { wood: 15 } },
      { desc: '储量+50%，减少腐坏', foodRate: 1, canCook: true, storageMod: 1.5, spoilageMod: 0.5, feast: false, cost: { steel: 20 } },
      { desc: '宴会功能，大幅提升士气', foodRate: 1, canCook: true, storageMod: 1.5, spoilageMod: 0.5, feast: true, cost: { steel: 30 } }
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
