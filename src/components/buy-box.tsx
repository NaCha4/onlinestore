'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addToCart, type CartItem } from './cart';
import { won } from '@/lib/format';

type Opt = { id: number; label: string; price: number; stock: number };
type Base = Omit<CartItem, 'optionId' | 'label' | 'price' | 'qty'>;

export function BuyBox({ options, base, closed, commissionRate }: { options: Opt[]; base: Base; closed: boolean; commissionRate: number }) {
  const router = useRouter();
  const first = options.find((o) => o.stock > 0);
  const [optionId, setOptionId] = useState(first?.id ?? 0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const opt = options.find((o) => o.id === optionId);
  const disabled = closed || !opt || opt.stock === 0;
  const total = (opt?.price ?? 0) * qty;
  const toFarmer = Math.round(total * (1 - commissionRate));
  const pct = Math.round((1 - commissionRate) * 100);

  const put = () => {
    if (!opt) return;
    addToCart({ ...base, optionId: opt.id, label: opt.label, price: opt.price, qty });
    setAdded(true);
  };

  return (
    <div>
      <div className="opts" role="radiogroup" aria-label="구성 선택">
        {options.map((o) => (
          <button type="button" key={o.id} role="radio" aria-checked={o.id === optionId} disabled={closed || o.stock === 0}
            className={`opt ${o.id === optionId ? 'on' : ''}`} onClick={() => { setOptionId(o.id); setQty(1); setAdded(false); }}>
            <span>{o.label}{o.stock === 0 ? ' (품절)' : o.stock <= 5 ? ` (${o.stock}개 남음)` : ''}</span>
            <b>{won(o.price)}</b>
          </button>
        ))}
      </div>
      <div className="buy-row">
        <span className="qty">
          <button type="button" aria-label="수량 줄이기" onClick={() => setQty(Math.max(1, qty - 1))} disabled={disabled}>−</button>
          <span>{qty}</span>
          <button type="button" aria-label="수량 늘리기" onClick={() => setQty(Math.min(opt?.stock ?? 1, 50, qty + 1))} disabled={disabled}>+</button>
        </span>
        <span className="total">{won(total)}</span>
      </div>
      <div className="row2">
        <button type="button" className="btn ghost" onClick={put} disabled={disabled}>{added ? '담았습니다' : '장바구니 담기'}</button>
        <button type="button" className="btn" onClick={() => { put(); router.push('/cart'); }} disabled={disabled}>{closed ? '품절' : '바로 사기'}</button>
      </div>
      {!disabled ? (
        <div className="split">
          <div className="split-bar" aria-hidden>
            <div className="to-farmer" style={{ width: `${pct}%` }}>농부 {won(toFarmer)}</div>
            <div className="to-site" style={{ width: `${100 - pct}%` }} />
          </div>
          <p className="hint">상품값 {won(total)} 중 {won(toFarmer)}({pct}%)이 농부에게 갑니다. 나머지 {won(total - toFarmer)}은 결제 수수료와 사이트 운영비입니다.</p>
        </div>
      ) : null}
    </div>
  );
}
