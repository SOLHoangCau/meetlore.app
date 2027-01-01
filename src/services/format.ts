// Hàm thuần (không phụ thuộc React Native) cho phần Dịch vụ: tiền, CSV đối soát, SHA-256 và toàn văn hợp đồng. Có kiểm thử trong tests/services.test.ts.

export const vnd = (n: number | null | undefined) => (n == null ? '' : `${Math.round(n).toLocaleString('vi-VN').replace(/,/g, '.')} đ`);
export const isoDate = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const validDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const secondsLeft = (holdUntil: string, serverNow: string, clientNowAtLoad: number, clientNow: number) =>
  Math.max(0, Math.ceil((Date.parse(holdUntil) - (Date.parse(serverNow) + (clientNow - clientNowAtLoad))) / 1000));

// ===== CSV đối soát =====
const cell = (v: unknown) => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export type Line = { code: string; completed_on: string; title: string; pay_method: string; amount_vnd: number; fee_vnd: number };
/** File CSV có BOM để Excel mở đúng tiếng Việt. Cột đầu là mã đặt chỗ, cột số tiền không có dấu chấm để dễ tính. */
export function settlementCsv(lines: Line[]): string {
  const head = ['ma_dat_cho', 'ngay_hoan_tat', 'dich_vu', 'cach_thanh_toan', 'so_tien', 'phi_nen_tang'];
  const rows = lines.map((l) => [l.code, l.completed_on, l.title, l.pay_method === 'platform' ? 'qua_meetlore' : 'tai_cho', l.amount_vnd, l.fee_vnd]);
  return '\uFEFF' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
function splitRow(line: string, sep: string): string[] {
  const out: string[] = []; let cur = ''; let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur); return out.map((x) => x.trim());
}
/** Đọc CSV của đối tác (dấu phẩy hoặc chấm phẩy). Tìm cột mã theo tên (ma_dat_cho, code, mã…) và cột tiền (so_tien, amount, tiền…); không có tiêu đề thì lấy cột 1 và cột cuối. */
export function parseOwnCsv(text: string): { code: string; amount: string }[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const head = splitRow(lines[0], sep).map((h) => h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'));
  let ci = head.findIndex((h) => /^(ma_dat_cho|ma dat cho|ma|code|booking|booking_code)$/.test(h));
  let ai = head.findIndex((h) => /^(so_tien|so tien|tien|amount|total|tong)$/.test(h));
  const hasHead = ci >= 0 || ai >= 0 || !/^ML-/i.test(head[0] ?? '');
  if (ci < 0) ci = 0; if (ai < 0) ai = Math.max(1, head.length - 1);
  return (hasHead ? lines.slice(1) : lines).map((l) => splitRow(l, sep)).filter((r) => r[ci]).map((r) => ({ code: r[ci].toUpperCase(), amount: r[ai] ?? '' }));
}

// ===== SHA-256 (đủ cho dấu vân tay hợp đồng, không cần thư viện) =====
const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
export function sha256(text: string): string {
  const bytes = new TextEncoder().encode(text); const len = bytes.length; const padded = new Uint8Array(((len + 9 + 63) >> 6) << 6);
  padded.set(bytes); padded[len] = 0x80; const view = new DataView(padded.buffer); view.setUint32(padded.length - 4, len * 8 >>> 0); view.setUint32(padded.length - 8, Math.floor(len / 0x20000000));
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]); const w = new Uint32Array(64);
  const r = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < padded.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3); const s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0; }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0; const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return Array.from(h).map((x) => x.toString(16).padStart(8, '0')).join('');
}

// ===== Hợp đồng =====
export type Party = { legal_name: string; trade_name?: string; address?: string | null; tax_code?: string | null; phone?: string | null; email?: string | null; representative?: string | null };
export type ContractData = { number: string; terms_version: string; party_a: Party; party_b: Party; fee_bp: number; signer?: string | null; signed_at?: string | null };
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export const feePercent = (bp: number) => (bp / 100).toLocaleString('vi-VN');

