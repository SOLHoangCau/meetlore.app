// Đối soát của đối tác: xem số liệu tháng, tải file CSV, tự đối soát bằng file của mình, xác nhận hoặc khiếu nại, gửi phản hồi.
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { checkSettlement, dashboard, respondSettlement, settlementLines, type Settlement } from '../../../src/services/api';
import { readPicked, saveText } from '../../../src/services/files';
import { parseOwnCsv, settlementCsv, vnd } from '../../../src/services/format';
import { errText, useST, type SKey } from '../../../src/services/text';
import { Seg, SvcScreen, svc, useServiceConfig } from '../../../src/services/ui';
import { c, f, space } from '../../../src/theme';
import { Banner, Btn, Card, Field, Gap, H2, P, Row, Small, Tag } from '../../../src/ui';

const TONE = { sent: 'turmeric', confirmed: 'moss', disputed: 'son', paid: 'indigo' } as const;
export default function Statements() {
  const { id: id0 } = useLocalSearchParams<{ id?: string }>(); const r = useRouter(); const { tt, locale } = useST(); const cfg = useServiceConfig();
  const live = (cfg?.my_providers ?? []).filter((x) => x.status === 'approved' || x.status === 'suspended');
  const [pid, setPid] = useState<string | null>(id0 ?? null); const id = pid ?? live[0]?.id ?? null;
  const [list, setList] = useState<Settlement[]>([]); const [notes, setNotes] = useState<Record<string, string>>({}); const [err, setErr] = useState(''); const [busy, setBusy] = useState('');
  const load = useCallback(() => { if (id) dashboard(id).then((d) => setList(d.settlements)).catch((e) => setErr(errText(locale, e))); }, [id, locale]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const run = (key: string, fn: () => Promise<unknown>) => async () => { setBusy(key); setErr(''); try { await fn(); load(); } catch (e) { setErr(errText(locale, e)); } finally { setBusy(''); } };
  const month = (m: string) => m.slice(0, 7).split('-').reverse().join('/');
  const download = (x: Settlement) => run(`dl-${x.id}`, async () => saveText(`doi-soat-${x.month.slice(0, 7)}.csv`, settlementCsv(await settlementLines(x.id))));
  const check = (x: Settlement) => run(`ck-${x.id}`, async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel'], copyToCacheDirectory: true }); if (res.canceled) return;
    const a = res.assets[0]; const rows = parseOwnCsv(await readPicked(a.uri, (a as any).file)); await checkSettlement(x.id, rows);
  });
  if (!id) return <SvcScreen title={tt('sTitle')} back><P muted>{tt('sEmpty')}</P></SvcScreen>;
  return <SvcScreen title={tt('sTitle')} back>
    {live.length > 1 && <Seg items={live.map((x) => [x.id, x.name] as [string, string])} value={id} onChange={setPid} />}
    {!list.length && <P muted>{tt('sEmpty')}</P>}
    {list.map((x) => { const cr = x.check_result; const canRespond = x.status === 'sent' || x.status === 'disputed'; return <Card key={x.id}>
      <Row style={{ justifyContent: 'space-between' }}><H2>{tt('sMonth', { x: month(x.month) })}</H2><Tag tone={TONE[x.status]} label={tt(`ss_${x.status}` as SKey)} /></Row>
      <Small>{tt('sBookings', { n: x.bookings })}</Small><Gap h={8} />
      {([[tt('sOnsite'), x.onsite_gross, x.onsite_fee], [tt('sPlatform'), x.platform_gross, x.platform_fee]] as const).map(([label, g, fee]) => <Row key={label} style={{ justifyContent: 'space-between', paddingVertical: 3 }}>
        <Small>{label}</Small><Text style={{ fontFamily: f.medium, fontSize: 13.5, color: c.ink }}>{vnd(g)} · {tt('sFee')} {vnd(fee)}</Text></Row>)}
      <View style={{ height: 1, backgroundColor: c.line, marginVertical: 6 }} />
      <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontFamily: f.bold, fontSize: 15, color: c.ink }}>{x.net_vnd >= 0 ? tt('sNetPay') : tt('sNetGet')}</Text><Text style={{ fontFamily: f.bold, fontSize: 15, color: c.ink }}>{vnd(Math.abs(x.net_vnd))}</Text></Row>
      <Gap h={12} /><Btn kind="secondary" label={busy === `dl-${x.id}` ? tt('loading') : tt('sDownload')} disabled={!!busy} onPress={download(x)} />
      <Gap h={8} /><Btn kind="secondary" label={busy === `ck-${x.id}` ? tt('loading') : tt('sCheck')} disabled={!!busy} onPress={check(x)} /><Small style={{ marginTop: 4 }}>{tt('sCheckB')}</Small>
      {cr && <Banner tone={cr.missing_in_file.length || cr.missing_on_server.length || cr.amount_diff.length ? 'turmeric' : 'moss'} title={tt('sMatched', { n: cr.matched, m: cr.server_count })}>
        {cr.missing_in_file.length > 0 && <Small style={{ color: c.ink }}>{tt('sMissingFile', { x: cr.missing_in_file.slice(0, 20).join(', ') })}</Small>}
        {cr.missing_on_server.length > 0 && <Small style={{ color: c.ink }}>{tt('sMissingServer', { x: cr.missing_on_server.slice(0, 20).join(', ') })}</Small>}
        {cr.amount_diff.length > 0 && <Small style={{ color: c.ink }}>{tt('sDiff', { x: cr.amount_diff.slice(0, 10).map((d) => `${d.code} (${vnd(d.server)} ≠ ${d.file == null ? '?' : vnd(d.file)})`).join(', ') })}</Small>}
      </Banner>}
      {!!x.provider_note && <Small style={{ marginTop: 6 }}>“{x.provider_note}”</Small>}
      {canRespond && <><Gap h={10} /><Field label={tt('sDisputeNote')} value={notes[x.id] ?? ''} onChangeText={(v) => setNotes({ ...notes, [x.id]: v })} multiline maxLength={1000} />
        <Row><Btn style={{ flex: 1 }} kind="secondary" label={tt('sDispute')} disabled={!!busy || !(notes[x.id] ?? '').trim()} onPress={run('resp', () => respondSettlement(x.id, false, notes[x.id]))} />
          {x.status === 'sent' && <Btn style={{ flex: 1, backgroundColor: svc.main, borderColor: svc.main }} label={tt('sAgree')} disabled={!!busy} onPress={run('resp', () => respondSettlement(x.id, true, notes[x.id] ?? ''))} />}</Row></>}
    </Card>; })}
    <Gap h={space.s} /><Btn kind="ghost" label={tt('feedback')} onPress={() => r.push(`/dich-vu/phan-hoi?provider=${id}&kind=settlement`)} />
    {!!err && <Banner tone="son" title={err} />}
  </SvcScreen>;
}
