// Người duyệt gian hàng: xem kết quả AI và mức rủi ro, mở giấy tờ (liên kết 5 phút), đánh dấu giấy tờ, quyết định.
import { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { reviewProvider, reviewQueue, setDocumentStatus, signedDocUrl } from '../../src/services/api';
import { errText, useST, type SKey } from '../../src/services/text';
import { SectorLabel } from '../../src/services/ui';
import { c, f } from '../../src/theme';
import { Banner, Btn, Card, Field, Gap, H2, P, Row, Screen, Small, Tag, Wrap } from '../../src/ui';

const RISK = { low: 'moss', medium: 'turmeric', high: 'son' } as const;
export default function Providers() {
  const { tt, locale } = useST(); const [list, setList] = useState<any[]>([]); const [note, setNote] = useState<Record<string, string>>({}); const [err, setErr] = useState('');
  const load = () => reviewQueue().then(setList).catch((e) => setErr(errText(locale, e)));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const run = (fn: () => Promise<unknown>) => async () => { setErr(''); try { await fn(); await load(); } catch (e) { setErr(errText(locale, e)); } };
  const decisions = tt('adDecisions').split('|'); const codes = ['approved', 'needs_info', 'rejected', 'suspended'];
  return <Screen back title={tt('adProviders')}>
    {!!err && <Banner tone="son" title={err} />}
    {list.map((p) => <Card key={p.id} style={p.risk === 'high' ? { borderColor: c.son } : undefined}>
      <Row style={{ justifyContent: 'space-between' }}><SectorLabel code={p.sector} /><Tag tone={p.status === 'awaiting_admin' ? 'indigo' : 'plain'} label={tt(`ps_${p.status}` as SKey)} /></Row>
      <H2 style={{ marginTop: 4 }}>{p.trade_name}</H2><Small>{p.legal_name} · {tt(`e_${p.entity_type}` as SKey)}{p.tax_code ? ` · MST ${p.tax_code}` : ''}</Small>
      <Small>{p.address} {p.lat != null ? `(${Number(p.lat).toFixed(5)}, ${Number(p.lng).toFixed(5)})` : ''}</Small><Small>{p.owner_name}</Small>
      {p.risk && <View style={{ marginTop: 8 }}><Tag tone={RISK[p.risk as 'low']} label={tt(`risk_${p.risk}` as SKey)} /></View>}
      {!!p.ai_summary && <P style={{ marginTop: 6, fontSize: 13.5, lineHeight: 20 }}>{p.ai_summary}</P>}
      <Gap h={8} />
      {(p.documents as any[]).map((d) => <Row key={d.id} style={{ paddingVertical: 6, borderTopWidth: 1, borderColor: c.line }}>
        <Text style={{ flex: 1, fontFamily: f.medium, fontSize: 13.5, color: c.ink }}>{tt(`doc_${d.kind}` as SKey)}{d.status !== 'pending' ? ` · ${d.status === 'ok' ? tt('docOk') : tt('docBad')}` : ''}</Text>
        <Btn kind="ghost" label={tt('adOpenDoc')} onPress={() => signedDocUrl(d.path).then((u) => { if (u) Linking.openURL(u).catch(() => {}); })} style={{ minHeight: 36 }} />
        <Btn kind="ghost" label="✓" onPress={run(() => setDocumentStatus(d.id, 'ok', ''))} style={{ minHeight: 36 }} />
        <Btn kind="ghost" label="✕" onPress={run(() => setDocumentStatus(d.id, 'bad', note[p.id] ?? ''))} style={{ minHeight: 36 }} />
      </Row>)}
      {['awaiting_admin', 'needs_info', 'approved', 'suspended'].includes(p.status) && <>
        <Field label={tt('adNote')} value={note[p.id] ?? ''} onChangeText={(v) => setNote({ ...note, [p.id]: v })} multiline maxLength={1000} />
        <Wrap>{codes.map((k, i) => <Btn key={k} kind={k === 'approved' ? 'primary' : k === 'needs_info' ? 'secondary' : 'danger'} label={decisions[i]} onPress={run(() => reviewProvider(p.id, k, note[p.id] ?? ''))} />)}</Wrap></>}
    </Card>)}
    {!list.length && <P muted>—</P>}
  </Screen>;
}
