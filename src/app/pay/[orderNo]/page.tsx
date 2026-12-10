import { redirect } from 'next/navigation';
import { getOrder } from '@/lib/data';
import { payOrder, cancelOrder } from '@/lib/actions';
import { Msg } from '@/components/ui';
import { won } from '@/lib/format';
import { PAYMENT_IS_TEST } from '@/lib/payment';

export const metadata = { title: '결제' };

export default async function Pay({ params, searchParams }: { params: Promise<{ orderNo: string }>; searchParams: Promise<{ k?: string; error?: string }> }) {
  const { orderNo } = await params;
  const { k, error } = await searchParams;
  const order = getOrder(orderNo);
  if (!order || order.view_key !== k) redirect('/orders');
  if (order.status !== '결제대기') redirect(`/orders/${order.order_no}?k=${order.view_key}`);
  return (
    <div className="narrow">
      <h1 className="page-title">결제</h1>
      <p className="page-sub">주문번호 {order.order_no}</p>
      <Msg error={error} />
      <div className="card">
        {PAYMENT_IS_TEST ? (
          <div className="warn">시험용 결제입니다. 버튼을 눌러도 실제 돈은 나가지 않고, 주문만 결제 완료 상태가 됩니다. 결제대행사와 계약한 뒤 이 자리에 카드·간편결제 창이 붙습니다.</div>
        ) : null}
        <div className="sum">
          <span>상품 금액</span><span>{won(order.items_total)}</span>
          <span>배송비</span><span>{order.shipping_total === 0 ? '무료' : won(order.shipping_total)}</span>
          <span className="big">결제할 금액</span><span className="big">{won(order.total)}</span>
        </div>
        <form action={payOrder} style={{ marginTop: 20 }}>
          <input type="hidden" name="orderNo" value={order.order_no} />
          <input type="hidden" name="k" value={order.view_key} />
          <button className="btn block">{won(order.total)} 결제하기</button>
        </form>
        <form action={cancelOrder} style={{ marginTop: 10 }}>
          <input type="hidden" name="orderNo" value={order.order_no} />
          <input type="hidden" name="k" value={order.view_key} />
          <button className="btn gray block">주문 취소</button>
        </form>
      </div>
    </div>
  );
}
