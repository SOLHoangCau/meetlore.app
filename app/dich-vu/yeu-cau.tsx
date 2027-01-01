// Yêu cầu của khách: mô tả điều cần, đối tác cùng ngành nhận thông báo và gửi báo giá trong 24 giờ.
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { closeRequest, createRequest, myRequests, type RequestRow } from '../../src/services/api';
import { isoDate, validDate, vnd } from '../../src/services/format';
import { errText, useST } from '../../src/services/text';
import { SectorChips, SvcScreen, sectorOf, svc, useServiceConfig } from '../../src/services/ui';
import { c, f } from '../../src/theme';
import { Btn, Card, Field, Gap, H2, Row, Small, Tag } from '../../src/ui';

export default function Requests() {
  const r = useRouter(); const { tt, locale } = useST(); const cfg = useServiceConfig(); const [list, setList] = useState<RequestRow[]>([]);
  const [sector, setSector] = useState<string | null>('stay'); const [area, setArea] = useState(''); const [starts, setStarts] = useState(isoDate(new Date(Date.now() + 86400000)));
  const [ends, setEnds] = useState(''); const [guests, setGuests] = useState('2'); const [budget, setBudget] = useState(''); const [note, setNote] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const load = useCallback(() => myRequests().then(setList).catch(() => {}), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const ok = !!sector && area.trim().length >= 2 && validDate(starts) && (!ends || (validDate(ends) && ends >= starts));
  const send = async () => { setBusy(true); setErr(''); try { await createRequest({ sector: sector!, area, starts, ends: ends || null, guests: Math.max(1, Number(guests) || 1), budget, note }); setArea(''); setNote(''); await load(); } catch (e) { setErr(errText(locale, e)); } finally { setBusy(false); } };
  return <SvcScreen title={tt('myRequests')} back>
    <Card>
      <Text style={{ fontFamily: f.medium, fontSize: 14, color: c.ink, marginBottom: 6 }}>{tt('reqSector')}</Text>
      <SectorChips value={sector} onChange={setSector} /><Gap h={10} />
      <Field label={tt('reqArea')} value={area} onChangeText={setArea} maxLength={120} />
      <Row style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><Field label={tt('start')} value={starts} onChangeText={setStarts} autoCapitalize="none" /></View><View style={{ flex: 1 }}><Field label={tt('end')} value={ends} onChangeText={setEnds} autoCapitalize="none" /></View></Row>
      <Field label={tt('guests')} value={guests} onChangeText={(v) => setGuests(v.replace(/\D/g, ''))} keyboardType="number-pad" />
      <Field label={tt('reqBudget')} value={budget} onChangeText={setBudget} maxLength={60} />
      <Field label={tt('note')} value={note} onChangeText={setNote} multiline maxLength={500} />
      {!!err && <Small style={{ color: c.son, marginBottom: 6 }}>{err}</Small>}
      <Btn label={tt('reqSend')} disabled={!ok || busy} onPress={send} style={{ backgroundColor: svc.main, borderColor: svc.main }} />
    </Card>
    {list.map((q) => { const sc = sectorOf(cfg, q.sector); return <Card key={q.id}>
      <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontFamily: f.bold, fontSize: 11, color: sc?.color ?? c.muted }}>{(locale === 'vi' ? sc?.vi : sc?.en)?.toUpperCase()}</Text>
        <Tag tone={q.status === 'open' ? 'moss' : 'plain'} label={q.status === 'open' ? (q.offers.length ? tt('reqOffers', { n: q.offers.length }) : tt('reqWaiting')) : tt('reqClosed')} /></Row>
      <H2 style={{ marginTop: 4 }}>{q.area}</H2><Small>{q.starts_on}{q.ends_on ? ` → ${q.ends_on}` : ''} · {tt('guestsN', { n: q.guests })}{q.budget ? ` · ${q.budget}` : ''}</Small>
      {q.offers.map((o) => <Card key={o.id} style={{ marginTop: 8, marginBottom: 0, padding: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontFamily: f.bold, fontSize: 14, color: c.ink, flex: 1 }}>{o.provider}</Text><Text style={{ fontFamily: f.bold, fontSize: 14, color: c.ink }}>{vnd(o.price_vnd)}</Text></Row>
        {!!o.note && <Small>{o.note}</Small>}<Gap h={6} /><Btn kind="secondary" label={tt('offerBook')} onPress={() => r.push(`/dich-vu/gian-hang/${o.provider_id}`)} /></Card>)}
      {q.status === 'open' && <Btn kind="ghost" label={tt('reqClose')} onPress={() => closeRequest(q.id).then(load).catch(() => {})} />}
    </Card>; })}
  </SvcScreen>;
}
