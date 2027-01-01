// Bước 5: hợp đồng đối tác điện tử. Xem toàn văn, tick xác nhận, gõ họ tên để ký, tải PDF (bản nháp hoặc bản đã ký).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { contractDraft, signContract } from '../../../src/services/api';
import { contractHtml, contractText, feePercent, sha256, type ContractData } from '../../../src/services/format';
import { savePdf } from '../../../src/services/files';
import { errText, useST } from '../../../src/services/text';
import { Steps, SvcScreen, refreshServiceConfig, svc } from '../../../src/services/ui';
import { c, f } from '../../../src/theme';
import { Banner, Btn, Card, Check, Field, Gap, Row, Small } from '../../../src/ui';

export default function Contract() {
  const { id } = useLocalSearchParams<{ id: string }>(); const r = useRouter(); const { tt, locale } = useST();
  const [d, setD] = useState<any>(null); const [read, setRead] = useState(false); const [auth, setAuth] = useState(false); const [signer, setSigner] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const load = () => contractDraft(String(id)).then(setD).catch((e) => setErr(errText(locale, e)));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const data: ContractData | null = useMemo(() => d && ({ number: d.signed?.number ?? d.number, terms_version: d.terms_version, party_a: d.party_a, party_b: d.party_b, fee_bp: d.signed?.fee_bp ?? d.fee_bp,
    signer: d.signed?.signer_name ?? null, signed_at: d.signed?.signed_at ?? null }), [d]);
  if (!d || !data) return <SvcScreen title={tt('cTitle')} back>{err ? <Banner tone="son" title={err} /> : <Small>{tt('loading')}</Small>}</SvcScreen>;
  const text = contractText(data); const signed = !!d.signed;
  const row = (k: string, v: string | null | undefined) => <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 4 }}><Small style={{ minWidth: 90 }}>{k}</Small><Text style={{ flex: 1, textAlign: 'right', fontFamily: v ? f.medium : f.body, fontSize: 13.5, color: v ? c.ink : c.muted }}>{v || tt('cBlank')}</Text></Row>;
  const sign = async () => { setBusy(true); setErr(''); try { await signContract(String(id), signer.trim(), sha256(text)); await load(); refreshServiceConfig().catch(() => {}); } catch (e) { setErr(errText(locale, e)); } finally { setBusy(false); } };
  const pdf = () => savePdf(data.number, contractHtml(data)).catch((e) => setErr(errText(locale, e)));
  return <SvcScreen title={tt('cTitle')} back>
    <Steps at={5} />
    <Card>
      <Small style={{ letterSpacing: 0.5 }}>{tt('cNo').toUpperCase()} {data.number}</Small><Gap h={6} />
      {row(tt('cPartyA'), data.party_a.legal_name)}{row(tt('cAddress'), data.party_a.address)}{row(tt('cTax'), data.party_a.tax_code)}{row(tt('cPhone'), data.party_a.phone)}{row(tt('cEmail'), data.party_a.email)}{row(tt('cRep'), data.party_a.representative)}
      <View style={{ height: 1, backgroundColor: c.line, marginVertical: 6 }} />
      {row(tt('cPartyB'), data.party_b.legal_name)}{row(tt('cTax'), data.party_b.tax_code)}
      {row(tt('cFee'), tt('cFeeV', { x: feePercent(data.fee_bp) }))}{row(tt('cSettle'), tt('cSettleV'))}{row(tt('cTerm'), tt('cTermV'))}
    </Card>
    <Card style={{ height: 220, padding: 0 }}><ScrollView nestedScrollEnabled contentContainerStyle={{ padding: 14 }}><Text style={{ fontFamily: f.body, fontSize: 13, lineHeight: 20, color: c.ink }}>{text}</Text></ScrollView></Card>
    {signed ? <Banner tone="moss" title={tt('cSigned', { x: new Date(d.signed.signed_at).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-GB') })} body={`${d.signed.signer_name} · SHA-256 ${String(d.signed.body_hash).slice(0, 16)}…`}>
      <Gap h={8} /><Btn label={tt('cPdf')} onPress={pdf} /><Gap h={6} /><Btn kind="secondary" label={tt('pLive')} onPress={() => r.replace(`/dich-vu/doi-tac/quan-ly?id=${id}`)} /></Banner>
      : <Card>
        <Check label={tt('cRead')} on={read} onPress={() => setRead(!read)} /><Check label={tt('cAuth')} on={auth} onPress={() => setAuth(!auth)} />
        <Field label={tt('cSigner')} value={signer} onChangeText={setSigner} maxLength={120} autoComplete="name" />
        {!!err && <Small style={{ color: c.son, marginBottom: 6 }}>{err}</Small>}
        <Row><Btn style={{ flex: 1 }} kind="secondary" label={tt('cDraftPdf')} onPress={pdf} />
          <Btn style={{ flex: 1, backgroundColor: svc.main, borderColor: svc.main }} label={tt('cSign')} disabled={!read || !auth || signer.trim().length < 2 || busy || d.status !== 'approved'} onPress={sign} /></Row>
      </Card>}
  </SvcScreen>;
}
