import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource-variable/noto-serif-kr";
import "@fontsource/parisienne/latin-400.css";
import "./style.css";

export const metadata: Metadata = {
  title: "밭에서온 | 제철 과일과 선물세트",
  description:
    "제철 과일을 고르고 선물하는 밭에서온 체험 매장입니다. 모든 상품과 농가는 가상이며 실제 결제와 배송은 이루어지지 않습니다.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };
export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
