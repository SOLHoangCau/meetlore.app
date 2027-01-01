// Sơ duyệt gian hàng: luật cố định + AI đọc giấy tờ, rồi chuyển người duyệt. Gọi từ Database Webhook khi providers đổi sang ai_review,
// và từ maintenance khi hồ sơ kẹt quá 15 phút. Hàm luôn chuyển hồ sơ sang người duyệt, kể cả khi AI không chạy được.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { combineProviderReview, parseProviderAi, PROVIDER_AI_INSTRUCTIONS, providerRuleChecks, type ProviderReview } from '../_shared/providers.ts';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const model = Deno.env.get('AI_REVIEW_MODEL') ?? 'claude-haiku-5-5';
const secret = Deno.env.get('WEBHOOK_SECRET');
const includeImages = Deno.env.get('AI_REVIEW_INCLUDE_IMAGES') !== 'false';
function encodeBase64(bytes: Uint8Array) { let out = ''; for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(out); }

async function image(path: string) {
  const { data } = await db.storage.from('provider-docs').download(path);
  if (!data || data.size > 5 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(data.type)) return null;
  return { type: 'image', source: { type: 'base64', media_type: data.type, data: encodeBase64(new Uint8Array(await data.arrayBuffer())) } };
}

async function askAi(application: unknown, paths: string[]): Promise<ProviderReview | null> {
  const key = Deno.env.get('ANTHROPIC_API_KEY'); if (!key) return null;
  const images = includeImages ? (await Promise.all(paths.slice(0, 4).map(image))).filter(Boolean) : [];
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 900, system: PROVIDER_AI_INSTRUCTIONS,
      tools: [{ name: 'report_review', description: 'Báo cáo kết quả sơ duyệt gian hàng', input_schema: { type: 'object', required: ['risk', 'summary', 'flags'], properties: {
        risk: { enum: ['low', 'medium', 'high'] }, summary: { type: 'string' },
        flags: { type: 'array', items: { type: 'object', required: ['code', 'risk'], properties: { code: { type: 'string' }, detail: { type: 'string' }, risk: { enum: ['low', 'medium', 'high'] } } } } } } }],
      tool_choice: { type: 'tool', name: 'report_review' },
      messages: [{ role: 'user', content: [...images, { type: 'text', text: `<application>${JSON.stringify(application)}</application>` }] }] }),
  });
  if (!res.ok) return null;
  const body = await res.json();
  // deno-lint-ignore no-explicit-any
  return parseProviderAi(body.content?.find((c: any) => c.type === 'tool_use')?.input);
}

Deno.serve(async (req) => {
  if (!secret || req.headers.get('x-webhook-secret') !== secret) return new Response('forbidden', { status: 403 });
  const { record } = await req.json().catch(() => ({ record: null }));
  if (!record?.id) return Response.json({ skipped: true });
  const { data: p } = await db.from('providers').select('*').eq('id', record.id).eq('status', 'ai_review').single();
  if (!p) return Response.json({ skipped: true });
  const [{ data: docs }, { data: sector }] = await Promise.all([
    db.from('provider_documents').select('kind,path,status').eq('provider_id', p.id),
    db.from('service_sectors').select('required_docs').eq('code', p.sector).single(),
  ]);
  const input = { entityType: p.entity_type, legalName: p.legal_name, tradeName: p.trade_name, taxCode: p.tax_code, sector: p.sector, address: p.address,
    lat: p.lat, lng: p.lng, phone: p.phone, description: p.description, documents: (docs ?? []).map((d) => ({ kind: d.kind, status: d.status })), requiredDocs: sector?.required_docs ?? [] };
  const rules = providerRuleChecks(input);
  // Ảnh giấy tờ ưu tiên: đăng ký kinh doanh, giấy phép ngành, thẻ hướng dẫn viên. Không gửi ảnh CCCD cho AI.
  const order = ['business_license', 'travel_license', 'food_safety', 'security_cert', 'guide_card'];
  const paths = (docs ?? []).filter((d) => order.includes(d.kind)).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).map((d) => d.path);
  const ai = await askAi({ ...input, phone: undefined }, paths).catch(() => null);
  const result = combineProviderReview(rules, ai);
  const { error } = await db.rpc('record_provider_ai_review', { p_id: p.id, p_risk: result.risk, p_summary: result.summary, p_flags: result.flags });
  return error ? Response.json({ error: 'save_failed' }, { status: 500 }) : Response.json({ ok: true, risk: result.risk, model: ai ? model : 'rules_only' });
});
