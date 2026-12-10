import Link from 'next/link';
import { requireAdmin, readFlash } from '@/lib/session';
import { adminShipments, autoConfirm, commissionRate, hasDemoData, listApplications, listFarmers, payout } from '@/lib/data';
import { approveApplication, clearFlash, deleteDemoData, logout, markSettled, rejectApplication, setCommission } from '@/lib/actions';
import { Msg, StatusPill } from '@/components/ui';
import { won, dateText, phoneText } from '@/lib/format';

export const metadata = { title: '운영자' };

export default async function Admin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const { error } = await searchParams;
  autoConfirm();
  const flash = await readFlash();
  const apps = listApplications();
  const shipments = adminShipments();
  const farmers = listFarmers();
  const rate = commissionRate();

  const live = shipments.filter((s) => s.status !== '취소');
  const gmv = live.reduce((a, s) => a + s.items_total, 0);
  const fee = live.reduce((a, s) => a + s.items_total - Math.round(s.items_total * (1 - s.commission_rate)), 0);
  const owed = new Map<number, { name: string; amount: number; count: number }>();
  for (const s of shipments) {
    if (s.status !== '구매확정' || s.settled_at) continue;
    const o = owed.get(s.farmer_id) ?? { name: s.farmer_name, amount: 0, count: 0 };
    o.amount += payout(s); o.count++;
    owed.set(s.farmer_id, o);
  }

  return (
    <div className="wrap">
      <div className="inline" style={{ justifyContent: 'space-between', marginTop: 36, marginBottom: 20 }}>
        <h1 style={{ fontSize: 26 }}>운영자</h1>
        <form action={logout}><button className="btn gray sm">로그아웃</button></form>
      </div>
      <Msg error={error} />
      {flash ? (
        <div className="notice">
          <p>{flash}</p>
          <form action={clearFlash} style={{ marginTop: 8 }}><button className="btn sm">전달했습니다</button></form>
        </div>
      ) : null}

      <div className="stat-row">
        <div className="stat"><span>입점 농가</span><b>{farmers.length}곳</b></div>
        <div className="stat"><span>누적 상품 거래액</span><b>{won(gmv)}</b></div>
        <div className="stat"><span>누적 수수료 수입 (결제 수수료 포함)</span><b>{won(fee)}</b></div>
      </div>

      <h2 className="block-title" style={{ marginTop: 8 }}>입점 신청</h2>
      <div className="card">
        {apps.length === 0 ? <p className="muted">들어온 신청이 없습니다.</p> : (
          <div className="scroll"><table>
            <thead><tr><th>신청일</th><th>농장</th><th>지역</th><th>과일</th><th>전화</th><th>상태</th><th></th></tr></thead>
            <tbody>{apps.map((a) => (
              <tr key={a.id}>
                <td>{dateText(a.created_at)}</td>
                <td><b>{a.farm_name}</b><br /><span className="muted small">{a.owner}</span></td>
                <td>{a.sido} {a.sigungu}</td>
                <td>{a.fruits}{a.message ? <><br /><span className="muted small">{a.message}</span></> : null}</td>
                <td>{phoneText(a.phone)}</td>
                <td><StatusPill status={a.status} /></td>
                <td>{a.status === '검토중' ? (
                  <div className="inline">
                    <form action={approveApplication}><input type="hidden" name="id" value={a.id} /><button className="btn sm">승인</button></form>
                    <form action={rejectApplication}><input type="hidden" name="id" value={a.id} /><button className="btn gray sm">반려</button></form>
                  </div>
                ) : null}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <p className="hint">승인하면 농부 계정이 만들어지고 로그인 인증번호가 한 번 표시됩니다. 통화로 직접 재배 여부를 확인한 뒤 승인하세요.</p>
      </div>

      <h2 className="block-title">농부에게 보낼 정산금</h2>
      <div className="card">
        {owed.size === 0 ? <p className="muted">정산할 금액이 없습니다.</p> : (
          <div className="scroll"><table>
            <thead><tr><th>농가</th><th className="n">건수</th><th className="n">보낼 금액</th><th></th></tr></thead>
            <tbody>{[...owed.entries()].map(([id, o]) => (
              <tr key={id}>
                <td>{o.name}</td><td className="n">{o.count}</td><td className="n"><b>{won(o.amount)}</b></td>
                <td><form action={markSettled}><input type="hidden" name="farmerId" value={id} /><button className="btn gray sm">정산 완료로 표시</button></form></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <p className="hint">이 화면은 기록만 합니다. 실제 송금은 결제대행사의 지급대행으로 해야 합니다.</p>
      </div>

      <h2 className="block-title">최근 주문</h2>
      <div className="card">
        {shipments.length === 0 ? <p className="muted">아직 주문이 없습니다.</p> : (
          <div className="scroll"><table>
            <thead><tr><th>주문</th><th>결제일</th><th>농가</th><th>구매자</th><th>상태</th><th className="n">상품값</th><th className="n">수수료</th></tr></thead>
            <tbody>{shipments.slice(0, 50).map((s) => (
              <tr key={s.id}>
                <td>{s.order_no}</td><td>{dateText(s.paid_at)}</td><td>{s.farmer_name}</td><td>{s.buyer_name}</td>
                <td><StatusPill status={s.status} /></td><td className="n">{won(s.items_total)}</td>
                <td className="n">{s.status === '취소' ? '-' : won(s.items_total - Math.round(s.items_total * (1 - s.commission_rate)))}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>

      <h2 className="block-title">입점 농가</h2>
      <div className="card">
        <div className="scroll"><table>
          <thead><tr><th>농가</th><th>지역</th><th>전화</th><th className="n">상품</th><th className="n">후기</th></tr></thead>
          <tbody>{farmers.map((f) => (
            <tr key={f.id}>
              <td><Link href={`/farmers/${f.id}`}><b>{f.name}</b></Link> {f.is_demo ? <span className="tag amber">예시</span> : null}<br /><span className="muted small">{f.owner}</span></td>
              <td>{f.sido} {f.sigungu}</td><td>{phoneText(f.phone)}</td><td className="n">{f.product_count}</td><td className="n">{f.review_count}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>

      <h2 className="block-title">설정</h2>
      <div className="card stack">
        <form action={setCommission} className="inline">
          <label htmlFor="percent" style={{ margin: 0 }}>수수료율 (%)</label>
          <input id="percent" name="percent" type="number" min={0} max={30} step={0.1} defaultValue={Math.round(rate * 1000) / 10} style={{ width: 100 }} />
          <button className="btn gray sm">바꾸기</button>
          <span className="hint" style={{ margin: 0 }}>새 주문부터 적용됩니다. 이미 들어온 주문은 주문 당시 수수료율을 그대로 씁니다.</span>
        </form>
        {hasDemoData() ? (
          <form action={deleteDemoData} className="inline" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
            <button className="btn gray sm">예시 농가와 상품 지우기</button>
            <span className="hint" style={{ margin: 0 }}>실제 농가를 입점시키기 전에 누릅니다. 되돌릴 수 없습니다.</span>
          </form>
        ) : null}
      </div>
    </div>
  );
}
