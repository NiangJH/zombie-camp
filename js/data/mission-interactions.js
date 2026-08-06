var data = {
  travelStories: {
    collect: [
      {
        narrative: '风把旧商场门口的塑料布吹得猎猎作响。{unit}沿墙避开碎玻璃，逐间检查被撬开的店铺，最后在倒塌货架后发现几箱没有受潮的物资；楼上传来的拖步声也越来越近。',
        dialogue: ['{partner}：“东侧清点完了，没有活人的脚印，但安全门后有动静。”', '{leader}：“只拿确定有用的，给撤离路线留出体力和时间。”']
      },
      {
        narrative: '{unit}跟着褪色路牌进入旧仓储区。装卸平台上散着新鲜罐头包装，说明不久前还有人来过；铁门后的撞击声时断时续，远征人员只能压低脚步，在陌生拾荒者回来前完成搜索。',
        dialogue: ['{leader}：“先查保质期和封口，别把一背包废品带回营地。”', '{partner}：“西侧通道还能走，我会盯住入口。”']
      },
      {
        narrative: '清晨的雾压在低矮店铺之间，{unit}沿排水沟找到一串被雨水冲淡的搬运痕迹。痕迹经过药房后门，又在一辆侧翻货车旁突然中断；车厢里仍有封装物资，驾驶室的收音机却刚被人取走电池。',
        dialogue: ['{leader}：“物资能带走，先找清楚拿走电池的人去了哪里。”', '{partner}：“巷口有鞋印，我守车，你查到转角就回来。”']
      },
      {
        narrative: '{unit}在目标区域发现一处用床单遮住的临时货栈。木箱按重量重新做过记号，地上还留着两种不同尺寸的车辙；仓主可能刚撤离，也可能躲在高处等拾荒者替他打开有问题的箱子。',
        dialogue: ['{partner}：“最外面的箱子太干净，像是故意留给人碰的。”', '{leader}：“先查绳结和地面，真正值钱的东西不会放在第一眼看见的地方。”']
      }
    ],
    rescue: [
      {
        narrative: '求救信号在楼群间忽强忽弱，背景里夹着金属敲击和压抑的哭声。{unit}循着回声进入居民楼，每到一个转角都先标记退路；墙上的血迹已经发黑，楼上却刚刚又传来三下约定好的敲击。',
        dialogue: ['{partner}：“信号还在移动，他们可能正被逼向楼顶。”', '{leader}：“先回应身份，让受困者安静下来；恐慌会把整栋楼都引醒。”']
      },
      {
        narrative: '天色压低后，远处窗口再次闪过约定好的灯光。{unit}避开停满废车的主路，从相连店铺后门接近目标；沿途留下的粉笔箭头表明受困者仍在尝试自救，也让撤离方向逐渐清晰。',
        dialogue: ['{leader}：“我们已经接近。先确认人数和伤势，再决定怎么撤。”', '{partner}：“后巷能通向河堤，带上行动不便的人也能走。”']
      },
      {
        narrative: '无线电里的求救声突然中断，{unit}只能根据最后出现的汽笛声寻找目标。废弃公交站后方留有一副担架和半瓶温水，血滴一路通向地下通道；那里能避开街面尸群，也可能已经被别的幸存者封锁。',
        dialogue: ['{partner}：“水还是温的，他们离开不到一刻钟。”', '{leader}：“沿血迹走，但每个岔口都留下回程标记，伤员经不起第二次迷路。”']
      },
      {
        narrative: '{unit}抵达目标建筑时，受困者正用镜片向对面楼顶传递信号。另一端也有人回应，却始终不肯报出身份；楼下感染者被闪光吸引得越来越密，救援对象必须在两条互不信任的路线之间尽快选择。',
        dialogue: ['{leader}：“告诉他们七号营地的撤离规则，不要求他们立刻相信。”', '{partner}：“对面楼的人在数我们的队员，我会盯住那扇窗。”']
      }
    ],
    explore: [
      {
        narrative: '{unit}越过地图最后一条已知街道，进入被雨雾吞没的工业区。潮湿墙面上有新鲜擦痕，排水沟里还压着没有褪色的烟头；这里显然不只有丧尸活动，而且有人刻意抹去了路标。',
        dialogue: ['{partner}：“痕迹最多两天，对方熟悉这里，也不想被发现。”', '{leader}：“记录坐标和退路，不追踪；未知区域最忌讳被好奇心牵着走。”']
      },
      {
        narrative: '旧城区主路被连环相撞的车辆彻底截断。{unit}从消防梯登上楼顶，借水塔和远处烟柱重新校准方向，又发现一条穿过学校操场的隐蔽路线；操场铁门上挂着刚换不久的锁。',
        dialogue: ['{leader}：“以水塔为基准修正地图，把那扇新锁也标成未知威胁。”', '{partner}：“路线记下了，回程能快半小时，但我们不能从原路暴露营地。”']
      },
      {
        narrative: '{unit}沿着断续电缆进入一片地图未标注的维修区。几盏应急灯仍按顺序亮灭，配电箱上有人写下每天的电压变化；记录今天早晨才更新，维护者却没有留下任何生活物资或睡过的痕迹。',
        dialogue: ['{partner}：“有人只来维护设备，不在这里过夜。”', '{leader}：“把亮灯顺序记下来，它可能不是照明，而是在给谁传路标。”']
      },
      {
        narrative: '雨后积水映出远处楼顶一面短暂升起的白旗。{unit}绕过正门，从相邻厂房的连廊接近，却发现白旗只是绑在定时装置上；楼内脚印有进无出，墙上还新画了一条通向地下的箭头。',
        dialogue: ['{leader}：“旗子在替某个人吸引注意，地下才是他不想让人看见的地方。”', '{partner}：“入口能开，我先确认里面有没有第二套机关。”']
      }
    ],
    eliminate: [
      {
        narrative: '目标区域安静得反常，连通常追着腐肉盘旋的乌鸦都不见踪影。{unit}沿翻倒车辆和水泥墩交替推进，在路口发现尸群留下的拖痕全部朝同一栋地下商场汇聚；空街更像一张张开的口。',
        dialogue: ['{leader}：“先找出尸群的回流路线，别被眼前这点安静骗进去。”', '{partner}：“武器就位，撤离通道也清出来了，等你的信号。”']
      },
      {
        narrative: '{unit}在外围发现成片拖行痕迹，干涸血迹一直延伸到半塌的公交总站。零散感染者正被里面的声响吸引过去，威胁数量还在增长；好消息是预定撤离路线尚未被堵死。',
        dialogue: ['{partner}：“现在动手还能分批处理，再晚一点就会聚成尸群。”', '{leader}：“按撤离线推进，不追击落单目标；活着完成任务比多杀几个重要。”']
      },
      {
        narrative: '目标区外围散着一圈被割断的警报线，说明有人比{unit}更早准备过清剿。几具感染者倒在狭窄火力口内，致命伤方向却来自两处不同屋顶；布置者可能内讧，也可能故意留下半套陷阱等别人接手。',
        dialogue: ['{leader}：“别站进别人画好的射界，先把两侧屋顶都查清。”', '{partner}：“警报线还能接回去，撤离时可以替我们拖住后面。”']
      },
      {
        narrative: '{unit}接近目标后，原本聚在广场的感染者突然分成两股，分别追向不同频率的蜂鸣声。声源藏在排水井和废弃广告牌里，线路都很新；有人正在测试尸群反应，也把整个清剿区域变成了随时会改变方向的陷阱。',
        dialogue: ['{partner}：“两个声源不同步，关掉一个会把另一股全引过来。”', '{leader}：“先找控制者。只处理尸群，我们永远跟在他的按钮后面。”']
      }
    ]
  },

  events: [
    {
      id: 'hostile_outpost', title: '高架桥下的武装营地',
      types: ['collect', 'explore', 'eliminate'], weight: 4,
      narrative: '黄昏前，{unit}在高架桥下发现一圈新焊接的铁皮围墙。瞭望台上两名武装人员轮流巡逻，院内堆着带军用标记的箱子；桥墩后还停着一辆能追上远征队的摩托。对方暂时没有发现队伍，但这里正卡在返程必经路线上。',
      dialogue: '{leader}：“营地，这里是{mission}小队。趁换岗突袭能消除追踪风险，也可能陷入交火；绕行更稳，但会拖长路程。请决定。”',
      choices: [
        {
          id: 'assault', label: '歼灭武装人员', risk: '高风险 · 可能受伤',
          desc: '切断瞭望台后主动交战；胜利可缴获弹药、钢材与钻石，失败将影响后续任务。',
          effect: { handler: 'combat', enemyPower: 78, rewards: { steel: [4, 8], lightAmmo: [3, 7], gems: [2, 4] }, powerBonus: 0.06 }
        },
        {
          id: 'avoid', label: '隐蔽绕行', risk: '低风险 · 优先消耗1份口粮',
          desc: '借桥墩和排水渠绕开据点；没有口粮时仍可执行，但队员会因饥饿损失状态。',
          effect: { handler: 'avoid', foodCost: 1, encounterReduction: 0.08 }
        }
      ]
    },
    {
      id: 'abandoned_clinic', title: '亮着应急灯的诊所',
      types: ['collect', 'rescue', 'explore'], weight: 3,
      narrative: '{unit}经过一间仍亮着应急灯的社区诊所。半开的卷帘门下压着一只旧背包，柜台后的药柜大多完好，里间却不断传来指甲刮过玻璃的声音；地面血迹通向后门，无法判断里面困着感染者还是伤员。',
      dialogue: '{partner}：“我们还剩{medkit}个医疗包。这里的药品能救人，但狭窄空间会让撤退很困难。营地，请给方案。”',
      choices: [
        {
          id: 'search', label: '进入诊所搜索', risk: '中风险 · 可能受伤',
          desc: '封住后门后进入诊所，承担近距离受伤风险，尝试带回草药、医疗包和钻石。',
          effect: { handler: 'search', injuryRisk: 0.24, rewards: { herb: [5, 9], medkit: [1, 2], gems: [1, 3] } }
        },
        {
          id: 'mark', label: '标记位置后离开', risk: '安全 · 获得路线情报',
          desc: '记录入口、声源与撤离路线，不拿眼前物资，为任务最终阶段保留状态和情报。',
          effect: { handler: 'prepare', powerBonus: 0.08, encounterReduction: 0.03 }
        }
      ]
    },
    {
      id: 'stranded_family', title: '收费站里的求救者',
      types: ['rescue', 'explore', 'collect'], weight: 3,
      narrative: '收费站二层传来断续的敲击声。一家三口被困了两天，楼梯间徘徊着几只感染者；孩子已经站不稳，父亲手里却紧攥着一枚保存附近仓库路线的数据晶片。把人带到安全点并不难，难的是他们至少需要一份口粮才能走完后半程。',
      dialogue: '{leader}：“他们需要1份口粮才能撤离，我们背包里只剩{food}份。晶片可能有价值，但不能拿不存在的补给许诺。营地，请决定。”',
      choices: [
        {
          id: 'help', label: '救出并提供食物', risk: '消耗1份口粮',
          desc: '清理楼梯并护送一家人，用真实补给换取数据晶片，同时提升队伍士气。',
          requirements: { food: 1 },
          effect: { handler: 'support', foodCost: 1, morale: 4, rewards: { gems: [2, 4] } }
        },
        {
          id: 'continue', label: '留下路线继续任务', risk: '无额外消耗',
          desc: '留下安全路线和营地频率，继续执行原任务；不消耗补给，也不会获得晶片。',
          effect: { handler: 'avoid', foodCost: 0, encounterReduction: 0.03 }
        }
      ]
    },
    {
      id: 'blocked_overpass', title: '堵死的高架入口',
      types: ['rescue', 'eliminate', 'explore'], weight: 2,
      narrative: '通往目标区的高架入口被连环相撞的车辆彻底堵死。车缝间散着工程工具箱，油罐车驾驶室里还能看见一串备用钥匙；可一旦移动护栏，金属摩擦声会传遍整片街区。另一条旧隧道更安静，却要多走数小时。',
      dialogue: '{partner}：“强行通过能抢到工具和时间，也可能把附近的感染者全引来。隧道更稳，但我们只剩{food}份口粮。等待指示。”',
      choices: [
        {
          id: 'clear', label: '清理车辆强行通过', risk: '中风险 · 获取钢铁',
          desc: '制造声响清出道路，承担近距离受伤风险；成功可回收钢材并提高最终行动战力。',
          effect: { handler: 'search', injuryRisk: 0.18, rewards: { steel: [5, 10], gems: [1, 2] }, powerBonus: 0.05 }
        },
        {
          id: 'detour', label: '从旧隧道绕行', risk: '优先消耗1份口粮',
          desc: '避开噪声和尸群；没有口粮时仍可绕行，但额外路程会损失体力与士气。',
          effect: { handler: 'avoid', foodCost: 1, encounterReduction: 0.06 }
        }
      ]
    }
  ]
};

