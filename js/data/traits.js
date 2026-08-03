module.exports = {
  accurate_shot: {
    id: 'accurate_shot', name: '精准射手',
    desc: '善于校准呼吸与弹道，射击战力提高12%',
    effects: { shootingAccuracyPercent: 12 }
  },
  decisive: {
    id: 'decisive', name: '果断处置',
    desc: '面对突发状况迅速决断，任务战力提高10%',
    effects: { missionPowerPercent: 10 }
  },
  cold_blooded: {
    id: 'cold_blooded', name: '冷血判断',
    desc: '危机中压制情绪，士气损失降低35%',
    effects: { moraleLossReduction: 35 }
  },
  silent_step: {
    id: 'silent_step', name: '无声行者',
    desc: '善于隐藏队伍踪迹，任务遭遇概率降低8%',
    effects: { encounterReduction: 8 }
  },
  steady_hands: {
    id: 'steady_hands', name: '稳定双手',
    desc: '高压环境下依然操作精准，治疗速度提高10%',
    effects: { healSpeedPercent: 10 }
  },
  resourceful: {
    id: 'resourceful', name: '变废为宝',
    desc: '能从废料中找出可用部件，材料回收提高12%',
    effects: { salvageYieldPercent: 12 }
  },
  sentry_instinct: {
    id: 'sentry_instinct', name: '防线直觉',
    desc: '能快速识别防线薄弱点，驻防战力提高10%',
    effects: { guardPowerPercent: 10 }
  },
  ration_planner: {
    id: 'ration_planner', name: '精打细算',
    desc: '合理规划食材用量，烹饪材料消耗降低10%',
    effects: { cookingCostReduction: 10 }
  },
  scavenger_eye: {
    id: 'scavenger_eye', name: '搜寻嗅觉',
    desc: '总能发现被忽略的物资，任务奖励提高8%',
    effects: { missionRewardPercent: 8 }
  },
  hardiness: {
    id: 'hardiness', name: '耐力过人',
    desc: '擅长控制行动节奏，体力消耗降低8%',
    effects: { staminaCostReduction: 8 }
  },
  iron_will: {
    id: 'iron_will', name: '钢铁意志',
    desc: '绝境中依然维持斗志，士气不会低于40',
    effects: { moraleFloor: 40 }
  },
  warm_heart: {
    id: 'warm_heart', name: '稳定人心',
    desc: '善于缓解营地压力，用餐额外恢复2点士气',
    effects: { mealMoraleBonus: 2 }
  },
  battle_hardened: {
    id: 'battle_hardened', name: '久经战阵',
    desc: '实战经验形成条件反射，个人战力提高8%',
    effects: { combatPowerPercent: 8 }
  }
};
