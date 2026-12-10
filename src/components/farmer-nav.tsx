import Link from 'next/link';
import { logout } from '@/lib/actions';

const TABS = [
  ['/farmer', '주문'],
  ['/farmer/products', '상품'],
  ['/farmer/reviews', '후기'],
  ['/farmer/settlement', '정산'],
  ['/farmer/profile', '농장 소개'],
] as const;

export function FarmerNav({ name, current }: { name: string; current: string }) {
  return (
    <>
      <div className="inline" style={{ justifyContent: 'space-between', marginTop: 36 }}>
        <h1 style={{ fontSize: 26 }}>{name}</h1>
        <form action={logout}><button className="btn gray sm">로그아웃</button></form>
      </div>
      <nav className="tabs">
        {TABS.map(([href, label]) => <Link key={href} href={href} className={current === href ? 'on' : ''}>{label}</Link>)}
      </nav>
    </>
  );
}
