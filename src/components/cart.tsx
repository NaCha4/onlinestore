'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { won, fruitOf } from '@/lib/format';

export type CartItem = {
  optionId: number; productId: number; title: string; label: string; price: number; qty: number;
  farmerId: number; farmerName: string; shippingFee: number; fruit: string; photo: string | null;
};

const KEY = 'fd_cart';
const listeners = new Set<() => void>();
let cache: CartItem[] | null = null;
const EMPTY: CartItem[] = [];

function load(): CartItem[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    cache = Array.isArray(v) ? v : [];
  } catch {
    cache = [];
  }
  return cache!;
}
function save(items: CartItem[]) {
  cache = items;
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; cb(); } };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(cb); window.removeEventListener('storage', onStorage); };
}
export const useCart = () => useSyncExternalStore(subscribe, load, () => EMPTY);

export function addToCart(item: CartItem) {
  const items = [...load()];
  const i = items.findIndex((x) => x.optionId === item.optionId);
  if (i >= 0) items[i] = { ...items[i], qty: Math.min(50, items[i].qty + item.qty) };
  else items.push(item);
  save(items);
}

/** 농부별 묶음과 합계. 한 농부에게서 여러 상품을 사면 배송비는 가장 비싼 것 한 번만 받는다. */
export function summarize(items: CartItem[]) {
  const groups = new Map<number, { farmerName: string; items: CartItem[]; shippingFee: number }>();
  for (const it of items) {
    const g = groups.get(it.farmerId) ?? { farmerName: it.farmerName, items: [], shippingFee: 0 };
    g.items.push(it);
    g.shippingFee = Math.max(g.shippingFee, it.shippingFee);
    groups.set(it.farmerId, g);
  }
  const list = [...groups.values()];
  const itemsTotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  const shippingTotal = list.reduce((a, g) => a + g.shippingFee, 0);
  return { groups: list, itemsTotal, shippingTotal, total: itemsTotal + shippingTotal };
}

export function CartLink() {
  const n = useCart().reduce((a, i) => a + i.qty, 0);
  return (
    <Link href="/cart" className="cart-link">
      장바구니{n > 0 ? <b>{n}</b> : null}
    </Link>
  );
}

function Thumb({ fruit, photo }: { fruit: string; photo: string | null }) {
  const f = fruitOf(fruit);
  return (
    <div className="art sm" style={{ background: f.bg }}>
      {photo ? <img src={`/media/${photo}`} alt="" /> : <span aria-hidden>{f.emoji}</span>}
    </div>
  );
}

export function CartView() {
  const items = useCart();
  const s = summarize(items);
  const setQty = (id: number, qty: number) => save(items.map((i) => (i.optionId === id ? { ...i, qty: Math.max(1, Math.min(50, qty)) } : i)));
  const remove = (id: number) => save(items.filter((i) => i.optionId !== id));

  if (items.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48 }}>
        <p className="muted" style={{ marginBottom: 16 }}>장바구니가 비어 있습니다.</p>
        <Link href="/products" className="btn">과일 보러 가기</Link>
      </div>
    );
  }
  return (
    <div className="cols">
      <div className="stack">
        {s.groups.map((g) => (
          <div className="card" key={g.farmerName}>
            <h3 style={{ fontSize: 17, marginBottom: 6 }}>{g.farmerName}에서 보냅니다</h3>
            {g.items.map((i) => (
              <div className="line" key={i.optionId}>
                <Thumb fruit={i.fruit} photo={i.photo} />
                <div>
                  <Link href={`/products/${i.productId}`}><b>{i.title}</b></Link>
                  <div className="small muted">{i.label} · {won(i.price)}</div>
                  <div className="inline" style={{ marginTop: 8 }}>
                    <span className="qty">
                      <button type="button" aria-label="수량 줄이기" onClick={() => setQty(i.optionId, i.qty - 1)}>−</button>
                      <span>{i.qty}</span>
                      <button type="button" aria-label="수량 늘리기" onClick={() => setQty(i.optionId, i.qty + 1)}>+</button>
                    </span>
                    <button type="button" className="btn gray sm" onClick={() => remove(i.optionId)}>빼기</button>
                  </div>
                </div>
                <b>{won(i.price * i.qty)}</b>
              </div>
            ))}
            <p className="small muted" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
              배송비 {g.shippingFee === 0 ? '무료' : won(g.shippingFee)}
            </p>
          </div>
        ))}
      </div>
      <div className="card">
        <Totals s={s} />
        <Link href="/checkout" className="btn block" style={{ marginTop: 18 }}>주문하기</Link>
        <p className="hint">농부마다 따로 포장해서 보내므로 배송비는 농부별로 붙습니다.</p>
      </div>
    </div>
  );
}

