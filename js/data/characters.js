var TraitCatalog = require('./traits');

var characters = [
  // ===== SSR (5) =====
  {
    id: 'char_001', name: '沈砺', rarity: 'SSR', specialty: 'warrior', age: 39,
    desc: '前消防特勤队长。封桥那夜，他服从命令撤走救援绳，桥另一端还有十二个人；如今每次撤离，他都坚持最后一个离开。',
    baseStats: { atk: 55, def: 45, hp: 180 }
  },
  {
    id: 'char_002', name: '顾闻溪', rarity: 'SSR', specialty: 'doctor', age: 35,
    desc: '市一院创伤外科主任。停电后她借应急灯完成三台手术，却只能从六名伤员中选择三人；她把关心藏进剂量和医嘱，从不许自己说“尽力了”。',
    baseStats: { atk: 20, def: 35, hp: 140 }
  },
  {
    id: 'char_003', name: '周其岳', rarity: 'SSR', specialty: 'artisan', age: 53,
    desc: '退役军械工程师。黑雨当晚，他把报废消防车修成逃生车，自己却错过了家人的最后一通电话；笑话是他留给活人的维修工具。',
    baseStats: { atk: 30, def: 40, hp: 160 }
  },
  {
    id: 'char_004', name: '祁渡', rarity: 'SSR', specialty: 'shooter', age: 30,
    desc: '曾替白塔处理“异常广播”的行动员。他知道哪些频率能牵动尸群，也知道三号营地为何从地图上消失；加入七号，是为了偿还一条没敢违抗的命令。',
    baseStats: { atk: 65, def: 25, hp: 120 }
  },
  {
    id: 'char_005', name: '罗秉衡', rarity: 'SSR', specialty: 'leader', age: 49,
    desc: '前区应急办主任。两千人因他的撤离表活了下来，另一些名字被他亲手划掉；他仍相信秩序能救人，只是不再相信制定秩序的人天然正确。',
    baseStats: { atk: 25, def: 50, hp: 170 }
  },

  // ===== SR (7) =====
  {
    id: 'char_006', name: '许栀', rarity: 'SR', specialty: 'doctor', age: 25,
    desc: '急诊护士。她会记住每个伤员怕疼时握住哪根手指，却不肯谈自己背着陌生老人走过三公里后失去的那位弟弟。',
    baseStats: { atk: 18, def: 28, hp: 110 }
  },
  {
    id: 'char_007', name: '韩松野', rarity: 'SR', specialty: 'scout', age: 36,
    desc: '自然保护区巡护员。比起承诺，他更信泥里的鞋印和折断的草茎；曾因等待确认错过救人时机，此后每次侦察都会给自己设一条决断线。',
    baseStats: { atk: 35, def: 22, hp: 100 }
  },
  {
    id: 'char_008', name: '蒋铸', rarity: 'SR', specialty: 'artisan', age: 46,
    desc: '锻造厂老师傅。嘴上嫌每件废料“不成器”，手里却从不丢掉一块还能用的钢；他修东西慢，因为见过一颗偷工减料的铆钉害死整班工友。',
    baseStats: { atk: 28, def: 35, hp: 120 }
  },
  {
    id: 'char_009', name: '唐至味', rarity: 'SR', specialty: 'chef', age: 41,
    desc: '酒店宴会主厨。物资越少，他越认真摆盘，因为母亲失智后只会在闻到葱油时叫出他的名字；他相信味觉能把人从恐惧里短暂领回来。',
    baseStats: { atk: 15, def: 25, hp: 110 }
  },
  {
    id: 'char_010', name: '岳岚', rarity: 'SR', specialty: 'warrior', age: 29,
    desc: '特警突击手。她在队友感染后执行了清场命令，从此厌恶“必要牺牲”这四个字；危险来时，她仍会站到最前面，只是要求每道命令都说清代价。',
    baseStats: { atk: 40, def: 30, hp: 115 }
  },
  {
    id: 'char_011', name: '周弥', rarity: 'SR', specialty: 'artisan', age: 27,
    desc: '通信设备工程师。面对人群会把句子说碎，面对电路却能听出一枚电容的杂音；黑雨前她参与维护白塔中继网，记得系统里不该存在的零号频段。',
    baseStats: { atk: 22, def: 28, hp: 105 }
  },
  {
    id: 'char_012', name: '苏见晴', rarity: 'SR', specialty: 'lucky', age: 22,
    desc: '地质系学生。她总能从塌墙、积水和裂缝里找到生路，却坚持那只是观察，不是好运；书包里装着一瓶黑雨样本和一张没寄出的休学申请。',
    baseStats: { atk: 20, def: 20, hp: 95 }
  },

  // ===== R (8) =====
  {
    id: 'char_013', name: '杨越川', rarity: 'R', specialty: 'scout', age: 27,
    desc: '同城配送员。城市在他脑中不是地图，而是门禁坏掉的小区、能翻过去的院墙和愿意留后门的店主；他仍保留着最后一单无人签收的药。',
    baseStats: { atk: 20, def: 18, hp: 85 }
  },
  {
    id: 'char_014', name: '刘峥', rarity: 'R', specialty: 'warrior', age: 33,
    desc: '退伍后做商场安保。说话前总要停半拍，不是迟钝，而是在确认自己能做到；他答应护送的第一家人没能抵达避难点，这让每句承诺都变得很重。',
    baseStats: { atk: 25, def: 20, hp: 90 }
  },
  {
    id: 'char_015', name: '孙芳菲', rarity: 'R', specialty: 'doctor', age: 31,
    desc: '社区兽医。她能冷静处理撕裂伤，却会为每个没能救下的生命保留一块写名字的纱布；她常说人与动物不同，疼的时候却都只想有人在旁边。',
    baseStats: { atk: 15, def: 18, hp: 80 }
  },
  {
    id: 'char_016', name: '陈满仓', rarity: 'R', specialty: 'chef', age: 43,
    desc: '夜市烧烤摊主。越害怕越爱讲笑话，收摊时却会反复数空凳子；他把最后一罐孜然看得比酒珍贵，因为那是旧日烟火气最直接的证据。',
    baseStats: { atk: 18, def: 16, hp: 75 }
  },
  {
    id: 'char_017', name: '杜守义', rarity: 'R', specialty: 'warrior', age: 37,
    desc: '住宅区门岗。撤离前他逐栋敲门，最后才发现自己的妻子已经从另一道门出去找他；他仍每天检查两遍门锁，像是在弥补那次错身。',
    baseStats: { atk: 22, def: 22, hp: 88 }
  },
  {
    id: 'char_018', name: '马照临', rarity: 'R', specialty: 'artisan', age: 32,
    desc: '物业电工。修线路时会把每一步念出声，别人以为他话多，其实那是师父教他的防错清单；师父死在一次无人复核的合闸事故里。',
    baseStats: { atk: 16, def: 17, hp: 78 }
  },
  {
    id: 'char_019', name: '何静宜', rarity: 'R', specialty: 'doctor', age: 38,
    desc: '医院药房主管。她用铅笔记录每一片药的去向，因为灾变首夜有人拿走退烧药换酒；她看似不近人情，却会把自己的止痛份额藏进伤员药袋。',
    baseStats: { atk: 15, def: 15, hp: 72 }
  },
  {
    id: 'char_020', name: '张进山', rarity: 'R', specialty: 'shooter', age: 34,
    desc: '护林队猎手。嘴上把感染者叫“会走的靶”，每次扣扳机前却仍确认对方胸前有没有姓名牌；他粗声大气，是为了不让同伴听见自己的呼吸。',
    baseStats: { atk: 24, def: 16, hp: 82 }
  },

  // ===== N (10) =====
  {
    id: 'char_021', name: '陈默生', rarity: 'N', specialty: 'warrior', age: 28,
    desc: '写字楼临时工。过去没人记得他的工位，灾变后他反而记住了每个同行者的名字；不爱出头，却总在需要搬动伤员时先伸手。',
    baseStats: { atk: 12, def: 10, hp: 60 }
  },
  {
    id: 'char_022', name: '赵栖桥', rarity: 'N', specialty: 'scout', age: 51,
    desc: '在高架桥下生活多年，熟悉城市被体面生活忽略的缝隙。他不喜欢别人叫自己可怜人，也不接受没有回报的施舍。',
    baseStats: { atk: 10, def: 12, hp: 65 }
  },
  {
    id: 'char_023', name: '林豆豆', rarity: 'N', specialty: 'lucky', age: 11,
    desc: '小学五年级学生。她把父母的失踪说成“迟到”，每天在守夜簿背面画一张寻人地图；大人不敢看的狭小角落，她总能发现东西。',
    baseStats: { atk: 8, def: 8, hp: 50 }
  },
  {
    id: 'char_024', name: '乔麦', rarity: 'N', specialty: 'chef', age: 26,
    desc: '超市理货员。听见玻璃碎裂会发抖，却能在黑暗里背出整排食品的日期和位置；她不擅长安慰人，只会默默把更完整的那份递过去。',
    baseStats: { atk: 9, def: 10, hp: 55 }
  },
  {
    id: 'char_025', name: '高驰', rarity: 'N', specialty: 'scout', age: 24,
    desc: '外卖骑手。方向感来自无数次超时申诉，耐力来自不敢停下的人生；他的保温箱里留着一张未完成订单，收货地址正是三号营地。',
    baseStats: { atk: 11, def: 9, hp: 58 }
  },
  {
    id: 'char_026', name: '林砚秋', rarity: 'N', specialty: 'artisan', age: 21,
    desc: '自动化专业学生。理论写满三本笔记，第一次接线仍烧坏了保险；他会为错误脸红，也会拆开重做，直到纸上的公式在现实里亮起灯。',
    baseStats: { atk: 10, def: 10, hp: 55 }
  },
  {
    id: 'char_027', name: '吴桂兰', rarity: 'N', specialty: 'leader', age: 56,
    desc: '社区志愿者。她能用三句话排好领水队伍，也会趁没人时对着失联通讯录逐个拨号；嗓门大，是因为她相信混乱里必须有人让大家听见。',
    baseStats: { atk: 8, def: 12, hp: 62 }
  },
  {
    id: 'char_028', name: '裴烁', rarity: 'N', specialty: 'shooter', age: 17,
    desc: '辍学的网吧少年。瞄准时能迅速计算角度，枪声响后却会手抖；他总拿游戏术语掩饰恐惧，因为承认害怕意味着承认自己还是个孩子。',
    baseStats: { atk: 14, def: 8, hp: 52 }
  },
  {
    id: 'char_029', name: '程野', rarity: 'N', specialty: 'warrior', age: 30,
    desc: '健身房教练。能背人跑过两条街，却会在见血后脸色发白；他不再拍照展示力量，而是每天教体弱的人怎样少受一次伤。',
    baseStats: { atk: 15, def: 12, hp: 63 }
  },
  {
    id: 'char_030', name: '陆怀仁', rarity: 'N', specialty: 'doctor', age: 66,
    desc: '退休中医。嘴上说新设备靠不住，配药前却会请年轻人复核剂量；他固执的是经验必须经得起结果，而不是旧方法天然正确。',
    baseStats: { atk: 8, def: 10, hp: 55 }
  }
];

