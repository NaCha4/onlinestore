import { lookupOrder } from '@/lib/actions';
import { Msg } from '@/components/ui';

export const metadata = { title: '주문 조회' };

export default async function Orders({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="narrow">
      <h1 className="page-title">주문 조회</h1>
      <p className="page-sub">주문할 때 받은 주문번호와 휴대전화 번호를 적어 주세요.</p>
      <Msg error={error} />
      <form action={lookupOrder} className="card">
        <div className="field"><label htmlFor="orderNo">주문번호</label><input id="orderNo" name="orderNo" type="text" required placeholder="261209-123456" /></div>
        <div className="field"><label htmlFor="phone">휴대전화</label><input id="phone" name="phone" type="tel" required placeholder="010-0000-0000" /></div>
        <button className="btn block">조회하기</button>
      </form>
    </div>
  );
}
