// Quản lý gian hàng: đặt chỗ đang chờ, dịch vụ và giá, yêu cầu của du khách (gửi báo giá), đánh giá của khách, đối soát, phản hồi.
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { dashboard, openRequests, providerReviews, replyReview, saveListing, sendOffer, type Dashboard, type Listing, type Unit } from '../../../src/services/api';
import { vnd } from '../../../src/services/format';
import { errText, useST, type SKey } from '../../../src/services/text';
import { Line, Seg, SvcScreen, svc } from '../../../src/services/ui';
import { c, f, space } from '../../../src/theme';
import { Banner, Btn, Card, Check, Field, Gap, H2, P, Row, Small, Stat, Tag } from '../../../src/ui';

const UNITS: Unit[] = ['night', 'person', 'portion', 'ticket', 'trip', 'hour', 'package'];
type Req = Awaited<ReturnType<typeof openRequests>>[number];
type Rev = Awaited<ReturnType<typeof providerReviews>>[number];

export default function Manage() {
  const { id } = useLocalSearchParams<{ id: string }>(); const r = useRouter(); const { tt, locale } = useST();
  const [d, setD] = useState<Dashboard | null>(null); const [reqs, setReqs] = useState<Req[]>([]); const [revs, setRevs] = useState<Rev[]>([]); const [err, setErr] = useState('');
  const [edit, setEdit] = useState<(Partial<Listing> & { price: string; cap: string }) | null>(null); const [offer, setOffer] = useState<Record<string, { price: string; note: string }>>({}); const [reply, setReply] = useState<Record<string, string>>({});
  const load = useCallback(() => Promise.all([dashboard(String(id)).then(setD), openRequests(String(id)).then(setReqs), providerReviews(String(id)).then(setRevs)]).catch((e) => setErr(errText(locale, e))), [id, locale]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const run = (fn: () => Promise<unknown>) => async () => { setErr(''); try { await fn(); await load(); } catch (e) { setErr(errText(locale, e)); } };
  if (!d) return <SvcScreen title={tt('shop')} back>{err ? <Banner tone="son" title={err} /> : <Small>{tt('loading')}</Small>}</SvcScreen>;
  const p = d.provider;
  const link = (icon: string, label: SKey, href: string) => <Pressable accessibilityRole="link" onPress={() => r.push(href as any)} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
    <Line name={icon} size={24} /><Text style={{ fontFamily: f.body, fontSize: 12, color: c.ink }}>{tt(label)}</Text></Pressable>;

  return <SvcScreen title={p.trade_name} back>
    <Row style={{ marginBottom: space.m }}><Tag tone={p.status === 'approved' && p.contract_signed_at ? 'moss' : 'turmeric'} label={p.status === 'approved' && p.contract_signed_at ? tt('pLive') : tt(`ps_${p.status}` as SKey)} /></Row>
    <Row style={{ marginBottom: space.m }}><Stat value={d.held} label={tt('pHeld')} /><Stat value={d.upcoming} label={tt('upcoming')} /></Row>
    {d.held > 0 && <Banner tone="turmeric" title={tt('pHeld')}><Gap h={6} /><Btn label={tt('tabBookings')} onPress={() => r.push('/dich-vu/dat-cho')} style={{ backgroundColor: svc.main, borderColor: svc.main }} /></Banner>}
    <Row style={{ marginBottom: space.l }}>{link('ledger', 'settlement', `/dich-vu/doi-tac/doi-soat?id=${id}`)}{link('send', 'feedback', `/dich-vu/phan-hoi?provider=${id}`)}{link('doc', 'cTitle', `/dich-vu/doi-tac/hop-dong?id=${id}`)}{link('store', 'pStep1', `/dich-vu/doi-tac/ho-so?id=${id}`)}</Row>

    <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><H2>{tt('pListings')}</H2><Btn kind="secondary" label={tt('pAddListing')} onPress={() => setEdit({ title: '', description: '', unit: 'person', price: '', cap: '2', active: true })} style={{ minHeight: 40 }} /></Row>
    {d.listings.map((l) => <Card key={l.id} onPress={() => setEdit({ ...l, price: String(l.price_vnd), cap: String(l.capacity) })}>
      <Row style={{ justifyContent: 'space-between' }}><Text style={{ flex: 1, fontFamily: f.bold, fontSize: 15, color: l.active ? c.ink : c.muted }}>{l.title}</Text><Text style={{ fontFamily: f.bold, color: c.ink }}>{vnd(l.price_vnd)}{tt(`unit_${l.unit}` as SKey)}</Text></Row>
      {!!l.description && <Small>{l.description}</Small>}</Card>)}
    {edit && <Card style={{ borderColor: svc.main }}>
      <Field label={tt('lTitle')} value={edit.title ?? ''} onChangeText={(v) => setEdit({ ...edit, title: v })} maxLength={120} />
      <Field label={tt('lDesc')} value={edit.description ?? ''} onChangeText={(v) => setEdit({ ...edit, description: v })} maxLength={1000} />
      <Field label={tt('lPrice')} value={edit.price} onChangeText={(v) => setEdit({ ...edit, price: v.replace(/\D/g, '') })} keyboardType="number-pad" />
      <Text style={{ fontFamily: f.medium, fontSize: 14, color: c.ink, marginBottom: 6 }}>{tt('lUnit')}</Text>
      <Seg items={UNITS.map((u) => [u, tt(`unit_${u}` as SKey).replace('/', '')] as [string, string])} value={edit.unit ?? 'person'} onChange={(v) => setEdit({ ...edit, unit: v as Unit })} />
      <Field label={tt('lCapacity')} value={edit.cap} onChangeText={(v) => setEdit({ ...edit, cap: v.replace(/\D/g, '') })} keyboardType="number-pad" />
      <Check label={tt('lActive')} on={edit.active !== false} onPress={() => setEdit({ ...edit, active: edit.active === false })} />
      <Row><Btn style={{ flex: 1 }} kind="ghost" label={tt('cancel')} onPress={() => setEdit(null)} />
        <Btn style={{ flex: 1 }} label={tt('lSave')} disabled={(edit.title ?? '').trim().length < 2 || !edit.price} onPress={run(async () => { await saveListing(String(id), { ...edit, title: edit.title!, price_vnd: Number(edit.price), unit: edit.unit ?? 'person', capacity: Math.max(1, Number(edit.cap) || 1) }); setEdit(null); })} /></Row>
    </Card>}

    <Gap h={space.m} /><H2 style={{ marginBottom: 8 }}>{tt('pOpenRequests')}</H2>
    {reqs.map((q) => { const o = offer[q.id] ?? { price: q.my_offer ? String(q.my_offer.price_vnd) : '', note: q.my_offer?.note ?? '' }; return <Card key={q.id}>
      <Text style={{ fontFamily: f.bold, fontSize: 15, color: c.ink }}>{q.area}</Text><Small>{q.starts_on}{q.ends_on ? ` → ${q.ends_on}` : ''} · {tt('guestsN', { n: q.guests })}{q.budget ? ` · ${q.budget}` : ''}</Small>
      {!!q.note && <P style={{ marginTop: 4 }}>{q.note}</P>}
      <Row style={{ alignItems: 'flex-start', marginTop: 8 }}><View style={{ flex: 1 }}><Field label={tt('offerPrice')} value={o.price} onChangeText={(v) => setOffer({ ...offer, [q.id]: { ...o, price: v.replace(/\D/g, '') } })} keyboardType="number-pad" /></View>
        <View style={{ flex: 1.4 }}><Field label={tt('offerNote')} value={o.note} onChangeText={(v) => setOffer({ ...offer, [q.id]: { ...o, note: v } })} maxLength={500} /></View></Row>
      <Btn kind={q.my_offer ? 'secondary' : 'primary'} label={q.my_offer ? tt('offerSent') : tt('offerSend')} disabled={!o.price} onPress={run(() => sendOffer(q.id, String(id), d.listings[0]?.id ?? null, Number(o.price), o.note))} />
    </Card>; })}
    {!reqs.length && <Small>—</Small>}

    <Gap h={space.m} /><H2 style={{ marginBottom: 8 }}>{tt('revTitle')}</H2>
    {revs.map((v) => <Card key={v.booking_id} style={v.quality === 'issue' ? { borderColor: c.son } : undefined}>
      <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontSize: 16, color: '#B45309' }}>{'★'.repeat(v.rating)}<Text style={{ color: c.line }}>{'★'.repeat(5 - v.rating)}</Text></Text>{v.quality === 'issue' && <Tag tone="son" label={tt('quality_issue')} />}</Row>
      {!!v.body && <P style={{ marginTop: 4 }}>{v.body}</P>}<Small>{v.code}</Small>
      {v.reply ? <Small style={{ marginTop: 6, color: c.ink }}>↳ {v.reply}</Small> : <>
        <Field label={tt('revReply')} value={reply[v.booking_id] ?? ''} onChangeText={(x) => setReply({ ...reply, [v.booking_id]: x })} maxLength={1000} />
        <Btn kind="secondary" label={tt('revSendReply')} disabled={!(reply[v.booking_id] ?? '').trim()} onPress={run(() => replyReview(v.booking_id, reply[v.booking_id]))} /></>}
    </Card>)}
    {!revs.length && <Small>{tt('noReviews')}</Small>}
    {!!err && <Banner tone="son" title={err} />}
  </SvcScreen>;
}
