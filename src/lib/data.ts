import { db } from './db';

export type Farmer = {
  id: number; name: string; owner: string; sido: string; sigungu: string; phone: string;
  intro: string; story: string; since_year: number | null; cultivation: string; main_fruit: string; is_demo: number;
};
export type Option = { id: number; product_id: number; label: string; price: number; stock: number };
export type Product = {
  id: number; farmer_id: number; fruit: string; title: string; variety: string; description: string; grade: string;
  brix: string; storage_tip: string; ship_days_min: number; ship_days_max: number; season_start: number | null;
  season_end: number | null; shipping_fee: number; photo: string | null; status: string;
  farmer_name: string; sido: string; sigungu: string; is_demo: number;
  min_price: number; stock: number; rating: number | null; review_count: number;
};
export type Review = { id: number; product_id: number; author: string; rating: number; body: string; reply: string | null; created_at: string; product_title?: string; farmer_name?: string; fruit?: string };
export type Order = {
  id: number; order_no: string; view_key: string; buyer_name: string; buyer_phone: string; zip: string; address: string;
  address2: string; memo: string; items_total: number; shipping_total: number; total: number; status: string; paid_at: string | null; created_at: string;
};
export type Shipment = {
  id: number; order_id: number; farmer_id: number; items_total: number; shipping_fee: number; commission_rate: number;
  status: string; carrier: string | null; tracking_no: string | null; shipped_at: string | null; confirmed_at: string | null; settled_at: string | null;
};
export type OrderItem = { id: number; shipment_id: number; product_id: number; option_id: number; title: string; option_label: string; price: number; qty: number; reviewed?: number };

// SQLite가 돌려주는 행은 프로토타입이 없는 객체라 화면(클라이언트 부품)으로 넘길 수 없다. 일반 객체로 옮겨 담는다.
const all = <T>(sql: string, ...p: (string | number | null)[]) => db().prepare(sql).all(...p).map((r) => ({ ...r })) as unknown as T[];
const one = <T>(sql: string, ...p: (string | number | null)[]) => {
  const r = db().prepare(sql).get(...p);
  return (r ? { ...r } : undefined) as unknown as T | undefined;
};

export const commissionRate = () => Number(one<{ value: string }>("SELECT value FROM settings WHERE key='commission_rate'")?.value ?? 0.07);

const PRODUCT_SELECT = `
  SELECT p.*, f.name AS farmer_name, f.sido, f.sigungu, f.is_demo,
    (SELECT MIN(price) FROM product_options o WHERE o.product_id = p.id) AS min_price,
    (SELECT COALESCE(SUM(stock), 0) FROM product_options o WHERE o.product_id = p.id) AS stock,
    (SELECT AVG(rating) FROM reviews r WHERE r.product_id = p.id) AS rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) AS review_count
  FROM products p JOIN farmers f ON f.id = p.farmer_id`;

export function listProducts(opts: { fruit?: string; grade?: string; farmerId?: number; sort?: string; includeHidden?: boolean } = {}) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (!opts.includeHidden) where.push("p.status != '숨김'");
  if (opts.fruit) { where.push('p.fruit = ?'); params.push(opts.fruit); }
  if (opts.grade) { where.push('p.grade = ?'); params.push(opts.grade); }
  if (opts.farmerId) { where.push('p.farmer_id = ?'); params.push(opts.farmerId); }
  const order = opts.sort === 'price' ? 'min_price ASC' : opts.sort === 'review' ? 'review_count DESC, rating DESC' : 'p.id DESC';
  // 품절 상품은 항상 뒤로
  return all<Product>(`${PRODUCT_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY (p.status = '품절' OR stock = 0) ASC, ${order}`, ...params);
}
export const getProduct = (id: number) => one<Product>(`${PRODUCT_SELECT} WHERE p.id = ?`, id);
export const getOptions = (productId: number) => all<Option>('SELECT * FROM product_options WHERE product_id = ? ORDER BY price', productId);
export const fruitsOnSale = () => all<{ fruit: string; n: number }>("SELECT fruit, COUNT(*) AS n FROM products WHERE status != '숨김' GROUP BY fruit ORDER BY n DESC");

