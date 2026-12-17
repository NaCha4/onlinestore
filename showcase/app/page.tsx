"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronRight, Star } from "lucide-react";
import {
  categories,
  fruit,
  image,
  pages,
  products,
  type Page,
  type Product,
  type Order,
  type Basket,
  itemsFor,
  sum,
  won,
} from "./catalog";
import {
  Categories,
  Empty,
  FarmStories,
  Footer,
  Grid,
  Header,
  Heading,
  Hero,
  SearchBar,
  type Go,
  type ProductActions,
} from "./browse";
import {
  Cart,
  CategoryPanel,
  Checkout,
  Complete,
  Detail,
  ItemList,
  PanelFrame,
  type Panel,
} from "./panels";

type ShopData = { basket: Basket; saved: string[]; orders: Order[] };
const key = "bat-demo-v1";
const initial: ShopData = { basket: {}, saved: [], orders: [] };
const best = products.slice(0, 8);
const gifts = products.filter((p) => p.category === "gift");
function route() {
  const [name, q] = location.hash.slice(1).split("?");
  const page = Object.hasOwn(pages, name) ? (name as Page) : "home";
  const query = page === "search" ? (new URLSearchParams(q).get("q") || "").slice(0, 50) : "";
  return { page, query };
}
function catalog(page: Page, query: string, saved: string[]) {
  switch (page) {
    case "best":
      return best;
    case "all":
      return products;
    case "season":
      return products.filter((p) => p.winter);
    case "saved":
      return products.filter((p) => saved.includes(p.id));
    case "search":
      return products.filter((p) =>
        [p.name, fruit[p.category], p.unit, p.region, p.farm]
          .join("")
          .replaceAll(" ", "")
          .includes(query.replaceAll(" ", "")),
      );
    default:
      return products.filter((p) => p.category === page);
  }
}
export default function Store() {
  const [{ page, query }, setRoute] = useState<{ page: Page; query: string }>({ page: "home", query: "" });
  const [sort, setSort] = useState("추천순");
  const [data, setData] = useState<ShopData>(initial);
  const [ready, setReady] = useState(false);
  const { basket, saved, orders } = data;
  const [panel, setPanel] = useState<Panel | null>(null);
  const [selected, setSelected] = useState(products[0]);
  const [direct, setDirect] = useState<Basket | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    function update() {
      setRoute(route());
      setPanel(null);
      setSort("추천순");
      setToast("");
      window.scrollTo(0, 0);
    }
    update();
    window.addEventListener("hashchange", update);
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const stored = JSON.parse(raw);
        if (stored?.basket && Array.isArray(stored.saved) && Array.isArray(stored.orders)) setData(stored);
      }
    } catch {
      /* Private browsing may restrict storage. */
    }
    setReady(true);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch {
        /* Keep shopping in memory. */
      }
  }, [ready, data]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2700);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const go: Go = (to, q = "") => {
    const hash = "#" + to + (q ? "?" + new URLSearchParams({ q }) : "");
    setPanel(null);
    setToast("");
    if (location.hash === hash) {
      setSort("추천순");
      window.scrollTo(0, 0);
    } else location.hash = hash;
  };
  function open(p: Panel) {
    setToast("");
    setPanel(p);
  }
  const show = (p: Product) => {
    setDirect(null);
    setSelected(p);
    open("detail");
  };
  function change(p: Product, n: number) {
    const next = { ...basket };
    if (n === 0) delete next[p.id];
    else next[p.id] = Math.min(n, 99);
    setData({ ...data, basket: next });
  }
  const actions: ProductActions = {
    show,
    saved,
    like(id) {
      const liked = saved.includes(id);
      setData({ ...data, saved: liked ? saved.filter((i) => i !== id) : [...saved, id] });
    },
    add(p, n) {
      const total = (basket[p.id] || 0) + n;
      change(p, total);
      setPanel(null);
      setToast(total > 99 ? "상품별로 최대 99개까지 담을 수 있어요." : "장바구니에 담았어요.");
    },
  };
  function submit() {
    const items = direct || basket;
    if (!itemsFor(items).length) return;
    const now = new Date();
    const order = {
      number: "ON-" + now.getTime().toString().slice(-9),
      date: now.toLocaleDateString("ko-KR"),
      items,
    };
    setData({ ...data, basket: direct ? basket : {}, orders: [order, ...orders] });
    open("done");
  }

  const list = [...catalog(page, query, saved)];
  if (sort === "낮은 가격순") list.sort((a, b) => a.price - b.price);
  if (sort === "높은 가격순") list.sort((a, b) => b.price - a.price);
  if (sort === "후기 많은순") list.sort((a, b) => b.count - a.count);
  return (
    <>
      <Header
        go={go}
        page={page}
        search={query}
        count={itemsFor(basket).reduce((n, p) => n + basket[p.id], 0)}
        cart={() => open("cart")}
        openMenu={() => open("menu")}
      />
      <main>
        {page === "home" ? (
          <>
            <Hero go={go} show={show} />
            <div className="container">
              <Categories go={go} />
              <section className="collection">
                <Heading title="이번 주 베스트" go={go} to="best" />
                <Grid list={best.slice(0, 4)} actions={actions} rank />
              </section>
              <button className="gift-banner" onClick={() => go("gift")}>
                <img src={image("gift-wide")} alt="" loading="lazy" />
                <span>
                  <i className="signature">Special Gift</i>
                  <b>마음을 전하는 과일 선물</b>
                  <small>
                    선물세트 보기 <ArrowRight size={16} />
                  </small>
                </span>
              </button>
              <section className="collection">
                <Heading title="정성 담은 선물세트" go={go} to="gift" />
                <Grid list={gifts} actions={actions} />
              </section>
              <section className="collection reviews">
                <h2>먼저 맛본 분들의 후기</h2>
                <div>
                  {[products[0], products[1], gifts[2]].map((p) => (
                    <button key={p.id} onClick={() => show(p)}>
                      <div className="rating">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} size={15} fill="currentColor" />
                        ))}
                      </div>
                      <p>{p.review}</p>
                      <div>
                        <img loading="lazy" src={image(p.id)} alt="" />
                        {p.name}
                        <ChevronRight size={15} />
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </>
        ) : (
          <div className="container inner-page">
            <h1>{pages[page]}</h1>
            {page === "farms" ? (
              <>
                <p className="muted">밭에서온의 가상 농가 세 곳을 소개합니다.</p>
                <FarmStories show={show} />
              </>
            ) : page === "orders" ? (
              <div className="order-history">
                {orders.length === 0 ? (
                  <Empty go={go} text="아직 체험 주문 내역이 없어요." />
                ) : (
                  <>
                    <p className="muted">
                      이 브라우저에 저장된 체험 주문입니다. 실제 결제나 배송은 이루어지지 않아요.
                    </p>
                    {orders.map((o) => (
                      <section key={o.number}>
                        <div className="subtotal">
                          <b>{o.date}</b>
                          <span>주문번호 {o.number}</span>
                        </div>
                        <ItemList items={o.items} />
                        <div className="subtotal">
                          체험 주문 완료<strong>{won(sum(o.items))}</strong>
                        </div>
                      </section>
                    ))}
                  </>
                )}
              </div>
            ) : (
              <>
                {page === "search" && (
                  <div className="query">
                    <SearchBar go={go} initial={query} focus={!query} key={query} />
                    {!query && (
                      <div className="popular">
                        인기 검색어
                        {["딸기", "제주", "선물세트"].map((q) => (
                          <button key={q} onClick={() => go("search", q)}>
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {(page === "all" || Object.hasOwn(fruit, page)) && (
                  <div className="filters">
                    {(["all", ...categories] as Page[]).map((id) => (
                      <button key={id} aria-pressed={id === page} onClick={() => go(id)}>
                        {id === "all" ? "전체" : pages[id]}
                      </button>
                    ))}
                  </div>
                )}
                <div className="sort">
                  <span>
                    {query && <b>‘{query}’ 검색 결과　</b>}총 {list.length}개
                  </span>
                  {list.length > 1 && (
                    <select aria-label="정렬" value={sort} onChange={(e) => setSort(e.target.value)}>
                      {["추천순", "낮은 가격순", "높은 가격순", "후기 많은순"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  )}
                </div>
                {list.length ? (
                  <Grid actions={actions} list={list} rank={page === "best" && sort === "추천순"} />
                ) : (
                  <Empty
                    text={
                      page === "saved"
                        ? "찜한 상품이 없어요. 하트를 눌러 담아 보세요."
                        : "일치하는 상품이 없어요. 다른 검색어를 입력해 주세요."
                    }
                    go={go}
                  />
                )}
              </>
            )}
          </div>
        )}
      </main>
      <Footer go={go} />
      {panel && (
        <PanelFrame
          panel={panel}
          key={panel}
          close={() => setPanel(null)}
          back={panel === "checkout" ? () => open(direct ? "detail" : "cart") : undefined}
        >
          {panel === "menu" && <CategoryPanel go={go} />}
          {panel === "detail" && (
            <Detail
              item={selected}
              initialQty={direct?.[selected.id] || 1}
              actions={actions}
              buy={(n) => {
                setDirect({ [selected.id]: n });
                open("checkout");
              }}
            />
          )}
          {panel === "cart" && (
            <Cart
              items={basket}
              change={change}
              go={go}
              checkout={() => {
                setDirect(null);
                open("checkout");
              }}
            />
          )}
          {panel === "checkout" && <Checkout items={direct || basket} submit={submit} />}
          {panel === "done" && <Complete order={orders[0]} go={go} />}
        </PanelFrame>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
          <button onClick={() => open("cart")}>장바구니 보기</button>
        </div>
      )}
    </>
  );
}
