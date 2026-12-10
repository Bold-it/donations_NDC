import { Link, useRouterState } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { ArrowRight, ChevronDown, ExternalLink, Heart, Menu, Moon, Sun, X, ShieldCheck, LockKeyhole, Globe, Check, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { en, languages } from '@/lib/i18n';
import logoUrl from '@/assets/ndc-logo.png';
import photoUrl from '@/assets/ghana-community.jpg';
import finalRallyUrl from '@/assets/final-rally.jpg';
import ndcFlagUrl from '@/assets/ndc-flag.jpg';
import { buildPaystackUrl, campaigns, money, presets, type Campaign, type GovernanceCardTier } from '@/services/mock-api';

const logo = { url: logoUrl };
const photo = { url: photoUrl };
export { photo };

/** Return the image asset, alt text, and focal position for a given campaign ID. */
export function campaignImage(id: string): { url: string; alt: string; position: string } {
  const images: Record<string, { url: string; alt: string; position: string }> = {
    grassroots: { url: finalRallyUrl, alt: 'NDC leaders and supporters at the Final Rally campaign event', position: 'center 28%' },
    youth: { url: ndcFlagUrl, alt: 'National Democratic Congress flag flying against a clear blue sky', position: 'center' },
    'every-voice': { url: photoUrl, alt: 'Ghanaian volunteers participating in their community', position: 'center' },
    volta: { url: finalRallyUrl, alt: 'Community supporters at an NDC campaign event', position: 'center 28%' },
  };
  return images[id] ?? { url: finalRallyUrl, alt: 'NDC campaign event', position: 'center 28%' };
}
export function Logo() { return <Link to="/" className="brand" aria-label="NDC Donation Platform home"><img src={logo.url} alt="National Democratic Congress"/><span className="brand-divider"/><span className="brand-sub">Donation<br/>Platform</span></Link>; }
export function Header() {
  const [mobile,setMobile] = useState(false); const [language,setLanguage]=useState(false); const [dark,setDark]=useState(false);
  const path = useRouterState({select:s=>s.location.pathname});
  useEffect(()=>setMobile(false),[path]);
  return <><div className="top-strip"><span>Building a better Ghana, together.</span><span className="top-demo">Live demo · Powered by Paystack</span></div><header className="site-header"><div className="container header-inner"><Logo/><nav className="desktop-nav" aria-label="Main navigation">{([{to:'/',label:en.home},{to:'/campaigns',label:en.campaigns},{to:'/cards',label:'Governance cards'},{to:'/constituency',label:'Constituency giving'},{to:'/transparency',label:en.transparency}] as const).map(n=><Link key={n.to} to={n.to} className={path===n.to?'nav-link active':'nav-link'}>{n.label}</Link>)}</nav><div className="header-actions"><Button variant="ghost" size="sm" className="language-button" onClick={()=>setLanguage(true)}><Globe/>EN<ChevronDown/></Button><Link to="/login" className="sign-in">Sign in</Link><Button variant="donate" asChild className="header-donate"><Link to="/donate"><Heart/>Donate now</Link></Button><Button variant="ghost" size="icon" className="mobile-menu" aria-label={mobile?'Close menu':'Open menu'} onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</Button></div></div>{mobile&&<nav className="mobile-nav" aria-label="Mobile navigation">{(['/', '/campaigns', '/cards', '/constituency', '/transparency', '/about', '/login'] as const).map((p,i)=><Link key={p} to={p}>{['Home','Campaigns','Governance cards','Constituency giving','Transparency','About us','Sign in'][i]}</Link>)}</nav>}</header><Dialog open={language} onOpenChange={setLanguage}><DialogContent><DialogTitle>Language & appearance</DialogTitle><DialogDescription>English is available. More Ghanaian languages are on the way.</DialogDescription>{languages.map(l=><Button key={l} variant="outline" disabled={l!=='English'} onClick={()=>setLanguage(false)}>{l}{l==='English'?<Check/>:' — coming soon'}</Button>)}<Button variant="secondary" onClick={()=>{setDark(!dark);document.documentElement.classList.toggle('dark',!dark)}}>{dark?<Sun/>:<Moon/>}{dark?'Light appearance':'Dark appearance'}</Button></DialogContent></Dialog></>;
}
export function Footer() { return <footer className="site-footer"><div className="container"><div className="footer-grid"><div><Logo/><p>A shared purpose.<br/>A stronger Ghana. Together.</p><div className="footer-trust"><ShieldCheck size={18}/>Participation with transparency.</div></div><div><h3>Make a difference</h3><Link to="/donate">Give today</Link><Link to="/cards">Good Governance Cards</Link><Link to="/campaigns">Explore campaigns</Link><Link to="/constituency">Give locally</Link><Link to="/account">My giving</Link></div><div><h3>Know your impact</h3><Link to="/transparency">Transparency</Link><Link to="/about">About the platform</Link><Link to="/faq">Questions & answers</Link><Link to="/contact">Contact us</Link></div><div><h3>Your trust matters</h3><Link to="/donor-rights">Donor rights</Link><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms of use</Link><Link to="/design-system">Design system</Link><Link to="/admin">Admin demo</Link></div></div><div className="footer-bottom"><span>© 2026 National Democratic Congress. All rights reserved.</span><span>Made for Ghana. Open to possibility. <span className="ghana-stripes"><i/><i/><i/></span></span></div><p className="demo-note">{en.demo}. All figures, names, reports and policies shown are illustrative.</p></div></footer>; }
export function AmountPicker({amount,onChange,frequency,onFrequency}:{amount:number;onChange:(n:number)=>void;frequency:string;onFrequency:(f:string)=>void}) { const [custom,setCustom]=useState(!presets.some(n=>n===amount)); return <><div className="frequency-toggle">{['One-time','Monthly'].map(f=><Button key={f} variant="ghost" data-active={frequency===f} onClick={()=>onFrequency(f)}>{f==='Monthly'&&<Heart size={15}/>} {f}</Button>)}</div><div className="amount-grid">{presets.map(n=><Button key={n} variant="amount" data-selected={amount===n&&!custom} onClick={()=>{setCustom(false);onChange(n)}}><span>GHS</span> {n}</Button>)}<Button variant="amount" data-selected={custom} onClick={()=>setCustom(true)}>Other <span>+</span></Button></div>{custom&&<label className="field-label">Custom amount (GHS)<input type="number" min="1" max="1000000" value={amount||''} onChange={e=>onChange(Number(e.target.value))} placeholder="Enter your amount"/></label>}</>; }
export function QuickDonate() { const [amount,setAmount]=useState(100);const [frequency,setFrequency]=useState('One-time'); return <section className="quick-donate" aria-label="Quick donation"><div className="quick-top"><span className="heart-circle"><Heart size={20}/></span><span className="eyebrow">GIVE WITH PURPOSE</span></div><h2>{en.quickTitle}</h2><p>{en.quickCopy}</p><AmountPicker amount={amount} onChange={setAmount} frequency={frequency} onFrequency={setFrequency}/><Button variant="donate" size="lg" asChild className="w-full"><Link to="/donate" search={{amount,frequency}}>Donate GHS {money(amount)} <ArrowRight/></Link></Button><Button variant="outline" size="lg" asChild className="w-full mt-2"><a href={buildPaystackUrl({amount,name:'',email:''})} target="_blank" rel="noopener noreferrer">Express pay GHS {money(amount)} via Paystack <ExternalLink size={16}/></a></Button><div className="quick-security"><LockKeyhole size={13}/>Secure giving. Lasting impact.</div><div className="payment-labels"><span><i className="network-dot mtn"/>MTN MoMo</span><span><i className="network-dot telecel"/>Telecel Cash</span><span className="card-word">VISA</span><span className="mastercard-mark">●●</span></div><span className="quick-demo">Secured by Paystack · Mobile Money & Card</span></section>; }
export function Progress({value}:{value:number}) { return <div className="progress-track" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label="Campaign funding progress"><div className="progress-fill" data-level={Math.min(10,Math.round(value/10))}/></div>; }
export function CampaignCard({campaign,index=0}:{campaign:Campaign;index?:number}) { const img=campaignImage(campaign.id); void index; return <article className="campaign-card"><Link to="/campaigns/$id" params={{id:campaign.id}} className="campaign-image"><img src={img.url} alt={img.alt} style={{objectPosition:img.position}} loading="lazy"/><span className="campaign-category">{campaign.category}</span><span className="campaign-location"><MapPin size={13}/>{campaign.region}</span></Link><div className="campaign-body"><Link to="/campaigns/$id" params={{id:campaign.id}}><h3>{campaign.title}</h3></Link><p>{campaign.description}</p><Progress value={campaign.raised/campaign.goal*100}/><div className="campaign-money"><span><strong>GHS {money(campaign.raised)}</strong> raised</span><span>{Math.round(campaign.raised/campaign.goal*100)}%</span></div><div className="campaign-bottom"><span>{money(campaign.donors)} supporters</span><Link to="/campaigns/$id" params={{id:campaign.id}}>Support this cause <ArrowRight size={16}/></Link></div></div></article>; }
export function PageHeading({eyebrow,title,description}:{eyebrow:string;title:string;description:string}) { return <div className="page-heading"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>; }
export function downloadDemo(name:string,body:string) { const blob=new Blob([body],{type:'text/plain'}); const url=URL.createObjectURL(blob); const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);toast.success('Demo document downloaded.'); }
export function Closing() { return <section className="closing"><div className="container"><span className="eyebrow">TOGETHER, WE CAN DO MORE.</span><h2>{en.closingTitle}</h2><p>{en.closingCopy}</p><Button variant="hero" size="lg" asChild><Link to="/donate"><Heart/>Make your contribution<ArrowRight/></Link></Button></div></section>; }

