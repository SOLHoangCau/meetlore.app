// Tin nhắn theo từng đặt chỗ, giữa khách và đối tác. Tin nhắn mới nhất lên đầu.
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { myBookings, type BookingRow } from '../../../src/services/api';
import { useST } from '../../../src/services/text';
import { StatusTag, SvcScreen } from '../../../src/services/ui';
import { c, f } from '../../../src/theme';
import { Card, Gap, P, Row, Small } from '../../../src/ui';

export default function Messages() {
  const r = useRouter(); const { tt } = useST(); const [list, setList] = useState<BookingRow[]>([]);
  useFocusEffect(useCallback(() => { myBookings().then(setList).catch(() => {}); }, []));
  const rows = list.filter((b) => !['declined', 'expired', 'cancelled'].includes(b.status))
    .sort((a, b) => (b.last_message_at ?? b.starts_on).localeCompare(a.last_message_at ?? a.starts_on));
  return <SvcScreen title={tt('tabMessages')}>
    {rows.map((b) => <Card key={b.id} onPress={() => r.push(`/dich-vu/dat-cho/${b.id}`)}>
      <Row style={{ justifyContent: 'space-between' }}><Text style={{ flex: 1, fontFamily: f.bold, fontSize: 15, color: c.ink }} numberOfLines={1}>{b.role === 'guest' ? b.provider : (b.guest_name ?? b.title)}</Text><StatusTag status={b.status} /></Row>
      <Small numberOfLines={1}>{b.last_message ?? tt('noMessages')}</Small>
    </Card>)}
    {!rows.length && <><Gap h={24} /><P muted style={{ textAlign: 'center' }}>{tt('noMessages')}</P></>}
  </SvcScreen>;
}
