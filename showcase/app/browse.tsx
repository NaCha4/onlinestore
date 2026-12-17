import { useRef, useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Heart,
  Star,
  ShoppingBag,
  Plus,
  Search,
  UserRound,
  Menu,
  House,
  LayoutGrid,
  PackageOpen,
  Gift,
  Leaf,
} from "lucide-react";
import {
  categories,
  fruit,
  slides,
  menu,
  image,
  won,
  discount,
  type Product,
  type Page,
  farms,
  findProduct,
} from "./catalog";

export type Go = (page: Page, query?: string) => void;
export type ProductActions = {
  saved: string[];
  like: (id: string) => void;
  show: (product: Product) => void;
  add: (product: Product, quantity: number) => void;
};

function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 40 40" width="36" height="36" fill="currentColor" aria-hidden>
        <path d="M19 12C1 4-4 32 13 38c5 2 6-1 11 0 15 4 22-33 2-27z" />
        <path d="M19 10C17 3 13 1 7 2c1 6 5 9 12 8Zm2 0c9 0 13-4 14-10C25 0 21 4 21 10Z" />
        <path d="M8 24q1-7 6-7" stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </svg>
      밭에서온
    </span>
  );
}

export function SearchBar({
  go,
  initial = "",
  focus = false,
}: {
  go: Go;
  initial?: string;
  focus?: boolean;
}) {
  const [value, setValue] = useState(initial);
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        go("search", value.trim());
      }}
    >
      <input
        type="search"
        autoFocus={focus}
        aria-label="상품 검색"
        placeholder="어떤 과일을 찾으세요?"
        maxLength={50}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <button aria-label="검색" type="submit">
        <Search size={21} />
      </button>
    </form>
  );
}

export function Header({
  go,
  page,
  search,
  count,
  cart,
  openMenu,
}: {
  go: Go;
  page: Page;
  search: string;
  count: number;
  cart: () => void;
  openMenu: () => void;
}) {
  return (
    <>
      <header className="topbar">
        <div className="container header-inner">
          <button className="mobile icon menu-btn" aria-label="메뉴 열기" onClick={openMenu}>
            <Menu />
          </button>
          <button className="brand-btn" aria-label="밭에서온 홈" onClick={() => go("home")}>
            <Brand />
          </button>
          <nav className="wide main-links" aria-label="주 메뉴">
            {(Object.keys(menu) as (keyof typeof menu)[]).map((key) => (
              <button key={key} onClick={() => go(key)} aria-current={key === page ? "page" : undefined}>
                {menu[key]}
              </button>
            ))}
          </nav>
          <div className="header-tools">
            <div className="wide">
              <SearchBar key={page + search} go={go} initial={search} />
            </div>
            <button className="icon mobile" onClick={() => go("search")} aria-label="검색 열기">
              <Search />
            </button>
            <button
              className="icon wide"
              onClick={() => go("saved")}
              aria-label="찜한 상품"
              aria-current={page === "saved" ? "page" : undefined}
            >
              <Heart />
            </button>
            <button className="icon" onClick={cart} aria-label={"장바구니 " + count + "개"}>
              <ShoppingBag />
              {count > 0 && <span className="counter">{count}</span>}
            </button>
            <button
              className="icon wide"
              onClick={() => go("orders")}
              aria-label="내 주문 내역"
              aria-current={page === "orders" ? "page" : undefined}
            >
              <UserRound />
            </button>
          </div>
        </div>
      </header>
      <nav className="mobile bottom-nav" aria-label="빠른 메뉴">
        <button onClick={() => go("home")} aria-current={page === "home" ? "page" : undefined}>
          <House />홈
        </button>
        <button onClick={openMenu}>
          <LayoutGrid />
          카테고리
        </button>
        <button onClick={() => go("gift")} aria-current={page === "gift" ? "page" : undefined}>
          <Gift />
          선물세트
        </button>
        <button onClick={() => go("saved")} aria-current={page === "saved" ? "page" : undefined}>
          <Heart />찜
        </button>
        <button onClick={() => go("orders")} aria-current={page === "orders" ? "page" : undefined}>
          <UserRound />
          주문내역
        </button>
      </nav>
    </>
  );
}

