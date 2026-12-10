// 권역별 농가 원본(data/raw/farms-*.json)을 검증하고 data/farms.json, data/farms.csv로 병합한다.
// 사용: node scripts/merge-farms.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rawDir = join(root, 'data', 'raw');

const ITEM_NAMES = {
  apple: '사과', pear: '배', grape: '포도', peach: '복숭아', plum: '자두', persimmon: '감',
  mandarin: '감귤', mandarin_hybrid: '만감류', strawberry: '딸기', korean_melon: '참외',
  watermelon: '수박', melon: '멜론', blueberry: '블루베리', cherry: '체리', kiwi: '키위',
  maesil: '매실', fig: '무화과', apricot: '살구', jujube: '대추', yuzu: '유자',
  pomegranate: '석류', berries_other: '기타 베리', tropical: '아열대 과일', other: '기타',
};

const problems = [];
const farms = [];
const seen = new Map();
const digits = (s) => String(s ?? '').replace(/\D/g, '');
const norm = (s) => String(s ?? '').replace(/[\s()（）·.,-]/g, '').toLowerCase();

for (const file of readdirSync(rawDir).filter((f) => /^farms-.*\.json$/.test(f)).sort()) {
  let doc;
  try {
    doc = JSON.parse(readFileSync(join(rawDir, file), 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    problems.push(`${file}: JSON 파싱 실패 - ${e.message}`);
    continue;
  }
  const list = Array.isArray(doc.farms) ? doc.farms : [];
  list.forEach((f, i) => {
    const where = `${file}#${i + 1} ${f?.name ?? '(이름 없음)'}`;
    if (!f?.name) return problems.push(`${where}: 이름 없음 → 제외`);
    if (!Array.isArray(f.sourceUrls) || f.sourceUrls.length === 0) return problems.push(`${where}: 출처 없음 → 제외`);
    if (!f.sido || !f.sigungu) problems.push(`${where}: 시도·시군 누락`);
    const items = Array.isArray(f.items) ? f.items : [];
    if (items.length === 0) problems.push(`${where}: 품목 없음`);
    for (const id of items) if (!ITEM_NAMES[id]) problems.push(`${where}: 알 수 없는 품목 ID "${id}"`);
    const firstPhone = digits(String(f.contact?.phone ?? '').split(/[,/~]| 또는 /)[0]);
    const phoneOk = /^0\d{8,10}$/.test(firstPhone) || /^050\d{8,9}$/.test(firstPhone) || /^1[5-8]\d{6}$/.test(firstPhone);
    if (f.contact?.phone && !phoneOk) problems.push(`${where}: 전화번호 형식 확인 필요 "${f.contact.phone}"`);

    const phone = digits(f.contact?.phone);
    const keys = [`n:${norm(f.name)}|${norm(f.sigungu)}`];
    if (phone.length >= 9) keys.push(`p:${phone}`);
    const dup = keys.map((k) => seen.get(k)).find(Boolean);
    if (dup) return problems.push(`${where}: 중복(${dup}) → 제외`);
    keys.forEach((k) => seen.set(k, where));
    // 신뢰도는 담당별 판단이 달라, 전 권역에 같은 객관 기준을 다시 적용한다.
    //  high: 농가 자체 채널(자체몰·스마트스토어)이 확인됨 / medium: 제3자 페이지에서 연락처·대표자·주소·사업자번호 중 하나 이상 확인 / low: 상호와 품목만 확인
    const email = f.contact?.email;
    const ownChannel = (f.channels ?? []).some((c) => c.type === 'ownmall' || c.type === 'smartstore');
    const anyDetail = phone.length >= 9 || email || f.owner || f.address || f.bizNumber;
    const confidence = !anyDetail ? 'low' : ownChannel && f.confidence === 'high' ? 'high' : 'medium';
    const contactLevel = phone.length >= 9 ? '전화' : email ? '이메일' : f.contact?.inquiryUrl || f.contact?.sns ? '문의채널' : '없음';
    farms.push({ ...f, confidence, confidenceReported: f.confidence ?? null, contactLevel, group: doc.group ?? file, sourceFile: file });
  });
}

farms.sort((a, b) => `${a.sido}${a.sigungu}${a.name}`.localeCompare(`${b.sido}${b.sigungu}${b.name}`, 'ko'));
farms.forEach((f, i) => { f.id = `F${String(i + 1).padStart(4, '0')}`; f.outreachStatus = '미접촉'; });

writeFileSync(join(root, 'data', 'farms.json'), JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 10), count: farms.length, farms }, null, 2), 'utf8');