var MISSION_ROOTS = [
  { missionId: 'search_easy', type: 'collect', title: '街区里的新鲜车辙', locationTags: ['residential', 'street'], peopleTags: ['scavenger'], contentTags: ['wood', 'food'], scene: '搜索街区边缘时，队伍在积灰路面上发现两道刚留下的手推车车辙。轨迹绕过便利店，最后消失在一栋封死侧门的五金铺后巷；窗内货架仍有木料和罐头，屋顶却挂着陌生拾荒者用来示警的红布。', alternatives: [
    { key: 'shutter', title: '卷帘门后的敲击', scene: '五金铺的卷帘门从里面锁着，每隔一阵便传出两轻一重的敲击。门缝下没有血迹，旁边堆放的木板却刚被人重新分类；队伍可以回应敲击，也可以先从隔壁楼梯绕到屋顶确认里面究竟是幸存者还是诱饵。' },
    { key: 'freezer', title: '仍有余温的便利店', scene: '街角便利店的冷柜早已停电，压缩机外壳却残留着温度。收银台后散着今天才拆开的食品包装，仓库门上还夹着一根细线；附近有人使用过发电机，并在离开前故意留下了触碰警报。' }
  ] },
  { missionId: 'collect_farm', type: 'collect', title: '农场水塔下的灯光', locationTags: ['farm', 'rural'], peopleTags: ['farmer', 'scavenger'], contentTags: ['food', 'cloth'], scene: '队伍抵达废弃农场时，灌溉渠里还有缓慢流动的水，仓房门口散着新剥的玉米叶。水塔下每隔几十秒就闪过一次手电光，谷仓内也传来压低的交谈声；目标物资近在眼前，但这里显然已有另一批搜寻者。', alternatives: [
    { key: 'scarecrow', title: '稻草人胸口的收音机', scene: '农田中央的稻草人胸前绑着一台旧收音机，循环播放拖拉机工作的声音，把零散感染者引向干涸池塘。田埂上留有刚踩出的靴印，说明布置机关的人仍在附近，粮仓也可能处于他的监视范围。' },
    { key: 'greenhouse', title: '温室后方的炊烟', scene: '废弃温室后方升起一缕很淡的炊烟，塑料棚内成排蔬菜被重新浇过水。仓房外没有尸群，门把上却涂着新鲜动物血；有人在这里恢复生产，也可能用看似安全的农场吸引缺粮队伍靠近。' }
  ] },
  { missionId: 'rescue_house', type: 'rescue', title: '居民楼里的三次敲击', locationTags: ['residential', 'apartment'], peopleTags: ['civilian', 'family'], contentTags: ['rescue', 'medical'], scene: '求救频率把队伍引到一栋倾斜的居民楼。四层窗户按约定闪了三次灯，楼道里却堆满被拖动过的家具；门后有人努力压住哭声，地下车库同时传来撞击卷帘门的闷响，留给救援的时间正在缩短。', alternatives: [
    { key: 'intercom', title: '电梯对讲机里的呼吸', scene: '居民楼电梯停在七层，轿厢对讲机却仍有微弱电流。一个孩子压低声音报告屋内人数，话到一半便被成年人捂住麦克风；与此同时，楼梯间的防火门正在被什么东西从下方反复撞击。' },
    { key: 'rooftop', title: '屋顶晾起的白床单', scene: '目标楼顶晾着一张写有伤员数量的白床单，风向每变一次，数字后方就会露出另一行被遮住的字。受困者似乎不敢公开说明威胁来源；相邻楼顶还有镜片反光，救援行动可能正被第三方观察。' }
  ] },
  { missionId: 'explore_market', type: 'explore', title: '超市冷库的备用电源', locationTags: ['market', 'urban'], peopleTags: ['scavenger', 'civilian'], contentTags: ['map', 'food'], scene: '废弃超市的自动门早已碎裂，冷库方向却传来低沉的发电机声。货架间有人用荧光粉标出一条路线，终点旁写着“别开二号门”；队伍既需要完成区域勘察，也必须判断这些标记来自善意提醒还是诱饵。', alternatives: [
    { key: 'receipt', title: '收银机吐出的新小票', scene: '超市入口的收银机突然吐出一张带有今天时间的小票，商品栏全是坐标数字。电源线穿过货架通向监控室，沿途摄像头都被转向同一条通道；有人正借这套系统向外传递位置，或者引导闯入者深入。' },
    { key: 'footprints', title: '冷库门前的赤脚印', scene: '冷库门前凝着一层薄霜，上面留有一串成年人的赤脚印，进去后却没有出来的痕迹。门旁温度记录显示内部曾短暂升温，排风口还夹着一角地图；队伍必须确认冷库里保存的是食物、活人还是感染样本。' }
  ] },
  { missionId: 'rescue_station', type: 'rescue', title: '车站广播里的暗号', locationTags: ['station', 'transit'], peopleTags: ['civilian', 'survivor'], contentTags: ['rescue', 'transport'], scene: '车站广播每隔五分钟就重复一段残缺报站词，其中夹着求救者约定的暗号。候车大厅被行李和护栏分成数个盲区，站台尽头还停着一列车门敞开的旧列车；幸存者可能藏在控制室，也可能已经被迫转移。', alternatives: [
    { key: 'luggage', title: '行李传送带上的药瓶', scene: '停运多日的行李传送带忽然转动，把一只贴着伤员姓名的药瓶送到大厅。传送带来自封闭安检区，里面有人用不同颜色行李标记安全路线；感染者也正被机器声从站台另一端吸引过来。' },
    { key: 'tunnel', title: '维修隧道里的求救灯', scene: '车站主厅没有活人回应，轨道旁的维修隧道却亮起三次检修灯。门禁记录显示不久前有一群人进入，其中一张卡属于车站保安；隧道能绕过站台尸群，但狭窄空间一旦堵死便没有第二条退路。' }
  ] },
  { missionId: 'eliminate_block', type: 'eliminate', title: '商业街的诱饵铃声', locationTags: ['commercial', 'urban'], peopleTags: ['merchant', 'raider'], contentTags: ['horde', 'ammo'], scene: '商业街深处不断响起商店迎客铃，零散感染者因此向同一个十字路口聚集。队伍在二楼橱窗后发现拉动铃绳的简易机关，附近屋顶还有新鲜脚印；有人正在用尸群封锁街区，清剿行动可能会撞上布置机关的人。', alternatives: [
    { key: 'cutbells', title: '被依次剪断的警报线', scene: '队伍进入商业街时，沿路店铺的警报线正在从远到近逐根断开，像有人提前替他们清出通道。最后一根线连接着目标区中央的汽油桶，屋顶上还有新摆放的沙袋；未知协助者显然希望清剿开始，却没有说明代价。' },
    { key: 'spotter', title: '药房屋顶的观察手', scene: '目标街区的感染者被几声短促口哨牵着移动，声源来自药房屋顶。一个戴防毒面具的人正记录尸群转向时间，发现队伍后没有逃跑，只把一盒弹药放在栏杆边；这可能是合作邀请，也可能是在测量小队反应。' }
  ] },
  { missionId: 'explore_lab', type: 'explore', title: '实验室的第二套门禁', locationTags: ['laboratory', 'underground'], peopleTags: ['scientist', 'security'], contentTags: ['data', 'medical'], scene: '地下实验室主门已经断电，墙内却传出第二套门禁系统工作的轻响。观察窗后散着防护服和翻倒的样本箱，一条用记号笔写下的撤离编号延伸到通风井；队伍必须判断编号是在引导幸存者，还是记录感染扩散顺序。', alternatives: [
    { key: 'sterilize', title: '无人启动的消毒程序', scene: '实验室外廊忽然亮起紫外灯，自动语音要求所有人员在九十秒内进入隔离间。控制台显示程序由内部手动启动，但监控画面只有几件被风吹动的防护服；启动者可能躲在盲区，也可能已经不再是人。' },
    { key: 'lift', title: '样本电梯送来的空箱', scene: '墙内的样本电梯自行上升，送出一只封条完整却重量为零的冷藏箱。箱底刻着下一次运送时间，正好是十分钟后；地下仍有设备运行，也有人按照固定节奏清空重要样本。' }
  ] },
  { missionId: 'collect_arsenal', type: 'collect', title: '军械库外的伪装信标', locationTags: ['military', 'warehouse'], peopleTags: ['soldier', 'raider'], contentTags: ['ammo', 'steel'], scene: '军事仓库外围的旧信标仍在发送识别码，但编码属于已经撤销的部队。铁丝网上新剪开的缺口只够一人通过，里面的弹药箱被分批搬向装甲车库；无论信标来自散兵还是武装团伙，目标物资都正在减少。', alternatives: [
    { key: 'inventory', title: '少了七箱的军械清单', scene: '军械库值班室里压着一张刚被修改的库存表，七箱步枪弹药被划掉，领取栏却没有签名。地面拖痕分别通向靶场和地下车库，两边都传来金属碰撞；搬运者可能分兵，也可能故意制造错误路线。' },
    { key: 'range', title: '靶场尽头的一盏灯', scene: '废弃靶场尽头亮着一盏遮光灯，每次明灭都伴随远处库门开启的声音。弹壳集中在同一个射击位，落尘却显示最近至少有三个人经过；仍占据军械库的人训练有素，并且知道如何隐藏真实人数。' }
  ] },
  { missionId: 'eliminate_horde', type: 'eliminate', title: '尸群背后的移动声源', locationTags: ['highway', 'outskirts'], peopleTags: ['raider', 'survivor'], contentTags: ['horde', 'defense'], scene: '游荡尸群没有像往常一样分散，而是持续追随远处规律移动的金属撞击声。队伍在高坡上看见一辆改装货车正拖着铁链缓慢前行，驾驶者似乎想把尸群引向别处；清剿计划必须先处理这个不断变化的声源。', alternatives: [
    { key: 'toll', title: '收费站循环播放的车流声', scene: '高速收费站的扬声器不断播放灾变前的车流录音，数百只感染者挤在车道之间缓慢移动。控制室窗帘偶尔晃动，线路还接着一台便携电源；有人维持这段录音，并在等尸群聚到特定位置。' },
    { key: 'flare', title: '隔离带外的红色信号弹', scene: '清剿区域外连续升起两枚红色信号弹，尸群随爆响向隔离带缺口转移。发射点留有倒地伤员和一张画到一半的引导图，第三枚信号弹仍装在发射器里；队伍必须决定是否接手这个未完成的计划。' }
  ] },
  { missionId: 'explore_base', type: 'explore', title: '基地塔台的黑匣子信号', locationTags: ['military', 'airfield'], peopleTags: ['soldier', 'engineer'], contentTags: ['data', 'electronics'], scene: '军事基地塔台每隔一小时会短暂发出黑匣子定位信号，随后所有频段同时沉默。跑道上布满被人为拖动的障碍车，维修库方向还有柴油机排烟；这里可能保存着撤离记录，也可能仍由残存部队控制。', alternatives: [
    { key: 'beacon', title: '逆序亮起的跑道灯', scene: '基地跑道灯从尽头向塔台逆序亮起，与飞机降落方向完全相反。灯光尽头停着一辆开门的维修车，车载电台保持发射状态；这串灯可能在引导地面人员，也可能是塔台留给外来者的测试。' },
    { key: 'barracks', title: '营房里更新到今天的日志', scene: '营房桌上的值勤日志一直写到今天早晨，最后一页记录着塔台每次异常发射的时间。床铺没有人睡过，储物柜却少了三套防护装备；记录者仍在基地行动，并刻意避开所有常规休息区域。' }
  ] },
  { missionId: 'rescue_convoy', type: 'rescue', title: '车队断开的尾车', locationTags: ['highway', 'convoy'], peopleTags: ['civilian', 'driver'], contentTags: ['escort', 'rescue'], scene: '幸存者车队通过立交桥后失去了最后一辆车。无线电里只能听见司机断续报告刹车故障，背景还有孩子和伤员的声音；主车队不敢停下，护送队必须决定如何在不暴露整条撤离路线的情况下接回尾车。', alternatives: [
    { key: 'coolant', title: '护栏边断续的冷却液', scene: '队伍沿护栏找到一条断断续续的绿色冷却液痕迹，途中夹着用绷带系成的方向标。痕迹最后离开公路进入废弃服务区，那里停着数辆同型号货车；失联尾车可能主动躲藏，也可能被迫混入其中。' },
    { key: 'phone', title: '应急电话里的儿童报数', scene: '公路应急电话突然接通，一个孩子不断重复车内人数和远处路牌，却不知道车辆停在哪里。通话背景每隔半分钟响起同样的金属摩擦声；队伍可以根据声音定位，也必须赶在车体进一步滑移前找到他们。' }
  ] },
  { missionId: 'eliminate_nest', type: 'eliminate', title: '巢穴外围的活体标记', locationTags: ['nest', 'industrial'], peopleTags: ['scientist', 'cultist'], contentTags: ['infection', 'explosive'], scene: '感染巢穴外围的墙面上钉着几枚带编号的金属牌，编号旁还有刚采集过的组织切口。远处厂房里传出发电机和拖动物体的声音，说明除了感染者，还有人长期观察这里；摧毁巢穴前必须弄清对方是否会干扰行动。', alternatives: [
    { key: 'vent', title: '巢穴上方温热的排风口', scene: '巢穴上方一处废弃排风口仍在向外送出温热气流，滤网上粘着新鲜组织碎片。电缆通向旁边封闭厂房，那里有人定时记录温度；这套设备可能在抑制巢穴扩张，也可能正为内部变化提供条件。' },
    { key: 'drums', title: '编号燃料桶组成的边界', scene: '目标区域外围摆着一圈装有燃料的编号铁桶，间距足以形成连续火墙，却有两桶被故意抽空。地面脚印从空桶位置通向巢穴深处；布置者既准备摧毁这里，也预留了一条只供自己使用的通道。' }
  ] }
];

