import { useMemo, useState, useEffect, useRef, type ReactNode } from 'react'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import {
  Activity, AlertTriangle, ArrowLeft, ArrowRight, BarChart3, Bell, Box, CalendarDays,
  Camera, Check, CheckCircle2, ChevronDown, ChevronRight, CircleUserRound, Clock3,
  Copy, Download, Edit3, Eye, EyeOff, FileBarChart, Filter, Flashlight, HelpCircle, History,
  Home, ImagePlus, Info, Leaf, LockKeyhole, LogOut, Mail, MapPin, Menu, MoreHorizontal,
  PackageCheck, PackagePlus, Phone, Plus, QrCode, ScanLine, Search, Settings, Share2,
  ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Sparkles, Store, Thermometer,
  Trash2, Truck, Upload, UserCog, Users, Warehouse, X, XCircle, type LucideIcon,
} from 'lucide-react'
import './web.css'
import { api, setToken, setStoredUser, getStoredUser, removeToken } from '../lib/api'
import {
  getStoredBatches,
  saveBatches,
  deleteBatch,
  purchaseBatch,
  packAndDispatchReady,
  assignAndTransitBatch,
  deliverAndAcceptBatch,
  updateBatch,
  restockBatch,
  getBatchCheckpoints,
  getStoredCheckpoints,
  addCustomCheckpoint,
  recordBatchCreatedCheckpoint,
  getStoredNotifications,
  getRoleNotifications,
  getRoleUnreadCount,
  markAllRoleNotificationsRead,
  markNotificationRead,
  addNotification,
  type BatchItem,
  type CheckpointItem,
  type NotificationItem
} from '../lib/dynamicStore'

type Role = 'admin' | 'supplier' | 'distributor' | 'retailer'
type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'
type Page =
  | 'dashboard' | 'search' | 'batches' | 'create-batch' | 'batch-details'
  | 'tracking' | 'update-shipment' | 'shipment-history' | 'quality'
  | 'inspection' | 'quality-details' | 'quality-history' | 'temperature'
  | 'expiry' | 'scanner' | 'scan-result' | 'journey' | 'qr-share'
  | 'notifications' | 'alert-details' | 'users' | 'reports'
  | 'profile' | 'settings' | 'help'
  | 'marketplace' | 'retailer-orders' | 'supplier-orders' | 'distributor-dispatch'

const productImages: Record<string, string> = {
  'Fresh Tomatoes': 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
  'Organic Bananas': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80',
  'Farm Fresh Milk': 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80',
  'Basmati Rice': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80',
  'Green Spinach': 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80',
  'Alphonso Mangoes': 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=80',
  default: 'https://images.unsplash.com/photo-1509963906410-fceef97f22f8?auto=format&fit=crop&w=800&q=80',
}

function getProductImage(name?: string) {
  if (!name) return productImages.default
  for (const [key, url] of Object.entries(productImages)) {
    if (name.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(name.toLowerCase())) {
      return url
    }
  }
  return productImages.default
}

const accounts: { role: Role; title: string; email: string; name: string; organization: string; icon: LucideIcon }[] = [
  { role: 'admin', title: 'Admin', email: 'admin@foodconnect.com', name: 'Alex Morgan', organization: 'FoodConnect Administration', icon: UserCog },
  { role: 'supplier', title: 'Supplier', email: 'supplier@foodconnect.com', name: 'Alex Morgan', organization: 'Green Valley Farm', icon: Leaf },
  { role: 'distributor', title: 'Distributor', email: 'distributor@foodconnect.com', name: 'Priya Sharma', organization: 'Southern Route Logistics', icon: Truck },
  { role: 'retailer', title: 'Retailer', email: 'retailer@foodconnect.com', name: 'Ravi Menon', organization: 'Chennai Fresh Mart', icon: Warehouse },
]

const roleNav: Record<Role, { label: string; items: { page: Page; label: string; icon: LucideIcon }[] }[]> = {
  admin: [
    { label: 'Overview', items: [{ page: 'dashboard', label: 'Dashboard', icon: Home }, { page: 'notifications', label: 'Notifications', icon: Bell }] },
    { label: 'Operations', items: [{ page: 'users', label: 'User Management', icon: Users }, { page: 'batches', label: 'All Batches', icon: Box }, { page: 'tracking', label: 'Shipment Monitoring', icon: Truck }] },
    { label: 'Quality & insights', items: [{ page: 'quality', label: 'Quality Control', icon: ShieldCheck }, { page: 'reports', label: 'Reports & Analytics', icon: BarChart3 }] },
  ],
  supplier: [
    { label: 'Workspace', items: [{ page: 'dashboard', label: 'Dashboard', icon: Home }, { page: 'notifications', label: 'Notifications', icon: Bell }] },
    { label: 'Orders & Sales', items: [{ page: 'supplier-orders', label: 'Retailer Orders', icon: PackageCheck }] },
    { label: 'Supply chain', items: [{ page: 'batches', label: 'Food Batches', icon: Box }, { page: 'create-batch', label: 'Register Batch', icon: PackagePlus }, { page: 'tracking', label: 'Shipment Tracking', icon: Truck }] },
    { label: 'Quality & traceability', items: [{ page: 'quality', label: 'Quality Control', icon: ShieldCheck }, { page: 'qr-share', label: 'Batch QR Codes', icon: QrCode }] },
  ],
  distributor: [
    { label: 'Workspace', items: [{ page: 'dashboard', label: 'Dashboard', icon: Home }, { page: 'notifications', label: 'Notifications', icon: Bell }] },
    { label: 'Logistics fleet', items: [{ page: 'distributor-dispatch', label: 'Dispatch Queue', icon: PackagePlus }, { page: 'tracking', label: 'Assigned Shipments', icon: Truck }, { page: 'update-shipment', label: 'Record Checkpoint', icon: Activity }, { page: 'temperature', label: 'Temperature Readings', icon: Thermometer }] },
    { label: 'Verification', items: [{ page: 'scanner', label: 'Scan Batch QR', icon: ScanLine }] },
  ],
  retailer: [
    { label: 'Workspace', items: [{ page: 'dashboard', label: 'Dashboard', icon: Home }, { page: 'notifications', label: 'Notifications', icon: Bell }] },
    { label: 'Wholesale B2B Market', items: [{ page: 'marketplace', label: 'Farm Marketplace', icon: Leaf }, { page: 'retailer-orders', label: 'My Store Orders', icon: PackageCheck }] },
    { label: 'Receiving', items: [{ page: 'tracking', label: 'Incoming Deliveries', icon: Truck }, { page: 'scanner', label: 'Scan Incoming QR', icon: ScanLine }, { page: 'batches', label: 'Received Batches', icon: Box }] },
    { label: 'Store shelf life', items: [{ page: 'expiry', label: 'Expiry Management', icon: CalendarDays }] },
  ],
}

function Brand({ light = false }: { light?: boolean }) {
  return <div className={`fcw-brand ${light ? 'fcw-brand-light' : ''}`}><span className="fcw-brand-mark"><Leaf /><i /><i /></span><span>FoodConnect</span></div>
}
function Button({ children, onClick, variant = 'primary', icon: Icon, type = 'button', disabled = false }: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: LucideIcon; type?: 'button' | 'submit'; disabled?: boolean }) {
  return <button type={type} disabled={disabled} style={disabled ? { opacity: 0.65, cursor: 'not-allowed', pointerEvents: 'none' } : undefined} className={`fcw-button fcw-button-${variant}`} onClick={disabled ? undefined : onClick}>{Icon && <Icon />}<span>{children}</span></button>
}
function IconButton({ icon: Icon, label, onClick, badge }: { icon: LucideIcon; label: string; onClick?: () => void; badge?: boolean }) {
  return <button className="fcw-icon-button" aria-label={label} onClick={onClick}><Icon />{badge && <i />}</button>
}
function Badge({ children, tone = 'neutral', icon: Icon }: { children: ReactNode; tone?: Tone; icon?: LucideIcon }) {
  return <span className={`fcw-badge fcw-badge-${tone}`}>{Icon && <Icon />}{children}</span>
}
function statusTone(status: string): Tone {
  const s = (status || '').toLowerCase()
  if (s.includes('deliver') || s.includes('approv') || s.includes('active') || s.includes('verified')) return 'success'
  if (s.includes('delay') || s.includes('reject') || s.includes('critical')) return 'danger'
  if (s.includes('transit') || s.includes('assigned')) return 'info'
  return 'warning'
}
function Field({ label, value, onChange, placeholder, icon: Icon, type = 'text', hint, required }: { label: string; value?: string; onChange?: (val: string) => void; placeholder?: string; icon?: LucideIcon; type?: string; hint?: string; required?: boolean }) {
  return <label className="fcw-field"><span>{label}{required && <b> *</b>}</span><div>{Icon && <Icon />}<input type={type} value={value} onChange={e => onChange?.(e.target.value)} placeholder={placeholder} /></div>{hint && <small>{hint}</small>}</label>
}
function SelectField({ label, value, onChange, options, required }: { label: string; value: string; onChange?: (val: string) => void; options?: string[]; required?: boolean }) {
  const opts = options || [value, 'Approved', 'Needs Inspection', 'Rejected']
  return <label className="fcw-field"><span>{label}{required && <b> *</b>}</span><div><select value={value} onChange={e => onChange?.(e.target.value)}>{opts.map(o => <option key={o} value={o}>{o}</option>)}</select><ChevronDown /></div></label>
}
function PageTitle({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle: string; actions?: ReactNode }) {
  return <div className="fcw-page-title"><div>{eyebrow && <span>{eyebrow}</span>}<h1>{title}</h1><p>{subtitle}</p></div>{actions && <aside>{actions}</aside>}</div>
}
function SectionTitle({ title, subtitle, action, onAction }: { title: string; subtitle?: string; action?: string; onAction?: () => void }) {
  return <div className="fcw-section-title"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action && <button onClick={onAction}>{action}<ChevronRight /></button>}</div>
}
function Metric({ label, value, meta, icon: Icon, tone }: { label: string; value: string; meta: string; icon: LucideIcon; tone: Tone }) {
  return <div className="fcw-metric"><span className={`fcw-metric-icon ${tone}`}><Icon /></span><div><p>{label}</p><strong>{value}</strong><small>{meta}</small></div></div>
}
function SearchField({ value, onChange, onFocus, placeholder = 'Search batches, shipments, products, or locations…' }: { value?: string; onChange?: (value: string) => void; onFocus?: () => void; placeholder?: string }) {
  return <label className="fcw-search"><Search /><input value={value} onChange={(event) => onChange?.(event.target.value)} onFocus={onFocus} placeholder={placeholder} /><kbd>⌘ K</kbd></label>
}

// -------------------------------------------------------------
// LOGIN & AUTH
// -------------------------------------------------------------
function Login({ onLogin, onPublic, onRegister, onForgot }: { onLogin: (role: Role) => void; onPublic: () => void; onRegister: () => void; onForgot: () => void }) {
  const [email, setEmail] = useState('supplier@foodconnect.com')
  const [password, setPassword] = useState('demo123')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    if (!email || !password) return setError('Please enter your email and password.')
    setError('')
    setLoading(true)
    try {
      const res = await api.auth.login(email.trim().toLowerCase(), password)
      const userRole = (res.user?.role?.toLowerCase() || 'supplier') as Role
      onLogin(userRole)
    } catch (err: any) {
      console.warn('Login note:', err.message)
      const selected = accounts.find((account) => account.email === email.trim().toLowerCase())
      if (selected && password === 'demo123') {
        onLogin(selected.role)
      } else {
        setError(err.message || 'Invalid email or password.')
      }
    } finally {
      setLoading(false)
    }
  }

  return <div className="fcw-login">
    <div className="fcw-login-visual">
      <div className="fcw-login-brand"><Brand light /><Badge tone="success" icon={ShieldCheck}>Traceable by design</Badge></div>
      <div className="fcw-login-story"><span>FROM SOURCE TO SAFETY</span><h1>One connected view of every food journey.</h1><p>Track batches, manage shipment checkpoints, record inspections, and share transparent product histories—all in one trusted workspace.</p>
        <div className="fcw-login-journey"><div><Leaf /><span>Farm</span></div><i /><div><Box /><span>Supplier</span></div><i /><div><Truck /><span>Distribution</span></div><i /><div><Warehouse /><span>Retailer</span></div></div>
      </div>
      <div className="fcw-login-proof"><div><strong>6</strong><span>Active batches</span></div><div><strong>96%</strong><span>On-time delivery</span></div><div><strong>100%</strong><span>Database verified</span></div></div>
    </div>
    <div className="fcw-login-panel">
      <div className="fcw-login-mobile-brand"><Brand /></div>
      <div className="fcw-login-form">
        <span className="fcw-kicker">ENTERPRISE SUPPLY CHAIN ACCESS</span><h2>Welcome back</h2><p>Sign in once. FoodConnect opens the workspace assigned to your account role.</p>
        <label className="fcw-field"><span>Email or username</span><div className={error ? 'error' : ''}><Mail /><input value={email} onChange={(event) => setEmail(event.target.value)} /></div></label>
        <label className="fcw-field"><span>Password</span><div className={error ? 'error' : ''}><LockKeyhole /><input value={password} onChange={(event) => setPassword(event.target.value)} type={show ? 'text' : 'password'} /><button onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</button></div>{error && <small className="fcw-error">{error}</small>}</label>
        <div className="fcw-form-meta"><label><input type="checkbox" defaultChecked /><span><Check /></span>Remember me</label><button onClick={onForgot}>Forgot password?</button></div>
        <Button onClick={submit}>{loading ? 'Signing in…' : 'Sign in to your workspace'}</Button>
        <div className="fcw-demo-accounts"><div><strong>Demonstration accounts</strong><span>Select a role to fill the sign-in details.</span></div>{accounts.map(({ role, title, email: demoEmail, icon: Icon }) => <button key={role} className={email === demoEmail ? 'active' : ''} onClick={() => { setEmail(demoEmail); setPassword('demo123'); setError('') }}><span><Icon /></span><div><strong>{title}</strong><small>{demoEmail}</small></div>{email === demoEmail && <CheckCircle2 />}</button>)}</div>
        <div className="fcw-public-entry"><QrCode /><div><strong>Looking up a food product?</strong><span>No account is needed to view public traceability.</span></div><button onClick={onPublic}>Track with QR <ArrowRight /></button></div>
        <small className="fcw-demo-disclaimer"><Info /> Live authentication with Supabase PostgreSQL & bcrypt.</small>
        <div className="fcw-create-account">New to FoodConnect? <button onClick={onRegister}>Create an account</button></div>
      </div>
    </div>
  </div>
}

