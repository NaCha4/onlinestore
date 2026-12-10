// data/farms.json에서 "지금 전화해서 입점을 권할 수 있는 농가"만 추려 data/outreach.csv를 만든다.
// 사용: node scripts/build-outreach.mjs
//
// 선별 기준
//   제외: 전화번호가 없거나 형식이 깨진 곳, 생산자와 판매자가 다른 곳, 도소매·유통업으로 표기된 곳
//   A: 지금(12~2월) 택배로 팔 수 있는 품목이 있고, 생산자 여부에 의심 표시가 없는 곳
//   B: 생산자 여부에 의심 표시는 없지만 지금은 출하철이 아닌 곳 (제철 2~3개월 전에 연락)
//   C: 통화로 먼저 확인할 것이 있는 곳 (직접 재배 여부, 오래된 출처, 가공품 위주)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { farms } = JSON.parse(readFileSync(join(root, 'data', 'farms.json'), 'utf8'));

const ITEM_NAMES = {
  apple: '사과', pear: '배', grape: '포도', peach: '복숭아', plum: '자두', persimmon: '감',
  mandarin: '감귤', mandarin_hybrid: '만감류', strawberry: '딸기', korean_melon: '참외',
  watermelon: '수박', melon: '멜론', blueberry: '블루베리', cherry: '체리', kiwi: '키위',
  maesil: '매실', fig: '무화과', apricot: '살구', jujube: '대추', yuzu: '유자',
  pomegranate: '석류', berries_other: '기타 베리', tropical: '아열대 과일', other: '기타',
};
// 12~2월에 생과를 택배로 낼 수 있는 품목 (수확 중이거나 저장 출하)
const IN_SEASON = new Set(['strawberry', 'mandarin', 'mandarin_hybrid', 'kiwi', 'apple', 'pear', 'persimmon']);
// 품목별로 연락을 시작하기 좋은 달 (출하 시작 두세 달 전)
const CONTACT_MONTH = {
  korean_melon: '1월', cherry: '3월', maesil: '3월', blueberry: '3월', apricot: '4월', peach: '4월',
  plum: '4월', watermelon: '4월', melon: '4월', tropical: '4월', berries_other: '4월', grape: '5월',
  fig: '6월', jujube: '7월', pomegranate: '8월', yuzu: '9월',
};

const digits = (s) => String(s ?? '').replace(/\D/g, '');
const firstPhone = (f) => digits(String(f.contact?.phone ?? '').split(/[,/~]| 또는 /)[0]);
const phoneOk = (p) => /^0\d{8,10}$/.test(p) || /^050\d{8,9}$/.test(p) || /^1[5-8]\d{6}$/.test(p);
const fmtPhone = (p) => {
  if (/^02/.test(p)) return p.replace(/^(02)(\d{3,4})(\d{4})$/, '$1-$2-$3');
  if (/^1[5-8]/.test(p)) return p.replace(/^(\d{4})(\d{4})$/, '$1-$2');
  if (/^050/.test(p)) return p.replace(/^(\d{4})(\d{3,4})(\d{4})$/, '$1-$2-$3');
  return p.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
};

const NOT_PRODUCER = /생산자와 판매자가 다|판매자와 생산자가 다|도소매|유통업|유통 ?법인|위탁 ?판매/;
const checks = [
  [/직접 재배|직접 생산|생산자.{0,12}확인|확인 필요/, '직접 재배하는지'],
  [/2019|최종수정|게시 ?시점|인증 ?기간.{0,10}(만료|종료)|폐쇄|접속 ?불가/, '연락처가 지금도 맞는지'],
  [/가공|즙|청\b|잼|곶감|건대추|말랭이/, '생과를 택배로 파는지'],
  [/체험/, '체험 외에 택배 판매를 하는지'],
];

const rows = [];
const excluded = { 전화없음: 0, 전화형식: 0, 생산자아님: 0 };
for (const f of farms) {
  const p = firstPhone(f);
  if (f.contactLevel !== '전화') { excluded.전화없음++; continue; }
  if (!phoneOk(p)) { excluded.전화형식++; continue; }
  const notes = f.notes ?? '';
  if (NOT_PRODUCER.test(notes) || /판매:/.test(f.name)) { excluded.생산자아님++; continue; }

  const items = f.items ?? [];
  const toCheck = checks.filter(([re]) => re.test(notes)).map(([, label]) => label);
  const inSeason = items.filter((i) => IN_SEASON.has(i));
  const channels = f.channels ?? [];
  const own = channels.find((c) => c.type === 'ownmall' || c.type === 'smartstore');
  const doubt = toCheck.includes('직접 재배하는지') || toCheck.includes('연락처가 지금도 맞는지');
  const tier = doubt ? 'C' : inSeason.length ? 'A' : 'B';
  const when = tier === 'A' || inSeason.length ? '지금'
    : [...new Set(items.map((i) => CONTACT_MONTH[i]).filter(Boolean))].sort((a, b) => parseInt(a) - parseInt(b))[0] ?? '';
  // 같은 등급 안에서는 직접 판매 경험이 많은 순서: 자체 채널 > 택배 확인 > 그 외
  const score = (own ? 4 : 0) + (f.ships ? 2 : 0) + (/^01/.test(p) ? 1 : 0);

  rows.push({
    tier, score, sido: f.sido, sigungu: f.sigungu ?? '',
    cols: [
      tier, '미접촉', when, f.name, f.owner ?? '', f.sido, f.sigungu ?? '',
      items.map((i) => ITEM_NAMES[i] ?? i).join(', '), (f.varieties ?? []).join(', '),
      fmtPhone(p), /^01/.test(p) ? '휴대전화' : '유선',
      own ? '직접 판매 중' : f.ships ? '택배 판매 중' : '미확인',
      (own ?? channels[0])?.name ?? '', (own ?? channels[0])?.url ?? '',
      f.sampleProduct?.name ?? '', f.sampleProduct?.price ?? '', f.sampleProduct?.weight ?? '',
      toCheck.join(' / '), '', '', f.id,
    ],
  });
}

rows.sort((a, b) => a.tier.localeCompare(b.tier) || b.score - a.score
  || a.sido.localeCompare(b.sido, 'ko') || a.sigungu.localeCompare(b.sigungu, 'ko'));

const header = ['우선순위', '섭외상태', '연락시기', '농가명', '대표자', '시도', '시군', '품목', '품종', '전화', '전화종류',
  '온라인판매', '판매채널', '채널주소', '대표상품', '가격', '중량', '통화때 확인할 것', '통화일', '통화결과', 'ID'];
const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
writeFileSync(join(root, 'data', 'outreach.csv'), '﻿' + [header, ...rows.map((r) => r.cols)].map((r) => r.map(esc).join(',')).join('\r\n') + '\r\n');

const count = (k) => rows.filter((r) => r.tier === k).length;
console.log(`전체 ${farms.length}곳 → 섭외 명단 ${rows.length}곳 (A ${count('A')}, B ${count('B')}, C ${count('C')})`);
console.log('제외:', excluded);
const bySido = {};
for (const r of rows) (bySido[r.sido] ??= { A: 0, B: 0, C: 0 })[r.tier]++;
console.table(bySido);
