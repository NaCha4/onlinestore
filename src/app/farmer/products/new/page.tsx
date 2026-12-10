import Link from 'next/link';
import { requireFarmer } from '@/lib/session';
import { createProduct } from '@/lib/actions';
import { commissionRate } from '@/lib/data';
import { FarmerNav } from '@/components/farmer-nav';
import { Msg } from '@/components/ui';
import { FRUITS, GRADES } from '@/lib/format';

export const metadata = { title: '새 상품 올리기' };

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export default async function NewProduct({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const farmer = await requireFarmer();
  const { error } = await searchParams;
  const pct = Math.round(commissionRate() * 100);
  return (
    <div className="wrap">
      <FarmerNav name={farmer.name} current="/farmer/products" />
      <div className="narrow" style={{ padding: 0, margin: 0 }}>
        <Msg error={error} />
        <form action={createProduct} className="card">
          <div className="row2">
            <div className="field"><label htmlFor="fruit">과일 종류</label>
              <select id="fruit" name="fruit" required defaultValue={farmer.main_fruit}>
                {Object.entries(FRUITS).map(([id, f]) => <option key={id} value={id}>{f.name}</option>)}
              </select></div>
            <div className="field"><label htmlFor="grade">등급</label>
              <select id="grade" name="grade" required defaultValue="가정용">{GRADES.map((g) => <option key={g}>{g}</option>)}</select>
              <p className="hint">흠이 있거나 모양이 고르지 않으면 못난이로 올려 주세요.</p></div>
          </div>
          <div className="field"><label htmlFor="title">상품 이름</label><input id="title" name="title" type="text" required maxLength={60} placeholder="예: 산자락 부사 가정용" /></div>
          <div className="row2">
            <div className="field"><label htmlFor="variety">품종</label><input id="variety" name="variety" type="text" maxLength={40} placeholder="예: 부사" /></div>
            <div className="field"><label htmlFor="brix">당도 (선택)</label><input id="brix" name="brix" type="text" maxLength={30} placeholder="예: 14브릭스 이상" /></div>
          </div>
          <div className="field"><label htmlFor="description">상품 설명</label><textarea id="description" name="description" maxLength={2000} placeholder="어떤 과일인지, 흠이 있다면 어떤 흠인지 솔직하게 적어 주세요." /></div>
          <div className="field"><label htmlFor="storage_tip">받은 뒤 보관하는 법 (선택)</label><input id="storage_tip" name="storage_tip" type="text" maxLength={300} /></div>
          <div className="field"><label htmlFor="photo">사진 (선택)</label><input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" /><p className="hint">JPG·PNG·WEBP, 5MB 이하. 올리지 않으면 과일 그림이 대신 나옵니다.</p></div>

          <h3 style={{ margin: '24px 0 4px' }}>판매 구성</h3>
          <p className="hint" style={{ marginBottom: 12 }}>무게나 개수별로 세 가지까지 올릴 수 있습니다. 가격에서 수수료 {pct}%를 뺀 금액과 배송비 전액을 받습니다.</p>
          {[1, 2, 3].map((i) => (
            <div className="row3" key={i} style={{ marginBottom: 10 }}>
              <input name={`opt_label_${i}`} type="text" maxLength={40} placeholder={i === 1 ? '예: 5kg (15~20과)' : '구성 이름'} aria-label={`${i}번째 구성 이름`} required={i === 1} />
              <input name={`opt_price_${i}`} type="number" min={1000} step={100} placeholder="가격(원)" aria-label={`${i}번째 구성 가격`} required={i === 1} />
              <input name={`opt_stock_${i}`} type="number" min={0} placeholder="재고(개)" aria-label={`${i}번째 구성 재고`} required={i === 1} />
            </div>
          ))}

          <h3 style={{ margin: '24px 0 12px' }}>발송</h3>
          <div className="row2">
            <div className="field"><label htmlFor="ship_days_min">주문 후 발송까지 (가장 빠를 때, 일)</label><input id="ship_days_min" name="ship_days_min" type="number" min={0} max={30} defaultValue={1} required /></div>
            <div className="field"><label htmlFor="ship_days_max">주문 후 발송까지 (가장 늦을 때, 일)</label><input id="ship_days_max" name="ship_days_max" type="number" min={0} max={30} defaultValue={3} required /></div>
          </div>
          <div className="row2">
            <div className="field"><label htmlFor="season_start">보내기 시작하는 달</label>
              <select id="season_start" name="season_start" defaultValue=""><option value="">연중</option>{MONTHS.map((m) => <option key={m} value={m}>{m}월</option>)}</select></div>
            <div className="field"><label htmlFor="season_end">마지막으로 보내는 달</label>
              <select id="season_end" name="season_end" defaultValue=""><option value="">연중</option>{MONTHS.map((m) => <option key={m} value={m}>{m}월</option>)}</select></div>
          </div>
          <div className="field" style={{ maxWidth: 240 }}><label htmlFor="shipping_fee">배송비 (원)</label><input id="shipping_fee" name="shipping_fee" type="number" min={0} max={20000} step={100} defaultValue={4000} required /><p className="hint">무료배송이면 0을 적습니다.</p></div>

          <div className="inline" style={{ marginTop: 8 }}>
            <button className="btn">상품 올리기</button>
            <Link href="/farmer/products" className="btn gray">취소</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
