import Link from 'next/link';
import { requireFarmer } from '@/lib/session';
import { updateProfile } from '@/lib/actions';
import { FarmerNav } from '@/components/farmer-nav';
import { Msg } from '@/components/ui';

export const metadata = { title: '농장 소개' };

export default async function Profile({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const farmer = await requireFarmer();
  const { saved } = await searchParams;
  return (
    <div className="wrap">
      <FarmerNav name={farmer.name} current="/farmer/profile" />
      <div className="narrow" style={{ padding: 0, margin: 0 }}>
        <Msg notice={saved ? '저장했습니다.' : undefined} />
        <form action={updateProfile} className="card">
          <p className="muted small" style={{ marginBottom: 16 }}>
            {farmer.sido} {farmer.sigungu} · {farmer.owner} · 농장 이름과 지역, 전화번호는 운영자에게 요청해 바꿉니다. <Link href={`/farmers/${farmer.id}`} style={{ color: 'var(--green)', fontWeight: 600 }}>소비자에게 보이는 화면 보기</Link>
          </p>
          <div className="field"><label htmlFor="intro">한 줄 소개</label><input id="intro" name="intro" type="text" maxLength={100} defaultValue={farmer.intro} placeholder="예: 해발 400m 비탈밭에서 3대째 사과를 기릅니다." /></div>
          <div className="field"><label htmlFor="cultivation">기르는 방식</label><input id="cultivation" name="cultivation" type="text" maxLength={30} defaultValue={farmer.cultivation} placeholder="예: 저농약, 무농약, GAP 인증" /><p className="hint">인증을 받은 경우에만 인증 이름을 적어 주세요.</p></div>
          <div className="field"><label htmlFor="story">농장 이야기</label><textarea id="story" name="story" maxLength={2000} defaultValue={farmer.story} style={{ minHeight: 180 }} placeholder="어떻게 기르고 어떻게 골라 보내는지 적어 주세요. 소비자가 가장 많이 읽는 글입니다." /></div>
          <button className="btn">저장</button>
        </form>
      </div>
    </div>
  );
}