var TYPE_PROFILES = {
  collect: {
    direct: ['抢先回收关键物资', '高风险 · 可能遭遇争夺', '趁现场势力尚未完成搬运，直接控制物资点并快速装包。'],
    careful: ['沿痕迹排查安全路线', '低风险 · 提升后续成功率', '先确认出入口、脚印和声源，再选择不会被包围的回收路线。'],
    chance: ['与现场人员接触交易', '中风险 · 可能获得额外物资', '利用补给或情报试探对方态度，从谈判和现场机会中扩大收获。'],
    reward: { food: [2, 4], wood: [3, 6], gems: [1, 2] }
  },
  rescue: {
    direct: ['立即突破救援', '高风险 · 优先救出目标', '在威胁合围前强行打开通道，依靠队伍战力迅速接近受困者。'],
    careful: ['建立分段撤离通道', '低风险 · 撤离路线更稳定', '标记安全房间和退路，逐段清理后再带受困者移动。'],
    chance: ['先与受困者核对情况', '中风险 · 获得人物情报', '通过无线电确认人数、伤势和目击内容，再利用现场信息调整方案。'],
    reward: { medkit: [1, 2], cloth: [2, 5], gems: [1, 3] }
  },
  explore: {
    direct: ['深入追踪异常信号', '高风险 · 快速接近核心区域', '放弃外围搜索，沿最强信号和最新痕迹直接进入未知区域。'],
    careful: ['测绘外围并建立坐标', '低风险 · 提升最终战力', '先记录视野、门禁与撤离点，建立完整路线后再继续深入。'],
    chance: ['调查现场留下的线索', '中风险 · 可能发现稀有资料', '检查记录、设备和临时营地，从线索中寻找隐藏入口与额外资源。'],
    reward: { electronics: [1, 3], steel: [2, 4], gems: [1, 3] }
  },
  eliminate: {
    direct: ['主动诱敌集中歼灭', '高风险 · 正面交战', '制造可控声源迫使威胁进入火力区，以正面战斗换取推进速度。'],
    careful: ['分区封锁逐段清剿', '低风险 · 稳定削弱威胁', '封闭岔路并保留撤离口，将目标分成小股后逐一处理。'],
    chance: ['利用第三方留下的布置', '中风险 · 可能缴获弹药', '检查诱饵、陷阱和观察点，把可利用的现场条件转化为战术优势。'],
    reward: { steel: [2, 5], lightAmmo: [2, 5], gems: [1, 3] }
  }
};

