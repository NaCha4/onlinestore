// 섭외 대상 농가를 과일별로 "입점 가능성과 품질 근거가 높은 순"으로 줄 세우고, 월별 문서를 만든다.
// 사용: node scripts/build-ranking.mjs
// 결과: data/ranking-by-fruit.csv (과일별 전체 순위), data/ranking-by-month.md (월별 과일과 상위 농가)
//
// 점수 (100점 만점). 수집된 공개 정보만으로 매긴 것이며, 맛을 직접 확인한 점수가 아니다.
//   판매 준비 40: 자체몰·스마트스토어 운영 15, 택배 판매 확인 10, 판매 중인 상품·가격 확인 5, 휴대전화 10
//   품질 근거 35: 인증(유기농·무농약·친환경 10, GAP 8, 그 외 5, 합계 15까지), 후기(50건 이상 12, 10건 이상 9, 1건 이상 5,
//                평점 4.5 미만이면 -3), 수상·선정 5, 친환경 재배 표기 3
//   전문성 10:   기르는 과일이 2종 이하 10, 3종 6, 4종 이상 3
//   정보 신뢰 15: 자체 채널에서 확인 15, 제3자 페이지에서 확인 10
//   감점:        직접 재배 여부 불확실 -15, 오래된 출처 -10, 가공품 위주 -8, 체험 위주 -3
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { farms } = JSON.parse(readFileSync(join(root, 'data', 'farms.json'), 'utf8'));
const itemMeta = Object.fromEntries(JSON.parse(readFileSync(join(root, 'data', 'raw', 'items.json'), 'utf8')).items.map((i) => [i.id, i]));

