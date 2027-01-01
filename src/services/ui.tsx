// Thành phần giao diện dùng chung của phần Dịch vụ.
import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../lib/store';
import { c, f, space } from '../theme';
import { Card, H1, Row, Small, Tag } from '../ui';
import { imageUrl, loadConfig, type BookingStatus, type Sector, type ServiceConfig, type ShopCard } from './api';
import { vnd } from './format';
import { useST, type SKey } from './text';

/** Màu riêng của phần Dịch vụ (nâu đất), để người dùng luôn biết mình đang ở phần nào. Phần Tri thức giữ màu của app. */
export const svc = { main: '#9A4615', soft: '#F6DFCF', know: '#2F6146' };

// ===== Cấu hình (đọc một lần, dùng chung) =====
let cache: ServiceConfig | null = null; let pending: Promise<ServiceConfig> | null = null; const subs = new Set<(x: ServiceConfig) => void>();
export function refreshServiceConfig() {
  pending = loadConfig().then((x) => { cache = x; subs.forEach((f) => f(x)); return x; }).finally(() => { pending = null; });
  return pending;
}
export function useServiceConfig(): ServiceConfig | null {
  const { s } = useApp(); const [v, setV] = useState<ServiceConfig | null>(cache);
  useEffect(() => { subs.add(setV); if (!cache && !pending && s.email) refreshServiceConfig().catch(() => {}); return () => { subs.delete(setV); }; }, [s.email, s.userId]);
  return v;
}
export const sectorOf = (cfg: ServiceConfig | null, code: string): Sector | undefined => cfg?.sectors.find((x) => x.code === code);