var STAGE_DEFINITIONS = {
  collect: [
    { id: 'pressure_2', stage: 2, title: '物资点的第二批来客', scene: '队伍刚控制第一处物资点，街口便出现另一批脚印和拖车声。对方没有立即靠近，而是在相邻建筑里观察装包进度；先前留下的选择已经暴露了部分路线，下一步必须在争夺、隐蔽和交涉之间做出取舍。' },
    { id: 'trace_2', stage: 2, title: '仓单上的隐藏储位', scene: '排查过程中，队伍找到一张被撕掉编号的仓单，残留墨迹指向目标区域更深处的隐藏储位。仓单背面还有陌生人的撤离时间和人数记录，说明额外物资与另一支队伍的行动计划被绑在了一起。' },
    { id: 'threat_3', stage: 3, title: '封锁出口的临时路障', scene: '沿前一阶段路线推进后，队伍发现预定出口多出一道刚搭建的路障，附近散着空弹壳和打翻的物资箱。路障后没有回应，侧巷却不断传来压低的脚步声；早先的决定已经让对方开始针对远征队布置拦截。' },
    { id: 'opportunity_3', stage: 3, title: '无人认领的备用仓库', scene: '前一阶段取得的情报指向一间未被登记的备用仓库。门锁完整，通风口却有新鲜划痕，里面既可能保存大批物资，也可能藏着等待原主人返回的陷阱；队伍仍可改变策略，决定要收获、侦察还是借此设局。' },
    { id: 'resolution_4', stage: 4, title: '最后一批物资的归属', scene: '任务即将收束，剩余物资已经集中到装卸区，先前遇到的人也在外围现身。双方都清楚继续僵持会引来感染者，过去几天的强硬或克制决定了谈判筹码；远征队必须为这条线索做出最后选择。' },
    { id: 'secret_4', stage: 4, title: '物资清单之外的箱子', scene: '撤离前，队伍在清单之外发现一只加锁箱，箱体标记与此前线索完全吻合。开启它可能带来稀有收获，也可能触发原主人留下的警报；忽略箱子能保证任务成果，但会让整条线索留下未解的尾声。' }
  ],
  rescue: [
    { id: 'pressure_2', stage: 2, title: '受困者之间的分歧', scene: '队伍接近受困者后发现，他们对撤离方向意见相反：一部分人坚持等待失散亲属，另一部分人担心威胁随时突破。最初的救援方式让所有人形成了不同期待，若不能尽快统一行动，安全窗口会被争执耗尽。' },
    { id: 'trace_2', stage: 2, title: '伤员留下的移动路线', scene: '分段排查发现，受困者中有人曾带伤离开，并沿途留下布条和简短箭头。路线避开主要威胁，却通向任务范围之外的建筑；追踪可能找回失散者，也可能让现有救援对象等待更久。' },
    { id: 'threat_3', stage: 3, title: '撤离通道里的陌生呼叫', scene: '撤离通道即将打通时，另一组陌生人接入无线电，声称掌握安全出口并要求先带走一名伤员。对方能准确说出现场布局，却拒绝说明身份；此前获得的人物情报使这次接触既像援助，也像一次有准备的截人。' },
    { id: 'opportunity_3', stage: 3, title: '可启动的应急车辆', scene: '队伍在备用通道旁找到一辆仍可启动的应急车辆，油量足以完成一次短途转移。发动机会吸引附近威胁，但能迅速带走伤员和儿童；是否使用车辆，将改变最后撤离时需要面对的敌情与补给压力。' },
    { id: 'resolution_4', stage: 4, title: '最后一批人员撤离', scene: '大部分受困者已经越过危险区，只剩行动最慢的一组仍在原地等待。过去几天建立的路线、信任和伤员状态都汇聚到这一刻；队伍必须决定以速度、火力还是秩序完成最后一段救援。' },
    { id: 'secret_4', stage: 4, title: '求救信号背后的名单', scene: '救援目标交出一份藏在收音机电池仓里的名单，记录着附近多个幸存者据点和失联日期。名单可能成为后续招募线索，也可能暴露他人的藏身处；如何处理它，将决定这场救援留下的是信任还是猜疑。' }
  ],
  explore: [
    { id: 'pressure_2', stage: 2, title: '异常信号突然移动', scene: '队伍追踪的异常信号突然从固定位置转为缓慢移动，沿途门禁也被依次打开。它可能来自携带设备的幸存者，也可能是自动巡检装置正在引导入侵者深入；第一天的推进方式已让队伍进入对方可观察的范围。' },
    { id: 'trace_2', stage: 2, title: '地图上缺失的一层', scene: '测绘结果显示，建筑实际高度比旧图纸多出一层，电缆和排风系统都绕向这片不存在的空间。入口被最近使用过，旁边还留有不同尺寸的脚印；隐藏区域与任务目标高度相关，却显然不是无人区。' },
    { id: 'threat_3', stage: 3, title: '被远程关闭的安全门', scene: '深入过程中，队伍身后的安全门被远程关闭，前方监控器同时亮起红灯。控制者没有发动攻击，只通过扬声器要求队伍放下部分装备；此前追踪到的信号和门禁记录终于指向一个仍在观察现场的人。' },
    { id: 'opportunity_3', stage: 3, title: '仍在运行的数据终端', scene: '隐藏空间里有一台仍在运行的数据终端，屏幕显示最近几天有人持续下载地图和人员记录。复制资料需要停留并恢复供电，直接带走存储器则可能损坏部分内容；队伍需要在完整情报和暴露时间之间取舍。' },
    { id: 'resolution_4', stage: 4, title: '未知区域的完整坐标', scene: '任务最后阶段，队伍终于把零散路线拼成完整坐标，核心区域只剩一道封闭入口。过去几天积累的战术优势、线索与伤势都会影响最终进入方式；完成这一步后，小队即可立即带着记录返营。' },
    { id: 'secret_4', stage: 4, title: '黑匣子里的第二坐标', scene: '目标资料中还藏着一组未在任务简报出现的坐标，距离营地更近，并标记为“备用避难点”。它可能是重要发现，也可能是故意植入的诱导信息；队伍必须决定是否验证、封存或销毁这条线索。' }
  ],
  eliminate: [
    { id: 'pressure_2', stage: 2, title: '威胁开始改变队形', scene: '第一轮行动后，剩余威胁不再盲目追逐声源，而是沿建筑阴影向队伍侧翼移动。远处观察点还出现了短暂反光，说明尸群变化可能与第三方有关；继续清剿前，必须判断这是偶然聚集还是有人在操控路线。' },
    { id: 'trace_2', stage: 2, title: '巢群迁移留下的痕迹', scene: '分区清理后，队伍在地面找到大量方向一致的拖痕和被啃碎的标记牌。痕迹通向任务区域深处，并绕开几处天然障碍；掌握迁移路线能减少正面压力，也可能把小队直接带到威胁最密集的核心。' },
    { id: 'threat_3', stage: 3, title: '火力区里的第二声源', scene: '预定火力区启动后，另一处更强的声源突然响起，把目标从侧面重新拉散。设备藏在一辆加固车辆里，操作者尚未露面；先前的行动显然被人观察，并有人试图让远征队与尸群持续消耗。' },
    { id: 'opportunity_3', stage: 3, title: '可利用的燃料管线', scene: '队伍发现一段仍有残余燃料的地下管线，出口正好位于威胁迁移路线附近。引燃可以快速削弱目标，却会产生浓烟和无法控制的火势；保留管线则能利用地形进行更稳妥的分段清剿。' },
    { id: 'resolution_4', stage: 4, title: '核心威胁进入包围圈', scene: '经过连续几天调整，核心威胁终于进入预设包围圈，第三方声源也失去作用。队伍只需选择最后的歼灭方式，就能完成任务并立即返营；此前保留的弹药、路线和队员状态将在这一战中兑现。' },
    { id: 'secret_4', stage: 4, title: '感染源旁的观察记录', scene: '清剿尾声，队伍在感染源附近找到一套防护严密的观察记录，内容显示有人长期统计尸群反应。带走记录能提供稀有情报，却需要冒险进入污染区；就地销毁更安全，也会切断追查幕后人员的线索。' }
  ]
};