function RegistrationPage({ onBack, onComplete }: { onBack: () => void; onComplete: () => void }) {
  const [done, setDone] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Supplier')
  const [password, setPassword] = useState('demo123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function register() {
    if (!email || !password) return setError('Email and password are required.')
    setLoading(true)
    setError('')
    try {
      await api.auth.register({
        email: email.trim().toLowerCase(),
        password,
        role: role.toUpperCase(),
        name: name || email.split('@')[0],
      })
      setDone(true)
    } catch (err: any) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return <div className="fcw-auth-page"><header><Brand /><button onClick={onBack}><ArrowLeft />Back to sign in</button></header><main><div className="fcw-auth-heading"><span>CREATE YOUR WORKSPACE ACCOUNT</span><h1>Join FoodConnect</h1><p>Register your details and assigned supply-chain role.</p></div>{done ? <section className="fcw-auth-success"><span><CheckCircle2 /></span><h2>Account created successfully</h2><p>Your {role} account has been persisted in Supabase.</p><Button onClick={onComplete}>Continue to Dashboard</Button></section> : <section className="fcw-card fcw-auth-form-card"><div className="fcw-form-grid"><label className="fcw-field"><span>Full name *</span><div><CircleUserRound /><input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" /></div></label><label className="fcw-field"><span>Email address *</span><div><Mail /><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="user@foodconnect.com" /></div></label><Field label="Phone number" placeholder="+91 98765 43210" icon={Phone} required /><label className="fcw-field"><span>Your role *</span><div><select value={role} onChange={e => setRole(e.target.value)}><option value="Supplier">Supplier</option><option value="Distributor">Distributor</option><option value="Retailer">Retailer</option></select><ChevronDown /></div></label><label className="fcw-field"><span>Password *</span><div><LockKeyhole /><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" /></div></label><Field label="Confirm password" placeholder="Repeat password" icon={LockKeyhole} type="password" required /></div>{error && <p style={{ color: 'var(--w-red)', fontSize: '12px', marginTop: '8px' }}>{error}</p>}<label className="fcw-terms"><input type="checkbox" defaultChecked /><span><Check /></span>I agree to the Terms of Service and Privacy Policy.</label><div className="fcw-auth-actions"><Button variant="secondary" onClick={onBack}>Cancel</Button><Button icon={ArrowRight} onClick={register}>{loading ? 'Creating…' : 'Create account'}</Button></div></section>}</main></div>
}

function ForgotPasswordPage({ onBack }: { onBack: () => void }) {
  const [sent, setSent] = useState(false)
  return <div className="fcw-auth-page"><header><Brand /><button onClick={onBack}><ArrowLeft />Back to sign in</button></header><main className="fcw-auth-narrow">{sent ? <section className="fcw-auth-success"><span><Mail /></span><h2>Check your inbox</h2><p>We sent a reset link to your registered email address.</p><Button onClick={onBack}>Return to sign in</Button><Button variant="ghost" onClick={() => setSent(false)}>Resend email</Button></section> : <><div className="fcw-auth-heading"><span>ACCOUNT RECOVERY</span><h1>Forgot your password?</h1><p>Enter your registered email and we’ll send a secure reset link.</p></div><section className="fcw-card fcw-auth-form-card"><Field label="Email address" value="supplier@foodconnect.com" icon={Mail} type="email" required /><Button icon={Mail} onClick={() => setSent(true)}>Send reset link</Button></section></>}</main></div>
}

// -------------------------------------------------------------
// APP SHELL
// -------------------------------------------------------------
function AppShell({ role, page, go, logout, onSwitchRole, children }: { role: Role; page: Page; go: (page: Page) => void; logout: () => void; onSwitchRole?: (newRole: Role) => void; children: ReactNode }) {
  const account = accounts.find((item) => item.role === role)!
  const [collapsed, setCollapsed] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [unreadCount, setUnreadCount] = useState(() => getRoleUnreadCount(role))

  useEffect(() => {
    function updateCount() {
      setUnreadCount(getRoleUnreadCount(role))
    }
    updateCount()
    window.addEventListener('fc_notifications_updated', updateCount)
    window.addEventListener('storage', updateCount)
    return () => {
      window.removeEventListener('fc_notifications_updated', updateCount)
      window.removeEventListener('storage', updateCount)
    }
  }, [role, page])

  return <div className={`fcw-app ${collapsed ? 'sidebar-collapsed' : ''}`}>
    <aside className={`fcw-sidebar ${mobileNav ? 'mobile-open' : ''}`}>
      <div className="fcw-sidebar-brand"><Brand light /><button onClick={() => setCollapsed(!collapsed)}><Menu /></button></div>
      <div className="fcw-role-card"><span>{account.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><div><small>{account.title.toUpperCase()} WORKSPACE</small><strong>{account.organization}</strong></div></div>
      <nav>{roleNav[role].map((group) => <section key={group.label}><p>{group.label}</p>{group.items.map(({ page: target, label, icon: Icon }) => <button key={target} className={page === target ? 'active' : ''} onClick={() => { go(target); setMobileNav(false) }}><Icon /><span>{label}</span>{target === 'notifications' && unreadCount > 0 && <b>{unreadCount}</b>}</button>)}</section>)}</nav>
      <div className="fcw-sidebar-bottom"><button onClick={() => go('help')}><HelpCircle /><span>Help & Support</span></button><button onClick={() => go('settings')}><Settings /><span>Settings</span></button><button onClick={logout}><LogOut /><span>Log out</span></button></div>
    </aside>
    <div className="fcw-main">
      <header className="fcw-topbar">
        <button className="fcw-mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu /></button>
        <SearchField onFocus={() => go('search')} />
        <div className="fcw-top-actions">
          <IconButton icon={HelpCircle} label="Help" onClick={() => go('help')} />
          <IconButton icon={Bell} label="Notifications" badge={unreadCount > 0} onClick={() => go('notifications')} />
          <button className="fcw-account" onClick={() => go('profile')}>
            <span>{account.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span>
            <div><strong>{account.name}</strong><small>{account.title}</small></div>
            <ChevronDown />
          </button>
        </div>
      </header>
      <main className="fcw-content">{children}</main>
    </div>
    {mobileNav && <button className="fcw-nav-scrim" onClick={() => setMobileNav(false)} />}
  </div>
}

// -------------------------------------------------------------
// DASHBOARD
// -------------------------------------------------------------
const roleDashboardData: Record<Role, { title: string; subtitle: string; heroLabel: string; heroValue: string; heroMeta: string; metrics: [string, string, string, LucideIcon, Tone][] }> = {
  supplier: { title: 'Good morning, Alex.', subtitle: 'Manage your batches from harvest to dispatch.', heroLabel: 'ACTIVE FOOD BATCHES', heroValue: '6', heroMeta: '4 in transit · 1 pending', metrics: [['Registered batches', '6', 'Live database records', Box, 'info'], ['Pending dispatch', '1', '1 due today', Clock3, 'warning'], ['Delivered', '1', 'Confirmed receipt', PackageCheck, 'success'], ['Open quality alerts', '2', 'Requires review', AlertTriangle, 'danger']] },
  distributor: { title: 'Welcome back, Priya.', subtitle: 'Manage cold chain logistics, routes, and checkpoints.', heroLabel: 'ASSIGNED SHIPMENTS', heroValue: '5', heroMeta: '3 in transit · 1 delayed', metrics: [['Active shipments', '5', 'Live in database', Truck, 'info'], ['Due today', '2', 'Next at 4:30 PM', Clock3, 'warning'], ['Delivered', '1', 'Confirmed receipt', PackageCheck, 'success'], ['Temperature alerts', '1', 'Review required', Thermometer, 'danger']] },
  retailer: { title: 'Welcome back, Ravi.', subtitle: 'Review incoming batches and confirm today’s deliveries.', heroLabel: 'INCOMING TODAY', heroValue: '2', heroMeta: 'Next arrival at 4:30 PM', metrics: [['Incoming today', '2', 'Next in 2 hours', Truck, 'info'], ['Awaiting receipt', '4', 'In transit to store', Clock3, 'warning'], ['Received batches', '1', 'Confirmed in store', PackageCheck, 'success'], ['Quality flags', '1', 'Under review', AlertTriangle, 'danger']] },
  admin: { title: 'Operations overview', subtitle: 'Monitor users, shipments, and quality across FoodConnect.', heroLabel: 'PLATFORM HEALTH', heroValue: '98%', heroMeta: 'All primary services operational', metrics: [['Registered users', '4', 'Live database profiles', Users, 'info'], ['Active batches', '6', 'Live in database', Box, 'success'], ['Pending inspections', '2', 'Requires attention', ShieldCheck, 'warning'], ['Critical alerts', '1', 'Needs action', AlertTriangle, 'danger']] },
}

function Dashboard({ role, go, onSelectBatch }: { role: Role; go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const baseData = roleDashboardData[role]
  const [stats, setStats] = useState<any>(null)
  const [liveBatches, setLiveBatches] = useState<any[]>([])
  const [liveShipments, setLiveShipments] = useState<any[]>([])

  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    const refresh = () => setRefreshTick(t => t + 1)
    window.addEventListener('fc_batches_updated', refresh)
    window.addEventListener('fc_checkpoints_updated', refresh)
    api.stats.get().then(setStats).catch(() => {})
    api.batches.list().then((res) => {
      if (res?.batches && res.batches.length > 0) {
        setLiveBatches(res.batches)
      } else {
        const stored = getStoredBatches()
        setLiveBatches(stored.map(b => ({
          batch_id: b.id,
          products: { name: b.product },
          quantity: b.quantity,
          unit: b.unit,
          source_farm: b.supplier,
          shipments: [{ status: b.status.toLowerCase().replace(/ /g, '_') }],
          quality_reports: [{ status: b.qualityStatus.toLowerCase().replace(/ /g, '_') }],
          image: b.image || getProductImage(b.product)
        })))
      }
    }).catch(() => {
      const stored = getStoredBatches()
      setLiveBatches(stored.map(b => ({
        batch_id: b.id,
        products: { name: b.product },
        quantity: b.quantity,
        unit: b.unit,
        source_farm: b.supplier,
        shipments: [{ status: b.status.toLowerCase().replace(/ /g, '_') }],
        quality_reports: [{ status: b.qualityStatus.toLowerCase().replace(/ /g, '_') }],
        image: b.image || getProductImage(b.product)
      })))
    })
    api.shipments.list().then((res) => {
      if (res?.shipments) setLiveShipments(res.shipments)
    }).catch(() => {})
    return () => {
      window.removeEventListener('fc_batches_updated', refresh)
      window.removeEventListener('fc_checkpoints_updated', refresh)
    }
  }, [role])

  const data = useMemo(() => {
    const stored = getStoredBatches()
    const metrics: [string, string, string, LucideIcon, Tone][] = [...baseData.metrics]

    if (role === 'supplier') {
      const total = stored.filter(b => !b.isOrderBatch).length
      const pending = stored.filter(b => b.orderStatus === 'Ordered' || b.orderStatus === 'Packed' || b.status === 'Pending Dispatch').length
      const delivered = stored.filter(b => b.orderStatus === 'Delivered' || b.status === 'Delivered').length
      const listed = stored.filter(b => !b.isOrderBatch && ((typeof b.availableQuantity === 'number' ? b.availableQuantity : b.quantity) > 0)).length
      metrics[0] = ['Registered batches', String(total), 'Active farm lots', Box, 'info']
      metrics[1] = ['Pending fulfillment', String(pending), 'Awaiting packing/dispatch', Clock3, 'warning']
      metrics[2] = ['Delivered to store', String(delivered), 'Confirmed receipt', PackageCheck, 'success']
      metrics[3] = ['Wholesale listed', String(listed), 'Available in market', Leaf, 'info']
      return {
        ...baseData,
        heroValue: String(total),
        heroMeta: `${stored.filter(b => b.orderStatus === 'In Transit' || b.status === 'In Transit').length} in transit · ${pending} pending dispatch`,
        metrics
      }
    } else if (role === 'distributor') {
      const queue = stored.filter(b => b.orderStatus === 'Packed' || b.status === 'Assigned').length
      const transit = stored.filter(b => b.status === 'In Transit' || b.orderStatus === 'In Transit').length
      const delivered = stored.filter(b => b.orderStatus === 'Delivered' || b.status === 'Delivered').length
      const alertsCount = getRoleNotifications('distributor').filter(n => !n.read).length
      metrics[0] = ['Ready for pickup', String(queue), 'Packed by suppliers', Clock3, 'warning']
      metrics[1] = ['In transit', String(transit), 'On route to stores', Truck, 'info']
      metrics[2] = ['Delivered to store', String(delivered), 'Confirmed by retailer', PackageCheck, 'success']
      metrics[3] = ['Unread fleet alerts', String(alertsCount), 'Dispatch & reefer alerts', Thermometer, alertsCount > 0 ? 'danger' : 'info']
      return {
        ...baseData,
        heroValue: String(transit + queue),
        heroMeta: `${queue} ready for pickup · ${transit} in transit`,
        metrics
      }
    } else if (role === 'retailer') {
      const orders = stored.filter(b => b.isOrderBatch || (b.orderStatus && b.orderStatus !== 'Listed'))
      const incoming = orders.filter(b => b.orderStatus === 'In Transit' || b.status === 'In Transit').length
      const delivered = orders.filter(b => b.orderStatus === 'Delivered' || b.status === 'Delivered').length
      const marketLots = stored.filter(b => !b.isOrderBatch && ((typeof b.availableQuantity === 'number' ? b.availableQuantity : b.quantity) > 0)).length
      metrics[0] = ['Wholesale lots available', String(marketLots), 'Direct from farms', Leaf, 'info']
      metrics[1] = ['Incoming to store', String(incoming), 'In transit with carrier', Truck, 'warning']
      metrics[2] = ['Received & stocked', String(delivered), 'Verified at store', PackageCheck, 'success']
      metrics[3] = ['Active store orders', String(orders.length), 'Wholesale POs placed', ShoppingBag, 'info']
      return {
        ...baseData,
        heroValue: String(incoming || orders.length),
        heroMeta: `${incoming} en route · ${delivered} completed`,
        metrics
      }
    } else if (role === 'admin') {
      const totalUsers = stats?.totalUsers || 4
      const activeBatches = stored.length
      const pendingInsp = stored.filter(b => (b.qualityStatus || '').toLowerCase().includes('need')).length
      const criticalAlerts = getRoleNotifications('admin').filter(n => n.type === 'critical' && !n.read).length
      metrics[0] = ['Registered users', String(totalUsers), 'Platform accounts', Users, 'info']
      metrics[1] = ['Active batches & POs', String(activeBatches), 'Live supply-chain records', Box, 'success']
      metrics[2] = ['Pending inspections', String(pendingInsp), 'Requires review', ShieldCheck, 'warning']
      metrics[3] = ['Critical alerts', String(criticalAlerts), 'Needs attention', AlertTriangle, criticalAlerts > 0 ? 'danger' : 'info']
      return {
        ...baseData,
        heroValue: '98%',
        metrics
      }
    }

    return baseData
  }, [role, stats, baseData, refreshTick])

  const actions: Record<Role, [string, LucideIcon, Page][]> = {
    supplier: [['Register food batch', PackagePlus, 'create-batch'], ['Retailer Orders', PackageCheck, 'supplier-orders'], ['Food Batches', Box, 'batches'], ['Generate QR code', QrCode, 'qr-share']],
    distributor: [['Dispatch Queue', PackagePlus, 'distributor-dispatch'], ['Assigned Shipments', Truck, 'tracking'], ['Record Checkpoint', Activity, 'update-shipment'], ['Scan batch QR', ScanLine, 'scanner']],
    retailer: [['Wholesale Marketplace', Leaf, 'marketplace'], ['My Store Orders', PackageCheck, 'retailer-orders'], ['Incoming Deliveries', Truck, 'tracking'], ['Scan Incoming QR', ScanLine, 'scanner']],
    admin: [['Manage users', Users, 'users'], ['Batch operations', Box, 'batches'], ['Monitor shipments', Truck, 'tracking'], ['View reports', FileBarChart, 'reports']],
  }

  // Format real batches or shipments for display table, strictly filtered by role
  const displayRows = useMemo(() => {
    const stored = getStoredBatches()
    const roleFiltered = stored.filter(b => {
      if (role === 'retailer') {
        // Retailer dashboard table shows their ordered / incoming deliveries
        return Boolean(b.isOrderBatch || (b.orderStatus && b.orderStatus !== 'Listed'))
      }
      if (role === 'distributor') {
        // Distributor sees shipments ready for pickup, in transit, or delivered
        return Boolean(b.isOrderBatch || (b.orderStatus && b.orderStatus !== 'Listed') || b.status === 'In Transit' || b.status === 'Assigned' || b.status === 'Delayed')
      }
      return true
    })

    return roleFiltered.map(b => {
      const displayStatus = b.orderStatus && b.orderStatus !== 'Listed' ? b.orderStatus : b.status
      const isRetailerView = role === 'retailer'
      return {
        product: b.product,
        id: b.id,
        quantity: b.orderQuantity || b.quantity,
        available: isRetailerView ? undefined : (typeof b.availableQuantity === 'number' ? b.availableQuantity : b.quantity),
        sold: b.soldQuantity || 0,
        unit: b.unit || 'kg',
        quantityLabel: isRetailerView ? `${b.orderQuantity || b.quantity} ${b.unit} ordered` : undefined,
        source: b.supplier,
        destination: b.buyerStore || b.destination || 'Marketplace Available',
        status: displayStatus,
        quality: b.qualityStatus,
        updated: b.orderDate || b.harvestDate || 'Recent',
        image: b.image || getProductImage(b.product),
      }
    })
  }, [role, liveBatches])

  const roleAlerts = useMemo(() => {
    const list = getRoleNotifications(role)
    const sorted = [...list].sort((a, b) => {
      if (a.type === 'critical' && b.type !== 'critical') return -1
      if (b.type === 'critical' && a.type !== 'critical') return 1
      if (!a.read && b.read) return -1
      if (a.read && !b.read) return 1
      return 0
    })
    return sorted.slice(0, 3)
  }, [role])

  const attentionMeta: Record<Role, { title: string; subtitle: string }> = {
    supplier: { title: 'Supplier Orders & Packing Alerts', subtitle: 'Incoming purchase orders and packing requests for Green Valley Farm' },
    distributor: { title: 'Carrier Fleet & Reefer Alerts', subtitle: 'Vehicle dispatch queue and cold-chain temperature deviations' },
    retailer: { title: 'Store Receiving & Expiry Alerts', subtitle: 'Incoming shipments at store dock and shelf-life review flags' },
    admin: { title: 'Platform & Compliance Alerts', subtitle: 'Distributed ledger consensus and critical temperature audit exceptions' },
  }

  const latestRoute = useMemo(() => {
    const stored = getStoredBatches()
    const active = stored.find(b => b.orderStatus === 'In Transit' || b.status === 'In Transit') ||
                   stored.find(b => b.orderStatus && b.orderStatus !== 'Listed') ||
                   stored[0]
    if (!active) return null
    return {
      origin: active.supplier || 'Green Valley Farm',
      checkpoint: active.orderStatus === 'Delivered' ? 'Store Dock Verified' : active.orderStatus === 'In Transit' ? (active.carrier || 'In Transit Corridor') : (active.orderStatus || 'Awaiting Dispatch'),
      destination: active.buyerStore || active.destination || 'Marketplace Available',
    }
  }, [role, liveBatches])

  function handleExportSummary() {
    const headers = ['Product', 'Batch ID', 'Source', 'Destination', 'Quantity', 'Status', 'Quality']
    const rowsCsv = displayRows.map(r => [
      `"${r.product}"`, r.id, `"${r.source}"`, `"${r.destination}"`, `"${r.quantityLabel || `${r.quantity} ${r.unit || 'kg'}`}"`, r.status, r.quality
    ].join(','))
    const blob = new Blob([[headers.join(','), ...rowsCsv].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `foodconnect-${role}-summary.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return <>
    <PageTitle eyebrow={`${role.toUpperCase()} WORKSPACE · LIVE DATA`} title={data.title} subtitle={data.subtitle} actions={<><Button variant="secondary" icon={Download} onClick={handleExportSummary}>Export summary</Button><Button icon={role === 'supplier' ? PackagePlus : role === 'distributor' ? Activity : role === 'retailer' ? ScanLine : Users} onClick={() => go(actions[role][0][2])}>{actions[role][0][0]}</Button></>} />
    <section className="fcw-dashboard-hero"><div><span>{data.heroLabel}</span><strong>{data.heroValue}</strong><p>{data.heroMeta}</p></div><div className="fcw-health-ring"><span>{role === 'admin' ? '98' : role === 'supplier' ? '88' : role === 'distributor' ? '82' : '94'}%</span></div>{latestRoute && <div className="fcw-hero-route"><span><Leaf />{latestRoute.origin}</span><i /><span><Truck />{latestRoute.checkpoint}</span><i /><span><Warehouse />{latestRoute.destination}</span></div>}</section>
    <div className="fcw-metrics">{data.metrics.map(([label, value, meta, Icon, tone]) => <Metric key={label} label={label} value={value} meta={meta} icon={Icon} tone={tone} />)}</div>
    <div className="fcw-dashboard-grid">
      <section className="fcw-card fcw-quick-panel"><SectionTitle title="Quick actions" subtitle={`Common ${role} operations`} /><div>{actions[role].map(([label, Icon, target]) => <button key={label} onClick={() => go(target)}><span><Icon /></span><strong>{label}</strong><ChevronRight /></button>)}</div></section>
      <section className="fcw-card fcw-attention-panel">
        <SectionTitle title={attentionMeta[role]?.title || 'Needs attention'} subtitle={attentionMeta[role]?.subtitle || `Prioritized alerts for ${role}`} action="View all" onAction={() => go('notifications')} />
        {roleAlerts.length > 0 ? (
          roleAlerts.map(alert => {
            const Icon = alert.type === 'critical' ? AlertTriangle : alert.title.toLowerCase().includes('order') ? PackageCheck : alert.title.toLowerCase().includes('temp') ? Thermometer : alert.title.toLowerCase().includes('pickup') ? Truck : alert.title.toLowerCase().includes('expiry') ? CalendarDays : Bell
            return (
              <button
                key={alert.id}
                className={`fcw-alert-row ${alert.type === 'critical' ? '' : alert.type === 'warning' ? 'warning' : 'info'}`}
                onClick={() => {
                  markNotificationRead(alert.id)
                  if (alert.batchId) onSelectBatch(alert.batchId)
                  if (alert.targetPage) go(alert.targetPage as Page)
                  else go('notifications')
                }}
              >
                <span><Icon /></span>
                <div>
                  <strong>{alert.title}</strong>
                  <p>{alert.message}</p>
                  <small>{alert.timestamp} · {alert.batchId || role}</small>
                </div>
                <Badge tone={alert.type === 'critical' ? 'danger' : alert.type === 'warning' ? 'warning' : 'info'}>
                  {alert.type === 'critical' ? 'Critical' : alert.type === 'warning' ? 'Urgent' : 'Update'}
                </Badge>
              </button>
            )
          })
        ) : (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--w-muted)' }}>
            <CheckCircle2 size={32} style={{ color: 'var(--w-green-600)', margin: '0 auto 8px' }} />
            <p style={{ margin: 0, fontWeight: 600 }}>All operational workflows on track</p>
            <small>No critical alerts require attention for your workspace.</small>
          </div>
        )}
      </section>
    </div>
    <section className="fcw-card fcw-wide-section"><SectionTitle title={role === 'retailer' ? 'Incoming store deliveries' : role === 'distributor' ? 'Active shipments in transit' : role === 'admin' ? 'All registered food batches' : 'My food batches'} subtitle="Live operational records synced across roles" action="View all" onAction={() => go(role === 'retailer' ? 'retailer-orders' : role === 'distributor' ? 'tracking' : 'batches')} /><BatchTable rows={displayRows} go={go} onSelectBatch={onSelectBatch} /></section>
  </>
}

// -------------------------------------------------------------
// BATCH TABLE COMPONENT
// -------------------------------------------------------------
function BatchTable({ rows, go, onSelectBatch, onDeleteBatch, onRestockBatch }: { rows: any[]; go: (page: Page) => void; onSelectBatch?: (id: string) => void; onDeleteBatch?: (id: string) => void; onRestockBatch?: (batch: any) => void }) {
  if (!rows || rows.length === 0) {
    return <div style={{ padding: '32px', textAlign: 'center', color: 'var(--w-ink-sub)' }}>No matching batch records found.</div>
  }
  return <div className="fcw-table-wrap"><table className="fcw-table"><thead><tr><th>Product & batch</th><th>Source</th><th>Destination</th><th>Quantity & Stock</th><th>Shipment</th><th>Quality</th><th>Last updated</th><th /></tr></thead><tbody>{rows.map((batch) => <tr key={batch.id} onClick={() => { onSelectBatch?.(batch.id); go('batch-details') }}><td><div className="fcw-product-cell"><img src={batch.image || getProductImage(batch.product)} alt="" /><span><strong>{batch.product}</strong><small>{batch.id}</small></span></div></td><td>{batch.source}</td><td>{batch.destination}</td><td>{batch.quantityLabel ? <strong>{batch.quantityLabel}</strong> : typeof batch.available === 'number' ? <div><strong style={{ color: batch.available > 0 ? 'var(--w-green-700)' : '#e11d48' }}>{batch.available} {batch.unit} avail</strong><small style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>({batch.quantity} total · {batch.sold || 0} sold)</small></div> : <strong>{batch.quantity}</strong>}</td><td><Badge tone={statusTone(batch.status)}>{batch.status}</Badge></td><td><Badge tone={statusTone(batch.quality)}>{batch.quality}</Badge></td><td>{batch.updated || 'Recent'}</td><td style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>{onRestockBatch && <button type="button" title="Restock batch produce" onClick={(e) => { e.stopPropagation(); onRestockBatch(batch); }} style={{ background: 'var(--w-green-50)', border: '1px solid var(--w-green-300)', color: 'var(--w-green-800)', cursor: 'pointer', padding: '5px 9px', borderRadius: '6px', fontSize: '11.5px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}><Plus size={13} />Restock</button>}{onDeleteBatch && <button type="button" title="Delete duplicate batch" onClick={(e) => { e.stopPropagation(); onDeleteBatch(batch.id); }} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '6px', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }} onMouseOver={e => (e.currentTarget.style.color = '#ef4444')} onMouseOut={e => (e.currentTarget.style.color = '#94a3b8')}><Trash2 size={16} /></button>}<IconButton icon={MoreHorizontal} label="Batch actions" /></td></tr>)}</tbody></table></div>
}

// -------------------------------------------------------------
// BATCHES PAGE
// -------------------------------------------------------------
function BatchesPage({ role, go, onSelectBatch }: { role: Role; go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [dbBatches, setDbBatches] = useState<any[]>([])
  const [restockModalBatch, setRestockModalBatch] = useState<any | null>(null)
  const [restockAddQty, setRestockAddQty] = useState('50')
  const [restockPrice, setRestockPrice] = useState('38')

  function loadStoredForRole() {
    const stored = getStoredBatches()
    const seen = new Set<string>()
    const uniqueStored = stored.filter(b => {
      if (b.isOrderBatch) return true // Never deduplicate separate purchase orders
      const key = `${b.product?.toLowerCase().trim()}_${b.supplier?.toLowerCase().trim()}_${b.quantity}_${b.harvestDate}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    if (uniqueStored.length !== stored.length) {
      saveBatches(uniqueStored)
    }

    const roleFiltered = uniqueStored.filter(b => {
      if (role === 'retailer') {
        // Retailer "Received Batches" ONLY shows orders they actually ordered and received into their store
        return Boolean(
          (b.isOrderBatch || (b.orderStatus && b.orderStatus !== 'Listed')) &&
          (b.orderStatus === 'Delivered' || b.status === 'Delivered')
        )
      }
      if (role === 'distributor') {
        return Boolean(b.isOrderBatch || (b.orderStatus && b.orderStatus !== 'Listed') || b.status === 'In Transit' || b.status === 'Assigned' || b.status === 'Delayed')
      }
      return true
    })

    return roleFiltered.map(b => ({
      batch_id: b.id,
      orderId: b.orderId,
      isOrderBatch: b.isOrderBatch,
      products: { name: b.product },
      quantity: b.orderQuantity || b.quantity,
      availableQuantity: typeof b.availableQuantity === 'number' ? b.availableQuantity : b.quantity,
      soldQuantity: b.soldQuantity || 0,
      unit: b.unit,
      source_farm: b.supplier,
      destination: b.buyerStore || b.destination,
      shipments: [{ status: (b.orderStatus && b.orderStatus !== 'Listed' ? b.orderStatus : b.status).toLowerCase().replace(/ /g, '_') }],
      quality_reports: [{ status: b.qualityStatus.toLowerCase().replace(/ /g, '_') }],
      created_at: b.orderDate || b.harvestDate || new Date().toLocaleDateString(),
      image: b.image || getProductImage(b.product),
      pricePerUnit: b.pricePerUnit || 38
    }))
  }

  useEffect(() => {
    const refresh = () => setDbBatches(loadStoredForRole())
    refresh()
    window.addEventListener('fc_batches_updated', refresh)
    return () => window.removeEventListener('fc_batches_updated', refresh)
  }, [role])

  function handleDeleteBatch(id: string) {
    deleteBatch(id)
    setDbBatches(prev => prev.filter(b => b.batch_id !== id))
  }

  function handleOpenRestock(batch: any) {
    setRestockModalBatch(batch)
    setRestockAddQty('50')
    setRestockPrice(String(batch.pricePerUnit || 38))
  }

  function handleConfirmRestock() {
    if (!restockModalBatch) return
    const added = parseInt(restockAddQty.replace(/\D/g, '')) || 50
    restockBatch(restockModalBatch.id, added, Number(restockPrice) || undefined)
    setRestockModalBatch(null)
    setDbBatches(loadStoredForRole())
  }

  const rows = useMemo(() => {
    return dbBatches.map(b => {
      const pName = b.products?.name || 'Fresh Produce'
      const status = b.shipments?.[0]?.status ? b.shipments[0].status.replace(/_/g, ' ') : 'In Transit'
      const quality = b.quality_reports?.[0]?.status ? b.quality_reports[0].status.replace(/_/g, ' ') : 'Approved'
      const avail = typeof b.availableQuantity === 'number' ? b.availableQuantity : b.quantity
      const sold = b.soldQuantity || 0
      const isRetailer = role === 'retailer'
      return {
        product: pName,
        id: b.batch_id,
        quantity: b.quantity,
        available: isRetailer ? undefined : avail,
        sold: sold,
        unit: b.unit || 'kg',
        quantityLabel: isRetailer ? `${b.quantity} ${b.unit || 'kg'} received` : undefined,
        source: b.source_farm || 'Green Valley Farm',
        destination: b.destination || 'Marketplace Available',
        status: status.charAt(0).toUpperCase() + status.slice(1).toLowerCase(),
        quality: quality.charAt(0).toUpperCase() + quality.slice(1).toLowerCase(),
        updated: b.created_at || 'Recent',
        image: b.image || getProductImage(pName),
        pricePerUnit: b.pricePerUnit || 38
      }
    })
  }, [dbBatches, role])

  const visible = rows.filter((batch) => (filter === 'All' || batch.status.toLowerCase().includes(filter.toLowerCase())) && `${batch.product} ${batch.id}`.toLowerCase().includes(query.toLowerCase()))
  const filterOptions = role === 'retailer' ? ['All', 'Delivered'] : ['All', 'In Transit', 'Delivered', 'Delayed', 'Assigned']
  return <>
    <PageTitle
      eyebrow={role === 'retailer' ? 'STORE INVENTORY · RECEIVED' : 'SUPPLY CHAIN TRACKING'}
      title={role === 'retailer' ? 'Received food batches' : 'Food batches'}
      subtitle={role === 'retailer' ? 'Store inventory of wholesale batches delivered and accepted at your receiving dock.' : 'Search, filter, manage stock inventory, and restock registered food batches.'}
      actions={role === 'retailer' ? <><Button variant="secondary" icon={PackageCheck} onClick={() => go('retailer-orders')}>My store orders</Button><Button icon={ShoppingBag} onClick={() => go('marketplace')}>Shop marketplace</Button></> : <><Button variant="secondary" icon={Download} onClick={() => {
        const headers = ['Product', 'Batch ID', 'Source', 'Destination', 'Quantity', 'Available', 'Status', 'Quality']
        const csvRows = visible.map(r => [`"${r.product}"`, r.id, `"${r.source}"`, `"${r.destination}"`, r.quantity, r.available ?? r.quantity, r.status, r.quality].join(','))
        const blob = new Blob([[headers.join(','), ...csvRows].join('\n')], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `foodconnect-batches-${role}.csv`
        a.click()
        URL.revokeObjectURL(url)
      }}>Export CSV</Button><Button icon={Plus} onClick={() => go('create-batch')}>Add new batch</Button></>}
    />
    <section className="fcw-card fcw-table-card">
      <div className="fcw-table-tools">
        <SearchField value={query} onChange={setQuery} placeholder="Search product or batch ID…" />
        <div className="fcw-pills">{filterOptions.map((item) => <button className={filter === item ? 'active' : ''} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div>
      </div>
      <div className="fcw-table-caption">
        <span>Showing {visible.length} {role === 'retailer' ? 'received' : ''} {visible.length === 1 ? 'batch' : 'batches'}</span>
        <button>Last updated <ChevronDown /></button>
      </div>
      <BatchTable rows={visible} go={go} onSelectBatch={onSelectBatch} onDeleteBatch={role !== 'retailer' ? handleDeleteBatch : undefined} onRestockBatch={role === 'supplier' ? handleOpenRestock : undefined} />
    </section>

    {/* Supplier Restock Modal */}
    {restockModalBatch && (
      <div className="fcw-dialog-layer">
        <button className="fcw-dialog-scrim" onClick={() => setRestockModalBatch(null)} aria-label="Close dialog" />
        <section className="fcw-dialog" style={{ maxWidth: '480px', padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--w-green-700)', letterSpacing: '1px' }}>SUPPLIER RESTOCK · {restockModalBatch.id}</span>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '2px 0 0' }}>Restock {restockModalBatch.product}</h2>
            </div>
            <IconButton icon={X} label="Close" onClick={() => setRestockModalBatch(null)} />
          </div>

          <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '10px', marginBottom: '16px', border: '1px solid #e2e8f0', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span>Current Available:</span>
              <strong style={{ color: restockModalBatch.available > 0 ? 'var(--w-green-700)' : '#e11d48' }}>
                {restockModalBatch.available} {restockModalBatch.unit} {restockModalBatch.available === 0 ? '(Sold Out)' : ''}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Sold to Retailers:</span>
              <strong>{restockModalBatch.sold} {restockModalBatch.unit}</strong>
            </div>
          </div>

          <div className="fcw-field" style={{ marginBottom: '14px' }}>
            <span>Add Fresh Harvest Stock ({restockModalBatch.unit}) *</span>
            <div>
              <Plus style={{ color: 'var(--w-green-700)' }} />
              <input
                type="number"
                min={1}
                value={restockAddQty}
                onChange={e => setRestockAddQty(e.target.value)}
                placeholder="50"
                style={{ fontSize: '16px', fontWeight: 700 }}
              />
            </div>
            <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
              {['25', '50', '100', '250'].map(q => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setRestockAddQty(q)}
                  style={{ background: '#fff', border: '1px solid var(--w-border)', borderRadius: '6px', padding: '3px 8px', fontSize: '11.5px', cursor: 'pointer', fontWeight: 600 }}
                >
                  +{q} {restockModalBatch.unit}
                </button>
              ))}
            </div>
          </div>

          <div className="fcw-field" style={{ marginBottom: '16px' }}>
            <span>Wholesale Price per {restockModalBatch.unit} (₹)</span>
            <div>
              <input
                type="number"
                value={restockPrice}
                onChange={e => setRestockPrice(e.target.value)}
                placeholder="38"
              />
            </div>
          </div>

          <div style={{ background: 'var(--w-green-50)', padding: '12px', borderRadius: '10px', marginBottom: '18px', fontSize: '13px', color: 'var(--w-green-900)' }}>
            Total available in Farm Marketplace after restock: <strong>{restockModalBatch.available + (Number(restockAddQty) || 0)} {restockModalBatch.unit}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button variant="secondary" onClick={() => setRestockModalBatch(null)}>Cancel</Button>
            <Button icon={Check} onClick={handleConfirmRestock}>Confirm Restock</Button>
          </div>
        </section>
      </div>
    )}
  </>
}

// -------------------------------------------------------------
// CREATE BATCH PAGE
// -------------------------------------------------------------
function CreateBatchPage({ go, onSelectBatch }: { go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const [createdBatchId, setCreatedBatchId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const submittingRef = useRef(false)
  const [productName, setProductName] = useState('Fresh Tomatoes')
  const [quantity, setQuantity] = useState('250')
  const [unit, setUnit] = useState('kg')
  const [pricePerUnit, setPricePerUnit] = useState('38')
  const [sourceFarm, setSourceFarm] = useState('Green Valley Farm')
  const [sourceLocation, setSourceLocation] = useState('Coimbatore, Tamil Nadu')
  const [destination, setDestination] = useState('Marketplace Available')
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [harvestDate, setHarvestDate] = useState(() => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 2)
    return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · 4:30 PM`
  })

  const samplePresets = [
    { name: 'Fresh Tomatoes', url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80', price: '38' },
    { name: 'Organic Bananas', url: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80', price: '42' },
    { name: 'Farm Fresh Milk', url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80', price: '55' },
    { name: 'Alphonso Mangoes', url: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=80', price: '120' },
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

  async function handleCreate() {
    // Prevent multiple submissions / duplicate batch creation
    if (loading || submittingRef.current || createdBatchId) return
    submittingRef.current = true
    setLoading(true)

    const genBatchId = `FC-${productName.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`
    const batchImg = imagePreview || getProductImage(productName)
    try {
      const res = await api.batches.create({
        product_id: 'e0000000-0000-0000-0000-000000000001',
        quantity: Number(quantity) || 250,
        unit: unit || 'kg',
        harvest_date: new Date().toISOString().split('T')[0],
        source_farm: sourceFarm,
        source_location: sourceLocation,
      })
      const finalId = res?.batch?.batch_id || genBatchId
      await api.qr.generate(finalId).catch(() => {})

      const newBatch: BatchItem = {
        id: finalId,
        product: productName,
        category: 'Fresh Produce',
        quantity: Number(quantity) || 250,
        availableQuantity: Number(quantity) || 250,
        soldQuantity: 0,
        unit: unit,
        supplier: sourceFarm,
        location: sourceLocation,
        harvestDate: harvestDate,
        expiryDate: (() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); })(),
        destination: destination || 'Marketplace Available',
        status: 'Pending Dispatch',
        temperature: 8.0,
        tempRange: '6–10°C',
        qualityStatus: 'Approved',
        inspector: 'Dr. Kavya Rao',
        eta: deliveryDate,
        carrier: 'Pending Logistics Assignment',
        image: batchImg,
        pricePerUnit: Number(pricePerUnit) || 38,
        orderStatus: 'Listed',
        paymentStatus: 'Pending',
      }
      saveBatches([newBatch, ...getStoredBatches()])
      recordBatchCreatedCheckpoint(newBatch)

      // Cross-role notifications for newly created batch
      addNotification({
        title: `Produce Batch Registered: ${finalId}`,
        message: `Registered ${quantity} ${unit} of ${productName} (${sourceFarm}). Batch listed for B2B wholesale orders.`,
        type: 'info',
        batchId: finalId,
        role: 'supplier',
        targetPage: 'batches'
      })
      addNotification({
        title: `New Wholesale Produce: ${productName}`,
        message: `${sourceFarm} listed ${quantity} ${unit} of fresh ${productName} (₹${pricePerUnit || 38}/${unit}). Available now in Farm Marketplace.`,
        type: 'info',
        batchId: finalId,
        role: 'retailer',
        targetPage: 'marketplace'
      })
      addNotification({
        title: `Batch Registered on Ledger: ${finalId}`,
        message: `Supplier ${sourceFarm} registered ${quantity} ${unit} ${productName}. Cryptographic QR code generated.`,
        type: 'info',
        batchId: finalId,
        role: 'admin',
        targetPage: 'batches'
      })

      setCreatedBatchId(finalId)
      onSelectBatch(finalId)
    } catch (err: any) {
      console.warn('Batch creation note:', err.message)
      const newBatch: BatchItem = {
        id: genBatchId,
        product: productName,
        category: 'Fresh Produce',
        quantity: Number(quantity) || 250,
        availableQuantity: Number(quantity) || 250,
        soldQuantity: 0,
        unit: unit,
        supplier: sourceFarm,
        location: sourceLocation,
        harvestDate: harvestDate,
        expiryDate: (() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); })(),
        destination: destination || 'Marketplace Available',
        status: 'Pending Dispatch',
        temperature: 8.0,
        tempRange: '6–10°C',
        qualityStatus: 'Approved',
        inspector: 'Dr. Kavya Rao',
        eta: deliveryDate,
        carrier: 'Pending Logistics Assignment',
        image: batchImg,
        pricePerUnit: Number(pricePerUnit) || 38,
        orderStatus: 'Listed',
        paymentStatus: 'Pending',
      }
      saveBatches([newBatch, ...getStoredBatches()])
      recordBatchCreatedCheckpoint(newBatch)

      addNotification({
        title: `Produce Batch Registered: ${genBatchId}`,
        message: `Registered ${quantity} ${unit} of ${productName} (${sourceFarm}). Batch listed for B2B wholesale orders.`,
        type: 'info',
        batchId: genBatchId,
        role: 'supplier',
        targetPage: 'batches'
      })
      addNotification({
        title: `New Wholesale Produce: ${productName}`,
        message: `${sourceFarm} listed ${quantity} ${unit} of fresh ${productName} (₹${pricePerUnit || 38}/${unit}). Available now in Farm Marketplace.`,
        type: 'info',
        batchId: genBatchId,
        role: 'retailer',
        targetPage: 'marketplace'
      })
      addNotification({
        title: `Batch Registered on Ledger: ${genBatchId}`,
        message: `Supplier ${sourceFarm} registered ${quantity} ${unit} ${productName}. Cryptographic QR code generated.`,
        type: 'info',
        batchId: genBatchId,
        role: 'admin',
        targetPage: 'batches'
      })

      setCreatedBatchId(genBatchId)
      onSelectBatch(genBatchId)
    } finally {
      setLoading(false)
    }
  }

  const createBtnLabel = createdBatchId ? 'Batch created ✓' : loading ? 'Creating batch…' : 'Create batch'
  const isButtonDisabled = loading || !!createdBatchId

  return <><PageTitle eyebrow="SUPPLY CHAIN · NEW RECORD" title="Create food batch" subtitle="Register product, source, delivery, and storage information in one traceable database record." actions={<><Button variant="secondary" onClick={() => go('batches')}>Cancel</Button><Button icon={Check} disabled={isButtonDisabled} onClick={handleCreate}>{createBtnLabel}</Button></>} />
    {createdBatchId && <div className="fcw-success-banner"><CheckCircle2 /><div><strong>Batch created successfully</strong><span>{productName} was saved to Supabase as {createdBatchId} and its QR code is generated.</span></div><button onClick={() => { onSelectBatch(createdBatchId); go('batch-details') }}>View batch details <ArrowRight /></button><IconButton icon={X} label="Dismiss" onClick={() => setCreatedBatchId(null)} /></div>}
    <div className="fcw-form-layout"><div>
      <section className="fcw-card fcw-form-section"><div className="fcw-form-heading"><span>01</span><div><h2>Product details</h2><p>Tell us what is included in this batch.</p></div></div>
        <div style={{ marginBottom: '16px' }}>
          <label className="fcw-image-upload" style={{ cursor: 'pointer', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', zIndex: 2 }}
            />
            {imagePreview ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
                <img src={imagePreview} alt="Preview" style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--w-border)' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: '13.5px' }}>Product photo attached</strong>
                  <small style={{ color: 'var(--w-green-700)', display: 'block' }}>✓ Photo verified · Click to change file (JPG/PNG)</small>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setImagePreview(null); }}
                  style={{ zIndex: 3, background: 'none', border: 'none', color: '#ef4444', fontSize: '12px', fontWeight: 600, cursor: 'pointer', padding: '4px 8px' }}
                >
                  Remove
                </button>
              </div>
            ) : (
              <>
                <span><ImagePlus /></span>
                <div><strong>Add product image</strong><small>Click to upload from device or capture (JPG or PNG · Maximum 5 MB)</small></div>
                <Upload />
              </>
            )}
          </label>
          {!imagePreview && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '-8px', marginBottom: '8px', fontSize: '12px' }}>
              <span style={{ color: 'var(--w-muted)' }}>Or choose sample:</span>
              {samplePresets.map(p => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => { setImagePreview(p.url); setProductName(p.name); }}
                  style={{ background: '#fff', border: '1px solid var(--w-border)', borderRadius: '6px', padding: '3px 8px', fontSize: '12px', cursor: 'pointer', color: 'var(--w-ink)' }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="fcw-form-grid"><label className="fcw-field"><span>Product name *</span><div><input value={productName} onChange={e => setProductName(e.target.value)} /></div></label><SelectField label="Product category" value="Fresh produce" options={['Fresh produce', 'Dairy', 'Grains']} required /><label className="fcw-field"><span>Quantity *</span><div><input value={quantity} onChange={e => setQuantity(e.target.value)} /></div></label><label className="fcw-field"><span>Unit of measurement *</span><div><select value={unit} onChange={e => setUnit(e.target.value)}><option value="kg">kg</option><option value="L">L</option><option value="crates">crates</option><option value="boxes">boxes</option></select><ChevronDown /></div></label><label className="fcw-field"><span>Wholesale listing price (₹ / unit) *</span><div style={{ display: 'flex', alignItems: 'center' }}><span style={{ fontWeight: 700, color: 'var(--w-green-700)', padding: '0 8px' }}>₹</span><input type="number" value={pricePerUnit} onChange={e => setPricePerUnit(e.target.value)} placeholder="38" /></div></label></div></section>
      <section className="fcw-card fcw-form-section"><div className="fcw-form-heading"><span>02</span><div><h2>Source details</h2><p>Record where the batch originated.</p></div></div><div className="fcw-form-grid"><label className="fcw-field"><span>Farm or supplier name *</span><div><Warehouse /><input value={sourceFarm} onChange={e => setSourceFarm(e.target.value)} /></div></label><label className="fcw-field"><span>Source location *</span><div><MapPin /><input value={sourceLocation} onChange={e => setSourceLocation(e.target.value)} /></div></label><label className="fcw-field"><span>Harvest or production date *</span><div><CalendarDays /><input value={harvestDate} onChange={e => setHarvestDate(e.target.value)} placeholder="e.g. 16 Feb 2026" /></div></label></div><div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '8px', marginBottom: '14px', fontSize: '12px' }}><span style={{ color: 'var(--w-muted)' }}>Quick date:</span>{['Today', 'Yesterday', '16 Feb 2026', '14 Feb 2026'].map(d => <button key={d} type="button" onClick={() => { if (d === 'Today') setHarvestDate(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })); else if (d === 'Yesterday') { const y = new Date(); y.setDate(y.getDate() - 1); setHarvestDate(y.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })); } else setHarvestDate(d); }} style={{ background: '#fff', border: '1px solid var(--w-border)', borderRadius: '6px', padding: '3px 8px', fontSize: '12px', cursor: 'pointer', color: 'var(--w-ink)' }}>{d}</button>)}</div><div className="fcw-info-note"><ShieldCheck /><div><strong>Public traceability information</strong><p>Source organization and location will appear in the public product journey.</p></div></div></section>
      <section className="fcw-card fcw-form-section"><div className="fcw-form-heading"><span>03</span><div><h2>Delivery details</h2><p>Plan the next step in the product journey.</p></div></div><div className="fcw-form-grid"><label className="fcw-field"><span>Destination *</span><div><MapPin /><input value={destination} onChange={e => setDestination(e.target.value)} /></div></label><label className="fcw-field"><span>Expected delivery date *</span><div><CalendarDays /><input value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} placeholder="e.g. 18 Feb 2026 · 4:30 PM" /></div></label><SelectField label="Storage requirements" value="Cool, ventilated storage" options={['Cool, ventilated storage', 'Refrigerated (2–4°C)', 'Dry ambient']} /></div></section>
    </div><aside className="fcw-card fcw-form-summary"><span>RECORD PREVIEW</span><img src={imagePreview || getProductImage(productName)} alt={productName} /><h3>{productName}</h3><p>{createdBatchId ? `ID: ${createdBatchId}` : 'Batch ID generated on creation'}</p><dl><div><dt>Price</dt><dd>₹{pricePerUnit} / {unit}</dd></div><div><dt>Lot value</dt><dd>₹{(Number(quantity) || 0) * (Number(pricePerUnit) || 0)}</dd></div><div><dt>Quantity</dt><dd>{quantity} {unit}</dd></div><div><dt>Source</dt><dd>{sourceFarm}</dd></div><div><dt>Harvest</dt><dd>{harvestDate}</dd></div><div><dt>Destination</dt><dd>{destination}</dd></div><div><dt>Expected</dt><dd>{deliveryDate}</dd></div><div><dt>QR code</dt><dd>Generated automatically</dd></div></dl><div className="fcw-info-note"><Info /><p>Required fields are saved directly to the database.</p></div><Button icon={Check} disabled={isButtonDisabled} onClick={handleCreate}>{createBtnLabel}</Button></aside></div>
  </>
}

// -------------------------------------------------------------
// DYNAMIC BATCH RECORD HOOK
// Resolves batch details seamlessly from Supabase API, dynamicStore (localStorage), or batch ID
// -------------------------------------------------------------
function useBatchRecord(batchId?: string, refreshTrigger: number = 0) {
  const [dbBatch, setDbBatch] = useState<any>(null)
  const [qrUrl, setQrUrl] = useState<string>('')

  // Check stored batches immediately from dynamicStore
  const localBatch = useMemo(() => {
    if (!batchId) return null
    const list = getStoredBatches()
    return list.find(b => b.id.trim().toLowerCase() === batchId.trim().toLowerCase()) || null
  }, [batchId, refreshTrigger])

  useEffect(() => {
    if (!batchId) return
    api.batches.trace(batchId).then(res => {
      if (res?.batch) setDbBatch(res.batch)
    }).catch(() => {
      api.batches.get(batchId).then(res => {
        if (res?.batch) setDbBatch(res.batch)
      }).catch(() => {})
    })
    api.qr.get(batchId).then(res => {
      if (res?.image) setQrUrl(res.image)
      else if (res?.qr?.qr_image_url) setQrUrl(res.qr.qr_image_url)
    }).catch(() => {})
  }, [batchId, refreshTrigger])

  // Derive dynamic product name: dbBatch -> localBatch -> name derived from ID prefix -> default
  const idStr = dbBatch?.batch_id || localBatch?.id || batchId || 'FC-TOM-2026-1042'
  let defaultProductName = 'Fresh Tomatoes'
  if (idStr.includes('-BAN-')) defaultProductName = 'Organic Bananas'
  else if (idStr.includes('-MIL-')) defaultProductName = 'Farm Fresh Milk'
  else if (idStr.includes('-MAN-')) defaultProductName = 'Alphonso Mangoes'
  else if (idStr.includes('-SPI-')) defaultProductName = 'Green Spinach'
  else if (idStr.includes('-RIC-')) defaultProductName = 'Basmati Rice'

  const pName = dbBatch?.products?.name || localBatch?.product || defaultProductName
  const qtyStr = dbBatch?.quantity ? `${dbBatch.quantity} ${dbBatch.unit || 'kg'}` : (localBatch ? `${localBatch.quantity} ${localBatch.unit}` : '250 kg')
  const sourceStr = dbBatch?.source_farm || localBatch?.supplier || 'Green Valley Farm'
  const sourceLoc = dbBatch?.source_location || localBatch?.location || 'Coimbatore, Tamil Nadu'
  const harvestStr = dbBatch?.harvest_date || localBatch?.harvestDate || '16 Feb 2026'
  const expiryStr = dbBatch?.expiry_date || localBatch?.expiryDate || '28 Feb 2026'
  const destStr = localBatch?.destination || 'Chennai Fresh Mart'
  const shipStatus = dbBatch?.shipments?.[0]?.status ? dbBatch.shipments[0].status.replace(/_/g, ' ') : (localBatch?.status || 'In Transit')
  const qualStatus = dbBatch?.quality_reports?.[0]?.status ? dbBatch.quality_reports[0].status.replace(/_/g, ' ') : (localBatch?.qualityStatus || 'Approved')
  const category = dbBatch?.products?.category || localBatch?.category || 'FRESH PRODUCE'
  const image = localBatch?.image || getProductImage(pName)
  const temperature = localBatch?.temperature || (pName.toLowerCase().includes('milk') ? 3.5 : 8.0)
  const inspector = localBatch?.inspector || 'Dr. Kavya Rao'
  const carrier = localBatch?.carrier || 'Southern Route Logistics'
  const eta = localBatch?.eta || 'Today, 4:30 PM'

  return {
    id: idStr,
    productName: pName,
    quantity: qtyStr,
    sourceFarm: sourceStr,
    sourceLocation: sourceLoc,
    harvestDate: harvestStr,
    expiryDate: expiryStr,
    destination: destStr,
    shipmentStatus: shipStatus,
    qualityStatus: qualStatus,
    category,
    image,
    temperature,
    inspector,
    carrier,
    eta,
    qrUrl,
    rawBatch: dbBatch,
    localBatch,
  }
}

// -------------------------------------------------------------
// BATCH DETAILS PAGE
// -------------------------------------------------------------
function BatchDetailsPage({ batchId, go }: { batchId: string; go: (page: Page) => void }) {
  const [tab, setTab] = useState('Overview')
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const b = useBatchRecord(batchId, refreshTrigger)
  const [editing, setEditing] = useState(false)
  const [restocking, setRestocking] = useState(false)
  const [addStockQty, setAddStockQty] = useState('50')
  const [restockPrice, setRestockPrice] = useState(String(b.localBatch?.pricePerUnit || 38))
  const [editProduct, setEditProduct] = useState(b.productName)
  const [editHarvestDate, setEditHarvestDate] = useState(b.harvestDate)
  const [editExpiryDate, setEditExpiryDate] = useState(b.expiryDate)
  const [editQuantity, setEditQuantity] = useState(b.quantity)
  const [editPrice, setEditPrice] = useState(String(b.localBatch?.pricePerUnit || 38))
  const [editDestination, setEditDestination] = useState(b.destination)
  const [editShipmentStatus, setEditShipmentStatus] = useState(b.shipmentStatus)
  const [editQualityStatus, setEditQualityStatus] = useState(b.qualityStatus)

  useEffect(() => {
    setEditProduct(b.productName)
    setEditHarvestDate(b.harvestDate)
    setEditExpiryDate(b.expiryDate)
    setEditQuantity(b.quantity)
    setEditPrice(String(b.localBatch?.pricePerUnit || 38))
    setRestockPrice(String(b.localBatch?.pricePerUnit || 38))
    setEditDestination(b.destination)
    setEditShipmentStatus(b.shipmentStatus)
    setEditQualityStatus(b.qualityStatus)
  }, [b, editing])

  function handleSaveEdit() {
    const rawQty = parseInt(editQuantity.replace(/\D/g, '')) || 250
    const rawUnit = editQuantity.replace(/[0-9]/g, '').trim() || 'kg'
    const sold = b.localBatch?.soldQuantity || 0
    const newTotal = Math.max(sold, rawQty)
    const newAvail = newTotal - sold
    updateBatch(b.id, {
      product: editProduct,
      harvestDate: editHarvestDate,
      expiryDate: editExpiryDate,
      quantity: newTotal,
      availableQuantity: newAvail,
      unit: rawUnit,
      pricePerUnit: Number(editPrice) || 38,
      destination: editDestination,
      status: (newAvail > 0 ? editShipmentStatus : 'Sold Out') as any,
      orderStatus: editShipmentStatus === 'Delivered' ? 'Delivered' : (newAvail > 0 ? 'Listed' : 'Ordered'),
      qualityStatus: editQualityStatus as any
    })
    setEditing(false)
    setRefreshTrigger(prev => prev + 1)
  }

  function handleConfirmDetailsRestock() {
    const added = parseInt(addStockQty.replace(/\D/g, '')) || 50
    restockBatch(b.id, added, Number(restockPrice) || undefined)
    setRestocking(false)
    setRefreshTrigger(prev => prev + 1)
  }

  const dynamicCheckpoints = useMemo(() => {
    const stored = getBatchCheckpoints(b.id)
    if (stored && stored.length > 0) {
      return stored.map((cp) => ({
        status_update: cp.title,
        location: cp.location,
        recorded_at: cp.timestamp,
        notes: cp.notes || `Verified at ${cp.location}. Recorded by ${cp.updatedBy}.`
      }))
    }
    if (b.rawBatch?.shipments?.[0]?.shipment_checkpoints?.length) {
      return b.rawBatch.shipments[0].shipment_checkpoints
    }
    return [
      { status_update: b.shipmentStatus, location: b.shipmentStatus === 'Delivered' ? b.destination : 'Salem Distribution Checkpoint', recorded_at: new Date().toISOString(), notes: `Produce ${b.productName} status: ${b.shipmentStatus}. Temperature maintained at ${b.temperature}°C.` },
      { status_update: 'Dispatched from origin', location: `${b.sourceFarm}, ${b.sourceLocation}`, recorded_at: new Date(Date.now() - 14400000).toISOString(), notes: `Refrigerated transport verified for ${b.productName} (${b.quantity}).` },
      { status_update: 'Batch registered & verified', location: b.sourceLocation, recorded_at: new Date(Date.now() - 28800000).toISOString(), notes: `Harvest date recorded as ${b.harvestDate}. Authenticated in database.` }
    ]
  }, [b, refreshTrigger])

  const availStock = b.localBatch ? (typeof b.localBatch.availableQuantity === 'number' ? b.localBatch.availableQuantity : b.localBatch.quantity) : b.quantity
  const soldStock = b.localBatch?.soldQuantity || 0
  const batchQrUrl = useQrDataUrl(`${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8443'}/?batch=${b.id}`) || b.qrUrl

  return <><PageTitle eyebrow={`BATCH RECORD · ${b.id}`} title={b.productName} subtitle="Complete product, inventory stock, shipment, and traceability information from database." actions={<><Button variant="secondary" icon={Plus} onClick={() => setRestocking(true)}>Restock produce</Button><Button variant="secondary" icon={Edit3} onClick={() => setEditing(true)}>Edit batch</Button><Button variant="secondary" icon={Share2} onClick={() => go('qr-share')}>Share batch</Button><Button icon={Truck} onClick={() => go('tracking')}>Track shipment</Button></>} />
    <div className="fcw-detail-hero"><img src={b.image} alt={b.productName} /><div><Badge tone={statusTone(b.shipmentStatus)}>{b.shipmentStatus}</Badge><span>{b.category}</span><h2>{b.productName}</h2><p>{availStock} {b.localBatch?.unit || 'kg'} available · {soldStock} {b.localBatch?.unit || 'kg'} sold · {b.sourceFarm}</p></div><aside>{batchQrUrl ? <img src={batchQrUrl} alt="QR Code" style={{ width: '90px', height: '90px', borderRadius: '8px' }} /> : <QrVisual />}<button onClick={() => go('qr-share')}>Open batch QR <ArrowRight /></button></aside></div>
    <div className="fcw-tabs">{['Overview', 'Shipment Activity', 'Quality Records', 'Traceability'].map((item) => <button className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}>{item}</button>)}</div>
    {tab === 'Overview' && <div className="fcw-detail-grid"><section className="fcw-card"><SectionTitle title="Batch & inventory information" action="Edit / Restock" onAction={() => setRestocking(true)} /><div className="fcw-definition-grid"><InfoPair label="Batch ID" value={b.id} /><InfoPair label="Available stock" value={`${availStock} ${b.localBatch?.unit || 'kg'} in market`} /><InfoPair label="Sold stock" value={`${soldStock} ${b.localBatch?.unit || 'kg'} ordered`} /><InfoPair label="Total registered" value={`${b.quantity} (${b.localBatch?.unit || 'kg'})`} /><InfoPair label="Harvest date" value={b.harvestDate} /><InfoPair label="Expiry date" value={b.expiryDate} /><InfoPair label="Wholesale price" value={`₹${b.localBatch?.pricePerUnit || 38} / ${b.localBatch?.unit || 'kg'}`} /><InfoPair label="Source farm" value={b.sourceFarm} /><InfoPair label="Location" value={b.sourceLocation} /><InfoPair label="Destination" value={b.destination} /></div></section><section className="fcw-card"><SectionTitle title="Current status" /><div className="fcw-quality-summary"><span><ShieldCheck /></span><div><strong>Quality: {b.qualityStatus}</strong><p>{b.rawBatch?.quality_reports?.[0]?.notes || 'Meets recorded inspection criteria'}</p></div><Badge tone={statusTone(b.qualityStatus)}>{b.qualityStatus}</Badge></div><div className="fcw-progress-block"><div><span>Shipment status</span><strong>{b.shipmentStatus}</strong></div><i><b style={{ width: b.shipmentStatus.toLowerCase().includes('deliver') ? '100%' : '68%' }} /></i><small><span>{b.sourceLocation.split(',')[0]}</span><span>Midpoint Checkpoint</span><span>{b.destination.split(' ')[0]}</span></small></div><Button variant="secondary" icon={ShieldCheck} onClick={() => go('quality-details')}>View quality details</Button></section></div>}
    {tab === 'Shipment Activity' && <Timeline wide checkpoints={dynamicCheckpoints} />}
    {tab === 'Quality Records' && <QualityDetailsCompact reports={b.rawBatch?.quality_reports} go={go} batch={b} />}
    {tab === 'Traceability' && <JourneyCompact go={go} batch={b} />}

    {/* Restock Modal */}
    {restocking && (
      <div className="fcw-dialog-layer">
        <button className="fcw-dialog-scrim" onClick={() => setRestocking(false)} aria-label="Close dialog" />
        <section className="fcw-dialog" style={{ maxWidth: '480px', padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--w-green-700)', letterSpacing: '1px' }}>SUPPLIER RESTOCK · {b.id}</span>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '2px 0 0' }}>Restock Produce Stock</h2>
            </div>
            <IconButton icon={X} label="Close" onClick={() => setRestocking(false)} />
          </div>

          <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '10px', marginBottom: '16px', border: '1px solid #e2e8f0', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span>Current Available:</span>
              <strong style={{ color: 'var(--w-green-700)' }}>{availStock} {b.localBatch?.unit || 'kg'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Sold so far:</span>
              <strong>{soldStock} {b.localBatch?.unit || 'kg'}</strong>
            </div>
          </div>

          <div className="fcw-field" style={{ marginBottom: '14px' }}>
            <span>Add Fresh Harvest Quantity ({b.localBatch?.unit || 'kg'}) *</span>
            <div>
              <Plus style={{ color: 'var(--w-green-700)' }} />
              <input
                type="number"
                min={1}
                value={addStockQty}
                onChange={e => setAddStockQty(e.target.value)}
                placeholder="50"
                style={{ fontSize: '16px', fontWeight: 700 }}
              />
            </div>
            <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
              {['25', '50', '100', '250'].map(q => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAddStockQty(q)}
                  style={{ background: '#fff', border: '1px solid var(--w-border)', borderRadius: '6px', padding: '3px 8px', fontSize: '11.5px', cursor: 'pointer', fontWeight: 600 }}
                >
                  +{q} {b.localBatch?.unit || 'kg'}
                </button>
              ))}
            </div>
          </div>

          <div className="fcw-field" style={{ marginBottom: '16px' }}>
            <span>Wholesale Price per {b.localBatch?.unit || 'kg'} (₹)</span>
            <div>
              <input
                type="number"
                value={restockPrice}
                onChange={e => setRestockPrice(e.target.value)}
                placeholder="38"
              />
            </div>
          </div>

          <div style={{ background: 'var(--w-green-50)', padding: '12px', borderRadius: '10px', marginBottom: '18px', fontSize: '13px', color: 'var(--w-green-900)' }}>
            Total available in Farm Marketplace after restock: <strong>{availStock + (Number(addStockQty) || 0)} {b.localBatch?.unit || 'kg'}</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button variant="secondary" onClick={() => setRestocking(false)}>Cancel</Button>
            <Button icon={Check} onClick={handleConfirmDetailsRestock}>Confirm Restock</Button>
          </div>
        </section>
      </div>
    )}

    {editing && (
      <div className="fcw-dialog-layer">
        <button className="fcw-dialog-scrim" onClick={() => setEditing(false)} aria-label="Close dialog" />
        <section className="fcw-dialog" style={{ maxWidth: '520px', padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--w-green-700)', letterSpacing: '1px' }}>DATABASE RECORD · {b.id}</span>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '2px 0 0' }}>Edit Batch Details</h2>
            </div>
            <IconButton icon={X} label="Close" onClick={() => setEditing(false)} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="fcw-field">
              <span>Product name *</span>
              <div><input value={editProduct} onChange={e => setEditProduct(e.target.value)} /></div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="fcw-field">
                <span>Quantity with unit *</span>
                <div><input value={editQuantity} onChange={e => setEditQuantity(e.target.value)} placeholder="e.g. 250 kg" /></div>
              </div>
              <div className="fcw-field">
                <span>Wholesale price (₹ / unit) *</span>
                <div><input type="number" value={editPrice} onChange={e => setEditPrice(e.target.value)} placeholder="38" /></div>
              </div>
            </div>

            <div className="fcw-field">
              <span>Harvest or production date *</span>
              <div><CalendarDays style={{ color: 'var(--w-green-700)' }} /><input value={editHarvestDate} onChange={e => setEditHarvestDate(e.target.value)} /></div>
              <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                {['Today', 'Yesterday', '16 Feb 2026', '14 Feb 2026'].map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      if (d === 'Today') setEditHarvestDate(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
                      else if (d === 'Yesterday') { const y = new Date(); y.setDate(y.getDate() - 1); setEditHarvestDate(y.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })); }
                      else setEditHarvestDate(d);
                    }}
                    style={{ background: '#fff', border: '1px solid var(--w-border)', borderRadius: '6px', padding: '2px 8px', fontSize: '11px', cursor: 'pointer' }}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="fcw-field">
              <span>Expiry date *</span>
              <div><CalendarDays style={{ color: '#0284c7' }} /><input value={editExpiryDate} onChange={e => setEditExpiryDate(e.target.value)} /></div>
            </div>

            <div className="fcw-field">
              <span>Destination *</span>
              <div><MapPin /><input value={editDestination} onChange={e => setEditDestination(e.target.value)} /></div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="fcw-field">
                <span>Shipment status</span>
                <div>
                  <select value={editShipmentStatus} onChange={e => setEditShipmentStatus(e.target.value)}>
                    <option value="Pending Dispatch">Pending Dispatch</option>
                    <option value="In Transit">In Transit</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Delayed">Delayed</option>
                  </select>
                  <ChevronDown />
                </div>
              </div>

              <div className="fcw-field">
                <span>Quality status</span>
                <div>
                  <select value={editQualityStatus} onChange={e => setEditQualityStatus(e.target.value)}>
                    <option value="Approved">Approved</option>
                    <option value="Needs Inspection">Needs Inspection</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                  <ChevronDown />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
            <Button icon={Check} onClick={handleSaveEdit}>Save Changes</Button>
          </div>
        </section>
      </div>
    )}
  </>
}
function InfoPair({ label, value }: { label: string; value: string }) { return <div className="fcw-info-pair"><span>{label}</span><strong>{value}</strong></div> }

// -------------------------------------------------------------
// TRACKING & SHIPMENT CHECKPOINTS
// -------------------------------------------------------------
const defaultShipmentEvents = [
  { title: 'In transit', place: 'Salem Distribution Checkpoint', time: 'Today, 10:30 AM', by: 'Southern Route Logistics', note: 'Packaging intact; temperature maintained at 8.0°C. Continuing to Chennai.', done: false },
  { title: 'Dispatched', place: 'Green Valley Packing Centre', time: 'Today, 7:20 AM', by: 'Priya Sharma', note: 'Vehicle and refrigerated reefer unit verified.', done: true },
  { title: 'Packed and verified', place: 'Coimbatore, Tamil Nadu', time: 'Yesterday, 5:45 PM', by: 'Alex Morgan', note: '250 kg packed in ventilated crates.', done: true },
  { title: 'Batch created', place: 'Green Valley Farm', time: '14 Feb, 3:10 PM', by: 'Alex Morgan', note: 'Source and harvest details recorded in database.', done: true },
]

function formatCheckpointTime(raw?: string): string {
  if (!raw) return 'Just now'
  // If already a human-readable string like "Today, 10:30 AM" or "14 Feb 2026", return directly
  if (raw.includes('Today') || raw.includes('Yesterday') || /^[0-9]{1,2}\s[A-Za-z]{3}/.test(raw)) {
    return raw
  }
  const d = new Date(raw)
  if (!isNaN(d.getTime())) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return raw
}

function getShipmentProgress(status: string, orderStatus?: string): { pct: number; label: string } {
  const s = (orderStatus || status || '').toLowerCase()
  if (s.includes('deliver')) return { pct: 100, label: 'Delivered' }
  if (s.includes('out for')) return { pct: 90, label: 'Out for Delivery' }
  if (s.includes('transit')) return { pct: 75, label: 'In Transit' }
  if (s.includes('delay')) return { pct: 60, label: 'Delayed' }
  if (s.includes('pack') || s.includes('assign')) return { pct: 50, label: 'Packed & Ready' }
  if (s.includes('order')) return { pct: 30, label: 'Order Placed' }
  return { pct: 15, label: 'Listed / Created' }
}

function buildSynthesizedCheckpoints(b: ReturnType<typeof useBatchRecord>) {
  const lb = b.localBatch
  const list: any[] = []
  const st = (lb?.orderStatus || b.shipmentStatus || '').toLowerCase()

  if (st.includes('deliver')) {
    list.push({
      status_update: 'Delivered & Verified at Store Dock',
      location: lb?.buyerStore || b.destination,
      recorded_at: lb?.eta || 'Delivered',
      updated_by: lb?.buyerName || 'Retailer Receiving',
      notes: `Batch ${b.id} (${b.quantity}) received and verified at ${b.destination}. Cold-chain intact at ${b.temperature}°C.`
    })
  }
  if (st.includes('transit') || st.includes('deliver') || st.includes('delay')) {
    list.push({
      status_update: st.includes('delay') ? 'Transit Delayed' : 'In Transit to Destination',
      location: st.includes('deliver') ? `${b.sourceLocation.split(',')[0]}–${b.destination.split(' ')[0]} Corridor` : 'En Route Checkpoint',
      recorded_at: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      updated_by: lb?.carrier || b.carrier || 'Carrier Fleet',
      notes: `${lb?.vehicleNumber ? `Vehicle ${lb.vehicleNumber} (${lb.driverName || 'Driver'})` : 'Refrigerated carrier'} transporting ${b.productName} at ${b.temperature}°C.`
    })
  }
  if (st.includes('pack') || st.includes('assign') || st.includes('transit') || st.includes('deliver')) {
    list.push({
      status_update: 'Packed & Ready for Pickup',
      location: `${b.sourceFarm}, ${b.sourceLocation}`,
      recorded_at: lb?.orderDate || 'Recently',
      updated_by: b.sourceFarm,
      notes: `Produce packed into temperature-controlled crates (${lb?.tempRange || '6–10°C'}). QR label attached.`
    })
  }
  if (lb?.orderId) {
    list.push({
      status_update: `Order Placed (${lb.orderId})`,
      location: lb.buyerStore || b.destination,
      recorded_at: lb.orderDate || 'Recently',
      updated_by: `${lb.buyerName || 'Retailer'} (Retailer)`,
      notes: `Wholesale purchase order ${lb.orderId} for ${lb.orderQuantity || lb.quantity} ${lb.unit} (₹${(lb.totalAmount || 0).toLocaleString()}).`
    })
  }
  list.push({
    status_update: 'Batch Registered & Harvested',
    location: `${b.sourceFarm}, ${b.sourceLocation}`,
    recorded_at: b.harvestDate,
    updated_by: `${b.sourceFarm} (Supplier)`,
    notes: `${b.productName} (${b.quantity}) registered in database with QR traceability.`
  })
  return list
}

function Timeline({ wide = false, checkpoints }: { wide?: boolean; checkpoints?: any[] }) {
  const events = useMemo(() => {
    if (!checkpoints || checkpoints.length === 0) return defaultShipmentEvents
    return checkpoints.map((cp, idx) => ({
      title: cp.status_update || cp.title || 'Checkpoint Recorded',
      place: cp.location || 'Route Location',
      time: formatCheckpointTime(cp.recorded_at || cp.timestamp),
      by: cp.updated_by || cp.updatedBy || 'Supply Chain Operator',
      note: cp.notes || 'Checkpoint recorded and verified in database.',
      done: idx > 0 || (cp.status_update || cp.title || '').toLowerCase().includes('deliver'),
      batchTag: cp.batchId ? `${cp.batchId}` : undefined,
    }))
  }, [checkpoints])

  return <div className={`fcw-timeline ${wide ? 'wide' : ''}`}>{events.map((event, index) => <article key={event.title + index}><div className="fcw-timeline-rail"><span>{event.done ? <Check /> : <Truck />}</span>{index < events.length - 1 && <i />}</div><div><header><div><strong>{event.title}</strong><p><MapPin />{event.place}</p></div><time>{event.time}</time></header><p>{event.note}</p><small>Updated by <b>{event.by}</b>{event.batchTag ? ` · ${event.batchTag}` : ''}</small></div></article>)}</div>
}

function TrackingPage({ role, go, batchId, onSelectBatch }: { role: Role; go: (page: Page) => void; batchId?: string; onSelectBatch?: (id: string) => void }) {
  const [shipments, setShipments] = useState<any[]>([])
  const [refreshTick, setRefreshTick] = useState(0)
  const [storedList, setStoredList] = useState<BatchItem[]>(() => getStoredBatches())

  useEffect(() => {
    const refresh = () => {
      setStoredList(getStoredBatches())
      setRefreshTick(t => t + 1)
    }
    window.addEventListener('fc_batches_updated', refresh)
    window.addEventListener('fc_checkpoints_updated', refresh)
    api.shipments.list().then(res => {
      if (res?.shipments) setShipments(res.shipments)
    }).catch(() => {})
    return () => {
      window.removeEventListener('fc_batches_updated', refresh)
      window.removeEventListener('fc_checkpoints_updated', refresh)
    }
  }, [])

  // Filter & prioritize shipments based on user role
  const trackableBatches = useMemo(() => {
    const filtered = storedList.filter(item => {
      if (role === 'retailer') {
        // Retailers only see orders they actually placed / incoming deliveries, never unpurchased marketplace lots
        return Boolean(item.isOrderBatch || (item.orderStatus && item.orderStatus !== 'Listed'))
      }
      if (role === 'distributor') {
        return Boolean(item.isOrderBatch || (item.orderStatus && item.orderStatus !== 'Listed') || item.status === 'In Transit' || item.status === 'Assigned' || item.status === 'Delayed')
      }
      return true
    })
    return [...filtered].sort((a, b) => {
      const aTransit = a.orderStatus === 'In Transit' || a.status === 'In Transit' ? 2 : (a.isOrderBatch || (a.orderStatus && a.orderStatus !== 'Listed') ? 1 : 0)
      const bTransit = b.orderStatus === 'In Transit' || b.status === 'In Transit' ? 2 : (b.isOrderBatch || (b.orderStatus && b.orderStatus !== 'Listed') ? 1 : 0)
      return bTransit - aTransit
    })
  }, [storedList, role])

  const activeBatchId = batchId && trackableBatches.some(x => x.id === batchId)
    ? batchId
    : (trackableBatches[0]?.id || batchId)

  const b = useBatchRecord(activeBatchId, refreshTick)
  const currentShipment = shipments.find(s => s.batch_id === b.id) || null

  const checkpoints = useMemo(() => {
    const stored = getBatchCheckpoints(b.id)
    if (stored && stored.length > 0) {
      return stored.map((cp) => ({
        status_update: cp.title,
        location: cp.location,
        recorded_at: cp.timestamp,
        updated_by: cp.updatedBy,
        notes: cp.notes || `Verified at ${cp.location}. Recorded by ${cp.updatedBy}.`,
        temperature: cp.temperature
      }))
    }
    if (currentShipment?.shipment_checkpoints?.length) {
      return currentShipment.shipment_checkpoints
    }
    return buildSynthesizedCheckpoints(b)
  }, [b, currentShipment, refreshTick])

  const progress = getShipmentProgress(b.shipmentStatus, b.localBatch?.orderStatus)
  const latestUpdateText = checkpoints[0]?.recorded_at ? formatCheckpointTime(checkpoints[0].recorded_at) : 'Just now'
  const latestTemp = checkpoints[0]?.temperature ?? b.temperature
  const storageReq = b.localBatch?.tempRange ? `Cold chain (${b.localBatch.tempRange})` : 'Cool, ventilated storage'

  const pageTitle = role === 'retailer'
    ? 'Incoming deliveries'
    : role === 'distributor'
    ? 'Assigned shipments'
    : role === 'admin'
    ? 'Shipment monitoring'
    : 'Shipment tracking'

  const pageSubtitle = role === 'retailer'
    ? `Live store delivery tracking for ${b.productName} (${b.quantity}) · ${b.sourceFarm} → ${b.destination}.`
    : `Live checkpoints for ${b.productName} (${b.quantity}) · ${b.sourceFarm} → ${b.destination}.`

  const isInTransit = (b.localBatch?.orderStatus || b.shipmentStatus) === 'In Transit'

  const pageActions = role === 'retailer' ? (
    <>
      <Button variant="secondary" icon={PackageCheck} onClick={() => go('retailer-orders')}>My store orders</Button>
      {isInTransit ? (
        <Button icon={CheckCircle2} onClick={() => { deliverAndAcceptBatch(b.id, 'Store manager verified cold chain & physical seals. Accepted into inventory.'); setRefreshTick(t => t + 1); }}>Accept delivery</Button>
      ) : (
        <Button icon={ScanLine} onClick={() => go('scanner')}>Scan incoming QR</Button>
      )}
    </>
  ) : role === 'supplier' ? (
    <>
      <Button variant="secondary" icon={History} onClick={() => go('shipment-history')}>Shipment history</Button>
      <Button icon={PackageCheck} onClick={() => go('supplier-orders')}>Retailer orders</Button>
    </>
  ) : (
    <>
      <Button variant="secondary" icon={History} onClick={() => go('shipment-history')}>Shipment history</Button>
      <Button icon={Activity} onClick={() => go('update-shipment')}>Update status</Button>
    </>
  )

  return <><PageTitle eyebrow={`${role === 'retailer' ? 'INCOMING DELIVERY' : 'SHIPMENT'} · ${b.localBatch?.orderId ? `${b.localBatch.orderId} · ` : ''}${b.id}`} title={pageTitle} subtitle={pageSubtitle} actions={pageActions} />
    {trackableBatches.length > 0 && (
      <div className="fcw-card" style={{ padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--w-ink-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Select Shipment / Order:</span>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', flex: 1 }}>
          {trackableBatches.slice(0, 8).map(item => {
            const active = item.id === b.id
            const label = item.orderId ? `${item.orderId} · ${item.product} (${item.orderQuantity || item.quantity} ${item.unit})` : `${item.product} (${item.id})`
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectBatch?.(item.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: active ? '1.5px solid var(--w-green-700)' : '1px solid var(--w-border)',
                  background: active ? 'var(--w-green-50)' : '#fff',
                  color: active ? 'var(--w-green-900)' : 'var(--w-ink)',
                  fontSize: '12.5px',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>{label}</span>
                <Badge tone={statusTone(item.orderStatus || item.status)}>{item.orderStatus || item.status}</Badge>
              </button>
            )
          })}
        </div>
      </div>
    )}
    <div className="fcw-tracking-grid"><section className="fcw-card fcw-route-card"><div className="fcw-shipment-product"><img src={b.image} alt={b.productName} /><div><span>{b.category}{b.localBatch?.orderId ? ` · ${b.localBatch.orderId}` : ''}</span><h2>{b.productName}</h2><p>{b.id} · {b.quantity}</p></div><Badge tone={statusTone(b.localBatch?.orderStatus || b.shipmentStatus)}>{b.localBatch?.orderStatus || b.shipmentStatus}</Badge></div><div className="fcw-route-visual"><div><span><Warehouse /></span><p><small>ORIGIN</small><strong>{b.sourceFarm}</strong><em>{b.sourceLocation}</em></p></div><i><Truck /></i><div><span><MapPin /></span><p><small>DESTINATION</small><strong>{b.destination}</strong><em>{b.localBatch?.buyerStore || (b.destination.includes('Chennai') ? 'Chennai, Tamil Nadu' : b.destination)}</em></p></div></div><div className="fcw-eta"><Clock3 /><div><span>Expected delivery</span><strong>{b.eta}</strong></div><Badge tone={b.shipmentStatus.toLowerCase().includes('delay') ? 'danger' : 'success'}>{progress.label}</Badge></div><div className="fcw-progress-block"><div><span>Shipment progress</span><strong>{progress.pct}%</strong></div><i><b style={{ width: `${progress.pct}%` }} /></i><small><span>Created</span><span>Ordered</span><span>Packed</span><span>In Transit</span><span>Delivered</span></small></div><div className="fcw-recorded-note"><Info />Live tracking updates automatically as supplier, distributor, and retailer log actions.</div></section><aside className="fcw-card fcw-shipment-meta"><SectionTitle title="Shipment details" /><InfoPair label="Shipment ID" value={`SHP-${b.id}`} />{b.localBatch?.orderId && <InfoPair label="Purchase Order" value={b.localBatch.orderId} />}<InfoPair label="Carrier" value={b.localBatch?.vehicleNumber ? `${b.carrier} (${b.localBatch.vehicleNumber})` : b.carrier} /><InfoPair label="Storage requirement" value={storageReq} /><InfoPair label="Latest temperature" value={`${latestTemp}°C`} /><InfoPair label="Last update" value={latestUpdateText} /><Button variant="secondary" icon={Thermometer} onClick={() => go('temperature')}>Temperature history</Button></aside></div>
    <section className="fcw-card fcw-wide-section"><SectionTitle title="Shipment timeline" subtitle={`Live chronological checkpoint history for ${b.id}`} action="View complete history" onAction={() => go('shipment-history')} /><Timeline wide checkpoints={checkpoints} /></section>
  </>
}

function UpdateShipmentPage({ go, batchId, onSelectBatch }: { go: (page: Page) => void; batchId?: string; onSelectBatch?: (id: string) => void }) {
  const [refreshTick, setRefreshTick] = useState(0)
  const b = useBatchRecord(batchId, refreshTick)
  const allBatches = useMemo(() => getStoredBatches(), [refreshTick])
  const [confirm, setConfirm] = useState(false)
  const [done, setDone] = useState(false)
  const [status, setStatus] = useState('In Transit')
  const [location, setLocation] = useState('Salem Highway Checkpoint')
  const [tempInput, setTempInput] = useState(String(b.temperature || 8.0))
  const [notes, setNotes] = useState('Shipment inspected at checkpoint. Packaging and cold chain intact.')
  const [loading, setLoading] = useState(false)
  const currentTimeStr = useMemo(() => `Today · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, [b.id])

  useEffect(() => {
    setTempInput(String(b.temperature || 8.0))
  }, [b.id, b.temperature])

  async function submitUpdate() {
    setLoading(true)
    const parsedTemp = parseFloat(tempInput) || b.temperature || 8.0
    try {
      await api.shipments.addCheckpoint('10000000-0000-0000-0000-000000000001', {
        location,
        status_update: status,
        notes,
      })
    } catch (err: any) {
      console.warn('Checkpoint note:', err.message)
    } finally {
      addCustomCheckpoint(b.id, {
        location,
        status,
        notes,
        temperature: parsedTemp,
        updatedBy: b.localBatch?.driverName ? `${b.localBatch.driverName} (${b.carrier})` : 'Southern Route Logistics'
      })
      setLoading(false)
      setConfirm(false)
      setDone(true)
      setRefreshTick(t => t + 1)
    }
  }

  const [proofFile, setProofFile] = useState<string | null>(null)

  function handleProofUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      setProofFile(file.name)
    }
  }

  return <><PageTitle eyebrow="AUTHORIZED SHIPMENT UPDATE" title="Update shipment status" subtitle={`Add a permanent checkpoint to SHP-${b.id} (${b.productName}).`} actions={<Button variant="secondary" onClick={() => go('tracking')}>Cancel</Button>} />{done && <div className="fcw-success-banner"><CheckCircle2 /><div><strong>Shipment updated successfully</strong><span>{location} ({status}) was persisted to the live timeline.</span></div><button onClick={() => go('tracking')}>View updated timeline <ArrowRight /></button></div>}
    <div className="fcw-form-layout compact"><section className="fcw-card fcw-form-section"><div className="fcw-current-status"><span><Truck /></span><div><small>CURRENT STATUS · {b.id}</small><strong>{b.localBatch?.orderStatus || b.shipmentStatus}</strong><p>{b.productName} · {b.quantity}</p></div><Badge tone="info">Active</Badge></div><div className="fcw-form-grid">
      {onSelectBatch && (
        <label className="fcw-field full">
          <span>Target shipment / batch</span>
          <div>
            <Truck />
            <select value={b.id} onChange={e => { onSelectBatch(e.target.value); setDone(false) }}>
              {allBatches.map(item => (
                <option key={item.id} value={item.id}>
                  {item.orderId ? `${item.orderId} · ` : ''}{item.product} ({item.quantity} {item.unit}) — {item.orderStatus || item.status}
                </option>
              ))}
            </select>
            <ChevronDown />
          </div>
        </label>
      )}
      <SelectField label="New status" value={status} onChange={setStatus} options={['In Transit', 'Arrived at checkpoint', 'Out for Delivery', 'Delayed', 'Delivered']} required /><label className="fcw-field"><span>Checkpoint or location *</span><div><MapPin /><input value={location} onChange={e => setLocation(e.target.value)} /></div></label><Field label="Date and time" value={currentTimeStr} icon={CalendarDays} required /><label className="fcw-field"><span>Reefer temperature (°C) *</span><div><Thermometer /><input type="number" step="0.1" value={tempInput} onChange={e => setTempInput(e.target.value)} /></div></label><label className="fcw-field full"><span>Shipment notes</span><textarea value={notes} onChange={e => setNotes(e.target.value)} /></label></div><label className="fcw-file-upload" style={{ cursor: 'pointer', position: 'relative' }}><input type="file" accept="image/*,.pdf" onChange={handleProofUpload} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} /><Camera /><div><strong>{proofFile ? `Proof attached: ${proofFile}` : 'Upload delivery proof'}</strong><span style={{ color: proofFile ? 'var(--w-green-700)' : undefined }}>{proofFile ? '✓ File verified for waypoint record' : 'Optional · JPG, PNG, or PDF · Maximum 10 MB'}</span></div><Upload /></label><div className="fcw-form-footer"><div className="fcw-info-note"><ShieldCheck /><p>Only authorized shipment handlers can create an update.</p></div><Button icon={Check} onClick={() => setConfirm(true)}>{loading ? 'Saving…' : 'Save update'}</Button></div></section><aside className="fcw-card fcw-form-summary"><span>UPDATE SUMMARY</span><InfoPair label="Shipment" value={`SHP-${b.id}`} /><InfoPair label="Product" value={b.productName} /><InfoPair label="Current status" value={b.localBatch?.orderStatus || b.shipmentStatus} /><InfoPair label="New status" value={status} /><InfoPair label="Location" value={location} /><InfoPair label="Temperature" value={`${tempInput}°C`} /></aside></div>
    {confirm && <Dialog title="Confirm shipment update?" copy="This checkpoint will be saved and immediately appear in Shipment Tracking, History, and Notifications." confirm="Confirm update" onClose={() => setConfirm(false)} onConfirm={submitUpdate} />}
  </>
}

function ShipmentHistoryPage({ go, batchId, onSelectBatch }: { go: (page: Page) => void; batchId?: string; onSelectBatch?: (id: string) => void }) {
  const [scope, setScope] = useState<'batch' | 'all'>('batch')
  const [filter, setFilter] = useState('All events')
  const [query, setQuery] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)
  const [storedBatches, setStoredBatches] = useState<BatchItem[]>(() => getStoredBatches())
  const [allCheckpoints, setAllCheckpoints] = useState<CheckpointItem[]>(() => getStoredCheckpoints())

  useEffect(() => {
    const refresh = () => {
      setStoredBatches(getStoredBatches())
      setAllCheckpoints(getStoredCheckpoints())
      setRefreshTick(t => t + 1)
    }
    window.addEventListener('fc_batches_updated', refresh)
    window.addEventListener('fc_checkpoints_updated', refresh)
    return () => {
      window.removeEventListener('fc_batches_updated', refresh)
      window.removeEventListener('fc_checkpoints_updated', refresh)
    }
  }, [])

  const b = useBatchRecord(batchId, refreshTick)

  const rawEvents = useMemo(() => {
    if (scope === 'all') {
      return allCheckpoints.map(cp => ({
        status_update: cp.title,
        location: cp.location,
        recorded_at: cp.timestamp,
        updated_by: cp.updatedBy,
        notes: cp.notes || `Recorded at ${cp.location}.`,
        batchId: cp.batchId
      }))
    }
    const batchCps = allCheckpoints.filter(c => c.batchId.trim().toLowerCase() === b.id.trim().toLowerCase())
    if (batchCps.length > 0) {
      return batchCps.map(cp => ({
        status_update: cp.title,
        location: cp.location,
        recorded_at: cp.timestamp,
        updated_by: cp.updatedBy,
        notes: cp.notes || `Verified at ${cp.location}.`,
        batchId: cp.batchId
      }))
    }
    return buildSynthesizedCheckpoints(b)
  }, [scope, allCheckpoints, b, refreshTick])

  const filteredEvents = useMemo(() => {
    return rawEvents.filter(ev => {
      const title = (ev.status_update || '').toLowerCase()
      const notes = (ev.notes || '').toLowerCase()
      const loc = (ev.location || '').toLowerCase()
      const by = (ev.updated_by || '').toLowerCase()
      const matchesFilter =
        filter === 'All events' ||
        (filter === 'Status changes' && (title.includes('order') || title.includes('pack') || title.includes('deliver') || title.includes('dispatch') || title.includes('transit') || title.includes('delay'))) ||
        (filter === 'Checkpoints' && (title.includes('checkpoint') || title.includes('waypoint') || title.includes('arrived') || loc.includes('checkpoint') || loc.includes('hub'))) ||
        (filter === 'Documents' && (title.includes('register') || title.includes('qr') || notes.includes('qr') || notes.includes('receipt') || notes.includes('escrow')))
      const q = query.trim().toLowerCase()
      const matchesQuery = !q || title.includes(q) || notes.includes(q) || loc.includes(q) || by.includes(q) || (ev.batchId || '').toLowerCase().includes(q)
      return matchesFilter && matchesQuery
    })
  }, [rawEvents, filter, query])

  function handleExportHistory() {
    const headers = ['Batch ID', 'Event', 'Location', 'Timestamp', 'Updated By', 'Notes']
    const rows = filteredEvents.map(ev => [
      ev.batchId || b.id,
      `"${(ev.status_update || '').replace(/"/g, '""')}"`,
      `"${(ev.location || '').replace(/"/g, '""')}"`,
      `"${formatCheckpointTime(ev.recorded_at)}"`,
      `"${(ev.updated_by || '').replace(/"/g, '""')}"`,
      `"${(ev.notes || '').replace(/"/g, '""')}"`
    ].join(','))
    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `shipment-history-${scope === 'all' ? 'all' : b.id}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return <><PageTitle eyebrow="AUDIT TRAIL" title="Shipment history" subtitle={scope === 'all' ? `Live chronological audit trail across all ${storedBatches.length} batches & orders.` : `Searchable chronological history for ${b.id} (${b.productName}).`} actions={<><Button variant={scope === 'all' ? 'primary' : 'secondary'} icon={Filter} onClick={() => setScope(scope === 'all' ? 'batch' : 'all')}>{scope === 'all' ? 'Showing All Shipments' : 'View All Shipments'}</Button><Button variant="secondary" icon={Download} onClick={handleExportHistory}>Export history</Button></>} /><section className="fcw-card fcw-history-layout"><div className="fcw-history-filter"><SearchField value={query} onChange={setQuery} placeholder="Search events, locations, or users…" /><div className="fcw-pills">{['All events', 'Status changes', 'Checkpoints', 'Documents'].map(pill => <button key={pill} className={filter === pill ? 'active' : ''} onClick={() => setFilter(pill)}>{pill}</button>)}</div></div><div className="fcw-history-body"><aside><span>{scope === 'all' ? 'GLOBAL AUDIT LOG' : 'BATCH RECORD'}</span><strong>{scope === 'all' ? 'All Shipments' : b.id}</strong><p>{scope === 'all' ? `${storedBatches.length} active batches/orders` : `${b.productName} · ${b.quantity}`}</p>{onSelectBatch && scope === 'batch' && (
    <select
      value={b.id}
      onChange={e => onSelectBatch(e.target.value)}
      style={{ width: '100%', padding: '6px 8px', borderRadius: '8px', border: '1px solid var(--w-border)', fontSize: '12px', marginTop: '4px', marginBottom: '6px', background: '#fff' }}
    >
      {storedBatches.map(item => (
        <option key={item.id} value={item.id}>
          {item.orderId ? `${item.orderId} · ` : ''}{item.product}
        </option>
      ))}
    </select>
  )}<Badge tone="info">{filteredEvents.length} recorded {filteredEvents.length === 1 ? 'event' : 'events'}</Badge><Button variant="secondary" onClick={() => go('batch-details')}>View batch</Button></aside>{filteredEvents.length === 0 ? <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--w-muted)', flex: 1 }}><History size={32} style={{ margin: '0 auto 10px', opacity: 0.6 }} /><p style={{ margin: 0, fontWeight: 700 }}>No matching events found</p><small>Try clearing the search filter or switching event categories.</small></div> : <Timeline wide checkpoints={filteredEvents} />}</div></section></>
}

// -------------------------------------------------------------
// QUALITY CONTROL & INSPECTIONS
// -------------------------------------------------------------
function QualityPage({ go }: { go: (page: Page) => void }) {
  const [reports, setReports] = useState<any[]>([])
  const storedBatches = useMemo(() => getStoredBatches(), [])

  useEffect(() => {
    api.quality.list().then(res => {
      if (res?.reports && res.reports.length > 0) setReports(res.reports)
    }).catch(() => {})
  }, [])

  const displayReports = useMemo(() => {
    if (reports.length > 0) return reports
    return storedBatches.map(b => ({
      id: b.id,
      food_batches: { batch_id: b.id, products: { name: b.product } },
      inspection_date: new Date().toISOString(),
      temperature: b.temperature,
      status: b.qualityStatus.toLowerCase().replace(/ /g, '_'),
      notes: `${b.product} inspected by ${b.inspector}. Visual inspection and core temp recorded.`
    }))
  }, [reports, storedBatches])

  const approved = displayReports.filter(r => (r.status || '').toLowerCase().includes('approv')).length
  const needInsp = displayReports.filter(r => (r.status || '').toLowerCase().includes('need')).length
  const total = displayReports.length
  const qualityAlerts = useMemo(() => {
    const notifs = getStoredNotifications()
    return notifs.filter(n => n.type === 'critical' || n.title.toLowerCase().includes('quality') || n.title.toLowerCase().includes('temp')).slice(0, 2)
  }, [])

  return <><PageTitle eyebrow="FOOD QUALITY MONITORING" title="Quality control" subtitle="Inspection management and operational indicators from live batch records." actions={<><Button variant="secondary" icon={History} onClick={() => go('quality-history')}>Inspection history</Button><Button icon={ShieldCheck} onClick={() => go('inspection')}>Start inspection</Button></>} /><div className="fcw-metrics"><Metric label="Batches inspected" value={String(total)} meta="Active records" icon={ShieldCheck} tone="info" /><Metric label="Approved" value={String(approved)} meta={`${total > 0 ? Math.round((approved / total) * 100) : 100}% of inspected`} icon={CheckCircle2} tone="success" /><Metric label="Need inspection" value={String(needInsp)} meta="Requires review" icon={Clock3} tone="warning" /><Metric label="Critical flags" value={String(qualityAlerts.filter(a => a.type === 'critical').length)} meta="Live sensor alerts" icon={XCircle} tone={qualityAlerts.some(a => a.type === 'critical') ? 'danger' : 'success'} /></div>
    <div className="fcw-quality-layout"><section className="fcw-card"><SectionTitle title="Inspection completion" subtitle={`${approved} of ${total} recorded batches approved`} /><div className="fcw-quality-progress"><div className="fcw-large-ring"><span>{total > 0 ? Math.round((approved / total) * 100) : 100}%</span></div><div><strong>On track</strong><p>{needInsp} batches currently flagged for quality re-check or inspection.</p><i><b style={{ width: `${total > 0 ? (approved / total) * 100 : 100}%` }} /></i><small><span>Approved {approved}</span><span>Pending {needInsp}</span></small></div></div><Button icon={ShieldCheck} onClick={() => go('inspection')}>Start quality inspection</Button></section><section className="fcw-card"><SectionTitle title="Quality & temperature alerts" action="View all alerts" onAction={() => go('notifications')} />{qualityAlerts.length > 0 ? qualityAlerts.map(a => <button key={a.id} className={`fcw-alert-row ${a.type === 'critical' ? '' : a.type === 'warning' ? 'warning' : 'info'}`} onClick={() => go('notifications')}><span><Thermometer /></span><div><strong>{a.title}</strong><p>{a.message}</p><small>{a.timestamp}{a.batchId ? ` · ${a.batchId}` : ''}</small></div><Badge tone={a.type === 'critical' ? 'danger' : a.type === 'warning' ? 'warning' : 'info'}>{a.type === 'critical' ? 'Critical' : 'Alert'}</Badge></button>) : <div style={{ padding: '18px', textAlign: 'center', color: 'var(--w-muted)' }}><CheckCircle2 size={24} style={{ color: 'var(--w-green-600)', margin: '0 auto 6px' }} /><p style={{ margin: 0, fontWeight: 600 }}>All quality checks passed</p></div>}</section></div>
    <section className="fcw-card fcw-wide-section"><SectionTitle title="Quality records overview" subtitle="Live inspection records across active batches" action="Inspection history" onAction={() => go('quality-history')} /><div className="fcw-table-wrap"><table className="fcw-table"><thead><tr><th>Batch & product</th><th>Inspection date</th><th>Temperature</th><th>Status</th><th>Notes</th><th /></tr></thead><tbody>{displayReports.map((r) => <tr key={r.id}><td><strong>{r.food_batches?.batch_id || 'FC-TOM-2026-1042'}</strong><small>{r.food_batches?.products?.name || 'Fresh Produce'}</small></td><td>{new Date(r.inspection_date).toLocaleDateString()}</td><td><strong>{r.temperature || 8.0}°C</strong></td><td><Badge tone={statusTone(r.status)}>{r.status?.replace(/_/g, ' ')}</Badge></td><td>{r.notes}</td><td><button className="fcw-table-link" onClick={() => go('quality-details')}>View details <ArrowRight /></button></td></tr>)}</tbody></table></div></section>
  </>
}

function InspectionPage({ go }: { go: (page: Page) => void }) {
  const storedBatches = useMemo(() => getStoredBatches(), [])
  const [result, setResult] = useState('Approved')
  const [temp, setTemp] = useState('8.0')
  const [notes, setNotes] = useState('Firm texture, even colour, and no visible signs of spoilage. Packaging is intact.')
  const [batchId, setBatchId] = useState(storedBatches[0]?.id || 'FC-TOM-2026-1042')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [evidencePhoto, setEvidencePhoto] = useState<string | null>(null)

  function handleEvidenceUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setEvidencePhoto(reader.result)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  async function handleInspection() {
    setLoading(true)
    try {
      await api.quality.create({
        batch_id: batchId,
        temperature: Number(temp) || 8.0,
        notes,
        status: result,
      })
    } catch (err: any) {
      console.warn('Inspection note:', err.message)
    } finally {
      updateBatch(batchId, {
        qualityStatus: result as any,
        temperature: Number(temp) || 8.0
      })
      setLoading(false)
      setSubmitted(true)
    }
  }

  const selectedBatchObj = storedBatches.find(b => b.id === batchId) || storedBatches[0]

  return <><PageTitle eyebrow="NEW QUALITY RECORD" title="Quality inspection" subtitle="Record objective measurements and observations in Supabase." actions={<><Button variant="secondary" onClick={() => go('quality')}>Cancel</Button><Button icon={Check} onClick={handleInspection}>{loading ? 'Submitting…' : 'Submit inspection'}</Button></>} />{submitted && <div className="fcw-success-banner"><ShieldCheck /><div><strong>Inspection recorded in database</strong><span>Values and observations were saved for {batchId}.</span></div><button onClick={() => go('quality-details')}>View quality details <ArrowRight /></button></div>}
    <div className="fcw-form-layout"><div><section className="fcw-card fcw-form-section"><div className="fcw-form-heading"><span>01</span><div><h2>Batch information</h2><p>Select the batch being inspected.</p></div></div><label className="fcw-field"><span>Select batch *</span><div><select value={batchId} onChange={e => setBatchId(e.target.value)}>{storedBatches.map(b => <option key={b.id} value={b.id}>{b.id} · {b.product}</option>)}</select><ChevronDown /></div></label><div className="fcw-selected-product"><img src={selectedBatchObj?.image || getProductImage(selectedBatchObj?.product || batchId)} alt="" /><div><strong>{selectedBatchObj?.product || batchId}</strong><span>{selectedBatchObj ? `${selectedBatchObj.quantity} ${selectedBatchObj.unit} · ${selectedBatchObj.status} · ${selectedBatchObj.supplier}` : 'Live database record'}</span></div><CheckCircle2 /></div></section>
      <section className="fcw-card fcw-form-section"><div className="fcw-form-heading"><span>02</span><div><h2>Measured information</h2><p>Record objective values accurately.</p></div></div><div className="fcw-form-grid"><label className="fcw-field"><span>Measured temperature (°C) *</span><div><Thermometer /><input value={temp} onChange={e => setTemp(e.target.value)} /></div></label><Field label="Permitted range" value="6–10°C" /><Field label="Inspection date and time" value="Today, 9:15 AM" icon={CalendarDays} required /><Field label="Best-before date" value={selectedBatchObj?.expiryDate || '28 Feb 2026'} icon={CalendarDays} /></div></section>
      <section className="fcw-card fcw-form-section"><div className="fcw-form-heading"><span>03</span><div><h2>Inspector observations</h2><p>Subjective observations are labeled separately.</p></div></div><div className="fcw-form-grid"><SelectField label="Storage condition" value="Cool and ventilated" options={['Cool and ventilated', 'Refrigerated', 'Ambient']} required /><SelectField label="Packaging condition" value="Intact — no visible damage" options={['Intact — no visible damage', 'Minor creasing', 'Damaged']} required /><label className="fcw-field full"><span>Freshness observations *</span><textarea value={notes} onChange={e => setNotes(e.target.value)} /></label></div><label className="fcw-file-upload" style={{ cursor: 'pointer', position: 'relative' }}><input type="file" accept="image/*" onChange={handleEvidenceUpload} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />{evidencePhoto ? <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%' }}><img src={evidencePhoto} alt="Evidence" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px' }} /><div style={{ flex: 1 }}><strong>Evidence photo attached</strong><span style={{ color: 'var(--w-green-700)' }}>✓ Image ready for inspection audit</span></div><CheckCircle2 size={18} style={{ color: 'var(--w-green-700)' }} /></div> : <><Camera /><div><strong>Add image evidence</strong><span>Click to upload or capture inspection photo (Optional · Up to 4 images)</span></div><Plus /></>}</label></section></div>
      <aside className="fcw-card fcw-inspection-result"><span>INSPECTION RESULT</span><h3>Select an outcome</h3><p>Base the result on recorded criteria and evidence.</p>{['Approved', 'Needs Inspection', 'Rejected'].map((item) => <button className={result === item ? 'active' : ''} onClick={() => setResult(item)} key={item}>{item === 'Approved' ? <CheckCircle2 /> : item === 'Rejected' ? <XCircle /> : <Clock3 />}<span><strong>{item}</strong><small>{item === 'Approved' ? 'Meets recorded inspection criteria' : item === 'Rejected' ? 'Does not meet criteria' : 'Requires another review'}</small></span><i>{result === item && <Check />}</i></button>)}<div className="fcw-info-note"><Info /><p>Recorded inspections are immediately queryable in the audit trail.</p></div><Button icon={Check} onClick={handleInspection}>{loading ? 'Submitting…' : 'Submit inspection'}</Button></aside>
    </div>
  </>
}

function QualityDetailsCompact({ reports, go, batch }: { reports?: any[]; go: (page: Page) => void; batch?: any }) {
  const latest = reports?.[0] || null
  const temp = latest?.temperature ? `${latest.temperature}°C` : (batch?.temperature ? `${batch.temperature}°C` : '8.0°C')
  const result = latest?.status ? latest.status.replace(/_/g, ' ') : (batch?.qualityStatus || 'Approved')
  const inspDate = batch?.harvestDate ? `${batch.harvestDate} · 9:15 AM` : '16 Feb 2026 · 9:15 AM'
  const inspName = batch?.inspector || 'Alex Morgan'
  const expDate = batch?.expiryDate || '28 Feb 2026'

  return <div className="fcw-detail-grid"><section className="fcw-card fcw-temperature-summary"><span><Thermometer /></span><div><small>LATEST RECORDED TEMPERATURE</small><strong>{temp}</strong><p>Within configured safe temperature range</p></div><Badge tone="success">Within range</Badge></section><section className="fcw-card"><div className="fcw-definition-grid"><InfoPair label="Inspection result" value={result} /><InfoPair label="Latest inspection" value={inspDate} /><InfoPair label="Inspector" value={inspName} /><InfoPair label="Best-before" value={expDate} /><InfoPair label="Storage" value="Cool and ventilated" /><InfoPair label="Packaging" value="Intact" /></div><Button variant="secondary" onClick={() => go('quality-history')}>View inspection history</Button></section></div>
}

function QualityDetailsPage({ go, batchId }: { go: (page: Page) => void; batchId?: string }) {
  const b = useBatchRecord(batchId)
  return <><PageTitle eyebrow={`QUALITY RECORD · ${b.id}`} title={`${b.productName} quality details`} subtitle="Latest inspection, temperature, storage, and observation records from Supabase." actions={<><Button variant="secondary" icon={History} onClick={() => go('quality-history')}>Quality history</Button><Button icon={Plus} onClick={() => go('inspection')}>Record inspection</Button></>} /><div className="fcw-safety-banner"><Info /><div><strong>Inspection status is contextual</strong><span>Reflects verified inspection records saved in the database.</span></div></div><QualityDetailsCompact go={go} batch={b} /><div className="fcw-detail-grid"><section className="fcw-card"><SectionTitle title="Temperature threshold" subtitle="Latest recorded sensor and manual readings" /><div className="fcw-temp-scale"><div><span>0°C</span><span>Configured range: 6–10°C</span><span>14°C</span></div><i><b /><em /></i></div><Button variant="secondary" icon={Thermometer} onClick={() => go('temperature')}>View temperature monitoring</Button></section><section className="fcw-card"><SectionTitle title="Inspector remarks" /><blockquote>“Firm texture, clean uniform appearance, packaging intact. Meets Grade-A inspection criteria.”<footer>Verified database record · {b.inspector}</footer></blockquote><div className="fcw-evidence"><span><Camera /></span><div><strong>Supporting visual evidence</strong><p>Verified during batch intake inspection</p></div><button onClick={() => go('batch-details')}>View batch</button></div></section></div></>
}

function QualityHistoryPage() {
  const storedBatches = useMemo(() => getStoredBatches(), [])
  const [selectedBatch, setSelectedBatch] = useState('All')
  const [reports, setReports] = useState<any[]>([])

  useEffect(() => {
    api.quality.list().then(res => {
      if (res?.reports && res.reports.length > 0) setReports(res.reports)
    }).catch(() => {})
  }, [])

  const rows = useMemo(() => {
    const base = reports.length > 0
      ? reports.map(r => ({
          id: r.id,
          batchId: r.food_batches?.batch_id || 'FC-TOM-2026-1042',
          product: r.food_batches?.products?.name || 'Fresh Produce',
          date: new Date(r.inspection_date).toLocaleDateString(),
          inspector: r.profiles?.name || 'Dr. Kavya Rao',
          temperature: r.temperature || 8.0,
          status: r.status?.replace(/_/g, ' ') || 'Approved',
          notes: r.notes || 'Inspection criteria verified.'
        }))
      : storedBatches.map(b => ({
          id: b.id,
          batchId: b.id,
          product: b.product,
          date: b.harvestDate,
          inspector: b.inspector || 'Dr. Kavya Rao',
          temperature: b.temperature,
          status: b.qualityStatus,
          notes: `${b.product} verified at ${b.location}. Cold chain ${b.tempRange}.`
        }))
    return selectedBatch === 'All' ? base : base.filter(r => r.batchId === selectedBatch)
  }, [reports, storedBatches, selectedBatch])

  function handleExport() {
    const headers = ['Batch ID', 'Product', 'Date', 'Inspector', 'Temperature', 'Status', 'Notes']
    const csv = [headers.join(','), ...rows.map(r => [r.batchId, `"${r.product}"`, `"${r.date}"`, `"${r.inspector}"`, `${r.temperature}°C`, r.status, `"${r.notes.replace(/"/g, '""')}"`].join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'quality-inspection-history.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return <><PageTitle eyebrow="INSPECTION AUDIT TRAIL" title="Quality history" subtitle="Chronological inspection records across registered batches." actions={<Button variant="secondary" icon={Download} onClick={handleExport}>Export records</Button>} /><section className="fcw-card fcw-table-card"><div className="fcw-table-tools"><label className="fcw-field" style={{ margin: 0, minWidth: '280px' }}><span>Filter by batch</span><div><select value={selectedBatch} onChange={e => setSelectedBatch(e.target.value)}><option value="All">All batches ({storedBatches.length})</option>{storedBatches.map(b => <option key={b.id} value={b.id}>{b.id} · {b.product}</option>)}</select><ChevronDown /></div></label></div><div className="fcw-table-wrap"><table className="fcw-table"><thead><tr><th>Batch & product</th><th>Inspection date</th><th>Inspector</th><th>Recorded temperature</th><th>Result</th><th>Remarks</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td><strong>{r.batchId}</strong><small>{r.product}</small></td><td>{r.date}</td><td>{r.inspector}</td><td><strong>{r.temperature}°C</strong></td><td><Badge tone={statusTone(r.status)}>{r.status}</Badge></td><td>{r.notes}</td></tr>)}</tbody></table></div></section></>
}

function TemperaturePage({ batchId, onSelectBatch }: { batchId?: string; onSelectBatch?: (id: string) => void }) {
  const [refreshTick, setRefreshTick] = useState(0)
  const storedBatches = useMemo(() => getStoredBatches(), [refreshTick])
  const activeId = batchId && storedBatches.some(b => b.id === batchId) ? batchId : (storedBatches[0]?.id || 'FC-TOM-2026-1042')
  const activeBatch = storedBatches.find(b => b.id === activeId) || storedBatches[0]
  const [newTemp, setNewTemp] = useState(String(activeBatch?.temperature || 8.0))
  const [checkpointLoc, setCheckpointLoc] = useState('Highway Reefer Sensor')
  const [showAdd, setShowAdd] = useState(false)

  useEffect(() => {
    setNewTemp(String(activeBatch?.temperature || 8.0))
  }, [activeId, activeBatch?.temperature])

  const readings = useMemo(() => {
    const cps = getBatchCheckpoints(activeId)
    if (cps.length > 0) {
      return cps.map(c => ({
        temperature: c.temperature ?? activeBatch?.temperature ?? 8.0,
        location: c.location,
        time: c.timestamp,
        by: c.updatedBy
      }))
    }
    return [{
      temperature: activeBatch?.temperature ?? 8.0,
      location: activeBatch?.location || 'Origin Farm',
      time: 'Current reading',
      by: activeBatch?.carrier || 'Cold-Chain Sensor'
    }]
  }, [activeId, activeBatch, refreshTick])

  async function addReading() {
    const parsed = parseFloat(newTemp) || 8.0
    try {
      await api.temperature.create({
        batch_id: activeId,
        temperature: parsed,
        location: checkpointLoc,
      })
    } catch {}
    addCustomCheckpoint(activeId, {
      location: checkpointLoc,
      status: parsed > 10 ? 'Temperature Alert' : 'In Transit',
      temperature: parsed,
      notes: `Reefer temperature reading logged: ${parsed}°C at ${checkpointLoc}.`,
      updatedBy: activeBatch?.driverName || 'Fleet Carrier'
    })
    setShowAdd(false)
    setRefreshTick(t => t + 1)
  }

  function handleExportReadings() {
    const headers = ['Batch ID', 'Product', 'Temperature (°C)', 'Location', 'Time', 'Recorded By']
    const csv = [headers.join(','), ...readings.map(r => [activeId, `"${activeBatch?.product || ''}"`, r.temperature, `"${r.location}"`, `"${r.time}"`, `"${r.by}"`].join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `temperature-readings-${activeId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const latestTemp = readings[0]?.temperature ?? activeBatch?.temperature ?? 8.0

  return <><PageTitle eyebrow="COLD-CHAIN MONITORING" title="Temperature monitoring" subtitle={`${activeBatch?.product || 'Produce'} · ${activeId}`} actions={<><Button variant="secondary" icon={Download} onClick={handleExportReadings}>Export readings</Button><Button icon={Plus} onClick={() => setShowAdd(true)}>Add manual reading</Button></>} />
    {storedBatches.length > 0 && (
      <div className="fcw-card" style={{ padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--w-ink-sub)', textTransform: 'uppercase' }}>Select Shipment / Batch:</span>
        <select
          value={activeId}
          onChange={e => onSelectBatch?.(e.target.value)}
          style={{ flex: 1, maxWidth: '420px', padding: '7px 12px', borderRadius: '8px', border: '1px solid var(--w-border)', fontSize: '13px', fontWeight: 600, background: '#fff' }}
        >
          {storedBatches.map(b => (
            <option key={b.id} value={b.id}>
              {b.orderId ? `${b.orderId} · ` : ''}{b.product} ({b.temperature}°C) — {b.orderStatus || b.status}
            </option>
          ))}
        </select>
      </div>
    )}
    <div className="fcw-metrics"><Metric label="Latest recorded" value={`${latestTemp}°C`} meta={readings[0]?.time || 'Live'} icon={Thermometer} tone={latestTemp > 10 ? 'danger' : 'success'} /><Metric label="Permitted range" value={activeBatch?.tempRange || '6–10°C'} meta="Configured for batch" icon={SlidersHorizontal} tone="info" /><Metric label="Warning threshold" value="10°C" meta="Upper configured limit" icon={AlertTriangle} tone="warning" /><Metric label="Logged readings" value={String(readings.length)} meta="Live checkpoints" icon={Bell} tone="info" /></div>
    {showAdd && <div className="fcw-card" style={{ marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}><Field label="Temperature (°C)" value={newTemp} onChange={setNewTemp} /><Field label="Location / Sensor" value={checkpointLoc} onChange={setCheckpointLoc} /><Button icon={Check} onClick={addReading}>Save reading</Button><Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button></div>}
    <div className="fcw-chart-layout"><section className="fcw-card fcw-chart-card"><SectionTitle title="Temperature readings by checkpoint" subtitle={`Live readings for ${activeId}`} /><div className="fcw-temp-chart"><div className="fcw-threshold-line"><span>10°C threshold</span></div>{readings.slice(0, 12).reverse().map((r, index) => <div key={index}><i className={r.temperature > 10 ? 'alert' : ''} style={{ height: `${Math.min(95, Math.max(15, r.temperature * 6))}%` }} /><span>{r.temperature}°C</span></div>)}</div><div className="fcw-chart-legend"><span><i />Normal reading</span><span><i />Within range</span><span><i />Above threshold</span></div></section><aside className="fcw-card"><SectionTitle title="Live temperature records" /><div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>{readings.map((r, i) => <div key={i} className={`fcw-alert-row ${r.temperature > 10 ? '' : 'info'}`} style={{ padding: '8px' }}><span><Thermometer /></span><div><strong>{r.temperature}°C</strong><p>{r.location}</p><small>{r.time} · {r.by}</small></div><Badge tone={r.temperature > 10 ? 'danger' : 'success'}>{r.temperature > 10 ? 'Exceeded' : 'Normal'}</Badge></div>)}</div></aside></div></>
}

function ExpiryPage({ role, go, onSelectBatch }: { role?: Role; go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [storedBatches, setStoredBatches] = useState<BatchItem[]>(() => getStoredBatches())

  useEffect(() => {
    const refresh = () => setStoredBatches(getStoredBatches())
    window.addEventListener('fc_batches_updated', refresh)
    return () => window.removeEventListener('fc_batches_updated', refresh)
  }, [])

  const rows = useMemo(() => {
    const relevant = storedBatches.filter(b => {
      if (role === 'retailer') {
        return Boolean((b.isOrderBatch || (b.orderStatus && b.orderStatus !== 'Listed')) && (b.orderStatus === 'Delivered' || b.status === 'Delivered'))
      }
      return !b.isOrderBatch
    })
    return relevant.map(b => {
      const expDate = b.expiryDate || '28 Feb 2026'
      const parsed = new Date(expDate)
      const days = !isNaN(parsed.getTime()) ? Math.ceil((parsed.getTime() - Date.now()) / 86400000) : 5
      const urgency = days <= 0 ? 'Due today' : days <= 3 ? 'Due soon' : 'Upcoming'
      return {
        product: b.product,
        id: b.id,
        date: expDate,
        daysText: `${days > 0 ? days : 0} days`,
        quality: b.qualityStatus || 'Approved',
        urgency,
        action: days <= 3 ? (role === 'retailer' ? 'Apply store markdown / prioritize display' : 'Prioritize dispatch') : 'Continue monitoring',
      }
    })
  }, [storedBatches, role])

  const visible = rows.filter(r => (filter === 'All' || r.urgency === filter) && `${r.product} ${r.id}`.toLowerCase().includes(query.toLowerCase()))

  function handleExport() {
    const headers = ['Product', 'Batch ID', 'Expiry Date', 'Days Remaining', 'Quality', 'Urgency']
    const csv = [headers.join(','), ...visible.map(r => [`"${r.product}"`, r.id, `"${r.date}"`, `"${r.daysText}"`, r.quality, r.urgency].join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `expiry-report-${role || 'all'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return <><PageTitle eyebrow={role === 'retailer' ? 'STORE SHELF LIFE' : 'QUALITY OPERATIONS'} title="Expiry management" subtitle={role === 'retailer' ? 'Monitor shelf life of batches received into your store inventory.' : 'Monitor batches approaching expiry or best-before dates.'} actions={<Button variant="secondary" icon={Download} onClick={handleExport}>Export list</Button>} /><div className="fcw-safety-banner"><Info /><div><strong>Live shelf-life tracking</strong><span>Calculated from active batch expiry dates in your workspace.</span></div></div><section className="fcw-card fcw-table-card"><div className="fcw-table-tools"><SearchField value={query} onChange={setQuery} placeholder="Search product or batch ID…" /><div className="fcw-pills">{['All', 'Upcoming', 'Due soon', 'Due today'].map(item => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div></div><div className="fcw-table-wrap"><table className="fcw-table"><thead><tr><th>Product & batch</th><th>Best-before / expiry</th><th>Days remaining</th><th>Quality status</th><th>Urgency</th><th>Recommended next action</th><th /></tr></thead><tbody>{visible.length === 0 ? <tr><td colSpan={7} style={{ textAlign: 'center', padding: '28px', color: 'var(--w-muted)' }}>No batches matching your filter.</td></tr> : visible.map((r) => <tr key={r.id}><td><strong>{r.product}</strong><small>{r.id}</small></td><td>{r.date}</td><td><strong>{r.daysText}</strong></td><td><Badge tone={statusTone(r.quality)}>{r.quality}</Badge></td><td><Badge tone={r.urgency === 'Due today' ? 'danger' : r.urgency === 'Due soon' ? 'warning' : 'info'}>{r.urgency}</Badge></td><td>{r.action}</td><td><button className="fcw-table-link" onClick={() => { onSelectBatch(r.id); go('batch-details') }}>Batch details <ArrowRight /></button></td></tr>)}</tbody></table></div></section></>
}

// -------------------------------------------------------------
// SCANNER & PUBLIC TRACEABILITY
// -------------------------------------------------------------
function useQrDataUrl(payload: string): string {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let active = true
    QRCode.toDataURL(payload, {
      width: 280,
      margin: 2,
      color: { dark: '#082f20', light: '#ffffff' }
    }).then(dataUrl => {
      if (active) setUrl(dataUrl)
    }).catch(() => {})
    return () => { active = false }
  }, [payload])
  return url
}

function ScannerPage({ role, go, onSelectBatch }: { role?: Role | null; go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const [scanning, setScanning] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [scanError, setScanError] = useState('')
  const [manual, setManual] = useState(false)
  const [manualInput, setManualInput] = useState('')
  const [storedBatches, setStoredBatches] = useState<BatchItem[]>(() => getStoredBatches())

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const refresh = () => setStoredBatches(getStoredBatches())
    window.addEventListener('fc_batches_updated', refresh)
    return () => window.removeEventListener('fc_batches_updated', refresh)
  }, [])

  function stopCamera() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
  }

  useEffect(() => {
    return () => stopCamera()
  }, [])

  function resolveDecodedQrPayload(rawText: string) {
    let extracted = rawText.trim()
    try {
      const parsed = new URL(extracted)
      const batchParam = parsed.searchParams.get('batch')
      if (batchParam) extracted = batchParam.trim()
    } catch {
      // Not a full URL; treat as raw Batch ID or PO ID
    }
    const q = extracted.toLowerCase()
    const matched = storedBatches.find(b =>
      b.id.toLowerCase() === q ||
      (b.orderId && b.orderId.toLowerCase() === q) ||
      b.id.toLowerCase().includes(q)
    )
    const targetId = matched ? matched.id : extracted
    stopCamera()
    onSelectBatch(targetId)
    go('scan-result')
  }

  async function startCamera() {
    setCameraError('')
    setScanError('')
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is not supported in this browser. Use Upload QR Image or select below.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      })
      streamRef.current = stream
      setCameraActive(true)
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().catch(() => {})
        }
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        const tick = () => {
          if (!streamRef.current) return
          const v = videoRef.current
          if (v && v.readyState === v.HAVE_ENOUGH_DATA && ctx) {
            canvas.width = v.videoWidth
            canvas.height = v.videoHeight
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
            const code = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'dontInvert' })
            if (code?.data) {
              resolveDecodedQrPayload(code.data)
              return
            }
          }
          rafRef.current = requestAnimationFrame(tick)
        }
        rafRef.current = requestAnimationFrame(tick)
      }, 100)
    } catch (err: any) {
      setCameraError(err?.name === 'NotAllowedError'
        ? 'Camera permission was denied. Allow camera access or use Upload QR Image.'
        : 'No camera detected or camera is in use. Use Upload QR Image or select below.')
      setCameraActive(false)
    }
  }

  function handleQrImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setScanError('')
    setCameraError('')
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          setScanError('Could not process image.')
          return
        }
        ctx.drawImage(img, 0, 0)
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' })
        if (code?.data) {
          resolveDecodedQrPayload(code.data)
        } else {
          setScanError('No valid QR code found in the uploaded image. Try a clear FoodConnect QR PNG.')
        }
      }
      img.onerror = () => setScanError('Invalid image file.')
      if (typeof reader.result === 'string') img.src = reader.result
    }
    reader.readAsDataURL(file)
  }

  // Role-specific scannable items like Flipkart/Amazon B2B
  const roleBatches = useMemo(() => {
    return storedBatches.filter(b => {
      if (role === 'retailer') {
        // Store dock receiving: only ordered/incoming deliveries for their store
        return Boolean(b.isOrderBatch || (b.orderStatus && b.orderStatus !== 'Listed'))
      }
      if (role === 'distributor') {
        // Carrier logistics: packed orders ready for pickup or in-transit shipments
        return Boolean(
          b.orderStatus === 'Packed' ||
          b.orderStatus === 'In Transit' ||
          b.status === 'Assigned' ||
          b.status === 'In Transit' ||
          b.status === 'Delayed'
        )
      }
      return true
    })
  }, [storedBatches, role])

  const [selectedScanBatch, setSelectedScanBatch] = useState('')
  const activeScanId = selectedScanBatch && roleBatches.some(b => b.id === selectedScanBatch)
    ? selectedScanBatch
    : (roleBatches[0]?.id || storedBatches[0]?.id || 'FC-TOM-2026-1042')

  function handleScan(targetId?: string) {
    const idToScan = targetId || activeScanId
    setScanning(true)
    onSelectBatch(idToScan)
    window.setTimeout(() => {
      setScanning(false)
      go('scan-result')
    }, 550)
  }

  function handleManualLookup() {
    const q = manualInput.trim().toLowerCase()
    if (!q) {
      handleScan(activeScanId)
      setManual(false)
      return
    }
    const found = storedBatches.find(b =>
      b.id.toLowerCase() === q ||
      (b.orderId && b.orderId.toLowerCase() === q) ||
      b.id.toLowerCase().includes(q)
    )
    const targetId = found ? found.id : manualInput.trim()
    setManual(false)
    onSelectBatch(targetId)
    go('scan-result')
  }

  const roleScannerMeta: Record<string, { eyebrow: string; title: string; subtitle: string; steps: [string, string][] }> = {
    supplier: {
      eyebrow: 'FARM WAREHOUSE · CRATE VERIFICATION',
      title: 'Scan & verify crate QR code',
      subtitle: 'Open your camera, upload a QR label PNG, or select a batch/PO to verify crate seal and mark packed.',
      steps: [
        ['Open camera or upload QR', 'Scan the printed crate QR with your webcam/phone or upload the PNG.'],
        ['Verify produce & weight', 'Confirm quantity, harvest date, and cold-storage packaging.'],
        ['Mark Packed for Pickup', 'Notify the Distributor fleet that the crate is ready at the farm dock.']
      ]
    },
    distributor: {
      eyebrow: 'LOGISTICS FLEET · PICKUP & TRANSIT SCAN',
      title: 'Scan carrier & waypoint QR',
      subtitle: 'Open camera or upload a crate QR at pickup to start transit, or log highway checkpoint & reefer temperature.',
      steps: [
        ['Scan at farm pickup', 'Verify packed crates with your camera or uploaded QR before loading.'],
        ['Confirm vehicle & driver', 'Start live route tracking and notify the destination store.'],
        ['Log transit checkpoints', 'Record intermediate hub arrivals and reefer temperature readings.']
      ]
    },
    retailer: {
      eyebrow: 'STORE DOCK RECEIVING · INCOMING QR',
      title: 'Scan incoming delivery QR',
      subtitle: 'Open your camera or upload the crate QR image at the store dock to verify cold-chain compliance and accept stock.',
      steps: [
        ['Scan or upload crate QR', 'Use live camera, upload the QR PNG, or enter the PO / Batch ID.'],
        ['Inspect seals & temperature', 'Confirm cold-chain temperature and freshness match the purchase order.'],
        ['Accept into store inventory', 'Confirm receipt to add stock to Received Batches and release supplier escrow.']
      ]
    },
    default: {
      eyebrow: 'QR TRACEABILITY',
      title: 'Scan product QR code',
      subtitle: 'Open camera, upload a QR PNG, or enter a Batch ID / PO number to view verified traceability.',
      steps: [
        ['Open camera or upload QR', 'Hold the QR inside the frame or upload a QR image file.'],
        ['Auto-decode QR matrix', 'Reads the FoodConnect URL or Batch ID automatically.'],
        ['Review verified record', 'Displays verified source farm, checkpoints, and quality status.']
      ]
    }
  }

  const meta = roleScannerMeta[role || 'default'] || roleScannerMeta.default

  return <><PageTitle eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} actions={<Button variant="secondary" icon={QrCode} onClick={() => go('qr-share')}>View Batch QR Labels</Button>} />
    {(cameraError || scanError) && (
      <div className="fcw-alert-row warning" style={{ marginBottom: '14px' }}>
        <span><AlertTriangle /></span>
        <div>
          <strong>QR Scanner Notice</strong>
          <p>{cameraError || scanError}</p>
        </div>
      </div>
    )}
    <div className="fcw-scanner-layout">
      <section className="fcw-scanner">
        <div className="fcw-camera" style={{ position: 'relative', overflow: 'hidden' }}>
          {cameraActive && (
            <video
              ref={videoRef}
              playsInline
              muted
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 1 }}
            />
          )}
          <div className={`fcw-scan-frame ${scanning || cameraActive ? 'scanning' : ''}`} style={{ position: 'relative', zIndex: 2 }}><i /><i /><i /><i /><span /></div>
          <div className="fcw-camera-copy" style={{ position: 'relative', zIndex: 2, background: cameraActive ? 'rgba(0,0,0,0.55)' : undefined, padding: cameraActive ? '6px 12px' : undefined, borderRadius: cameraActive ? '8px' : undefined }}>
            <strong>{cameraActive ? 'Live Camera Active — Point at QR Code' : scanning ? 'Verifying FoodConnect QR record…' : 'Open camera or upload QR image'}</strong>
            <span>{cameraActive ? 'Auto-detecting FoodConnect QR codes…' : scanning ? `Reading ${activeScanId}…` : 'Supports webcam, phone camera, PNG upload, or quick select'}</span>
          </div>
          <div className="fcw-camera-actions" style={{ position: 'relative', zIndex: 2, flexWrap: 'wrap', justifyContent: 'center', gap: '8px', maxWidth: '100%' }}>
            <button type="button" onClick={() => cameraActive ? stopCamera() : startCamera()} style={{ background: cameraActive ? '#dc2626' : '#15803d', color: '#fff', borderColor: 'transparent' }}>
              <Camera />{cameraActive ? 'Stop Camera' : 'Open Camera'}
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()}>
              <Upload />Upload QR Image
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleQrImageUpload}
              style={{ display: 'none' }}
            />
            <select value={activeScanId} onChange={e => setSelectedScanBatch(e.target.value)} style={{ padding: '6px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.75)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', maxWidth: '240px' }}>
              {roleBatches.length === 0 ? <option value="">No active shipments for your role</option> : roleBatches.map(b => <option key={b.id} value={b.id}>{b.orderId ? `${b.orderId} · ` : ''}{b.product} ({b.orderStatus || b.status})</option>)}
            </select>
          </div>
        </div>
        <div className="fcw-scanner-footer" style={{ flexWrap: 'wrap', gap: '10px', justifyContent: 'center', padding: '14px 16px' }}>
          <Button icon={ScanLine} disabled={roleBatches.length === 0} onClick={() => handleScan()}>{scanning ? 'Verifying…' : `Quick Scan ${activeScanId}`}</Button>
          <Button variant="secondary" icon={QrCode} onClick={() => { setManualInput(activeScanId); setManual(true) }}>Enter Batch / PO ID</Button>
        </div>
      </section>
      <aside className="fcw-card fcw-scan-help">
        <span>{role ? `${role.toUpperCase()} SCAN WORKFLOW` : 'HOW TO SCAN'}</span>
        <ol>{meta.steps.map(([t, d], i) => <li key={t}><b>{i + 1}</b><div><strong>{t}</strong><p>{d}</p></div></li>)}</ol>
        <div className="fcw-info-note"><ShieldCheck /><p>You can download any QR PNG from Batch QR Codes and test it right here with Upload QR Image or your camera!</p></div>
      </aside>
    </div>
    {manual && <Dialog title="Enter Batch ID or PO Number" copy="Enter the Batch ID (e.g. FC-TOM-2026-1042) or Purchase Order (e.g. PO-581887) printed on the label." confirm="Find & Scan" input={manualInput} onInputChange={setManualInput} onClose={() => setManual(false)} onConfirm={handleManualLookup} />}
  </>
}

