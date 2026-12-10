import Link from 'next/link';
import { requireFarmer } from '@/lib/session';
import { listProducts, getOptions } from '@/lib/data';
import { setProductStatus, updateOption } from '@/lib/actions';
import { FarmerNav } from '@/components/farmer-nav';
import { Msg } from '@/components/ui';
import { fruitOf } from '@/lib/format';

export const metadata = { title: '상품 관리' };

export default async function FarmerProducts({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const farmer = await requireFarmer();
  const { error } = await searchParams;
  const products = listProducts({ farmerId: farmer.id, includeHidden: true });
  return (
    <div className="wrap">
      <FarmerNav name={farmer.name} current="/farmer/products" />
      <Msg error={error} />
      <div className="inline" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
        <p className="muted">가격과 재고는 고친 뒤 저장을 누르면 바로 반영됩니다.</p>
        <Link href="/farmer/products/new" className="btn">새 상품 올리기</Link>
      </div>
      {products.length === 0 ? <div className="card"><p className="muted">아직 올린 상품이 없습니다.</p></div> : null}
      <div className="stack">
        {products.map((p) => (
          <div className="card" key={p.id}>
            <div className="inline" style={{ justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: 17 }}>{fruitOf(p.fruit).emoji} <Link href={`/products/${p.id}`}>{p.title}</Link> <span className="tag">{p.grade}</span></h3>
              <form action={setProductStatus} className="inline">
                <input type="hidden" name="productId" value={p.id} />
                <select name="status" defaultValue={p.status} aria-label="판매 상태">
                  <option>판매중</option><option>품절</option><option>숨김</option>
                </select>
                <button className="btn gray sm">상태 바꾸기</button>
              </form>
            </div>
            <div className="scroll" style={{ marginTop: 10 }}>
              <table>
                <thead><tr><th>구성</th><th>가격(원)</th><th>재고(개)</th><th></th></tr></thead>
                <tbody>
                  {getOptions(p.id).map((o) => (
                    <tr key={o.id}>
                      <td>{o.label}</td>
                      <td colSpan={3}>
                        <form action={updateOption} className="inline">
                          <input type="hidden" name="optionId" value={o.id} />
                          <input name="price" type="number" defaultValue={o.price} min={1000} step={100} aria-label={`${o.label} 가격`} style={{ width: 120 }} />
                          <input name="stock" type="number" defaultValue={o.stock} min={0} aria-label={`${o.label} 재고`} style={{ width: 90 }} />
                          <button className="btn gray sm">저장</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
