// 로컬 개발용 저장소. Node 내장 SQLite를 쓴다 (설치할 것 없음).
// 운영에 올릴 때는 이 파일과 data.ts만 PostgreSQL(Supabase 등)용으로 바꾸면 된다.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const STORAGE_DIR = join(process.cwd(), 'storage');
export const UPLOAD_DIR = join(STORAGE_DIR, 'uploads');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS farmers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  owner TEXT NOT NULL,
  sido TEXT NOT NULL,
  sigungu TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  pin_hash TEXT NOT NULL,
  intro TEXT NOT NULL DEFAULT '',
  story TEXT NOT NULL DEFAULT '',
  since_year INTEGER,
  cultivation TEXT NOT NULL DEFAULT '',
  main_fruit TEXT NOT NULL DEFAULT 'other',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  fruit TEXT NOT NULL,
  title TEXT NOT NULL,
  variety TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT '가정용',
  brix TEXT NOT NULL DEFAULT '',
  storage_tip TEXT NOT NULL DEFAULT '',
  ship_days_min INTEGER NOT NULL DEFAULT 1,
  ship_days_max INTEGER NOT NULL DEFAULT 3,
  season_start INTEGER,
  season_end INTEGER,
  shipping_fee INTEGER NOT NULL DEFAULT 4000,
  photo TEXT,
  status TEXT NOT NULL DEFAULT '판매중',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  price INTEGER NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL UNIQUE,
  view_key TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  zip TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  address2 TEXT NOT NULL DEFAULT '',
  memo TEXT NOT NULL DEFAULT '',
  items_total INTEGER NOT NULL,
  shipping_total INTEGER NOT NULL,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT '결제대기',
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 한 번의 결제가 농부별 발송 건으로 나뉜다. 농부는 자기 발송 건만 본다.
CREATE TABLE IF NOT EXISTS shipments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  farmer_id INTEGER NOT NULL REFERENCES farmers(id),
  items_total INTEGER NOT NULL,
  shipping_fee INTEGER NOT NULL,
  commission_rate REAL NOT NULL,
  status TEXT NOT NULL DEFAULT '결제대기',
  carrier TEXT,
  tracking_no TEXT,
  shipped_at TEXT,
  confirmed_at TEXT,
  settled_at TEXT
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shipment_id INTEGER NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL,
  option_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  option_label TEXT NOT NULL,
  price INTEGER NOT NULL,
  qty INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  farmer_id INTEGER NOT NULL,
  order_item_id INTEGER UNIQUE,
  author TEXT NOT NULL,
  rating INTEGER NOT NULL,
  body TEXT NOT NULL,
  reply TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  farm_name TEXT NOT NULL,
  owner TEXT NOT NULL,
  phone TEXT NOT NULL,
  sido TEXT NOT NULL,
  sigungu TEXT NOT NULL,
  fruits TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '검토중',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

