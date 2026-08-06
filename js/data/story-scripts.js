module.exports = [
  {
    id: 'quest_001', day: 1, title: '第一幕：守夜簿', triggerType: 'day', triggerValue: 1,
    narrative: [
      '黄昏前，发电机第一次稳定运转。泵站屋顶的旧钟慢了七分钟，院外却已经出现感染者拖行的影子。',
      '你把“食物、床位、退路”写在守夜簿首页，没有写希望。希望太轻，压不住风。',
      '电台里传来短促呼吸声。对方没有报名字，只问：“七号营地，还有人吗？”',
      '你按下发射键：“有人。今晚之后也会有。”'
    ],
    rewards: { money: 50 }, unlocks: {}, nextQuest: 'quest_002'
  },
  {
    id: 'quest_002', day: 3, title: '零号频段', triggerType: 'day', triggerValue: 3,
    narrative: [
      '凌晨三点十七分，废弃电台在没有供电的情况下亮了七秒。频段显示为零，扬声器里依次响起“一、三、七”。',
      '周围登记过的避难点里，一号和三号早已失联。只有七号仍在回答。',
      '噪音深处有人敲击金属：三短、两长、三短。那不是求救码，更像是在确认你是否听见。',
      '你把频率抄进守夜簿。纸页上，前任留下的墨迹正好圈住同一行。'
    ],
    rewards: { gems: 10 }, unlocks: { building: 'radio' }, nextQuest: 'quest_003'
  },
  {
    id: 'quest_003', day: 5, title: '会转头的尸群', triggerType: 'day', triggerValue: 5,
    narrative: [
      '夜风把电台测试音送过围墙。远处原本散乱的感染者同时停步，像一片被线牵住的草，朝营地方向转过头。',
      '它们不是看见了灯，也不是闻见了血。它们在听。',
      '第一只感染者撞上铁门时，旧钟恰好走到整点。你下令熄灭广播、加固哨塔，并把这个规律记在纸上。',
      '白塔从未在公告里提过感染者会回应频率。'
    ],
    rewards: { money: 100, wood: 20 }, unlocks: { building: 'tower' }, nextQuest: 'quest_004'
  },
  {
    id: 'quest_004', day: 7, title: '灰塔图纸', triggerType: 'day', triggerValue: 7,
    narrative: [
      '回收队带回一只烧变形的工具箱。夹层里藏着泵站改造图，右下角盖着“黑雨应急工程”的灰色印章。',
      '图纸把维修间标作军械维护区，把水井标作样本冷却口。七号营地从来不只是一座避难所。',
      '你没有把猜测写进公告，只让工坊照图修复。有人需要真相，更多人今晚只需要一把不会折断的武器。'
    ],
    rewards: { steel: 15, gems: 8 }, unlocks: { building: 'workshop' }, nextQuest: 'quest_005'
  },
  {
    id: 'quest_005', day: 10, title: '白塔呼叫', triggerType: 'day', triggerValue: 10,
    narrative: [
      '白塔第一次主动呼叫七号营地。播音员的声音干净得不像来自封锁区：“请维持秩序，四十五日将开放统一撤离窗口。”',
      '同一段话每隔十分钟重复，停顿和呼吸分毫不差。那是一盘录音。',
      '录音结束前混进半句话：“不要交出守夜簿——”信号随即被切断。',
      '你决定派人寻找白塔中继站，也寻找那个被截断的声音。'
    ],
    rewards: { money: 200, medkit: 3 }, unlocks: { feature: 'special_missions' }, nextQuest: 'quest_006'
  },
  {
    id: 'quest_006', day: 15, title: '雨水不会腐烂', triggerType: 'day', triggerValue: 15,
    narrative: [
      '医疗帐篷保存的黑雨样本没有蒸发，也没有滋生霉菌。玻璃瓶底沉着银灰色微粒，靠近电台时会轻轻振动。',
      '旧城区的尸群开始绕开积水，却追随特定频率迁移。黑雨没有制造感染，它改变了感染者接收指令的方式。',
      '围墙外传来三次撞击。不是尸群，是有人把装有同样样本的铁盒丢在门口。盒盖内侧写着：白塔在牧尸。'
    ],
    rewards: { wood: 30, steel: 20 }, unlocks: { building: 'wall' }, nextQuest: 'quest_007'
  },
  {
    id: 'quest_007', day: 20, title: '被删掉的三号营地', triggerType: 'day', triggerValue: 20,
    narrative: [
      '零号频段再次出现。三号营地的守夜人报出姓名、人数和坐标，请求七号替他们保存一份名单。',
      '“白塔说我们已经撤离。”那人笑了一声，咳嗽压住后半句，“可我们还在这里。”',
      '信号尽头响起密集撞门声。他逐个念完二十七个名字，最后没有念自己。',
      '你把名单抄进守夜簿。从这一页开始，七号营地不再只为自己等待第四十五天。'
    ],
    rewards: { gems: 24 }, unlocks: { feature: 'sos_signal' }, nextQuest: 'quest_008'
  },
  {
    id: 'quest_008', day: 25, title: '撤离名单', triggerType: 'day', triggerValue: 25,
    narrative: [
      '白塔发来加密名单：七号营地可撤离十二人，条件是交出黑雨样本、守夜簿和全部中继频率。',
      '营地里没有人欢呼。十二这个数字像一把刀，先把每个人从别人身边切开。',
      '你没有公布名单顺序，只公布了条件。晚餐后，有人悄悄把自己的名字从登记板上擦掉，又有人重新写了回去。',
      '你回复白塔：“七号有多少人，名单就该有多少人。”对面沉默了七秒。'
    ],
    rewards: { money: 300, gems: 18 }, unlocks: { feature: 'landing_zone' }, nextQuest: 'quest_009'
  },
  {
    id: 'quest_009', day: 30, title: '牧尸人', triggerType: 'day', triggerValue: 30,
    narrative: [
      '侦察哨发现一辆改装广播车。它沿城北缓慢行驶，用低频脉冲牵引数百只感染者，车身印着白塔应急标志。',
      '尸群不是自然聚集。有人把它们从重要设施旁移开，也有人把它们赶向不在撤离名单上的营地。',
      '广播车转向七号。车里的人没有开枪，只在公共频道说：“别逼我们为了更多人牺牲更多人。”',
      '这不是疯子的威胁，而是一套执行过许多次的算法。'
    ],
    rewards: { steel: 30, medkit: 5, gems: 20 }, unlocks: { feature: 'boss_battle' }, nextQuest: 'quest_010'
  },
  {
    id: 'quest_010', day: 40, title: '黑雨协议', triggerType: 'day', triggerValue: 40,
    narrative: [
      '军事基地的黑匣子终于解密。感染爆发早于黑雨三天；白塔投放微粒，是为了用频率控制尸群，为核心城区争取撤离时间。',
      '协议有效了七小时。此后微粒开始放大感染者的听觉反应，封锁区变成一座可以被广播驱赶的牢笼。',
      '档案末页写着清理方案：第四十五日，回收样本，关闭民用频段，焚毁失控区域。七号营地就在失控区域中心。',
      '救援窗口从来不是来接所有人的。它是来收走证据的。'
    ],
    rewards: { gems: 35 }, unlocks: { feature: 'virus_clue' }, nextQuest: 'quest_011'
  },
  {
    id: 'quest_011', day: 43, title: '最后一次广播', triggerType: 'day', triggerValue: 43,
    narrative: [
      '你把三号营地名单、黑匣子记录和守夜簿摊在桌上。只要七号占住中继塔九十秒，整条江岸都能收到真相。',
      '代价同样清楚：广播会引来尸群，也会让白塔知道样本仍在七号。',
      '有人检查枪膛，有人把孩子送进地下室，有人把晚餐分得比平时更满。没有人问能不能不做。',
      '守夜簿翻到空白页。你写下：第四十三天，开始准备让全城听见。'
    ],
    rewards: { money: 500, steel: 30, medkit: 10 }, unlocks: {}, nextQuest: 'quest_012'
  },
  {
    id: 'quest_012', day: 45, title: '终章：黎明之前', triggerType: 'day', triggerValue: 45,
    narrative: [
      '中继塔亮起时，城北的尸群同时转向。白塔要求七号立即停播，摆渡人的车队则在封锁线外点亮了三盏车灯。',
      '九十秒里，营地播出了黑雨档案，也念出了所有失联营地的名字。最后一个名字落下，天边第一次露出灰白色的光。',
      '白塔没有回答。城市各处却陆续亮起手电、火把和短促的电台回报码。七号不再是地图上的孤点。',
      '你合上守夜簿。门外仍有尸群，围墙仍会损坏，但从这一夜起，活着的人知道敌人是谁，也知道彼此仍在。'
    ],
    rewards: { gems: 100 }, unlocks: { feature: 'final_battle' }, nextQuest: null
  }
];
