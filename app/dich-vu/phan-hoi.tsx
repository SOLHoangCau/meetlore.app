// Phản hồi gửi MeetLore: góp ý, đối soát, chất lượng dịch vụ, lỗi ứng dụng. Đối tác gửi kèm gian hàng (tham số provider).
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { myFeedback, sendFeedback, type FeedbackRow } from '../../src/services/api';
import { errText, useST, type SKey } from '../../src/services/text';
import { Seg, SvcScreen, svc } from '../../src/services/ui';
import { c } from '../../src/theme';
import { Banner, Btn, Card, Field, H2, P, Small, Tag } from '../../src/ui';

export default function Feedback() {
  const { provider, kind: k0, ref: r0 } = useLocalSearchParams<{ provider?: string; kind?: string; ref?: string }>(); const { tt, locale } = useST();
  const [kind, setKind] = useState(k0 ?? 'platform'); const [ref, setRef] = useState(r0 ?? ''); const [body, setBody] = useState(''); const [list, setList] = useState<FeedbackRow[]>([]);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const load = useCallback(() => myFeedback().then(setList).catch(() => {}), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const send = async () => { setBusy(true); setErr(''); try { await sendFeedback(provider ?? null, kind, ref, body.trim()); setBody(''); setMsg(tt('fSent')); await load(); } catch (e) { setErr(errText(locale, e)); } finally { setBusy(false); } };
  const kinds = (provider ? ['platform', 'settlement', 'app'] : ['platform', 'quality', 'app']).map((x) => [x, tt(`fk_${x}` as SKey)] as [string, string]);
  return <SvcScreen title={tt('fTitle')} back>
    <Card><Seg items={kinds} value={kind} onChange={setKind} />
      {(kind === 'settlement' || kind === 'quality') && <Field label={tt('code')} value={ref} onChangeText={setRef} autoCapitalize="characters" maxLength={80} />}
      <Field label={tt('fBody')} value={body} onChangeText={setBody} multiline maxLength={2000} />
      {!!err && <Small style={{ color: c.son, marginBottom: 6 }}>{err}</Small>}
      <Btn label={tt('fSend')} disabled={body.trim().length < 3 || busy} onPress={send} style={{ backgroundColor: svc.main, borderColor: svc.main }} /></Card>
    {!!msg && <Banner tone="moss" title={msg} />}
    {list.length > 0 && <H2 style={{ marginBottom: 8 }}>{tt('fMine')}</H2>}
    {list.map((x) => <Card key={x.id}><Tag tone={x.status === 'open' ? 'turmeric' : 'moss'} label={tt(`fk_${x.kind}` as SKey)} /><P style={{ marginTop: 6 }}>{x.body}</P>{!!x.reply && <Small style={{ color: c.ink, marginTop: 4 }}>{tt('fReply', { x: x.reply })}</Small>}</Card>)}
  </SvcScreen>;
}