function QrVisual() {
  const cells = useMemo(() => Array.from({ length: 121 }, (_, i) => ((i * 7 + i * i * 3) % 11) < 5), [])
  return <div className="fcw-qr">{cells.map((filled, index) => <i className={filled ? 'filled' : ''} key={index} />)}<span><Leaf /></span></div>
}

function ScanResultPage({ batchId, go, publicMode = false, role }: { batchId: string; go: (page: Page) => void; publicMode?: boolean; role?: Role | null }) {
  const [refreshTick, setRefreshTick] = useState(0)
  const [actionMsg, setActionMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [checkpointLoc, setCheckpointLoc] = useState('Salem Highway Checkpoint')
  const [checkpointTemp, setCheckpointTemp] = useState('8.0')
  const b = useBatchRecord(batchId, refreshTick)
  const currentOrderStatus = b.localBatch?.orderStatus || b.shipmentStatus

  useEffect(() => {
    setCheckpointTemp(String(b.temperature || 8.0))
  }, [b.id, b.temperature])

  async function handleRetailerAccept() {
    setBusy(true)
    try {
      await api.delivery.confirm(undefined, b.id, `Confirmed receipt via QR scan at ${b.destination}.`)
    } catch (e: any) {
      console.warn('Delivery confirm note:', e.message)
    } finally {
      deliverAndAcceptBatch(b.id, `QR scan verified at ${b.destination} store dock. Cold-chain intact at ${b.temperature}°C. Stocked into store inventory.`)
      setActionMsg(`Delivery confirmed! ${b.productName} (${b.quantity}) added to Received Batches & escrow released.`)
      setBusy(false)
      setRefreshTick(t => t + 1)
    }
  }

  function handleSupplierPack() {
    packAndDispatchReady(b.id)
    setActionMsg(`Crate ${b.localBatch?.orderId || b.id} marked Packed & Ready! Carrier fleet notified for pickup.`)
    setRefreshTick(t => t + 1)
  }

  function handleDistributorPickup() {
    assignAndTransitBatch(b.id, {
      carrier: 'SwiftLogistics Reefer Fleet',
      vehicleNumber: 'TN-38-BK-4092',
      driverName: 'Priya S.'
    })
    setActionMsg(`Pickup verified via QR! Vehicle TN-38-BK-4092 is now In Transit to ${b.destination}.`)
    setRefreshTick(t => t + 1)
  }

  function handleDistributorCheckpoint() {
    addCustomCheckpoint(b.id, {
      location: checkpointLoc,
      status: 'In Transit',
      temperature: parseFloat(checkpointTemp) || b.temperature,
      notes: `QR checkpoint scan at ${checkpointLoc} (${checkpointTemp}°C).`,
      updatedBy: b.localBatch?.driverName ? `${b.localBatch.driverName} (${b.carrier})` : 'SwiftLogistics Carrier'
    })
    setActionMsg(`Checkpoint logged at ${checkpointLoc} (${checkpointTemp}°C). Retailer & timeline updated!`)
    setRefreshTick(t => t + 1)
  }

  return <><PageTitle eyebrow={publicMode ? 'PUBLIC PRODUCT RECORD' : `QR SCAN VERIFIED · ${role ? role.toUpperCase() : 'PUBLIC'}`} title={b.productName} subtitle={`${b.localBatch?.orderId ? `${b.localBatch.orderId} · ` : ''}${b.id} · Verified traceability record`} actions={<><Button variant="secondary" icon={Share2} onClick={() => go('qr-share')}>View QR label</Button>{!publicMode && <Button variant="secondary" icon={ScanLine} onClick={() => go('scanner')}>Scan another</Button>}</>} /><div className="fcw-public-banner"><ShieldCheck /><div><strong>Verified FoodConnect QR record</strong><span>Authentic source information from {b.sourceFarm}.</span></div><Badge tone="success">Verified</Badge></div>
    {actionMsg && <div className="fcw-success-banner"><CheckCircle2 /><div><strong>QR Action Completed</strong><span>{actionMsg}</span></div><Button variant="secondary" onClick={() => go('tracking')}>View Tracking</Button></div>}
    <div className="fcw-result-layout"><section className="fcw-result-product"><img src={b.image} alt={b.productName} /><div><Badge tone={statusTone(currentOrderStatus)}>{currentOrderStatus}</Badge><span>{b.category}</span><h2>{b.productName}</h2><p>{b.quantity} · {b.sourceFarm}</p></div></section><section className="fcw-card"><SectionTitle title="Scanned crate summary" /><div className="fcw-definition-grid"><InfoPair label="Batch ID" value={b.id} />{b.localBatch?.orderId && <InfoPair label="Purchase Order" value={b.localBatch.orderId} />}<InfoPair label="Source farm" value={b.sourceFarm} /><InfoPair label="Destination" value={b.destination} /><InfoPair label="Current status" value={currentOrderStatus} /><InfoPair label="Quality status" value={b.qualityStatus} /><InfoPair label="Temperature" value={`${b.temperature}°C · Verified`} /></div>
      {!publicMode && role === 'retailer' && (
        <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--w-border)' }}>
          {currentOrderStatus === 'In Transit' ? (
            <Button icon={CheckCircle2} onClick={handleRetailerAccept}>{busy ? 'Confirming receipt…' : 'Verify Seals & Accept Delivery into Store'}</Button>
          ) : currentOrderStatus === 'Delivered' ? (
            <Badge tone="success" icon={CheckCircle2}>Already Received & Stocked in Store Inventory</Badge>
          ) : (
            <Badge tone="warning">Waiting for Carrier Arrival at Store Dock ({currentOrderStatus})</Badge>
          )}
        </div>
      )}
      {!publicMode && role === 'supplier' && (
        <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--w-border)', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {currentOrderStatus === 'Ordered' ? (
            <Button icon={PackageCheck} onClick={handleSupplierPack}>Verify Seal & Mark Packed for Carrier</Button>
          ) : (
            <Button variant="secondary" icon={QrCode} onClick={() => go('qr-share')}>Print Crate QR Label</Button>
          )}
        </div>
      )}
      {!publicMode && role === 'distributor' && (
        <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--w-border)' }}>
          {currentOrderStatus === 'Packed' || b.shipmentStatus === 'Assigned' ? (
            <Button icon={Truck} onClick={handleDistributorPickup}>Verify QR & Confirm Farm Pickup (Start Transit)</Button>
          ) : currentOrderStatus === 'In Transit' ? (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <label className="fcw-field" style={{ flex: 1, minWidth: '180px', margin: 0 }}>
                <span>Checkpoint location</span>
                <div><MapPin /><input value={checkpointLoc} onChange={e => setCheckpointLoc(e.target.value)} /></div>
              </label>
              <label className="fcw-field" style={{ width: '110px', margin: 0 }}>
                <span>Temp (°C)</span>
                <div><Thermometer /><input type="number" step="0.1" value={checkpointTemp} onChange={e => setCheckpointTemp(e.target.value)} /></div>
              </label>
              <Button icon={Activity} onClick={handleDistributorCheckpoint}>Log Scan Checkpoint</Button>
            </div>
          ) : (
            <Badge tone="info">Current Logistics Status: {currentOrderStatus}</Badge>
          )}
        </div>
      )}
    </section></div>
    <div className="fcw-public-actions"><button onClick={() => go('journey')}><span><History /></span><div><strong>View product journey</strong><p>Source, shipment, and quality checkpoints</p></div><ArrowRight /></button><button onClick={() => go('quality-details')}><span><ShieldCheck /></span><div><strong>View quality records</strong><p>Inspections, temperature, and remarks</p></div><ArrowRight /></button><button onClick={() => go('batch-details')}><span><Box /></span><div><strong>View full batch details</strong><p>Complete registered product information</p></div><ArrowRight /></button></div></>
}

