import Link from 'next/link';
import { commissionRate } from '@/lib/data';
import { SITE_NAME, won } from '@/lib/format';

export const metadata = { title: '직거래 약속' };

export default function About() {
  const rate = commissionRate();
  const pct = Math.round(rate * 100);
  const sample = 30000;
  return (
    <div className="narrow">
      <h1 className="page-title">직거래 약속</h1>
      <p className="page-sub">{SITE_NAME}은 농부와 먹는 사람 사이에 사이트 하나만 둡니다.</p>

      <div className="stack">
        <div className="card">
          <h2 style={{ fontSize: 19, marginBottom: 12 }}>과일이 오는 길</h2>
          <ol className="steps">
            <li><div><b>주문</b><p className="muted">사이트에서 주문하고 결제합니다.</p></div></li>
            <li><div><b>수확과 포장</b><p className="muted">농부가 주문을 확인하고 과일을 따서 직접 포장합니다.</p></div></li>
            <li><div><b>택배 발송</b><p className="muted">농부의 밭에서 바로 택배로 나갑니다. 도매시장이나 물류창고를 거치지 않습니다.</p></div></li>
            <li><div><b>받고 확인</b><p className="muted">받은 뒤 문제가 없으면 농부에게 대금이 정산됩니다.</p></div></li>
          </ol>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 19, marginBottom: 12 }}>내가 낸 돈이 가는 곳</h2>
          <p>상품값의 {100 - pct}%와 배송비 전액이 농부에게 갑니다. 나머지 {pct}%로 카드 결제 수수료를 내고 사이트를 운영합니다.</p>
          <div className="scroll" style={{ marginTop: 12 }}>
            <table>
              <thead><tr><th>{won(sample)}짜리 과일을 사면</th><th className="n">금액</th></tr></thead>
              <tbody>
                <tr><td>농부가 받는 돈</td><td className="n">{won(sample * (1 - rate))}</td></tr>
                <tr><td>결제 수수료와 사이트 운영비</td><td className="n">{won(sample * rate)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 19, marginBottom: 12 }}>입점 기준</h2>
          <p>직접 기른 과일만 팔 수 있습니다. 다른 농가의 과일을 사들여 파는 것은 받지 않습니다. 입점 전에 운영자가 농부와 통화하고 과수원 위치와 기르는 품목을 확인합니다.</p>
        </div>

        <div className="card" id="refund">
          <h2 style={{ fontSize: 19, marginBottom: 12 }}>교환·환불 기준</h2>
          <div className="scroll">
            <table>
              <thead><tr><th>상황</th><th>처리</th></tr></thead>
              <tbody>
                <tr><td>농부가 발송하기 전</td><td>주문 조회 화면에서 바로 취소하고 전액 환불받습니다.</td></tr>
                <tr><td>상했거나 터져서 온 경우</td><td>받은 날을 포함해 이틀 안에 사진과 함께 알리면, 문제가 있는 만큼 환불하거나 다시 보냅니다.</td></tr>
                <tr><td>주문한 것과 다른 상품이 온 경우</td><td>전액 환불하거나 맞는 상품을 다시 보냅니다. 배송비는 받지 않습니다.</td></tr>
                <tr><td>받은 뒤 마음이 바뀐 경우</td><td>과일은 금방 상하는 상품이라 반품할 수 없습니다.</td></tr>
              </tbody>
            </table>
          </div>
          <p className="hint">문의는 주문 내역 화면에 적힌 농부 연락처로 먼저 해 주세요. 해결되지 않으면 사이트가 중재합니다.</p>
        </div>

        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <p><b>과일을 기르는 농부이신가요?</b></p>
          <Link href="/join" className="btn">입점 신청하기</Link>
        </div>
      </div>
    </div>
  );
}