export function hashPin(pin: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pin, salt, 32).toString('hex')}`;
}
export function checkPin(pin: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = scryptSync(pin, salt, 32);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** 화면 확인용 예시 데이터. 실제 농가가 아니다. 운영자 화면에서 한 번에 지울 수 있다. */
export const DEMO_PIN = '000000';
function seed(db: DatabaseSync) {
  const pin = hashPin(DEMO_PIN);
  const farmers: [string, string, string, string, string, string, string, number, string, string][] = [
    ['예시 사과밭', '김예시', '경상북도', '청송군', '01000000001', '해발 400m 비탈밭에서 3대째 사과를 기릅니다.',
      '낮과 밤의 기온 차가 큰 산자락이라 사과가 단단하고 달게 익습니다. 수확한 사과는 저온 창고에 두었다가 주문이 들어온 날 아침에 골라 담습니다. 반사필름을 깔지 않아 색은 고르지 않지만 맛은 자신 있습니다.',
      1988, '저농약', 'apple'],
    ['예시 감귤원', '고예시', '제주특별자치도', '서귀포시', '01000000002', '서귀포 남쪽 해안에서 노지 감귤과 한라봉을 기릅니다.',
      '다 익을 때까지 나무에 두었다가 주문을 받은 뒤에 땁니다. 왁스 코팅을 하지 않아 껍질이 조금 거칠고 크기가 섞여 있습니다. 대신 나무에서 익은 맛 그대로 보내 드립니다.',
      2003, '무농약', 'mandarin'],
    ['예시 딸기농장', '박예시', '충청남도', '논산시', '01000000003', '고설 재배 하우스 6동에서 설향과 킹스베리를 땁니다.',
      '딸기는 따고 하루가 지나면 맛이 달라집니다. 새벽에 딴 딸기를 그날 오후에 택배로 보내고, 무른 딸기가 섞이지 않도록 한 알씩 받침에 담습니다. 금요일과 토요일에는 발송하지 않습니다.',
      2015, 'GAP 인증', 'strawberry'],
    ['예시 배 과수원', '이예시', '전라남도', '나주시', '01000000004', '40년 된 배나무 300그루를 부부가 돌봅니다.',
      '봉지를 씌워 기른 신고배를 저온 저장해 겨울 내내 보냅니다. 배는 크기보다 무게가 맛을 좌우해서, 한 알씩 저울에 올려 고릅니다.',
      1984, '저농약', 'pear'],
    ['예시 키위농원', '정예시', '경상남도', '사천시', '01000000005', '골드키위와 그린키위를 함께 기르는 가족 농원입니다.',
      '키위는 단단한 상태로 보내 드립니다. 사과 한 알과 함께 봉지에 넣어 상온에 사나흘 두면 말랑하게 익습니다. 후숙 방법을 적은 종이를 상자에 넣어 드립니다.',
      2009, '무농약', 'kiwi'],
  ];
  const insF = db.prepare(`INSERT INTO farmers (name, owner, sido, sigungu, phone, pin_hash, intro, story, since_year, cultivation, main_fruit, is_demo)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`);
  const fid = farmers.map((f) => Number(insF.run(f[0], f[1], f[2], f[3], f[4], pin, f[5], f[6], f[7], f[8], f[9]).lastInsertRowid));

  type P = { f: number; fruit: string; title: string; variety: string; desc: string; grade: string; brix: string; tip: string; ship: [number, number]; season: [number, number]; fee: number; opts: [string, number, number][] };
  const products: P[] = [
    { f: 0, fruit: 'apple', title: '산자락 부사 가정용', variety: '부사(후지)', desc: '껍질에 흠이 조금 있거나 색이 고르지 않은 사과입니다. 맛은 선물용과 같습니다.', grade: '가정용', brix: '14브릭스 이상', tip: '비닐에 넣어 냉장고 채소 칸에 두면 한 달 이상 갑니다.', ship: [1, 2], season: [10, 3], fee: 4000, opts: [['3kg (9~12과)', 24000, 40], ['5kg (15~20과)', 36000, 30], ['10kg (30~40과)', 62000, 12]] },
    { f: 0, fruit: 'apple', title: '선물용 부사 특대과', variety: '부사(후지)', desc: '한 알 350g이 넘는 큰 사과만 골라 선물 상자에 담습니다.', grade: '선물용', brix: '15브릭스 이상', tip: '받는 분께 냉장 보관을 알려 주세요.', ship: [1, 3], season: [11, 2], fee: 0, opts: [['5kg (12~14과)', 58000, 20]] },
    { f: 0, fruit: 'apple', title: '못난이 사과 주스·요리용', variety: '부사, 시나노골드 섞음', desc: '우박 자국이나 긁힌 자국이 있는 사과입니다. 깎아 먹거나 갈아 마시기 좋습니다.', grade: '못난이', brix: '13브릭스 이상', tip: '흠이 있는 자리부터 먼저 드세요.', ship: [1, 3], season: [10, 2], fee: 4000, opts: [['5kg', 19000, 25], ['10kg', 34000, 15]] },
    { f: 1, fruit: 'mandarin', title: '서귀포 노지 감귤', variety: '조생 온주', desc: '크기를 고르지 않고 딴 그대로 담습니다. 작은 귤이 더 답니다.', grade: '가정용', brix: '11브릭스 이상', tip: '상자를 열어 눌린 귤을 먼저 골라내고 서늘한 곳에 두세요.', ship: [2, 4], season: [11, 1], fee: 4000, opts: [['5kg', 17000, 60], ['10kg', 29000, 40]] },
    { f: 1, fruit: 'mandarin_hybrid', title: '하우스 한라봉', variety: '한라봉', desc: '1월 초부터 수확합니다. 지금 주문하면 수확 순서대로 보냅니다.', grade: '선물용', brix: '13브릭스 이상', tip: '받고 사흘쯤 두면 신맛이 빠집니다.', ship: [3, 10], season: [1, 3], fee: 0, opts: [['3kg (8~11과)', 39000, 30], ['5kg (14~18과)', 59000, 20]] },
    { f: 2, fruit: 'strawberry', title: '새벽에 딴 설향 딸기', variety: '설향', desc: '주문받은 다음 날 새벽에 따서 그날 보냅니다. 금·토요일은 발송하지 않습니다.', grade: '가정용', brix: '11브릭스 이상', tip: '씻지 않은 채로 냉장 보관하고 이틀 안에 드세요.', ship: [1, 3], season: [12, 4], fee: 4000, opts: [['500g x 2팩', 22000, 30], ['500g x 4팩', 41000, 15]] },
    { f: 2, fruit: 'strawberry', title: '킹스베리 선물 상자', variety: '킹스베리', desc: '한 알이 달걀만 한 큰 딸기를 받침에 한 알씩 담습니다.', grade: '선물용', brix: '10브릭스 이상', tip: '받는 날 바로 드시는 것이 가장 좋습니다.', ship: [1, 3], season: [12, 3], fee: 0, opts: [['12과', 38000, 10]] },
    { f: 3, fruit: 'pear', title: '나주 신고배 가정용', variety: '신고', desc: '껍질에 얼룩이 있는 배입니다. 속은 선물용과 같습니다.', grade: '가정용', brix: '12브릭스 이상', tip: '신문지에 한 알씩 싸서 냉장 보관하세요.', ship: [1, 2], season: [9, 3], fee: 4000, opts: [['5kg (7~9과)', 29000, 35], ['7.5kg (10~13과)', 41000, 20]] },
    { f: 4, fruit: 'kiwi', title: '사천 골드키위', variety: '골드', desc: '단단한 상태로 보냅니다. 후숙 방법을 적은 종이를 함께 넣습니다.', grade: '가정용', brix: '후숙 후 15브릭스 이상', tip: '사과와 함께 봉지에 넣어 상온에 3~4일 두세요.', ship: [1, 3], season: [11, 2], fee: 4000, opts: [['2kg (18~22과)', 26000, 40], ['4kg (36~44과)', 48000, 20]] },
    { f: 4, fruit: 'kiwi', title: '못난이 그린키위', variety: '헤이워드', desc: '모양이 납작하거나 크기가 작은 키위입니다.', grade: '못난이', brix: '후숙 후 13브릭스 이상', tip: '말랑해지면 냉장고로 옮기세요.', ship: [1, 3], season: [11, 3], fee: 4000, opts: [['3kg', 18000, 0]] },
  ];
  const insP = db.prepare(`INSERT INTO products (farmer_id, fruit, title, variety, description, grade, brix, storage_tip, ship_days_min, ship_days_max, season_start, season_end, shipping_fee)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insO = db.prepare('INSERT INTO product_options (product_id, label, price, stock) VALUES (?,?,?,?)');
  const pid = products.map((p) => {
    const id = Number(insP.run(fid[p.f], p.fruit, p.title, p.variety, p.desc, p.grade, p.brix, p.tip, p.ship[0], p.ship[1], p.season[0], p.season[1], p.fee).lastInsertRowid);
    for (const o of p.opts) insO.run(id, o[0], o[1], o[2]);
    return id;
  });

  const reviews: [number, string, number, string, string | null][] = [
    [0, '수원 김**', 5, '흠이 있다고 해서 걱정했는데 받아 보니 거의 티가 안 납니다. 아삭하고 답니다.', '맛있게 드셔 주셔서 고맙습니다. 올해는 가을볕이 좋아 당도가 잘 올랐습니다.'],
    [0, '부산 이**', 4, '크기가 조금씩 다르지만 맛은 고릅니다. 한 알이 멍들어 왔는데 사진을 보내니 바로 처리해 주셨어요.', null],
    [3, '서울 박**', 5, '작은 귤이 정말 답니다. 아이들이 하루에 열 개씩 먹어요.', '작은 귤을 알아봐 주셔서 반갑습니다.'],
    [5, '대전 최**', 5, '마트 딸기와 향부터 다릅니다. 받침에 담겨 와서 하나도 안 물렀어요.', null],
    [7, '인천 정**', 4, '물이 많고 시원합니다. 얼룩은 깎으면 안 보여요.', null],
    [8, '광주 한**', 5, '안내대로 사과랑 같이 뒀더니 사흘 만에 말랑해졌습니다. 신맛이 거의 없어요.', '후숙을 잘 해 주셨네요. 감사합니다.'],
  ];
  const insR = db.prepare('INSERT INTO reviews (product_id, farmer_id, author, rating, body, reply) VALUES (?,?,?,?,?,?)');
  for (const r of reviews) insR.run(pid[r[0]], fid[products[r[0]].f], r[1], r[2], r[3], r[4]);
}