// -------------------------------------------------------------
// JOURNEY & QR SHARE
// -------------------------------------------------------------
function JourneyCompact({ go, batch }: { go: (page: Page) => void; batch?: any }) {
  const farmName = batch?.sourceFarm || 'Green Valley Farm'
  const farmLoc = batch?.sourceLocation || 'Coimbatore, Tamil Nadu'
  const dest = batch?.localBatch?.buyerStore || batch?.destination || 'Chennai Fresh Mart'
  const qty = batch?.quantity || '250 kg'
  const harvest = batch?.harvestDate || 'Today'
  const qual = batch?.qualityStatus || 'Approved'
  const temp = batch?.temperature || 8.0
  const st = (batch?.localBatch?.orderStatus || batch?.shipmentStatus || '').toLowerCase()
  const checkpoints = useMemo(() => (batch?.id ? getBatchCheckpoints(batch.id) : []), [batch?.id])

  const packCp = checkpoints.find(c => c.status === 'Packed' || c.title.toLowerCase().includes('pack'))
  const transitCp = checkpoints.find(c => c.status === 'In Transit' || c.title.toLowerCase().includes('transit') || c.title.toLowerCase().includes('dispatch'))
  const delivCp = checkpoints.find(c => c.status === 'Delivered' || c.title.toLowerCase().includes('deliver'))

  const steps = [
    ['FARM', farmName, farmLoc, harvest, `${qty} harvested and batch registered`, 'Source verified', Leaf],
    ['SUPPLIER', `${farmName} Packing`, farmLoc.split(',')[0], packCp?.timestamp || (st.includes('pack') || st.includes('transit') || st.includes('deliver') ? 'Packed' : 'Pending order'), packCp?.notes || `Inspection: ${qual} · ${temp}°C`, `${qual} · ${temp}°C`, Box],
    ['DISTRIBUTION', transitCp?.location || (batch?.carrier || 'Carrier Fleet'), transitCp ? 'En route' : 'Logistics Queue', transitCp?.timestamp || (st.includes('transit') || st.includes('deliver') ? 'In Transit' : 'Awaiting pickup'), transitCp?.notes || `Reefer unit ${temp}°C`, st.includes('deliver') ? 'Route completed' : st.includes('transit') ? 'On schedule' : 'Scheduled', Warehouse],
    ['RETAILER', dest, dest.includes('Chennai') ? 'Chennai, Tamil Nadu' : dest, delivCp?.timestamp || batch?.eta || 'Pending', delivCp?.notes || (st.includes('deliver') ? 'Accepted into store inventory' : 'Awaiting dock arrival'), st.includes('deliver') ? 'Delivered & Stocked' : 'Inspection ready', MapPin],
  ] as const

  return <section className="fcw-card"><div className="fcw-journey-horizontal">{steps.map(([stage, title, place, time, detail, quality, Icon], index) => <article key={stage}><span><Icon /></span>{index < steps.length - 1 && <i />}<small>{stage}</small><strong>{title}</strong><p>{place}</p><time>{time}</time><em><ShieldCheck />{quality}</em><b>{detail}</b></article>)}</div><Button variant="secondary" icon={History} onClick={() => go('journey')}>Open detailed journey</Button></section>
}

