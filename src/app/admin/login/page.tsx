import { redirect } from 'next/navigation';
import { adminLogin } from '@/lib/actions';
import { isAdmin } from '@/lib/session';
import { Msg } from '@/components/ui';

export const metadata = { title: '운영자 로그인' };

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await isAdmin()) redirect('/admin');
  const { error } = await searchParams;
  return (
    <div className="narrow" style={{ maxWidth: 420 }}>
      <h1 className="page-title">운영자</h1>
      <p className="page-sub">비밀번호는 프로젝트 폴더의 .env.local 파일에 있습니다.</p>
      <Msg error={error} />
      <form action={adminLogin} className="card">
        <div className="field"><label htmlFor="password">비밀번호</label><input id="password" name="password" type="password" required autoComplete="current-password" /></div>
        <button className="btn block">들어가기</button>
      </form>
    </div>
  );
}
