// Gian hàng của tôi: danh sách gian hàng và bước tiếp theo của từng gian hàng.
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Text } from 'react-native';
import { useApp } from '../../../src/lib/store';
import type { MyProvider } from '../../../src/services/api';
import { useST, type SKey } from '../../../src/services/text';
import { SvcScreen, refreshServiceConfig, svc, useServiceConfig } from '../../../src/services/ui';
import { c, f } from '../../../src/theme';
import { Banner, Btn, Card, Gap, P, Row, Small, Tag } from '../../../src/ui';

const nextHref = (x: MyProvider) => (x.status === 'approved' ? (x.signed ? `/dich-vu/doi-tac/quan-ly?id=${x.id}` : `/dich-vu/doi-tac/hop-dong?id=${x.id}`) : `/dich-vu/doi-tac/ho-so?id=${x.id}`);
const TONE: Record<string, 'moss' | 'turmeric' | 'son' | 'plain' | 'indigo'> = { draft: 'plain', ai_review: 'indigo', awaiting_admin: 'indigo', needs_info: 'turmeric', approved: 'moss', rejected: 'son', suspended: 'son' };

export default function MyShops() {
  const r = useRouter(); const { verified } = useApp(); const { tt } = useST(); const cfg = useServiceConfig();
  useFocusEffect(useCallback(() => { refreshServiceConfig().catch(() => {}); }, []));
  const shops = cfg?.my_providers ?? [];
  return <SvcScreen title={tt('myShops')} back>
    {!verified && <Banner tone="turmeric" title={tt('e_verification_required')}><Gap h={6} /><Btn kind="secondary" label={tt('help')} onPress={() => r.push('/verification')} /></Banner>}
    {shops.map((x) => <Card key={x.id} onPress={() => r.push(nextHref(x) as any)}>
      <Row style={{ justifyContent: 'space-between' }}><Text style={{ flex: 1, fontFamily: f.bold, fontSize: 16, color: c.ink }}>{x.name}</Text><Tag tone={TONE[x.status]} label={tt(`ps_${x.status}` as SKey)} /></Row>
      {x.status === 'approved' && <Small style={{ marginTop: 4, color: x.signed ? c.moss : svc.main }}>{x.signed ? tt('pLive') : tt('pNeedsContract')}</Small>}
    </Card>)}
    {!shops.length && <P muted>{tt('pSubmitB')}</P>}
    <Gap h={8} /><Btn label={tt('becomePartner')} disabled={!verified} onPress={() => r.push('/dich-vu/doi-tac/ho-so')} style={{ backgroundColor: svc.main, borderColor: svc.main }} />
  </SvcScreen>;
}
