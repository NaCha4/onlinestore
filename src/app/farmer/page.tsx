import { requireFarmer } from '@/lib/session';
import { autoConfirm, farmerShipments, shipmentItems, payout } from '@/lib/data';
import { shipOrder } from '@/lib/actions';
import { FarmerNav } from '@/components/farmer-nav';
import { Msg, StatusPill } from '@/components/ui';
import { won, dateText, phoneText } from '@/lib/format';

export const metadata = { title: '농부 센터' };

const CARRIERS = ['우체국택배', 'CJ대한통운', '한진택배', '롯데택배', '로젠택배', '경동택배'];

export default async function FarmerHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const farmer = await requireFarmer();
  const { error } = await searchParams;
  autoConfirm();
  const all = farmerShipments(farmer.id);
  const todo = all.filter((s) => s.status === '결제완료');
  const moving = all.filter((s) => s.status === '배송중');
  const done = all.filter((s) => s.status === '구매확정' || s.status === '취소').slice(0, 30);

  return (
    <div className="wrap">
      <FarmerNav name={farmer.name} current="/farmer" />
      <Msg error={error} />
      <div className="stat-row">
        <div className="stat"><span>보내야 할 주문</span><b>{todo.length}건</b></div>
        <div className="stat"><span>배송 중</span><b>{moving.length}건</b></div>
        <div className="stat"><span>아직 정산받지 않은 금액</span><b>{won(all.filter((s) => s.status === '구매확정' && !s.settled_at).reduce((a, s) => a + payout(s), 0))}</b></div>
      </div>

      <h2 className="block-title" style={{ marginTop: 8 }}>보내야 할 주문</h2>
      {todo.length === 0 ? <div className="card"><p className="muted">보내야 할 주문이 없습니다.</p></div> : null}
      <div className="stack">
        {todo.map((s) => (
          <div className="card" key={s.id}>
            <div className="inline" style={{ justifyContent: 'space-between' }}>
              <b>주문 {s.order_no}</b><span className="small muted">{dateText(s.paid_at)} 결제</span>
            </div>
            <ul style={{ margin: '10px 0', paddingLeft: 18 }}>
              {shipmentItems(s.id).map((i) => <li key={i.id}>{i.title} · {i.option_label} × <b>{i.qty}</b></li>)}
            </ul>
            <p>{s.buyer_name} · {phoneText(s.buyer_phone)}</p>
            <p>{s.zip ? `(${s.zip}) ` : ''}{s.address} {s.address2}</p>
            {s.memo ? <p className="notice" style={{ marginTop: 10, marginBottom: 0 }}>남긴 말: {s.memo}</p> : null}
            <form action={shipOrder} className="inline" style={{ marginTop: 14 }}>
              <input type="hidden" name="shipmentId" value={s.id} />
              <select name="carrier" aria-label="택배사" defaultValue={CARRIERS[0]}>{CARRIERS.map((c) => <option key={c}>{c}</option>)}</select>
              <input name="tracking_no" type="text" inputMode="numeric" required placeholder="운송장 번호" aria-label="운송장 번호" style={{ flex: 1, minWidth: 160 }} />
              <button className="btn sm">발송 완료</button>
            </form>
            <p className="hint">받을 금액 {won(payout(s))} (상품값 {won(s.items_total)}에서 수수료 {Math.round(s.commission_rate * 100)}%를 빼고, 배송비 {won(s.shipping_fee)}를 더한 금액)</p>
          </div>
        ))}
      </div>

      <h2 className="block-title">배송 중</h2>
      <div className="card">
        {moving.length === 0 ? <p className="muted">배송 중인 주문이 없습니다.</p> : (
          <div className="scroll"><table>
            <thead><tr><th>주문</th><th>받는 분</th><th>운송장</th><th>발송일</th></tr></thead>
            <tbody>{moving.map((s) => (
              <tr key={s.id}><td>{s.order_no}</td><td>{s.buyer_name} · {phoneText(s.buyer_phone)}</td><td>{s.carrier} {s.tracking_no}</td><td>{dateText(s.shipped_at)}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>

      <h2 className="block-title">지난 주문</h2>
      <div className="card">
        {done.length === 0 ? <p className="muted">지난 주문이 없습니다.</p> : (
          <div className="scroll"><table>
            <thead><tr><th>주문</th><th>받는 분</th><th>상태</th><th className="n">받을 금액</th></tr></thead>
            <tbody>{done.map((s) => (
              <tr key={s.id}><td>{s.order_no}</td><td>{s.buyer_name}</td><td><StatusPill status={s.status} /></td><td className="n">{s.status === '취소' ? '-' : won(payout(s))}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