function getNextEvents(type, stage, strategy) {
  if (stage >= 4) return [];
  if (stage === 1) {
    return [type + '_pressure_2', type + '_trace_2'];
  }
  if (stage === 2) {
    return [type + '_threat_3', type + '_opportunity_3'];
  }
  return [type + '_resolution_4', type + '_secret_4'];
}

function createChoices(type, stage) {
  var profile = TYPE_PROFILES[type];
  return [
    {
      id: 'direct', label: profile.direct[0], risk: profile.direct[1], desc: profile.direct[2],
      nextEvents: getNextEvents(type, stage, 'direct'),
      effect: {
        handler: 'combat', enemyPower: 42 + stage * 22, rewards: profile.reward, powerBonus: 0.04
      }
    },
    {
      id: 'careful', label: profile.careful[0], risk: profile.careful[1], desc: profile.careful[2],
      nextEvents: getNextEvents(type, stage, 'careful'),
      effect: {
        handler: 'prepare', powerBonus: 0.07, encounterReduction: 0.05,
        outcomeTitle: '侦察方案取得进展',
        resultText: '队伍没有贸然扩大接触，而是完成路线、声源和人员活动记录。新的情报降低了风险，也让队伍发现了另一条可行路线。'
      }
    },
    {
      id: 'chance', label: profile.chance[0], risk: profile.chance[1], desc: profile.chance[2],
      nextEvents: getNextEvents(type, stage, 'chance'),
      effect: {
        handler: 'search', injuryRisk: 0.10 + stage * 0.02, rewards: profile.reward, powerBonus: 0.03,
        outcomeTitle: '现场机会得到利用',
        resultText: '队伍利用现场人物、设备和残留线索取得额外进展。收获伴随着一定暴露风险，同时确认了两条可以继续推进的路线。'
      }
    }
  ];
}

