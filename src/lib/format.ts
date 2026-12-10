/** 사이트 이름 (임시). 바꾸려면 이 한 줄만 고치면 된다. */
export const SITE_NAME = '밭에서온';

export const won =(n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`;

export const FRUITS: Record<string, { name: string; emoji: string; bg: string }> = {
  apple: { name: '사과', emoji: '🍎', bg: '#fde7e2' },
  pear: { name: '배', emoji: '🍐', bg: '#eef3d6' },
  grape: { name: '포도', emoji: '🍇', bg: '#ebe4f5' },
  peach: { name: '복숭아', emoji: '🍑', bg: '#fde6de' },
  plum: { name: '자두', emoji: '🟣', bg: '#f1e2ee' },
  persimmon: { name: '감', emoji: '🟠', bg: '#fdebd6' },
  mandarin: { name: '감귤', emoji: '🍊', bg: '#fdeccf' },
  mandarin_hybrid: { name: '만감류', emoji: '🍊', bg: '#fde5c4' },
  strawberry: { name: '딸기', emoji: '🍓', bg: '#fde2e4' },
  korean_melon: { name: '참외', emoji: '🍈', bg: '#fbf2c6' },
  watermelon: { name: '수박', emoji: '🍉', bg: '#e0f1dc' },
  melon: { name: '멜론', emoji: '🍈', bg: '#e6f2d9' },
  blueberry: { name: '블루베리', emoji: '🫐', bg: '#e1e7f6' },
  cherry: { name: '체리', emoji: '🍒', bg: '#fbdfe2' },
  kiwi: { name: '키위', emoji: '🥝', bg: '#e7f0d4' },
  other: { name: '기타', emoji: '🧺', bg: '#f1ece2' },
};
export const fruitOf = (id: string) => FRUITS[id] ?? FRUITS.other;

export const GRADES = ['선물용', '가정용', '못난이'] as const;

export const dateText = (iso: string | null | undefined) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
};

export const phoneDigits = (s: string) => s.replace(/\D/g, '');
export const phoneText = (s: string) => {
  const p = phoneDigits(s);
  if (p.startsWith('02')) return p.replace(/^(02)(\d{3,4})(\d{4})$/, '$1-$2-$3');
  return p.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
};

/** 발송 예정 안내: "주문 후 1~3일 안에 발송" */
export const shipText = (min: number, max: number) =>
  min === max ? `주문 후 ${max}일 안에 발송` : `주문 후 ${min}~${max}일 안에 발송`;

/** 제철 달 표시 (11, 2) -> "11월~2월" */
export const seasonText = (start: number | null, end: number | null) =>
  start && end ? (start === end ? `${start}월` : `${start}월~${end}월`) : '';

export const inSeason = (start: number | null, end: number | null, month = new Date().getMonth() + 1) => {
  if (!start || !end) return true;
  return start <= end ? month >= start && month <= end : month >= start || month <= end;
};
