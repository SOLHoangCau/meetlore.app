// Đặt chỗ của tôi (khách) và đặt chỗ gửi tới gian hàng của tôi (đối tác).
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { myBookings, type BookingRow } from '../../../src/services/api';
import { vnd } from '../../../src/services/format';
import { errText, useST } from '../../../src/services/text';
import { SectorLabel, Seg, StatusTag, SvcScreen } from '../../../src/services/ui';
import { c, f } from '../../../src/theme';
import { Card, Gap, P, Row, Small } from '../../../src/ui';

const ACTIVE = ['held', 'confirmed'];
export default function Bookings() {
  const r = useRouter(); const { tt, locale } = useST(); const [list, setList] = useState<BookingRow[]>([]); const [tab, setTab] = useState('active'); const [err, setErr] = useState('');
  useFocusEffect(useCallback(() => { myBookings().then(setList).catch((e) => setErr(errText(locale, e))); }, [locale]));
  const shown = list.filter((b) => (tab === 'active' ? ACTIVE.includes(b.status) : !ACTIVE.includes(b.status)));
  return <SvcScreen title={tt('tabBookings')}>
    <Seg items={[['active', `${tt('active')} · ${list.filter((b) => ACTIVE.includes(b.status)).length}`], ['past', tt('past')]]} value={tab} onChange={setTab} />
    {!!err && <Small style={{ color: c.son }}>{err}</Small>}
    {shown.map((b) => <Card key={b.id} onPress={() => r.push(`/dich-vu/dat-cho/${b.id}`)}>
      <Row style={{ justifyContent: 'space-between' }}><SectorLabel code={b.sector} /><StatusTag status={b.status} /></Row>
      <Text style={{ fontFamily: f.bold, fontSize: 15, color: c.ink, marginTop: 4 }}>{b.role === 'guest' ? b.provider : `${b.title} · ${tt('guestName', { x: b.guest_name ?? '' })}`}</Text>
      <Small>{b.starts_on}{b.ends_on ? ` → ${b.ends_on}` : ''}{b.slot ? ` · ${b.slot}` : ''} · {vnd(b.amount_vnd)}</Small>
      <Small>{tt('code')}: {b.code}</Small>
    </Card>)}
    {!shown.length && <View><Gap h={24} /><P muted style={{ textAlign: 'center' }}>{tt('bookingsEmpty')}</P></View>}
  </SvcScreen>;
}
