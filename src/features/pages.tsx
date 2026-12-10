import { Link, useNavigate } from '@tanstack/react-router';
import { useMemo, useState, useEffect } from 'react';
import { Search, Download, Check, Pause, X, ShieldCheck, LayoutDashboard, ListChecks, Scale, Undo2, Flag, FileText, Users, Settings, Megaphone, ArrowRight, ExternalLink, CreditCard, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { CampaignCard, GovernanceCardPreview, PageHeading, Progress, campaignImage, downloadDemo, Closing } from '@/components/platform';
import { AllocationChart, FAQBlock } from '@/features/home';
import { buildPaystackUrl, campaigns, donations, governanceCards, isPhoneLike, regions, money, mockApi, series, type Campaign } from '@/services/mock-api';
import { sendOtpFn, sendSmsFn, verifyOtpFn, checkSmsBalanceFn, subscribeContactFn } from '@/lib/sms';

const cardFaq = [
  ['What is the Good Governance Card?', 'Introduced by the NDC to bring political campaign funding to everyday Ghanaians and the middle class, the Good Governance Card gives supporters a direct, accountable stake in Ghana’s democratic future.'],
  ['How do the 8 card tiers work?', 'Choose from Loyalty, Standard (GHS 500 registration with GHS 50 monthly option), Bronze, Silver, Gold, Platinum, Prestige, or Prestige Plus—matching your level of participation.'],
  ['Can I track my card and contributions online?', 'Yes. Supporters can sign in to My Giving to view their digital card status, issue date, contribution history, and annual statements.'],
];

export function GovernanceCardsPage() {
  const [selectedId, setSelectedId] = useState<string>('standard');
  const [holderName, setHolderName] = useState('');
  const [plan, setPlan] = useState<'One-time' | 'Monthly'>('One-time');
  const activeTier = governanceCards.find((t) => t.id === selectedId) ?? governanceCards[1]!;
  const chosenAmount = plan === 'Monthly' ? activeTier.monthlyAmount : activeTier.oneTimeAmount;
  const designation = `Good Governance Card — ${activeTier.name}`;
  const paystackHref = buildPaystackUrl({ amount: chosenAmount, name: holderName, email: '' });

  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="GOOD GOVERNANCE CARDS"
        title="Empowering change: get your card, shape your future."
        description="Inclusive, people-powered campaign participation. Personalise your digital card below or explore all eight membership tiers."
      />
      <div className="panel gov-customizer">
        <div className="gov-customizer-preview">
          <GovernanceCardPreview tier={activeTier} holderName={holderName || 'AKOSUA MENSAH'} serial="NDC 2026 1049 X" />
        </div>
        <div className="gov-customizer-controls">
          <span className="eyebrow">LIVE CARD PREVIEW</span>
          <h2>{activeTier.name} Good Governance Card</h2>
          <p className="muted-copy">{activeTier.summary}</p>
          <label className="field-label">
            Card tier
            <select value={activeTier.id} onChange={(e) => setSelectedId(e.target.value)}>
              {governanceCards.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — Card GHS {money(t.oneTimeAmount)} / Monthly GHS {money(t.monthlyAmount)}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Name on card
            <input
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              placeholder="e.g. Akosua Mensah"
            />
          </label>
          <div className="frequency-toggle">
            {(['One-time', 'Monthly'] as const).map((mode) => (
              <Button key={mode} variant="ghost" data-active={plan === mode} onClick={() => setPlan(mode)}>
                {mode === 'One-time' ? `Card purchase · GHS ${money(activeTier.oneTimeAmount)}` : `Monthly · GHS ${money(activeTier.monthlyAmount)}/mo`}
              </Button>
            ))}
          </div>
          <div className="gov-customizer-actions">
            <Button variant="donate" asChild>
              <Link to="/donate" search={{ amount: chosenAmount, frequency: plan, designation }}>
                Register {activeTier.name} Card <ArrowRight size={16} />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <a href={paystackHref} target="_blank" rel="noopener noreferrer">
                Express pay GHS {money(chosenAmount)} via Paystack <ExternalLink size={16} />
              </a>
            </Button>
          </div>
        </div>
      </div>

      <div className="section-heading gov-all-heading">
        <div>
          <span className="eyebrow">ALL 8 TIERS</span>
          <h2>Choose the card that fits you.</h2>
        </div>
      </div>
      <div className="gov-cards-grid">
        {governanceCards.map((tier) => (
          <article key={tier.id} className="gov-tier-card" data-selected={tier.id === activeTier.id}>
            <GovernanceCardPreview tier={tier} holderName={holderName || 'FULL NAME HERE'} compact />
            <div className="gov-tier-body">
              <span className="eyebrow">{tier.tagline}</span>
              <h3>{tier.name} Card</h3>
              <p>{tier.summary}</p>
              <div className="gov-tier-prices">
                <span>Card: <strong>GHS {money(tier.oneTimeAmount)}</strong></span>
                <span>Monthly: <strong>GHS {money(tier.monthlyAmount)}/mo</strong></span>
              </div>
              <Button variant="outline" className="w-full" onClick={() => setSelectedId(tier.id)}>
                <CreditCard size={15} /> Preview {tier.name}
              </Button>
              <Button variant="donate" className="w-full" asChild>
                <Link to="/donate" search={{ amount: tier.oneTimeAmount, frequency: 'One-time', designation: `Good Governance Card — ${tier.name}` }}>
                  Register {tier.name} Card <ArrowRight size={15} />
                </Link>
              </Button>
            </div>
          </article>
        ))}
      </div>

      <div className="panel gov-qa-panel">
        <span className="eyebrow">HE WHO PAYS THE PIPER CALLS THE TUNE</span>
        <h2>Why Good Governance Cards matter</h2>
        <div className="gov-qa-grid">
          {cardFaq.map(([q, a]) => (
            <div key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CampaignsPage() { const [q, setQ] = useState(''); const [region, setRegion] = useState('All regions'); const [status, setStatus] = useState('All'); const [data, setData] = useState<Campaign[] | null>(null); useEffect(() => { mockApi.campaigns().then(setData) }, []); const list = useMemo(() => (data ?? []).filter(c => c.title.toLowerCase().includes(q.toLowerCase()) && (region === 'All regions' || c.region === region) && (status === 'All' || c.status === status)), [data, q, region, status]); return <div className="container page-content"><PageHeading eyebrow="PEOPLE-POWERED CAMPAIGNS" title="Find a cause you believe in." description="Support community work in the places that matter to you." /><div className="filters"><input className="control" aria-label="Search campaigns" placeholder="Search campaigns" value={q} onChange={e => setQ(e.target.value)} /><select className="control" aria-label="Region" value={region} onChange={e => setRegion(e.target.value)}><option>All regions</option>{regions.map(r => <option key={r}>{r}</option>)}</select><select className="control" aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}><option>All</option><option>Active</option><option>Completed</option></select></div>{!data ? <div className="campaign-grid">{[0, 1, 2].map(i => <div key={i} className="panel skeleton-card" />)}</div> : list.length ? <div className="campaign-grid">{list.map((c, i) => <CampaignCard key={c.id} campaign={c} index={i} />)}</div> : <div className="empty-state"><Search /><h2>No campaigns match yet.</h2><p>Try another region or clear your search.</p><Button variant="outline" onClick={() => { setQ(''); setRegion('All regions'); setStatus('All') }}>Clear filters</Button></div>}</div>; }
export function CampaignDetail({ id }: { id: string }) { const c = campaigns.find(x => x.id === id) ?? campaigns[0]!; const img = campaignImage(c.id); return <div className="container page-content"><PageHeading eyebrow={c.category.toUpperCase()} title={c.title} description={c.description} /><div className="two-col"><div className="detail-story"><img className="detail-cover" src={img.url} alt={img.alt} style={{ objectPosition: img.position }} /><h2>The story</h2><p>Across {c.region}, volunteers are creating spaces for neighbours to meet, share priorities and take part in civic life. This illustrative campaign shows how a clear goal, transparent updates and local ownership help supporters see their impact.</p><h2>Milestones</h2><div className="timeline"><div><strong>Volunteer training complete</strong><span>October 2026</span></div><div><strong>Community conversations underway</strong><span>November 2026</span></div><div><strong>Impact report published</strong><span>Planned · January 2027</span></div></div><h2>Updates</h2><p><strong>24 Nov:</strong> Demo update — 42 community sessions were held this month.</p></div><aside className="panel sticky-panel"><h3>GHS {money(c.raised)} raised</h3><Progress value={c.raised / c.goal * 100} /><p className="muted-copy">{Math.round(c.raised / c.goal * 100)}% of GHS {money(c.goal)} · {c.donors} supporters</p><Button variant="donate" className="w-full" asChild><Link to="/donate" search={{ designation: c.title }}>Support this campaign</Link></Button><Button variant="ghost" className="w-full" onClick={() => { navigator.clipboard?.writeText(location.href); toast.success('Campaign link copied.') }}>Share this campaign</Button></aside></div></div>; }
const constituencies: Record<string, string[]> = { 'Greater Accra': ['Ablekuma Central', 'Ayawaso West Wuogon', 'Klottey Korle', 'Odododiodio', 'Tema East'], Ashanti: ['Asawase', 'Bantama', 'Manhyia North', 'Subin'], Volta: ['Ho Central', 'Keta', 'Ketu South'], Northern: ['Tamale Central', 'Yendi', 'Savelugu'] };
export function ConstituencyPage({ initial }: { initial?: string }) { const [region, setRegion] = useState(initial ?? 'Greater Accra'); const [q, setQ] = useState(''); const [picked, setPicked] = useState(''); const opts = (constituencies[region] ?? [`${region} Central`, `${region} North`]).filter(c => c.toLowerCase().includes(q.toLowerCase())); return <div className="container page-content"><PageHeading eyebrow="GIVE LOCALLY" title="Support your constituency." description="Choose your region, then find your constituency." /><div className="panel narrow-panel"><label className="field-label">Region<select value={region} onChange={e => { setRegion(e.target.value); setPicked('') }}>{regions.map(r => <option key={r}>{r}</option>)}</select></label><label className="field-label">Constituency<input value={picked || q} onChange={e => { setQ(e.target.value); setPicked('') }} placeholder="Start typing a constituency" role="combobox" aria-expanded={!picked} /></label>{!picked && <div className="typeahead" role="listbox">{opts.length ? opts.map(o => <button role="option" aria-selected={false} key={o} onClick={() => setPicked(o)}>{o}</button>) : <p>No match. Check the spelling or choose another region.</p>}</div>}{picked && <><div className="notice">You’re supporting {picked}, {region}. Demo data only.</div><Button variant="donate" className="w-full" asChild><Link to="/donate" search={{ designation: `${picked} (${region})` }}>Give to {picked}</Link></Button></>}</div></div>; }
export function TransparencyPage() { return <div className="container page-content"><PageHeading eyebrow="OPEN BY DESIGN" title="Every cedi, accounted for." description="Illustrative reporting showing how a live platform could share fund use." /><div className="two-col"><div className="panel"><h2>Where funds go</h2><AllocationChart /></div><div className="panel"><h2>Monthly giving</h2>{series.map(s => <div key={s.month} className="bar-row"><span>{s.month}</span><div><i style={{ width: `${s.total / 4300}%` }} /></div><strong>GHS {money(s.total)}</strong></div>)}</div></div><div className="panel report-list"><h2>Reports</h2>{['Q3 2026 transparency report', 'Annual giving summary 2025', 'Donor rights commitment'].map(r => <Button key={r} variant="outline" onClick={() => downloadDemo(`${r}.txt`, `DEMO PLACEHOLDER — ${r}`)}><Download />{r}</Button>)}</div></div>; }
const editorial: Record<string, [string, string, string[]]> = { about: ['About this platform', 'A modern way to take part — openly, securely and with dignity.', ['The NDC Donation Platform prototype shows how supporters at home and abroad could contribute to community-focused work.', 'It is designed around clarity, trust and participation.']], contact: ['Contact us', 'We’re here to help with questions about giving.', ['Demo contact: support@example.org · 030 000 0000. These details are placeholders.', 'No messages are sent from this prototype.']], privacy: ['Privacy policy', 'Placeholder privacy policy for review.', ['This prototype does not collect or store personal information.', 'A live service would need a reviewed privacy policy describing data use, retention and rights.']], terms: ['Terms of use', 'Placeholder terms for review.', ['This prototype is for demonstration only. No payments are processed.', 'Final terms require legal review.']], 'donor-rights': ['Donor rights', 'Your trust is the foundation.', ['Know how gifts are used.', 'Receive acknowledgement.', 'Give anonymously on public lists.', 'Ask questions and expect clear answers. Final commitments require approval.']] };
export function EditorialPage({ slug }: { slug: string }) { const p = editorial[slug]!; return <div className="container page-content"><div className="editorial"><PageHeading eyebrow="NDC DONATION PLATFORM" title={p[0]} description={p[1]} /><div className="notice">Illustrative content. Please replace with approved wording before launch.</div>{p[2].map(t => <p key={t}>{t}</p>)}</div></div>; }
export function FAQPage() { return <div className="container page-content editorial"><PageHeading eyebrow="QUESTIONS & ANSWERS" title="Give with confidence." description="Clear answers about giving, receipts and privacy." /><FAQBlock /></div>; }
export function LoginPage() {
  const navigate = useNavigate();
  const [contact, setContact] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [otpHint, setOtpHint] = useState('');
  const [otpError, setOtpError] = useState('');
  const [busy, setBusy] = useState(false);

  const requestCode = async () => {
    setOtpError('');
    if (!isPhoneLike(contact)) {
      setOtpHint('Demo mode — enter any 6 digits to sign in.');
      setSent(true);
      return;
    }
    setBusy(true);
    try {
      const res = await sendOtpFn({ data: { phone: contact } });
      if (!res.ok) {
        setOtpError(res.providerMessage);
        toast.error(res.providerMessage);
        return;
      }
      setChallengeToken(res.challengeToken ?? '');
      setOtpHint(res.providerMessage);
      toast.success(res.providerMessage);
      setSent(true);
    } catch {
      setOtpError('Could not send verification SMS. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async () => {
    setOtpError('');
    if (!isPhoneLike(contact)) {
      await navigate({ to: '/account' });
      return;
    }
    setBusy(true);
    try {
      const res = await verifyOtpFn({
        data: { phone: contact, code, ...(challengeToken ? { challengeToken } : {}) },
      });
      if (!res.verified) {
        setOtpError(res.providerMessage);
        return;
      }
      toast.success(res.providerMessage);
      await navigate({ to: '/account' });
    } catch {
      setOtpError('Verification failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container page-content">
      <div className="panel narrow-panel">
        <PageHeading
          eyebrow="SUPPORTER ACCOUNT · ARKESEL SMS"
          title={sent ? 'Enter your code.' : 'Welcome back.'}
          description={sent ? otpHint || 'Enter the 6-digit verification code.' : 'Sign in with your Ghanaian phone number (via Arkesel SMS OTP) or email.'}
        />
        {sent ? (
          <>
            <InputOTP maxLength={6} value={code} onChange={setCode}>
              <InputOTPGroup>{[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}</InputOTPGroup>
            </InputOTP>
            {otpError && <p className="field-error mt-2" role="alert">{otpError}</p>}
            <Button variant="donate" className="w-full otp-button" disabled={code.length < 6 || busy} onClick={submitOtp}>
              {busy ? 'Verifying...' : 'Continue to my giving'}
            </Button>
            <Button variant="ghost" className="w-full mt-2" disabled={busy} onClick={requestCode}>
              Resend code
            </Button>
          </>
        ) : (
          <>
            <label className="field-label">
              Phone or email
              <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="024 000 0000 or demo@example.com" />
            </label>
            {otpError && <p className="field-error" role="alert">{otpError}</p>}
            <Button variant="donate" className="w-full" disabled={busy} onClick={requestCode}>
              {busy ? 'Sending SMS code...' : 'Send SMS code'}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
export function AccountPage() { const [paused, setPaused] = useState(false); const [cancelled, setCancelled] = useState(false); const activeCard = governanceCards[1]!; return <div className="container page-content"><PageHeading eyebrow="MY GIVING · DEMO" title="Welcome back, Akosua." description="Your demo giving history, Good Governance Card, and preferences." /><div className="stat-grid"><div className="panel"><span>Lifetime giving</span><strong>GHS 1,250</strong></div><div className="panel"><span>Gifts made</span><strong>9</strong></div><div className="panel"><span>Annual statement</span><Button variant="outline" onClick={() => downloadDemo('ndc-demo-statement-2026.txt', 'DEMO STATEMENT 2026 — GHS 1,250')}><Download />Download</Button></div></div><div className="two-col"><div className="panel"><h2>Giving history</h2><DonationTable /></div><div className="panel"><h2>Good Governance Card</h2><GovernanceCardPreview tier={activeCard} holderName="AKOSUA MENSAH" serial="NDC 2026 1048 A" issueDate="05/26" compact /><p className="muted-copy mt-3">Standard Card · Status: {cancelled ? 'Inactive' : 'Active'}</p><h2 className="privacy-heading">Monthly gift</h2>{cancelled ? <p>Your monthly demo gift is cancelled. You can start a new one any time.</p> : <><p>GHS 100 each month · {paused ? 'Paused' : 'Active'}</p><Button variant="outline" onClick={() => { setPaused(!paused); toast.success(paused ? 'Gift resumed.' : 'Gift paused.') }}><Pause />{paused ? 'Resume' : 'Pause'}</Button><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost"><X />Cancel gift</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogTitle>Cancel your monthly gift?</AlertDialogTitle><AlertDialogDescription>Future demo gifts will stop. Past gifts and receipts stay available. You could pause instead.</AlertDialogDescription><AlertDialogFooter><AlertDialogCancel>Keep my gift</AlertDialogCancel><AlertDialogAction onClick={() => setCancelled(true)}>Cancel gift</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></>}<h2 className="privacy-heading">Your data</h2><Button variant="outline" onClick={() => downloadDemo('my-demo-data.txt', 'Demo account data only')}>Export my data</Button><Button variant="ghost" onClick={() => toast('Demo only — no account exists to delete.')}>Delete my account</Button></div></div></div>; }
export function DonationTable() { return <div className="table-wrap"><table><thead><tr><th>Reference</th><th>Supporter</th><th>Amount</th><th>Method</th><th>Status</th></tr></thead><tbody>{donations.map(d => <tr key={d.id}><td>{d.id}</td><td>{d.name}</td><td className="tabular">GHS {money(d.amount)}</td><td>{d.method}</td><td><span className={`badge ${d.status === 'Failed' ? 'danger' : d.status === 'Pending' ? 'warning' : ''}`}>{d.status}</span></td></tr>)}</tbody></table></div>; }
const smsTemplates = [
  { label: 'Thank you', text: 'Thank you for supporting NDC! Every contribution helps build a stronger Ghana. Give anytime at https://paystack.shop/pay/i7k9nhia99' },
  { label: 'Good Governance Card', text: 'Own your voice with an NDC Good Governance Card (starting from GHS 100). Register today: https://paystack.shop/pay/i7k9nhia99' },
  { label: 'Constituency drive', text: 'Your constituency needs you! Support grassroots organising and community dialogues today: https://paystack.shop/pay/i7k9nhia99' },
];

function SmsOutreachPanel() {
  const [phone, setPhone] = useState('024 000 0000');
  const [message, setMessage] = useState(smsTemplates[0]!.text);
  const [schedule, setSchedule] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [balanceNote, setBalanceNote] = useState<string | null>(null);

  const send = async () => {
    setSending(true);
    try {
      const res = await sendSmsFn({
        data: { phone, message, ...(schedule.trim() ? { schedule: schedule.trim() } : {}) },
      });
      setStatus(res.providerMessage);
      if (res.ok) toast.success(res.providerMessage);
      else toast.error(res.providerMessage);
    } catch {
      toast.error('Failed to send SMS.');
    } finally {
      setSending(false);
    }
  };

  const checkBalance = async () => {
    try {
      const res = await checkSmsBalanceFn();
      setBalanceNote(res.providerMessage);
      if (res.ok) toast.success(res.providerMessage);
      else toast.error(res.providerMessage);
    } catch {
      toast.error('Could not check Arkesel balance.');
    }
  };

  const saveContact = async () => {
    try {
      const res = await subscribeContactFn({ data: { phone, phoneBook: 'NDC Supporters' } });
      setStatus(res.providerMessage);
      if (res.ok) toast.success(res.providerMessage);
      else toast.error(res.providerMessage);
    } catch {
      toast.error('Could not save contact to Arkesel.');
    }
  };

  return (
    <div className="panel">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="!mb-0">Arkesel SMS Outreach</h2>
        <Button type="button" variant="outline" size="sm" onClick={checkBalance}>
          Check Arkesel balance
        </Button>
      </div>
      {balanceNote && <div className="notice mb-4">{balanceNote}</div>}
      <p className="muted-copy">Send or schedule supporter thank-you messages, campaign alerts, or Paystack donation links via Arkesel, or add contacts to your phonebook.</p>
      <div className="flex flex-wrap gap-2 mb-4">
        {smsTemplates.map((t) => (
          <Button key={t.label} type="button" variant="outline" size="sm" onClick={() => setMessage(t.text)}>
            {t.label}
          </Button>
        ))}
      </div>
      <label className="field-label">
        Recipient phone number
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="024 000 0000" />
      </label>
      <label className="field-label">
        Schedule time <span className="optional">Optional</span>
        <input value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="e.g. 12-12-2026 09:00 AM" />
      </label>
      <label className="field-label">
        SMS message
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={480} />
      </label>
      <div className="flex flex-wrap gap-3">
        <Button variant="donate" disabled={sending || !message.trim()} onClick={send}>
          <MessageSquare size={16} />{sending ? 'Sending via Arkesel...' : schedule.trim() ? 'Schedule SMS via Arkesel' : 'Send SMS via Arkesel'}
        </Button>
        <Button type="button" variant="outline" onClick={saveContact}>
          Save to Arkesel phonebook
        </Button>
      </div>
      {status && <div className="notice mt-4">{status}</div>}
    </div>
  );
}

const roleNav: Record<string, string[]> = { 'Super Admin': ['Dashboard', 'Donations', 'Campaigns', 'SMS Outreach', 'Reconciliation', 'Refunds', 'Compliance', 'Reports', 'Users', 'Settings'], 'Finance Officer': ['Dashboard', 'Donations', 'Reconciliation', 'Refunds', 'Reports'], 'Campaign Manager': ['Dashboard', 'Campaigns', 'SMS Outreach', 'Reports'], 'Compliance Officer': ['Dashboard', 'Compliance', 'Donations', 'Reports'], 'Constituency Officer': ['Dashboard', 'Campaigns', 'SMS Outreach', 'Donations'] };
const icons = [LayoutDashboard, ListChecks, Megaphone, MessageSquare, Scale, Undo2, Flag, FileText, Users, Settings]; const allNav = roleNav['Super Admin']!;
export function AdminPage() { const [role, setRole] = useState('Super Admin'); const [view, setView] = useState('Dashboard'); useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); toast('Command palette (demo): try Dashboard, Donations or Reports.') } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, []); const nav = roleNav[role]!; return <div className="admin-shell"><aside className="admin-side"><strong>Admin console</strong><span className="badge warning">Demo data</span><select className="control" aria-label="Role" value={role} onChange={e => { setRole(e.target.value); setView('Dashboard') }}>{Object.keys(roleNav).map(r => <option key={r}>{r}</option>)}</select>{nav.map(n => { const I = icons[allNav.indexOf(n)] ?? LayoutDashboard; return <button key={n} data-active={view === n} onClick={() => setView(n)}><I size={16} />{n}</button> })}<Link to="/">← Public site</Link></aside><main className="admin-main"><div className="admin-top"><h1>{view}</h1><span>Press Ctrl/⌘ K</span></div>{view === 'Dashboard' ? <><div className="stat-grid">{[['Collected', 'GHS 1.43M', '+18% vs previous'], ['Supporters', '12,480', '+9%'], ['Failed payments', '2.4%', '-0.6 pts'], ['Recurring retention', '86%', '+3 pts']].map(k => <div className="panel" key={k[0]}><span>{k[0]}</span><strong>{k[1]}</strong><small>{k[2]}</small></div>)}</div><div className="panel">{series.map(s => <div key={s.month} className="bar-row"><span>{s.month}</span><div><i style={{ width: `${s.total / 4300}%` }} /></div><strong>GHS {money(s.total)}</strong></div>)}</div></> : view === 'Donations' ? <div className="panel"><DonationTable /></div> : view === 'SMS Outreach' ? <SmsOutreachPanel /> : view === 'Reconciliation' ? <div className="panel"><h2>Settlement vs ledger</h2><div className="notice">1 mismatch: NDC-2026-1045 · PSP GHS 200 · Ledger GHS 0</div><Button variant="donate" onClick={() => toast.success('Mismatch marked resolved (demo).')}><Check />Resolve</Button></div> : view === 'Refunds' || view === 'Compliance' ? <div className="panel"><h2>{view === 'Refunds' ? 'Refund approval queue' : 'Flagged for review'}</h2><p>NDC-2026-1047 · GHS 500 · {view === 'Refunds' ? 'Requested by Finance Officer; second approval required.' : 'Rule hit: amount above demo review threshold.'}</p><Button variant="donate" onClick={() => toast.success('Approved (demo).')}>Approve</Button><Button variant="outline" onClick={() => toast('Rejected (demo).')}>Reject</Button></div> : view === 'Campaigns' ? <div className="campaign-grid">{campaigns.slice(0, 3).map((c, i) => <CampaignCard key={c.id} campaign={c} index={i} />)}</div> : <div className="panel"><h2>{view}</h2><p>Illustrative {view.toLowerCase()} tools for the demo console.</p><Button variant="outline" onClick={() => downloadDemo(`${view}.txt`, `DEMO ${view}`)}><Download />Export</Button></div>}</main></div>; }
export function DesignSystem() { return <div className="container page-content"><PageHeading eyebrow="DESIGN SYSTEM" title="Dignified. Optimistic. Clear." description="The shared visual language for the NDC Donation Platform." /><div className="swatches">{['primary', 'brand-red', 'gold', 'deep-green', 'background', 'foreground'].map(s => <div key={s} className={`swatch swatch-${s}`}><span>{s}</span></div>)}</div><div className="panel"><h1>Display headline</h1><p>Body copy in Inter. Money uses tabular numbers: <span className="tabular">GHS 1,428,650</span></p><Button variant="donate">Primary</Button> <Button variant="outline">Secondary</Button> <Button variant="amount" data-selected>GHS 100</Button><Progress value={65} /><DonationTable /><Button variant="ghost" onClick={() => toast.success('A friendly toast.')}>Show toast</Button></div></div>; }
export { Closing, ShieldCheck };
