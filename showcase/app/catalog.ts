// Static fixtures only. The Pages build never queries the main application's database.
export const fruit = {
  berry: "딸기",
  citrus: "감귤",
  apple: "사과",
  grape: "포도",
  mango: "망고",
  kiwi: "키위",
  pear: "배",
  cherry: "체리",
  gift: "선물세트",
} as const;
export type Category = keyof typeof fruit;
export const categories = Object.keys(fruit) as Category[];
export const menu = {
  home: "홈",
  all: "전체상품",
  best: "베스트",
  season: "제철과일",
  gift: "선물세트",
  farms: "농가 이야기",
};
export const pages = { ...menu, saved: "찜한 상품", orders: "주문 내역", search: "검색", ...fruit };
export type Page = keyof typeof pages;

export const slides = [
  {
    id: "berry",
    sign: "Season’s Pick",
    line: "겨울을 한 입,",
    title: "논산 설향 딸기",
    description: "아침에 수확해 보내는 달콤한 겨울의 맛",
  },
  {
    id: "citrus",
    sign: "From Jeju",
    line: "햇살을 머금은",
    title: "제주 노지 감귤",
    description: "손끝에 남는 상큼한 향과 짙은 단맛",
  },
  {
    id: "gift",
    sign: "Special Gift",
    line: "마음을 담은",
    title: "제철 과일 선물",
    description: "소중한 분께 전하는 네 가지 계절의 맛",
  },
];

