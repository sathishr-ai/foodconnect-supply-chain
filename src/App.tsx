import { useMemo, useState, useEffect, type ReactNode } from 'react'
import {
  Activity, AlertTriangle, ArrowLeft, ArrowRight, BarChart3, Bell, Box, CalendarDays, Camera,
  Check, CheckCircle2, ChevronDown, ChevronRight, CircleUserRound, Clock3, Copy, Download,
  Eye, EyeOff, FileBarChart, Filter, Flashlight, HelpCircle, History, Home, ImagePlus, Info,
  Leaf, LockKeyhole, LogOut, Mail, MapPin, Menu, MoreHorizontal, PackageCheck, PackagePlus,
  Phone, Plus, QrCode, ScanLine, Search, Settings, Share2, ShieldCheck, SlidersHorizontal,
  Sparkles, Thermometer, Truck, Upload, UserCog, Users, Warehouse, X, XCircle, type LucideIcon,
} from 'lucide-react'
import {
  getStoredBatches, saveBatches,
  getStoredCheckpoints, saveCheckpoints,
  getStoredNotifications, saveNotifications,
  type BatchItem, type CheckpointItem, type NotificationItem
} from './lib/dynamicStore'

type ScreenId =
  | 'splash' | 'onboarding' | 'login' | 'register' | 'forgot'
  | 'home' | 'distributor' | 'retailer' | 'search' | 'batches' | 'create-batch' | 'batch-details' | 'tracking'
  | 'update-shipment' | 'shipment-history' | 'quality' | 'inspection' | 'quality-details'
  | 'quality-history' | 'temperature' | 'expiry' | 'scanner' | 'scan-result' | 'journey'
  | 'qr-share' | 'notifications' | 'alert-details' | 'admin' | 'users' | 'reports'
  | 'profile' | 'settings' | 'help'
type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const tomatoImage = 'https://images.unsplash.com/photo-1509963906410-fceef97f22f8?auto=format&fit=crop&w=900&q=82'
const harvestImage = 'https://images.unsplash.com/photo-1561136594-7f68413baa99?auto=format&fit=crop&w=900&q=82'
const screenGroups: { label: string; screens: { id: ScreenId; label: string }[] }[] = [
  { label: 'Authentication', screens: [
    { id: 'splash', label: '01 · Splash' }, { id: 'onboarding', label: '02 · Onboarding' },
    { id: 'login', label: '03 · Login' }, { id: 'register', label: '04 · Registration' },
    { id: 'forgot', label: '05 · Forgot password' },
  ]},
  { label: 'Role dashboards', screens: [
    { id: 'home', label: '06 · Supplier dashboard' }, { id: 'distributor', label: '06A · Distributor dashboard' },
    { id: 'retailer', label: '06B · Retailer dashboard' }, { id: 'admin', label: '06C · Admin dashboard' },
    { id: 'search', label: '07 · Search & explore' },
  ]},
  { label: 'Supply chain', screens: [
    { id: 'batches', label: '08 · Food batches' }, { id: 'create-batch', label: '09 · Create batch' },
    { id: 'batch-details', label: '10 · Batch details' }, { id: 'tracking', label: '11 · Shipment tracking' },
    { id: 'update-shipment', label: '12 · Update status' }, { id: 'shipment-history', label: '13 · Shipment history' },
  ]},
  { label: 'Quality monitoring', screens: [
    { id: 'quality', label: '14 · Quality dashboard' }, { id: 'inspection', label: '15 · Inspection form' },
    { id: 'quality-details', label: '16 · Quality details' }, { id: 'quality-history', label: '17 · Quality history' },
    { id: 'temperature', label: '18 · Temperature' }, { id: 'expiry', label: '19 · Expiry management' },
  ]},
  { label: 'Traceability', screens: [
    { id: 'scanner', label: '20 · QR scanner' }, { id: 'scan-result', label: '21 · Scan result' },
    { id: 'journey', label: '22 · Product journey' }, { id: 'qr-share', label: '23 · QR sharing' },
  ]},
  { label: 'Operations', screens: [
    { id: 'notifications', label: '24 · Notifications' }, { id: 'alert-details', label: '25 · Alert details' },
    { id: 'users', label: '27 · User management' },
    { id: 'reports', label: '28 · Reports & analytics' },
  ]},
  { label: 'Account', screens: [
    { id: 'profile', label: '29 · Profile' }, { id: 'settings', label: '30 · Settings' },
    { id: 'help', label: '31 · Help & support' },
  ]},
]
const allScreens = screenGroups.flatMap((group) => group.screens)

function Brand({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return <div className={`brand ${light ? 'brand-light' : ''}`}>
    <div className="brand-mark"><Leaf size={compact ? 17 : 22} strokeWidth={2.4} /><span className="brand-node node-a" /><span className="brand-node node-b" /></div>
    {!compact && <span>FoodConnect</span>}
  </div>
}
function IconButton({ icon: Icon, label, onClick, badge }: { icon: LucideIcon; label: string; onClick?: () => void; badge?: boolean }) {
  return <button className="icon-button" aria-label={label} onClick={onClick}><Icon size={20} />{badge && <span className="notification-dot" />}</button>
}
function Button({ children, onClick, variant = 'primary', icon: Icon, full = false }: {
  children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: LucideIcon; full?: boolean
}) {
  return <button className={`button button-${variant} ${full ? 'button-full' : ''}`} onClick={onClick}>{Icon && <Icon size={17} />}<span>{children}</span></button>
}
function Badge({ children, tone = 'neutral', icon: Icon }: { children: ReactNode; tone?: Tone; icon?: LucideIcon }) {
  return <span className={`badge badge-${tone}`}>{Icon && <Icon size={12} />}{children}</span>
}
function Header({ title, subtitle, back, onBack, right }: { title: string; subtitle?: string; back?: boolean; onBack?: () => void; right?: ReactNode }) {
  return <header className="topbar"><div className="topbar-leading">{back && <IconButton icon={ArrowLeft} label="Go back" onClick={onBack} />}<div><div className="page-title">{title}</div>{subtitle && <div className="page-subtitle">{subtitle}</div>}</div></div>{right}</header>
}
function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <div className="section-heading"><div className="section-title">{title}</div>{action && <button className="text-button" onClick={onAction}>{action}<ChevronRight size={14} /></button>}</div>
}
function Field({ label, placeholder, icon: Icon, type = 'text', value, hint }: { label: string; placeholder?: string; icon?: LucideIcon; type?: string; value?: string; hint?: string }) {
  return <label className="field"><span className="field-label">{label}</span><span className="input-wrap">{Icon && <Icon size={17} />}<input type={type} placeholder={placeholder} defaultValue={value} /></span>{hint && <span className="field-hint">{hint}</span>}</label>
}
function SelectField({ label, value }: { label: string; value: string }) {
  return <label className="field"><span className="field-label">{label}</span><span className="input-wrap"><span className="select-value">{value}</span><ChevronDown size={17} /></span></label>
}
function StatCard({ label, value, icon: Icon, tone = 'success', meta }: { label: string; value: string; icon: LucideIcon; tone?: Tone; meta?: string }) {
  return <div className="stat-card"><div className={`stat-icon stat-${tone}`}><Icon size={18} /></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div>{meta && <div className="stat-meta">{meta}</div>}</div>
}
function ProductCard({ onClick, status = 'In Transit', product = 'Fresh Tomatoes', id = 'FC-TOM-2026-1042', image = tomatoImage }: { onClick?: () => void; status?: string; product?: string; id?: string; image?: string }) {
  const tone: Tone = status === 'Delivered' ? 'success' : status === 'Delayed' ? 'danger' : status === 'Pending Dispatch' ? 'warning' : 'info'
  return <button className="product-card" onClick={onClick}><img src={image} alt={`${product} batch`} /><span className="product-card-body"><span className="product-row"><span className="product-name">{product}</span><Badge tone={tone}>{status}</Badge></span><span className="batch-id">{id}</span><span className="route"><MapPin size={13} /> Green Valley Farm <ArrowRight size={12} /> Chennai</span><span className="product-meta"><strong>250 kg</strong><span>Updated 10:30 AM</span></span></span></button>
}
function AlertCard({ onClick }: { onClick?: () => void }) {
  return <button className="alert-card" onClick={onClick}><span className="alert-icon"><Thermometer size={19} /></span><span className="alert-copy"><span className="alert-top"><strong>Temperature threshold exceeded</strong><Badge tone="danger">Critical</Badge></span><span>Batch FC-MIL-2026-0981 recorded 7.2°C, above its configured 4°C limit.</span><span className="alert-time">12 minutes ago</span></span><ChevronRight size={18} /></button>
}
function BottomNav({ active, go, role = 'supplier' }: { active: string; go: (id: ScreenId) => void; role?: 'supplier' | 'distributor' | 'retailer' | 'admin' }) {
  const navs: Record<string, { id: ScreenId; label: string; icon: LucideIcon }[]> = {
    supplier: [{ id: 'home', label: 'Home', icon: Home }, { id: 'batches', label: 'Batches', icon: Box }, { id: 'tracking', label: 'Tracking', icon: Truck }, { id: 'quality', label: 'Quality', icon: ShieldCheck }, { id: 'profile', label: 'Profile', icon: CircleUserRound }],
    distributor: [{ id: 'distributor', label: 'Home', icon: Home }, { id: 'tracking', label: 'Shipments', icon: Truck }, { id: 'update-shipment', label: 'Update', icon: Activity }, { id: 'temperature', label: 'Temperature', icon: Thermometer }, { id: 'profile', label: 'Profile', icon: CircleUserRound }],
    retailer: [{ id: 'retailer', label: 'Home', icon: Home }, { id: 'tracking', label: 'Tracking', icon: Truck }, { id: 'scanner', label: 'Scan', icon: ScanLine }, { id: 'quality', label: 'Quality', icon: ShieldCheck }, { id: 'profile', label: 'Profile', icon: CircleUserRound }],
    admin: [{ id: 'admin', label: 'Home', icon: Home }, { id: 'batches', label: 'Operations', icon: Box }, { id: 'quality', label: 'Quality', icon: ShieldCheck }, { id: 'reports', label: 'Reports', icon: BarChart3 }, { id: 'profile', label: 'Profile', icon: CircleUserRound }],
  }
  const items = navs[role]
  return <nav className="bottom-nav">{items.map(({ id, label, icon: Icon }) => <button key={id} className={active === id ? 'nav-active' : ''} onClick={() => go(id)}><Icon size={20} /><span>{label}</span></button>)}</nav>
}