/** Render a digital NDC Good Governance Card visual preview for a given tier and supporter. */
export function GovernanceCardPreview({
  tier,
  holderName = 'FULL NAME HERE',
  serial = 'NDC 000 000 0000 X',
  issueDate = '12/26',
  compact = false,
}: {
  tier: GovernanceCardTier;
  holderName?: string;
  serial?: string;
  issueDate?: string;
  compact?: boolean;
}) {
  const displayName = holderName.trim() || 'FULL NAME HERE';
  return (
    <div className={`gov-card-face gov-tier-${tier.id} ${compact ? 'gov-card-compact' : ''}`}>
      <div className="gov-card-top">
        <div>
          <span className="gov-tier-name">{tier.name}</span>
          <span className="gov-tier-role">Donor · Good Governance</span>
        </div>
        <img src={logo.url} alt="NDC emblem" className="gov-card-logo" />
      </div>
      <div className="gov-card-chip" aria-hidden="true">
        <span />
      </div>
      <div className="gov-card-serial">{serial}</div>
      <div className="gov-card-meta">
        <span>ISSUE DATE</span>
        <strong>{issueDate}</strong>
      </div>
      <div className="gov-card-bottom">
        <span className="gov-card-holder">{displayName}</span>
        <span className="gov-card-mark">NDC</span>
      </div>
    </div>
  );
}