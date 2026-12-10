import Link from 'next/link';
import { Art, Stars } from '@/components/ui';
import { listFarmers } from '@/lib/data';

export const metadata = { title: '농부' };

export default function Farmers() {
  const farmers = listFarmers();
  return (
    <div className="wrap">
      <h1 className="page-title">농부</h1>
      <p className="page-sub">직접 기른 과일만 파는 농부 {farmers.length}명입니다.</p>
      <div className="fgrid">
        {farmers.map((f) => (
          <Link href={`/farmers/${f.id}`} className="card fcard" key={f.id}>
            <Art fruit={f.main_fruit} size="sm" />
            <div>
              <h3>{f.name}</h3>
              <div className="where">{f.sido} {f.sigungu} · {f.owner} 농부</div>
              <p>{f.intro || '소개를 준비하고 있습니다.'}</p>
              <div className="small" style={{ marginTop: 6 }}>상품 {f.product_count}개 · <Stars rating={f.rating} count={f.review_count} /></div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
