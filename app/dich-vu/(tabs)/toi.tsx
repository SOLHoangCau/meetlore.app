// Tab Tôi của phần Dịch vụ: lưới biểu tượng ngắn gọn, liên kết hành trình Tri thức, yêu cầu, gian hàng và đối soát của đối tác.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useApp } from '../../../src/lib/store';
import { myRequests, type RequestRow } from '../../../src/services/api';
import { useST, type SKey } from '../../../src/services/text';
import { Line, SvcScreen, refreshServiceConfig, sectorOf, svc, useServiceConfig } from '../../../src/services/ui';
import { c, f, space } from '../../../src/theme';
import { Avatar, Btn, Card, H2, Row, Small, Tag } from '../../../src/ui';

const JOURNEY_KEY = 'meetlore.services.useJourney';
export default function ServicesMe() {
  const r = useRouter(); const { s } = useApp(); const { tt } = useST(); const cfg = useServiceConfig();
  const [reqs, setReqs] = useState<RequestRow[]>([]); const [journey, setJourney] = useState(true);
  useEffect(() => { AsyncStorage.getItem(JOURNEY_KEY).then((v) => setJourney(v !== '0')).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => { myRequests().then(setReqs).catch(() => {}); refreshServiceConfig().catch(() => {}); }, []));
  const toggle = () => { const v = !journey; setJourney(v); AsyncStorage.setItem(JOURNEY_KEY, v ? '1' : '0').catch(() => {}); };
  const shops = cfg?.my_providers ?? []; const isPartner = shops.length > 0;
  const items: [string, SKey, string][] = [
    ['clipboard', 'requests', '/dich-vu/yeu-cau'], ['route', 'journey', '/journey'], ['calendar', 'tabBookings', '/dich-vu/dat-cho'], ['star', 'rate', '/dich-vu/dat-cho'],
    ['store', 'shop', '/dich-vu/doi-tac'], ...(isPartner ? [['ledger', 'settlement', '/dich-vu/doi-tac/doi-soat'] as [string, SKey, string]] : [['bell', 'notices', '/me/privacy'] as [string, SKey, string]]),
    ['send', 'feedback', '/dich-vu/phan-hoi'], ['doc', 'terms', '/legal/terms'],
  ];
  return <SvcScreen title={tt('tabMe')}>
    <Row style={{ marginBottom: space.m, gap: 12 }}><Avatar uri={s.profile.avatar} name={s.profile.displayName || s.email || ''} size={52} />
      <View style={{ flex: 1 }}><Text style={{ fontFamily: f.bold, fontSize: 17, color: c.ink }}>{s.profile.displayName}</Text>{isPartner && <Small>{shops.map((x) => x.name).join(' · ')}</Small>}</View></Row>
    <Card style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 4, paddingVertical: 14, rowGap: 14 }}>
      {items.map(([icon, label, href]) => <Pressable key={label + href} accessibilityRole="link" onPress={() => r.push(href as any)} style={{ width: '25%', alignItems: 'center', gap: 6, minHeight: 56 }}>
        <Line name={icon} size={26} /><Text style={{ fontFamily: f.body, fontSize: 12, color: c.ink, textAlign: 'center' }} numberOfLines={1}>{tt(label)}</Text></Pressable>)}
    </Card>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: journey }} onPress={toggle}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 14, minHeight: 56, marginBottom: space.m }}>
      <Line name="link" size={22} color={svc.know} /><View style={{ flex: 1 }}><Text style={{ fontFamily: f.bold, fontSize: 14, color: c.ink }}>{tt('meJourney')}</Text><Small>{tt('meJourneyB')}</Small></View>
      <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: journey ? svc.know : c.muted, backgroundColor: journey ? svc.know : c.surface, alignItems: 'center', justifyContent: 'center' }}>{journey && <Line name="check" size={15} color={c.white} width={2.2} />}</View>
    </Pressable>
    <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><H2>{tt('myRequests')}</H2><Btn label={tt('newRequest')} onPress={() => r.push('/dich-vu/yeu-cau')} style={{ minHeight: 40, backgroundColor: svc.main, borderColor: svc.main }} /></Row>
    {reqs.slice(0, 4).map((q) => { const sc = sectorOf(cfg, q.sector); return <Card key={q.id} onPress={() => r.push('/dich-vu/yeu-cau')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: sc?.color ?? c.muted }} /><Text style={{ flex: 1, fontFamily: f.bold, fontSize: 14, color: c.ink }} numberOfLines={1}>{q.area}</Text>
      {q.status === 'open' ? <Tag tone={q.offers.length ? 'moss' : 'plain'} label={q.offers.length ? tt('reqOffers', { n: q.offers.length }) : tt('reqWaiting')} /> : <Tag tone="plain" label={tt('reqClosed')} />}</Card>; })}
    {!reqs.length && <Small>{tt('noRequests')}</Small>}
  </SvcScreen>;
}
