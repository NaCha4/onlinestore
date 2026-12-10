'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { db, tx, hashPin, checkPin, UPLOAD_DIR } from './db';
import { commissionRate, getFarmerByPhone, getOrder } from './data';
import { clearSession, requireAdmin, requireFarmer, setFlash, setSession } from './session';
import { GRADES, FRUITS, phoneDigits } from './format';
import { requestPayment, refundPayment } from './payment';

const str = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? '').trim().slice(0, max);
const int = (fd: FormData, k: string) => {
  const n = Number(String(fd.get(k) ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};
const back = (path: string, error: string): never => redirect(`${path}${path.includes('?') ? '&' : '?'}error=${encodeURIComponent(error)}`);

/* ───────── 소비자: 주문 ───────── */

export async function placeOrder(fd: FormData) {
  const name = str(fd, 'name', 30);
  const phone = phoneDigits(str(fd, 'phone', 20));
  const zip = str(fd, 'zip', 10);
  const address = str(fd, 'address', 200);
  const address2 = str(fd, 'address2', 100);
  const memo = str(fd, 'memo', 200);
  if (!name || !address) back('/checkout', '받는 분 이름과 주소를 입력해 주세요.');
  if (!/^01\d{8,9}$/.test(phone)) back('/checkout', '휴대전화 번호를 확인해 주세요.');
  if (fd.get('agree') !== 'on') back('/checkout', '주문 내용 확인과 개인정보 제공에 동의해 주세요.');

  let cart: { optionId: number; qty: number }[] = [];
  try {
    cart = JSON.parse(String(fd.get('items') ?? '[]'));
  } catch { /* 아래에서 빈 장바구니로 처리 */ }
  cart = (Array.isArray(cart) ? cart : [])
    .map((c) => ({ optionId: Number(c.optionId), qty: Math.trunc(Number(c.qty)) }))
    .filter((c) => Number.isInteger(c.optionId) && c.qty >= 1 && c.qty <= 50)
    // 같은 구성이 두 번 들어오면 처음 것만 쓴다.
    .filter((c, i, arr) => arr.findIndex((x) => x.optionId === c.optionId) === i);
  if (cart.length === 0) back('/cart', '장바구니가 비어 있습니다.');

  // 가격·재고·배송비는 화면에서 받은 값을 믿지 않고 저장된 값으로 다시 계산한다.
  const rate = commissionRate();
  const find = db().prepare(`SELECT o.id AS option_id, o.label, o.price, o.stock, p.id AS product_id, p.title, p.status, p.shipping_fee, p.farmer_id
    FROM product_options o JOIN products p ON p.id = o.product_id WHERE o.id = ?`);
  type Line = { option_id: number; label: string; price: number; stock: number; product_id: number; title: string; status: string; shipping_fee: number; farmer_id: number; qty: number };
  const lines: Line[] = [];
  for (const c of cart) {
    const row = find.get(c.optionId) as unknown as Omit<Line, 'qty'> | undefined;
    if (!row || row.status !== '판매중') back('/cart', '판매가 끝난 상품이 있습니다. 장바구니를 확인해 주세요.');
    if (row!.stock < c.qty) back('/cart', `"${row!.title} ${row!.label}" 재고가 ${row!.stock}개 남았습니다.`);
    lines.push({ ...row!, qty: c.qty });
  }

  const byFarmer = new Map<number, Line[]>();
  for (const l of lines) byFarmer.set(l.farmer_id, [...(byFarmer.get(l.farmer_id) ?? []), l]);
  const groups = [...byFarmer.entries()].map(([farmerId, ls]) => ({
    farmerId, lines: ls,
    itemsTotal: ls.reduce((a, l) => a + l.price * l.qty, 0),
    // 한 농부에게서 여러 상품을 사면 배송비는 가장 비싼 것 한 번만 받는다.
    shippingFee: Math.max(...ls.map((l) => l.shipping_fee)),
  }));
  const itemsTotal = groups.reduce((a, g) => a + g.itemsTotal, 0);
  const shippingTotal = groups.reduce((a, g) => a + g.shippingFee, 0);

  const d = new Date();
  const orderNo = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${randomInt(100000, 1000000)}`;
  const viewKey = randomBytes(12).toString('hex');
  tx((t) => {
    const orderId = Number(t.prepare(`INSERT INTO orders (order_no, view_key, buyer_name, buyer_phone, zip, address, address2, memo, items_total, shipping_total, total)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(orderNo, viewKey, name, phone, zip, address, address2, memo, itemsTotal, shippingTotal, itemsTotal + shippingTotal).lastInsertRowid);
    const insS = t.prepare('INSERT INTO shipments (order_id, farmer_id, items_total, shipping_fee, commission_rate) VALUES (?,?,?,?,?)');
    const insI = t.prepare('INSERT INTO order_items (shipment_id, product_id, option_id, title, option_label, price, qty) VALUES (?,?,?,?,?,?,?)');
    for (const g of groups) {
      const sid = Number(insS.run(orderId, g.farmerId, g.itemsTotal, g.shippingFee, rate).lastInsertRowid);
      for (const l of g.lines) insI.run(sid, l.product_id, l.option_id, l.title, l.label, l.price, l.qty);
    }
  });
  redirect(`/pay/${orderNo}?k=${viewKey}`);
}

