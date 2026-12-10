import Link from 'next/link';
import { applyJoin } from '@/lib/actions';
import { commissionRate } from '@/lib/data';
import { Msg } from '@/components/ui';

export const metadata = { title: '농가 입점 신청' };

const SIDO = ['서울특별시', '부산광역시', '대구광역시', '인천광역시', '광주광역시', '대전광역시', '울산광역시', '세종특별자치시', '경기도',
  '강원특별자치도', '충청북도', '충청남도', '전북특별자치도', '전라남도', '경상북도', '경상남도', '제주특별자치도'];

export default async function Join({ searchParams }: { searchParams: Promise<{ error?: string; done?: string }> }) {
  const { error, done } = await searchParams;
  const pct = Math.round(commissionRate() * 100);
  if (done) {
    return (
      <div className="narrow">
        <h1 className="page-title">신청을 받았습니다</h1>
        <div className="card">
          <p>적어 주신 번호로 운영자가 전화를 드립니다. 통화로 과수원과 품목을 확인한 뒤 로그인에 쓸 인증번호를 알려 드립니다.</p>
          <p style={{ marginTop: 16 }}><Link href="/" className="btn ghost">첫 화면으로</Link></p>
        </div>
      </div>
    );
  }
  return (
    <div className="narrow">
      <h1 className="page-title">농가 입점 신청</h1>
      <p className="page-sub">직접 기른 과일을 직접 값을 매겨 파는 곳입니다.</p>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="scroll">
          <table>
            <tbody>
              <tr><td><b>입점비·월 이용료</b></td><td>없습니다.</td></tr>
              <tr><td><b>수수료</b></td><td>팔린 상품값의 {pct}%입니다. 카드 결제 수수료가 여기에 들어 있어 따로 떼는 것이 없습니다.</td></tr>
              <tr><td><b>배송비</b></td><td>소비자가 낸 배송비는 전액 농부에게 드립니다.</td></tr>
              <tr><td><b>가격</b></td><td>농부가 직접 정하고 언제든 바꿀 수 있습니다.</td></tr>
              <tr><td><b>정산</b></td><td>소비자가 받았다고 확인하거나 발송 후 7일이 지나면 정산 대상이 됩니다.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <Msg error={error} />
      <form action={applyJoin} className="card">
        <div className="row2">
          <div className="field"><label htmlFor="farm_name">농장 이름</label><input id="farm_name" name="farm_name" type="text" required maxLength={40} /></div>
          <div className="field"><label htmlFor="owner">대표자</label><input id="owner" name="owner" type="text" required maxLength={30} /></div>
        </div>
        <div className="field"><label htmlFor="phone">전화번호</label><input id="phone" name="phone" type="tel" required placeholder="010-0000-0000" /><p className="hint">이 번호로 연락드리고, 입점 뒤에는 로그인 아이디로 씁니다.</p></div>
        <div className="row2">
          <div className="field"><label htmlFor="sido">시·도</label><select id="sido" name="sido" required defaultValue=""><option value="" disabled>선택</option>{SIDO.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="field"><label htmlFor="sigungu">시·군·구</label><input id="sigungu" name="sigungu" type="text" required maxLength={20} placeholder="예: 청송군" /></div>
        </div>
        <div className="field"><label htmlFor="fruits">기르는 과일</label><input id="fruits" name="fruits" type="text" required maxLength={100} placeholder="예: 사과(부사, 시나노골드), 자두" /></div>
        <div className="field"><label htmlFor="message">하고 싶은 말 (선택)</label><textarea id="message" name="message" maxLength={1000} placeholder="재배 면적, 지금 파는 곳, 궁금한 점 등을 편하게 적어 주세요." /></div>
        <label className="check" style={{ marginBottom: 18 }}>
          <input type="checkbox" name="grower" required />
          <span>제가 직접 기른 과일만 팔겠습니다.</span>
        </label>
        <button className="btn block">신청하기</button>
      </form>
    </div>
  );
}
