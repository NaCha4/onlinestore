import { notFound } from 'next/navigation';
import { Art, ProductCard } from '@/components/ui';
import { getFarmer, listProducts, farmerReviews } from '@/lib/data';
import { dateText } from '@/lib/format';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: getFarmer(Number((await params).id))?.name ?? '농부' };
}

export default async function FarmerPage({ params }: { params: Promise<{ id: string }> }) {
  const farmer = getFarmer(Number((await params).id));
  if (!farmer) notFound();
  const products = listProducts({ farmerId: farmer.id });
  const reviews = farmerReviews(farmer.id);
  return (
    <div className="wrap">
      <div className="card fcard" style={{ marginTop: 32, gridTemplateColumns: '96px 1fr' }}>
        <div style={{ width: 96 }}><Art fruit={farmer.main_fruit} size="sm" /></div>
        <div>
          <h1 style={{ fontSize: 26 }}>{farmer.name}</h1>
          <div className="where">
            {farmer.sido} {farmer.sigungu} · {farmer.owner} 농부
            {farmer.since_year ? ` · ${farmer.since_year}년부터` : ''}{farmer.cultivation ? ` · ${farmer.cultivation}` : ''}
          </div>
          <p style={{ color: 'var(--ink)', fontSize: 16, marginTop: 10 }}>{farmer.story || farmer.intro || '소개를 준비하고 있습니다.'}</p>
        </div>
      </div>

      <h2 className="block-title">지금 보내는 과일</h2>
      {products.length === 0 ? <div className="card"><p className="muted">지금 판매 중인 상품이 없습니다.</p></div>
        : <div className="grid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>}

      <h2 className="block-title">후기 {reviews.length}개</h2>
      <div className="card">
        {reviews.length === 0 ? <p className="muted">아직 후기가 없습니다.</p> : null}
        {reviews.map((r) => (
          <div className="review" key={r.id}>
            <div className="who"><span className="stars">{'★'.repeat(r.rating)}</span> {r.author} · {r.product_title} · {dateText(r.created_at)}</div>
            <p className="body">{r.body}</p>
            {r.reply ? <div className="reply"><b>{farmer.name}의 답글</b>{r.reply}</div> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