var PROFILE_VERSION = 5;
var PROFILE_ROWS = [
  ['char_001', '寡言克制，遇险先数出口再数人', '最后撤离', '驻防时战力提高20%', { guardPowerPercent: 20 }, [58, 52, 190], ['male', '#b97855', '#28221f', 'buzz', '#3f4a42', '#c9513d', 'square', 'stern', 'scar']],
  ['char_002', '精确冷静，把关心藏进医嘱和剂量', '无灯手术', '营地治疗速度提高35%', { healSpeedPercent: 35 }, [32, 44, 175], ['female', '#e2ad88', '#342c2a', 'long', '#d8d5ca', '#6f9870', 'v', 'calm', 'mask']],
  ['char_003', '笑声很多，真正难过时反而沉默', '废城机巧', '执行材料回收时产量提高35%', { salvageYieldPercent: 35 }, [40, 50, 185], ['male', '#c98b63', '#5c5148', 'bald', '#6b5846', '#d4a44d', 'round', 'warm', 'goggles']],
  ['char_004', '疏离敏锐，习惯先怀疑命令的来源', '静默校准', '个人战力提高16%', { combatPowerPercent: 16 }, [68, 30, 145], ['male', '#9f694d', '#191817', 'hood', '#252b2b', '#8fa3a1', 'long', 'wary', 'eyepatch']],
  ['char_005', '强势自律，愿意承担秩序带来的怨恨', '十二人之外', '士气不会低于45', { moraleFloor: 45 }, [38, 58, 190], ['male', '#b77d5e', '#34302b', 'side', '#4c5550', '#d4a44d', 'square', 'stern', 'scarf']],

  ['char_006', '温柔倔强，记得每个伤员怕疼的方式', '握住这里', '营地治疗速度提高20%', { healSpeedPercent: 20 }, [26, 36, 145], ['female', '#e3b18d', '#30251f', 'twintail', '#d9d8cf', '#c9513d', 'v', 'warm', 'bandage']],
  ['char_007', '沉默谨慎，会为观察设下决断期限', '折枝寻迹', '任务遭遇危险概率降低12%', { encounterReduction: 12 }, [45, 32, 130], ['male', '#ae7651', '#2a251f', 'cap', '#4c5c45', '#b78b52', 'long', 'wary', 'scarf']],
  ['char_008', '脾气急躁，对承重与连接近乎苛刻', '不废一寸钢', '执行材料回收时产量提高20%', { salvageYieldPercent: 20 }, [38, 44, 150], ['male', '#b87b56', '#302721', 'crop', '#5c4a3e', '#d4a44d', 'square', 'stern', 'goggles']],
  ['char_009', '温厚幽默，习惯用一顿饭替人说话', '记忆的味道', '全员用餐额外恢复3点士气', { mealMoraleBonus: 3 }, [28, 38, 145], ['male', '#c98f67', '#3a3029', 'cap', '#6d5c42', '#d4a44d', 'round', 'cheerful', 'apron']],
  ['char_010', '正直锐利，服从行动但追问每份代价', '第一道门', '驻防时战力提高12%', { guardPowerPercent: 12 }, [52, 40, 145], ['female', '#d7a17d', '#272321', 'pony', '#34433f', '#c9513d', 'square', 'stern', 'scar']],
  ['char_011', '面对人群拘谨，面对设备思路清晰', '听见杂波', '执行材料回收时产量提高20%', { salvageYieldPercent: 20 }, [36, 34, 125], ['male', '#d2a17f', '#24211f', 'messy', '#394749', '#6f9191', 'long', 'calm', 'glasses']],
  ['char_012', '明亮大胆，用观察解释自己的好运', '裂缝寻光', '任务奖励提高15%', { missionRewardPercent: 15 }, [35, 28, 120], ['female', '#e7b68f', '#5a3929', 'long', '#66524c', '#d4a44d', 'v', 'cheerful', 'headset']],

  ['char_013', '急性子，记路靠的是人和生活痕迹', '最后一单', '体力消耗降低10%', { staminaCostReduction: 10 }, [31, 24, 105], ['male', '#c78b67', '#302824', 'cap', '#4b5650', '#d4a44d', 'oval', 'alert', 'headset']],
  ['char_014', '沉稳可靠，不说自己做不到的承诺', '半拍承诺', '驻防时战力提高8%', { guardPowerPercent: 8 }, [38, 30, 120], ['male', '#b77855', '#26221e', 'buzz', '#414a43', '#8b8170', 'square', 'calm', 'scar']],
  ['char_015', '细腻心软，面对伤口时反而镇定', '生命无别', '营地治疗速度提高12%', { healSpeedPercent: 12 }, [25, 30, 110], ['female', '#d9a47f', '#46342c', 'braid', '#cbc7b9', '#6f9870', 'oval', 'warm', 'glasses']],
  ['char_016', '仗义健谈，害怕时会讲更多笑话', '一撮孜然', '全员用餐额外恢复2点士气', { mealMoraleBonus: 2 }, [29, 26, 112], ['male', '#ad704c', '#29221e', 'crop', '#604a3c', '#c9513d', 'round', 'cheerful', 'apron']],
  ['char_017', '尽职谨慎，关门前必定再数一遍人', '两遍门锁', '驻防时战力提高6%', { guardPowerPercent: 6 }, [34, 38, 130], ['male', '#c18965', '#31302b', 'crop', '#3f4642', '#d4a44d', 'square', 'calm', 'cap']],
  ['char_018', '话多手快，用复述步骤抵抗失误', '带电复核', '执行材料回收时产量提高12%', { salvageYieldPercent: 12 }, [28, 29, 105], ['male', '#c98f6c', '#3d3129', 'messy', '#3f5150', '#6f9191', 'oval', 'alert', 'goggles']],
  ['char_019', '严谨克制，宁愿被误解也不浪费药', '铅笔账本', '营地治疗速度提高10%', { healSpeedPercent: 10 }, [23, 27, 100], ['female', '#d6a07c', '#312722', 'bob', '#d4d0c3', '#c9513d', 'v', 'stern', 'glasses']],
  ['char_020', '粗声寡言，每次开枪前仍确认目标身份', '山风停处', '个人战力提高8%', { combatPowerPercent: 8 }, [39, 25, 108], ['male', '#9f6548', '#29231f', 'cap', '#4e493c', '#b78b52', 'square', 'wary', 'scarf']],

  ['char_021', '安静随和，习惯先记住身边人的名字', '无名者伸手', '个人战力提高3%', { combatPowerPercent: 3 }, [22, 18, 82], ['male', '#c78a64', '#342b26', 'short', '#494c46', '#8b8170', 'oval', 'wary', 'bandage']],
  ['char_022', '自尊敏锐，熟悉城市被忽略的缝隙', '桥影地图', '任务遭遇危险概率降低5%', { encounterReduction: 5 }, [18, 24, 95], ['male', '#9c674b', '#50483f', 'messy', '#544c43', '#8b8170', 'long', 'calm', 'hood']],
  ['char_023', '勇敢好奇，把失踪理解成暂时迟到', '地图背面', '任务奖励提高8%', { missionRewardPercent: 8 }, [14, 15, 72], ['male', '#e0ad83', '#33271f', 'cap', '#596153', '#d4a44d', 'round', 'cheerful', 'bandage']],
  ['char_024', '胆怯细心，不会安慰人却会让出好东西', '日期成列', '全员用餐额外恢复1点士气', { mealMoraleBonus: 1 }, [16, 20, 80], ['female', '#dfac86', '#3c2d27', 'twintail', '#55615b', '#c9513d', 'round', 'wary', 'scarf']],
  ['char_025', '急性子，靠持续移动压住心里的慌乱', '不熄火路线', '体力消耗降低8%', { staminaCostReduction: 8 }, [24, 17, 85], ['male', '#c98a63', '#25211f', 'helmet', '#47594f', '#d4a44d', 'oval', 'alert', 'headset']],
  ['char_026', '理想认真，犯错后会拆开重做直到成功', '纸上亮灯', '执行材料回收时产量提高8%', { salvageYieldPercent: 8 }, [18, 18, 82], ['male', '#d8a47f', '#332a24', 'messy', '#465359', '#6f9191', 'long', 'calm', 'glasses']],
  ['char_027', '热心强势，习惯让混乱中的人先排成队', '让人听见', '士气不会低于30', { moraleFloor: 30 }, [17, 25, 92], ['female', '#bf815f', '#4b4038', 'bun', '#665349', '#d4a44d', 'square', 'stern', 'scarf']],
  ['char_028', '嘴硬敏感，用游戏术语遮掩真实恐惧', '准星以后', '个人战力提高5%', { combatPowerPercent: 5 }, [29, 14, 76], ['male', '#d3a17d', '#27231f', 'hood', '#383f45', '#6f9191', 'long', 'wary', 'headset']],
  ['char_029', '外向要强，正在学习承认自己也会害怕', '背负练习', '体力消耗降低5%', { staminaCostReduction: 5 }, [30, 22, 100], ['male', '#a96f50', '#241f1c', 'buzz', '#4d5147', '#c9513d', 'square', 'cheerful', 'bandage']],
  ['char_030', '固执谨慎，相信经验也必须接受复核', '旧方新证', '营地治疗速度提高8%', { healSpeedPercent: 8 }, [15, 23, 88], ['male', '#b77e5d', '#70675e', 'bald', '#5d5749', '#6f9870', 'long', 'calm', 'glasses']]
];