function buildRootEvent(definition) {
  return {
    id: 'root_' + definition.missionId + (definition.variantKey ? '_' + definition.variantKey : ''),
    chainId: definition.missionId,
    stage: 1,
    root: true,
    parentIds: [],
    missionIds: [definition.missionId],
    types: [definition.type],
    locationTags: definition.locationTags,
    peopleTags: definition.peopleTags,
    contentTags: definition.contentTags,
    weight: 3,
    title: definition.title,
    narrative: definition.scene,
    dialogue: '{leader}：“营地，{leaderAssessment}{leaderApproach}下一步由营地确认：直接推进、查明路线，或利用现场条件。”',
    choices: createChoices(definition.type, 1)
  };
}

function buildStageEvent(type, definition) {
  var parentIds = [];
  if (definition.stage === 3) parentIds = [type + '_pressure_2', type + '_trace_2'];
  if (definition.stage === 4) parentIds = [type + '_threat_3', type + '_opportunity_3'];
  return {
    id: type + '_' + definition.id,
    chainType: type,
    stage: definition.stage,
    root: false,
    parentIds: parentIds,
    types: [type],
    weight: 2,
    title: definition.title,
    narrative: definition.scene,
    dialogue: '{leader}：“营地，现场条件发生变化。现有口粮{food}份、医疗包{medkit}个。{leaderApproach}下一步可以正面推进、继续排查，或利用当前机会。”',
    choices: createChoices(type, definition.stage)
  };
}

