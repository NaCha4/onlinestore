import Link from 'next/link';
import { redirect } from 'next/navigation';
import { farmerLogin } from '@/lib/actions';
import { currentFarmer } from '@/lib/session';
import { hasDemoData } from '@/lib/data';
import { DEMO_PIN } from '@/lib/db';
import { Msg } from '@/components/ui';

export const metadata = { title: '농부 로그인' };

export default async function FarmerLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentFarmer()) redirect('/farmer');
  const { error } = await searchParams;
  const showDemo = process.env.NODE_ENV !== 'production' && hasDemoData();
  return (
    <div className="narrow" style={{ maxWidth: 460 }}>
      <h1 className="page-title">농부 센터</h1>
      <p className="page-sub">입점할 때 등록한 전화번호와 운영자에게 받은 인증번호로 들어옵니다.</p>
      <Msg error={error} />
      <form action={farmerLogin} className="card">
        <div className="field"><label htmlFor="phone">전화번호</label><input id="phone" name="phone" type="tel" required placeholder="010-0000-0000" autoComplete="tel" /></div>
        <div className="field"><label htmlFor="pin">인증번호 6자리</label><input id="pin" name="pin" type="password" inputMode="numeric" required maxLength={6} autoComplete="current-password" /></div>
        <button className="btn block">들어가기</button>
      </form>
      {showDemo ? (
        <div className="warn" style={{ marginTop: 16 }}>
          개발용 안내: 예시 농가는 전화번호 010-0000-0001 ~ 0005, 인증번호 {DEMO_PIN}으로 들어갈 수 있습니다. 실제 운영 전에 운영자 화면에서 예시 데이터를 지우세요.
        </div>
      ) : null}
      <p className="small muted" style={{ marginTop: 16 }}>아직 입점하지 않으셨나요? <Link href="/join" style={{ color: 'var(--green)', fontWeight: 600 }}>입점 신청하기</Link></p>
    </div>
  );
}