var VOICE_ROWS = {
  char_001: ['短句，先报人数与退路', '先报人数。退路在哪？', '把代价说清，我来收尾。', '标记出口，回程不走同一条线。', '门关之前，再数一遍人。'],
  char_002: ['用精确数据代替安慰', '先报伤情，不要说“还好”。', '能救的人一个也不放弃，药量由我决定。', '每隔十分钟回报一次体征。', '疼就说，忍耐不会让伤口愈合。'],
  char_003: ['用玩笑卸掉压力，谈机器时极认真', '动静不小，至少说明这堆废铁还有脾气。', '给我一刻钟，坏路也能拆出一条活路。', '别踢那根线，我刚说服它继续工作。', '能修的先别扔，人的记性没有零件可靠。'],
  char_004: ['音量很低，永远先核对来源', '别信呼号，先对暗码。', '我会扣下第一枪，直到看清目标。', '屋顶有反光，我们已经被看见了。', '今晚换频，那个杂音在学我们的节奏。'],
  char_005: ['措辞正式，把责任说在命令前面', '我确认接令，也确认后果由我承担。', '先定规则，再谈例外。', '队形不变，掉队的人由最后一组带回。', '秩序不是让人闭嘴，是让每个人知道下一步。'],
  char_006: ['语气温和，要求却不容商量', '把手按在这里，看着我呼吸。', '先救最危险的，不按谁喊得最大声。', '伤员走中间，我来盯他们的脸色。', '今天谁换了药，来我这里报名字。'],
  char_007: ['观察细密，每句话都有时间边界', '新折痕不到半天，附近有人。', '再看三分钟；没有新迹象就撤。', '草叶倒向不对，前面那条路有人走过。', '风会盖住脚步，也会把我们的气味送出去。'],
  char_008: ['语速快，对结构问题毫不客气', '这不是门，是一堆等着砸人的废钢。', '撑十分钟够了，十一分钟谁也别信它。', '靠右走，左边那根梁已经在说遗言。', '谁又拿我的铆钉垫桌脚了？'],
  char_009: ['用食物和旧日味道谈论希望', '先别争，饿着肚子的人听不进道理。', '这口粮能分，但得让每个人知道分给了谁。', '闻到焦味别慌，是我留的路标。', '今晚的汤淡，至少还是热的。'],
  char_010: ['像宣读笔录，关键处会追问', '身份、人数、武器，一项项回答。', '命令我执行，但撤离顺序必须现在说清。', '前方封锁，我去开第一道门。', '站岗不是摆样子，眼睛离开缺口就换人。'],
  char_011: ['对人结巴，对信号流畅', '那、那个……先别说话，底噪里还有一层编码。', '让我把频谱拆开，它不会比人更会撒谎。', '信号在移动，或者发信的人正在被移动。', '别碰旋钮，我刚找到它呼吸的间隔。'],
  char_012: ['明快大胆，总把发现讲成可验证的线索', '好消息：这里有人来过。坏消息：脚印还很新。', '运气只能帮一次，第二次得靠准备。', '我去看那道光，你们盯住我的回程标记。', '裂缝里会透光，前提是先承认墙已经裂了。'],
  char_013: ['说话急，方向感来自生活细节', '这条街我送过单，后门比地图上的近。', '别跟路牌走，跟晾衣绳和油烟口走。', '过两个红棚子右转，那里以前能穿巷。', '最后一单没送到，这次我不让人等。'],
  char_014: ['寡言，承诺总留有现实余地', '我能守半小时，更多不敢答应。', '做得到的我点头，做不到的现在就说。', '我走最后，谁慢了喊一声。', '门轴上过油了，今晚不会替我们报警。'],
  char_015: ['对生命一视同仁，解释伤情很细', '伤口边缘发热，先处理，别等它恶化。', '药不多，但该用的时候省下来就是浪费。', '脚印里有血，伤者走不了太快。', '活物怕疼的样子都一样。'],
  char_016: ['越害怕越爱讲笑话，认真时突然安静', '听这动静，客人不少，可惜今天没备桌。', '我先把火引开，你们端主菜——我是说物资。', '别笑，这撮孜然真能盖住血腥味。', '能吃热饭的人，明天才有力气继续怕。'],
  char_017: ['像交接班记录，事事复核两遍', '人数我点过了，再点一遍就出发。', '锁一道不算锁，退路一道也不算退路。', '前门闭合，侧门留人，口令不变。', '少一个人都不叫关门。'],
  char_018: ['靠复述步骤保持镇定', '先断电，再验线，然后才轮到手。', '我说一遍，你们复述一遍，错在这里比慢更贵。', '红线别踩，蓝线也别踩——干脆跟我脚印走。', '设备没坏，它只是被错误使用太久了。'],
  char_019: ['语气冷硬，所有判断都落在账本上', '伤者三人，药只够两人完整疗程。', '先保住能恶化的伤，情绪不能替代剂量。', '沿途用药全部记账，回去我要核对。', '我不是舍不得药，我是怕明天没有药。'],
  char_020: ['粗声慢语，开枪前必问身份', '站住，报名字。再往前一步我才举枪。', '看清是人还是尸，再谈快不快。', '山里迷路看风，城里迷路看谁在撒谎。', '枪口放低，营地里不该靠恐惧认路。'],
  char_021: ['话少，称呼别人时一定带名字', '我记得这个声音，上次不是从这个方向来的。', '你们定，我把需要搬的人带回来。', '路不熟，但我记住了每个人走过的位置。', '名字写进簿子，就不算没人知道。'],
  char_022: ['克制敏感，擅长指出城市盲区', '桥下有人住过，灰还没凉透。', '正门给有钥匙的人走，我们走没人看的地方。', '排水渠通向后街，只是得低着头。', '城市从不只有地图上那一层。'],
  char_023: ['把危险说成探险，但从不丢下别人', '我找到新箭头了，不是我们画的！', '可以去看，但要先系好回来的绳子。', '地图背面还有路，只是大人以前没画。', '迟到的人也会回来，我们得留盏灯。'],
  char_024: ['声音很轻，用具体物品表达关心', '罐头日期还行，这盒留给伤员吧。', '我、我可以少拿一点，但别让他们空着手。', '包装纸是新的，附近可能还有人。', '我把最好的一份放在最上面了。'],
  char_025: ['句子像发动机一样不停顿', '路线有三条最短那条堵了第二条会响第三条跟我走。', '别停，停下来脑子就会把坏事都想一遍。', '我先绕一圈，回来之前别挪标记。', '车不熄火，人就还有下一站。'],
  char_026: ['认真解释原理，犯错时直接承认', '图纸上能通，现场还得重新量。', '刚才那次是我算错了；拆开重做。', '这盏灯亮起前，谁都别碰裸线。', '纸上的光不算光，点亮了才算。'],
  char_027: ['嗓门洪亮，把混乱快速排成秩序', '听我说！伤员左边，能走的右边，别挤！', '一个个来，谁都不会因为喊得小声被漏掉。', '前后各一排，中间留给抬担架的。', '有名字就报名字，没名字也先领水。'],
  char_028: ['满口战术术语，关键时刻会露出少年气', '前面是高危区……不是，我不是怕，我在报点。', '我能打中，但第一枪之后你们得提醒我呼吸。', '视野清空，目标还没刷新——还没出现。', '今天命中率不错，手只抖了两次。'],
  char_029: ['故作轻松，行动上总主动承担重量', '这点东西我一个人背，别跟我抢表现。', '我能扛，但见血了记得提醒我看别处。', '重的给我，跑得慢的跟在我影子里。', '力气不是摆出来的，是有人走不动时用的。'],
  char_030: ['慢条斯理，旧经验后面总跟一句复核', '先看舌色——算了，先量体温，两个都要。', '老办法可用，但剂量让年轻人再核一遍。', '草药认错一味，救命方就会变催命方。', '经验不是免检牌，活下来才算对。']
};

