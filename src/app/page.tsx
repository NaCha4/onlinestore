import Link from 'next/link';
import { ProductCard, Art, Stars } from '@/components/ui';
import { listProducts, listFarmers, recentReviews, fruitsOnSale, commissionRate } from '@/lib/data';
import { fruitOf, inSeason } from '@/lib/format';

export default function Home() {
  const products = listProducts();
  const now = products.filter((p) => inSeason(p.season_start, p.season_end)).slice(0, 8);
  const ugly = products.filter((p) => p.grade === '못난이').slice(0, 4);
  const preorder = products.filter((p) => !inSeason(p.season_start, p.season_end)).slice(0, 4);
  const farmers = listFarmers().filter((f) => f.product_count > 0).slice(0, 6);
  const reviews = recentReviews(6);
  const fruits = fruitsOnSale();
  const pct = Math.round((1 - commissionRate()) * 100);
  const month = new Date().getMonth() + 1;

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>농부가 딴 과일을 농부가 직접 보냅니다</h1>
          <p>도매시장도 물류창고도 거치지 않습니다. 주문이 들어오면 농부가 직접 골라 포장하고, 상품값의 {pct}%가 농부에게 갑니다.</p>
          <div className="actions">
            <Link href="/products" className="btn">{month}월 제철 과일 보기</Link>
            <Link href="/about" className="btn ghost">어떻게 다른가요</Link>
          </div>
          <div className="flow">
            <div><strong>누가 길렀는지 압니다</strong><span>상품마다 농부의 이름과 밭이 있는 곳, 기르는 방식을 적습니다.</span></div>
            <div><strong>밭에서 바로 옵니다</strong><span>농부가 직접 포장해 택배로 보냅니다. 발송까지 며칠 걸리는지 상품마다 알려 드립니다.</span></div>
            <div><strong>문제가 있으면 돌려 드립니다</strong><span>받은 과일이 상했거나 터졌으면 이틀 안에 사진과 함께 알려 주세요.</span></div>
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="section" style={{ marginTop: 36 }}>
          <div className="chips">
            <Link href="/products" className="chip">전체</Link>
            {fruits.map((f) => (
              <Link key={f.fruit} href={`/products?fruit=${f.fruit}`} className="chip">{fruitOf(f.fruit).emoji} {fruitOf(f.fruit).name}</Link>
            ))}
          </div>
        </section>

        {now.length > 0 ? (
          <section className="section">
            <div className="section-head"><h2>{month}월, 지금 제철</h2><Link href="/products">전체 보기</Link></div>
            <div className="grid">{now.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </section>
        ) : null}

        {ugly.length > 0 ? (
          <section className="section">
            <div className="section-head"><h2>못난이 과일</h2><Link href="/products?grade=못난이">전체 보기</Link></div>
            <p className="muted" style={{ marginTop: -10, marginBottom: 18 }}>흠이 있거나 모양이 고르지 않아 시장에 못 나가는 과일입니다. 맛은 같고 값은 쌉니다.</p>
            <div className="grid">{ugly.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </section>
        ) : null}

        {preorder.length > 0 ? (
          <section className="section">
            <div className="section-head"><h2>미리 주문하는 다음 제철</h2></div>
            <p className="muted" style={{ marginTop: -10, marginBottom: 18 }}>수확 전에 주문해 두면 딴 순서대로 보냅니다.</p>
            <div className="grid">{preorder.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </section>
        ) : null}

        {farmers.length > 0 ? (
          <section className="section">
            <div className="section-head"><h2>과일을 보내는 농부들</h2><Link href="/farmers">전체 보기</Link></div>
            <div className="fgrid">
              {farmers.map((f) => (
                <Link href={`/farmers/${f.id}`} className="card fcard" key={f.id}>
                  <Art fruit={f.main_fruit} size="sm" />
                  <div>
                    <h3>{f.name}</h3>
                    <div className="where">{f.sido} {f.sigungu} · {f.owner} 농부</div>
                    <p>{f.intro}</p>
                    <div className="small" style={{ marginTop: 6 }}><Stars rating={f.rating} count={f.review_count} /></div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {reviews.length > 0 ? (
          <section className="section">
            <div className="section-head"><h2>먹어 본 분들의 이야기</h2></div>
            <div className="rgrid">
              {reviews.map((r) => (
                <Link href={`/products/${r.product_id}`} className="card" key={r.id}>
                  <div className="stars">{'★'.repeat(r.rating)}<span style={{ color: '#d9d4c7' }}>{'★'.repeat(5 - r.rating)}</span></div>
                  <p style={{ margin: '8px 0 12px' }}>{r.body}</p>
                  <p className="small muted">{r.author} · {r.farmer_name} {r.product_title}</p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="section">
          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ fontSize: 20 }}>과일을 기르는 농부이신가요?</h2>
              <p className="muted">입점비와 월 이용료가 없습니다. 팔린 만큼만 수수료 {100 - pct}%를 받고, 배송비는 전액 농부에게 드립니다.</p>
            </div>
            <Link href="/join" className="btn">입점 신청하기</Link>
          </div>
        </section>
      </div>
    </>
  );
}
