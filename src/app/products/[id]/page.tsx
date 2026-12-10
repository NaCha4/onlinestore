import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Art, Stars, ProductCard } from '@/components/ui';
import { BuyBox } from '@/components/buy-box';
import { getProduct, getOptions, getFarmer, productReviews, listProducts, commissionRate } from '@/lib/data';
import { shipText, seasonText, inSeason, won, dateText } from '@/lib/format';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const p = getProduct(Number((await params).id));
  return { title: p ? `${p.title} (${p.farmer_name})` : '상품' };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const p = getProduct(Number((await params).id));
  if (!p || p.status === '숨김') notFound();
  const options = getOptions(p.id);
  const farmer = getFarmer(p.farmer_id)!;
  const reviews = productReviews(p.id);
  const others = listProducts({ farmerId: p.farmer_id }).filter((x) => x.id !== p.id).slice(0, 4);
  const closed = p.status === '품절' || p.stock === 0;
  const preorder = !inSeason(p.season_start, p.season_end);
  const season = seasonText(p.season_start, p.season_end);

  return (
    <div className="wrap">
      <div className="detail">
        <Art fruit={p.fruit} photo={p.photo} size="lg" />
        <div>
          <div className="inline">
            <span className="tag">{p.grade}</span>
            {preorder ? <span className="tag green">예약 주문</span> : null}
            {farmer.cultivation ? <span className="tag">{farmer.cultivation}</span> : null}
          </div>
          <h1>{p.title}</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            <Link href={`/farmers/${farmer.id}`} style={{ color: 'var(--green)', fontWeight: 600 }}>{farmer.name}</Link> · {farmer.sido} {farmer.sigungu} · <Stars rating={p.rating} count={p.review_count} />
          </p>
          <p style={{ marginTop: 14 }}>{p.description}</p>
          <dl className="facts">
            {p.variety ? (<><dt>품종</dt><dd>{p.variety}</dd></>) : null}
            {p.brix ? (<><dt>당도</dt><dd>{p.brix}</dd></>) : null}
            {season ? (<><dt>보내는 시기</dt><dd>{season}</dd></>) : null}
            <dt>발송</dt><dd>{shipText(p.ship_days_min, p.ship_days_max)}{preorder ? ' (수확이 시작된 뒤부터)' : ''}</dd>
            <dt>배송비</dt><dd>{p.shipping_fee === 0 ? '무료' : `${won(p.shipping_fee)} (같은 농부의 상품은 여러 개 담아도 한 번만)`}</dd>
          </dl>
          <BuyBox options={options} closed={closed} commissionRate={commissionRate()}
            base={{ productId: p.id, title: p.title, farmerId: farmer.id, farmerName: farmer.name, shippingFee: p.shipping_fee, fruit: p.fruit, photo: p.photo }} />
        </div>
      </div>

      <h2 className="block-title">이 과일을 기른 농부</h2>
      <Link href={`/farmers/${farmer.id}`} className="card fcard">
        <Art fruit={farmer.main_fruit} size="sm" />
        <div>
          <h3>{farmer.name}</h3>
          <div className="where">{farmer.sido} {farmer.sigungu} · {farmer.owner} 농부{farmer.since_year ? ` · ${farmer.since_year}년부터` : ''}</div>
          <p>{farmer.story || farmer.intro}</p>
        </div>
      </Link>

      {p.storage_tip ? (
        <>
          <h2 className="block-title">받은 뒤 보관하는 법</h2>
          <div className="card"><p>{p.storage_tip}</p></div>
        </>
      ) : null}

      <h2 className="block-title">교환·환불</h2>
      <div className="card">
        <p>받은 과일이 상했거나 터졌으면 <b>받은 날을 포함해 이틀 안에</b> 사진과 함께 알려 주세요. 문제가 있는 만큼 환불하거나 다시 보냅니다. 과일은 금방 상하는 상품이라 단순히 마음이 바뀐 경우에는 받은 뒤 반품할 수 없습니다. 발송 전에는 주문 조회 화면에서 바로 취소할 수 있습니다.</p>
        <p className="small" style={{ marginTop: 8 }}><Link href="/about#refund" style={{ color: 'var(--green)', fontWeight: 600 }}>자세한 기준 보기</Link></p>
      </div>

      <h2 className="block-title">후기 {reviews.length}개</h2>
      <div className="card">
        {reviews.length === 0 ? <p className="muted">아직 후기가 없습니다. 후기는 이 상품을 받은 분만 쓸 수 있습니다.</p> : null}
        {reviews.map((r) => (
          <div className="review" key={r.id}>
            <div className="who"><span className="stars">{'★'.repeat(r.rating)}</span> {r.author} · {dateText(r.created_at)}</div>
            <p className="body">{r.body}</p>
            {r.reply ? <div className="reply"><b>{farmer.name}의 답글</b>{r.reply}</div> : null}
          </div>
        ))}
      </div>

      {others.length > 0 ? (
        <>
          <h2 className="block-title">{farmer.name}의 다른 과일</h2>
          <div className="grid">{others.map((o) => <ProductCard key={o.id} p={o} />)}</div>
        </>
      ) : null}
    </div>
  );
}
