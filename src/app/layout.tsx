import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { CartLink } from '@/components/cart';
import { hasDemoData } from '@/lib/data';
import { PAYMENT_IS_TEST } from '@/lib/payment';
import { SITE_NAME } from '@/lib/format';

export const metadata: Metadata = {
  title: { default: `${SITE_NAME} | 농부가 직접 보내는 과일`, template: `%s | ${SITE_NAME}` },
  description: '중간 유통 없이 농부가 딴 과일을 농부가 직접 보냅니다.',
};
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const demo = hasDemoData();
  return (
    <html lang="ko">
      <body>
        {demo || PAYMENT_IS_TEST ? (
          <div className="demo-bar">
            {demo ? '지금 보이는 농가와 상품은 화면 확인용 예시이며 실제 농가가 아닙니다. ' : ''}
            {PAYMENT_IS_TEST ? '결제는 시험용이라 실제 돈이 나가지 않습니다.' : ''}
          </div>
        ) : null}
        <header className="header">
          <div className="wrap">
            <Link href="/" className="logo">{SITE_NAME}</Link>
            <nav className="nav">
              <Link href="/products">과일</Link>
              <Link href="/farmers">농부</Link>
              <Link href="/about">직거래 약속</Link>
            </nav>
            <div className="side">
              <Link href="/orders" className="hide-m">주문 조회</Link>
              <Link href="/farmer" className="hide-m">농부 센터</Link>
              <CartLink />
            </div>
          </div>
        </header>
        <main>{children}</main>
        <footer className="footer">
          <div className="wrap">
            <div className="links">
              <Link href="/about">직거래 약속</Link>
              <Link href="/about#refund">교환·환불 기준</Link>
              <Link href="/join">농가 입점 신청</Link>
              <Link href="/orders">주문 조회</Link>
              <Link href="/farmer">농부 센터</Link>
            </div>
            <p>{SITE_NAME}은 통신판매중개자이며 통신판매의 당사자가 아닙니다. 상품, 상품 정보, 거래에 관한 의무와 책임은 판매자인 각 농가에 있습니다.</p>
            <p>상호·대표자·사업자등록번호·통신판매업 신고번호·주소·고객센터 연락처는 사업자 등록을 마친 뒤 이 자리에 표시합니다.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