for (var legacyIndex = 0; legacyIndex < data.events.length; legacyIndex++) {
  data.events[legacyIndex].legacyOnly = true;
  data.events[legacyIndex].stage = 1;
  data.events[legacyIndex].root = false;
  if (data.events[legacyIndex].choices.length < 3) {
    data.events[legacyIndex].choices.push({
      id: 'observe', label: '保持距离持续观察', risk: '低风险 · 保留后续选择',
      desc: '不立即介入，记录人员、路线和威胁变化，为后续任务阶段保留更多情报。',
      effect: { handler: 'prepare', powerBonus: 0.05, encounterReduction: 0.04 }
    });
  }
}

for (var rootIndex = 0; rootIndex < MISSION_ROOTS.length; rootIndex++) {
  var rootDefinition = MISSION_ROOTS[rootIndex];
  data.events.push(buildRootEvent(rootDefinition));
  var alternatives = rootDefinition.alternatives || [];
  for (var alternativeIndex = 0; alternativeIndex < alternatives.length; alternativeIndex++) {
    data.events.push(buildRootEvent({
      missionId: rootDefinition.missionId,
      type: rootDefinition.type,
      title: alternatives[alternativeIndex].title,
      scene: alternatives[alternativeIndex].scene,
      variantKey: alternatives[alternativeIndex].key,
      locationTags: rootDefinition.locationTags,
      peopleTags: rootDefinition.peopleTags,
      contentTags: rootDefinition.contentTags
    }));
  }
}
var stageTypes = Object.keys(STAGE_DEFINITIONS);
for (var typeIndex = 0; typeIndex < stageTypes.length; typeIndex++) {
  var stageType = stageTypes[typeIndex];
  for (var stageIndex = 0; stageIndex < STAGE_DEFINITIONS[stageType].length; stageIndex++) {
    data.events.push(buildStageEvent(stageType, STAGE_DEFINITIONS[stageType][stageIndex]));
  }
}

module.exports = data;