export function Hero({ go, show }: { go: Go; show: ProductActions["show"] }) {
  const [index, setIndex] = useState(0);
  const touch = useRef<[number, number] | null>(null);
  const slide = slides[index];
  const step = (delta: number) => setIndex((i) => (i + delta + slides.length) % slides.length);
  return (
    <section
      className={"hero " + slide.id}
      aria-label="이달의 추천"
      aria-roledescription="캐러셀"
      onTouchStart={(e) => {
        touch.current = [e.touches[0].clientX, e.touches[0].clientY];
      }}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const dx = e.changedTouches[0].clientX - touch.current[0],
          dy = e.changedTouches[0].clientY - touch.current[1];
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <picture key={slide.id} className="campaign">
        <source media="(max-width: 650px)" srcSet={image(slide.id + "-small")} />
        <img src={image(slide.id + "-wide")} alt="" fetchPriority="high" />
      </picture>
      <div className="container lead">
        <div aria-live="polite" aria-atomic="true">
          <div className="signature">{slide.sign}</div>
          <h1>
            {slide.line}
            <br />
            {slide.title}
          </h1>
          <p>{slide.description}</p>
          <button
            className="hero-link"
            onClick={() => (slide.id === "gift" ? go("gift") : show(findProduct(slide.id)))}
          >
            상품 보러가기 <ArrowRight size={18} />
          </button>
        </div>
        <div className="controls">
          <span>0{index + 1}</span>
          <div className="track">
            <div style={{ transform: "translateX(" + index * 100 + "%)" }} />
          </div>
          <span>0{slides.length}</span>
          <button aria-label="이전 배너" onClick={() => step(-1)}>
            <ChevronLeft size={19} />
          </button>
          <button aria-label="다음 배너" onClick={() => step(1)}>
            <ChevronRight size={19} />
          </button>
        </div>
      </div>
    </section>
  );
}

export function Categories({ go }: { go: Go }) {
  return (
    <nav className="categories" aria-label="과일 종류">
      {categories.map((id) => (
        <button key={id} onClick={() => go(id)}>
          <span>
            <img alt="" src={image("icon-" + id)} />
          </span>
          {fruit[id]}
        </button>
      ))}
    </nav>
  );
}

export function Heading({ title, to, go }: { title: string; to: Page; go: Go }) {
  return (
    <div className="heading">
      <h2>{title}</h2>
      <button onClick={() => go(to)}>
        전체보기 <ChevronRight size={17} />
      </button>
    </div>
  );
}

export function Price({ item }: { item: Product }) {
  return (
    <div className="price">
      <strong>{discount(item)}%</strong>
      <b>{won(item.price)}</b>
      <del>{won(item.before)}</del>
    </div>
  );
}
export function Favorite({ item, actions }: { item: Product; actions: ProductActions }) {
  const active = actions.saved.includes(item.id);
  return (
    <button
      className="favorite"
      onClick={() => actions.like(item.id)}
      aria-label={item.name + " 찜"}
      aria-pressed={active}
    >
      <Heart fill={active ? "currentColor" : "none"} />
    </button>
  );
}
export function Grid({
  list,
  actions,
  rank = false,
}: {
  list: Product[];
  actions: ProductActions;
  rank?: boolean;
}) {
  return (
    <div className="products">
      {list.map((p, i) => (
        <article key={p.id} className="product">
          <div className="product-cover">
            <button className="photo" onClick={() => actions.show(p)} aria-label={p.name + " 상세 보기"}>
              <img src={image(p.id)} alt={p.name} loading="lazy" />
            </button>
            {rank && <span className="rank">{String(i + 1).padStart(2, "0")}</span>}
            <Favorite item={p} actions={actions} />
            <button
              className="quick"
              onClick={() => actions.add(p, 1)}
              aria-label={p.name + " 장바구니 담기"}
            >
              <ShoppingBag size={20} />
              <Plus size={11} strokeWidth={3} />
            </button>
          </div>
          <button className="product-info" onClick={() => actions.show(p)}>
            <span className="source">{p.farm}</span>
            <h3>
              {p.name} <span>{p.unit}</span>
            </h3>
            <Price item={p} />
            <div className="stars">
              <Star size={14} fill="currentColor" />
              <b>{p.rating}</b> ({p.count}) <span>무료배송</span>
            </div>
          </button>
        </article>
      ))}
    </div>
  );
}

export function FarmStories({ show }: { show: ProductActions["show"] }) {
  return (
    <div className="stories">
      {farms.map((f) => {
        const item = findProduct(f.id);
        return (
          <article key={f.id}>
            <img src={image(f.id === "apple" ? f.id : f.id + "-small")} alt={item.name} loading="lazy" />
            <div>
              <small>
                <Leaf size={15} />
                {item.region} · {item.farm}
              </small>
              <h2>{f.title}</h2>
              <p>{f.story}</p>
              <button className="text-link" onClick={() => show(item)}>
                농가 상품 보기 <ArrowRight size={16} />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
export function Empty({ text, go }: { text: string; go: Go }) {
  return (
    <div className="empty">
      <PackageOpen size={44} />
      <p>{text}</p>
      <button className="solid" onClick={() => go("all")}>
        전체상품 보기
      </button>
    </div>
  );
}
export function Footer({ go }: { go: Go }) {
  return (
    <footer>
      <div className="container">
        <button onClick={() => go("home")}>
          <Brand />
        </button>
        <div className="foot-links">
          <button onClick={() => go("farms")}>농가 이야기</button>
          <button onClick={() => go("orders")}>주문 내역</button>
          <button onClick={() => go("saved")}>찜한 상품</button>
        </div>
        <p>
          밭에서온 체험 매장입니다. 모든 농가와 상품, 주문, 후기는 가상이며 실제 결제나 배송은 이루어지지
          않습니다.
        </p>
        <small>© 밭에서온</small>
      </div>
    </footer>
  );
}