function ownedOrder(fd: FormData) {
  const order = getOrder(str(fd, 'orderNo', 20));
  const key = str(fd, 'k', 40);
  if (!order || order.view_key.length !== key.length || !timingSafeEqual(Buffer.from(order.view_key), Buffer.from(key))) redirect('/orders');
  return order;
}

export async function payOrder(fd: FormData) {
  const order = ownedOrder(fd);
  const url = `/orders/${order.order_no}?k=${order.view_key}`;
  if (order.status !== '결제대기') redirect(url);

  const result = await requestPayment({ orderNo: order.order_no, amount: order.total, buyerName: order.buyer_name });
  if (!result.ok) back(`/pay/${order.order_no}?k=${order.view_key}`, result.message);

  let soldOut = '';
  try {
    tx((t) => {
      const items = t.prepare(`SELECT i.option_id, i.qty, i.title FROM order_items i JOIN shipments s ON s.id = i.shipment_id WHERE s.order_id = ?`).all(order.id) as unknown as { option_id: number; qty: number; title: string }[];
      const take = t.prepare('UPDATE product_options SET stock = stock - ? WHERE id = ? AND stock >= ?');
      for (const i of items) {
        if (take.run(i.qty, i.option_id, i.qty).changes === 0) { soldOut = i.title; throw new Error('재고 부족'); }
      }
      t.prepare("UPDATE orders SET status = '결제완료', paid_at = datetime('now') WHERE id = ?").run(order.id);
      t.prepare("UPDATE shipments SET status = '결제완료' WHERE order_id = ?").run(order.id);
    });
  } catch (e) {
    if (!soldOut) throw e;
  }
  if (soldOut) {
    await refundPayment({ orderNo: order.order_no, amount: order.total });
    back('/cart', `결제하는 사이에 "${soldOut}" 재고가 떨어져 결제를 취소했습니다.`);
  }
  redirect(`${url}&paid=1`);
}

/** 농부가 발송하기 전까지는 소비자가 직접 취소할 수 있다. */
export async function cancelOrder(fd: FormData) {
  const order = ownedOrder(fd);
  const url = `/orders/${order.order_no}?k=${order.view_key}`;
  const shipped = db().prepare("SELECT COUNT(*) AS n FROM shipments WHERE order_id = ? AND status NOT IN ('결제대기', '결제완료')").get(order.id) as { n: number };
  if (order.status === '취소' || shipped.n > 0) back(url, '이미 발송된 주문은 취소할 수 없습니다. 농부에게 연락해 주세요.');
  if (order.status === '결제완료') await refundPayment({ orderNo: order.order_no, amount: order.total });
  tx((t) => {
    if (order.status === '결제완료') {
      t.prepare(`UPDATE product_options SET stock = stock + (SELECT i.qty FROM order_items i JOIN shipments s ON s.id = i.shipment_id
        WHERE s.order_id = ? AND i.option_id = product_options.id)
        WHERE id IN (SELECT i.option_id FROM order_items i JOIN shipments s ON s.id = i.shipment_id WHERE s.order_id = ?)`).run(order.id, order.id);
    }
    t.prepare("UPDATE orders SET status = '취소' WHERE id = ?").run(order.id);
    t.prepare("UPDATE shipments SET status = '취소' WHERE order_id = ?").run(order.id);
  });
  redirect(url);
}

