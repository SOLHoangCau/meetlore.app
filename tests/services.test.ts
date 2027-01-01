import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { combineProviderReview, parseProviderAi, providerRuleChecks, validTaxCode } from '../supabase/functions/_shared/providers.ts';
import { contractHtml, contractText, parseOwnCsv, secondsLeft, settlementCsv, sha256, vnd } from '../src/services/format.ts';

test('mã số thuế: kiểm tra số cuối', () => {
  assert.equal(validTaxCode('0101039719'), true);
  assert.equal(validTaxCode('0101039718'), false);
  assert.equal(validTaxCode('0101039719-001'), true);
  assert.equal(validTaxCode('01010397'), false);
});

const base = { entityType: 'household' as const, legalName: 'Hộ KD A', tradeName: 'Homestay A', taxCode: '0101039719', sector: 'stay', address: '12 Trần Phú, Hội An',
  lat: 15.88, lng: 108.33, phone: null, description: 'Gần phố cổ', documents: ['business_license', 'id_card', 'security_cert', 'photos'].map((kind) => ({ kind })),
  requiredDocs: ['business_license', 'id_card', 'security_cert', 'photos'] };

test('luật sơ duyệt gian hàng', () => {
  assert.deepEqual(providerRuleChecks(base), []);
  assert.ok(providerRuleChecks({ ...base, taxCode: '0101039718' }).some((f) => f.code === 'tax_code_checksum' && f.risk === 'high'));
  assert.ok(providerRuleChecks({ ...base, documents: base.documents.slice(1) }).some((f) => f.code === 'documents_missing'));
  assert.ok(providerRuleChecks({ ...base, description: 'Gọi Zalo 0905123456 để được giá tốt' }).some((f) => f.code === 'contact_in_description'));
  assert.ok(providerRuleChecks({ ...base, entityType: 'individual', taxCode: null }).some((f) => f.code === 'individual_outside_guide'));
});

test('gộp kết quả: AI không hạ được mức rủi ro của luật', () => {
  const r = combineProviderReview(providerRuleChecks({ ...base, taxCode: '0101039718' }), { risk: 'low', summary: 'Ổn', flags: [] });
  assert.equal(r.risk, 'high');
  assert.equal(combineProviderReview([], null).risk, 'medium');
  assert.equal(parseProviderAi({ risk: 'x', summary: '' }), null);
  assert.equal(parseProviderAi({ risk: 'low', summary: 'ok', flags: [{ code: 'a', risk: 'zzz' }] })?.flags[0].risk, 'medium');
});

test('SHA-256 khớp thư viện chuẩn, cả tiếng Việt', () => {
  for (const s of ['', 'abc', 'Hợp đồng đối tác MeetLore', 'x'.repeat(1000)]) assert.equal(sha256(s), createHash('sha256').update(s, 'utf8').digest('hex'));
});

test('CSV đối soát: tải về rồi đọc lại được', () => {
  const lines = [{ code: 'ML-270105-00001', completed_on: '2027-01-05', title: 'Phòng đôi, gồm "bữa sáng"', pay_method: 'on_site', amount_vnd: 1000000, fee_vnd: 100000 }];
  const csv = settlementCsv(lines);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.deepEqual(parseOwnCsv(csv), [{ code: 'ML-270105-00001', amount: '1000000' }]);
  assert.deepEqual(parseOwnCsv('Mã;Tiền\nml-1;1.000.000\n'), [{ code: 'ML-1', amount: '1.000.000' }]);
  assert.deepEqual(parseOwnCsv('ML-2,500000\n'), [{ code: 'ML-2', amount: '500000' }]);
});

test('định dạng tiền và đồng hồ giữ chỗ', () => {
  assert.equal(vnd(1250000), '1.250.000 đ');
  const now = '2027-01-01T04:00:00Z';
  assert.equal(secondsLeft('2027-01-01T04:02:00Z', now, 1000, 1000), 120);
  assert.equal(secondsLeft('2027-01-01T04:02:00Z', now, 1000, 61000), 60);
  assert.equal(secondsLeft('2027-01-01T04:02:00Z', now, 1000, 500000), 0);
});

test('hợp đồng có đủ Bên A và không bị chèn mã HTML', () => {
  const d = { number: 'ML-DT-2027-ABC', terms_version: 'dv-2027-01', fee_bp: 1000,
    party_a: { legal_name: 'Công ty TNHH XD và TM Siêu Hà', tax_code: '0101039719', address: '4/24 Đặng Tiến Đông', phone: '024 38331155', email: 'meetloreapp@gmail.com', representative: null },
    party_b: { legal_name: '<script>x</script>', trade_name: 'A' } };
  assert.match(contractText(d), /0101039719/);
  assert.match(contractText(d), /Đại diện: \[để trống\]/);
  assert.match(contractText(d), /10% giá trị/);
  assert.doesNotMatch(contractHtml(d), /<script>x/);
});
