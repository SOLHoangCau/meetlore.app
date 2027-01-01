// Khám phá: bản đồ đối tác, nốt màu theo ngành, ô tìm kiếm, lọc ngành, chuyển sang danh sách.
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { explore, type ShopCard } from '../../../src/services/api';
import { ServiceMap } from '../../../src/services/ServiceMap';
import { errText, useST } from '../../../src/services/text';
import { Line, SectorChips, ShopRow, SvcScreen, lightPin, sectorOf, useServiceConfig } from '../../../src/services/ui';
import { c, f, space } from '../../../src/theme';
import { Banner, Btn, Gap, P, Small } from '../../../src/ui';

export default function Explore() {
  const r = useRouter(); const { tt, locale } = useST(); const cfg = useServiceConfig(); const { height: winH } = useWindowDimensions();
  const [q, setQ] = useState(''); const [sector, setSector] = useState<string | null>(null); const [list, setList] = useState<ShopCard[]>([]);
  const [view, setView] = useState<'map' | 'list'>('map'); const [picked, setPicked] = useState<string | null>(null); const [err, setErr] = useState('');
  useEffect(() => {
    if (!cfg?.enabled) return; const id = setTimeout(() => explore(sector, q.trim() || null).then((x) => { setList(x); setErr(''); }).catch((e) => setErr(errText(locale, e))), q ? 300 : 0);
    return () => clearTimeout(id);
  }, [sector, q, cfg?.enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  const pins = useMemo(() => list.filter((x) => x.lat != null && x.lng != null).map((x) => { const sc = sectorOf(cfg, x.sector);
    return { id: x.id, lat: x.lat!, lng: x.lng!, color: sc?.color ?? '#6B7280', letter: sc?.letter ?? '•', label: x.trade_name, dark: lightPin(sc?.color ?? ''), selected: x.id === picked }; }), [list, picked, cfg]);
  const sel = list.find((x) => x.id === picked) ?? null;

  if (cfg && !cfg.enabled) return <SvcScreen title={tt('svcTitle')}><Banner tone="turmeric" title={tt('svcClosed')} body={tt('svcClosedB')} /><Btn kind="secondary" label={tt('becomePartner')} onPress={() => r.push('/dich-vu/doi-tac')} /></SvcScreen>;
  return <SvcScreen title={tt('svcTitle')} scroll={false}>
    <View style={{ paddingHorizontal: space.l, gap: 8, paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 12 }}>
        <Line name="search" size={18} color={c.muted} width={2} />
        <TextInput accessibilityLabel={tt('search')} value={q} onChangeText={setQ} placeholder={tt('search')} placeholderTextColor={c.muted} returnKeyType="search"
          style={{ flex: 1, fontFamily: f.body, fontSize: 15, color: c.ink, paddingVertical: 10 }} />
      </View>
    </View>
    <View><SectorChips value={sector} onChange={(v) => { setSector(v); setPicked(null); }} /></View>
    {!!err && <View style={{ paddingHorizontal: space.l }}><Small style={{ color: c.son }}>{err}</Small></View>}
    <View style={{ flex: 1, marginTop: 8 }}>
      {view === 'map' ? <View style={{ flex: 1, minHeight: Math.max(320, winH - 330) }}>
        <ServiceMap pins={pins} onPick={setPicked} height={Math.max(320, winH - 330)} />
        {!list.length && <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12, backgroundColor: c.surface, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.line }}><Small>{tt('noResults')}</Small></View>}
        <Pressable accessibilityRole="button" onPress={() => setView('list')} style={{ position: 'absolute', right: 14, top: 14, minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: c.surface, justifyContent: 'center', borderWidth: 1, borderColor: c.line }}>
          <Text style={{ fontFamily: f.bold, fontSize: 13, color: c.ink }}>{tt('list')}</Text></Pressable>
        {sel && <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }}><ShopRow x={sel} onPress={() => r.push(`/dich-vu/gian-hang/${sel.id}`)} /></View>}
      </View> : <ScrollView contentContainerStyle={{ paddingHorizontal: space.l, paddingBottom: 24 }}>
        {<Pressable accessibilityRole="button" onPress={() => setView('map')} style={{ alignSelf: 'flex-end', minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: c.surface, justifyContent: 'center', borderWidth: 1, borderColor: c.line, marginBottom: 8 }}>
          <Text style={{ fontFamily: f.bold, fontSize: 13, color: c.ink }}>{tt('mapView')}</Text></Pressable>}
        {list.map((x) => <ShopRow key={x.id} x={x} onPress={() => r.push(`/dich-vu/gian-hang/${x.id}`)} />)}
        {!list.length && <><Gap h={24} /><P muted style={{ textAlign: 'center' }}>{tt('noResults')}</P></>}
      </ScrollView>}
    </View>
  </SvcScreen>;
}