function Dashboard({ go, batches, activeBatch }: { go: (id: ScreenId) => void; batches: BatchItem[]; activeBatch: BatchItem }) {
  const inTransit = batches.filter(b => b.status === 'In Transit').length
  const delayed = batches.filter(b => b.status === 'Delayed').length
  const delivered = batches.filter(b => b.status === 'Delivered').length
  const needsInsp = batches.filter(b => b.qualityStatus === 'Needs Inspection').length
  const alertsCount = batches.filter(b => b.temperature > 10 || b.status === 'Delayed').length

  return <div className="screen with-nav">
    <div className="hero-header">
      <div className="hero-top"><Brand light /><div className="hero-actions"><IconButton icon={Search} label="Search" onClick={() => go('search')} /><IconButton icon={Bell} label="Notifications" badge onClick={() => go('notifications')} /><button className="avatar" onClick={() => go('profile')}>AM</button></div></div>
      <div className="greeting-kicker">SUPPLIER WORKSPACE · REAL-TIME SYSTEM</div><div className="greeting">Good morning, Alex.</div><div className="greeting-sub">Manage your batches from harvest to dispatch.</div>
      <button className="shipment-overview" onClick={() => go('batches')}><span><span className="overview-label"><Truck size={15} /> ACTIVE BATCHES</span><span className="overview-value">{batches.length}</span><span className="overview-meta"><span>{inTransit} in transit</span><span className="warning-text">{delayed} delayed</span></span></span><span className="progress-ring">{batches.length > 0 ? Math.round((delivered / batches.length) * 100) : 0}%</span></button>
    </div>
    <main className="screen-content dashboard-content">
      <SectionTitle title="Supplier overview" action="View batches" onAction={() => go('batches')} />
      <div className="stats-grid"><StatCard label="Total batches" value={String(batches.length).padStart(2, '0')} icon={Box} tone="info" meta={`${inTransit} active`} /><StatCard label="Need inspection" value={String(needsInsp).padStart(2, '0')} icon={ShieldCheck} tone="warning" meta="Requires QC" /><StatCard label="Delivered" value={String(delivered).padStart(2, '0')} icon={PackageCheck} tone="success" meta="Confirmed" /><StatCard label="Open alerts" value={String(alertsCount).padStart(2, '0')} icon={AlertTriangle} tone="danger" meta="Attention" /></div>
      <SectionTitle title="Quick actions" /><div className="quick-grid">{[
        ['Add batch', PackagePlus, 'create-batch'], ['View batches', Box, 'batches'], ['Scan QR code', ScanLine, 'scanner'], ['Quality inspection', ShieldCheck, 'inspection'],
      ].map(([label, Icon, id]) => <button className="quick-action" key={label as string} onClick={() => go(id as ScreenId)}><span><Icon size={20} /></span>{label as string}</button>)}</div>
      <SectionTitle title="Latest batch created" action="See all" onAction={() => go('batches')} />
      <ProductCard product={activeBatch.product} id={activeBatch.id} status={activeBatch.status} image={activeBatch.image || tomatoImage} onClick={() => go('batch-details')} />
      <SectionTitle title="Active delivery route" action="Track" onAction={() => go('tracking')} />
      <div className="delivery-card"><div className="delivery-head"><img src={activeBatch.image || tomatoImage} alt={activeBatch.product} /><div><strong>{activeBatch.product}</strong><span>{activeBatch.id}</span></div><Badge tone="info">{activeBatch.status}</Badge></div><div className="route-line"><span className="route-dot complete" /><span className="route-progress" /><span className="route-dot" /></div><div className="delivery-route"><span>{activeBatch.location}</span><span>{activeBatch.destination}</span></div><div className="delivery-foot"><span><Clock3 size={14} /> ETA: {activeBatch.eta}</span><strong>{activeBatch.quantity} {activeBatch.unit}</strong></div></div>
    </main><BottomNav active="home" go={go} role="supplier" />
  </div>
}
function RoleHero({ role, name, subtitle, go }: { role: string; name: string; subtitle: string; go: (id: ScreenId) => void }) {
  return <div className="hero-header role-hero"><div className="hero-top"><Brand light /><div className="hero-actions"><IconButton icon={Bell} label="Notifications" badge onClick={() => go('notifications')} /><button className="avatar" onClick={() => go('profile')}>{name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</button></div></div><div className="greeting-kicker">{role.toUpperCase()} WORKSPACE · LIVE OPERATIONS</div><div className="greeting">Welcome back, {name.split(' ')[0]}.</div><div className="greeting-sub">{subtitle}</div></div>
}
function DistributorDashboard({ go, batches, activeBatch }: { go: (id: ScreenId) => void; batches: BatchItem[]; activeBatch: BatchItem }) {
  const assigned = batches.filter(b => b.status === 'In Transit' || b.status === 'Delayed')
  const delayedCount = batches.filter(b => b.status === 'Delayed').length
  const deliveredCount = batches.filter(b => b.status === 'Delivered').length
  const tempAlerts = batches.filter(b => b.temperature > 10).length

  return <div className="screen with-nav"><RoleHero role="Distributor" name="Priya Sharma" subtitle={`${assigned.length} assigned shipments currently monitored.`} go={go} /><main className="screen-content role-content"><div className="role-focus-card"><div><span>ACTIVE ROUTE</span><strong>{activeBatch.location} → {activeBatch.destination}</strong><p>{activeBatch.id} · {activeBatch.product}</p></div><Badge tone={activeBatch.status === 'Delayed' ? 'danger' : 'info'}>{activeBatch.status}</Badge><div className="bar"><span /></div><div className="role-route-meta"><span>Current temp: {activeBatch.temperature}°C</span><span>ETA: {activeBatch.eta}</span></div></div><SectionTitle title="Live operations" /><div className="stats-grid"><StatCard label="Assigned shipments" value={String(assigned.length).padStart(2, '0')} icon={Truck} tone="info" meta="Active on road" /><StatCard label="Delayed" value={String(delayedCount).padStart(2, '0')} icon={Clock3} tone="warning" meta="Needs attention" /><StatCard label="Delivered" value={String(deliveredCount).padStart(2, '0')} icon={PackageCheck} tone="success" meta="Completed" /><StatCard label="Temperature alerts" value={String(tempAlerts).padStart(2, '0')} icon={Thermometer} tone="danger" meta="Critical" /></div><SectionTitle title="Quick actions" /><div className="quick-grid"><button className="quick-action" onClick={() => go('batches')}><span><Truck /></span>View shipments</button><button className="quick-action" onClick={() => go('update-shipment')}><span><Activity /></span>Record checkpoint</button><button className="quick-action" onClick={() => go('temperature')}><span><Thermometer /></span>Add temperature</button><button className="quick-action" onClick={() => go('scanner')}><span><ScanLine /></span>Scan batch</button></div><SectionTitle title="Current assigned shipment" action="Open details" onAction={() => go('batch-details')} /><ProductCard product={activeBatch.product} id={activeBatch.id} status={activeBatch.status} image={activeBatch.image || tomatoImage} onClick={() => go('batch-details')} /></main><BottomNav active="distributor" go={go} role="distributor" /></div>
}
function RetailerDashboard({ go, batches, activeBatch, onConfirmDelivery }: { go: (id: ScreenId) => void; batches: BatchItem[]; activeBatch: BatchItem; onConfirmDelivery: (bId: string) => void }) {
  const incoming = batches.filter(b => b.status === 'In Transit' || b.status === 'Delayed')
  const delivered = batches.filter(b => b.status === 'Delivered')
  const qualityFlags = batches.filter(b => b.qualityStatus === 'Needs Inspection' || b.qualityStatus === 'Rejected').length

  return <div className="screen with-nav"><RoleHero role="Retailer" name="Ravi Menon" subtitle="Review incoming batches and confirm today’s deliveries." go={go} /><main className="screen-content role-content"><div className="retailer-arrival"><span className="arrival-icon"><Truck /></span><div><small>INCOMING CONSIGNMENT</small><strong>{activeBatch.product} ({activeBatch.id})</strong><p>Origin: {activeBatch.location} · ETA: {activeBatch.eta}</p></div><Badge tone={activeBatch.status === 'Delivered' ? 'success' : 'info'}>{activeBatch.status}</Badge></div><SectionTitle title="Store inventory overview" /><div className="stats-grid"><StatCard label="Incoming shipments" value={String(incoming.length).padStart(2, '0')} icon={Truck} tone="info" meta="In route" /><StatCard label="Awaiting receipt" value={String(incoming.length).padStart(2, '0')} icon={Clock3} tone="warning" meta="Requires confirm" /><StatCard label="Received batches" value={String(delivered.length).padStart(2, '0')} icon={PackageCheck} tone="success" meta="Verified in store" /><StatCard label="Quality flags" value={String(qualityFlags).padStart(2, '0')} icon={AlertTriangle} tone="danger" meta="Under review" /></div><SectionTitle title="Retailer actions" /><div className="quick-grid"><button className="quick-action" onClick={() => go('scanner')}><span><ScanLine /></span>Scan incoming QR</button><button className="quick-action" onClick={() => go('batches')}><span><Truck /></span>Track delivery</button><button className="quick-action" onClick={() => go('quality-details')}><span><ShieldCheck /></span>Check quality</button><button className="quick-action" onClick={() => go('shipment-history')}><span><History /></span>Batch history</button></div><SectionTitle title="Active incoming batch" action="View details" onAction={() => go('batch-details')} /><ProductCard product={activeBatch.product} id={activeBatch.id} status={activeBatch.status} image={activeBatch.image || tomatoImage} onClick={() => go('batch-details')} />{activeBatch.status !== 'Delivered' ? <Button full onClick={() => onConfirmDelivery(activeBatch.id)} icon={PackageCheck}>Confirm physical delivery receipt</Button> : <div className="success-summary"><Badge tone="success" icon={CheckCircle2}>Delivery verified & received in store</Badge></div>}</main><BottomNav active="retailer" go={go} role="retailer" /></div>
}
function Splash({ go }: { go: (id: ScreenId) => void }) {
  return <button className="splash-screen" onClick={() => go('onboarding')} aria-label="Continue to onboarding"><div className="splash-brand"><Brand light /><span>From Source to Safety.</span></div><div className="splash-journey"><div className="journey-illustration"><span><Leaf size={29} /></span><i /><span><Warehouse size={28} /></span><i /><span><Truck size={28} /></span></div><div className="splash-title">Every harvest has a story.<br />We help you trust it.</div></div><div className="loader"><span /></div></button>
}
function Onboarding({ go }: { go: (id: ScreenId) => void }) {
  return <div className="screen onboarding"><div className="onboarding-image"><img src={harvestImage} alt="Fresh produce at its source" /><div className="onboarding-brand"><Brand light /></div><div className="image-chip"><CheckCircle2 size={15} /> Verified from source</div></div><div className="onboarding-content"><div className="eyebrow">FOOD TRACEABILITY, SIMPLIFIED</div><div className="onboarding-title">Know the journey.<br /><em>Trust the quality.</em></div><p>Connect every food batch to its source, shipment records, and quality history.</p><div className="benefit-list">
    <div><span><Truck /></span><div><strong>Track every journey</strong><small>Clear checkpoints, without false live-tracking claims.</small></div></div>
    <div><span><Thermometer /></span><div><strong>Monitor food quality</strong><small>Record inspections and flag readings that need review.</small></div></div>
    <div><span><QrCode /></span><div><strong>Build trust through transparency</strong><small>Share verified batch history with a single scan.</small></div></div>
  </div><Button full onClick={() => go('register')} icon={ArrowRight}>Get started</Button><Button full variant="ghost" onClick={() => go('login')}>I already have an account</Button></div></div>
}
function Login({ go }: { go: (id: ScreenId) => void }) {
  const [showPassword, setShowPassword] = useState(false), [email, setEmail] = useState('supplier@foodconnect.com'), [password, setPassword] = useState('demo123'), [error, setError] = useState('')
  const accounts = [
    { role: 'Admin', email: 'admin@foodconnect.com', target: 'admin' as ScreenId, icon: UserCog },
    { role: 'Supplier', email: 'supplier@foodconnect.com', target: 'home' as ScreenId, icon: Leaf },
    { role: 'Distributor', email: 'distributor@foodconnect.com', target: 'distributor' as ScreenId, icon: Truck },
    { role: 'Retailer', email: 'retailer@foodconnect.com', target: 'retailer' as ScreenId, icon: Warehouse },
  ]
  function signIn() { const account = accounts.find((item) => item.email === email.trim().toLowerCase()); if (!account || !password) { setError('Use one of the demonstration accounts below and enter a password.'); return } setError(''); go(account.target) }
  return <div className="screen auth-screen role-login"><div className="auth-brand"><Brand /></div><div className="auth-heading"><span className="eyebrow">ONE SECURE SIGN-IN</span><div>Welcome back</div><p>Your account role determines the workspace you see after login.</p></div><div className="auth-form"><label className="field"><span className="field-label">Email or username</span><span className={`input-wrap ${error ? 'input-error' : ''}`}><Mail size={17} /><input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@foodconnect.com" /></span></label><label className="field"><span className="field-label">Password</span><span className={`input-wrap ${error ? 'input-error' : ''}`}><LockKeyhole size={17} /><input value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? 'text' : 'password'} placeholder="Enter your password" /><button className="field-icon" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>{error && <span className="login-error">{error}</span>}</label><div className="form-row"><label className="check-label"><input type="checkbox" defaultChecked /><span><Check size={12} /></span>Remember me</label><button className="link-button" onClick={() => go('forgot')}>Forgot password?</button></div><Button full onClick={signIn}>Sign in to your workspace</Button></div><div className="demo-accounts"><div><strong>Demonstration accounts</strong><span>Select a role to fill the login details.</span></div>{accounts.map(({ role, email: accountEmail, icon: Icon }) => <button key={role} className={email === accountEmail ? 'selected' : ''} onClick={() => { setEmail(accountEmail); setPassword('demo123'); setError('') }}><span><Icon /></span><div><strong>{role}</strong><small>{accountEmail}</small></div>{email === accountEmail && <CheckCircle2 />}</button>)}<p><Info />These are demonstration addresses, not real user accounts.</p></div><div className="auth-footer">New to FoodConnect? <button onClick={() => go('register')}>Create account</button></div></div>
}
function Registration({ go }: { go: (id: ScreenId) => void }) {
  return <div className="screen"><Header title="Create account" subtitle="Set up your FoodConnect workspace" back onBack={() => go('onboarding')} /><main className="screen-content form-stack"><div className="form-section-title">Your details</div><Field label="Full name *" placeholder="Alex Morgan" icon={CircleUserRound} /><Field label="Email address *" placeholder="alex@company.com" icon={Mail} type="email" /><Field label="Phone number *" placeholder="+91 98765 43210" icon={Phone} /><SelectField label="Your role *" value="Supplier / Distributor" /><Field label="Password *" placeholder="At least 8 characters" icon={LockKeyhole} type="password" hint="Use uppercase, number, and one symbol." /><Field label="Confirm password *" placeholder="Repeat your password" icon={LockKeyhole} type="password" /><label className="terms"><input type="checkbox" /><span><Check size={12} /></span><small>I agree to the Terms of Service and Privacy Policy.</small></label><Button full onClick={() => go('home')}>Create account</Button><Button full variant="ghost" onClick={() => go('login')}>Already registered? Sign in</Button></main></div>
}
function Forgot({ go }: { go: (id: ScreenId) => void }) {
  const [sent, setSent] = useState(false)
  return <div className="screen"><Header title="Reset password" back onBack={() => go('login')} /><main className="screen-content empty-center"><div className="large-state-icon">{sent ? <Mail size={30} /> : <LockKeyhole size={30} />}</div><div className="state-title">{sent ? 'Check your inbox' : 'Forgot your password?'}</div><p>{sent ? 'We sent a reset link to alex@greenvalley.in. It expires in 15 minutes.' : 'Enter your registered email and we’ll send a secure reset link.'}</p>{!sent ? <div className="full-width"><Field label="Email address" placeholder="alex@greenvalley.in" icon={Mail} type="email" /><Button full onClick={() => setSent(true)}>Send reset link</Button></div> : <><Button full onClick={() => go('login')}>Return to sign in</Button><Button variant="ghost" onClick={() => setSent(false)}>Resend email</Button></>}</main></div>
}
function SearchScreen({ go, batches, onSelectBatch }: { go: (id: ScreenId) => void; batches: BatchItem[]; onSelectBatch: (b: BatchItem) => void }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')

  const results = useMemo(() => {
    let list = batches
    if (filter === 'Products') list = list.filter(b => b.category.toLowerCase().includes('produce') || b.category.toLowerCase().includes('dairy'))
    if (filter === 'Shipments') list = list.filter(b => b.status === 'In Transit' || b.status === 'Delayed')
    if (!query.trim()) return list
    const q = query.toLowerCase().trim()
    return list.filter(b =>
      b.product.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q) ||
      b.supplier.toLowerCase().includes(q) ||
      b.location.toLowerCase().includes(q) ||
      b.destination.toLowerCase().includes(q)
    )
  }, [batches, query, filter])

  return <div className="screen"><Header title="Search & explore" back onBack={() => go('home')} right={<IconButton icon={SlidersHorizontal} label="Filters" />} /><main className="screen-content"><label className="search-box"><Search size={19} /><input autoFocus placeholder="Batch ID, product, farm, or city…" value={query} onChange={(e) => setQuery(e.target.value)} />{query && <button onClick={() => setQuery('')}><X size={17} /></button>}</label><div className="filter-pills">{['All', 'Products', 'Shipments'].map((item) => <button className={filter === item ? 'active' : ''} key={item} onClick={() => setFilter(item)}>{item}</button>)}</div>{!query ? <><SectionTitle title="Recent searches" action="Clear" /><div className="list-card">{['FC-TOM-2026-1042', 'Fresh Tomatoes', 'Chennai Fresh Mart', 'Green Valley Farm'].map((item) => <button className="simple-row" key={item} onClick={() => setQuery(item)}><History size={16} /><span>{item}</span><ArrowRight size={15} /></button>)}</div><SectionTitle title="Search suggestions" /><div className="suggestion-grid"><button onClick={() => go('scanner')}><QrCode /><span>Scan a batch</span></button><button onClick={() => go('notifications')}><AlertTriangle /><span>Open alerts</span></button></div></> : <><div className="results-label">{results.length} RESULTS FOR “{query.toUpperCase()}”</div>{results.length > 0 ? results.map(b => (
    <ProductCard
      key={b.id}
      product={b.product}
      id={b.id}
      status={b.status}
      image={b.image || tomatoImage}
      onClick={() => { onSelectBatch(b); go('batch-details'); }}
    />
  )) : <div className="safety-note"><Info /><span>No batches matched your search query. Try scanning or check batch list.</span></div>}</>}</main></div>
}
function Batches({ go, batches, onSelectBatch }: { go: (id: ScreenId) => void; batches: BatchItem[]; onSelectBatch: (b: BatchItem) => void }) {
  const [filter, setFilter] = useState('All')
  const filtered = useMemo(() => {
    if (filter === 'All') return batches
    return batches.filter(b => b.status.toLowerCase().includes(filter.toLowerCase()))
  }, [batches, filter])
  return <div className="screen with-nav"><Header title="Food batches" subtitle={`${batches.length} registered batches`} right={<IconButton icon={MoreHorizontal} label="More options" />} /><main className="screen-content"><button className="add-batch-banner" onClick={() => go('create-batch')}><span><PackagePlus size={20} /></span><div><strong>Register a new batch</strong><small>Add source, quantity, and delivery details</small></div><Plus size={19} /></button><label className="search-box"><Search size={18} /><input placeholder="Search product or batch ID" /><Filter size={18} /></label><div className="filter-pills scroll-pills">{['All', 'In Transit', 'Delivered', 'Delayed', 'Pending'].map((item) => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div><div className="list-meta"><span>Showing {filtered.length} batches</span><button>Last updated <ChevronDown size={13} /></button></div><div className="product-list">
    {filtered.map(b => (
      <ProductCard
        key={b.id}
        product={b.product}
        id={b.id}
        status={b.status}
        image={b.image || tomatoImage}
        onClick={() => { onSelectBatch(b); go('batch-details'); }}
      />
    ))}
  </div></main><BottomNav active="batches" go={go} /></div>
}
function CreateBatch({ go, onBatchCreated }: { go: (id: ScreenId) => void; onBatchCreated: (b: BatchItem) => void }) {
  const [step, setStep] = useState(1), [created, setCreated] = useState(false)
  const [prodName, setProdName] = useState('Organic Roma Tomatoes')
  const [qty, setQty] = useState('500')
  const [unit, setUnit] = useState('kg')
  const [source, setSource] = useState('Green Valley Farm')
  const [loc, setLoc] = useState('Krishnagiri, Tamil Nadu')
  const [dest, setDest] = useState('Chennai Fresh Mart')
  const [imagePreview, setImagePreview] = useState<string>('')
  const [newBatchId, setNewBatchId] = useState('')
  const [harvestDate, setHarvestDate] = useState('16 Feb 2026')
  const [deliveryDate, setDeliveryDate] = useState('Today · 5:00 PM')

  const samplePhotos = [
    { name: 'Fresh Tomatoes', url: 'https://images.unsplash.com/photo-1509963906410-fceef97f22f8?auto=format&fit=crop&w=900&q=82' },
    { name: 'Organic Bananas', url: 'https://images.unsplash.com/photo-1561136594-7f68413baa99?auto=format&fit=crop&w=900&q=82' },
    { name: 'Farm Milk', url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=82' },
    { name: 'Alphonso Mangoes', url: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=82' },
  ]

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImagePreview(reader.result)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  function handleCreate() {
    const genId = `FC-${prodName.slice(0, 3).toUpperCase()}-2026-${Math.floor(1000 + Math.random() * 9000)}`
    setNewBatchId(genId)
    const newBatch: BatchItem = {
      id: genId,
      product: prodName,
      category: 'Fresh Produce',
      quantity: Number(qty) || 250,
      unit: unit,
      supplier: source,
      location: loc,
      harvestDate: harvestDate,
      expiryDate: '02 Mar 2026',
      destination: dest,
      status: 'In Transit',
      temperature: 11.2,
      tempRange: '10–15°C',
      qualityStatus: 'Approved',
      inspector: 'Dr. Kavya Rao',
      eta: deliveryDate,
      carrier: 'SwiftLogistics (Driver: Priya S.)',
      image: imagePreview || tomatoImage
    }
    onBatchCreated(newBatch)
    setCreated(true)
  }

  if (created) return <div className="screen success-screen"><div className="success-mark"><Check size={36} /></div><div className="state-title">Batch created</div><p>{prodName} was registered successfully with batch ID <strong>{newBatchId}</strong>.</p><div className="success-summary"><Badge tone="success" icon={CheckCircle2}>Ready for dispatch</Badge><span>{qty} {unit} · {source}</span></div><Button full onClick={() => go('batches')}>View batch in list</Button><Button full variant="secondary" onClick={() => { setCreated(false); setStep(1); setImagePreview(''); }}>Add another batch</Button></div>
  return <div className="screen"><Header title="Create food batch" subtitle={`Step ${step} of 3`} back onBack={() => step > 1 ? setStep(step - 1) : go('batches')} /><div className="stepper">{[1, 2, 3].map((item) => <span key={item} className={item <= step ? 'complete' : ''} />)}</div><main className="screen-content form-stack">
    {step === 1 && <>
      <div className="form-section-title">Product details <small>Attach photo and enter food specification.</small></div>
      {imagePreview ? (
        <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src={imagePreview} alt="Product preview" style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ display: 'block', fontSize: '14px', color: '#0f172a' }}>Photo attached & verified</strong>
            <small style={{ color: '#059669', display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle2 size={13} /> Stored in batch record</small>
            <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
              <label style={{ fontSize: '12px', color: '#2563eb', fontWeight: 600, cursor: 'pointer' }}>
                Change photo
                <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
              </label>
              <button type="button" onClick={() => setImagePreview('')} style={{ fontSize: '12px', color: '#ef4444', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <label className="upload-control" style={{ cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
            <span><Camera size={22} /></span>
            <div><strong>Add product photo</strong><small>Take a photo or choose from device (JPG/PNG)</small></div>
            <Plus size={18} />
          </label>
          <div style={{ marginTop: '8px' }}>
            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Or select sample photo:</span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
              {samplePhotos.map(p => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => { setImagePreview(p.url); setProdName(p.name); }}
                  style={{ fontSize: '12px', padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', cursor: 'pointer' }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <label className="field"><span className="field-label">Product name *</span><span className="input-wrap"><input value={prodName} onChange={e => setProdName(e.target.value)} /></span></label>
      <SelectField label="Product category *" value="Fresh produce" />
      <div className="field-pair"><label className="field"><span className="field-label">Quantity *</span><span className="input-wrap"><input value={qty} onChange={e => setQty(e.target.value)} /></span></label><SelectField label="Unit *" value={unit} /></div>
    </>}
    {step === 2 && <>
      <div className="form-section-title">Source details <small>Record where this batch originated.</small></div>
      <label className="field"><span className="field-label">Farm or supplier *</span><span className="input-wrap"><Warehouse size={17} /><input value={source} onChange={e => setSource(e.target.value)} /></span></label>
      <label className="field"><span className="field-label">Source location *</span><span className="input-wrap"><MapPin size={17} /><input value={loc} onChange={e => setLoc(e.target.value)} /></span></label>
      <label className="field"><span className="field-label">Harvest date *</span><span className="input-wrap"><CalendarDays size={17} /><input value={harvestDate} onChange={e => setHarvestDate(e.target.value)} /></span></label>
      <div className="source-proof"><ShieldCheck size={20} /><div><strong>Source verification</strong><small>These details will appear in the public traceability record.</small></div></div>
    </>}
    {step === 3 && <>
      <div className="form-section-title">Delivery details <small>Plan the next step in the journey.</small></div>
      <label className="field"><span className="field-label">Destination *</span><span className="input-wrap"><MapPin size={17} /><input value={dest} onChange={e => setDest(e.target.value)} /></span></label>
      <label className="field"><span className="field-label">Expected delivery *</span><span className="input-wrap"><CalendarDays size={17} /><input value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} /></span></label>
      <SelectField label="Storage requirement" value="Cool, ventilated storage (10-15°C)" />
      <div className="review-card">
        <span>Batch ID</span><strong>Auto-generated upon save</strong>
        <span>Harvest date</span><strong>{harvestDate}</strong>
        <span>Expected delivery</span><strong>{deliveryDate}</strong>
        <span>Product photo</span><strong>{imagePreview ? 'Photo attached' : 'Default'}</strong>
        <span>Traceability QR</span><strong>Synthesized dynamically</strong>
      </div>
    </>}
  </main><div className="sticky-actions"><Button variant="secondary" onClick={() => step === 1 ? go('batches') : setStep(step - 1)}>Cancel</Button><Button onClick={() => step < 3 ? setStep(step + 1) : handleCreate()}>{step < 3 ? 'Continue' : 'Create batch'}</Button></div></div>
}
function BatchDetails({ go, batch }: { go: (id: ScreenId) => void; batch: BatchItem }) {
  const [tab, setTab] = useState('Overview')
  return <div className="screen"><div className="detail-cover"><img src={batch.image || tomatoImage} alt={`${batch.product} from ${batch.supplier}`} /><div className="cover-actions"><IconButton icon={ArrowLeft} label="Back" onClick={() => go('batches')} /><div><IconButton icon={Share2} label="Share batch" onClick={() => go('qr-share')} /><IconButton icon={MoreHorizontal} label="More" /></div></div><Badge tone={batch.status === 'Delivered' ? 'success' : batch.status === 'Delayed' ? 'danger' : 'info'}>{batch.status}</Badge></div><main className="detail-content"><div className="product-title-row"><div><div className="product-title">{batch.product}</div><span className="batch-id">{batch.id}</span></div><button className="mini-qr" onClick={() => go('qr-share')}><QrCode size={28} /></button></div><button className="quality-strip" onClick={() => go('quality-details')}><span><ShieldCheck size={18} /></span><div><strong>Quality: {batch.qualityStatus}</strong><small>Inspected by {batch.inspector} · {batch.temperature}°C</small></div><ChevronRight size={17} /></button><div className="tabbar">{['Overview', 'Activity', 'Quality'].map((item) => <button key={item} onClick={() => setTab(item)} className={tab === item ? 'active' : ''}>{item}</button>)}</div>
    {tab === 'Overview' && <><div className="key-grid"><div><span>Quantity</span><strong>{batch.quantity} {batch.unit}</strong></div><div><span>Harvest</span><strong>{batch.harvestDate}</strong></div><div><span>Source</span><strong>{batch.supplier}</strong></div><div><span>Destination</span><strong>{batch.destination}</strong></div></div><SectionTitle title="Shipment progress" action="Full tracking" onAction={() => go('tracking')} /><div className="mini-progress"><div className="mini-progress-top"><Badge tone={batch.status === 'Delivered' ? 'success' : 'info'}>{batch.status}</Badge><strong>{batch.status === 'Delivered' ? '100%' : '68%'}</strong></div><div className="bar"><span style={{ width: batch.status === 'Delivered' ? '100%' : '68%' }} /></div><div><span>{batch.location}</span><span>{batch.destination}</span></div></div><SectionTitle title="Actions" /><div className="action-list"><button onClick={() => go('tracking')}><Truck /><span><strong>Track shipment</strong><small>View checkpoints and ETA: {batch.eta}</small></span><ChevronRight /></button><button onClick={() => go('quality-details')}><ShieldCheck /><span><strong>View quality</strong><small>Recorded: {batch.temperature}°C (Limit: {batch.tempRange})</small></span><ChevronRight /></button><button onClick={() => go('journey')}><History /><span><strong>View traceability</strong><small>Verified farm-to-retailer history</small></span><ChevronRight /></button></div></>}
    {tab === 'Activity' && <TrackingTimeline batch={batch} />}{tab === 'Quality' && <QualitySnapshot go={go} batch={batch} />}
  </main></div>
}
function TrackingTimeline({ batch }: { batch?: BatchItem }) {
  const events = [
    { title: batch?.status === 'Delivered' ? 'Delivered & verified' : 'In transit', place: batch?.status === 'Delivered' ? batch.destination : 'Salem Distribution Checkpoint', time: 'Today', org: batch?.carrier || 'SwiftLogistics', done: batch?.status === 'Delivered' },
    { title: 'Dispatched from hub', place: batch ? `${batch.location} Transit Facility` : 'Green Valley Packing Centre', time: 'Today, 7:20 AM', org: batch?.supplier || 'Supplier Facility', done: true },
    { title: 'Harvested & batch registered', place: batch ? batch.location : 'Coimbatore, Tamil Nadu', time: batch ? batch.harvestDate : '14 Feb', org: batch?.supplier || 'Farm Origin', done: true },
  ]
  return <div className="timeline">{events.map((event, index) => <div className="timeline-item" key={event.title}><div className="timeline-marker">{event.done ? <Check size={12} /> : <Truck size={13} />}</div>{index < events.length - 1 && <span className="timeline-line" />}<div className="timeline-copy"><div><strong>{event.title}</strong><span>{event.time}</span></div><p><MapPin size={13} />{event.place}</p><small>Updated by {event.org}</small></div></div>)}</div>
}
function Tracking({ go, batch }: { go: (id: ScreenId) => void; batch: BatchItem }) {
  return <div className="screen with-nav"><Header title="Shipment tracking" subtitle={batch.id} back onBack={() => go('batch-details')} right={<IconButton icon={MoreHorizontal} label="More" />} /><main className="screen-content"><div className="tracking-summary"><div className="tracking-product"><img src={batch.image || tomatoImage} alt={batch.product} /><div><strong>{batch.product}</strong><span>{batch.id} · {batch.quantity} {batch.unit}</span></div><Badge tone={batch.status === 'Delivered' ? 'success' : 'info'}>{batch.status}</Badge></div><div className="tracking-route"><div><span className="location-icon"><Warehouse size={16} /></span><p><small>FROM</small><strong>{batch.supplier}</strong><span>{batch.location}</span></p></div><i /><div><span className="location-icon destination"><MapPin size={16} /></span><p><small>TO</small><strong>{batch.destination}</strong><span>Retail Dock</span></p></div></div><div className="eta"><Clock3 size={18} /><div><span>Estimated delivery</span><strong>{batch.eta}</strong></div><Badge tone={batch.status === 'Delivered' ? 'success' : 'info'}>{batch.status === 'Delivered' ? 'Completed' : 'On schedule'}</Badge></div></div><div className="recorded-note"><Info size={15} /><span>Locations are recorded checkpoints. Carrier: {batch.carrier}</span></div><div className="tracking-progress"><div><span>Shipment progress</span><strong>{batch.status === 'Delivered' ? '100%' : '68%'}</strong></div><div className="bar"><span style={{ width: batch.status === 'Delivered' ? '100%' : '68%' }} /></div><div className="stage-labels"><span>Created</span><span>Packed</span><span>Dispatched</span><span>Delivered</span></div></div><SectionTitle title="Shipment timeline" action="History" onAction={() => go('shipment-history')} /><TrackingTimeline batch={batch} /><Button full onClick={() => go('update-shipment')} icon={Activity}>Record new waypoint checkpoint</Button></main><BottomNav active="tracking" go={go} /></div>
}
function UpdateShipment({ go, batch, onAddCheckpoint }: { go: (id: ScreenId) => void; batch: BatchItem; onAddCheckpoint: (cp: CheckpointItem) => void }) {
  const [confirm, setConfirm] = useState(false), [success, setSuccess] = useState(false)
  const [locName, setLocName] = useState('Vellore Highway Checkpoint')
  const [notes, setNotes] = useState('Refrigeration unit operating normally at 8.2°C. No cargo tampering.')

  function handleSave() {
    onAddCheckpoint({
      id: `CP-${Date.now()}`,
      batchId: batch.id,
      shipmentId: `SHP-${batch.id.slice(-4)}`,
      title: 'Waypoint Checkpoint',
      location: locName,
      timestamp: 'Just now',
      temperature: 8.2,
      status: 'In Transit',
      notes: notes,
      updatedBy: 'Priya Sharma (Distributor)'
    })
    setConfirm(false)
    setSuccess(true)
  }

  if (success) return <div className="screen success-screen"><div className="success-mark"><Check /></div><div className="state-title">Checkpoint recorded</div><p>New checkpoint added to <strong>{batch.id}</strong> at <strong>{locName}</strong>.</p><Button full onClick={() => go('tracking')}>View updated tracking</Button></div>
  return <div className="screen"><Header title="Update shipment" subtitle={batch.id} back onBack={() => go('tracking')} /><main className="screen-content form-stack"><div className="current-status"><span><Truck size={20} /></span><div><small>ACTIVE CONSIGNMENT</small><strong>{batch.product} ({batch.id})</strong><p>Carrier: {batch.carrier}</p></div></div><div className="form-section-title">Record waypoint</div><SelectField label="Status *" value="In Transit - Checkpoint verified" /><label className="field"><span className="field-label">Waypoint location *</span><span className="input-wrap"><MapPin size={17} /><input value={locName} onChange={e => setLocName(e.target.value)} /></span></label><Field label="Date and time *" value="Today · Current time" icon={CalendarDays} /><label className="field"><span className="field-label">Inspector / Driver notes</span><textarea value={notes} onChange={e => setNotes(e.target.value)} /></label><div className="permission-note"><ShieldCheck size={16} />Verified by authorized carrier distributor.</div><Button full onClick={() => setConfirm(true)}>Save checkpoint</Button></main>{confirm && <Modal title="Confirm checkpoint entry?" copy="This will record an immutable waypoint in the public blockchain/database timeline." onClose={() => setConfirm(false)} onConfirm={handleSave} />}</div>
}
function Modal({ title, copy, onClose, onConfirm }: { title: string; copy: string; onClose: () => void; onConfirm: () => void }) {
  return <div className="modal-layer"><button className="modal-scrim" onClick={onClose} aria-label="Close dialog" /><div className="modal"><div className="modal-icon"><Truck /></div><div className="modal-title">{title}</div><p>{copy}</p><div className="modal-summary"><span>Action</span><strong>Record Waypoint</strong><span>Carrier</span><strong>SwiftLogistics</strong></div><Button full onClick={onConfirm}>Confirm update</Button><Button full variant="ghost" onClick={onClose}>Go back</Button></div></div>
}
function ShipmentHistory({ go }: { go: (id: ScreenId) => void }) {
  return <div className="screen"><Header title="Shipment history" subtitle="Complete audit trail" back onBack={() => go('tracking')} right={<IconButton icon={Filter} label="Filter" />} /><main className="screen-content"><div className="history-batch"><span>FC-TOM-2026-1042</span><Badge tone="info">7 events</Badge></div><div className="filter-pills"><button className="active">All events</button><button>Status changes</button><button>Checkpoints</button></div><div className="date-divider">TODAY · 16 FEB</div><TrackingTimeline /><div className="date-divider">14 FEB</div><div className="audit-card"><History size={18} /><div><strong>Pending Dispatch → In Transit</strong><span>Green Valley Packing Centre</span><small>7:20 AM · Updated by Priya S.</small></div></div></main></div>
}
function QualityDashboard({ go, batches, onSelectBatch }: { go: (id: ScreenId) => void; batches: BatchItem[]; onSelectBatch: (b: BatchItem) => void }) {
  const approved = batches.filter(b => b.qualityStatus === 'Approved').length
  const needsInspection = batches.filter(b => b.qualityStatus === 'Needs Inspection').length
  const rejected = batches.filter(b => b.qualityStatus === 'Rejected').length
  const attentionList = batches.filter(b => b.qualityStatus !== 'Approved' || b.temperature > 10)

  return <div className="screen with-nav"><div className="quality-header"><Header title="Quality control" subtitle="Live Cold-Chain & Safety Telemetry" right={<IconButton icon={Bell} label="Alerts" badge onClick={() => go('notifications')} />} /><div className="quality-score"><div><span>Inspection completion</span><strong>{Math.round((approved / Math.max(1, batches.length)) * 100)}%</strong><small>{approved} of {batches.length} active batches certified</small></div><div className="score-ring">{Math.round((approved / Math.max(1, batches.length)) * 100)}</div></div></div><main className="screen-content"><div className="quality-stats"><div><span className="good"><CheckCircle2 /></span><strong>{String(approved).padStart(2, '0')}</strong><small>Approved</small></div><div><span className="warn"><Clock3 /></span><strong>{String(needsInspection).padStart(2, '0')}</strong><small>Need inspection</small></div><div><span className="bad"><XCircle /></span><strong>{String(rejected).padStart(2, '0')}</strong><small>Rejected</small></div></div><Button full onClick={() => go('inspection')} icon={ShieldCheck}>Start quality inspection</Button><SectionTitle title="Critical quality alerts" action="View all" onAction={() => go('notifications')} /><AlertCard onClick={() => go('alert-details')} /><SectionTitle title="Requires attention" action={`${attentionList.length} batches`} /><div className="attention-list">{attentionList.map(b => (
    <button key={b.id} onClick={() => { onSelectBatch(b); go('quality-details'); }}><span className="attention-icon"><Thermometer /></span><div><strong>{b.product}</strong><span>{b.id}</span><small>Status: {b.qualityStatus} · Temp: {b.temperature}°C</small></div><Badge tone={b.qualityStatus === 'Rejected' ? 'danger' : 'warning'}>{b.qualityStatus}</Badge></button>
  ))}</div><SectionTitle title="Recent inspections" action="History" onAction={() => go('quality-history')} />{batches.slice(0, 2).map(b => (
    <button className="inspection-card" key={b.id} onClick={() => { onSelectBatch(b); go('quality-details'); }}><span className="inspection-check"><Check /></span><div><strong>{b.product} ({b.id})</strong><span>{b.temperature}°C · {b.supplier}</span><small>Inspector: {b.inspector}</small></div><Badge tone={b.qualityStatus === 'Approved' ? 'success' : 'warning'}>{b.qualityStatus}</Badge></button>
  ))}</main><BottomNav active="quality" go={go} /></div>
}
function InspectionForm({ go, batches, activeBatch, onUpdateQuality }: { go: (id: ScreenId) => void; batches: BatchItem[]; activeBatch: BatchItem; onUpdateQuality: (batchId: string, result: 'Approved' | 'Needs Inspection' | 'Rejected', temp: number, notes: string) => void }) {
  const [selectedBatchId, setSelectedBatchId] = useState(activeBatch?.id || batches[0]?.id)
  const current = batches.find(b => b.id === selectedBatchId) || activeBatch || batches[0]
  const [result, setResult] = useState<'Approved' | 'Needs Inspection' | 'Rejected'>(current?.qualityStatus === 'Needs Inspection' ? 'Needs Inspection' : 'Approved')
  const [tempVal, setTempVal] = useState(String(current?.temperature ?? 8.0))
  const [notes, setNotes] = useState('Firm texture, packaging intact, cold chain maintained.')
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit() {
    onUpdateQuality(selectedBatchId, result, parseFloat(tempVal) || 8.0, notes)
    setSubmitted(true)
  }

  if (submitted) return <div className="screen success-screen"><div className="success-mark"><ShieldCheck /></div><div className="state-title">Inspection recorded</div><p>The measured values and observations were saved for <strong>{current.product} ({current.id})</strong> as <Badge tone={result === 'Approved' ? 'success' : result === 'Rejected' ? 'danger' : 'warning'}>{result}</Badge>.</p><div className="safety-note"><Info /><span>Status updated across Supplier, Distributor, Retailer, and Admin dashboards.</span></div><Button full onClick={() => go('quality-details')}>View quality details</Button><Button full variant="secondary" onClick={() => go('quality')}>Back to quality dashboard</Button></div>
  return <div className="screen"><Header title="Quality inspection" subtitle="New inspection record" back onBack={() => go('quality')} /><main className="screen-content form-stack"><div className="form-section-title">Batch information <small>Choose the consignment being inspected.</small></div>
    <label className="field"><span className="field-label">Select batch *</span><select style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }} value={selectedBatchId} onChange={e => { setSelectedBatchId(e.target.value); const found = batches.find(b => b.id === e.target.value); if (found) setTempVal(String(found.temperature)); }}>
      {batches.map(b => <option key={b.id} value={b.id}>{b.product} · {b.id} ({b.status})</option>)}
    </select></label>
    <div className="selected-batch"><img src={current.image || tomatoImage} alt={current.product} /><div><strong>{current.product}</strong><span>{current.quantity} {current.unit} · {current.supplier}</span></div><CheckCircle2 size={18} /></div>
    <div className="form-section-title">Measured information <small>Record observed values accurately.</small></div>
    <div className="field-pair"><label className="field"><span className="field-label">Temperature (°C) *</span><span className="input-wrap"><input type="number" step="0.1" value={tempVal} onChange={e => setTempVal(e.target.value)} /></span></label><Field label="Permitted range" value={current.tempRange} /></div>
    <Field label="Inspection date & time *" value="Today · Current time" icon={CalendarDays} />
    <Field label="Best-before date" value={current.expiryDate} icon={CalendarDays} />
    <div className="form-section-title">Inspector observations <small>Subjective observations are labeled separately.</small></div>
    <SelectField label="Storage condition *" value="Cool and ventilated - Cold chain certified" />
    <SelectField label="Packaging condition *" value="Intact — seals verified, no tampering" />
    <label className="field"><span className="field-label">Freshness & safety remarks *</span><textarea value={notes} onChange={e => setNotes(e.target.value)} /></label>
    <div className="form-section-title">Inspection result</div>
    <div className="result-picker">{['Approved', 'Needs Inspection', 'Rejected'].map((item) => <button className={result === item ? 'active' : ''} onClick={() => setResult(item as any)} key={item}>{item === 'Approved' ? <CheckCircle2 /> : item === 'Rejected' ? <XCircle /> : <Clock3 />}<span>{item}</span></button>)}</div>
    <div className="safety-note"><Info /><span>Result immediately updates blockchain/traceability logs and downstream retailer notifications.</span></div>
    <Button full onClick={handleSubmit}>Submit certified inspection</Button>
  </main></div>
}
function QualitySnapshot({ go, batch }: { go: (id: ScreenId) => void; batch?: BatchItem }) {
  const temp = batch ? batch.temperature : 8.0
  const range = batch ? batch.tempRange : '6–10°C'
  const status = batch ? batch.qualityStatus : 'Approved'
  return <div className="quality-snapshot"><div className="snapshot-temp"><Thermometer /><div><small>LATEST RECORDED</small><strong>{temp}°C</strong><span>Permitted range: {range}</span></div></div><div className="snapshot-grid"><div><span>Result</span><Badge tone={status === 'Approved' ? 'success' : 'warning'}>{status}</Badge></div><div><span>Expiry</span><strong>{batch?.expiryDate || '20 Feb 2026'}</strong></div><div><span>Inspector</span><strong>{batch?.inspector || 'Dr. Kavya Rao'}</strong></div><div><span>Storage</span><strong>Certified Cold Chain</strong></div></div><Button full variant="secondary" onClick={() => go('quality-history')}>View inspection history</Button></div>
}
function QualityDetails({ go, batch }: { go: (id: ScreenId) => void; batch?: BatchItem }) {
  const b = batch || { id: 'FC-TOM-2026-1042', product: 'Fresh Tomatoes', temperature: 8.0, tempRange: '6–10°C', qualityStatus: 'Approved', inspector: 'Dr. Kavya Rao', expiryDate: '20 Feb 2026' }
  return <div className="screen"><Header title="Quality details" subtitle={b.id} back onBack={() => go('quality')} right={<Badge tone={b.qualityStatus === 'Approved' ? 'success' : 'warning'} icon={CheckCircle2}>{b.qualityStatus}</Badge>} /><main className="screen-content"><div className="quality-hero-card"><div className="temperature-main"><span><Thermometer /></span><div><small>LATEST RECORDED TEMPERATURE</small><strong>{b.temperature}°C</strong><p>Recorded at transit waypoint</p></div></div><div className="range-track"><span /><div><small>0°C</small><small>Permitted: {b.tempRange}</small><small>16°C</small></div></div><button onClick={() => go('temperature')}>View temperature history <ChevronRight /></button></div><div className="safety-note"><Info /><span>Status reflects the latest recorded inspection. It is not an independent certification of food safety.</span></div><SectionTitle title="Latest inspection" action="Full history" onAction={() => go('quality-history')} /><div className="detail-list"><div><span>Inspection date</span><strong>Today</strong></div><div><span>Inspector</span><strong>{b.inspector}</strong></div><div><span>Best-before</span><strong>{b.expiryDate}</strong></div><div><span>Storage condition</span><strong>Cool and ventilated</strong></div><div><span>Packaging</span><strong>Intact — verified</strong></div></div><SectionTitle title="Inspector remarks" /><blockquote>“Observed values verified against commodity safe limits. Packaging seals verified.”<small>Inspector: {b.inspector}</small></blockquote><Button full onClick={() => go('inspection')} icon={Plus}>Record new inspection</Button></main></div>
}
function QualityHistory({ go }: { go: (id: ScreenId) => void }) {
  return <div className="screen"><Header title="Quality history" subtitle="3 inspection records" back onBack={() => go('quality-details')} right={<IconButton icon={Filter} label="Filter" />} /><main className="screen-content"><SelectField label="Selected batch" value="FC-TOM-2026-1042 · Fresh Tomatoes" /><div className="filter-pills"><button className="active">All dates</button><button>7 days</button><button>30 days</button></div><div className="inspection-timeline">{[
    ['16 Feb 2026', '8°C', 'Approved', 'Dr. Kavya Rao', 'Firm texture, packaging intact.'], ['15 Feb 2026', '7.6°C', 'Approved', 'Arun Iyer', 'No visible quality concerns.'], ['14 Feb 2026', '8.4°C', 'Needs Inspection', 'Meera Shah', 'Recheck after packing.'],
  ].map(([date, temp, status, person, note], index) => <div className="inspection-history-card" key={date}><div className={`history-status ${index === 2 ? 'warning' : ''}`}>{index === 2 ? <Clock3 /> : <Check />}</div><div><div><strong>{date}</strong><Badge tone={index === 2 ? 'warning' : 'success'}>{status}</Badge></div><span><Thermometer size={14} /> {temp} · {person}</span><p>{note}</p>{index === 0 && <button><Camera size={14} /> 2 evidence images</button>}</div></div>)}</div></main></div>
}
function Temperature({ go, batch, onLogTemperature }: { go: (id: ScreenId) => void; batch: BatchItem; onLogTemperature?: (bId: string, temp: number) => void }) {
  const [logged, setLogged] = useState(false)
  const [newTemp, setNewTemp] = useState(String(batch.temperature))
  const values = [35, 42, 39, 55, 48, 46, 50, 52, 44, 47, 49, 46]

  function handleSaveReading() {
    if (onLogTemperature) {
      onLogTemperature(batch.id, parseFloat(newTemp) || batch.temperature)
    }
    setLogged(true)
    setTimeout(() => setLogged(false), 3000)
  }

  return <div className="screen"><Header title="Temperature" subtitle={`${batch.product} · ${batch.id}`} back onBack={() => go('quality-details')} /><main className="screen-content"><div className="temperature-card"><div className="temperature-top"><div><small>LATEST RECORDED</small><strong>{batch.temperature.toFixed(1)}<sup>°C</sup></strong><span><CheckCircle2 /> Range: {batch.tempRange}</span></div><Thermometer /></div><div className="temperature-meta"><span><small>PERMITTED RANGE</small><strong>{batch.tempRange}</strong></span><span><small>CARRIER</small><strong>{batch.carrier || 'SwiftLogistics'}</strong></span></div></div><div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', marginBottom: '14px' }}><div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', marginBottom: '8px' }}>Log new sensor / probe temperature</div><div style={{ display: 'flex', gap: '8px' }}><input type="number" step="0.1" value={newTemp} onChange={e => setNewTemp(e.target.value)} style={{ flex: 1, padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }} placeholder="e.g. 7.5" /><Button onClick={handleSaveReading}>Save</Button></div>{logged && <span style={{ color: '#059669', fontSize: '12px', marginTop: '6px', display: 'block' }}>✓ Recorded reading for {batch.id}</span>}</div><div className="demo-data-note"><Info /><span>Telemetry synchronized from mobile cold-chain IoT tracker.</span></div><SectionTitle title="Recent readings" action="Last 12 hours" /><div className="chart-card"><div className="chart-threshold"><span>Threshold: {batch.tempRange}</span></div><div className="line-chart">{values.map((value, index) => <i key={index} style={{ height: `${value}%` }} className={index === 3 ? 'alert-bar' : ''} />)}</div><div className="chart-axis"><span>12 AM</span><span>6 AM</span><span>12 PM</span></div></div><div className="legend-row"><span><i className="manual-dot" />Manual entry</span><span><i className="sensor-dot" />Sensor reading</span></div><SectionTitle title="Reading history" action="View all" /><div className="reading-list">{[['Just now', `${batch.temperature}°C`, 'Manual', 'Inspector'], ['8:30 AM', '8.3°C', 'Sensor', 'ColdBox T-08'], ['6:30 AM', '10.4°C', 'Sensor', 'ColdBox T-08']].map((row, index) => <div key={row[0] + index}><span className={index === 2 ? 'reading-danger' : ''}><Thermometer size={16} /></span><p><strong>{row[1]}</strong><small>{row[0]} · {row[3]}</small></p><Badge tone={index === 2 ? 'danger' : 'neutral'}>{row[2]}</Badge></div>)}</div></main></div>
}
function Expiry({ go, batches, onSelectBatch }: { go: (id: ScreenId) => void; batches: BatchItem[]; onSelectBatch: (b: BatchItem) => void }) {
  const [filter, setFilter] = useState('All')
  return <div className="screen"><Header title="Expiry management" subtitle={`${batches.length} registered batches`} back onBack={() => go('quality')} right={<IconButton icon={Filter} label="Filter" />} /><main className="screen-content"><div className="filter-pills"><button className={filter === 'All' ? 'active' : ''} onClick={() => setFilter('All')}>All {batches.length}</button><button className={filter === 'Needs Review' ? 'active' : ''} onClick={() => setFilter('Needs Review')}>Needs review</button></div><div className="safety-note"><Info /><span>Best-before dates are synchronized with harvest logs and cold storage history.</span></div><div className="expiry-list">{batches.map(b => (
    <button className="expiry-card" key={b.id} onClick={() => { onSelectBatch(b); go('batch-details'); }}><div className={`expiry-days ${b.qualityStatus === 'Rejected' ? 'danger' : b.qualityStatus === 'Needs Inspection' ? 'warning' : 'success'}`}><strong>{b.expiryDate.split(' ')[0]}</strong><small>{b.expiryDate.split(' ')[1] || 'Feb'}</small></div><div><strong>{b.product}</strong><span>{b.id}</span><small>Best-before · {b.expiryDate}</small><Badge tone={b.qualityStatus === 'Approved' ? 'success' : 'warning'}>{b.qualityStatus}</Badge></div><ChevronRight /></button>
  ))}</div></main></div>
}
function Scanner({ go, batches, onSelectBatch }: { go: (id: ScreenId) => void; batches: BatchItem[]; onSelectBatch: (b: BatchItem) => void }) {
  const [manual, setManual] = useState(false)
  const [typedId, setTypedId] = useState(batches[0]?.id || 'FC-TOM-2026-1042')

  function handleFind() {
    const found = batches.find(b => b.id.toLowerCase() === typedId.trim().toLowerCase()) || batches[0]
    onSelectBatch(found)
    go('scan-result')
  }

  function handleSimulate() {
    const sample = batches[0] || INITIAL_BATCHES[0]
    onSelectBatch(sample)
    go('scan-result')
  }

  return <div className="scanner-screen"><div className="scanner-top"><IconButton icon={X} label="Close scanner" onClick={() => go('home')} /><span>Scan traceability QR</span><IconButton icon={HelpCircle} label="Help" /></div><div className="camera-noise" /><div className="scan-frame"><i /><i /><i /><i /><div className="scan-line" /></div><div className="scanner-instruction"><strong>Align the QR code within the frame</strong><span>Scanning will begin automatically</span></div><div className="scanner-actions"><button><Flashlight /><span>Flash</span></button><button onClick={() => setManual(true)}><QrCode /><span>Enter ID</span></button></div><button className="simulate-scan" onClick={handleSimulate}><ScanLine size={17} /> Simulate successful scan</button>{manual && <div className="manual-entry"><button className="modal-scrim" onClick={() => setManual(false)} /><div className="manual-sheet"><div className="sheet-handle" /><div className="modal-title">Enter batch ID</div><p>Use the ID printed beneath the FoodConnect QR code.</p><label className="field"><span className="field-label">Batch ID</span><span className="input-wrap"><input value={typedId} onChange={e => setTypedId(e.target.value)} /></span></label><div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>{batches.map(b => <button key={b.id} type="button" onClick={() => setTypedId(b.id)} style={{ fontSize: '11px', padding: '4px 8px', borderRadius: '6px', background: '#f1f5f9', border: '1px solid #cbd5e1' }}>{b.id}</button>)}</div><Button full onClick={handleFind}>Find batch</Button></div></div>}</div>
}
function QrShare({ go, batch }: { go: (id: ScreenId) => void; batch: BatchItem }) {
  const [copied, setCopied] = useState(false)
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`https://foodconnect.app/track/${batch.id}`)}`

  function handleDownload() {
    const a = document.createElement('a')
    a.href = qrUrl
    a.download = `${batch.id}_QRCode.png`
    a.target = '_blank'
    a.click()
  }

  return <div className="screen qr-share-screen"><Header title="Batch QR code" back onBack={() => go('batch-details')} right={<IconButton icon={Share2} label="Share" />} /><main className="screen-content"><div className="print-card"><Brand /><div className="print-title">{batch.product}</div><span className="batch-id">{batch.id}</span><div style={{ background: '#fff', padding: '12px', borderRadius: '12px', display: 'flex', justifyContent: 'center', margin: '14px 0', border: '1px solid #e2e8f0' }}><img src={qrUrl} alt={`QR Code for ${batch.id}`} style={{ width: '160px', height: '160px', objectFit: 'contain' }} /></div><div className="qr-caption">Scan with mobile camera for verified provenance</div><div className="print-route"><span>{batch.supplier}</span><ArrowRight /><span>{batch.destination}</span></div><small>From Source to Safety · Certified FoodConnect</small></div><div className="qr-actions"><Button full onClick={() => { navigator.clipboard?.writeText(batch.id); setCopied(true); setTimeout(() => setCopied(false), 2000); }} icon={Copy}>{copied ? 'Batch ID copied!' : 'Copy batch ID'}</Button><Button full variant="secondary" onClick={handleDownload} icon={Download}>Download printable QR matrix</Button><Button full variant="ghost" onClick={() => go('journey')} icon={Share2}>Preview consumer journey</Button></div><div className="demo-data-note"><Info /><span>Encodes certified GS1 Digital Link resolver: https://foodconnect.app/track/{batch.id}</span></div></main></div>
}
function ScanResult({ go, batch }: { go: (id: ScreenId) => void; batch: BatchItem }) {
  return <div className="screen"><Header title="Verified product" subtitle="Public traceability summary" back onBack={() => go('scanner')} right={<Badge tone="success" icon={ShieldCheck}>Verified</Badge>} /><main className="screen-content"><div className="result-hero"><img src={batch.image || tomatoImage} alt={batch.product} /><div className="result-overlay"><div><strong>{batch.product}</strong><span>{batch.id}</span></div><Badge tone={batch.status === 'Delivered' ? 'success' : 'info'}>{batch.status}</Badge></div></div><div className="public-note"><ShieldCheck /><div><strong>Privacy-protected certified record</strong><span>Displaying verified supply chain milestones and cold-chain compliance.</span></div></div><div className="trace-summary"><div><span>Source farm</span><strong>{batch.supplier}</strong><small>{batch.location}</small></div><ArrowRight /><div><span>Destination</span><strong>{batch.destination}</strong><small>Retail Partner</small></div></div><div className="scan-facts"><div><Truck /><span><small>SHIPMENT STATUS</small><strong>{batch.status}</strong></span></div><div><ShieldCheck /><span><small>LATEST INSPECTION</small><strong>{batch.qualityStatus} ({batch.temperature}°C)</strong></span></div><div><Clock3 /><span><small>ESTIMATED ARRIVAL</small><strong>{batch.eta}</strong></span></div></div><Button full onClick={() => go('journey')} icon={History}>View complete farm-to-shelf journey</Button><Button full variant="secondary" onClick={() => go('quality-details')} icon={ShieldCheck}>View cold chain audit</Button><Button full variant="ghost" onClick={() => go('batch-details')}>View consignment specifications</Button></main></div>
}
function Journey({ go, batch }: { go: (id: ScreenId) => void; batch: BatchItem }) {
  const steps = [
    { stage: 'ORIGIN FARM', title: batch.supplier, place: batch.location, time: `${batch.harvestDate} · Harvest recorded`, detail: `${batch.quantity} ${batch.unit} harvested and batch registered.`, icon: Leaf, quality: 'Source authenticated' },
    { stage: 'DISPATCH HUB', title: `${batch.supplier} Packing Facility`, place: batch.location, time: 'Dispatched via carrier', detail: `Assigned carrier: ${batch.carrier}. Cold storage verified.`, icon: Box, quality: `Quality: ${batch.qualityStatus} · ${batch.temperature}°C` },
    { stage: 'IN-TRANSIT WAYPOINT', title: 'Salem Regional Distribution Checkpoint', place: 'Salem, Tamil Nadu', time: 'En route to retail dock', detail: 'Highway checkpoint logged. Temperature probe verified within limits.', icon: Warehouse, quality: `Thermal bounds: ${batch.tempRange}` },
    { stage: 'RETAIL STORE', title: batch.destination, place: 'Chennai, Tamil Nadu', time: batch.status === 'Delivered' ? 'Delivered & Received' : `ETA: ${batch.eta}`, detail: batch.status === 'Delivered' ? 'Physical delivery inspected and accepted into retail inventory.' : 'Awaiting scheduled arrival.', icon: MapPin, quality: batch.status === 'Delivered' ? 'Verified in store' : 'Verification pending' },
  ]
  return <div className="screen"><div className="journey-header"><div className="cover-actions"><IconButton icon={ArrowLeft} label="Back" onClick={() => go('scan-result')} /><IconButton icon={Share2} label="Share" onClick={() => go('qr-share')} /></div><div className="eyebrow">PRODUCT TRACEABILITY</div><div className="journey-title">From the farm,<br />with verified integrity.</div><div className="journey-product"><img src={batch.image || tomatoImage} alt={batch.product} /><div><strong>{batch.product}</strong><span>{batch.id}</span></div><Badge tone={batch.status === 'Delivered' ? 'success' : 'info'}>{batch.status}</Badge></div></div><main className="screen-content journey-content"><div className="journey-intro"><strong>4 certified milestones</strong><span>Immutable supply chain record linking farm to retail shelf.</span></div><div className="journey-map">{steps.map(({ stage, title, place, time, detail, icon: Icon, quality }, index) => <div className={`journey-step ${index === 3 && batch.status !== 'Delivered' ? 'pending' : ''}`} key={stage}><div className="journey-rail"><span><Icon size={18} /></span>{index < 3 && <i />}</div><div className="journey-card"><div className="journey-stage">{stage}<span>{time}</span></div><strong>{title}</strong><span className="journey-place"><MapPin size={13} />{place}</span><p>{detail}</p><div className="quality-event"><ShieldCheck size={14} />{quality}</div></div></div>)}</div><div className="journey-disclaimer"><Info /><span>Verified via FoodConnect mobile logistics telemetry and digital waypoint inspection.</span></div><Button full onClick={() => go('qr-share')} icon={Share2}>Share batch QR code</Button></main></div>
}
function Notifications({ go }: { go: (id: ScreenId) => void }) {
  const [filter, setFilter] = useState('All')
  const notifications = [
    { title: 'Temperature threshold exceeded', copy: 'Farm Fresh Milk · FC-MIL-2026-0981', time: '12 min ago', tone: 'danger', icon: Thermometer },
    { title: 'Inspection requested', copy: 'Organic Spinach · Due today', time: '42 min ago', tone: 'warning', icon: ShieldCheck },
    { title: 'Shipment reached Salem', copy: 'Fresh Tomatoes · FC-TOM-2026-1042', time: '2 hr ago', tone: 'info', icon: Truck },
    { title: 'Batch delivered successfully', copy: 'Alphonso Mangoes · FC-MAN-2026-0994', time: 'Yesterday', tone: 'success', icon: PackageCheck },
  ]
  return <div className="screen"><Header title="Notifications" subtitle="3 unread updates" back onBack={() => go('home')} right={<button className="text-button">Mark all read</button>} /><main className="screen-content"><div className="filter-pills scroll-pills">{['All', 'Shipment', 'Quality', 'Expiry'].map((item) => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div><div className="date-divider">TODAY</div><div className="notification-list">{notifications.map(({ title, copy, time, tone, icon: Icon }, index) => <button key={title} className={index < 3 ? 'unread' : ''} onClick={() => index === 0 ? go('alert-details') : undefined}><span className={`notification-icon ${tone}`}><Icon /></span><span><strong>{title}</strong><p>{copy}</p><small>{time}</small></span>{index < 3 && <i />}</button>)}</div></main></div>
}
function AlertDetails({ go }: { go: (id: ScreenId) => void }) {
  const [resolved, setResolved] = useState(false)
  return <div className="screen"><Header title="Alert details" back onBack={() => go('notifications')} right={<IconButton icon={MoreHorizontal} label="More" />} /><main className="screen-content"><div className="alert-detail-head"><span><Thermometer /></span><Badge tone={resolved ? 'success' : 'danger'}>{resolved ? 'Resolved' : 'Critical'}</Badge><div>Temperature threshold exceeded</div><p>Detected today at 10:18 AM</p></div><div className="alert-reason"><AlertTriangle /><div><strong>Why this alert appeared</strong><p>A recorded temperature of <b>7.2°C</b> exceeded the configured maximum of <b>4°C</b> for this batch.</p></div></div><SectionTitle title="Related batch" /><button className="related-batch" onClick={() => go('batch-details')}><div><strong>Farm Fresh Milk</strong><span>FC-MIL-2026-0981</span></div><Badge tone="warning">Needs review</Badge><ChevronRight /></button><SectionTitle title="Recorded evidence" /><div className="detail-list"><div><span>Recorded value</span><strong className="danger-text">7.2°C</strong></div><div><span>Configured range</span><strong>1–4°C</strong></div><div><span>Reading source</span><strong>ColdBox T-12 sensor</strong></div><div><span>Checkpoint</span><strong>Chennai Distribution Hub</strong></div></div><SectionTitle title="Recommended next action" /><div className="recommendation"><ShieldCheck /><div><strong>Hold and inspect this batch</strong><p>Review storage conditions and perform a quality inspection before further distribution.</p></div></div><div className="assigned-row"><span>Assigned to</span><div className="mini-avatar">KR</div><strong>Dr. Kavya Rao</strong></div>{!resolved ? <><Button full onClick={() => go('inspection')} icon={ShieldCheck}>Start inspection</Button><Button full variant="secondary" onClick={() => setResolved(true)}>Mark alert as resolved</Button></> : <div className="resolved-note"><CheckCircle2 />Alert marked resolved. The batch quality status remains unchanged until inspected.</div>}</main></div>
}
function AdminDashboard({ go, batches }: { go: (id: ScreenId) => void; batches: BatchItem[] }) {
  const inTransit = batches.filter(b => b.status === 'In Transit' || b.status === 'Delayed').length
  const pendingInsp = batches.filter(b => b.qualityStatus === 'Needs Inspection').length
  const alerts = batches.filter(b => b.qualityStatus === 'Rejected' || b.temperature > 10).length

  return <div className="screen with-nav"><div className="admin-header"><div className="hero-top"><Brand light /><div className="hero-actions"><IconButton icon={Bell} label="Notifications" badge onClick={() => go('notifications')} /><button className="avatar">AM</button></div></div><div className="eyebrow">ADMIN WORKSPACE</div><div className="greeting">Operations overview</div><p>Monitor users, shipments, and quality across FoodConnect.</p></div><main className="screen-content admin-content"><div className="admin-stats"><div><Users /><strong>128</strong><span>Registered users</span><small>+8 this month</small></div><div><Box /><strong>{String(batches.length).padStart(2, '0')}</strong><span>Active batches</span><small>{inTransit} in transit</small></div><div><ShieldCheck /><strong>{String(pendingInsp).padStart(2, '0')}</strong><span>Pending inspections</span><small>High priority</small></div><div><AlertTriangle /><strong>{String(alerts).padStart(2, '0')}</strong><span>Critical alerts</span><small>Needs action</small></div></div><SectionTitle title="Manage platform" /><div className="admin-links"><button onClick={() => go('users')}><span><UserCog /></span><div><strong>User management</strong><small>Accounts, roles, and access</small></div><ChevronRight /></button><button onClick={() => go('batches')}><span><Box /></span><div><strong>Batch operations</strong><small>{batches.length} active food batches</small></div><ChevronRight /></button><button onClick={() => go('tracking')}><span><Truck /></span><div><strong>Shipment monitoring</strong><small>{inTransit} ongoing shipments</small></div><ChevronRight /></button><button onClick={() => go('reports')}><span><FileBarChart /></span><div><strong>Quality reports</strong><small>Performance and alerts</small></div><ChevronRight /></button></div><SectionTitle title="Recent platform activity" action="View all" /><div className="activity-list"><div><span className="activity-dot" /><p><strong>New supplier account approved</strong><small>Green Valley Farm · 18 min ago</small></p></div><div><span className="activity-dot amber" /><p><strong>Quality alert escalated</strong><small>{batches[0]?.id || 'FC-MIL-2026-0981'} · Just now</small></p></div></div></main><BottomNav active="admin" go={go} role="admin" /></div>
}
function UsersScreen({ go }: { go: (id: ScreenId) => void }) {
  const [modal, setModal] = useState(false)
  return <div className="screen"><Header title="User management" subtitle="128 registered users" back onBack={() => go('admin')} right={<IconButton icon={Plus} label="Add user" />} /><main className="screen-content"><label className="search-box"><Search /><input placeholder="Search name, role, or email" /><Filter /></label><div className="filter-pills"><button className="active">All users</button><button>Suppliers</button><button>Inspectors</button></div><div className="list-meta"><span>128 users</span><button>Active first <ChevronDown /></button></div><div className="user-list">{[
    ['PS', 'Priya Sharma', 'Distributor', 'priya@southernroute.in', 'Active'], ['KR', 'Dr. Kavya Rao', 'Quality Inspector', 'kavya@foodsafe.in', 'Active'], ['RM', 'Ravi Menon', 'Retailer', 'ravi@chennaifresh.in', 'Active'], ['AS', 'Anita Singh', 'Supplier', 'anita@hillfarms.in', 'Inactive'],
  ].map(([initials, name, role, email, status]) => <button key={email} onClick={() => setModal(true)}><span className="user-avatar">{initials}</span><span><strong>{name}</strong><small>{role}</small><p>{email}</p></span><Badge tone={status === 'Active' ? 'success' : 'neutral'}>{status}</Badge><ChevronRight /></button>)}</div></main>{modal && <div className="modal-layer"><button className="modal-scrim" onClick={() => setModal(false)} /><div className="manual-sheet user-sheet"><div className="sheet-handle" /><div className="user-profile-head"><span className="user-avatar large">PS</span><div><strong>Priya Sharma</strong><span>Distributor · Active</span></div><IconButton icon={X} label="Close" onClick={() => setModal(false)} /></div><Field label="Full name" value="Priya Sharma" /><SelectField label="Role" value="Distributor" /><Field label="Email" value="priya@southernroute.in" /><Button full>Save changes</Button><Button full variant="danger">Deactivate account</Button></div></div>}</div>
}
function Reports({ go, batches }: { go: (id: ScreenId) => void; batches: BatchItem[] }) {
  const [range, setRange] = useState('30 days')
  const delivered = batches.filter(b => b.status === 'Delivered').length
  const delayed = batches.filter(b => b.status === 'Delayed').length
  const approved = batches.filter(b => b.qualityStatus === 'Approved').length
  const needsInsp = batches.filter(b => b.qualityStatus === 'Needs Inspection').length
  const rejected = batches.filter(b => b.qualityStatus === 'Rejected').length
  const onTimePct = Math.round((delivered / Math.max(1, delivered + delayed)) * 100) || 94

  return <div className="screen"><Header title="Reports & analytics" subtitle="Operational performance" back onBack={() => go('admin')} right={<IconButton icon={Download} label="Export report" />} /><main className="screen-content"><div className="date-range"><div><CalendarDays /><span><small>DATE RANGE</small><strong>18 Jan – 16 Feb 2026</strong></span></div><button onClick={() => setRange(range === '30 days' ? '7 days' : '30 days')}>{range}<ChevronDown /></button></div><div className="report-summary"><div><span>On-time delivery</span><strong>{onTimePct}%</strong><small className="positive">↑ 3.1% vs previous</small></div><div><span>Delayed shipments</span><strong>{String(delayed).padStart(2, '0')}</strong><small className="negative">Needs resolution</small></div></div><SectionTitle title="Delivery performance" action="Details" /><div className="report-chart"><div className="chart-head"><div><strong>{onTimePct}%</strong><span>delivered on schedule</span></div><div className="chart-legend"><span><i />On time</span><span><i />Delayed</span></div></div><div className="bar-chart">{[68, 78, 73, 88, 82, 92, onTimePct].map((value, index) => <div key={index}><span style={{ height: `${value}%` }} /><small>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][index]}</small></div>)}</div></div><SectionTitle title="Inspection outcomes" /><div className="outcome-card"><div className="donut"><span>{batches.length}<small>Batches</small></span></div><div><span><i className="green" />Approved <strong>{approved}</strong></span><span><i className="amber" />Needs review <strong>{needsInsp}</strong></span><span><i className="red" />Rejected <strong>{rejected}</strong></span></div></div><SectionTitle title="Quality alert trend" /><div className="trend-card"><div><span>Temperature</span><strong>{batches.filter(b => b.temperature > 10).length}</strong></div><div><span>Expiry</span><strong>{batches.length}</strong></div><div><span>Packaging</span><strong>0</strong></div></div><SectionTitle title="Batch distribution" /><div className="distribution-list">{[['Fresh produce', '70%', 70], ['Dairy', '20%', 20], ['Other', '10%', 10]].map(([label, value, width]) => <div key={label as string}><span>{label as string}<strong>{value as string}</strong></span><i><b style={{ width: `${width}%` }} /></i></div>)}</div></main></div>
}
function Profile({ go }: { go: (id: ScreenId) => void }) {
  return <div className="screen with-nav"><Header title="Profile" right={<IconButton icon={Settings} label="Settings" onClick={() => go('settings')} />} /><main className="screen-content profile-content"><div className="profile-hero"><div className="profile-avatar">AM<span><Camera /></span></div><div className="profile-name">Alex Morgan</div><span>Operations Manager</span><Badge tone="success">Verified account</Badge></div><div className="profile-org"><span><Warehouse /></span><div><small>ORGANIZATION</small><strong>Green Valley Farm</strong><p>Supplier & Distributor · Coimbatore</p></div></div><SectionTitle title="Personal information" /><div className="detail-list"><div><span><Mail /> Email</span><strong>alex@greenvalley.in</strong></div><div><span><Phone /> Phone</span><strong>+91 98765 43210</strong></div><div><span><UserCog /> Assigned role</span><strong>Operations Manager</strong></div></div><Button full variant="secondary" icon={CircleUserRound}>Edit profile</Button><div className="profile-metrics"><div><strong>24</strong><span>Batches created</span></div><div><strong>18</strong><span>Shipments managed</span></div><div><strong>12</strong><span>Inspections</span></div></div></main><BottomNav active="profile" go={go} /></div>
}
function SettingsScreen({ go }: { go: (id: ScreenId) => void }) {
  const [notifications, setNotifications] = useState(true)
  const groups: { section: string; items: [string, string, LucideIcon, ScreenId?][] }[] = [
    { section: 'ACCOUNT', items: [['Account settings', 'Profile and organization', CircleUserRound, 'profile'], ['Change password', 'Last changed 4 months ago', LockKeyhole], ['Privacy settings', 'Data and visibility controls', ShieldCheck]] },
    { section: 'PREFERENCES', items: [['Language', 'English (India)', Sparkles], ['Help and support', 'Guides and FAQs', HelpCircle, 'help'], ['About FoodConnect', 'Version 1.0.0 prototype', Info]] },
  ]
  return <div className="screen"><Header title="Settings" back onBack={() => go('profile')} /><main className="screen-content settings-content"><div className="setting-profile"><span className="mini-avatar">AM</span><div><strong>Alex Morgan</strong><small>alex@greenvalley.in</small></div><Badge tone="success">Supplier</Badge></div><div className="settings-group"><div className="settings-label">NOTIFICATIONS</div><div className="setting-row"><span className="setting-icon"><Bell /></span><div><strong>Push notifications</strong><small>Shipment, quality, and expiry alerts</small></div><button className={`toggle ${notifications ? 'on' : ''}`} onClick={() => setNotifications(!notifications)}><span /></button></div><button className="setting-row"><span className="setting-icon"><SlidersHorizontal /></span><div><strong>Notification preferences</strong><small>Choose which alerts you receive</small></div><ChevronRight /></button></div>{groups.map((group) => <div className="settings-group" key={group.section}><div className="settings-label">{group.section}</div>{group.items.map(([title, subtitle, Icon, id]) => <button className="setting-row" key={title} onClick={() => id && go(id)}><span className="setting-icon"><Icon /></span><div><strong>{title}</strong><small>{subtitle}</small></div><ChevronRight /></button>)}</div>)}<button className="logout-button" onClick={() => go('login')}><LogOut />Log out</button></main></div>
}
function Help({ go }: { go: (id: ScreenId) => void }) {
  const [open, setOpen] = useState(0)
  const faqs = [
    ['How do I scan a QR code?', 'Open Scan from the dashboard, allow camera access, and align the FoodConnect QR inside the frame. You can also enter the batch ID manually.'],
    ['How do I register a food batch?', 'Choose Add Batch, complete product, source, and delivery details, then review and create the record.'],
    ['How do I update a shipment?', 'Open an authorized shipment, choose Update Status, record the checkpoint and confirm the update.'],
    ['How do I perform an inspection?', 'Open Quality, choose Start Inspection, select a batch, record measured values separately from observations, and submit a result.'],
  ]
  return <div className="screen"><div className="help-header"><Header title="Help & support" subtitle="How can we help?" back onBack={() => go('settings')} /><label className="search-box"><Search /><input placeholder="Search help articles" /></label></div><main className="screen-content help-content"><SectionTitle title="Popular guides" /><div className="guide-grid"><button onClick={() => go('scanner')}><ScanLine /><span>Scan a QR code</span></button><button onClick={() => go('create-batch')}><PackagePlus /><span>Register a batch</span></button><button onClick={() => go('tracking')}><Truck /><span>Update shipment</span></button><button onClick={() => go('inspection')}><ShieldCheck /><span>Run inspection</span></button></div><SectionTitle title="Frequently asked questions" /><div className="faq-list">{faqs.map(([question, answer], index) => <button key={question} className={open === index ? 'open' : ''} onClick={() => setOpen(open === index ? -1 : index)}><span><strong>{question}</strong><ChevronDown /></span>{open === index && <p>{answer}</p>}</button>)}</div><div className="support-card"><span><HelpCircle /></span><div><strong>Still need help?</strong><p>Our support team typically replies within one business day.</p><button>Contact support <ArrowRight /></button></div></div></main></div>
}

function AppScreen({
  id, go, batches, activeBatch, setActiveBatch, checkpoints, onAddCheckpoint, onConfirmDelivery, onBatchCreated, onUpdateQuality, onLogTemperature, notifications, setNotifications
}: {
  id: ScreenId;
  go: (id: ScreenId) => void;
  batches: BatchItem[];
  activeBatch: BatchItem;
  setActiveBatch: (b: BatchItem) => void;
  checkpoints: CheckpointItem[];
  onAddCheckpoint: (cp: CheckpointItem) => void;
  onConfirmDelivery: (bId: string) => void;
  onBatchCreated: (b: BatchItem) => void;
  onUpdateQuality: (batchId: string, result: 'Approved' | 'Needs Inspection' | 'Rejected', temp: number, notes: string) => void;
  onLogTemperature: (batchId: string, temp: number) => void;
  notifications: NotificationItem[];
  setNotifications: React.Dispatch<React.SetStateAction<NotificationItem[]>>;
}) {
  const views: Record<ScreenId, ReactNode> = {
    splash: <Splash go={go} />, onboarding: <Onboarding go={go} />, login: <Login go={go} />, register: <Registration go={go} />, forgot: <Forgot go={go} />,
    home: <Dashboard go={go} batches={batches} activeBatch={activeBatch} />,
    distributor: <DistributorDashboard go={go} batches={batches} activeBatch={activeBatch} />,
    retailer: <RetailerDashboard go={go} batches={batches} activeBatch={activeBatch} onConfirmDelivery={onConfirmDelivery} />,
    search: <SearchScreen go={go} batches={batches} onSelectBatch={setActiveBatch} />,
    batches: <Batches go={go} batches={batches} onSelectBatch={setActiveBatch} />,
    'create-batch': <CreateBatch go={go} onBatchCreated={onBatchCreated} />,
    'batch-details': <BatchDetails go={go} batch={activeBatch} />,
    tracking: <Tracking go={go} batch={activeBatch} />,
    'update-shipment': <UpdateShipment go={go} batch={activeBatch} onAddCheckpoint={onAddCheckpoint} />,
    'shipment-history': <ShipmentHistory go={go} />,
    quality: <QualityDashboard go={go} batches={batches} onSelectBatch={setActiveBatch} />,
    inspection: <InspectionForm go={go} batches={batches} activeBatch={activeBatch} onUpdateQuality={onUpdateQuality} />,
    'quality-details': <QualityDetails go={go} batch={activeBatch} />,
    'quality-history': <QualityHistory go={go} />,
    temperature: <Temperature go={go} batch={activeBatch} onLogTemperature={onLogTemperature} />,
    expiry: <Expiry go={go} batches={batches} onSelectBatch={setActiveBatch} />,
    scanner: <Scanner go={go} batches={batches} onSelectBatch={setActiveBatch} />,
    'scan-result': <ScanResult go={go} batch={activeBatch} />,
    journey: <Journey go={go} batch={activeBatch} />,
    'qr-share': <QrShare go={go} batch={activeBatch} />,
    notifications: <Notifications go={go} />,
    'alert-details': <AlertDetails go={go} />,
    admin: <AdminDashboard go={go} batches={batches} />,
    users: <UsersScreen go={go} />,
    reports: <Reports go={go} batches={batches} />,
    profile: <Profile go={go} />,
    settings: <SettingsScreen go={go} />,
    help: <Help go={go} />,
  }
  return views[id]
}
export default function App() {
  const [screen, setScreen] = useState<ScreenId>('home')
  const [directoryOpen, setDirectoryOpen] = useState(false)
  const [batches, setBatches] = useState<BatchItem[]>(() => getStoredBatches())
  const [activeBatch, setActiveBatch] = useState<BatchItem>(() => batches[0])
  const [checkpoints, setCheckpoints] = useState<CheckpointItem[]>(() => getStoredCheckpoints())
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => getStoredNotifications())

  function onBatchCreated(newB: BatchItem) {
    const updated = [newB, ...batches]
    setBatches(updated)
    saveBatches(updated)
    setActiveBatch(newB)
  }

  function onUpdateQuality(batchId: string, result: 'Approved' | 'Needs Inspection' | 'Rejected', temp: number, notes: string) {
    const updated = batches.map(b => b.id === batchId ? { ...b, qualityStatus: result, temperature: temp } : b)
    setBatches(updated)
    saveBatches(updated)
    if (activeBatch.id === batchId) {
      setActiveBatch({ ...activeBatch, qualityStatus: result, temperature: temp })
    }
  }

  function onLogTemperature(batchId: string, temp: number) {
    const updated = batches.map(b => b.id === batchId ? { ...b, temperature: temp } : b)
    setBatches(updated)
    saveBatches(updated)
    if (activeBatch.id === batchId) {
      setActiveBatch({ ...activeBatch, temperature: temp })
    }
  }

  function onAddCheckpoint(cp: CheckpointItem) {
    const updatedCps = [cp, ...checkpoints]
    setCheckpoints(updatedCps)
    saveCheckpoints(updatedCps)
    
    // Also update batch status to In Transit if not already
    const updatedBatches = batches.map(b => b.id === cp.batchId ? { ...b, status: 'In Transit' as const } : b)
    setBatches(updatedBatches)
    saveBatches(updatedBatches)
    if (activeBatch.id === cp.batchId) {
      setActiveBatch({ ...activeBatch, status: 'In Transit' })
    }
  }

  function onConfirmDelivery(batchId: string) {
    const updated = batches.map(b => b.id === batchId ? { ...b, status: 'Delivered' as const, eta: 'Delivered & Verified' } : b)
    setBatches(updated)
    saveBatches(updated)
    if (activeBatch.id === batchId) {
      setActiveBatch({ ...activeBatch, status: 'Delivered', eta: 'Delivered & Verified' })
    }
  }

  const selected = allScreens.find((item) => item.id === screen)
  function go(id: ScreenId) { setScreen(id); setDirectoryOpen(false) }

  return <div className="prototype-shell">
    <aside className={`screen-directory ${directoryOpen ? 'directory-open' : ''}`}><div className="directory-header"><Brand /><button onClick={() => setDirectoryOpen(false)} aria-label="Close screen directory"><X /></button></div><div className="directory-copy"><span>INTERACTIVE WORKSPACE</span><strong>{allScreens.length} dynamic mobile screens</strong><p>Create batches, log checkpoints, confirm retail receipts, and scan QR codes dynamically.</p></div><nav>{screenGroups.map((group) => <div className="directory-group" key={group.label}><div>{group.label}</div>{group.screens.map((item) => <button className={screen === item.id ? 'active' : ''} onClick={() => go(item.id)} key={item.id}><span>{item.label}</span><ChevronRight /></button>)}</div>)}</nav><div className="directory-footer"><span className="status-pulse" /><span>Live local data store active</span></div></aside>
    {directoryOpen && <button className="directory-scrim" onClick={() => setDirectoryOpen(false)} aria-label="Close directory" />}
    <main className="prototype-stage"><div className="prototype-toolbar"><button onClick={() => setDirectoryOpen(true)}><Menu /><span>All screens</span></button><div><span>FOODCONNECT /</span><strong>{selected?.label.replace(/^\d+ · /, '')}</strong></div><button onClick={() => go('splash')}><Activity /><span>Start flow</span></button></div><div className="phone"><div className="phone-status"><span>9:41</span><div><i /><i /><i /></div></div><div className="phone-content" key={screen}><AppScreen id={screen} go={go} batches={batches} activeBatch={activeBatch} setActiveBatch={setActiveBatch} checkpoints={checkpoints} onAddCheckpoint={onAddCheckpoint} onConfirmDelivery={onConfirmDelivery} onBatchCreated={onBatchCreated} onUpdateQuality={onUpdateQuality} onLogTemperature={onLogTemperature} notifications={notifications} setNotifications={setNotifications} /></div><div className="home-indicator" /></div><div className="stage-note"><span className="status-pulse" />Interactive prototype · Select <b>All screens</b> to browse the full application</div></main>
  </div>
}
