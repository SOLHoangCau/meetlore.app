// Một đặt chỗ, cho cả khách và đối tác. Khi đang giữ chỗ, màn hình tự cập nhật mỗi 3 giây và đếm ngược theo giờ máy chủ.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { openDirections } from '../../../src/lib/maps';
import { useApp } from '../../../src/lib/store';
import { bookingDetail, bookingMessages, cancelBooking, completeBooking, reholdBooking, respondBooking, sendBookingMessage, submitReview, type BookingDetail } from '../../../src/services/api';
import { vnd } from '../../../src/services/format';
import { errText, useST } from '../../../src/services/text';
import { StatusTag, SvcScreen, svc, useCountdown } from '../../../src/services/ui';
import { c, f, space } from '../../../src/theme';
import { Banner, Btn, Card, Check, Field, Gap, H2, P, Row, Small } from '../../../src/ui';

export default function Booking() {
  const { id } = useLocalSearchParams<{ id: string }>(); const r = useRouter(); const { t, s } = useApp(); const { tt, locale } = useST();
  const [b, setB] = useState<BookingDetail | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<{ id: number; sender_id: string; body: string }[]>([]); const [text, setText] = useState('');
  const [rating, setRating] = useState(5); const [issue, setIssue] = useState(false); const [review, setReview] = useState('');
  const load = useCallback(() => bookingDetail(String(id)).then((x) => { setB(x); setErr(''); }).catch((e) => setErr(errText(locale, e))), [id, locale]);
  const loadMsgs = useCallback(() => bookingMessages(String(id)).then(setMsgs).catch(() => {}), [id]);
  useEffect(() => { load(); loadMsgs(); }, [load, loadMsgs]);
  const left = useCountdown(b?.status === 'held' ? b.hold_until : null, b?.now ?? null);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (poll.current) clearInterval(poll.current);
    if (b?.status === 'held') poll.current = setInterval(() => { load(); loadMsgs(); }, 3000);
    return () => { if (poll.current) clearInterval(poll.current); };
  }, [b?.status, load, loadMsgs]);
  useEffect(() => { if (b?.status === 'held' && left === 0) load(); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = (f2: () => Promise<unknown>) => async () => { setBusy(true); setErr(''); try { await f2(); await load(); } catch (e) { setErr(errText(locale, e)); await load(); } finally { setBusy(false); } };

  if (!b) return <SvcScreen title={tt('tabBookings')} back>{err ? <Banner tone="son" title={err} /> : <Small>{tt('loading')}</Small>}</SvcScreen>;
  const guest = b.i_am === 'guest'; const p = b.provider ?? {};
  const ring = <View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 5, borderColor: svc.main, alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ fontFamily: f.bold, fontSize: 18, color: svc.main }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</Text></View>;

  return <SvcScreen title={tt('tabBookings')} back>
    <Card style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ flex: 1, gap: 2 }}><Text style={{ fontFamily: f.bold, fontSize: 16, color: c.ink }}>{guest ? p.trade_name : b.listing?.title}</Text>
        <Small>{guest ? b.listing?.title : tt('guestName', { x: b.guest_name ?? '' })}</Small>
        <Small>{b.starts_on}{b.ends_on ? ` → ${b.ends_on}` : ''}{b.slot ? ` · ${b.slot}` : ''} · {tt('guestsN', { n: b.guests })}</Small>
        <Small>{tt('code')}: <Text style={{ fontFamily: f.bold, color: c.ink }}>{b.code}</Text></Small>
        <Small>{vnd(b.amount_vnd)} · {tt(b.pay_method === 'platform' ? 'payPlatform' : 'payOnSite')}</Small></View>
      <StatusTag status={b.status} />
    </Card>

    {b.status === 'held' && guest && <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: '#FFF4E8', borderColor: '#F2C9A0' }}>{ring}
      <View style={{ flex: 1 }}><Text style={{ fontFamily: f.bold, fontSize: 15, color: c.ink }}>{tt('holding')}</Text><Small>{tt('holdingB')}</Small></View></Card>}
    {b.status === 'held' && !guest && <Card style={{ borderColor: svc.main, borderWidth: 2 }}>
      <Row style={{ gap: 14 }}>{ring}<Text style={{ flex: 1, fontFamily: f.bold, fontSize: 15, color: c.ink }}>{tt('newBooking', { n: left })}</Text></Row>
      {!!b.note && <P style={{ marginTop: 8 }}>“{b.note}”</P>}
      <Gap h={10} /><Row><Btn style={{ flex: 1 }} kind="secondary" label={tt('decline')} disabled={busy || !left} onPress={act(() => respondBooking(b.id, false))} />
        <Btn style={{ flex: 1, backgroundColor: svc.main, borderColor: svc.main }} label={tt('accept')} disabled={busy || !left} onPress={act(() => respondBooking(b.id, true))} /></Row></Card>}
    {b.status === 'expired' && guest && <Banner tone="turmeric" title={tt('expiredT')} body={tt('expiredB')}>
      <Gap h={8} /><Row>{b.can_rehold && <Btn style={{ flex: 1 }} label={tt('waitMore')} disabled={busy} onPress={act(() => reholdBooking(b.id))} />}
        <Btn style={{ flex: 1 }} kind="secondary" label={tt('bookElse')} onPress={() => r.replace('/dich-vu/kham-pha')} /></Row></Banner>}
    {b.status === 'declined' && guest && <Banner tone="son" title={tt('st_declined')} body={tt('declinedB')}><Gap h={8} /><Btn kind="secondary" label={tt('bookElse')} onPress={() => r.replace('/dich-vu/kham-pha')} /></Banner>}
    {b.status === 'confirmed' && guest && <Banner tone="moss" title={tt('st_confirmed')} body={tt('confirmedB')}>
      <Gap h={8} /><Row>{p.lat != null && <Btn style={{ flex: 1 }} kind="secondary" label={tt('directions')} onPress={() => openDirections(p.lat, p.lng, p.trade_name, t)} />}</Row></Banner>}
    {b.status === 'confirmed' && !guest && <Row style={{ marginBottom: space.m }}><Btn style={{ flex: 1 }} kind="secondary" label={tt('noShow')} disabled={busy} onPress={act(() => completeBooking(b.id, true))} />
      <Btn style={{ flex: 1 }} label={tt('complete')} disabled={busy} onPress={act(() => completeBooking(b.id, false))} /></Row>}
    {!!err && <Small style={{ color: c.son, marginBottom: 8 }}>{err}</Small>}

    {guest && b.status === 'completed' && (b.review ? <Banner tone="moss" title={tt('reviewed')}>{!!b.review.provider_reply && <P style={{ marginTop: 4 }}>↳ {b.review.provider_reply}</P>}</Banner>
      : <Card><H2 style={{ marginBottom: 8 }}>{tt('reviewT')}</H2>
        <Row style={{ marginBottom: 8 }}>{[1, 2, 3, 4, 5].map((n) => <Pressable key={n} accessibilityRole="radio" accessibilityLabel={`${tt('rating')} ${n}`} accessibilityState={{ selected: rating === n }} onPress={() => setRating(n)} hitSlop={6}>
          <Text style={{ fontSize: 28, color: n <= rating ? '#B45309' : c.line }}>★</Text></Pressable>)}</Row>
        <Check label={tt('qualityIssue')} on={issue} onPress={() => setIssue(!issue)} />
        <Field label={tt('reviewBody')} value={review} onChangeText={setReview} multiline maxLength={1000} />
        <Btn label={tt('sendReview')} disabled={busy || (issue && review.trim().length < 3)} onPress={act(() => submitReview(b.id, rating, issue, review))} /></Card>)}

    {!['declined', 'expired', 'cancelled'].includes(b.status) && <Card>
      <H2 style={{ marginBottom: 8 }}>{tt('messages')}</H2>
      {msgs.map((m) => { const mine = m.sender_id === s.userId; return <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: mine ? svc.soft : c.sunk, borderRadius: 12, padding: 10, marginBottom: 6 }}>
        <Text style={{ fontFamily: f.body, fontSize: 14.5, color: c.ink }}>{m.body}</Text></View>; })}
      {!msgs.length && <Small>{tt('noMessages')}</Small>}
      <Row style={{ marginTop: 8 }}><TextInput accessibilityLabel={tt('typeMessage')} value={text} onChangeText={setText} placeholder={tt('typeMessage')} placeholderTextColor={c.muted} maxLength={1000}
        style={{ flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 12, fontFamily: f.body, fontSize: 15, color: c.ink }} />
        <Btn label={tt('send')} disabled={!text.trim() || busy} onPress={act(async () => { await sendBookingMessage(b.id, text.trim()); setText(''); await loadMsgs(); })} /></Row>
    </Card>}
    {['held', 'confirmed', 'expired'].includes(b.status) && <Btn kind="ghost" label={tt('cancel')} disabled={busy} onPress={act(() => cancelBooking(b.id))} />}
  </SvcScreen>;
}