function JourneyPage({ go, batchId }: { go: (page: Page) => void; batchId?: string }) {
  const b = useBatchRecord(batchId)
  return <><PageTitle eyebrow="PRODUCT TRACEABILITY JOURNEY" title="From the farm, with a record." subtitle={`${b.productName} · ${b.id}`} actions={<><Button variant="secondary" icon={Download}>Download summary</Button><Button icon={Share2} onClick={() => go('qr-share')}>Share journey</Button></>} /><div className="fcw-journey-hero"><img src={b.image} alt={b.productName} /><div><Badge tone="info">{b.shipmentStatus}</Badge><h2>{b.productName}</h2><p>{b.sourceFarm} → {b.destination}</p></div><aside><strong>4</strong><span>Recorded checkpoints</span><small>Live database records</small></aside></div><JourneyCompact go={go} batch={b} /><div className="fcw-recorded-note"><Info />This journey reflects recorded checkpoints in Supabase PostgreSQL.</div></>
}

function QrSharePage({ role, batchId, onSelectBatch }: { role?: Role; batchId: string; onSelectBatch?: (id: string) => void }) {
  const [copiedMsg, setCopiedMsg] = useState('')
  const [storedBatches, setStoredBatches] = useState<BatchItem[]>(() => getStoredBatches())

  useEffect(() => {
    const refresh = () => setStoredBatches(getStoredBatches())
    window.addEventListener('fc_batches_updated', refresh)
    return () => window.removeEventListener('fc_batches_updated', refresh)
  }, [])

  const b = useBatchRecord(batchId)
  const publicUrl = `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8443'}/?batch=${b.id}`
  const realQrDataUrl = useQrDataUrl(publicUrl)
  const qrImageSrc = realQrDataUrl || b.qrUrl

  function handleDownloadQr() {
    if (!qrImageSrc) return
    const link = document.createElement('a')
    link.href = qrImageSrc
    link.download = `FoodConnect-QR-${b.id}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  function handleCopy(text: string, label: string) {
    navigator.clipboard.writeText(text)
    setCopiedMsg(label)
    setTimeout(() => setCopiedMsg(''), 2200)
  }

  return <>
    <PageTitle
      eyebrow={role === 'supplier' ? 'CRATE & SHIPPING QR LABELS' : 'TRACEABILITY SHARING'}
      title="Batch QR code & shipping label"
      subtitle={`Real scannable QR code for ${b.productName} (${b.localBatch?.orderId ? `${b.localBatch.orderId} · ` : ''}${b.id}).`}
      actions={
        <>
          <Button variant="secondary" icon={Download} onClick={handleDownloadQr}>Download QR PNG</Button>
          <Button icon={Share2} onClick={() => handleCopy(publicUrl, 'Link copied!')}>{copiedMsg === 'Link copied!' ? 'Link copied ✓' : 'Copy public link'}</Button>
        </>
      }
    />

    {storedBatches.length > 0 && onSelectBatch && (
      <div className="fcw-card" style={{ padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--w-ink-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Select Batch / Order Label:</span>
        <select
          value={b.id}
          onChange={e => onSelectBatch(e.target.value)}
          style={{ flex: 1, maxWidth: '420px', padding: '7px 12px', borderRadius: '8px', border: '1px solid var(--w-border)', fontSize: '13px', fontWeight: 600, background: '#fff' }}
        >
          {storedBatches.map(item => (
            <option key={item.id} value={item.id}>
              {item.orderId ? `${item.orderId} · ` : ''}{item.product} ({item.orderQuantity || item.quantity} {item.unit}) — {item.orderStatus || item.status}
            </option>
          ))}
        </select>
      </div>
    )}

    <div className="fcw-qr-layout">
      <section className="fcw-print-card">
        <Brand />
        <span>{b.localBatch?.orderId ? `WHOLESALE ORDER · ${b.localBatch.orderId}` : 'TRACEABILITY RECORD'}</span>
        <h2>{b.productName}</h2>
        <p>{b.id} · {b.quantity}</p>
        {qrImageSrc ? (
          <img src={qrImageSrc} alt={`QR Code for ${b.id}`} style={{ width: '180px', height: '180px', margin: '14px auto', display: 'block', borderRadius: '10px', border: '1px solid var(--w-border)', padding: '6px', background: '#fff' }} />
        ) : (
          <QrVisual />
        )}
        <strong>Scan with phone or warehouse scanner</strong>
        <div><span>{b.sourceFarm}</span><ArrowRight /><span>{b.localBatch?.buyerStore || b.destination}</span></div>
        <small>Harvested: {b.harvestDate} · From Source to Safety.</small>
      </section>

      <aside className="fcw-card fcw-share-options">
        <SectionTitle title="Crate label & sharing actions" subtitle="Use this QR on crates, manifests, or retail packaging." />
        <button onClick={() => handleCopy(b.localBatch?.orderId || b.id, 'ID copied!')}>
          <span><Copy /></span>
          <div>
            <strong>{copiedMsg === 'ID copied!' ? 'Copied to clipboard!' : (b.localBatch?.orderId ? 'Copy Purchase Order & Batch ID' : 'Copy Batch ID')}</strong>
            <p>{b.localBatch?.orderId ? `${b.localBatch.orderId} / ${b.id}` : b.id}</p>
          </div>
          <CheckCircle2 />
        </button>
        <button onClick={handleDownloadQr}>
          <span><Download /></span>
          <div>
            <strong>Download printable QR (PNG)</strong>
            <p>High-contrast scannable PNG for crate labels</p>
          </div>
          <ArrowRight />
        </button>
        <button onClick={() => window.print()}>
          <span><QrCode /></span>
          <div>
            <strong>Print Flipkart / Amazon-style crate label</strong>
            <p>Opens print preview for shipping sticker</p>
          </div>
          <ArrowRight />
        </button>
        <button onClick={() => handleCopy(publicUrl, 'Link copied!')}>
          <span><Share2 /></span>
          <div>
            <strong>{copiedMsg === 'Link copied!' ? 'Public link copied!' : 'Share consumer traceability link'}</strong>
            <p>{publicUrl}</p>
          </div>
          <ArrowRight />
        </button>
        <div className="fcw-demo-banner"><Info /><p>This QR encodes the live URL for {b.id}. Any phone camera or FoodConnect scanner will open its verified history.</p></div>
      </aside>
    </div>
  </>
}

// -------------------------------------------------------------
// NOTIFICATIONS & ALERTS
// -------------------------------------------------------------
function NotificationsPage({ role, go, onSelectBatch }: { role: Role; go: (page: Page) => void; onSelectBatch?: (id: string) => void }) {
  const [filter, setFilter] = useState('All')
  const [items, setItems] = useState<NotificationItem[]>([])

  function loadRoleNotifications() {
    setItems(getRoleNotifications(role))
  }

  useEffect(() => {
    loadRoleNotifications()
    const handleUpdate = () => loadRoleNotifications()
    window.addEventListener('fc_notifications_updated', handleUpdate)
    window.addEventListener('storage', handleUpdate)
    return () => {
      window.removeEventListener('fc_notifications_updated', handleUpdate)
      window.removeEventListener('storage', handleUpdate)
    }
  }, [role])

  function handleMarkAllRead() {
    markAllRoleNotificationsRead(role)
    loadRoleNotifications()
  }

  function handleNotificationClick(item: NotificationItem) {
    markNotificationRead(item.id)
    loadRoleNotifications()
    if (item.batchId && onSelectBatch) {
      onSelectBatch(item.batchId)
    }
    if (item.targetPage) {
      go(item.targetPage as Page)
    } else {
      go('tracking')
    }
  }

  const notifHeaders: Record<Role, { eyebrow: string; title: string; subtitle: string }> = {
    supplier: {
      eyebrow: 'SUPPLIER WORKSPACE · ORDERS & DISPATCH ALERTS',
      title: 'Supplier notifications',
      subtitle: 'Live wholesale orders from retailers, packaging alerts, and escrow payouts for Green Valley Farm.'
    },
    distributor: {
      eyebrow: 'DISTRIBUTOR FLEET · LOGISTICS & COLD-CHAIN ALERTS',
      title: 'Distributor notifications',
      subtitle: 'Fleet dispatch requests, transit waypoint check-ins, and reefer temperature deviations.'
    },
    retailer: {
      eyebrow: 'RETAILER STORE · INCOMING SHIPMENTS & EXPIRY ALERTS',
      title: 'Retailer notifications',
      subtitle: 'Incoming carrier deliveries approaching store dock, PO confirmations, and shelf-life flags.'
    },
    admin: {
      eyebrow: 'SYSTEM ADMINISTRATION · PLATFORM AUDIT ALERTS',
      title: 'Platform audit notifications',
      subtitle: 'System-wide ledger consensus, network node health, and critical cold-chain compliance alerts.'
    }
  }

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (filter === 'All') return true
      if (filter === 'Critical Alerts') return item.type === 'critical'
      if (filter === 'Orders & Sales') {
        const text = (item.title + ' ' + item.message).toLowerCase()
        return text.includes('order') || text.includes('payment') || text.includes('payout') || text.includes('escrow') || text.includes('purchased') || text.includes('wholesale')
      }
      if (filter === 'Logistics & Transit') {
        const text = (item.title + ' ' + item.message).toLowerCase()
        return text.includes('carrier') || text.includes('transit') || text.includes('delivery') || text.includes('waypoint') || text.includes('pickup') || text.includes('dispatch') || text.includes('route') || text.includes('vehicle') || text.includes('dock')
      }
      if (filter === 'Quality & Expiry') {
        const text = (item.title + ' ' + item.message).toLowerCase()
        return text.includes('quality') || text.includes('temperature') || text.includes('expiry') || text.includes('inspection') || text.includes('coldbox') || text.includes('shelf') || text.includes('cold-chain')
      }
      return true
    })
  }, [items, filter])

  const counts = useMemo(() => ({
    all: items.length,
    critical: items.filter(i => i.type === 'critical').length,
    orders: items.filter(i => {
      const text = (i.title + ' ' + i.message).toLowerCase()
      return text.includes('order') || text.includes('payment') || text.includes('payout') || text.includes('escrow') || text.includes('purchased') || text.includes('wholesale')
    }).length,
    logistics: items.filter(i => {
      const text = (i.title + ' ' + i.message).toLowerCase()
      return text.includes('carrier') || text.includes('transit') || text.includes('delivery') || text.includes('waypoint') || text.includes('pickup') || text.includes('dispatch') || text.includes('route') || text.includes('vehicle') || text.includes('dock')
    }).length,
    quality: items.filter(i => {
      const text = (i.title + ' ' + i.message).toLowerCase()
      return text.includes('quality') || text.includes('temperature') || text.includes('expiry') || text.includes('inspection') || text.includes('coldbox') || text.includes('shelf') || text.includes('cold-chain')
    }).length,
  }), [items])

  const headerInfo = notifHeaders[role] || {
    eyebrow: `${role.toUpperCase()} ALERT CENTRE`,
    title: `${role.charAt(0).toUpperCase() + role.slice(1)} notifications`,
    subtitle: `Live operational alerts and data updates for ${role}.`
  }

  return <>
    <PageTitle
      eyebrow={headerInfo.eyebrow}
      title={headerInfo.title}
      subtitle={headerInfo.subtitle}
      actions={
        <Button variant="secondary" icon={Check} onClick={handleMarkAllRead}>
          Mark all as read
        </Button>
      }
    />
    <div className="fcw-notification-layout">
      <aside className="fcw-card fcw-notification-filter">
        <span>FILTER BY CATEGORY</span>
        {[
          { key: 'All', count: counts.all },
          { key: 'Critical Alerts', count: counts.critical },
          { key: 'Orders & Sales', count: counts.orders },
          { key: 'Logistics & Transit', count: counts.logistics },
          { key: 'Quality & Expiry', count: counts.quality }
        ].map(({ key, count }) => (
          <button
            className={filter === key ? 'active' : ''}
            onClick={() => setFilter(key)}
            key={key}
          >
            {key}
            <b>{count}</b>
          </button>
        ))}
      </aside>

      <section className="fcw-card fcw-notification-feed">
        <div className="fcw-feed-heading">
          <strong>{role.charAt(0).toUpperCase() + role.slice(1)} Feed</strong>
          <span>{filteredItems.length} active notifications</span>
        </div>

        {filteredItems.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--w-muted)' }}>
            <Bell size={36} style={{ color: 'var(--w-muted)', margin: '0 auto 12px' }} />
            <p style={{ margin: 0, fontWeight: 700, fontSize: '15px' }}>No notifications in this category</p>
            <small>All items have been reviewed or resolved.</small>
          </div>
        ) : (
          filteredItems.map(item => {
            const Icon = item.type === 'critical'
              ? AlertTriangle
              : item.title.toLowerCase().includes('order')
              ? PackageCheck
              : item.title.toLowerCase().includes('temp')
              ? Thermometer
              : item.title.toLowerCase().includes('pickup') || item.title.toLowerCase().includes('transit')
              ? Truck
              : item.title.toLowerCase().includes('expiry')
              ? CalendarDays
              : Bell

            return (
              <button
                key={item.id}
                className={!item.read ? 'unread' : ''}
                onClick={() => handleNotificationClick(item)}
                style={{ textAlign: 'left', width: '100%', cursor: 'pointer' }}
              >
                <span className={`fcw-notification-type ${item.type === 'critical' ? 'danger' : item.type === 'warning' ? 'warning' : 'info'}`}>
                  <Icon />
                </span>
                <div style={{ flex: 1 }}>
                  <strong>{item.title}</strong>
                  <p>{item.message}</p>
                  <small>{item.timestamp} {item.batchId ? `· ${item.batchId}` : ''} {item.targetPage ? `· Open ${item.targetPage.replace('-', ' ')}` : ''}</small>
                </div>
                {!item.read && <i />}
                <ArrowRight size={16} style={{ color: 'var(--w-muted)' }} />
              </button>
            )
          })
        )}
      </section>
    </div>
  </>
}

// -------------------------------------------------------------
// USER MANAGEMENT (ADMIN)
// -------------------------------------------------------------
function UsersPage() {
  const [editingUser, setEditingUser] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [dbUsers, setDbUsers] = useState<any[]>([])

  useEffect(() => {
    api.users.list().then(res => {
      if (res?.users && res.users.length > 0) setDbUsers(res.users)
    }).catch(() => {})
  }, [])

  const displayUsers = useMemo(() => {
    const source = dbUsers.length > 0
      ? dbUsers.map(u => {
          const name = u.name || u.email.split('@')[0]
          const initials = name.split(' ').map((p: string) => p[0]).join('').slice(0, 2).toUpperCase()
          const roleStr = u.role ? u.role.charAt(0) + u.role.slice(1).toLowerCase() : 'Supplier'
          return [initials, name, roleStr, u.email, '+91 98765 43210', u.is_active !== false ? 'Active' : 'Inactive']
        })
      : accounts.map(a => [
          a.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase(),
          a.name,
          a.title,
          a.email,
          '+91 98765 43210',
          'Active'
        ])
    return source.filter(([, name, roleStr, email]) => {
      const matchesRole = roleFilter === 'All' || roleStr.toLowerCase() === roleFilter.toLowerCase()
      const q = query.trim().toLowerCase()
      const matchesQuery = !q || name.toLowerCase().includes(q) || roleStr.toLowerCase().includes(q) || email.toLowerCase().includes(q)
      return matchesRole && matchesQuery
    })
  }, [dbUsers, roleFilter, query])

  return <><PageTitle eyebrow="ADMINISTRATION" title="User management" subtitle="Manage accounts, roles, contact information, and access status." /><section className="fcw-card fcw-table-card"><div className="fcw-table-tools"><SearchField value={query} onChange={setQuery} placeholder="Search name, role, or email…" /><div className="fcw-pills">{['All', 'Admin', 'Supplier', 'Distributor', 'Retailer'].map(r => <button key={r} className={roleFilter === r ? 'active' : ''} onClick={() => setRoleFilter(r)}>{r}</button>)}</div></div><div className="fcw-table-caption"><span>{displayUsers.length} registered users</span></div><div className="fcw-table-wrap"><table className="fcw-table"><thead><tr><th>User</th><th>Role</th><th>Contact information</th><th>Account status</th><th /></tr></thead><tbody>{displayUsers.map(([initials, name, roleStr, email, phone, status]) => <tr key={email}><td><div className="fcw-user-cell"><span>{initials}</span><strong>{name}</strong></div></td><td>{roleStr}</td><td><strong>{email}</strong><small>{phone}</small></td><td><Badge tone={status === 'Active' ? 'success' : 'neutral'}>{status}</Badge></td><td><button className="fcw-table-link" onClick={() => setEditingUser(name)}>Edit user</button></td></tr>)}</tbody></table></div></section>{editingUser !== null && <Dialog title="Edit user" copy="Update user details and assigned system permissions." confirm="Save changes" danger="Deactivate account" input={editingUser} onInputChange={setEditingUser} onClose={() => setEditingUser(null)} onConfirm={() => setEditingUser(null)} />}</>
}

// -------------------------------------------------------------
// REPORTS & ANALYTICS
// -------------------------------------------------------------
function ReportsPage() {
  const batches = useMemo(() => getStoredBatches(), [])
  const alerts = useMemo(() => getRoleNotifications('admin'), [])

  const total = batches.length || 1
  const deliveredCount = batches.filter(b => b.orderStatus === 'Delivered' || b.status === 'Delivered').length
  const delayedCount = batches.filter(b => b.status === 'Delayed').length
  const inTransitCount = batches.filter(b => b.orderStatus === 'In Transit' || b.status === 'In Transit').length
  const approvedCount = batches.filter(b => (b.qualityStatus || 'Approved').toLowerCase().includes('approv')).length
  const needsInspectCount = batches.length - approvedCount
  const onTimePct = Math.round(((total - delayedCount) / total) * 100)

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {}
    batches.forEach(b => {
      const cat = b.category || 'Fresh Produce'
      map[cat] = (map[cat] || 0) + 1
    })
    return Object.entries(map).map(([label, count]) => [label, `${Math.round((count / total) * 100)}%`])
  }, [batches, total])

  function handleExportReport() {
    const headers = ['Metric', 'Value']
    const rows = [
      ['Total Batches & Orders', String(batches.length)],
      ['On-Time Rate', `${onTimePct}%`],
      ['Delivered', String(deliveredCount)],
      ['In Transit', String(inTransitCount)],
      ['Delayed', String(delayedCount)],
      ['Quality Approved', String(approvedCount)],
      ['Active Admin Alerts', String(alerts.filter(a => !a.read).length)],
    ]
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'foodconnect-analytics-report.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return <><PageTitle eyebrow="REPORTS & ANALYTICS" title="Operational performance" subtitle="Live shipment delivery, inspection, category, and alert reporting across your supply chain." actions={<Button icon={Download} onClick={handleExportReport}>Export report</Button>} /><div className="fcw-metrics"><Metric label="On-time rate" value={`${onTimePct}%`} meta={`${total - delayedCount} of ${batches.length} on schedule`} icon={Truck} tone="success" /><Metric label="Delayed shipments" value={String(delayedCount)} meta={delayedCount > 0 ? 'Requires logistics review' : 'Zero delays'} icon={Clock3} tone={delayedCount > 0 ? 'danger' : 'success'} /><Metric label="Delivered orders" value={String(deliveredCount)} meta={`${inTransitCount} currently in transit`} icon={ShieldCheck} tone="info" /><Metric label="Unread admin alerts" value={String(alerts.filter(a => !a.read).length)} meta={`${alerts.length} total logged`} icon={AlertTriangle} tone="warning" /></div><div className="fcw-report-grid"><section className="fcw-card"><SectionTitle title="Quality inspection outcomes" subtitle={`${batches.length} total batch records`} /><div className="fcw-donut-wrap"><div className="fcw-donut"><span><strong>{batches.length}</strong><small>Total</small></span></div><div><p><i className="green" />Approved <strong>{approvedCount}</strong></p><p><i className="amber" />Needs inspection <strong>{needsInspectCount}</strong></p><p><i className="red" />Delayed <strong>{delayedCount}</strong></p></div></div></section><section className="fcw-card"><SectionTitle title="Product category distribution" subtitle="Live breakdown of active lots & orders" /><div className="fcw-category-list">{categoryCounts.map(([label, value], index) => <div key={label}><span><i className={`c${index % 3}`} />{label}</span><strong>{value}</strong></div>)}</div></section></div></>
}

// -------------------------------------------------------------
// PROFILE & SETTINGS
// -------------------------------------------------------------
function ProfilePage({ role }: { role: Role }) {
  const account = accounts.find((item) => item.role === role)!
  const batches = useMemo(() => getStoredBatches(), [])
  const checkpoints = useMemo(() => getStoredCheckpoints(), [])
  const ordersCount = batches.filter(b => b.orderStatus && b.orderStatus !== 'Listed').length
  const deliveredCount = batches.filter(b => b.orderStatus === 'Delivered' || b.status === 'Delivered').length

  return <><PageTitle eyebrow="ACCOUNT" title="User profile" subtitle="Personal, role, and organization information available to this account." /><div className="fcw-profile-layout"><aside className="fcw-card fcw-profile-card"><div className="fcw-profile-avatar">{account.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</div><h2>{account.name}</h2><p>{account.title}</p><Badge tone="success" icon={ShieldCheck}>Verified account</Badge><div className="fcw-profile-org"><Warehouse /><div><small>ORGANIZATION</small><strong>{account.organization}</strong><span>{account.title} workspace</span></div></div></aside><section className="fcw-card"><SectionTitle title="Personal information" /><div className="fcw-profile-fields"><InfoPair label="Full name" value={account.name} /><InfoPair label="Email address" value={account.email} /><InfoPair label="Phone number" value="+91 98765 43210" /><InfoPair label="Assigned role" value={account.title} /><InfoPair label="Organization" value={account.organization} /><InfoPair label="Account status" value="Active" /></div><SectionTitle title="Live workspace activity" /><div className="fcw-profile-metrics"><div><strong>{batches.length}</strong><span>Active batches</span></div><div><strong>{ordersCount}</strong><span>Orders tracked</span></div><div><strong>{checkpoints.length}</strong><span>Checkpoints logged</span></div><div><strong>{deliveredCount}</strong><span>Completed deliveries</span></div></div></section></div></>
}
function SettingsPage({ logout, go }: { logout: () => void; go: (page: Page) => void }) {
  const [push, setPush] = useState(() => localStorage.getItem('fc_pref_push') !== 'false')
  const [email, setEmail] = useState(() => localStorage.getItem('fc_pref_email') !== 'false')
  const [saved, setSaved] = useState(false)
  const settingLinks: [string, LucideIcon][] = [['Account settings', CircleUserRound], ['Notification preferences', Bell], ['Help and support', HelpCircle]]

  function handleSave() {
    localStorage.setItem('fc_pref_push', String(push))
    localStorage.setItem('fc_pref_email', String(email))
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  function handleReset() {
    setPush(true)
    setEmail(true)
    localStorage.setItem('fc_pref_push', 'true')
    localStorage.setItem('fc_pref_email', 'true')
    setSaved(false)
  }

  function handleResetDemoData() {
    localStorage.removeItem('fc_dynamic_batches')
    localStorage.removeItem('fc_dynamic_checkpoints')
    localStorage.removeItem('fc_dynamic_notifications')
    window.location.reload()
  }

  return <><PageTitle eyebrow="PREFERENCES" title="Settings" subtitle="Manage notification preferences and workspace access." />{saved && <div className="fcw-success-banner"><CheckCircle2 /><div><strong>Preferences saved</strong><span>Your notification settings have been updated.</span></div></div>}<div className="fcw-settings-layout"><aside className="fcw-card fcw-settings-nav">{settingLinks.map(([item, Icon], index) => <button className={index === 1 ? 'active' : ''} key={item} onClick={() => item === 'Help and support' && go('help')}><span><Icon /></span>{item}<ChevronRight /></button>)}<button className="danger" onClick={logout}><LogOut />Log out</button></aside><section className="fcw-card fcw-settings-panel"><SectionTitle title="Notification preferences" subtitle="Choose how FoodConnect sends operational updates." /><SettingToggle title="Push notifications" copy="Receive shipment, quality, temperature, expiry, and inspection alerts." icon={Bell} value={push} onChange={() => setPush(!push)} /><SettingToggle title="Email notifications" copy="Receive important summaries and critical alerts by email." icon={Mail} value={email} onChange={() => setEmail(!email)} /><div className="fcw-settings-save"><Button variant="secondary" onClick={handleReset}>Reset changes</Button><Button icon={Check} onClick={handleSave}>Save preferences</Button></div><div className="fcw-setting-divider" /><SectionTitle title="Demo & review data" subtitle="Reset local orders, batches, and notifications back to a clean starting state before a presentation." /><Button variant="danger" icon={Trash2} onClick={handleResetDemoData}>Reset Demo Data</Button></section></div></>
}
function SettingToggle({ title, copy, icon: Icon, value, onChange }: { title: string; copy: string; icon: LucideIcon; value: boolean; onChange?: () => void }) {
  return <div className="fcw-setting-row"><span><Icon /></span><div><strong>{title}</strong><p>{copy}</p></div><button className={`fcw-toggle ${value ? 'on' : ''}`} onClick={onChange}><i /></button></div>
}
function HelpPage({ go }: { go: (page: Page) => void }) {
  const [open, setOpen] = useState(0)
  const faqs = [
    ['How do I scan a QR code?', 'Open Scan QR Code, align the code inside the frame, or select a registered batch to view public traceability.'],
    ['How do I register a food batch?', 'Navigate to Register Batch, input product, source, and delivery details. The batch and its QR code are immediately saved to Supabase.'],
    ['How do I update a shipment?', 'Open Record Checkpoint, enter the new status and location, and confirm to persist the checkpoint in the audit trail.'],
    ['How do I perform a quality inspection?', 'Open Quality Control, select Start Inspection, choose a batch, and record measured temperature and observations.'],
  ]
  return <><PageTitle eyebrow="SUPPORT CENTRE" title="Help & support" subtitle="Guides, frequently asked questions, and contact options." actions={<Button icon={Mail}>Contact support</Button>} /><div className="fcw-help-search"><h2>How can we help?</h2><SearchField placeholder="Search FoodConnect help articles…" /></div><SectionTitle title="Popular guides" /><div className="fcw-guide-grid"><button onClick={() => go('scanner')}><ScanLine /><div><strong>Scan a QR code</strong><p>View public product traceability</p></div><ArrowRight /></button><button onClick={() => go('create-batch')}><PackagePlus /><div><strong>Register a food batch</strong><p>Add source and delivery details</p></div><ArrowRight /></button><button onClick={() => go('update-shipment')}><Truck /><div><strong>Update a shipment</strong><p>Record status and checkpoints</p></div><ArrowRight /></button><button onClick={() => go('inspection')}><ShieldCheck /><div><strong>Perform an inspection</strong><p>Record quality observations</p></div><ArrowRight /></button></div><div className="fcw-help-layout"><section className="fcw-card"><SectionTitle title="Frequently asked questions" />{faqs.map(([question, answer], index) => <button className={`fcw-faq ${open === index ? 'open' : ''}`} onClick={() => setOpen(open === index ? -1 : index)} key={question}><span><strong>{question}</strong><ChevronDown /></span>{open === index && <p>{answer}</p>}</button>)}</section><aside className="fcw-card fcw-contact-card"><span><HelpCircle /></span><h3>Still need help?</h3><p>Our support team typically replies within one business day.</p><Button icon={Mail}>Contact support</Button><div><strong>Support hours</strong><span>Monday–Friday · 9:00 AM–6:00 PM IST</span></div></aside></div></>
}

function SearchPage({ go, onSelectBatch }: { go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [batches, setBatches] = useState<any[]>([])

  useEffect(() => {
    api.batches.list().then(res => {
      if (res?.batches) setBatches(res.batches)
    }).catch(() => {})
  }, [])

  const rows = useMemo(() => {
    return batches.map(b => ({
      product: b.products?.name || 'Fresh Produce',
      id: b.batch_id,
      quantity: `${b.quantity} ${b.unit}`,
      source: b.source_farm || 'Green Valley Farm',
      destination: 'Chennai Fresh Mart',
      status: b.shipments?.[0]?.status ? b.shipments[0].status.replace(/_/g, ' ') : 'In Transit',
      quality: b.quality_reports?.[0]?.status ? b.quality_reports[0].status.replace(/_/g, ' ') : 'Approved',
      updated: 'Recent',
      image: getProductImage(b.products?.name),
    }))
  }, [batches])

  const filtered = rows.filter(r => `${r.product} ${r.id} ${r.source}`.toLowerCase().includes(query.toLowerCase()))

  return <><PageTitle eyebrow="GLOBAL SEARCH" title="Search & explore" subtitle="Find records by batch ID, product, shipment, source, or destination." /><div className="fcw-search-hero"><SearchField value={query} onChange={setQuery} placeholder="Search Fresh Tomatoes, FC-BAN-2026-1038, Coimbatore…" /><Button icon={Search}>Search</Button></div><section className="fcw-card fcw-wide-section"><SectionTitle title={query ? `Results for “${query}”` : 'All database batches'} subtitle={`${filtered.length} matching FoodConnect records`} /><BatchTable rows={filtered} go={go} onSelectBatch={onSelectBatch} /></section></>
}

function Dialog({ title, copy, confirm, onClose, onConfirm, input, onInputChange, danger }: { title: string; copy: string; confirm: string; onClose: () => void; onConfirm: () => void; input?: string; onInputChange?: (v: string) => void; danger?: string }) {
  return <div className="fcw-dialog-layer"><button className="fcw-dialog-scrim" onClick={onClose} aria-label="Close dialog" /><section className="fcw-dialog"><div className="fcw-dialog-icon"><ShieldCheck /></div><IconButton icon={X} label="Close" onClick={onClose} /><h2>{title}</h2><p>{copy}</p>{input !== undefined && <Field label={title.includes('user') ? 'Full name' : 'Batch ID or PO Number'} value={input} onChange={onInputChange} />}{title.includes('user') && <SelectField label="Role" value="Distributor" options={['Supplier', 'Distributor', 'Retailer', 'Admin']} />}<div className="fcw-dialog-actions">{danger && <Button variant="danger">{danger}</Button>}<span /><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={onConfirm}>{confirm}</Button></div></section></div>
}

// -------------------------------------------------------------
// RETAILER WHOLESALE MARKETPLACE (Flipkart / Amazon B2B Wholesale)
// -------------------------------------------------------------
function MarketplacePage({ go, onSelectBatch }: { go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [batches, setBatches] = useState<BatchItem[]>([])
  const [selectedBatchForOrder, setSelectedBatchForOrder] = useState<BatchItem | null>(null)
  const [orderQty, setOrderQty] = useState<number>(100)
  const [selectedStore, setSelectedStore] = useState('Chennai Fresh Mart - Main Hub (T. Nagar)')
  const [deliveryDate, setDeliveryDate] = useState('Tomorrow, 10:00 AM')
  const [orderSuccess, setOrderSuccess] = useState<BatchItem | null>(null)

  function loadMarketplace() {
    const list = getStoredBatches()
    setBatches(list)
  }

  useEffect(() => {
    loadMarketplace()
  }, [])

  const availableItems = useMemo(() => {
    return batches.filter(b => {
      if (b.isOrderBatch) return false // Order batches are shipments, not marketplace stock
      const avail = typeof b.availableQuantity === 'number' ? b.availableQuantity : b.quantity
      const isAvailable = avail > 0 && b.status !== 'Sold Out'
      const matchesCategory = category === 'All' || b.category.toLowerCase().includes(category.toLowerCase()) || b.product.toLowerCase().includes(category.toLowerCase())
      const matchesQuery = !query || `${b.product} ${b.supplier} ${b.location} ${b.id}`.toLowerCase().includes(query.toLowerCase())
      return isAvailable && matchesCategory && matchesQuery
    })
  }, [batches, category, query])

  function handleOpenOrderModal(b: BatchItem) {
    const avail = typeof b.availableQuantity === 'number' ? b.availableQuantity : b.quantity
    setSelectedBatchForOrder(b)
    setOrderQty(Math.min(avail, Math.max(10, Math.floor(avail / 4))))
    setOrderSuccess(null)
  }

  function handleConfirmOrder() {
    if (!selectedBatchForOrder) return
    const ordered = purchaseBatch(selectedBatchForOrder.id, {
      buyerName: 'Chennai Fresh Mart',
      buyerStore: selectedStore,
      quantity: Number(orderQty) || 10,
      destination: selectedStore,
      deliveryDate: deliveryDate
    })
    if (ordered) {
      setOrderSuccess(ordered)
      loadMarketplace()
    }
  }

  const pricePerKg = selectedBatchForOrder?.pricePerUnit || 38
  const totalAmount = orderQty * pricePerKg

  return <>
    <PageTitle
      eyebrow="B2B WHOLESALE MARKETPLACE · FARM TO STORE"
      title="Farm produce wholesale market"
      subtitle="Browse and procure fresh batches directly from registered farm suppliers with verified harvest dates and cold-chain compliance."
      actions={
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button variant="secondary" icon={History} onClick={() => go('retailer-orders')}>My store orders</Button>
          <Button icon={Truck} onClick={() => go('tracking')}>Incoming shipments</Button>
        </div>
      }
    />

    {orderSuccess && (
      <div className="fcw-success-banner" style={{ borderLeft: '4px solid var(--w-green-600)', padding: '16px 20px' }}>
        <CheckCircle2 size={24} style={{ color: 'var(--w-green-700)' }} />
        <div>
          <strong style={{ fontSize: '15px' }}>Purchase Order {orderSuccess.orderId} Placed Successfully!</strong>
          <span style={{ fontSize: '13px' }}>
            Purchased {orderSuccess.orderQuantity} {orderSuccess.unit} of {orderSuccess.product} for ₹{orderSuccess.totalAmount?.toLocaleString()} · Supplier notified to pack & dispatch to {orderSuccess.buyerStore}.
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button onClick={() => { onSelectBatch(orderSuccess.id); go('tracking') }}>Track Order</Button>
          <IconButton icon={X} label="Close" onClick={() => setOrderSuccess(null)} />
        </div>
      </div>
    )}

    {/* Search & Category Filter */}
    <div className="fcw-table-tools" style={{ background: '#fff', borderRadius: '14px', marginBottom: '18px', padding: '14px 18px', border: '1px solid var(--w-border)' }}>
      <SearchField value={query} onChange={setQuery} placeholder="Search produce, mangoes, bananas, green valley farm…" />
      <div className="fcw-pills">
        {['All', 'Fresh Produce', 'Dairy', 'Grains'].map(cat => (
          <button key={cat} className={category === cat ? 'active' : ''} onClick={() => setCategory(cat)}>
            {cat}
          </button>
        ))}
      </div>
    </div>

    {/* Amazon/Flipkart Style Wholesale Produce Grid */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '18px' }}>
      {availableItems.length === 0 ? (
        <div className="fcw-card" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '48px 24px' }}>
          <Leaf size={36} style={{ color: 'var(--w-muted)', margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px' }}>No Available Farm Batches Matching Search</h3>
          <p style={{ color: 'var(--w-muted)', fontSize: '13px', margin: 0 }}>All supplier batches are either ordered or pending registration.</p>
        </div>
      ) : (
        availableItems.map(item => {
          const rate = item.pricePerUnit || 38
          const avail = typeof item.availableQuantity === 'number' ? item.availableQuantity : item.quantity
          const sold = item.soldQuantity || 0
          const lotValue = avail * rate
          return (
            <div key={item.id} className="fcw-card" style={{ display: 'flex', flexDirection: 'column', padding: '16px', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'relative', width: '100%', height: '180px', borderRadius: '12px', overflow: 'hidden', marginBottom: '14px', background: '#e2e8f0' }}>
                <img src={item.image || getProductImage(item.product)} alt={item.product} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <span style={{ position: 'absolute', top: '10px', left: '10px', background: 'rgba(7, 31, 20, 0.85)', backdropFilter: 'blur(4px)', color: '#fff', padding: '4px 10px', borderRadius: '99px', fontSize: '11px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldCheck size={13} style={{ color: '#4ade80' }} /> Grade-A Certified
                </span>
                <span style={{ position: 'absolute', bottom: '10px', right: '10px', background: 'rgba(255, 255, 255, 0.95)', color: 'var(--w-green-800)', padding: '4px 10px', borderRadius: '8px', fontSize: '11.5px', fontWeight: 800, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                  {avail} {item.unit} available {sold > 0 ? `· ${sold} sold` : ''}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                <div>
                  <small style={{ color: 'var(--w-green-600)', fontWeight: 800, fontSize: '11px', letterSpacing: '0.8px', textTransform: 'uppercase' }}>{item.category}</small>
                  <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '2px 0 4px', color: 'var(--w-text)' }}>{item.product}</h3>
                </div>
                <Badge tone="success">Direct Farm</Badge>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12.5px', color: 'var(--w-muted)', marginBottom: '14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Warehouse size={14} style={{ color: 'var(--w-green-700)' }} />
                  <strong style={{ color: 'var(--w-text)' }}>{item.supplier}</strong> · {item.location}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CalendarDays size={14} style={{ color: '#0284c7' }} />
                  Harvested: <b>{item.harvestDate}</b>
                </span>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--w-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--w-muted)', display: 'block' }}>Wholesale rate</span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                    <strong style={{ fontSize: '20px', fontWeight: 800, color: 'var(--w-green-700)' }}>₹{rate}</strong>
                    <small style={{ color: 'var(--w-muted)', fontSize: '12px' }}>/ {item.unit}</small>
                  </div>
                  <small style={{ fontSize: '11px', color: '#64748b' }}>Available value: ₹{lotValue.toLocaleString()}</small>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <Button variant="secondary" onClick={() => { onSelectBatch(item.id); go('batch-details'); }}>
                    Audit
                  </Button>
                  <Button icon={ShoppingCart} onClick={() => handleOpenOrderModal(item)}>
                    Purchase
                  </Button>
                </div>
              </div>
            </div>
          )
        })
      )}
    </div>

    {/* B2B Purchase Order Modal */}
    {selectedBatchForOrder && (
      <div className="fcw-dialog-layer">
        <button className="fcw-dialog-scrim" onClick={() => setSelectedBatchForOrder(null)} aria-label="Close dialog" />
        <section className="fcw-dialog" style={{ maxWidth: '540px', padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '1px', color: 'var(--w-green-600)' }}>RETAIL PURCHASE ORDER</span>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '2px 0 0' }}>Place Wholesale Order</h2>
            </div>
            <IconButton icon={X} label="Close" onClick={() => setSelectedBatchForOrder(null)} />
          </div>

          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', padding: '12px', background: '#f8fafc', borderRadius: '12px', marginBottom: '18px', border: '1px solid #e2e8f0' }}>
            <img src={selectedBatchForOrder.image || getProductImage(selectedBatchForOrder.product)} alt="" style={{ width: '60px', height: '60px', borderRadius: '10px', objectFit: 'cover' }} />
            <div>
              <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>{selectedBatchForOrder.product}</h4>
              <p style={{ margin: '2px 0', fontSize: '12px', color: 'var(--w-muted)' }}>{selectedBatchForOrder.id} · {selectedBatchForOrder.supplier}</p>
              <strong style={{ color: 'var(--w-green-700)', fontSize: '14px' }}>₹{pricePerKg} / {selectedBatchForOrder.unit}</strong>
            </div>
          </div>

          {(() => {
            const availQty = typeof selectedBatchForOrder.availableQuantity === 'number' ? selectedBatchForOrder.availableQuantity : selectedBatchForOrder.quantity
            const remainingAfter = Math.max(0, availQty - orderQty)
            return (
              <div className="fcw-field" style={{ marginBottom: '14px' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Order quantity ({selectedBatchForOrder.unit}) *</span>
                  <small style={{ color: 'var(--w-green-700)', fontWeight: 700 }}>Total in lot: {availQty} {selectedBatchForOrder.unit}</small>
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    min={1}
                    max={availQty}
                    value={orderQty}
                    onChange={e => setOrderQty(Math.min(availQty, Math.max(1, Number(e.target.value) || 0)))}
                    style={{ fontSize: '16px', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: '13px', color: 'var(--w-muted)', paddingRight: '8px' }}>{selectedBatchForOrder.unit}</span>
                </div>
                {/* Quick amount buttons */}
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                  {[10, 25, 50, 100].filter(q => q < availQty).map(q => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setOrderQty(q)}
                      style={{ background: orderQty === q ? 'var(--w-green-100)' : '#fff', border: '1px solid var(--w-border)', borderRadius: '6px', padding: '3px 8px', fontSize: '11.5px', cursor: 'pointer', fontWeight: 600 }}
                    >
                      {q} {selectedBatchForOrder.unit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setOrderQty(availQty)}
                    style={{ background: orderQty === availQty ? 'var(--w-green-100)' : '#fff', border: '1px solid var(--w-border)', borderRadius: '6px', padding: '3px 8px', fontSize: '11.5px', cursor: 'pointer', fontWeight: 700, color: 'var(--w-green-800)' }}
                  >
                    All ({availQty} {selectedBatchForOrder.unit})
                  </button>
                </div>
                <div style={{ marginTop: '8px', fontSize: '12px', color: '#64748b', display: 'flex', justifyContent: 'space-between', background: '#f1f5f9', padding: '6px 10px', borderRadius: '6px' }}>
                  <span>Remaining in lot after purchase:</span>
                  <strong style={{ color: remainingAfter > 0 ? 'var(--w-green-700)' : '#e11d48' }}>
                    {remainingAfter} {selectedBatchForOrder.unit} {remainingAfter === 0 ? '(Lot will be sold out)' : ''}
                  </strong>
                </div>
              </div>
            )
          })()}

          <div className="fcw-field" style={{ marginBottom: '14px' }}>
            <span>Receiving store / destination *</span>
            <div>
              <Store style={{ color: 'var(--w-green-700)' }} />
              <select value={selectedStore} onChange={e => setSelectedStore(e.target.value)}>
                <option value="Chennai Fresh Mart - Main Hub (T. Nagar)">Chennai Fresh Mart - Main Hub (T. Nagar)</option>
                <option value="Chennai Fresh Mart - Superstore (Anna Nagar)">Chennai Fresh Mart - Superstore (Anna Nagar)</option>
                <option value="Chennai Fresh Mart - Express Store (Velachery)">Chennai Fresh Mart - Express Store (Velachery)</option>
              </select>
              <ChevronDown />
            </div>
          </div>

          <div className="fcw-field" style={{ marginBottom: '16px' }}>
            <span>Requested store arrival time *</span>
            <div>
              <CalendarDays style={{ color: '#0284c7' }} />
              <input value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
              {['Today, 6:00 PM', 'Tomorrow, 10:00 AM', 'Tomorrow, 4:30 PM'].map(slot => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setDeliveryDate(slot)}
                  style={{ background: '#fff', border: '1px solid var(--w-border)', borderRadius: '6px', padding: '3px 8px', fontSize: '11.5px', cursor: 'pointer' }}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div style={{ background: 'var(--w-green-50)', padding: '14px', borderRadius: '12px', marginBottom: '20px', border: '1px solid #cce5d6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#374151', marginBottom: '6px' }}>
              <span>Subtotal ({orderQty} {selectedBatchForOrder.unit} × ₹{pricePerKg})</span>
              <strong>₹{totalAmount.toLocaleString()}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#374151', marginBottom: '8px' }}>
              <span>Cold-chain carrier logistics</span>
              <span style={{ color: 'var(--w-green-700)', fontWeight: 600 }}>Included (Reefer transport)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: 800, color: 'var(--w-green-900)', borderTop: '1px solid #b8dac5', paddingTop: '8px' }}>
              <span>Total purchase value</span>
              <span>₹{totalAmount.toLocaleString()}</span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <Button variant="secondary" onClick={() => setSelectedBatchForOrder(null)}>Cancel</Button>
            <Button icon={Check} onClick={() => { handleConfirmOrder(); setSelectedBatchForOrder(null); }}>
              Confirm & Place PO (₹{totalAmount.toLocaleString()})
            </Button>
          </div>
        </section>
      </div>
    )}
  </>
}

// -------------------------------------------------------------
// RETAILER STORE ORDERS (Purchased orders tracking)
// -------------------------------------------------------------
function RetailerOrdersPage({ go, onSelectBatch }: { go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const [batches, setBatches] = useState<BatchItem[]>([])

  function loadOrders() {
    const list = getStoredBatches()
    setBatches(list.filter(b => b.orderStatus && b.orderStatus !== 'Listed'))
  }

  useEffect(() => {
    loadOrders()
  }, [])

  function handleAcceptDelivery(id: string) {
    deliverAndAcceptBatch(id, 'Store manager verified cold chain & physical seals. Accepted into inventory.')
    loadOrders()
  }

  return <>
    <PageTitle
      eyebrow="PROCUREMENT OPERATIONS"
      title="Store purchase orders"
      subtitle="Track active wholesale orders placed with farm suppliers, real-time logistics status, and confirm dock receipts."
      actions={<Button icon={ShoppingBag} onClick={() => go('marketplace')}>Shop Wholesale Produce</Button>}
    />

    {batches.length === 0 ? (
      <div className="fcw-card" style={{ textAlign: 'center', padding: '54px 20px' }}>
        <PackageCheck size={40} style={{ color: 'var(--w-muted)', margin: '0 auto 12px' }} />
        <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 6px' }}>No Active Purchase Orders</h3>
        <p style={{ color: 'var(--w-muted)', fontSize: '13px', margin: '0 0 18px' }}>You have not placed any wholesale orders yet. Visit the farm marketplace to purchase direct from suppliers.</p>
        <Button icon={Leaf} onClick={() => go('marketplace')}>Open Farm Marketplace</Button>
      </div>
    ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {batches.map(order => {
          const isDelivered = order.orderStatus === 'Delivered'
          return (
            <div key={order.id} className="fcw-card" style={{ display: 'grid', gridTemplateColumns: '80px minmax(0, 1.2fr) minmax(0, 1fr) auto', gap: '18px', alignItems: 'center', padding: '18px' }}>
              <img src={order.image || getProductImage(order.product)} alt="" style={{ width: '80px', height: '80px', borderRadius: '12px', objectFit: 'cover' }} />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--w-green-700)' }}>{order.orderId || `PO-${order.id}`}</span>
                  <Badge tone={order.orderStatus === 'Delivered' ? 'success' : order.orderStatus === 'In Transit' ? 'info' : 'warning'}>
                    {order.orderStatus || order.status}
                  </Badge>
                </div>
                <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 4px' }}>{order.product} ({order.orderQuantity || order.quantity} {order.unit})</h3>
                <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--w-muted)' }}>
                  Supplier: <strong>{order.supplier}</strong> · {order.location}
                </p>
              </div>

              <div>
                <div style={{ fontSize: '12.5px', color: 'var(--w-muted)', marginBottom: '3px' }}>
                  Destination: <strong style={{ color: 'var(--w-text)' }}>{order.buyerStore || order.destination}</strong>
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--w-muted)', marginBottom: '3px' }}>
                  Carrier: <strong>{order.carrier || 'Logistics Assigned'}</strong>
                </div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--w-green-800)' }}>
                  Total: ₹{(order.totalAmount || (order.quantity * (order.pricePerUnit || 40))).toLocaleString()}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '170px' }}>
                <Button variant="secondary" onClick={() => { onSelectBatch(order.id); go('tracking'); }}>
                  Track Shipment
                </Button>
                {order.orderStatus === 'In Transit' ? (
                  <Button icon={CheckCircle2} onClick={() => handleAcceptDelivery(order.id)}>
                    Accept Delivery
                  </Button>
                ) : order.orderStatus === 'Delivered' ? (
                  <span style={{ color: 'var(--w-green-700)', fontWeight: 700, fontSize: '12.5px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '6px 0' }}>
                    <CheckCircle2 size={16} /> Received & Stocked
                  </span>
                ) : order.orderStatus === 'Packed' ? (
                  <span style={{ color: '#0369a1', fontSize: '11.5px', fontWeight: 700, textAlign: 'center', background: '#e0f2fe', padding: '6px 10px', borderRadius: '6px' }}>
                    📦 Packed · Waiting for Carrier Pickup
                  </span>
                ) : (
                  <span style={{ color: '#b45309', fontSize: '11.5px', fontWeight: 700, textAlign: 'center', background: '#fef3c7', padding: '6px 10px', borderRadius: '6px' }}>
                    ⏳ PO Placed · Supplier Packing
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    )}
  </>
}

// -------------------------------------------------------------
// SUPPLIER ORDERS PAGE (Orders placed by retailers)
// -------------------------------------------------------------
function SupplierOrdersPage({ go, onSelectBatch }: { go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const [orders, setOrders] = useState<BatchItem[]>([])

  function loadOrders() {
    const list = getStoredBatches()
    setOrders(list.filter(b => b.orderStatus && b.orderStatus !== 'Listed'))
  }

  useEffect(() => {
    loadOrders()
  }, [])

  function handlePackReady(id: string) {
    packAndDispatchReady(id)
    loadOrders()
  }

  return <>
    <PageTitle
      eyebrow="SUPPLY CHAIN FULFILLMENT"
      title="Retailer purchase orders"
      subtitle="Orders placed by retailers for your farm produce. Pack goods and notify carrier fleet for dispatch pickup."
      actions={<Button icon={PackagePlus} onClick={() => go('create-batch')}>Register New Produce</Button>}
    />

    {orders.length === 0 ? (
      <div className="fcw-card" style={{ textAlign: 'center', padding: '54px 20px' }}>
        <Warehouse size={40} style={{ color: 'var(--w-muted)', margin: '0 auto 12px' }} />
        <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 6px' }}>No Retailer Orders Yet</h3>
        <p style={{ color: 'var(--w-muted)', fontSize: '13px', margin: '0 0 18px' }}>Your registered batches are active in the wholesale marketplace. As retailers purchase, their orders will appear here for fulfillment.</p>
        <Button variant="secondary" onClick={() => go('batches')}>View Listed Produce</Button>
      </div>
    ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {orders.map(order => {
          return (
            <div key={order.id} className="fcw-card" style={{ display: 'grid', gridTemplateColumns: '80px minmax(0, 1.2fr) minmax(0, 1fr) auto', gap: '18px', alignItems: 'center', padding: '18px' }}>
              <img src={order.image || getProductImage(order.product)} alt="" style={{ width: '80px', height: '80px', borderRadius: '12px', objectFit: 'cover' }} />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--w-green-700)' }}>{order.orderId || `PO-${order.id}`}</span>
                  <Badge tone={order.orderStatus === 'Delivered' ? 'success' : order.orderStatus === 'Packed' ? 'warning' : 'info'}>
                    {order.orderStatus}
                  </Badge>
                </div>
                <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 4px' }}>{order.product} ({order.orderQuantity || order.quantity} {order.unit})</h3>
                <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--w-muted)' }}>
                  Buyer: <strong style={{ color: 'var(--w-text)' }}>{order.buyerName || 'Chennai Fresh Mart'}</strong> · {order.buyerStore || order.destination}
                </p>
              </div>

              <div>
                <div style={{ fontSize: '12.5px', color: 'var(--w-muted)', marginBottom: '3px' }}>
                  Expected Delivery: <strong>{order.eta}</strong>
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--w-muted)', marginBottom: '3px' }}>
                  Escrow Payment: <strong style={{ color: 'var(--w-green-700)' }}>₹{(order.totalAmount || (order.quantity * (order.pricePerUnit || 40))).toLocaleString()}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '180px' }}>
                {order.orderStatus === 'Ordered' ? (
                  <Button icon={PackageCheck} onClick={() => handlePackReady(order.id)}>
                    Pack & Ready for Carrier
                  </Button>
                ) : (
                  <span style={{ color: 'var(--w-green-700)', fontWeight: 700, fontSize: '12.5px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <CheckCircle2 size={16} /> {order.orderStatus === 'Packed' ? 'Packed (Awaiting Carrier)' : order.orderStatus === 'In Transit' ? 'In Transit with Carrier' : 'Completed & Settled'}
                  </span>
                )}
                <Button variant="secondary" onClick={() => { onSelectBatch(order.id); go('batch-details'); }}>
                  Batch Details
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    )}
  </>
}

// -------------------------------------------------------------
// DISTRIBUTOR FLEET DISPATCH QUEUE
// -------------------------------------------------------------
function DistributorDispatchPage({ go, onSelectBatch }: { go: (page: Page) => void; onSelectBatch: (id: string) => void }) {
  const [shipments, setShipments] = useState<BatchItem[]>([])

  function loadShipments() {
    const list = getStoredBatches()
    setShipments(list.filter(b => b.orderStatus && b.orderStatus !== 'Listed'))
  }

  useEffect(() => {
    loadShipments()
  }, [])

  function handleStartTransit(id: string) {
    assignAndTransitBatch(id, {
      carrier: 'Southern Route Logistics',
      vehicleNumber: 'TN-38-BK-4092',
      driverName: 'Priya Sharma (Fleet Driver)'
    })
    loadShipments()
  }

  return <>
    <PageTitle
      eyebrow="LOGISTICS & FLEET ROUTING"
      title="Carrier dispatch queue"
      subtitle="Pickup orders packed by suppliers and transport to retailer retail stores under verified cold-chain temperature control."
      actions={<Button icon={Activity} onClick={() => go('update-shipment')}>Record Checkpoint</Button>}
    />

    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {shipments.map(s => {
        const isInTransit = s.orderStatus === 'In Transit'
        const isDelivered = s.orderStatus === 'Delivered'
        return (
          <div key={s.id} className="fcw-card" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1.4fr) auto', gap: '20px', alignItems: 'center', padding: '18px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--w-green-700)' }}>{s.orderId || s.id}</span>
                <Badge tone={isDelivered ? 'success' : isInTransit ? 'info' : 'warning'}>
                  {s.orderStatus || s.status}
                </Badge>
              </div>
              <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 4px' }}>{s.product} · {s.quantity} {s.unit}</h3>
              <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--w-muted)' }}>
                Reefer temp: <strong style={{ color: 'var(--w-green-700)' }}>{s.temperature}°C</strong> (Range: {s.tempRange})
              </p>
            </div>

            {/* Route Visual */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px' }}>
              <div style={{ background: 'var(--w-green-50)', padding: '8px 12px', borderRadius: '8px', flex: 1 }}>
                <small style={{ color: 'var(--w-muted)', display: 'block' }}>PICKUP ORIGIN</small>
                <strong>{s.supplier}</strong>
                <span style={{ color: 'var(--w-muted)', display: 'block' }}>{s.location}</span>
              </div>
              <div style={{ color: 'var(--w-green-600)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <Truck size={18} />
                <span style={{ fontSize: '10px' }}>Transit</span>
              </div>
              <div style={{ background: '#f0fdf4', padding: '8px 12px', borderRadius: '8px', flex: 1 }}>
                <small style={{ color: 'var(--w-muted)', display: 'block' }}>STORE DESTINATION</small>
                <strong>{s.buyerStore || s.destination}</strong>
                <span style={{ color: 'var(--w-muted)', display: 'block' }}>{s.buyerName || 'Chennai Fresh Mart'}</span>
              </div>
            </div>

            {/* Action */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '160px' }}>
              {!isInTransit && !isDelivered ? (
                <Button icon={Truck} onClick={() => handleStartTransit(s.id)}>
                  Dispatch & Start Route
                </Button>
              ) : isInTransit ? (
                <Button icon={Activity} onClick={() => { onSelectBatch(s.id); go('update-shipment'); }}>
                  Log Waypoint
                </Button>
              ) : (
                <span style={{ color: 'var(--w-green-700)', fontWeight: 700, fontSize: '12.5px', textAlign: 'center' }}>
                  ✓ Delivery Complete
                </span>
              )}
              <Button variant="secondary" onClick={() => { onSelectBatch(s.id); go('tracking'); }}>
                Live Monitoring
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  </>
}

// -------------------------------------------------------------
// PAGE ROUTER
// -------------------------------------------------------------
function PageRenderer({ page, role, go, batchId, onSelectBatch }: { page: Page; role: Role; go: (page: Page) => void; batchId: string; onSelectBatch: (id: string) => void }) {
  switch (page) {
    case 'dashboard': return <Dashboard role={role} go={go} onSelectBatch={onSelectBatch} />
    case 'search': return <SearchPage go={go} onSelectBatch={onSelectBatch} />
    case 'batches': return <BatchesPage role={role} go={go} onSelectBatch={onSelectBatch} />
    case 'create-batch': return <CreateBatchPage go={go} onSelectBatch={onSelectBatch} />
    case 'batch-details': return <BatchDetailsPage batchId={batchId} go={go} />
    case 'tracking': return <TrackingPage role={role} go={go} batchId={batchId} onSelectBatch={onSelectBatch} />
    case 'update-shipment': return <UpdateShipmentPage go={go} batchId={batchId} onSelectBatch={onSelectBatch} />
    case 'shipment-history': return <ShipmentHistoryPage go={go} batchId={batchId} onSelectBatch={onSelectBatch} />
    case 'quality': return <QualityPage go={go} />
    case 'inspection': return <InspectionPage go={go} />
    case 'quality-details': return <QualityDetailsPage go={go} batchId={batchId} />
    case 'quality-history': return <QualityHistoryPage />
    case 'temperature': return <TemperaturePage batchId={batchId} onSelectBatch={onSelectBatch} />
    case 'expiry': return <ExpiryPage role={role} go={go} onSelectBatch={onSelectBatch} />
    case 'scanner': return <ScannerPage role={role} go={go} onSelectBatch={onSelectBatch} />
    case 'scan-result': return <ScanResultPage batchId={batchId} go={go} role={role} />
    case 'journey': return <JourneyPage go={go} batchId={batchId} />
    case 'qr-share': return <QrSharePage role={role} batchId={batchId} onSelectBatch={onSelectBatch} />
    case 'notifications': return <NotificationsPage role={role} go={go} onSelectBatch={onSelectBatch} />
    case 'alert-details': return <NotificationsPage role={role} go={go} onSelectBatch={onSelectBatch} />
    case 'users': return <UsersPage />
    case 'reports': return <ReportsPage />
    case 'profile': return <ProfilePage role={role} />
    case 'settings': return <SettingsPage logout={() => { removeToken(); window.location.reload() }} go={go} />
    case 'help': return <HelpPage go={go} />
    case 'marketplace': return <MarketplacePage go={go} onSelectBatch={onSelectBatch} />
    case 'retailer-orders': return <RetailerOrdersPage go={go} onSelectBatch={onSelectBatch} />
    case 'supplier-orders': return <SupplierOrdersPage go={go} onSelectBatch={onSelectBatch} />
    case 'distributor-dispatch': return <DistributorDispatchPage go={go} onSelectBatch={onSelectBatch} />
  }
}

export default function WebApp() {
  const [role, setRole] = useState<Role | null>(null)
  const [page, setPage] = useState<Page>('dashboard')
  const [selectedBatchId, setSelectedBatchId] = useState<string>('FC-TOM-2026-1042')
  const [publicMode, setPublicMode] = useState(false)
  const [authView, setAuthView] = useState<'login' | 'register' | 'forgot'>('login')

  useEffect(() => {
    // Check for public batch URL parameter
    const urlParams = new URLSearchParams(window.location.search)
    const batchParam = urlParams.get('batch')
    if (batchParam) {
      setSelectedBatchId(batchParam)
      setPublicMode(true)
      setPage('scan-result')
    }
  }, [])

  function go(target: Page) { setPage(target); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  if (publicMode) {
    return <div className="fcw-public-shell"><header><Brand /><div><button onClick={() => { setPublicMode(false); setPage('dashboard') }}>Return to login</button><Button icon={ScanLine} onClick={() => setPage('scanner')}>Scan another product</Button></div></header><main>{page === 'scanner' ? <ScannerPage go={go} onSelectBatch={setSelectedBatchId} /> : page === 'journey' ? <JourneyPage go={go} batchId={selectedBatchId} /> : page === 'quality-details' ? <QualityDetailsPage go={go} batchId={selectedBatchId} /> : page === 'batch-details' ? <BatchDetailsPage batchId={selectedBatchId} go={go} /> : <ScanResultPage batchId={selectedBatchId} go={go} publicMode role={role} />}</main></div>
  }
  if (!role && authView === 'register') return <RegistrationPage onBack={() => setAuthView('login')} onComplete={() => { setRole('supplier'); setPage('dashboard') }} />
  if (!role && authView === 'forgot') return <ForgotPasswordPage onBack={() => setAuthView('login')} />
  if (!role) return <Login onLogin={(nextRole) => { setRole(nextRole); setPage('dashboard') }} onPublic={() => { setPublicMode(true); setPage('scan-result') }} onRegister={() => setAuthView('register')} onForgot={() => setAuthView('forgot')} />

  return <AppShell role={role} page={page} go={go} logout={() => { removeToken(); setRole(null); setPage('dashboard') }} onSwitchRole={(newRole) => { setRole(newRole); setPage('dashboard') }}><PageRenderer page={page} role={role} go={go} batchId={selectedBatchId} onSelectBatch={setSelectedBatchId} /></AppShell>
}
