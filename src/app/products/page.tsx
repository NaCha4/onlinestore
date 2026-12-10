import Link from 'next/link';
import { ProductCard } from '@/components/ui';
import { listProducts, fruitsOnSale } from '@/lib/data';
import { fruitOf, GRADES, FRUITS } from '@/lib/format';

export const metadata = { title: '과일' };

export default async function Products({ searchParams }: { searchParams: Promise<{ fruit?: string; grade?: string; sort?: string }> }) {
  const sp = await searchParams;
  const fruit = sp.fruit && FRUITS[sp.fruit] ? sp.fruit : undefined;
  const grade = (GRADES as readonly string[]).includes(sp.grade ?? '') ? sp.grade : undefined;
  const sort = sp.sort === 'price' || sp.sort === 'review' ? sp.sort : undefined;
  const products = listProducts({ fruit, grade, sort });
  const href = (next: { fruit?: string; grade?: string; sort?: string }) => {
    const q = new URLSearchParams();
    const merged = { fruit, grade, sort, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
    const s = q.toString();
    return s ? `/products?${s}` : '/products';
  };

  return (
    <div className="wrap">
      <h1 className="page-title">{fruit ? fruitOf(fruit).name : '과일'}</h1>
      <p className="page-sub">모두 농부가 직접 포장해서 보냅니다. 상품 {products.length}개</p>
      <div className="chips">
        <Link href={href({ fruit: undefined })} className={`chip ${!fruit ? 'on' : ''}`}>전체</Link>
        {fruitsOnSale().map((f) => (
          <Link key={f.fruit} href={href({ fruit: f.fruit })} className={`chip ${fruit === f.fruit ? 'on' : ''}`}>{fruitOf(f.fruit).emoji} {fruitOf(f.fruit).name}</Link>
        ))}
      </div>
      <div className="chips" style={{ margin: '10px 0 26px' }}>
        <Link href={href({ grade: undefined })} className={`chip ${!grade ? 'on' : ''}`}>모든 등급</Link>
        {GRADES.map((g) => <Link key={g} href={href({ grade: g })} className={`chip ${grade === g ? 'on' : ''}`}>{g}</Link>)}
        <span style={{ flex: 1 }} />
        <Link href={href({ sort: undefined })} className={`chip ${!sort ? 'on' : ''}`}>새로 올라온 순</Link>
        <Link href={href({ sort: 'price' })} className={`chip ${sort === 'price' ? 'on' : ''}`}>낮은 가격순</Link>
        <Link href={href({ sort: 'review' })} className={`chip ${sort === 'review' ? 'on' : ''}`}>후기 많은 순</Link>
      </div>
      {products.length === 0 ? (
        <div className="card"><p className="muted">조건에 맞는 상품이 없습니다. <Link href="/products" style={{ color: 'var(--green)', fontWeight: 600 }}>전체 보기</Link></p></div>
      ) : (
        <div className="grid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </div>
  );
}