const ITEM_NAMES = {
  apple: '사과', pear: '배', grape: '포도', peach: '복숭아', plum: '자두', persimmon: '감',
  mandarin: '감귤', mandarin_hybrid: '만감류', strawberry: '딸기', korean_melon: '참외',
  watermelon: '수박', melon: '멜론', blueberry: '블루베리', cherry: '체리', kiwi: '키위',
  maesil: '매실', fig: '무화과', apricot: '살구', jujube: '대추', yuzu: '유자',
  pomegranate: '석류', berries_other: '기타 베리', tropical: '아열대 과일', other: '기타',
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

function score(f) {
  const notes = f.notes ?? '';
  const p = firstPhone(f);
  const channels = f.channels ?? [];
  const own = channels.some((c) => c.type === 'ownmall' || c.type === 'smartstore');
  const why = [];
  const check = [];
  let s = 0;

  // 판매 준비
  if (own) { s += 15; why.push('직접 판매 채널 운영'); }
  if (f.ships) { s += 10; why.push('택배 판매 중'); }
  if (f.sampleProduct?.price) s += 5;
  if (/^01/.test(p)) { s += 10; why.push('휴대전화'); }

  // 품질 근거
  let q = 0;
  const certs = (f.certifications ?? []).join(' ');
  let c = 0;
  if (/유기농|무농약|친환경/.test(certs)) c += 10;
  if (/GAP/.test(certs)) c += 8;
  if (/저탄소|G마크|품질인증|6차산업/.test(certs)) c += 5;
  c = Math.min(c, 15);
  if (c) why.push(`인증(${(f.certifications ?? []).map((x) => x.replace(/\(.*\)/, '').trim()).slice(0, 3).join('·')})`);
  q += c;
  const rc = f.reviews?.count ?? 0;
  if (rc >= 50) q += 12; else if (rc >= 10) q += 9; else if (rc >= 1) q += 5;
  if (rc >= 1 && f.reviews?.rating != null && f.reviews.rating < 4.5) q -= 3;
  if (rc >= 1) why.push(`후기 ${rc}건${f.reviews?.rating != null ? ` 평점 ${f.reviews.rating}` : ''}`);
  if ((f.awards ?? []).length) { q += 5; why.push('수상·선정 이력'); }
  if (!/유기농|무농약|친환경/.test(certs) && f.cultivation === '친환경') q += 3;
  s += Math.min(q, 35);

  // 전문성
  const n = (f.items ?? []).filter((i) => i !== 'other').length;
  s += n <= 2 ? 10 : n === 3 ? 6 : 3;
  if (n <= 2) why.push('전문 재배');

  // 정보 신뢰
  s += f.confidence === 'high' ? 15 : f.confidence === 'medium' ? 10 : 0;

  // 감점
  if (/직접 재배|직접 생산|생산자.{0,12}확인|확인 필요/.test(notes)) { s -= 15; check.push('직접 재배하는지'); }
  if (/2019|최종수정|게시 ?시점|인증 ?기간.{0,10}(만료|종료)|폐쇄|접속 ?불가/.test(notes)) { s -= 10; check.push('연락처가 지금도 맞는지'); }
  if (/가공|즙|청\b|잼|곶감|건대추|말랭이/.test(notes)) { s -= 8; check.push('생과를 택배로 파는지'); }
  if (/체험/.test(notes)) { s -= 3; check.push('체험 외에 택배 판매를 하는지'); }

  return { score: Math.max(0, Math.min(100, s)), why, check, own, phone: fmtPhone(p) };
}

// 대상: 전화가 확인되고 생산자가 아닌 것으로 표기되지 않은 농가
const pool = farms.filter((f) => f.contactLevel === '전화' && phoneOk(firstPhone(f)) && !NOT_PRODUCER.test(f.notes ?? '') && !/판매:/.test(f.name))
  .map((f) => ({ f, ...score(f) }));

const tier = (s) => (s >= 60 ? '유력' : s >= 40 ? '보통' : '확인 후');
const byFruit = {};
for (const row of pool) for (const item of row.f.items ?? []) (byFruit[item] ??= []).push(row);
for (const list of Object.values(byFruit)) {
  list.sort((a, b) => b.score - a.score || (b.f.reviews?.count ?? 0) - (a.f.reviews?.count ?? 0) || a.f.name.localeCompare(b.f.name, 'ko'));
}
const fruitOrder = Object.keys(byFruit).sort((a, b) => (a === 'other') - (b === 'other') || byFruit[b].length - byFruit[a].length);
const months = (id, key) => itemMeta[id]?.[key] ?? [];
const monthText = (list) => (list.length === 12 ? '연중' : list.length ? [...list].sort((a, b) => a - b).map((m) => `${m}월`).join(' ') : '');

// 과일별 전체 순위 CSV
const header = ['과일', '순위', '점수', '구분', '농가명', '대표자', '시도', '시군', '품종', '전화', '온라인판매', '인증', '후기수', '평점', '수상',
  '점수 근거', '통화때 확인할 것', '과일 수확월', '채널주소', 'ID'];
const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const lines = [header];
for (const id of fruitOrder) {
  byFruit[id].forEach((r, i) => {
    const f = r.f;
    const ch = (f.channels ?? []).find((c) => c.type === 'ownmall' || c.type === 'smartstore') ?? (f.channels ?? [])[0];
    lines.push([ITEM_NAMES[id], i + 1, r.score, tier(r.score), f.name, f.owner ?? '', f.sido, f.sigungu ?? '', (f.varieties ?? []).join(', '), r.phone,
      r.own ? '직접 판매 중' : f.ships ? '택배 판매 중' : '미확인', (f.certifications ?? []).join(', '), f.reviews?.count ?? '', f.reviews?.rating ?? '',
      (f.awards ?? []).join(', '), r.why.join(' / '), r.check.join(' / '), monthText(months(id, 'harvestMonths')), ch?.url ?? '', f.id]);
  });
}
writeFileSync(join(root, 'data', 'ranking-by-fruit.csv'), '﻿' + lines.map((r) => r.map(esc).join(',')).join('\r\n') + '\r\n');

// 월별 문서
const TOP = 5;
const cell = (s) => String(s ?? '').replace(/\|/g, '/');
const table = (id) => {
  const rows = byFruit[id].slice(0, TOP).map((r, i) =>
    `| ${i + 1} | ${cell(r.f.name)} | ${r.f.sido.replace(/특별자치도|특별자치시|광역시|특별시/, '').replace(/^(경상|전라|충청)(.)도$/, (m, a, b) => a[0] + b)} ${r.f.sigungu ?? ''} | ${r.phone} | ${r.score} (${tier(r.score)}) | ${cell(r.why.join(', ')) || '-'} | ${cell(r.check.join(', ')) || '-'} |`);
  return ['| 순위 | 농가 | 지역 | 전화 | 점수 | 근거 | 통화 때 확인 |', '|---|---|---|---|---|---|---|', ...rows].join('\n');
};
const count = (id) => `대상 ${byFruit[id].length}곳, 유력 ${byFruit[id].filter((r) => r.score >= 60).length}곳`;

const md = [];
md.push('# 월별 과일과 섭외 유력 농가', '');
md.push(`전화가 확인된 생산 농가 ${pool.length}곳을 과일별로 점수 순으로 세우고, 그 과일을 수확하는 달에 배치했습니다. 과일마다 상위 ${TOP}곳만 싣고, 전체 순위는 \`ranking-by-fruit.csv\`에 있습니다.`, '');
md.push('- **점수는 맛을 확인한 점수가 아닙니다.** 공개된 정보(판매 채널, 인증, 후기 수, 수상, 전화 종류)로 매긴 입점 가능성과 품질 근거의 합입니다. 기준은 `scripts/build-ranking.mjs` 맨 위에 있습니다.');
md.push('- **구분**: 60점 이상 유력, 40점 이상 보통, 그 아래는 통화로 확인한 뒤 판단.');
md.push('- **수확 달은 품목 기준입니다.** 농가별 수확 달은 대부분 수집되지 않아 `data/raw/items.json`의 품목별 수확 달을 썼고, 일부는 추정값입니다.');
md.push('- **섭외는 수확 두세 달 전에** 시작해야 그 철에 판매할 수 있습니다. 각 달 아래 "다음에 수확이 시작되는 과일"을 함께 적었습니다.', '');

md.push('## 과일별 한눈에 보기', '', '| 과일 | 수확하는 달 | 저장분까지 파는 달 | 대상 농가 | 유력 | 1순위 |', '|---|---|---|---|---|---|');
for (const id of fruitOrder) {
  const top = byFruit[id][0];
  md.push(`| ${ITEM_NAMES[id]} | ${monthText(months(id, 'harvestMonths')) || '-'} | ${monthText(months(id, 'marketMonths')) || '-'} | ${byFruit[id].length} | ${byFruit[id].filter((r) => r.score >= 60).length} | ${cell(top.f.name)} (${top.score}점) |`);
}
md.push('');

for (let m = 1; m <= 12; m++) {
  const harvest = fruitOrder.filter((id) => months(id, 'harvestMonths').includes(m));
  const stored = fruitOrder.filter((id) => !months(id, 'harvestMonths').includes(m) && months(id, 'marketMonths').includes(m));
  const soon = fruitOrder.filter((id) => {
    const h = months(id, 'harvestMonths');
    const next = [1, 2, 3].map((d) => ((m - 1 + d) % 12) + 1);
    return h.length && h.length < 12 && !h.includes(m) && next.some((x) => h.includes(x));
  });
  md.push(`## ${m}월`, '');
  md.push(`- **수확하는 과일**: ${harvest.map((id) => ITEM_NAMES[id]).join(', ') || '없음'}`);
  md.push(`- **저장분을 파는 과일**: ${stored.map((id) => ITEM_NAMES[id]).join(', ') || '없음'}`);
  md.push(`- **다음에 수확이 시작되는 과일 (지금 섭외)**: ${soon.map((id) => ITEM_NAMES[id]).join(', ') || '없음'}`, '');
  for (const id of harvest) {
    // 여러 달에 걸쳐 수확하는 과일은 첫 달에만 표를 싣고, 이후 달에는 그 달을 가리킨다.
    const first = [...months(id, 'harvestMonths')].sort((a, b) => a - b)[0];
    if (m === first) md.push(`### ${ITEM_NAMES[id]} (${count(id)})`, '', table(id), '');
    else md.push(`### ${ITEM_NAMES[id]} (${count(id)})`, '', `농가 순위는 ${first}월에 있습니다. 1순위 ${cell(byFruit[id][0].f.name)} (${byFruit[id][0].score}점).`, '');
  }
  // 저장분과 곧 수확할 과일의 농가 표는 그 과일을 수확하는 달에 한 번만 싣는다.
  const firstMonth = (id) => `${[...months(id, 'harvestMonths')].sort((a, b) => a - b)[0]}월`;
  const refs = [...stored, ...soon.filter((id) => !stored.includes(id))];
  if (refs.length) md.push(`농가 순위가 실린 곳: ${refs.map((id) => `${ITEM_NAMES[id]}은(는) ${firstMonth(id)}`).join(', ')}`, '');
}
writeFileSync(join(root, 'data', 'ranking-by-month.md'), md.join('\n'));

console.log(`대상 ${pool.length}곳`);
console.table(Object.fromEntries(fruitOrder.map((id) => [ITEM_NAMES[id], {
  대상: byFruit[id].length, 유력: byFruit[id].filter((r) => r.score >= 60).length, 보통: byFruit[id].filter((r) => r.score >= 40 && r.score < 60).length,
  최고점: byFruit[id][0].score, '1순위': byFruit[id][0].f.name, 수확월: monthText(months(id, 'harvestMonths')),
}])));
