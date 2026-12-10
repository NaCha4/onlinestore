import { CheckoutForm } from '@/components/cart';
import { placeOrder } from '@/lib/actions';

export const metadata = { title: '주문하기' };

export default async function Checkout({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="wrap">
      <h1 className="page-title">주문하기</h1>
      <p className="page-sub">회원 가입 없이 주문합니다. 주문번호와 휴대전화 번호로 언제든 조회할 수 있습니다.</p>
      <CheckoutForm action={placeOrder} error={error} />
    </div>
  );
}
