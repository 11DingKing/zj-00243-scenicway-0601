import prisma from "./prisma";
import dayjs from "dayjs";

async function main() {
  console.log("开始播种数据...");

  await prisma.orderTicket.deleteMany();
  await prisma.stockLock.deleteMany();
  await prisma.order.deleteMany();
  await prisma.productScenicItem.deleteMany();
  await prisma.productServiceItem.deleteMany();
  await prisma.productSouvenirItem.deleteMany();
  await prisma.product.deleteMany();
  await prisma.scenicSpot.deleteMany();
  await prisma.carriageService.deleteMany();
  await prisma.souvenir.deleteMany();
  await prisma.station.deleteMany();
  await prisma.route.deleteMany();

  console.log("清理旧数据完成");

  const route1 = await prisma.route.create({
    data: {
      name: "杭黄高铁旅游专线",
      code: "HHGX-001",
      description: "杭州至黄山，串起名城、名江、名湖、名山，穿越7个5A级景区",
      departureCity: "杭州",
      arrivalCity: "黄山",
      distance: 287,
      durationHours: 1.5,
      status: "active",
      stations: {
        create: [
          {
            name: "杭州东站",
            code: "HZH",
            sequence: 1,
            departureTime: "08:00",
            stayMinutes: 5,
          },
          {
            name: "富阳站",
            code: "FYH",
            sequence: 2,
            arrivalTime: "08:25",
            departureTime: "08:27",
            stayMinutes: 2,
          },
          {
            name: "桐庐站",
            code: "TLH",
            sequence: 3,
            arrivalTime: "08:45",
            departureTime: "08:48",
            stayMinutes: 3,
          },
          {
            name: "千岛湖站",
            code: "QDH",
            sequence: 4,
            arrivalTime: "09:15",
            departureTime: "09:20",
            stayMinutes: 5,
          },
          {
            name: "黄山北站",
            code: "HRH",
            sequence: 5,
            arrivalTime: "09:45",
            stayMinutes: 10,
          },
        ],
      },
    },
  });
  console.log("创建专线1:", route1.name);

  const stations1 = await prisma.station.findMany({
    where: { routeId: route1.id },
    orderBy: { sequence: "asc" },
  });

  const scenic1 = await prisma.scenicSpot.createMany({
    data: [
      {
        routeId: route1.id,
        stationId: stations1[0].id,
        name: "西湖风景区",
        description: "世界文化遗产，三面环山一面城",
        ticketPrice: 0,
        level: "5A",
        address: "浙江省杭州市西湖区",
      },
      {
        routeId: route1.id,
        stationId: stations1[1].id,
        name: "富春桃源",
        description: "富春江畔的世外桃源",
        ticketPrice: 110,
        level: "4A",
        address: "浙江省杭州市富阳区",
      },
      {
        routeId: route1.id,
        stationId: stations1[2].id,
        name: "瑶琳仙境",
        description: "华东沿海中部亚热带湿润区喀斯特洞穴的典型代表",
        ticketPrice: 116,
        level: "4A",
        address: "浙江省杭州市桐庐县",
      },
      {
        routeId: route1.id,
        stationId: stations1[3].id,
        name: "千岛湖风景区",
        description: "世界三大千岛湖之一，1078个岛屿",
        ticketPrice: 150,
        level: "5A",
        address: "浙江省杭州市淳安县",
      },
      {
        routeId: route1.id,
        stationId: stations1[4].id,
        name: "黄山风景区",
        description: "世界文化与自然双重遗产，五岳归来不看山",
        ticketPrice: 190,
        level: "5A",
        address: "安徽省黄山市黄山区",
      },
      {
        routeId: route1.id,
        stationId: stations1[4].id,
        name: "宏村",
        description: "画里乡村，徽派建筑典范",
        ticketPrice: 104,
        level: "5A",
        address: "安徽省黄山市黟县",
      },
    ],
  });
  console.log("创建景区:", scenic1.count, "个");

  const service1 = await prisma.carriageService.createMany({
    data: [
      {
        routeId: route1.id,
        name: "徽菜主题套餐",
        description: "臭鳜鱼、毛豆腐等徽菜经典",
        price: 88,
        category: "餐食",
      },
      {
        routeId: route1.id,
        name: "龙井茶道体验",
        description: "品西湖龙井，赏茶艺表演",
        price: 68,
        category: "体验",
      },
      {
        routeId: route1.id,
        name: "商务座升级",
        description: "180度平躺座椅，尊享服务",
        price: 299,
        category: "升级",
      },
    ],
  });
  console.log("创建车厢服务:", service1.count, "个");

  const souvenir1 = await prisma.souvenir.createMany({
    data: [
      {
        routeId: route1.id,
        name: "西湖十景丝巾",
        description: "桑蚕丝材质，艺术印花",
        price: 128,
        stock: 500,
      },
      {
        routeId: route1.id,
        name: "黄山迎客松摆件",
        description: "树脂工艺，精美包装",
        price: 68,
        stock: 300,
      },
      {
        routeId: route1.id,
        name: "徽墨礼盒",
        description: "传统工艺，文房四宝",
        price: 188,
        stock: 200,
      },
    ],
  });
  console.log("创建文创:", souvenir1.count, "个");

  const scenicSpots1 = await prisma.scenicSpot.findMany({
    where: { routeId: route1.id },
  });
  const services1 = await prisma.carriageService.findMany({
    where: { routeId: route1.id },
  });
  const souvenirs1 = await prisma.souvenir.findMany({
    where: { routeId: route1.id },
  });

  const product1 = await prisma.product.create({
    data: {
      routeId: route1.id,
      name: "杭黄高铁·一程多站联游票（全程）",
      code: "HH-MULTI-001",
      type: "MULTI_STOP_PASS",
      groupCode: "HH-MULTI-ALL",
      description:
        "全程5站任选上下车，含千岛湖、黄山两大核心景区门票，3天内有效",
      price: 498,
      originalPrice: 688,
      totalStock: 500,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(7, "day").toDate(),
      saleEndDate: dayjs().add(30, "day").toDate(),
      travelDate: dayjs().add(15, "day").toDate(),
      maxRebookCount: 2,
      refundRuleType: "PARTIAL_REFUND",
      refundRuleDesc:
        "出发前3天全额退款，出发前1-3天扣20%手续费，出发后已核销部分不退",
      features: JSON.stringify([
        "3天有效",
        "5站任意上下",
        "含两大5A景区",
        "赠旅游攻略",
      ]),
      scenicItems: {
        create: [
          { scenicSpotId: scenicSpots1[3].id, quantity: 1 },
          { scenicSpotId: scenicSpots1[4].id, quantity: 1 },
        ],
      },
    },
  });
  console.log("创建产品1:", product1.name);

  const product1b = await prisma.product.create({
    data: {
      routeId: route1.id,
      name: "杭黄高铁·一程多站联游票（全程）-周末班",
      code: "HH-MULTI-001-WE",
      type: "MULTI_STOP_PASS",
      groupCode: "HH-MULTI-ALL",
      description:
        "全程5站任选上下车，含千岛湖、黄山两大核心景区门票，3天内有效",
      price: 528,
      originalPrice: 688,
      totalStock: 300,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(7, "day").toDate(),
      saleEndDate: dayjs().add(45, "day").toDate(),
      travelDate: dayjs().add(21, "day").toDate(),
      maxRebookCount: 2,
      refundRuleType: "PARTIAL_REFUND",
      refundRuleDesc:
        "出发前3天全额退款，出发前1-3天扣20%手续费，出发后已核销部分不退",
      features: JSON.stringify([
        "3天有效",
        "5站任意上下",
        "含两大5A景区",
        "周末专享",
      ]),
      scenicItems: {
        create: [
          { scenicSpotId: scenicSpots1[3].id, quantity: 1 },
          { scenicSpotId: scenicSpots1[4].id, quantity: 1 },
        ],
      },
    },
  });
  console.log("创建产品1b:", product1b.name);

  const product2 = await prisma.product.create({
    data: {
      routeId: route1.id,
      name: "杭州千岛湖套票",
      code: "HH-SCENIC-001",
      type: "SCENIC_PACKAGE",
      groupCode: "HH-QDH-PKG",
      description: "杭州至千岛湖往返高铁票 + 千岛湖景区门票，周末度假优选",
      price: 328,
      originalPrice: 420,
      totalStock: 300,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(10, "day").toDate(),
      saleEndDate: dayjs().add(20, "day").toDate(),
      travelDate: dayjs().add(7, "day").toDate(),
      maxRebookCount: 3,
      refundRuleType: "FULL_REFUND",
      refundRuleDesc: "出发前24小时可全额退款",
      features: JSON.stringify([
        "高铁往返",
        "景区门票",
        "周末可用",
        "快速入园",
      ]),
      scenicItems: {
        create: [{ scenicSpotId: scenicSpots1[3].id, quantity: 1 }],
      },
    },
  });
  console.log("创建产品2:", product2.name);

  const product3 = await prisma.product.create({
    data: {
      routeId: route1.id,
      name: "茶文化主题体验车厢",
      code: "HH-THEME-001",
      type: "THEME_EXPERIENCE",
      description:
        "主题车厢沉浸式体验，龙井茶道表演、茶点品鉴、茶文化讲解，赠精美茶具伴手礼",
      price: 268,
      originalPrice: 358,
      totalStock: 100,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(5, "day").toDate(),
      saleEndDate: dayjs().add(45, "day").toDate(),
      travelDate: dayjs().add(20, "day").toDate(),
      refundRuleType: "NO_REFUND",
      refundRuleDesc: "主题体验票一经售出不予退票，可转让",
      features: JSON.stringify([
        "主题车厢",
        "茶艺表演",
        "茶点品鉴",
        "赠伴手礼",
      ]),
      serviceItems: {
        create: [{ carriageServiceId: services1[1].id, quantity: 1 }],
      },
      souvenirItems: {
        create: [{ souvenirId: souvenirs1[0].id, quantity: 1 }],
      },
    },
  });
  console.log("创建产品3:", product3.name);

  const product4 = await prisma.product.create({
    data: {
      routeId: route1.id,
      name: "黄山宏村周末游套票",
      code: "HH-SCENIC-002",
      type: "SCENIC_PACKAGE",
      groupCode: "HH-HS-HC-PKG",
      description:
        "杭州至黄山往返高铁票 + 黄山景区门票 + 宏村门票，含景区接驳车",
      price: 598,
      originalPrice: 780,
      totalStock: 200,
      soldCount: 45,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(15, "day").toDate(),
      saleEndDate: dayjs().add(10, "day").toDate(),
      travelDate: dayjs().add(5, "day").toDate(),
      maxRebookCount: 2,
      refundRuleType: "PARTIAL_REFUND",
      refundRuleDesc: "出发前7天全额退，3-7天扣10%，1-3天扣30%",
      features: JSON.stringify([
        "高铁往返",
        "两大5A景区",
        "景区接驳",
        "周末专享",
      ]),
      scenicItems: {
        create: [
          { scenicSpotId: scenicSpots1[4].id, quantity: 1 },
          { scenicSpotId: scenicSpots1[5].id, quantity: 1 },
        ],
      },
    },
  });
  console.log("创建产品4:", product4.name);

  const product5 = await prisma.product.create({
    data: {
      routeId: route1.id,
      name: "杭黄高铁·淡季特惠票",
      code: "HH-MULTI-002",
      type: "MULTI_STOP_PASS",
      description: "淡季特惠，全线任选2站，含1个景区门票，超值体验",
      price: 199,
      originalPrice: 299,
      totalStock: 1000,
      soldCount: 12,
      status: "OFF_SALE",
      saleStartDate: dayjs().subtract(60, "day").toDate(),
      saleEndDate: dayjs().subtract(10, "day").toDate(),
      travelDate: dayjs().subtract(5, "day").toDate(),
      refundRuleType: "NO_REFUND",
      refundRuleDesc: "特惠票不予退票",
      features: JSON.stringify([
        "淡季特惠",
        "2站任选",
        "含1个景区",
        "限量抢购",
      ]),
      scenicItems: {
        create: [{ scenicSpotId: scenicSpots1[1].id, quantity: 1 }],
      },
    },
  });
  console.log("创建产品5:", product5.name);

  const route2 = await prisma.route.create({
    data: {
      name: "西成高铁美食文化专线",
      code: "XCGX-001",
      description: "西安至成都，穿越秦岭，连接古都与天府，美食文化之旅",
      departureCity: "西安",
      arrivalCity: "成都",
      distance: 658,
      durationHours: 4,
      status: "active",
      stations: {
        create: [
          {
            name: "西安北站",
            code: "EAY",
            sequence: 1,
            departureTime: "07:30",
            stayMinutes: 5,
          },
          {
            name: "汉中站",
            code: "HZY",
            sequence: 2,
            arrivalTime: "09:15",
            departureTime: "09:18",
            stayMinutes: 3,
          },
          {
            name: "广元站",
            code: "GYU",
            sequence: 3,
            arrivalTime: "10:30",
            departureTime: "10:35",
            stayMinutes: 5,
          },
          {
            name: "绵阳站",
            code: "MYW",
            sequence: 4,
            arrivalTime: "11:40",
            departureTime: "11:43",
            stayMinutes: 3,
          },
          {
            name: "成都东站",
            code: "ICW",
            sequence: 5,
            arrivalTime: "12:30",
            stayMinutes: 10,
          },
        ],
      },
    },
  });
  console.log("创建专线2:", route2.name);

  const stations2 = await prisma.station.findMany({
    where: { routeId: route2.id },
    orderBy: { sequence: "asc" },
  });

  const scenic2 = await prisma.scenicSpot.createMany({
    data: [
      {
        routeId: route2.id,
        stationId: stations2[0].id,
        name: "秦始皇兵马俑",
        description: "世界第八大奇迹",
        ticketPrice: 120,
        level: "5A",
        address: "陕西省西安市临潼区",
      },
      {
        routeId: route2.id,
        stationId: stations2[0].id,
        name: "西安城墙",
        description: "中国现存规模最大、保存最完整的古代城垣",
        ticketPrice: 54,
        level: "5A",
        address: "陕西省西安市中心",
      },
      {
        routeId: route2.id,
        stationId: stations2[1].id,
        name: "古汉台",
        description: "刘邦当年行宫遗址",
        ticketPrice: 50,
        level: "4A",
        address: "陕西省汉中市汉台区",
      },
      {
        routeId: route2.id,
        stationId: stations2[2].id,
        name: "剑门关",
        description: "蜀道难，难于上青天",
        ticketPrice: 115,
        level: "5A",
        address: "四川省广元市剑阁县",
      },
      {
        routeId: route2.id,
        stationId: stations2[3].id,
        name: "李白故居",
        description: "诗仙李白的故乡",
        ticketPrice: 40,
        level: "4A",
        address: "四川省绵阳市江油市",
      },
      {
        routeId: route2.id,
        stationId: stations2[4].id,
        name: "宽窄巷子",
        description: "老成都的缩影，慢生活的体验",
        ticketPrice: 0,
        level: "4A",
        address: "四川省成都市青羊区",
      },
      {
        routeId: route2.id,
        stationId: stations2[4].id,
        name: "大熊猫繁育研究基地",
        description: "国宝大熊猫的家园",
        ticketPrice: 55,
        level: "4A",
        address: "四川省成都市成华区",
      },
    ],
  });
  console.log("创建景区:", scenic2.count, "个");

  const service2 = await prisma.carriageService.createMany({
    data: [
      {
        routeId: route2.id,
        name: "川味主题餐",
        description: "麻婆豆腐、回锅肉等川菜经典",
        price: 78,
        category: "餐食",
      },
      {
        routeId: route2.id,
        name: "陕西风味小吃",
        description: "肉夹馍、凉皮、羊肉泡馍",
        price: 58,
        category: "餐食",
      },
      {
        routeId: route2.id,
        name: "川剧变脸表演",
        description: "国粹川剧，精彩变脸",
        price: 128,
        category: "体验",
      },
      {
        routeId: route2.id,
        name: "茶艺品茗体验",
        description: "品峨眉竹叶青，论巴蜀茶文化",
        price: 88,
        category: "体验",
      },
    ],
  });
  console.log("创建车厢服务:", service2.count, "个");

  const souvenir2 = await prisma.souvenir.createMany({
    data: [
      {
        routeId: route2.id,
        name: "熊猫玩偶礼盒",
        description: "国宝熊猫，毛绒玩具",
        price: 98,
        stock: 400,
      },
      {
        routeId: route2.id,
        name: "秦俑模型套装",
        description: "兵马俑微缩模型",
        price: 128,
        stock: 200,
      },
      {
        routeId: route2.id,
        name: "蜀绣手帕",
        description: "四大名绣之一，传统工艺",
        price: 68,
        stock: 300,
      },
      {
        routeId: route2.id,
        name: "张飞牛肉礼盒",
        description: "四川特产，美味牛肉",
        price: 158,
        stock: 250,
      },
    ],
  });
  console.log("创建文创:", souvenir2.count, "个");

  const scenicSpots2 = await prisma.scenicSpot.findMany({
    where: { routeId: route2.id },
  });
  const services2 = await prisma.carriageService.findMany({
    where: { routeId: route2.id },
  });
  const souvenirs2 = await prisma.souvenir.findMany({
    where: { routeId: route2.id },
  });

  const product6 = await prisma.product.create({
    data: {
      routeId: route2.id,
      name: "西成高铁·三国文化联游票",
      code: "XC-MULTI-001",
      type: "MULTI_STOP_PASS",
      groupCode: "XC-SG-MULTI",
      description: "西安-汉中-广元-成都全线联游，含4大三国文化景区，5天内有效",
      price: 698,
      originalPrice: 980,
      totalStock: 300,
      soldCount: 156,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(20, "day").toDate(),
      saleEndDate: dayjs().add(25, "day").toDate(),
      travelDate: dayjs().add(10, "day").toDate(),
      maxRebookCount: 2,
      refundRuleType: "PARTIAL_REFUND",
      refundRuleDesc: "出发前5天全额退，2-5天扣15%，出发后已核销部分不退",
      features: JSON.stringify(["5天有效", "4大景区", "三国文化", "赠讲解器"]),
      scenicItems: {
        create: [
          { scenicSpotId: scenicSpots2[0].id, quantity: 1 },
          { scenicSpotId: scenicSpots2[2].id, quantity: 1 },
          { scenicSpotId: scenicSpots2[3].id, quantity: 1 },
          { scenicSpotId: scenicSpots2[5].id, quantity: 1 },
        ],
      },
    },
  });
  console.log("创建产品6:", product6.name);

  const product7 = await prisma.product.create({
    data: {
      routeId: route2.id,
      name: "成都熊猫基地套票",
      code: "XC-SCENIC-001",
      type: "SCENIC_PACKAGE",
      description: "西安至成都往返高铁票 + 大熊猫基地门票，亲子游首选",
      price: 758,
      originalPrice: 920,
      totalStock: 400,
      soldCount: 278,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(30, "day").toDate(),
      saleEndDate: dayjs().add(15, "day").toDate(),
      travelDate: dayjs().add(8, "day").toDate(),
      refundRuleType: "FULL_REFUND",
      refundRuleDesc: "出发前48小时可全额退票",
      features: JSON.stringify([
        "高铁往返",
        "熊猫基地",
        "亲子首选",
        "周末专享",
      ]),
      scenicItems: {
        create: [{ scenicSpotId: scenicSpots2[6].id, quantity: 1 }],
      },
    },
  });
  console.log("创建产品7:", product7.name);

  const product8 = await prisma.product.create({
    data: {
      routeId: route2.id,
      name: "川剧美食主题车厢体验",
      code: "XC-THEME-001",
      type: "THEME_EXPERIENCE",
      description: "川剧变脸表演 + 川味美食宴 + 茶艺体验，沉浸式巴蜀文化之旅",
      price: 398,
      originalPrice: 520,
      totalStock: 80,
      soldCount: 42,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(8, "day").toDate(),
      saleEndDate: dayjs().add(50, "day").toDate(),
      travelDate: dayjs().add(25, "day").toDate(),
      refundRuleType: "PARTIAL_REFUND",
      refundRuleDesc: "体验前3天可退50%，不足3天不予退票",
      features: JSON.stringify([
        "川剧变脸",
        "川味美食",
        "茶艺体验",
        "主题车厢",
      ]),
      serviceItems: {
        create: [
          { carriageServiceId: services2[0].id, quantity: 1 },
          { carriageServiceId: services2[2].id, quantity: 1 },
        ],
      },
      souvenirItems: {
        create: [{ souvenirId: souvenirs2[2].id, quantity: 1 }],
      },
    },
  });
  console.log("创建产品8:", product8.name);

  const product9 = await prisma.product.create({
    data: {
      routeId: route2.id,
      name: "西安兵马俑一日游套票",
      code: "XC-SCENIC-002",
      type: "SCENIC_PACKAGE",
      description: "成都至西安单程高铁 + 兵马俑门票 + 专业讲解",
      price: 520,
      originalPrice: 650,
      totalStock: 200,
      soldCount: 5,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(3, "day").toDate(),
      saleEndDate: dayjs().add(60, "day").toDate(),
      travelDate: dayjs().add(30, "day").toDate(),
      refundRuleType: "FULL_REFUND",
      refundRuleDesc: "出发前24小时可全额退票",
      features: JSON.stringify(["单程高铁", "兵马俑", "专业讲解", "新品特惠"]),
      scenicItems: {
        create: [{ scenicSpotId: scenicSpots2[0].id, quantity: 1 }],
      },
    },
  });
  console.log("创建产品9:", product9.name);

  const route3 = await prisma.route.create({
    data: {
      name: "沪昆高铁·云南风光专线",
      code: "KYGX-001",
      description: "昆明至大理丽江，七彩云南，风花雪月",
      departureCity: "昆明",
      arrivalCity: "丽江",
      distance: 500,
      durationHours: 3.5,
      status: "active",
      stations: {
        create: [
          {
            name: "昆明南站",
            code: "KOM",
            sequence: 1,
            departureTime: "08:30",
            stayMinutes: 5,
          },
          {
            name: "楚雄站",
            code: "CXM",
            sequence: 2,
            arrivalTime: "09:45",
            departureTime: "09:48",
            stayMinutes: 3,
          },
          {
            name: "大理站",
            code: "DKM",
            sequence: 3,
            arrivalTime: "10:50",
            departureTime: "10:55",
            stayMinutes: 5,
          },
          {
            name: "鹤庆站",
            code: "HQM",
            sequence: 4,
            arrivalTime: "11:45",
            departureTime: "11:47",
            stayMinutes: 2,
          },
          {
            name: "丽江站",
            code: "LHM",
            sequence: 5,
            arrivalTime: "12:15",
            stayMinutes: 10,
          },
        ],
      },
    },
  });
  console.log("创建专线3:", route3.name);

  const stations3 = await prisma.station.findMany({
    where: { routeId: route3.id },
    orderBy: { sequence: "asc" },
  });

  const scenic3 = await prisma.scenicSpot.createMany({
    data: [
      {
        routeId: route3.id,
        stationId: stations3[0].id,
        name: "滇池",
        description: "高原明珠，昆明的眼睛",
        ticketPrice: 0,
        level: "4A",
        address: "云南省昆明市西山区",
      },
      {
        routeId: route3.id,
        stationId: stations3[0].id,
        name: "石林风景区",
        description: "天下第一奇观，阿诗玛的故乡",
        ticketPrice: 130,
        level: "5A",
        address: "云南省昆明市石林彝族自治县",
      },
      {
        routeId: route3.id,
        stationId: stations3[2].id,
        name: "洱海",
        description: "风花雪月，苍山洱海",
        ticketPrice: 0,
        level: "5A",
        address: "云南省大理白族自治州大理市",
      },
      {
        routeId: route3.id,
        stationId: stations3[2].id,
        name: "大理古城",
        description: "文献名邦，南诏古都",
        ticketPrice: 0,
        level: "4A",
        address: "云南省大理白族自治州大理市",
      },
      {
        routeId: route3.id,
        stationId: stations3[2].id,
        name: "崇圣寺三塔",
        description: "大理标志，千年佛塔",
        ticketPrice: 75,
        level: "5A",
        address: "云南省大理白族自治州大理市",
      },
      {
        routeId: route3.id,
        stationId: stations3[4].id,
        name: "丽江古城",
        description: "世界文化遗产，东巴文化发祥地",
        ticketPrice: 0,
        level: "5A",
        address: "云南省丽江市古城区",
      },
      {
        routeId: route3.id,
        stationId: stations3[4].id,
        name: "玉龙雪山",
        description: "纳西神山，冰川美景",
        ticketPrice: 100,
        level: "5A",
        address: "云南省丽江市玉龙纳西族自治县",
      },
    ],
  });
  console.log("创建景区:", scenic3.count, "个");

  const service3 = await prisma.carriageService.createMany({
    data: [
      {
        routeId: route3.id,
        name: "云南过桥米线",
        description: "正宗蒙自过桥米线，鲜香味美",
        price: 68,
        category: "餐食",
      },
      {
        routeId: route3.id,
        name: "白族三道茶",
        description: "一苦二甜三回味，白族待客礼",
        price: 48,
        category: "体验",
      },
      {
        routeId: route3.id,
        name: "纳西古乐欣赏",
        description: "音乐活化石，纳西古乐表演",
        price: 98,
        category: "体验",
      },
      {
        routeId: route3.id,
        name: "傣族风味餐",
        description: "菠萝饭、香茅草烤鱼等傣味",
        price: 78,
        category: "餐食",
      },
    ],
  });
  console.log("创建车厢服务:", service3.count, "个");

  const souvenir3 = await prisma.souvenir.createMany({
    data: [
      {
        routeId: route3.id,
        name: "普洱茶礼盒",
        description: "云南特产，陈年普洱",
        price: 168,
        stock: 300,
      },
      {
        routeId: route3.id,
        name: "银饰小挂件",
        description: "大理银器，手工制作",
        price: 58,
        stock: 500,
      },
      {
        routeId: route3.id,
        name: "东巴纸笔记本",
        description: "东巴文化，传统造纸工艺",
        price: 45,
        stock: 400,
      },
      {
        routeId: route3.id,
        name: "鲜花饼礼盒",
        description: "云南鲜花饼，玫瑰口味",
        price: 58,
        stock: 600,
      },
      {
        routeId: route3.id,
        name: "扎染方巾",
        description: "白族扎染，蓝白之美",
        price: 88,
        stock: 200,
      },
    ],
  });
  console.log("创建文创:", souvenir3.count, "个");

  const scenicSpots3 = await prisma.scenicSpot.findMany({
    where: { routeId: route3.id },
  });
  const services3 = await prisma.carriageService.findMany({
    where: { routeId: route3.id },
  });
  const souvenirs3 = await prisma.souvenir.findMany({
    where: { routeId: route3.id },
  });

  const product10 = await prisma.product.create({
    data: {
      routeId: route3.id,
      name: "昆大丽·风花雪月联游票",
      code: "KY-MULTI-001",
      type: "MULTI_STOP_PASS",
      groupCode: "KY-FHXY-MULTI",
      description: "昆明-大理-丽江全线联游，含5大核心景区，7天内有效，滇西经典",
      price: 888,
      originalPrice: 1280,
      totalStock: 400,
      soldCount: 312,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(45, "day").toDate(),
      saleEndDate: dayjs().add(35, "day").toDate(),
      travelDate: dayjs().add(12, "day").toDate(),
      maxRebookCount: 2,
      refundRuleType: "PARTIAL_REFUND",
      refundRuleDesc: "出发前7天全额退，3-7天扣20%，1-3天扣40%，已核销景区不退",
      features: JSON.stringify([
        "7天有效",
        "5大5A景区",
        "昆大丽经典",
        "赠旅游地图",
      ]),
      scenicItems: {
        create: [
          { scenicSpotId: scenicSpots3[1].id, quantity: 1 },
          { scenicSpotId: scenicSpots3[2].id, quantity: 1 },
          { scenicSpotId: scenicSpots3[4].id, quantity: 1 },
          { scenicSpotId: scenicSpots3[5].id, quantity: 1 },
          { scenicSpotId: scenicSpots3[6].id, quantity: 1 },
        ],
      },
    },
  });
  console.log("创建产品10:", product10.name);

  const product11 = await prisma.product.create({
    data: {
      routeId: route3.id,
      name: "丽江古城玉龙雪山套票",
      code: "KY-SCENIC-001",
      type: "SCENIC_PACKAGE",
      description: "昆明至丽江往返高铁票 + 玉龙雪山门票 + 古城维护费，浪漫之旅",
      price: 699,
      originalPrice: 880,
      totalStock: 500,
      soldCount: 389,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(60, "day").toDate(),
      saleEndDate: dayjs().add(5, "day").toDate(),
      travelDate: dayjs().add(3, "day").toDate(),
      refundRuleType: "FULL_REFUND",
      refundRuleDesc: "出发前24小时可全额退票",
      features: JSON.stringify([
        "高铁往返",
        "玉龙雪山",
        "丽江古城",
        "热销爆款",
      ]),
      scenicItems: {
        create: [{ scenicSpotId: scenicSpots3[6].id, quantity: 1 }],
      },
    },
  });
  console.log("创建产品11:", product11.name);

  const product12 = await prisma.product.create({
    data: {
      routeId: route3.id,
      name: "云南民族文化主题车厢",
      code: "KY-THEME-001",
      type: "THEME_EXPERIENCE",
      description:
        "26个民族风情展示，纳西古乐表演，白族三道茶，云南特色餐食，赠精美伴手礼",
      price: 458,
      originalPrice: 598,
      totalStock: 60,
      soldCount: 58,
      status: "SOLD_OUT",
      saleStartDate: dayjs().subtract(25, "day").toDate(),
      saleEndDate: dayjs().add(40, "day").toDate(),
      travelDate: dayjs().add(18, "day").toDate(),
      refundRuleType: "NO_REFUND",
      refundRuleDesc: "主题体验票一经售出不予退票",
      features: JSON.stringify([
        "民族风情",
        "古乐表演",
        "三道茶体验",
        "已售罄",
      ]),
      serviceItems: {
        create: [
          { carriageServiceId: services3[1].id, quantity: 1 },
          { carriageServiceId: services3[2].id, quantity: 1 },
          { carriageServiceId: services3[3].id, quantity: 1 },
        ],
      },
      souvenirItems: {
        create: [
          { souvenirId: souvenirs3[1].id, quantity: 1 },
          { souvenirId: souvenirs3[3].id, quantity: 1 },
        ],
      },
    },
  });
  console.log("创建产品12:", product12.name);

  const product13 = await prisma.product.create({
    data: {
      routeId: route3.id,
      name: "大理洱海双廊一日游",
      code: "KY-SCENIC-002",
      type: "SCENIC_PACKAGE",
      description: "昆明至大理往返高铁票 + 洱海游船票 + 喜洲古镇游览",
      price: 458,
      originalPrice: 580,
      totalStock: 250,
      soldCount: 8,
      status: "ON_SALE",
      saleStartDate: dayjs().subtract(2, "day").toDate(),
      saleEndDate: dayjs().add(90, "day").toDate(),
      travelDate: dayjs().add(60, "day").toDate(),
      refundRuleType: "PARTIAL_REFUND",
      refundRuleDesc: "出发前3天全额退，1-3天扣20%",
      features: JSON.stringify([
        "高铁往返",
        "洱海游船",
        "喜洲古镇",
        "新品上架",
      ]),
      scenicItems: {
        create: [{ scenicSpotId: scenicSpots3[2].id, quantity: 1 }],
      },
    },
  });
  console.log("创建产品13:", product13.name);

  console.log("\n=== 播种完成 ===");
  console.log("专线:", 3, "条");
  console.log("产品:", 14, "款");
  console.log(
    "类型分布: MULTI_STOP_PASS(4), SCENIC_PACKAGE(6), THEME_EXPERIENCE(3)",
  );
  console.log("状态分布: ON_SALE(11), OFF_SALE(1), SOLD_OUT(1)");
  console.log(
    "支持改签的产品组: HH-MULTI-ALL(杭黄全程联游), HH-QDH-PKG(千岛湖套票), HH-HS-HC-PKG(黄山宏村套票), XC-SG-MULTI(西成三国联游), KY-FHXY-MULTI(昆大丽风花雪月)",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