function Totals({ s }: { s: ReturnType<typeof summarize> }) {
  return (
    <div className="sum">
      <span>상품 금액</span><span>{won(s.itemsTotal)}</span>
      <span>배송비</span><span>{s.shippingTotal === 0 ? '무료' : won(s.shippingTotal)}</span>
      <span className="big">결제할 금액</span><span className="big">{won(s.total)}</span>
    </div>
  );
}

export function CheckoutForm({ action, error }: { action: (fd: FormData) => void; error?: string }) {
  const items = useCart();
  const s = summarize(items);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (ready && items.length === 0) {
    return <div className="card"><p className="muted">장바구니가 비어 있습니다. <Link href="/products" style={{ color: 'var(--green)', fontWeight: 600 }}>과일 보러 가기</Link></p></div>;
  }
  return (
    <form action={action} className="cols">
      <div className="card">
        {error ? <div className="alert" role="alert">{error}</div> : null}
        <input type="hidden" name="items" value={JSON.stringify(items.map((i) => ({ optionId: i.optionId, qty: i.qty })))} />
        <h3 style={{ marginBottom: 16 }}>받는 분</h3>
        <div className="row2">
          <div className="field"><label htmlFor="name">이름</label><input id="name" name="name" type="text" required maxLength={30} autoComplete="name" /></div>
          <div className="field"><label htmlFor="phone">휴대전화</label><input id="phone" name="phone" type="tel" required placeholder="010-0000-0000" autoComplete="tel" /></div>
        </div>
        <div className="field" style={{ maxWidth: 160 }}><label htmlFor="zip">우편번호</label><input id="zip" name="zip" type="text" inputMode="numeric" maxLength={5} autoComplete="postal-code" /></div>
        <div className="field"><label htmlFor="address">주소</label><input id="address" name="address" type="text" required autoComplete="address-line1" /></div>
        <div className="field"><label htmlFor="address2">상세 주소</label><input id="address2" name="address2" type="text" autoComplete="address-line2" /></div>
        <div className="field">
          <label htmlFor="memo">농부에게 남길 말 (선택)</label>
          <input id="memo" name="memo" type="text" maxLength={200} placeholder="예: 토요일에 받고 싶어요" />
        </div>
        <label className="check">
          <input type="checkbox" name="agree" required />
          <span>주문 내용을 확인했고, 배송을 위해 이름·연락처·주소를 상품을 보내는 농부에게 제공하는 데 동의합니다.</span>
        </label>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: 12 }}>주문 상품</h3>
        {items.map((i) => (
          <p className="small" key={i.optionId} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 6 }}>
            <span>{i.title} · {i.label} × {i.qty}</span><span>{won(i.price * i.qty)}</span>
          </p>
        ))}
        <div style={{ borderTop: '1px solid var(--line)', margin: '14px 0' }} />
        <Totals s={s} />
        <button className="btn block" style={{ marginTop: 18 }} disabled={!ready || items.length === 0}>결제하러 가기</button>
      </div>
    </form>
  );
}

/** 결제가 끝난 주문 화면에서 장바구니를 비운다. */
export function ClearCart() {
  useEffect(() => { save([]); }, []);
  return null;
}