export async function lookupOrder(fd: FormData) {
  const order = getOrder(str(fd, 'orderNo', 20));
  const phone = phoneDigits(str(fd, 'phone', 20));
  if (!order || order.buyer_phone !== phone) back('/orders', '주문번호와 휴대전화 번호가 맞는 주문을 찾지 못했습니다.');
  redirect(`/orders/${order!.order_no}?k=${order!.view_key}`);
}

export async function confirmReceipt(fd: FormData) {
  const order = ownedOrder(fd);
  db().prepare("UPDATE shipments SET status = '구매확정', confirmed_at = datetime('now') WHERE id = ? AND order_id = ? AND status = '배송중'")
    .run(int(fd, 'shipmentId'), order.id);
  redirect(`/orders/${order.order_no}?k=${order.view_key}`);
}

export async function writeReview(fd: FormData) {
  const order = ownedOrder(fd);
  const url = `/orders/${order.order_no}?k=${order.view_key}`;
  const rating = int(fd, 'rating');
  const body = str(fd, 'body', 1000);
  if (!(rating >= 1 && rating <= 5) || body.length < 5) back(url, '별점을 고르고 후기를 다섯 글자 이상 적어 주세요.');
  const item = db().prepare(`SELECT i.id, i.product_id, s.farmer_id FROM order_items i JOIN shipments s ON s.id = i.shipment_id
    WHERE i.id = ? AND s.order_id = ? AND s.status = '구매확정'`).get(int(fd, 'itemId'), order.id) as { id: number; product_id: number; farmer_id: number } | undefined;
  if (!item) back(url, '받은 상품에만 후기를 쓸 수 있습니다.');
  // 이름은 가운데를 가려서 보여 준다.
  const author = order.buyer_name.length <= 1 ? '*' : `${order.buyer_name[0]}${'*'.repeat(order.buyer_name.length - 1)}`;
  db().prepare('INSERT OR IGNORE INTO reviews (product_id, farmer_id, order_item_id, author, rating, body) VALUES (?,?,?,?,?,?)')
    .run(item!.product_id, item!.farmer_id, item!.id, author, rating, body);
  revalidatePath('/');
  redirect(url);
}

/* ───────── 입점 신청 ───────── */

export async function applyJoin(fd: FormData) {
  const farm = str(fd, 'farm_name', 40), owner = str(fd, 'owner', 30), phone = phoneDigits(str(fd, 'phone', 20));
  const sido = str(fd, 'sido', 20), sigungu = str(fd, 'sigungu', 20), fruits = str(fd, 'fruits', 100), message = str(fd, 'message', 1000);
  if (!farm || !owner || !sido || !sigungu || !fruits) back('/join', '농장 이름, 대표자, 지역, 기르는 과일을 모두 적어 주세요.');
  if (!/^0\d{8,10}$/.test(phone)) back('/join', '전화번호를 확인해 주세요.');
  if (fd.get('grower') !== 'on') back('/join', '직접 기른 과일만 팔 수 있습니다. 확인란에 표시해 주세요.');
  db().prepare('INSERT INTO applications (farm_name, owner, phone, sido, sigungu, fruits, message) VALUES (?,?,?,?,?,?,?)')
    .run(farm, owner, phone, sido, sigungu, fruits, message);
  redirect('/join?done=1');
}

/* ───────── 농부 ───────── */

export async function farmerLogin(fd: FormData) {
  const farmer = getFarmerByPhone(phoneDigits(str(fd, 'phone', 20)));
  if (!farmer || !checkPin(str(fd, 'pin', 12), farmer.pin_hash)) back('/farmer/login', '전화번호 또는 인증번호가 맞지 않습니다.');
  await setSession('farmer', farmer!.id);
  redirect('/farmer');
}

export async function logout() {
  await clearSession();
  redirect('/');
}

export async function shipOrder(fd: FormData) {
  const farmer = await requireFarmer();
  const carrier = str(fd, 'carrier', 20), tracking = str(fd, 'tracking_no', 30).replace(/[^0-9-]/g, '');
  if (!carrier || tracking.length < 8) back('/farmer', '택배사와 운송장 번호를 확인해 주세요.');
  db().prepare("UPDATE shipments SET status = '배송중', carrier = ?, tracking_no = ?, shipped_at = datetime('now') WHERE id = ? AND farmer_id = ? AND status = '결제완료'")
    .run(carrier, tracking, int(fd, 'shipmentId'), farmer.id);
  redirect('/farmer');
}