export const listFarmers = () => all<Farmer & { product_count: number; rating: number | null; review_count: number }>(`
  SELECT f.*, (SELECT COUNT(*) FROM products p WHERE p.farmer_id = f.id AND p.status != '숨김') AS product_count,
    (SELECT AVG(rating) FROM reviews r WHERE r.farmer_id = f.id) AS rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.farmer_id = f.id) AS review_count
  FROM farmers f ORDER BY f.id`);
export const getFarmer = (id: number) => one<Farmer>('SELECT * FROM farmers WHERE id = ?', id);
export const getFarmerByPhone = (phone: string) => one<Farmer & { pin_hash: string }>('SELECT * FROM farmers WHERE phone = ?', phone);

export const productReviews = (productId: number) => all<Review>('SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC', productId);
export const farmerReviews = (farmerId: number) => all<Review>(`SELECT r.*, p.title AS product_title FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.farmer_id = ? ORDER BY r.id DESC`, farmerId);
export const recentReviews = (limit = 6) => all<Review>(`SELECT r.*, p.title AS product_title, p.fruit, f.name AS farmer_name
  FROM reviews r JOIN products p ON p.id = r.product_id JOIN farmers f ON f.id = r.farmer_id ORDER BY r.id DESC LIMIT ?`, limit);

/** 발송 후 7일이 지나면 자동으로 구매확정한다. 주문을 읽는 화면에서 먼저 부른다. */
export function autoConfirm() {
  db().prepare(`UPDATE shipments SET status = '구매확정', confirmed_at = datetime('now')
    WHERE status = '배송중' AND shipped_at <= datetime('now', '-7 days')`).run();
}

export const getOrder = (orderNo: string) => one<Order>('SELECT * FROM orders WHERE order_no = ?', orderNo);
export const orderShipments = (orderId: number) => all<Shipment & { farmer_name: string; farmer_phone: string }>(
  `SELECT s.*, f.name AS farmer_name, f.phone AS farmer_phone FROM shipments s JOIN farmers f ON f.id = s.farmer_id WHERE s.order_id = ? ORDER BY s.id`, orderId);
export const shipmentItems = (shipmentId: number) => all<OrderItem>(
  `SELECT i.*, (SELECT COUNT(*) FROM reviews r WHERE r.order_item_id = i.id) AS reviewed FROM order_items i WHERE i.shipment_id = ? ORDER BY i.id`, shipmentId);

export type FarmerShipment = Shipment & { order_no: string; buyer_name: string; buyer_phone: string; zip: string; address: string; address2: string; memo: string; paid_at: string | null };
export const farmerShipments = (farmerId: number) => all<FarmerShipment>(
  `SELECT s.*, o.order_no, o.buyer_name, o.buyer_phone, o.zip, o.address, o.address2, o.memo, o.paid_at
   FROM shipments s JOIN orders o ON o.id = s.order_id
   WHERE s.farmer_id = ? AND s.status != '결제대기' ORDER BY s.id DESC`, farmerId);

/** 농부가 받는 돈: 상품값에서 수수료를 뺀 금액 + 배송비 전액 */
export const payout = (s: { items_total: number; shipping_fee: number; commission_rate: number }) =>
  Math.round(s.items_total * (1 - s.commission_rate)) + s.shipping_fee;

export const listApplications = () => all<{ id: number; farm_name: string; owner: string; phone: string; sido: string; sigungu: string; fruits: string; message: string; status: string; created_at: string }>(
  'SELECT * FROM applications ORDER BY id DESC');

export const adminShipments = () => all<Shipment & { order_no: string; buyer_name: string; farmer_name: string; paid_at: string | null }>(
  `SELECT s.*, o.order_no, o.buyer_name, o.paid_at, f.name AS farmer_name
   FROM shipments s JOIN orders o ON o.id = s.order_id JOIN farmers f ON f.id = s.farmer_id
   WHERE s.status != '결제대기' ORDER BY s.id DESC LIMIT 200`);

export const hasDemoData = () => !!one('SELECT 1 AS x FROM farmers WHERE is_demo = 1 LIMIT 1');