var profiles = {};
for (var p = 0; p < PROFILE_ROWS.length; p++) {
  var row = PROFILE_ROWS[p];
  profiles[row[0]] = {
    personality: row[1],
    trait: { name: row[2], desc: row[3], effects: row[4] },
    baseStats: { atk: row[5][0], def: row[5][1], hp: row[5][2] },
    appearance: {
      gender: row[6][0], skin: row[6][1], hair: row[6][2], hairStyle: row[6][3],
      outfit: row[6][4], accent: row[6][5], face: row[6][6], expression: row[6][7], accessory: row[6][8]
    },
    voice: {
      style: VOICE_ROWS[row[0]][0], contact: VOICE_ROWS[row[0]][1],
      decision: VOICE_ROWS[row[0]][2], travel: VOICE_ROWS[row[0]][3], camp: VOICE_ROWS[row[0]][4]
    }
  };
}

var EXTRA_TRAITS = {
  char_001: ['decisive', 'cold_blooded', 'sentry_instinct'],
  char_002: ['steady_hands', 'cold_blooded', 'decisive'],
  char_003: ['resourceful', 'hardiness', 'decisive'],
  char_004: ['accurate_shot', 'cold_blooded', 'silent_step'],
  char_005: ['decisive', 'iron_will', 'sentry_instinct'],
  char_006: ['steady_hands', 'warm_heart'],
  char_007: ['accurate_shot', 'silent_step'],
  char_008: ['resourceful', 'decisive'],
  char_009: ['ration_planner', 'warm_heart'],
  char_010: ['decisive', 'sentry_instinct'],
  char_011: ['resourceful', 'hardiness'],
  char_012: ['scavenger_eye', 'hardiness'],
  char_013: ['hardiness'],
  char_014: ['decisive'],
  char_015: ['steady_hands'],
  char_016: ['ration_planner'],
  char_017: ['sentry_instinct'],
  char_018: ['resourceful'],
  char_019: ['cold_blooded'],
  char_020: ['accurate_shot']
};