// ===== Biểu tượng nét đơn sắc =====
const P: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z', swap: 'M7 7h13l-4-4 M17 17H4l4 4', map: 'M9 3 3 6v15l6-3 6 3 6-3V3l-6 3-6-3Z M9 3v15 M15 6v15',
  calendar: 'M4 5h16v16H4Z M4 10h16 M8 3v4 M16 3v4', chat: 'M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12Z', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 21a8 8 0 0 1 16 0',
  clipboard: 'M9 4h6v3H9Z M9 5H6v16h12V5h-3 M9 12h6 M9 16h4', route: 'M6 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z M18 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z',
  store: 'M3 9l1.5-5h15L21 9 M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z M5 13v8h14v-8', bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9 M10.3 21a1.94 1.94 0 0 0 3.4 0',
  doc: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z M14 3v6h6 M8 13h8 M8 17h5', help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6 M12 17.5v.01',
  ledger: 'M5 3h14v18H5Z M9 7h6 M9 11h6 M9 15h3', send: 'M4 12 20 4l-6 16-3-7-7-1Z', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z M20 20l-3.5-3.5', back: 'M15 5l-7 7 7 7', check: 'M5 12.5l4.5 4.5L19 7',
};
export function Line({ name, size = 24, color = c.ink, width = 1.6 }: { name: string; size?: number; color?: string; width?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"><Path d={P[name] ?? ''} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}

// ===== Nút chuyển giữa hai phần =====
export function SpaceSwitch({ to }: { to: 'knowledge' | 'services' }) {
  const r = useRouter(); const { tt } = useST(); const cfg = useServiceConfig();
  if (to === 'services' && !cfg?.enabled) return null;
  const bg = to === 'knowledge' ? svc.know : svc.main;
  return <Pressable accessibilityRole="button" onPress={() => r.replace(to === 'knowledge' ? '/hubs' : '/dich-vu/kham-pha')}
    style={({ pressed }) => [{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', gap: 6 }, pressed && { opacity: 0.85 }]}>
    <Line name="swap" size={16} color={c.white} width={2} /><Text style={{ fontFamily: f.bold, fontSize: 13.5, color: c.white }}>{tt(to === 'knowledge' ? 'toKnow' : 'toSvc')}</Text>
  </Pressable>;
}
export function HomeButton() {
  const r = useRouter(); const { tt } = useST();
  return <Pressable accessibilityRole="button" accessibilityLabel={tt('home')} onPress={() => r.replace('/home')} hitSlop={4}
    style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Line name="home" size={20} /></Pressable>;
}

/** Khung màn hình của các tab Dịch vụ: nút Trang chủ, tiêu đề, nút sang Tri thức. */
export function SvcScreen({ title, children, back, scroll = true, right }: { title: string; children: ReactNode; back?: boolean; scroll?: boolean; right?: ReactNode }) {
  const insets = useSafeAreaInsets(); const r = useRouter(); const { t } = useApp();
  const head = <Row style={{ paddingHorizontal: space.l, paddingTop: 10, paddingBottom: 8, gap: 10 }}>
    {back ? <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={() => (r.canGoBack() ? r.back() : r.replace('/dich-vu/kham-pha'))} hitSlop={4}
      style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Line name="back" size={20} width={2} /></Pressable> : <HomeButton />}
    <H1 style={{ flex: 1, fontSize: 21, lineHeight: 28 }}>{title}</H1>{right ?? <SpaceSwitch to="knowledge" />}
  </Row>;
  return <View style={{ flex: 1, backgroundColor: c.paper, paddingTop: insets.top }}>
    <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center' }}>{head}</View>
    {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ alignItems: 'center', paddingBottom: 32 }}><View style={{ width: '100%', maxWidth: 560, paddingHorizontal: space.l }}>{children}</View></ScrollView>
      : <View style={{ flex: 1, width: '100%', maxWidth: 960, alignSelf: 'center' }}>{children}</View>}
  </View>;
}

// ===== Ngành, gian hàng, trạng thái =====
export function SectorChips({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const cfg = useServiceConfig(); const { tt, locale } = useST();
  const chip = (code: string | null, label: string, color?: string) => {
    const on = value === code;
    return <Pressable key={code ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(code)}
      style={{ minHeight: 38, paddingHorizontal: 12, borderRadius: 19, borderWidth: 1, borderColor: on ? c.ink : c.line, backgroundColor: on ? c.ink : c.surface, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {color && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />}<Text style={{ fontFamily: on ? f.bold : f.medium, fontSize: 13, color: on ? c.white : c.ink }}>{label}</Text></Pressable>;
  };
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: space.l, paddingVertical: 4 }}>
    {chip(null, tt('all'))}{(cfg?.sectors ?? []).map((x) => chip(x.code, locale === 'vi' ? x.vi : x.en, x.color))}
  </ScrollView>;
}
export function SectorLabel({ code }: { code: string }) {
  const cfg = useServiceConfig(); const { locale } = useST(); const x = sectorOf(cfg, code);
  return <Text style={{ fontFamily: f.bold, fontSize: 11, letterSpacing: 0.5, color: x ? darken(x.color) : c.muted }}>{(x ? (locale === 'vi' ? x.vi : x.en) : code).toUpperCase()}</Text>;
}
/** Màu chữ đủ tương phản trên nền sáng (màu cam, xanh lá quá nhạt để làm chữ). */
export const darken = (hex: string) => ({ '#F59E0B': '#A16207', '#84CC16': '#4D7C0F' } as Record<string, string>)[hex] ?? hex;
export const lightPin = (hex: string) => ['#F59E0B', '#84CC16'].includes(hex);

export function ShopRow({ x, onPress }: { x: ShopCard; onPress: () => void }) {
  const { tt } = useST(); const img = imageUrl(x.cover);
  return <Card onPress={onPress} style={{ flexDirection: 'row', gap: 12, padding: 12 }}>
    {img ? <Image source={{ uri: img }} style={{ width: 76, height: 76, borderRadius: 10, backgroundColor: c.sunk }} /> : <View style={{ width: 76, height: 76, borderRadius: 10, backgroundColor: svc.soft, alignItems: 'center', justifyContent: 'center' }}><Line name="store" color={svc.main} /></View>}
    <View style={{ flex: 1, gap: 2 }}><SectorLabel code={x.sector} /><Text style={{ fontFamily: f.bold, fontSize: 15, color: c.ink }} numberOfLines={1}>{x.trade_name}</Text>
      <Text style={{ fontFamily: f.medium, fontSize: 12, color: c.moss }}>✓ {tt('verified')}</Text>
      <Small numberOfLines={1}>{x.min_price != null ? `${tt('from', { x: vnd(x.min_price) })}${x.unit ? tt(`unit_${x.unit}` as SKey) : ''}` : x.address}{x.rating ? ` · ★ ${x.rating}` : ''}</Small></View>
  </Card>;
}
const ST_TONE: Record<BookingStatus, 'indigo' | 'son' | 'moss' | 'turmeric' | 'plain'> = { held: 'turmeric', confirmed: 'moss', declined: 'son', expired: 'son', cancelled: 'plain', completed: 'indigo', no_show: 'plain' };
export function StatusTag({ status }: { status: BookingStatus }) { const { tt } = useST(); return <Tag tone={ST_TONE[status]} label={tt(`st_${status}` as SKey)} />; }

/** Đếm ngược theo đồng hồ máy chủ, không phụ thuộc giờ trên điện thoại. */
export function useCountdown(holdUntil: string | null, serverNow: string | null) {
  const [loadedAt, setLoadedAt] = useState(Date.now()); const [, tick] = useState(0);
  useEffect(() => { setLoadedAt(Date.now()); }, [holdUntil, serverNow]);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(id); }, []);
  if (!holdUntil || !serverNow) return 0;
  return Math.max(0, Math.ceil((Date.parse(holdUntil) - (Date.parse(serverNow) + (Date.now() - loadedAt))) / 1000));
}

export function Seg({ items, value, onChange }: { items: [string, string][]; value: string; onChange: (v: string) => void }) {
  return <Row style={{ gap: 8, flexWrap: 'wrap', marginBottom: space.m }}>{items.map(([k, label]) => <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: value === k }} onPress={() => onChange(k)}
    style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: value === k ? c.ink : c.line, backgroundColor: value === k ? c.ink : c.surface, justifyContent: 'center' }}>
    <Text style={{ fontFamily: value === k ? f.bold : f.medium, fontSize: 13, color: value === k ? c.white : c.ink }}>{label}</Text></Pressable>)}</Row>;
}

/** Thanh 5 bước đăng ký gian hàng. */
export function Steps({ at }: { at: number }) {
  const { tt } = useST(); const names: SKey[] = ['pStep1', 'pStep2', 'pStep3', 'pStep4', 'pStep5'];
  return <View style={{ marginBottom: space.l }} accessibilityLabel={`${at}/5`}>
    <Row style={{ gap: 4 }}>{names.map((_, i) => <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i + 1 < at ? c.moss : i + 1 === at ? svc.main : c.line }} />)}</Row>
    <Row style={{ gap: 4, marginTop: 4 }}>{names.map((n, i) => <Text key={n} style={{ flex: 1, textAlign: 'center', fontFamily: i + 1 === at ? f.bold : f.body, fontSize: 10.5, color: i + 1 === at ? svc.main : c.muted }}>{tt(n)}</Text>)}</Row>
  </View>;
}


/** Hàng trên cùng của các tab Tri thức: nút Trang chủ và nút "Sang dịch vụ" (ẩn khi phần Dịch vụ chưa mở). */
export function KnowledgeTop() {
  return <Row style={{ justifyContent: 'space-between', marginBottom: space.s }}><HomeButton /><SpaceSwitch to="services" /></Row>;
}
