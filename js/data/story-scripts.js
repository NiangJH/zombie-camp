module.exports = [
  {
    id: 'quest_001', day: 1, title: '序章：末日降临',
    triggerType: 'day', triggerValue: 1,
    narrative: [
      '病毒爆发后的第14天...',
      '你带着两名幸存者在废墟中找到了一块空地。',
      '"我们需要建立一个营地，才能在这个末日中活下去。"',
      '你看了看周围的断壁残垣，决定就地扎营。'
    ],
    rewards: { money: 50 },
    unlocks: {},
    nextQuest: 'quest_002'
  },
  {
    id: 'quest_002', day: 3, title: '发现废弃电台',
    triggerType: 'day', triggerValue: 3,
    narrative: [
      '搜索附近区域时，你发现了一台废弃的军用电台。',
      '"如果能修好它，也许能联系到其他幸存者..."',
      '你决定把它搬回营地。'
    ],
    rewards: { gems: 10 },
    unlocks: { building: 'radio' },
    nextQuest: 'quest_003'
  },
  {
    id: 'quest_003', day: 5, title: '第一次尸潮',
    triggerType: 'day', triggerValue: 5,
    narrative: [
      '入夜后，远处传来密集的脚步声和嘶吼。',
      '"不好！是尸潮！大量丧尸正在逼近！"',
      '你意识到营地的防御远远不够。',
      '"我们必须修建哨塔，才能在尸潮中活下来。"'
    ],
    rewards: { money: 100, wood: 20 },
    unlocks: { building: 'tower' },
    nextQuest: 'quest_004'
  },
  {
    id: 'quest_004', day: 7, title: '武器蓝图',
    triggerType: 'day', triggerValue: 7,
    narrative: [
      '一名幸存者在废弃工厂里找到了一份武器改造蓝图。',
      '"有了这个，我们就能制造更强的武器了！"',
      '你立刻决定建造工坊来研发装备。',
      '末日之中，拥有更好的武器意味着更多生存的希望。'
    ],
    rewards: { steel: 15, gems: 5 },
    unlocks: { building: 'workshop' },
    nextQuest: 'quest_005'
  },
  {
    id: 'quest_005', day: 10, title: '军事基地线索',
    triggerType: 'day', triggerValue: 10,
    narrative: [
      '电台偶然接收到一段微弱的军方信号。',
      '"这里是...区域指挥部...在城市北部..."',
      '信号中提到了一个军事基地的坐标。',
      '"也许那里还有物资和幸存者，我们应该派人去侦察。"',
      '你决定开放特殊探索任务。'
    ],
    rewards: { money: 200, medkit: 3 },
    unlocks: { feature: 'special_missions' },
    nextQuest: 'quest_006'
  },
  {
    id: 'quest_006', day: 15, title: '尸潮升级',
    triggerType: 'day', triggerValue: 15,
    narrative: [
      '最近几天，丧尸数量明显增多，而且出现了变异个体。',
      '"这些变异丧尸比普通的强壮太多了..."',
      '你决定修筑围墙来加强营地的整体防御。',
      '"没有围墙，下一次尸潮我们可能撑不住。"'
    ],
    rewards: { wood: 30, steel: 20 },
    unlocks: { building: 'wall' },
    nextQuest: 'quest_007'
  },
  {
    id: 'quest_007', day: 20, title: '电台修复',
    triggerType: 'day', triggerValue: 20,
    narrative: [
      '经过多天的努力，营地的电台终于修复完成。',
      '"信号稳定了！我们可以向外界发送求救信号了！"',
      '你拿起话筒，深吸一口气。',
      '"这里是末日营地，请求支援，如有人收到请回复..."',
      'SOS信号开始向四面八方扩散。'
    ],
    rewards: { gems: 20 },
    unlocks: { feature: 'sos_signal' },
    nextQuest: 'quest_008'
  },
  {
    id: 'quest_008', day: 25, title: '收到回应',
    triggerType: 'day', triggerValue: 25,
    narrative: [
      '电台突然响起刺耳的噪音，随后传来一个声音。',
      '"收到你们的信号...我们是安全区救援队..."',
      '"预计15天后可以派直升机接应，你们需要准备降落场。"',
      '营地里欢呼声一片，但你知道接下来的日子不会轻松。'
    ],
    rewards: { money: 300, gems: 10 },
    unlocks: { feature: 'landing_zone' },
    nextQuest: 'quest_009'
  },
  {
    id: 'quest_009', day: 30, title: '变异首领',
    triggerType: 'day', triggerValue: 30,
    narrative: [
      '一个前所未见的巨型变异丧尸出现在营地附近。',
      '它的身高超过三米，皮肤覆盖着坚硬的甲壳。',
      '"这是...变异首领！我们的战斗力必须达到500以上才有机会！"',
      '你下令全营进入最高战备状态。'
    ],
    rewards: { steel: 30, medkit: 5, gems: 15 },
    unlocks: { feature: 'boss_battle' },
    nextQuest: 'quest_010'
  },
  {
    id: 'quest_010', day: 40, title: '病毒起源',
    triggerType: 'day', triggerValue: 40,
    narrative: [
      '侦察队在军事基地废墟中找到了一份绝密档案。',
      '"项目代号「创世纪」...生化武器实验...意外泄露..."',
      '原来这场末日灾难是人为造成的。',
      '"档案里还提到了一种实验性血清，也许能制造解药。"',
      '你把文件小心收好，这也许是拯救世界的关键。'
    ],
    rewards: { gems: 25 },
    unlocks: { feature: 'virus_clue' },
    nextQuest: 'quest_011'
  },
  {
    id: 'quest_011', day: 50, title: '最终准备',
    triggerType: 'day', triggerValue: 50,
    narrative: [
      '"距离直升机到达还有10天，我们必须做好最后的准备。"',
      '你检查了营地的每一处防御工事。',
      '所有武器都经过了保养和强化。',
      '"丧尸的数量越来越多，它们好像感知到了什么..."',
      '你握紧了手中的武器，为最后的战斗做好了准备。'
    ],
    rewards: { money: 500, steel: 30, medkit: 10 },
    unlocks: {},
    nextQuest: 'quest_012'
  },
  {
    id: 'quest_012', day: 60, title: '终章：最后的防线',
    triggerType: 'day', triggerValue: 60,
    narrative: [
      '天空中传来直升机的轰鸣声。',
      '"它来了！救援直升机来了！但是——"',
      '地平线上涌来了前所未有的丧尸大军，铺天盖地。',
      '"所有人进入战斗位置！我们只需要撑过最后10波攻击！"',
      '你站在围墙上，看着远方的火光和直升机的探照灯。',
      '"活下去，我们一定能活下去！"'
    ],
    rewards: { gems: 100 },
    unlocks: { feature: 'final_battle' },
    nextQuest: null
  }
];
