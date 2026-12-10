import Link from 'next/link';
import { redirect } from 'next/navigation';
import { autoConfirm, getOrder, orderShipments, shipmentItems } from '@/lib/data';
import { cancelOrder, confirmReceipt, writeReview } from '@/lib/actions';
import { ClearCart } from '@/components/cart';
import { Msg, StatusPill } from '@/components/ui';
import { won, dateText, phoneText } from '@/lib/format';

export const metadata = { title: '주문 내역' };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ orderNo: string }>; searchParams: Promise<{ k?: string; paid?: string; error?: string }> }) {
  const { orderNo } = await params;
  const { k, paid, error } = await searchParams;
  autoConfirm();
  const order = getOrder(orderNo);
  if (!order || order.view_key !== k) redirect('/orders');
  if (order.status === '결제대기') redirect(`/pay/${order.order_no}?k=${order.view_key}`);
  const shipments = orderShipments(order.id);
  const canCancel = order.status === '결제완료' && shipments.every((s) => s.status === '결제완료');
  const hidden = (<><input type="hidden" name="orderNo" value={order.order_no} /><input type="hidden" name="k" value={order.view_key} /></>);

  return (
    <div className="narrow">
      {paid ? <ClearCart /> : null}
      <h1 className="page-title">{paid ? '주문이 접수됐습니다' : '주문 내역'}</h1>
      <p className="page-sub">주문번호 <b>{order.order_no}</b> · {dateText(order.created_at)} · 이 번호와 휴대전화 번호로 다시 조회할 수 있습니다.</p>
      <Msg error={error} notice={paid ? '농부에게 주문을 알렸습니다. 발송하면 이 화면에 운송장 번호가 표시됩니다.' : undefined} />
      {order.status === '취소' ? <div className="warn">취소된 주문입니다.</div> : null}

      <div className="stack">
        {shipments.map((s) => {
          const items = shipmentItems(s.id);
          return (
            <div className="card" key={s.id}>
              <div className="inline" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ fontSize: 17 }}><Link href={`/farmers/${s.farmer_id}`}>{s.farmer_name}</Link></h3>
                <StatusPill status={s.status} />
              </div>
              {items.map((i) => (
                <div key={i.id} style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 12 }}>
                  <div className="inline" style={{ justifyContent: 'space-between' }}>
                    <span><Link href={`/products/${i.product_id}`}><b>{i.title}</b></Link> <span className="muted">· {i.option_label} × {i.qty}</span></span>
                    <b>{won(i.price * i.qty)}</b>
                  </div>
                  {s.status === '구매확정' && !i.reviewed ? (
                    <form action={writeReview} style={{ marginTop: 12 }}>
                      {hidden}
                      <input type="hidden" name="itemId" value={i.id} />
                      <div className="inline" style={{ marginBottom: 8 }}>
                        <label htmlFor={`rating-${i.id}`} style={{ margin: 0 }}>별점</label>
                        <select id={`rating-${i.id}`} name="rating" defaultValue="5">
                          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} {n}점</option>)}
                        </select>
                      </div>
                      <textarea name="body" required minLength={5} maxLength={1000} placeholder="맛, 신선도, 포장 상태를 알려 주세요. 농부가 직접 읽습니다." />
                      <button className="btn sm" style={{ marginTop: 8 }}>후기 남기기</button>
                    </form>
                  ) : null}
                  {s.status === '구매확정' && i.reviewed ? <p className="small muted" style={{ marginTop: 6 }}>후기를 남겼습니다. 고맙습니다.</p> : null}
                </div>
              ))}
              <div style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 12 }} className="small">
                {s.status === '결제완료' ? <p className="muted">농부가 주문을 확인하고 발송을 준비하고 있습니다.</p> : null}
                {s.tracking_no ? <p>{s.carrier} <b>{s.tracking_no}</b> · {dateText(s.shipped_at)} 발송</p> : null}
                {s.status === '배송중' ? (
                  <form action={confirmReceipt} style={{ marginTop: 10 }}>
                    {hidden}
                    <input type="hidden" name="shipmentId" value={s.id} />
                    <button className="btn sm">잘 받았어요</button>
                    <p className="hint">받은 과일에 문제가 있으면 누르지 말고 농부에게 먼저 연락해 주세요. 발송 후 7일이 지나면 자동으로 받은 것으로 처리됩니다.</p>
                  </form>
                ) : null}
                {s.status !== '취소' ? <p className="muted" style={{ marginTop: 6 }}>문의: {s.farmer_name} {phoneText(s.farmer_phone)}</p> : null}
              </div>
            </div>
          );
        })}

        <div className="card">
          <h3 style={{ fontSize: 17, marginBottom: 10 }}>받는 분</h3>
          <p>{order.buyer_name} · {phoneText(order.buyer_phone)}</p>
          <p>{order.zip ? `(${order.zip}) ` : ''}{order.address} {order.address2}</p>
          {order.memo ? <p className="muted">남긴 말: {order.memo}</p> : null}
          <div style={{ borderTop: '1px solid var(--line)', margin: '14px 0' }} />
          <div className="sum">
            <span>상품 금액</span><span>{won(order.items_total)}</span>
            <span>배송비</span><span>{order.shipping_total === 0 ? '무료' : won(order.shipping_total)}</span>
            <span className="big">결제 금액</span><span className="big">{won(order.total)}</span>
          </div>
          {canCancel ? (
            <form action={cancelOrder} style={{ marginTop: 16 }}>
              {hidden}
              <button className="btn gray block">주문 취소하고 환불받기</button>
              <p className="hint">농부가 발송하기 전까지 취소할 수 있습니다.</p>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}
