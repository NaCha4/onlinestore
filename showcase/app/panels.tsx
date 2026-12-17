import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CircleCheck,
  MapPin,
  Minus,
  Plus,
  Star,
  Truck,
  X,
} from "lucide-react";
import { type Basket, type Product, type Order, menu, itemsFor, sum, image, won } from "./catalog";
import { type ProductActions, type Go, Categories, Empty, Favorite, Price } from "./browse";

export type Panel = "menu" | "detail" | "cart" | "checkout" | "done";
const titles = {
  menu: "카테고리",
  detail: "상품 상세",
  cart: "장바구니",
  checkout: "주문 확인",
  done: "체험 주문 완료",
};

export function PanelFrame({
  panel,
  close,
  back,
  children,
}: {
  panel: Panel;
  close: () => void;
  back?: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={"panel " + panel}
      ref={ref}
      aria-label={titles[panel]}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="panel-layout">
        <div className="panel-title">
          {back && (
            <button className="icon" aria-label="이전 단계" onClick={back}>
              <ArrowLeft />
            </button>
          )}
          <h2>{titles[panel]}</h2>
          <button className="icon" aria-label="닫기" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function CategoryPanel({ go }: { go: Go }) {
  return (
    <div className="panel-body menu-panel">
      <Categories go={go} />
      {(Object.keys(menu) as (keyof typeof menu)[]).map((id) => (
        <button key={id} onClick={() => go(id)}>
          {menu[id]}
          <ChevronRight size={18} />
        </button>
      ))}
    </div>
  );
}
function Qty({ value, change, label }: { value: number; change: (n: number) => void; label: string }) {
  return (
    <div className="qty">
      <button aria-label={label + " 수량 줄이기"} disabled={value <= 1} onClick={() => change(value - 1)}>
        <Minus size={15} />
      </button>
      <output>{value}</output>
      <button aria-label={label + " 수량 늘리기"} disabled={value >= 99} onClick={() => change(value + 1)}>
        <Plus size={15} />
      </button>
    </div>
  );
}
export function Detail({
  item,
  actions,
  buy,
  initialQty,
}: {
  item: Product;
  actions: ProductActions;
  buy: (n: number) => void;
  initialQty: number;
}) {
  const [n, setN] = useState(initialQty);
  return (
    <>
      <div className="panel-body">
        <div className="summary">
          <img src={image(item.id)} alt={item.name} />
          <div className="facts">
            <div className="farm-label">
              <MapPin size={16} />
              {item.region} · {item.farm}
            </div>
            <h2>
              {item.name} {item.unit}
            </h2>
            <div className="stars">
              <Star size={15} fill="currentColor" />
              <b>{item.rating}</b> 후기 {item.count}개
            </div>
            <Price item={item} />
            <p>{item.note}</p>
            <div className="ship">
              <Truck size={18} /> 무료배송 · 주문 후 1~2일 내 출고
            </div>
          </div>
        </div>
        <div className="extra">
          <div>
            <h3>맛있게 보관하는 법</h3>
            <p>{item.tip}</p>
          </div>
          <div>
            <h3>
              추천 후기 <small>예시</small>
            </h3>
            <p>“{item.review}”</p>
          </div>
        </div>
      </div>
      <div className="panel-actions">
        <div className="subtotal">
          <Qty value={n} change={setN} label={item.name} />
          <span>
            총 상품금액 <strong>{won(item.price * n)}</strong>
          </span>
        </div>
        <div className="button-row">
          <Favorite item={item} actions={actions} />
          <button className="outline" onClick={() => actions.add(item, n)}>
            장바구니 담기
          </button>
          <button className="solid" onClick={() => buy(n)}>
            바로 구매
          </button>
        </div>
      </div>
    </>
  );
}

export function ItemList({ items, change }: { items: Basket; change?: (p: Product, n: number) => void }) {
  return (
    <div className="items">
      {itemsFor(items).map((p) => (
        <div className="line" key={p.id}>
          <img src={image(p.id)} alt="" />
          <div>
            <h3>
              {p.name} {p.unit}
            </h3>
            {change ? (
              <Qty value={items[p.id]} label={p.name} change={(n) => change(p, n)} />
            ) : (
              <span>{items[p.id]}개</span>
            )}
          </div>
          <div>
            {change && (
              <button aria-label={p.name + " 삭제"} onClick={() => change(p, 0)}>
                <X size={18} />
              </button>
            )}
            <b>{won(p.price * items[p.id])}</b>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Cart({
  items,
  change,
  checkout,
  go,
}: {
  items: Basket;
  change: (p: Product, n: number) => void;
  checkout: () => void;
  go: Go;
}) {
  if (!itemsFor(items).length)
    return (
      <div className="panel-body">
        <Empty text="장바구니가 비어 있어요." go={go} />
      </div>
    );
  return (
    <>
      <div className="panel-body">
        <ItemList items={items} change={change} />
        <div className="shipping">
          <Truck size={18} /> 전 상품 무료배송
        </div>
      </div>
      <div className="panel-actions">
        <div className="subtotal">
          총 상품금액 <strong>{won(sum(items))}</strong>
        </div>
        <button className="solid" onClick={checkout}>
          주문하기
        </button>
      </div>
    </>
  );
}

export function Checkout({ items, submit }: { items: Basket; submit: () => void }) {
  return (
    <>
      <div className="panel-body">
        <div className="demo-note">체험용 주문이에요. 결제나 배송은 진행되지 않아요.</div>
        <div className="address">
          <h3>
            <MapPin size={17} />
            가상 배송지
          </h3>
          <b>김봄날 · 010-0000-0000</b>
          <p>가상시 열매구 햇살로 12, 101호</p>
        </div>
        <h3>주문 상품</h3>
        <ItemList items={items} />
        <div className="shipping">
          <Check size={16} /> 체험 결제 · 무료배송
        </div>
      </div>
      <div className="panel-actions">
        <button className="solid" onClick={submit}>
          {won(sum(items))} 체험 주문하기
        </button>
      </div>
    </>
  );
}
export function Complete({ order, go }: { order: Order; go: Go }) {
  return (
    <>
      <div className="panel-body success">
        <CircleCheck size={54} />
        <h2>체험 주문이 완료됐어요</h2>
        <p>주문번호 {order.number}</p>
        <ItemList items={order.items} />
        <p>실제 결제 및 발송은 이루어지지 않아요.</p>
      </div>
      <div className="panel-actions button-row">
        <button className="outline" onClick={() => go("orders")}>
          주문 내역
        </button>
        <button className="solid" onClick={() => go("home")}>
          쇼핑 계속하기
        </button>
      </div>
    </>
  );
}