const cell = (v) => {
  const s = v == null ? '' : Array.isArray(v) ? v.join(' / ') : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const columns = [
  ['ID', (f) => f.id], ['섭외상태', (f) => f.outreachStatus], ['연락수단', (f) => f.contactLevel], ['시도', (f) => f.sido], ['시군', (f) => f.sigungu],
  ['농가명', (f) => f.name], ['유형', (f) => f.type], ['대표자', (f) => f.owner],
  ['품목', (f) => (f.items ?? []).map((id) => ITEM_NAMES[id] ?? id)], ['품종', (f) => f.varieties],
  ['재배방식', (f) => f.cultivation], ['출하월', (f) => (f.harvestMonths ?? []).join(',')], ['규모', (f) => f.scale],
  ['인증', (f) => f.certifications], ['수상', (f) => f.awards],
  ['판매채널', (f) => (f.channels ?? []).map((c) => c.name || c.type)],
  ['대표채널주소', (f) => f.channels?.[0]?.url],
  ['대표상품', (f) => f.sampleProduct?.name], ['가격', (f) => f.sampleProduct?.price], ['중량', (f) => f.sampleProduct?.weight],
  ['후기수', (f) => f.reviews?.count], ['평점', (f) => f.reviews?.rating], ['택배', (f) => (f.ships == null ? '' : f.ships ? 'O' : 'X')],
  ['전화', (f) => f.contact?.phone], ['이메일', (f) => f.contact?.email], ['문의주소', (f) => f.contact?.inquiryUrl], ['SNS', (f) => f.contact?.sns],
  ['주소', (f) => f.address], ['사업자번호', (f) => f.bizNumber], ['통신판매업', (f) => f.mailOrderNumber],
  ['신뢰도', (f) => f.confidence], ['출처', (f) => f.sourceUrls], ['메모', (f) => f.notes],
];
const csv = [columns.map(([h]) => h).join(','), ...farms.map((f) => columns.map(([, get]) => cell(get(f))).join(','))].join('\r\n');
writeFileSync(join(root, 'data', 'farms.csv'), '﻿' + csv, 'utf8');

const tally = (key) => farms.reduce((m, f) => { for (const k of [].concat(key(f) ?? '미상')) m[k] = (m[k] ?? 0) + 1; return m; }, {});
const show = (title, obj) => { console.log(`\n[${title}]`); Object.entries(obj).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(`  ${k}: ${v}`)); };
console.log(`병합 완료: ${farms.length}곳`);
show('시도별', tally((f) => f.sido));
show('품목별', tally((f) => (f.items ?? []).map((id) => ITEM_NAMES[id] ?? id)));
show('신뢰도별', tally((f) => f.confidence));
show('연락수단별', tally((f) => f.contactLevel));
console.log('\n[시도별 연락수단]');
const bySido = {};
farms.forEach((f) => { const s = (bySido[f.sido ?? '미상'] ??= { 계: 0, 전화: 0, 이메일: 0, 문의채널: 0, 없음: 0 }); s.계++; s[f.contactLevel]++; });
console.table(bySido);
console.log(`\n[확인 필요 ${problems.length}건]`);
problems.forEach((p) => console.log('  ' + p));
