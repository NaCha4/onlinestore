// 결제 연결 지점.
// 지금은 실제 돈이 오가지 않는 시험용이다. 결제대행사(토스페이먼츠, 포트원 등)와 계약한 뒤
// 이 두 함수만 그 회사의 결제 승인·취소 호출로 바꾸면 주문 흐름은 그대로 쓸 수 있다.
// 농부에게 판매 대금을 나눠 주는 것은 결제대행사의 지급대행 기능으로 해야 한다.
// (사이트가 돈을 직접 받았다가 나눠 주면 전자금융업 등록 대상이 된다.)

export const PAYMENT_IS_TEST = true;

type Result = { ok: true; paymentId: string } | { ok: false; message: string };

export async function requestPayment(input: { orderNo: string; amount: number; buyerName: string }): Promise<Result> {
  if (input.amount <= 0) return { ok: false, message: '결제 금액이 올바르지 않습니다.' };
  return { ok: true, paymentId: `test_${input.orderNo}` };
}

export async function refundPayment(_input: { orderNo: string; amount: number }): Promise<Result> {
  return { ok: true, paymentId: `test_refund_${_input.orderNo}` };
}
