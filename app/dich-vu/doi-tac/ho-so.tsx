// Đăng ký gian hàng, bước 1–2: thông tin pháp lý, vị trí, giấy tờ theo ngành, gửi duyệt. Bước 3–4 (AI, người duyệt) chạy trên máy chủ.
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { addDocument, dashboard, removeDocument, saveProvider, submitProvider, uploadFile, type ProviderDoc } from '../../../src/services/api';
import { errText, useST, type SKey } from '../../../src/services/text';
import { Line, SectorChips, Seg, Steps, SvcScreen, refreshServiceConfig, sectorOf, svc, useServiceConfig } from '../../../src/services/ui';
import { c, f, space } from '../../../src/theme';
import { Banner, Btn, Card, Field, Gap, H2, Row, Small, Tag } from '../../../src/ui';

const LOCKED = ['ai_review', 'awaiting_admin'];
export default function ShopForm() {
  const { id: id0 } = useLocalSearchParams<{ id?: string }>(); const r = useRouter(); const { tt, locale } = useST(); const cfg = useServiceConfig();
  const [id, setId] = useState<string | null>(id0 ?? null); const [status, setStatus] = useState('draft'); const [note, setNote] = useState<string | null>(null);
  const [entity, setEntity] = useState('household'); const [legal, setLegal] = useState(''); const [trade, setTrade] = useState(''); const [tax, setTax] = useState(''); const [sector, setSector] = useState<string | null>('stay');
  const [address, setAddress] = useState(''); const [lat, setLat] = useState(''); const [lng, setLng] = useState(''); const [phone, setPhone] = useState(''); const [email, setEmail] = useState(''); const [desc, setDesc] = useState('');
  const [docs, setDocs] = useState<ProviderDoc[]>([]); const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const load = useCallback(async (pid: string) => {
    const d = await dashboard(pid); const p = d.provider;
    setStatus(p.status); setNote(p.admin_note); setEntity(p.entity_type); setLegal(p.legal_name); setTrade(p.trade_name); setTax(p.tax_code ?? ''); setSector(p.sector); setAddress(p.address);
    setLat(p.lat != null ? String(p.lat) : ''); setLng(p.lng != null ? String(p.lng) : ''); setPhone(p.phone ?? ''); setEmail(p.email ?? ''); setDesc(p.description); setDocs(d.documents);
  }, []);
  useEffect(() => { if (id) load(id).catch((e) => setErr(errText(locale, e))); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const locked = LOCKED.includes(status);
  const run = (key: string, fn: () => Promise<unknown>) => async () => { setBusy(key); setErr(''); setMsg(''); try { await fn(); } catch (e) { setErr(errText(locale, e)); } finally { setBusy(''); } };
  const save = run('save', async () => {
    const pid = await saveProvider({ id, entity, legal, trade, tax, sector: sector ?? 'other', address, lat: lat ? Number(lat) : null, lng: lng ? Number(lng) : null, phone, email, description: desc, cover: null });
    setId(pid); await load(pid); refreshServiceConfig().catch(() => {}); setMsg(tt('saved_ok'));
  });
  const here = run('loc', async () => {
    const p = await Location.requestForegroundPermissionsAsync(); if (!p.granted) throw new Error('location_denied');
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }); setLat(pos.coords.latitude.toFixed(6)); setLng(pos.coords.longitude.toFixed(6));
  });
  const upload = (kind: string) => run(`doc-${kind}`, async () => {
    if (!id) return;
    let uri: string, name: string, type: string;
    if (kind === 'business_license' || kind === 'travel_license') {
      const res = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'], copyToCacheDirectory: true }); if (res.canceled) return;
      const a = res.assets[0]; uri = a.uri; name = a.name; type = a.mimeType ?? 'application/pdf';
    } else {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, exif: false }); if (res.canceled) return;
      const a = res.assets[0]; uri = a.uri; name = a.fileName ?? `${kind}.jpg`; type = a.mimeType ?? 'image/jpeg';
    }
    const path = await uploadFile('provider-docs', uri, `${kind}-${name}`, type); await addDocument(id, kind, path); await load(id);
  });
  const submit = run('submit', async () => { if (!id) return; await submitProvider(id); await load(id); refreshServiceConfig().catch(() => {}); });
  const required = sectorOf(cfg, sector ?? '')?.docs ?? [];
  const okInfo = legal.trim().length >= 2 && trade.trim().length >= 2 && (entity === 'individual' || /^\d{10}(-\d{3})?$/.test(tax.trim())) && !!sector;
  const at = !id ? 1 : status === 'draft' || status === 'needs_info' || status === 'rejected' ? 2 : status === 'ai_review' ? 3 : status === 'awaiting_admin' ? 4 : 5;

  return <SvcScreen title={tt('pTitle')} back>
    <Steps at={at} />
    {id && <Row style={{ marginBottom: 8 }}><Tag tone={status === 'approved' ? 'moss' : status === 'needs_info' || status === 'rejected' ? 'son' : 'indigo'} label={tt(`ps_${status}` as SKey)} /></Row>}
    {!!note && (status === 'needs_info' || status === 'rejected') && <Banner tone="turmeric" title={note} />}
    {status === 'approved' && <Banner tone="moss" title={tt('pNeedsContract')}><Gap h={6} /><Btn label={tt('cTitle')} onPress={() => r.replace(`/dich-vu/doi-tac/hop-dong?id=${id}`)} /></Banner>}
    <Card>
      <Text style={{ fontFamily: f.medium, fontSize: 14, color: c.ink, marginBottom: 6 }}>{tt('pEntity')}</Text>
      <Seg items={(['company', 'household', 'individual'] as const).map((k) => [k, tt(`e_${k}`)] as [string, string])} value={entity} onChange={(v) => !locked && setEntity(v)} />
      <Field label={tt('pLegal')} value={legal} onChangeText={setLegal} editable={!locked} maxLength={200} />
      <Field label={tt('pTrade')} value={trade} onChangeText={setTrade} editable={!locked} maxLength={120} />
      {entity !== 'individual' && <Field label={tt('pTax')} value={tax} onChangeText={setTax} editable={!locked} keyboardType="numbers-and-punctuation" maxLength={14} />}
      <Text style={{ fontFamily: f.medium, fontSize: 14, color: c.ink, marginBottom: 6 }}>{tt('pSector')}</Text>
      <View style={{ marginHorizontal: -space.l, marginBottom: space.m }}><SectorChips value={sector} onChange={(v) => !locked && v && setSector(v)} /></View>
      <Field label={tt('pAddress')} value={address} onChangeText={setAddress} editable={!locked} maxLength={300} />
      <Row style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><Field label={tt('pLat')} value={lat} onChangeText={setLat} editable={!locked} keyboardType="numbers-and-punctuation" /></View>
        <View style={{ flex: 1 }}><Field label={tt('pLng')} value={lng} onChangeText={setLng} editable={!locked} keyboardType="numbers-and-punctuation" /></View></Row>
      {!locked && <Btn kind="secondary" label={busy === 'loc' ? tt('loading') : tt('pUseLocation')} disabled={!!busy} onPress={here} />}<Gap h={12} />
      <Field label={tt('pPhone')} value={phone} onChangeText={setPhone} editable={!locked} keyboardType="phone-pad" maxLength={20} />
      <Field label={tt('pEmail')} value={email} onChangeText={setEmail} editable={!locked} keyboardType="email-address" autoCapitalize="none" maxLength={120} />
      <Field label={tt('pDesc')} value={desc} onChangeText={setDesc} editable={!locked} multiline maxLength={2000} />
      {!locked && <Btn label={busy === 'save' ? tt('loading') : tt('pSave')} disabled={!okInfo || !!busy} onPress={save} />}
    </Card>
    {id && <Card>
      <H2 style={{ marginBottom: 8 }}>{tt('pDocs')}</H2>
      {required.map((k) => { const mine = docs.filter((d) => d.kind === k); const bad = mine.some((d) => d.status === 'bad'); const has = mine.some((d) => d.status !== 'bad');
        return <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: has ? c.mossSoft : bad ? c.sonSoft : c.sunk }}>
            {has ? <Line name="check" size={16} color={c.moss} width={2.2} /> : <Text style={{ fontFamily: f.bold, color: bad ? c.son : c.muted }}>{bad ? '!' : '+'}</Text>}</View>
          <View style={{ flex: 1 }}><Text style={{ fontFamily: f.bold, fontSize: 14, color: c.ink }}>{tt(`doc_${k}` as SKey)}</Text>
            <Small style={{ color: bad ? c.son : has ? c.moss : c.muted }}>{bad ? `${tt('docBad')}${mine.find((d) => d.status === 'bad')?.note ? `: ${mine.find((d) => d.status === 'bad')?.note}` : ''}` : has ? (mine.some((d) => d.status === 'ok') ? tt('docOk') : tt('docPending')) : ''}</Small></View>
          {!locked && status !== 'approved' && <Btn kind={has ? 'secondary' : 'primary'} label={busy === `doc-${k}` ? '…' : has ? tt('pRetake') : tt('pUpload')} disabled={!!busy} onPress={upload(k)} style={{ minHeight: 40 }} />}
        </View>; })}
      {docs.filter((d) => !required.includes(d.kind) || d.status === 'bad').map((d) => !locked && status !== 'approved' && <Pressable key={d.id} onPress={run('rm', async () => { await removeDocument(d.id); await load(id); })}>
        <Small style={{ color: c.son, marginTop: 6 }}>✕ {tt(`doc_${d.kind}` as SKey)} ({d.status})</Small></Pressable>)}
      <Gap h={12} /><Small>{tt('pSubmitB')}</Small><Gap h={10} />
      {['draft', 'needs_info', 'rejected'].includes(status) && <Btn label={busy === 'submit' ? tt('loading') : tt('pSubmit')} disabled={!!busy} onPress={submit} style={{ backgroundColor: svc.main, borderColor: svc.main }} />}
    </Card>}
    {!!err && <Banner tone="son" title={err} />}{!!msg && <Small style={{ color: c.moss }}>{msg}</Small>}
  </SvcScreen>;
}
