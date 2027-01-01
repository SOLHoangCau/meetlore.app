// Trang Home: hai cửa vào (Tri thức, Dịch vụ), dải trượt đối tác, nhà tài trợ và hoạt động.
// Các khối dưới đọc từ bảng home_blocks trên Supabase, nên đổi nội dung không cần build lại app.
import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../src/lib/store';
import { explore, imageUrl, loadHomeBlocks, type HomeBlock, type ShopCard } from '../src/services/api';
import { vnd } from '../src/services/format';
import { useST, type SKey } from '../src/services/text';
import { Line, SectorLabel, svc, useServiceConfig } from '../src/services/ui';
import { c, f, space } from '../src/theme';
import { H1, H2, Seal, Small } from '../src/ui';

export default function Home() {
  const { s } = useApp(); const r = useRouter(); const insets = useSafeAreaInsets(); const { tt, locale } = useST(); const cfg = useServiceConfig(); const { width } = useWindowDimensions();
  const [blocks, setBlocks] = useState<HomeBlock[]>([]); const [shops, setShops] = useState<ShopCard[]>([]);
  useEffect(() => { loadHomeBlocks().then(setBlocks).catch(() => {}); }, []);
  useEffect(() => { if (cfg?.enabled) explore(null, null).then((x) => setShops(x.slice(0, 8))).catch(() => {}); }, [cfg?.enabled]);
  if (!s.email) return <Redirect href="/" />;
  const open = (link: string | null) => { if (!link) return; if (link.startsWith('/')) r.push(link as any); else Linking.openURL(link).catch(() => {}); };
  const L = (b: HomeBlock, k: 'title' | 'subtitle' | 'tag') => (locale === 'vi' ? b[`${k}_vi`] : b[`${k}_en`] || b[`${k}_vi`]) ?? '';
  const carousel = blocks.filter((b) => b.kind === 'carousel'); const sponsors = blocks.filter((b) => b.kind === 'sponsor'); const acts = blocks.filter((b) => b.kind === 'activity');
  const cardW = Math.min(280, Math.max(220, (Math.min(width, 560) - 32) * 0.72));
  const name = s.profile.displayName.trim().split(/\s+/).slice(-1)[0] || '';

  const tile = (key: 'know' | 'svc') => {
    const know = key === 'know'; const off = !know && !cfg?.enabled;
    return <Pressable accessibilityRole="button" accessibilityState={{ disabled: off }} disabled={off} onPress={() => r.replace(know ? '/hubs' : '/dich-vu/kham-pha')}
      style={({ pressed }) => [{ flex: 1, minHeight: 176, borderRadius: 20, padding: 16, gap: 10, backgroundColor: know ? svc.know : svc.main }, off && { opacity: 0.55 }, pressed && { opacity: 0.88 }]}>
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}><Line name={know ? 'doc' : 'store'} color={c.white} /></View>
      <Text style={{ fontFamily: f.serif, fontSize: 19, lineHeight: 24, color: c.white }}>{tt(know ? 'homeKnow' : 'homeSvc')}</Text>
      <Text style={{ fontFamily: f.body, fontSize: 12.5, lineHeight: 18, color: 'rgba(255,255,255,0.88)' }}>{off ? tt('homeSoon') : tt(know ? 'homeKnowB' : 'homeSvcB')}</Text>
    </Pressable>;
  };
  const slide = (key: string, title: string, tag: string, sub: string, img: string | null, onPress: () => void, tagNode?: any) =>
    <Pressable key={key} accessibilityRole="link" onPress={onPress} style={{ width: cardW, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
      {img ? <Image source={{ uri: img }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: c.sunk }} /> : <View style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: svc.soft, alignItems: 'center', justifyContent: 'center' }}><Line name="store" size={32} color={svc.main} /></View>}
      <View style={{ padding: 12, gap: 3 }}>{tagNode ?? (!!tag && <Text style={{ fontFamily: f.bold, fontSize: 11, color: svc.main, letterSpacing: 0.5 }}>{tag.toUpperCase()}</Text>)}
        <Text numberOfLines={1} style={{ fontFamily: f.bold, fontSize: 15, color: c.ink }}>{title}</Text>{!!sub && <Small numberOfLines={1}>{sub}</Small>}</View>
    </Pressable>;

  const slides = carousel.length ? carousel.map((b) => slide(b.id, L(b, 'title'), L(b, 'tag'), L(b, 'subtitle'), imageUrl(b.image, 'media'), () => open(b.link)))
    : shops.map((x) => slide(x.id, x.trade_name, '', x.min_price != null ? `${tt('from', { x: vnd(x.min_price) })}${x.unit ? tt(`unit_${x.unit}` as SKey) : ''}` : x.address, imageUrl(x.cover), () => r.push(`/dich-vu/gian-hang/${x.id}`), <SectorLabel code={x.sector} />));

  return <View style={{ flex: 1, backgroundColor: c.paper, paddingTop: insets.top }}>
    <ScrollView contentContainerStyle={{ alignItems: 'center', paddingBottom: insets.bottom + 32 }}>
      <View style={{ width: '100%', maxWidth: 560, paddingHorizontal: space.l, gap: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Seal size={32} /><H2>MeetLore</H2></View>
          <Pressable accessibilityRole="button" accessibilityLabel={tt('notices')} onPress={() => r.push('/me')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Line name="bell" size={20} />{s.notices.some((n) => !n.read) && <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: svc.main }} />}</Pressable>
        </View>
        <View style={{ gap: 4 }}>{!!name && <Small>{tt('homeHello', { x: name })}</Small>}<H1 style={{ fontSize: 26, lineHeight: 33 }}>{tt('homeQ')}</H1></View>
        <View style={{ flexDirection: 'row', gap: 12 }}>{tile('know')}{tile('svc')}</View>

        {slides.length > 0 && <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><H2 style={{ fontSize: 17 }}>{tt('homePartners')}</H2>
            {cfg?.enabled && <Pressable accessibilityRole="link" onPress={() => r.push('/dich-vu/kham-pha')} hitSlop={8}><Text style={{ fontFamily: f.bold, fontSize: 13, color: svc.main }}>{tt('homeMap')}</Text></Pressable>}</View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardW + 12} decelerationRate="fast" style={{ marginHorizontal: -space.l }} contentContainerStyle={{ gap: 12, paddingHorizontal: space.l }}>{slides}</ScrollView>
        </View>}

        {(sponsors.length > 0 || acts.length > 0) && <View style={{ gap: 10 }}>
          <H2 style={{ fontSize: 17 }}>{tt('homeSponsors')}</H2>
          {sponsors.map((b) => { const img = imageUrl(b.image, 'media'); return <Pressable key={b.id} accessibilityRole="link" onPress={() => open(b.link)} style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: c.mossSoft, minHeight: 132, justifyContent: 'flex-end' }}>
            {img && <Image source={{ uri: img }} accessibilityIgnoresInvertColors style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />}
            <View style={{ padding: 14, backgroundColor: img ? 'rgba(27,42,51,0.55)' : 'transparent' }}>{!!L(b, 'tag') && <Text style={{ fontFamily: f.bold, fontSize: 11, color: img ? c.white : c.moss, letterSpacing: 0.5 }}>{L(b, 'tag').toUpperCase()}</Text>}
              <Text style={{ fontFamily: f.serif, fontSize: 17, color: img ? c.white : c.ink }}>{L(b, 'title')}</Text>{!!L(b, 'subtitle') && <Text style={{ fontFamily: f.body, fontSize: 13, color: img ? c.white : c.muted }}>{L(b, 'subtitle')}</Text>}</View>
          </Pressable>; })}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{acts.map((b) => <Pressable key={b.id} accessibilityRole="link" onPress={() => open(b.link)}
            style={{ flexGrow: 1, flexBasis: '45%', borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, padding: 12, gap: 6 }}>
            {!!L(b, 'tag') && <Text style={{ fontFamily: f.bold, fontSize: 11, color: svc.know, letterSpacing: 0.5 }}>{L(b, 'tag').toUpperCase()}</Text>}
            <Text style={{ fontFamily: f.bold, fontSize: 14, lineHeight: 19, color: c.ink }}>{L(b, 'title')}</Text>{!!L(b, 'subtitle') && <Small>{L(b, 'subtitle')}</Small>}</Pressable>)}</View>
        </View>}
        {!slides.length && !sponsors.length && !acts.length && <Small>{tt('homeNoBlocks')}</Small>}
      </View>
    </ScrollView>
  </View>;
}