export type Product = {
  id: string;
  category: Category;
  name: string;
  unit: string;
  region: string;
  farm: string;
  price: number;
  before: number;
  rating: string;
  count: number;
  note: string;
  tip: string;
  review: string;
  winter?: boolean;
};
export const products: Product[] = [
  {
    id: "berry",
    category: "berry",
    name: "논산 첫수확 설향 딸기",
    unit: "800g",
    region: "충남 논산",
    farm: "붉은아침 딸기밭",
    price: 23900,
    before: 32000,
    rating: "4.9",
    count: 328,
    winter: true,
    note: "한 입 베어 물면 부드러운 과육에서 맑은 단맛이 번져요. 잘 익은 설향을 아침에 골라 두 팩으로 나눠 담았어요.",
    tip: "씻지 않은 채 냉장 보관하고, 먹기 직전에 가볍게 헹궈 주세요.",
    review: "상자를 여는 순간 딸기 향이 났어요. 한 팩은 그냥 먹고 한 팩은 케이크 위에 올렸어요.",
  },
  {
    id: "citrus",
    category: "citrus",
    name: "제주 고당도 노지 감귤",
    unit: "3kg",
    region: "제주 서귀포",
    farm: "귤빛돌담 과수원",
    price: 16900,
    before: 22000,
    rating: "4.8",
    count: 286,
    winter: true,
    note: "서귀포 바닷바람을 맞으며 자란 작은 감귤이에요. 껍질이 얇아 쉽게 벗겨지고 알알이 새콤달콤한 과즙이 가득해요.",
    tip: "무른 귤을 골라낸 뒤 서늘하고 통풍이 잘되는 곳에 펼쳐 두세요.",
    review: "손에 쏙 들어오는 크기라 아이도 혼자 잘 까먹어요. 단맛 뒤에 살짝 오는 신맛이 딱 좋네요.",
  },
  {
    id: "grape",
    category: "grape",
    name: "김천 꿀송이 샤인머스캣",
    unit: "2kg",
    region: "경북 김천",
    farm: "청포도 언덕",
    price: 32900,
    before: 41000,
    rating: "4.9",
    count: 214,
    note: "은은한 망고 향과 탱글한 식감이 매력적인 청포도예요. 알이 굵고 고르게 익은 송이만 골라 담아요.",
    tip: "한 송이씩 종이에 감싸 냉장 보관하고 드실 만큼만 씻어 주세요.",
    review: "껍질째 톡톡 터지는 식감이 좋고 끝에 망고 향이 은은하게 나요.",
  },
  {
    id: "mango",
    category: "mango",
    name: "제주 완숙 애플망고",
    unit: "1kg",
    region: "제주 애월",
    farm: "애월 볕과수원",
    price: 49900,
    before: 59900,
    rating: "4.9",
    count: 189,
    note: "제주 햇살 아래 천천히 익혀 향이 짙어요. 씨를 따라 길게 자른 뒤 바둑판 모양으로 칼집을 내면 한입씩 즐기기 좋아요.",
    tip: "손으로 가볍게 눌러 살짝 부드러워질 때까지 실온에서 후숙해 주세요.",
    review: "이틀 후숙하니 향이 진해졌어요. 부드러워서 숟가락으로 바로 떠먹었어요.",
  },
  {
    id: "apple",
    category: "apple",
    name: "청송 산골 부사 사과",
    unit: "3kg",
    region: "경북 청송",
    farm: "사과별 산골농원",
    price: 26900,
    before: 34000,
    rating: "4.8",
    count: 172,
    winter: true,
    note: "일교차가 큰 산자락에서 붉게 익은 부사예요. 한 입에 아삭한 소리가 날 만큼 단단하고 과즙이 풍부해요.",
    tip: "다른 과일과 따로 한 알씩 감싸 냉장 보관하면 아삭함이 오래가요.",
    review: "아침마다 하나씩 깎아 먹기 좋은 크기예요. 마지막 사과까지 단단했어요.",
  },
  {
    id: "kiwi",
    category: "kiwi",
    name: "고흥 햇살 골드키위",
    unit: "1.5kg",
    region: "전남 고흥",
    farm: "금빛덩굴 농장",
    price: 21800,
    before: 26800,
    rating: "4.7",
    count: 105,
    winter: true,
    note: "보드라운 황금빛 속살에 산뜻한 단맛을 담았어요. 반으로 갈라 숟가락으로 떠먹거나 요거트에 곁들여 보세요.",
    tip: "후숙 후에는 냉장고에 옮기고 부드러운 것부터 먼저 드세요.",
    review: "조금씩 익혀 먹으니 딱 좋았어요. 샐러드에 넣어도 맛있네요.",
  },
  {
    id: "pear",
    category: "pear",
    name: "나주 아삭한 신고배",
    unit: "3kg",
    region: "전남 나주",
    farm: "하얀배꽃 뜰",
    price: 24900,
    before: 29900,
    rating: "4.8",
    count: 97,
    winter: true,
    note: "나주 평야의 포근한 흙에서 자랐어요. 시원한 과즙이 많고 입자도 고와서 식사 후 디저트로 잘 어울려요.",
    tip: "마르지 않게 한 알씩 종이에 감싸 냉장 보관해 주세요.",
    review: "수분이 정말 많아서 냉장고에 넣었다 먹으면 시원하고 좋아요.",
  },
  {
    id: "cherry",
    category: "cherry",
    name: "경주 달콤한 생체리",
    unit: "500g",
    region: "경북 경주",
    farm: "오후네 체리밭",
    price: 21900,
    before: 28000,
    rating: "4.8",
    count: 85,
    note: "짙은 루비빛이 돌 때까지 나무에서 익힌 체리예요. 단단한 껍질을 톡 깨물면 진한 과즙이 입안에 퍼져요.",
    tip: "물기가 없게 냉장 보관하고 꼭지는 먹기 직전에 떼어 주세요.",
    review: "탱글탱글하고 새콤해서 금방 한 팩을 다 먹었어요.",
  },
  {
    id: "season-box",
    category: "gift",
    name: "사계절 모둠 과일 선물세트",
    unit: "4종",
    region: "국내산",
    farm: "밭에서온 선물공방",
    price: 59900,
    before: 75000,
    rating: "5.0",
    count: 142,
    note: "설향 딸기와 샤인머스캣, 감귤과 사과를 한 상자에 담았어요. 각기 다른 색과 향을 함께 즐기는 네 가지 과일 구성이에요.",
    tip: "도착 후 딸기부터 먼저 드시고 사과는 따로 보관해 주세요.",
    review: "가족이 모이는 날 가져갔는데 다들 좋아하는 과일이 하나씩 있었어요.",
  },
  {
    id: "pair-box",
    category: "gift",
    name: "청송 사과와 나주 배 선물세트",
    unit: "12과",
    region: "경북·전남",
    farm: "밭에서온 선물공방",
    price: 64000,
    before: 80000,
    rating: "4.9",
    count: 116,
    note: "붉은 부사 사과 6과와 황금빛 신고배 6과를 한 알씩 감싸 담았어요. 정갈한 상자에 리본을 둘러 마무리해요.",
    tip: "사과와 배를 분리한 뒤 냉장 보관해 주세요.",
    review: "부모님이 하나씩 꺼내 드시기 좋다고 하셨어요. 포장도 깔끔했어요.",
  },
  {
    id: "shine-box",
    category: "gift",
    name: "애플망고와 샤인머스캣 선물세트",
    unit: "2종",
    region: "제주·경북",
    farm: "밭에서온 선물공방",
    price: 79900,
    before: 99000,
    rating: "4.9",
    count: 88,
    note: "진한 향의 애플망고와 싱그러운 샤인머스캣을 짝지었어요. 부드러운 과육과 탱탱한 식감을 번갈아 맛보세요.",
    tip: "포도는 바로 냉장하고 망고는 부드럽게 익혀 드세요.",
    review: "기념일에 함께 먹기 좋았어요. 특히 망고가 달고 부드러웠어요.",
  },
  {
    id: "berry-box",
    category: "gift",
    name: "논산 설향 딸기 선물세트",
    unit: "1kg",
    region: "충남 논산",
    farm: "붉은아침 딸기밭",
    price: 36900,
    before: 45000,
    rating: "4.9",
    count: 125,
    note: "붉게 물든 설향 중 모양과 크기가 고른 딸기만 골라요. 서로 닿아 무르지 않게 한 알씩 자리를 만들어 포장해요.",
    tip: "받으시는 날 바로 냉장 보관하고 가급적 빨리 드세요.",
    review: "딸기가 눌리지 않게 하나씩 들어 있어서 선물하기 참 좋았어요.",
  },
];
export const farms = [
  {
    id: "berry",
    title: "이슬이 마르기 전, 첫 딸기를 따요",
    story:
      "해가 뜨기 전부터 하우스의 창을 열어 공기를 바꿔요. 꼭지 아래까지 붉게 물든 설향을 골라 손끝으로 줄기를 끊습니다. 과육을 누르지 않도록 한 손에 한 알씩만 쥐어요.",
  },
  {
    id: "citrus",
    title: "돌담 너머로 불어오는 제주 바람",
    story:
      "돌담은 바닷바람을 막아 주고, 나무 사이로 들어온 햇빛은 감귤에 단맛을 더해요. 겨울이면 한 나무에서도 햇볕을 많이 받아 먼저 익은 귤부터 차례로 따요.",
  },
  {
    id: "apple",
    title: "산골의 서늘한 밤이 만든 아삭함",
    story:
      "사과 한 알에 빛이 고루 닿도록 가지와 잎을 정리해요. 해가 짧아지고 밤공기가 쌀쌀해질 때쯤이면 단단한 과육과 붉은 빛이 함께 무르익어요.",
  },
];
export const findProduct = (id: string) => products.find((p) => p.id === id)!;
export const image = (id: string) => (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/images/" + id + ".webp";
export const won = (price: number) => price.toLocaleString("ko-KR") + "원";
export const discount = (p: Product) => Math.round((1 - p.price / p.before) * 100);
export type Basket = Record<string, number>;
export const itemsFor = (basket: Basket) => products.filter((p) => basket[p.id] > 0);
export const sum = (basket: Basket) =>
  itemsFor(basket).reduce((total, p) => total + p.price * basket[p.id], 0);
export type Order = { number: string; items: Basket; date: string };