/** Toàn văn hợp đồng (văn bản thuần). Dấu vân tay SHA-256 tính trên chuỗi này, không gồm phần chữ ký. */
export function contractText(d: ContractData): string {
  const p = (x: Party) => [x.legal_name, x.trade_name && x.trade_name !== x.legal_name ? `Tên gian hàng: ${x.trade_name}` : '', `Địa chỉ: ${x.address || '[để trống]'}`,
    `Mã số thuế: ${x.tax_code || '[không có]'}`, `Điện thoại: ${x.phone || '[để trống]'}`, `Email: ${x.email || '[để trống]'}`, `Đại diện: ${x.representative || '[để trống]'}`].filter(Boolean).join('\n');
  return [`HỢP ĐỒNG ĐỐI TÁC MEETLORE DỊCH VỤ`, `Số: ${d.number} · Phiên bản điều khoản: ${d.terms_version}`, '',
    `BÊN A (Nền tảng)\n${p(d.party_a)}`, '', `BÊN B (Đối tác)\n${p(d.party_b)}`, '',
    'Điều 1. Phạm vi. Bên A vận hành nền tảng thương mại điện tử trung gian MeetLore, kết nối du khách với dịch vụ của Bên B. Bên B tự cung cấp dịch vụ, tự đặt giá và chịu trách nhiệm về chất lượng, giấy phép, thuế của mình.',
    `Điều 2. Phí nền tảng. Bên B trả Bên A ${feePercent(d.fee_bp)}% giá trị mỗi đặt chỗ đã hoàn tất. Với đặt chỗ thanh toán qua MeetLore, Bên A khấu trừ phí và các khoản thuế theo quy định trước khi chuyển tiền cho Bên B.`,
    'Điều 3. Xác nhận đặt chỗ. Bên B luôn có người trực và xác nhận hoặc từ chối mỗi đặt chỗ trong thời gian giữ chỗ hiển thị trong ứng dụng (mặc định 2 phút). Quá thời gian, đặt chỗ tự hết hiệu lực.',
    'Điều 4. Đối soát. Bên A lập bảng đối soát ngày 1 hằng tháng. Bên B kiểm tra, xác nhận hoặc khiếu nại trong ứng dụng trước ngày 05. Hai bên thanh toán phần chênh lệch trước ngày 15.',
    'Điều 5. Thông tin và giấy tờ. Bên B bảo đảm giấy tờ đã nộp là thật, còn hiệu lực, và cập nhật khi có thay đổi. Bên A được tạm ngưng gian hàng khi giấy tờ hết hiệu lực hoặc có khiếu nại nghiêm trọng.',
    'Điều 6. Đánh giá và khiếu nại. Du khách được đánh giá, báo cáo chất lượng sau khi sử dụng dịch vụ. Bên B được trả lời công khai. Bên A giải quyết khiếu nại theo Điều khoản sử dụng MeetLore Dịch vụ.',
    'Điều 7. Dữ liệu. Bên B chỉ dùng thông tin khách để phục vụ đặt chỗ, không liên hệ khách ngoài mục đích đó. Dữ liệu giao dịch được lưu tối thiểu 3 năm theo quy định về thương mại điện tử.',
    'Điều 8. Thời hạn. Hợp đồng có hiệu lực 12 tháng kể từ ngày ký và tự gia hạn. Mỗi bên được chấm dứt khi báo trước 30 ngày trong ứng dụng; các khoản phí phát sinh trước đó vẫn phải thanh toán.',
    'Điều 9. Điều khoản sử dụng MeetLore Dịch vụ là một phần không tách rời của hợp đồng này.',
    'Điều 10. Hai bên ký bằng phương thức điện tử trong ứng dụng MeetLore; bản ghi ký (thời gian, người ký, dấu vân tay văn bản) có giá trị như bản ký tay.'].join('\n');
}

export function contractHtml(d: ContractData): string {
  const text = contractText(d); const hash = sha256(text);
  const body = text.split('\n').map((l) => (l ? `<p>${esc(l).replace(/^(Điều \d+\.)/, '<b>$1</b>').replace(/^(BÊN [AB].*)$/, '<b>$1</b>')}</p>` : '<br/>')).join('');
  const sign = d.signed_at ? `<p><b>Bên B đã ký điện tử:</b> ${esc(d.signer)} · ${esc(new Date(d.signed_at).toLocaleString('vi-VN'))}</p>` : '<p><i>Bản nháp – chưa ký</i></p>';
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(d.number)}</title><style>body{font-family:-apple-system,"Segoe UI",Roboto,"Noto Sans",Arial,sans-serif;font-size:12pt;line-height:1.5;margin:32px;color:#1B2A33}p{margin:0 0 6px}h1{font-size:16pt;text-align:center}small{color:#56636A}</style></head><body>${body}<hr/>${sign}<p><small>Dấu vân tay SHA-256: ${hash}</small></p></body></html>`;
}
