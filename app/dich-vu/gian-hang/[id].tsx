// Gian hàng: ảnh, giấy phép đã xác minh, dịch vụ và giá, chọn ngày, chọn cách thanh toán, giữ chỗ.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, Text, View } from 'react-native';
import { openDirections } from '../../../src/lib/maps';
import { useApp } from '../../../src/lib/store';
import { createBooking, imageUrl, shopDetail, type ShopDetail } from '../../../src/services/api';
import { isoDate, validDate, vnd } from '../../../src/services/format';
import { errText, useST, type SKey } from '../../../src/services/text';
import { Line, SectorLabel, SvcScreen, sectorOf, svc, useServiceConfig } from '../../../src/services/ui';
import { c, f, space } from '../../../src/theme';
import { Banner, Btn, Card, Field, Gap, H2, P, Row, Small, Tag } from '../../../src/ui';

export default function Shop() {
  const { id } = useLocalSearchParams<{ id: string }>(); const r = useRouter(); const { t } = useApp(); const { tt, locale } = useST(); const cfg = useServiceConfig();
  const [x, setX] = useState<ShopDetail | null>(null); const [err, setErr] = useState(''); const [pick, setPick] = useState<string | null>(null);
  const [starts, setStarts] = useState(isoDate(new Date(Date.now() + 86400000))); const [ends, setEnds] = useState(isoDate(new Date(Date.now() + 2 * 86400000)));
  const [slot, setSlot] = useState(''); const [guests, setGuests] = useState('2'); const [note, setNote] = useState(''); const [pay, setPay] = useState<'on_site' | 'platform'>('on_site'); const [busy, setBusy] = useState(false);
  useEffect(() => { shopDetail(String(id)).then((d) => { setX(d); setPick(d.listings[0]?.id ?? null); }).catch((e) => setErr(errText(locale, e))); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!x) return <SvcScreen title={tt('shop')} back>{err ? <Banner tone="son" title={err} /> : <Small>{tt('loading')}</Small>}</SvcScreen>;
  const l = x.listings.find((y) => y.id === pick) ?? null; const night = l?.unit === 'night'; const perGuest = l && ['person', 'portion', 'ticket'].includes(l.unit);
  const n = Math.max(1, Number(guests) || 1); const nights = night && validDate(starts) && validDate(ends) ? Math.max(1, Math.round((Date.parse(ends) - Date.parse(starts)) / 86400000)) : 1;
  const total = l ? l.price_vnd * nights * (perGuest ? n : 1) : 0; const hold = sectorOf(cfg, x.sector)?.hold ?? 120;
  const ok = !!l && validDate(starts) && (!night || (validDate(ends) && ends > starts)) && n <= (l?.capacity ?? 1) && (!slot || /^[0-2]\d:[0-5]\d$/.test(slot));
  const book = async () => {
    if (!l) return; setBusy(true); setErr('');
    try { const b = await createBooking({ listing: l.id, starts, ends: night ? ends : null, slot: slot || null, guests: n, pay, note }); r.replace(`/dich-vu/dat-cho/${b}`); }
    catch (e) { setErr(errText(locale, e)); } finally { setBusy(false); }
  };
  const cover = imageUrl(x.cover);
  return <SvcScreen title={x.trade_name} back>
    {cover ? <Image source={{ uri: cover }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 14, backgroundColor: c.sunk }} /> : <View style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 14, backgroundColor: svc.soft, alignItems: 'center', justifyContent: 'center' }}><Line name="store" size={40} color={svc.main} /></View>}
    <Gap h={12} /><SectorLabel code={x.sector} />
    <Row style={{ flexWrap: 'wrap', marginTop: 6 }}>{x.verified && <Tag tone="moss" label={`✓ ${tt('verified')}`} />}<Tag tone="plain" label={x.rating ? `★ ${x.rating} · ${tt('reviews', { n: x.reviews.length })}` : tt('noReviews')} /></Row>
    {!!x.description && <P style={{ marginTop: 8 }}>{x.description}</P>}<Small style={{ marginTop: 4 }}>{x.address}</Small>
    <Row style={{ marginTop: 10 }}>
      {x.lat != null && x.lng != null && <Btn style={{ flex: 1 }} kind="secondary" label={tt('directions')} onPress={() => openDirections(x.lat!, x.lng!, x.trade_name, t)} />}
      {!!x.phone && <Btn style={{ flex: 1 }} kind="secondary" label={tt('call')} onPress={() => Linking.openURL(`tel:${x.phone}`)} />}
    </Row>
    <Gap h={18} /><H2 style={{ marginBottom: 8 }}>{tt('shopServices')}</H2>
    {x.listings.map((y) => <Pressable key={y.id} accessibilityRole="radio" accessibilityState={{ selected: pick === y.id }} onPress={() => setPick(y.id)}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: pick === y.id ? 2 : 1, borderColor: pick === y.id ? svc.main : c.line, backgroundColor: c.surface, marginBottom: 8 }}>
      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: pick === y.id ? svc.main : c.muted, alignItems: 'center', justifyContent: 'center' }}>{pick === y.id && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: svc.main }} />}</View>
      <View style={{ flex: 1 }}><Text style={{ fontFamily: f.bold, fontSize: 14.5, color: c.ink }}>{y.title}</Text>{!!y.description && <Small>{y.description}</Small>}</View>
      <Text style={{ fontFamily: f.bold, fontSize: 14, color: c.ink }}>{vnd(y.price_vnd)}<Text style={{ fontFamily: f.body, fontSize: 12, color: c.muted }}>{tt(`unit_${y.unit}` as SKey)}</Text></Text>
    </Pressable>)}
    {l && <Card style={{ marginTop: 8 }}>
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}><Field label={tt('start')} value={starts} onChangeText={setStarts} hint={tt('dateFormat')} autoCapitalize="none" /></View>
        {night ? <View style={{ flex: 1 }}><Field label={tt('end')} value={ends} onChangeText={setEnds} autoCapitalize="none" /></View> : <View style={{ flex: 1 }}><Field label={tt('slot')} value={slot} onChangeText={setSlot} autoCapitalize="none" /></View>}
      </Row>
      <Field label={`${tt('guests')} (≤ ${l.capacity})`} value={guests} onChangeText={(v) => setGuests(v.replace(/\D/g, ''))} keyboardType="number-pad" />
      <Field label={tt('note')} value={note} onChangeText={setNote} maxLength={300} />
      <Text style={{ fontFamily: f.bold, fontSize: 15, color: c.ink, marginBottom: 6 }}>{tt('payHow')}</Text>
      {(['on_site', 'platform'] as const).map((k) => { const off = k === 'platform' && !cfg?.payments_in_app; return <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: pay === k, disabled: off }} disabled={off} onPress={() => setPay(k)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: off ? 0.5 : 1 }}>
        <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: pay === k ? svc.main : c.muted, alignItems: 'center', justifyContent: 'center' }}>{pay === k && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: svc.main }} />}</View>
        <Text style={{ fontFamily: f.medium, fontSize: 14.5, color: c.ink }}>{tt(k === 'on_site' ? 'payOnSite' : 'payPlatform')}</Text></Pressable>; })}
      {!cfg?.payments_in_app && <Small>{tt('payPlatformOff')}</Small>}
      <Gap h={10} /><Row style={{ justifyContent: 'space-between' }}><Text style={{ fontFamily: f.bold, fontSize: 16, color: c.ink }}>{tt('total')}</Text><Text style={{ fontFamily: f.bold, fontSize: 16, color: c.ink }}>{vnd(total)}</Text></Row>
      <Small style={{ marginTop: 4 }}>{tt('priceNote')}</Small>
      {!!err && <Small style={{ color: c.son, marginTop: 6 }}>{err}</Small>}
      <Gap h={12} /><Btn label={tt('hold')} disabled={!ok || busy} onPress={book} style={{ backgroundColor: svc.main, borderColor: svc.main }} />
      <Small style={{ marginTop: 6, textAlign: 'center' }}>{tt('holdNote', { n: hold })}</Small>
    </Card>}
    <Gap h={space.m} />
    {x.reviews.slice(0, 5).map((v, i) => <Card key={i}><Small>{'★'.repeat(v.rating)}</Small>{!!v.body && <P>{v.body}</P>}{!!v.reply && <Small style={{ marginTop: 4 }}>↳ {v.reply}</Small>}</Card>)}
  </SvcScreen>;
}