declare global {
  // eslint-disable-next-line no-var
  var __fruitDb: DatabaseSync | undefined;
}

export function db(): DatabaseSync {
  if (globalThis.__fruitDb) return globalThis.__fruitDb;
  mkdirSync(UPLOAD_DIR, { recursive: true });
  const conn = new DatabaseSync(join(STORAGE_DIR, 'app.db'));
  conn.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  conn.exec(SCHEMA);
  const seeded = conn.prepare("SELECT value FROM settings WHERE key = 'seeded'").get();
  if (!seeded) {
    conn.exec('BEGIN');
    try {
      conn.prepare("INSERT INTO settings (key, value) VALUES ('seeded', '1'), ('commission_rate', '0.07')").run();
      seed(conn);
      conn.exec('COMMIT');
    } catch (e) {
      conn.exec('ROLLBACK');
      throw e;
    }
  }
  globalThis.__fruitDb = conn;
  return conn;
}

/** 여러 쓰기를 한 번에 묶는다. 중간에 실패하면 전부 되돌린다. */
export function tx<T>(fn: (d: DatabaseSync) => T): T {
  const d = db();
  d.exec('BEGIN IMMEDIATE');
  try {
    const out = fn(d);
    d.exec('COMMIT');
    return out;
  } catch (e) {
    d.exec('ROLLBACK');
    throw e;
  }
}
