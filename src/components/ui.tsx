import Link from 'next/link';
import type { Product } from '@/lib/data';
import { fruitOf, shipText, won, inSeason } from '@/lib/format';

export function Art({ fruit, photo, size }: { fruit: string; photo?: string | null; size?: 'sm' | 'lg' }) {
  const f = fruitOf(fruit);
  return (
    <div className={`art ${size ?? ''}`} style={{ background: f.bg }}>
      {photo ? <img src={`/media/${photo}`} alt="" /> : <span aria-hidden>{f.emoji}</span>}
    </div>
  );
}

export function Stars({ rating, count }: { rating: number | null; count: number }) {
  if (!count || rating == null) return <span className="muted">후기 없음</span>;
  return (
    <span>
      <span className="stars">★ {rating.toFixed(1)}</span> <span className="muted">({count})</span>
    </span>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const soldOut = p.status === '품절' || p.stock === 0;
  const preorder = !inSeason(p.season_start, p.season_end);
  return (
    <Link href={`/products/${p.id}`} className={`pcard ${soldOut ? 'soldout' : ''}`}>
      <div style={{ position: 'relative' }}>
        <Art fruit={p.fruit} photo={p.photo} />
        <div className="badge-row">
          {soldOut ? <span className="tag dark">품절</span> : null}
          {!soldOut && preorder ? <span className="tag green">예약</span> : null}
          {p.grade !== '가정용' ? <span className={`tag ${p.grade === '못난이' ? 'amber' : ''}`}>{p.grade}</span> : null}
        </div>
      </div>
      <div className="farm">{p.sigungu} · {p.farmer_name}</div>
      <div className="title">{p.title}</div>
      <div className="price">{won(p.min_price)} <small>부터 · {p.shipping_fee === 0 ? '무료배송' : `배송비 ${won(p.shipping_fee)}`}</small></div>
      <div className="meta"><Stars rating={p.rating} count={p.review_count} /> · {shipText(p.ship_days_min, p.ship_days_max)}</div>
    </Link>
  );
}

export function Msg({ error, notice }: { error?: string; notice?: string }) {
  return (
    <>
      {error ? <div className="alert" role="alert">{error}</div> : null}
      {notice ? <div className="notice" role="status">{notice}</div> : null}
    </>
  );
}

export function StatusPill({ status }: { status: string }) {
  const cls = status === '배송중' || status === '구매확정' || status === '승인' ? 'go'
    : status === '결제완료' || status === '결제대기' || status === '검토중' ? 'wait'
    : status === '취소' || status === '반려' ? 'off' : '';
  const label = status === '결제완료' ? '발송 준비' : status;
  return <span className={`status ${cls}`}>{label}</span>;
}
