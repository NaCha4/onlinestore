import { CartView } from '@/components/cart';
import { Msg } from '@/components/ui';

export const metadata = { title: '장바구니' };

export default async function Cart({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="wrap">
      <h1 className="page-title">장바구니</h1>
      <p className="page-sub">농부마다 따로 포장해서 보냅니다.</p>
      <Msg error={error} />
      <CartView />
    </div>
  );
}
