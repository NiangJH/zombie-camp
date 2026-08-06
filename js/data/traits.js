module.exports = {
  accurate_shot: {
    id: 'accurate_shot', name: '弹壳呼吸',
    desc: '枪响前会把呼吸压进弹壳落地的间隔，射击战力提高12%',
    effects: { shootingAccuracyPercent: 12 }
  },
  decisive: {
    id: 'decisive', name: '三秒决断',
    desc: '允许自己犹豫三秒，随后承担选择的全部后果，任务战力提高10%',
    effects: { missionPowerPercent: 10 }
  },
  cold_blooded: {
    id: 'cold_blooded', name: '冷面止损',
    desc: '危机中把情绪推迟到所有人安全以后，士气损失降低35%',
    effects: { moraleLossReduction: 35 }
  },
  silent_step: {
    id: 'silent_step', name: '藏声',
    desc: '知道哪块玻璃会响，也知道什么时候连呼吸都该放轻，任务遭遇概率降低8%',
    effects: { encounterReduction: 8 }
  },
  steady_hands: {
    id: 'steady_hands', name: '无颤区',
    desc: '双手一旦进入工作范围，恐惧就被隔在指尖之外，治疗速度提高10%',
    effects: { healSpeedPercent: 10 }
  },
  resourceful: {
    id: 'resourceful', name: '废墟拆解',
    desc: '看见的不是废料，而是尚未分离的零件，材料回收提高12%',
    effects: { salvageYieldPercent: 12 }
  },
  sentry_instinct: {
    id: 'sentry_instinct', name: '听墙',
    desc: '从木板受力和铁丝震动里听出防线缺口，驻防战力提高10%',
    effects: { guardPowerPercent: 10 }
  },
  ration_planner: {
    id: 'ration_planner', name: '秤勺',
    desc: '每一勺都让有限食材落到真正需要的人碗里，烹饪材料消耗降低10%',
    effects: { cookingCostReduction: 10 }
  },
  scavenger_eye: {
    id: 'scavenger_eye', name: '余光拾荒',
    desc: '撤离时仍会记住墙缝里最后一件可用物资，任务奖励提高8%',
    effects: { missionRewardPercent: 8 }
  },
  hardiness: {
    id: 'hardiness', name: '长路呼吸',
    desc: '把最难走的一段路拆成一次次呼吸，体力消耗降低8%',
    effects: { staminaCostReduction: 8 }
  },
  iron_will: {
    id: 'iron_will', name: '锚定',
    desc: '用一件必须完成的事把自己钉在崩溃之前，士气不会低于40',
    effects: { moraleFloor: 40 }
  },
  warm_heart: {
    id: 'warm_heart', name: '留灯',
    desc: '总替晚归的人留一盏灯和一句没问出口的话，用餐额外恢复2点士气',
    effects: { mealMoraleBonus: 2 }
  },
  battle_hardened: {
    id: 'battle_hardened', name: '旧伤记忆',
    desc: '身体记得上一次险些致命的错误，个人战力提高8%',
    effects: { combatPowerPercent: 8 }
  }
};
