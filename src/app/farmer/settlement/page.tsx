import { requireFarmer } from '@/lib/session';
import { autoConfirm, farmerShipments, payout } from '@/lib/data';
import { FarmerNav } from '@/components/farmer-nav';
import { won, dateText } from '@/lib/format';

export const metadata = { title: '정산' };

export default async function Settlement() {
  const farmer = await requireFarmer();
  autoConfirm();
  const all = farmerShipments(farmer.id);
  const confirmed = all.filter((s) => s.status === '구매확정');
  const waiting = confirmed.filter((s) => !s.settled_at);
  const sum = (list: typeof all) => list.reduce((a, s) => a + payout(s), 0);
  return (
    <div className="wrap">
      <FarmerNav name={farmer.name} current="/farmer/settlement" />
      <div className="stat-row">
        <div className="stat"><span>정산받을 금액</span><b>{won(sum(waiting))}</b></div>
        <div className="stat"><span>정산받은 금액</span><b>{won(sum(confirmed.filter((s) => s.settled_at)))}</b></div>
        <div className="stat"><span>배송 중이라 아직 확정되지 않은 금액</span><b>{won(sum(all.filter((s) => s.status === '배송중' || s.status === '결제완료')))}</b></div>
      </div>
      <p className="muted" style={{ marginBottom: 16 }}>소비자가 받았다고 확인하거나 발송 후 7일이 지나면 정산 대상이 됩니다. 받는 금액은 상품값에서 수수료를 뺀 금액에 배송비를 더한 것입니다.</p>
      <div className="card">
        {confirmed.length === 0 ? <p className="muted">아직 확정된 주문이 없습니다.</p> : (
          <div className="scroll"><table>
            <thead><tr><th>주문</th><th>확정일</th><th className="n">상품값</th><th className="n">수수료</th><th className="n">배송비</th><th className="n">받는 금액</th><th>정산</th></tr></thead>
            <tbody>{confirmed.map((s) => (
              <tr key={s.id}>
                <td>{s.order_no}</td><td>{dateText(s.confirmed_at)}</td>
                <td className="n">{won(s.items_total)}</td>
                <td className="n">-{won(s.items_total - Math.round(s.items_total * (1 - s.commission_rate)))}</td>
                <td className="n">{won(s.shipping_fee)}</td>
                <td className="n"><b>{won(payout(s))}</b></td>
                <td>{s.settled_at ? `${dateText(s.settled_at)} 완료` : '대기'}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