export async function updateOption(fd: FormData) {
  const farmer = await requireFarmer();
  const price = int(fd, 'price'), stock = int(fd, 'stock');
  if (!(price >= 1000 && price <= 2_000_000) || !(stock >= 0 && stock <= 9999)) back('/farmer/products', '가격은 1,000원 이상, 재고는 0 이상으로 적어 주세요.');
  db().prepare(`UPDATE product_options SET price = ?, stock = ? WHERE id = ?
    AND product_id IN (SELECT id FROM products WHERE farmer_id = ?)`).run(price, stock, int(fd, 'optionId'), farmer.id);
  revalidatePath('/');
  redirect('/farmer/products');
}

export async function setProductStatus(fd: FormData) {
  const farmer = await requireFarmer();
  const status = str(fd, 'status', 10);
  if (!['판매중', '품절', '숨김'].includes(status)) redirect('/farmer/products');
  db().prepare('UPDATE products SET status = ? WHERE id = ? AND farmer_id = ?').run(status, int(fd, 'productId'), farmer.id);
  revalidatePath('/');
  redirect('/farmer/products');
}

const PHOTO_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function createProduct(fd: FormData) {
  const farmer = await requireFarmer();
  const path = '/farmer/products/new';
  const fruit = str(fd, 'fruit', 30), title = str(fd, 'title', 60), grade = str(fd, 'grade', 10);
  if (!FRUITS[fruit] || !title || !(GRADES as readonly string[]).includes(grade)) back(path, '과일 종류, 상품 이름, 등급을 확인해 주세요.');
  const shipMin = int(fd, 'ship_days_min'), shipMax = int(fd, 'ship_days_max'), fee = int(fd, 'shipping_fee');
  if (!(shipMin >= 0 && shipMax >= shipMin && shipMax <= 30)) back(path, '발송까지 걸리는 날짜를 확인해 주세요.');
  if (!(fee >= 0 && fee <= 20000)) back(path, '배송비는 0원에서 20,000원 사이로 적어 주세요.');
  const month = (k: string) => { const m = int(fd, k); return m >= 1 && m <= 12 ? m : null; };

  const options: [string, number, number][] = [];
  for (const i of [1, 2, 3]) {
    const label = str(fd, `opt_label_${i}`, 40);
    if (!label) continue;
    const price = int(fd, `opt_price_${i}`), stock = int(fd, `opt_stock_${i}`);
    if (!(price >= 1000 && price <= 2_000_000) || !(stock >= 0 && stock <= 9999)) back(path, `${i}번째 구성의 가격과 재고를 확인해 주세요.`);
    options.push([label, price, stock]);
  }
  if (options.length === 0) back(path, '판매 구성을 하나 이상 적어 주세요. (예: 5kg, 36,000원, 30개)');

  let photo: string | null = null;
  const file = fd.get('photo');
  if (file instanceof File && file.size > 0) {
    const ext = PHOTO_TYPES[file.type];
    if (!ext) back(path, '사진은 JPG, PNG, WEBP 파일만 올릴 수 있습니다.');
    if (file.size > 5 * 1024 * 1024) back(path, '사진은 5MB 이하로 올려 주세요.');
    photo = `${randomBytes(12).toString('hex')}.${ext}`;
    await writeFile(join(/*turbopackIgnore: true*/ UPLOAD_DIR, photo), Buffer.from(await file.arrayBuffer()));
  }

  tx((t) => {
    const id = Number(t.prepare(`INSERT INTO products (farmer_id, fruit, title, variety, description, grade, brix, storage_tip, ship_days_min, ship_days_max, season_start, season_end, shipping_fee, photo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(farmer.id, fruit, title, str(fd, 'variety', 40), str(fd, 'description', 2000), grade, str(fd, 'brix', 30),
      str(fd, 'storage_tip', 300), shipMin, shipMax, month('season_start'), month('season_end'), fee, photo).lastInsertRowid);
    const ins = t.prepare('INSERT INTO product_options (product_id, label, price, stock) VALUES (?,?,?,?)');
    for (const o of options) ins.run(id, ...o);
  });
  revalidatePath('/');
  redirect('/farmer/products');
}

export async function replyReview(fd: FormData) {
  const farmer = await requireFarmer();
  db().prepare('UPDATE reviews SET reply = ? WHERE id = ? AND farmer_id = ?').run(str(fd, 'reply', 500) || null, int(fd, 'reviewId'), farmer.id);
  redirect('/farmer/reviews');
}

export async function updateProfile(fd: FormData) {
  const farmer = await requireFarmer();
  db().prepare('UPDATE farmers SET intro = ?, story = ?, cultivation = ? WHERE id = ?')
    .run(str(fd, 'intro', 100), str(fd, 'story', 2000), str(fd, 'cultivation', 30), farmer.id);
  revalidatePath('/');
  redirect('/farmer/profile?saved=1');
}

/* ───────── 운영자 ───────── */

export async function adminLogin(fd: FormData) {
  const expected = process.env.ADMIN_PASSWORD ?? '';
  const given = str(fd, 'password', 100);
  if (!expected) back('/admin/login', '.env.local에 ADMIN_PASSWORD가 설정되어 있지 않습니다.');
  const a = Buffer.from(given), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) back('/admin/login', '비밀번호가 맞지 않습니다.');
  await setSession('admin', 0);
  redirect('/admin');
}

export async function approveApplication(fd: FormData) {
  await requireAdmin();
  const app = db().prepare("SELECT * FROM applications WHERE id = ? AND status = '검토중'").get(int(fd, 'id')) as
    { id: number; farm_name: string; owner: string; phone: string; sido: string; sigungu: string } | undefined;
  if (!app) redirect('/admin');
  if (getFarmerByPhone(app!.phone)) back('/admin', '같은 전화번호로 이미 입점한 농가가 있습니다.');
  const pin = String(randomInt(0, 1000000)).padStart(6, '0');
  tx((t) => {
    t.prepare('INSERT INTO farmers (name, owner, sido, sigungu, phone, pin_hash) VALUES (?,?,?,?,?,?)')
      .run(app!.farm_name, app!.owner, app!.sido, app!.sigungu, app!.phone, hashPin(pin));
    t.prepare("UPDATE applications SET status = '승인' WHERE id = ?").run(app!.id);
  });
  await setFlash(`${app!.farm_name} 입점 승인. 농부 로그인 인증번호는 ${pin} 입니다. 이 번호는 다시 볼 수 없으니 지금 농부에게 전달하세요.`);
  revalidatePath('/');
  redirect('/admin');
}

export async function rejectApplication(fd: FormData) {
  await requireAdmin();
  db().prepare("UPDATE applications SET status = '반려' WHERE id = ? AND status = '검토중'").run(int(fd, 'id'));
  redirect('/admin');
}

export async function markSettled(fd: FormData) {
  await requireAdmin();
  db().prepare("UPDATE shipments SET settled_at = datetime('now') WHERE farmer_id = ? AND status = '구매확정' AND settled_at IS NULL").run(int(fd, 'farmerId'));
  redirect('/admin');
}

export async function setCommission(fd: FormData) {
  await requireAdmin();
  const pct = Number(str(fd, 'percent', 6));
  if (!(pct >= 0 && pct <= 30)) back('/admin', '수수료율은 0%에서 30% 사이로 적어 주세요.');
  db().prepare("UPDATE settings SET value = ? WHERE key = 'commission_rate'").run(String(pct / 100));
  revalidatePath('/');
  redirect('/admin');
}

/** 예시 농가와 그 상품·후기를 지운다. 예시 농가에 들어온 주문이 있으면 지우지 않는다. */
export async function deleteDemoData() {
  await requireAdmin();
  const used = db().prepare('SELECT COUNT(*) AS n FROM shipments WHERE farmer_id IN (SELECT id FROM farmers WHERE is_demo = 1)').get() as { n: number };
  if (used.n > 0) back('/admin', '예시 농가에 들어온 주문이 있어 지우지 않았습니다. storage 폴더를 지우고 다시 시작하면 처음 상태로 돌아갑니다.');
  db().prepare('DELETE FROM farmers WHERE is_demo = 1').run();
  revalidatePath('/');
  redirect('/admin');
}

export async function clearFlash() {
  (await cookies()).delete({ name: 'fd_flash', path: '/admin' });
  redirect('/admin');
}