var EXTRA_UNLOCK_STARS = {
  R: [3],
  SR: [1, 3],
  SSR: [1, 2, 4]
};

function cloneTrait(trait) {
  return JSON.parse(JSON.stringify(trait));
}

function buildTraits(character, signatureTrait) {
  var primary = cloneTrait(signatureTrait);
  primary.id = 'signature_' + character.id;
  primary.unlockStar = 1;
  primary.signature = true;
  var result = [primary];
  var ids = EXTRA_TRAITS[character.id] || [];
  var unlockStars = EXTRA_UNLOCK_STARS[character.rarity] || [];
  for (var i = 0; i < ids.length; i++) {
    var definition = TraitCatalog[ids[i]];
    if (!definition) continue;
    var trait = cloneTrait(definition);
    trait.unlockStar = unlockStars[i] || 1;
    result.push(trait);
  }
  return result;
}

for (var i = 0; i < characters.length; i++) {
  var profile = profiles[characters[i].id];
  if (!profile) continue;
  characters[i].profileVersion = PROFILE_VERSION;
  characters[i].personality = profile.personality;
  characters[i].traits = buildTraits(characters[i], profile.trait);
  characters[i].trait = characters[i].traits[0];
  characters[i].baseStats = profile.baseStats;
  characters[i].appearance = profile.appearance;
  characters[i].voice = profile.voice;
}

module.exports = characters;
