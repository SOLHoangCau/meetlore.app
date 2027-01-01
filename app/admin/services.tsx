// Dịch vụ: hàng chờ phản hồi (góp ý, báo cáo chất lượng, khiếu nại đối soát) và bảng đối soát hằng tháng.
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { allSettlements, answerFeedback, buildSettlements, feedbackQueue, markPaid } from '../../src/services/api';
import { vnd } from '../../src/services/format';
import { errText, useST, type SKey } from '../../src/services/text';
import { Seg } from '../../src/services/ui';
import { c, f } from '../../src/theme';
import { Banner, Btn, Card, Field, Gap, P, Row, Screen, Small, Tag } from '../../src/ui';

const lastMonth = () => { const d = new Date(Date.now() + 7 * 3600000); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 10); };
export default function ServicesAdmin() {
  const { tt, locale } = useST(); const [tab, setTab] = useState('feedback'); const [fb, setFb] = useState<any[]>([]); const [st, setSt] = useState<any[]>([]);
  const [reply, setReply] = useState<Record<string, string>>({}); const [month, setMonth] = useState(lastMonth()); const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const load = () => Promise.all([feedbackQueue().then(setFb), allSettlements().then(setSt)]).catch((e) => setErr(errText(locale, e)));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const run = (fn: () => Promise<unknown>) => async () => { setErr(''); setMsg(''); try { const x = await fn(); if (typeof x === 'number') setMsg(String(x)); await load(); } catch (e) { setErr(errText(locale, e)); } };
  return <Screen back title={tt('adServices')}>
    <Seg items={[['feedback', tt('feedback')], ['settlements', tt('settlement')]]} value={tab} onChange={setTab} />
    {!!err && <Banner tone="son" title={err} />}
    {tab === 'feedback' && fb.map((x) => <Card key={x.id} style={x.kind === 'quality' ? { borderColor: c.son } : undefined}>
      <Row style={{ justifyContent: 'space-between' }}><Tag tone={x.status === 'open' ? 'turmeric' : 'moss'} label={tt(`fk_${x.kind}` as SKey)} /><Small>{new Date(x.at).toLocaleString('vi-VN')}</Small></Row>
      <Small style={{ marginTop: 4 }}>{x.from}{x.provider ? ` · ${x.provider}` : ''}{x.ref ? ` · ${x.ref}` : ''}</Small><P>{x.body}</P>
      {x.reply ? <Small style={{ color: c.ink }}>↳ {x.reply}</Small> : <>
        <Field label={tt('adReply')} value={reply[x.id] ?? ''} onChangeText={(v) => setReply({ ...reply, [x.id]: v })} multiline maxLength={2000} />
        <Row><Btn style={{ flex: 1 }} kind="secondary" label={tt('adReply')} disabled={!(reply[x.id] ?? '').trim()} onPress={run(() => answerFeedback(x.id, reply[x.id], false))} />
          <Btn style={{ flex: 1 }} label={tt('adClose')} disabled={!(reply[x.id] ?? '').trim()} onPress={run(() => answerFeedback(x.id, reply[x.id], true))} /></Row></>}
    </Card>)}
    {tab === 'settlements' && <>
      <Card><Field label="YYYY-MM-01" value={month} onChangeText={setMonth} autoCapitalize="none" /><Btn label={tt('adBuild')} disabled={!/^\d{4}-\d{2}-01$/.test(month)} onPress={run(() => buildSettlements(month))} />{!!msg && <Small style={{ marginTop: 6 }}>{msg}</Small>}</Card>
      {st.map((x) => <Card key={x.id}><Row style={{ justifyContent: 'space-between' }}><Text style={{ fontFamily: f.bold, color: c.ink }}>{x.month.slice(0, 7)} · {x.provider_id.slice(0, 8)}</Text><Tag tone={x.status === 'disputed' ? 'son' : x.status === 'paid' ? 'indigo' : 'moss'} label={tt(`ss_${x.status}` as SKey)} /></Row>
        <Small>{tt('sBookings', { n: x.bookings })} · {x.net_vnd >= 0 ? tt('sNetPay') : tt('sNetGet')} {vnd(Math.abs(x.net_vnd))}</Small>{!!x.provider_note && <Small>“{x.provider_note}”</Small>}
        {['confirmed', 'sent'].includes(x.status) && <><Gap h={6} /><Btn kind="secondary" label={tt('adPaid')} onPress={run(() => markPaid(x.id))} /></>}</Card>)}
    </>}
  </Screen>;
}
