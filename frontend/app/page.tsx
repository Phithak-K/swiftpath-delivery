'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CloudSun,
  LogOut,
  MapPinned,
  PackageCheck,
  Radar,
  ShieldCheck,
  Store,
  Truck,
  UserRound,
  WalletCards,
} from 'lucide-react';
import { getCookie } from '@/lib/cookies';
import { handleLogout as clearSession } from '@/lib/auth';

type ActiveRole = 'Customer' | 'Merchant' | 'Driver' | 'Admin';

const ROLE_META: Record<
  ActiveRole,
  { label: string; portalLabel: string; tone: 'customer' | 'merchant' | 'driver' | 'admin' }
> = {
  Customer: { label: 'ลูกค้า', portalLabel: 'Customer Portal', tone: 'customer' },
  Merchant: { label: 'ร้านค้า', portalLabel: 'Store Portal', tone: 'merchant' },
  Driver: { label: 'คนขับ', portalLabel: 'Fleet Portal', tone: 'driver' },
  Admin: { label: 'ผู้ดูแลระบบ', portalLabel: 'Admin Control Center', tone: 'admin' },
};

function parseActiveRole(raw: string | null): ActiveRole | null {
  if (raw === 'Customer' || raw === 'Merchant' || raw === 'Driver' || raw === 'Admin') {
    return raw;
  }
  return null;
}

export default function SwiftPathLanding() {
  const [baseDomain, setBaseDomain] = useState(
    process.env.NEXT_PUBLIC_BASE_DOMAIN || 'localhost:3000'
  );
  const [activeRole, setActiveRole] = useState<ActiveRole | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled || typeof window === 'undefined') return;
      const host = window.location.host;
      if (host.includes('localhost')) {
        setBaseDomain(host.replace(/^(app|store|fleet|admin)\./, ''));
      } else {
        const parts = window.location.hostname.split('.');
        if (parts.length >= 2) {
          const derived = parts.slice(-2).join('.');
          const port = window.location.port ? `:${window.location.port}` : '';
          setBaseDomain(`${derived}${port}`);
        }
      }
      setActiveRole(parseActiveRole(getCookie('role')));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const getRoleDashboardHref = (role: ActiveRole): string => {
    if (role === 'Merchant') return `//store.${baseDomain}/`;
    if (role === 'Driver') return `//fleet.${baseDomain}/`;
    if (role === 'Admin') return '/admin';
    return `//app.${baseDomain}/`;
  };

  const handlePortalClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetTone: 'customer' | 'merchant' | 'driver',
  ) => {
    if (!activeRole) return;
    const currentMeta = ROLE_META[activeRole];
    if (currentMeta.tone !== targetTone) {
      e.preventDefault();
      toast.error(
        `คุณกำลังเข้าสู่ระบบในฐานะ "${currentMeta.label}" อยู่ กรุณากดออกจากระบบด้านบนก่อนสลับบทบาท`,
        { id: 'role-switch-guard', duration: 4000 },
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSwitchLogout = async () => {
    setLoggingOut(true);
    try {
      await clearSession();
      setActiveRole(null);
      toast.success('ออกจากระบบเรียบร้อยแล้ว สามารถเลือกเข้าสู่ระบบบทบาทอื่นได้เลย');
    } catch {
      toast.error('ไม่สามารถออกจากระบบได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoggingOut(false);
    }
  };

  const activeMeta = activeRole ? ROLE_META[activeRole] : null;
  const activeHref = activeRole ? getRoleDashboardHref(activeRole) : null;

  const portals = [
    {
      label: 'สำหรับลูกค้า',
      title: 'ส่งง่าย ติดตามได้ทุกจังหวะ',
      description: 'สร้างรายการจัดส่ง ตรวจสอบสถานะแบบเรียลไทม์ และจัดการค่าใช้จ่ายในที่เดียว',
      href: activeRole === 'Customer' ? `//app.${baseDomain}/` : `//app.${baseDomain}/login`,
      icon: UserRound,
      action: activeRole === 'Customer' ? 'เปิด Customer Portal' : 'เข้าสู่ระบบลูกค้า',
      tone: 'customer' as const,
    },
    {
      label: 'สำหรับร้านค้า',
      title: 'จัดการออเดอร์ให้ธุรกิจเดินไว',
      description: 'รวมออเดอร์ สินค้า คนขับ และยอดขายไว้บนแดชบอร์ดที่เห็นภาพทันที',
      href: activeRole === 'Merchant' ? `//store.${baseDomain}/` : `//store.${baseDomain}/login`,
      icon: Store,
      action: 'เปิด Store Portal',
      tone: 'merchant' as const,
    },
    {
      label: 'สำหรับคนขับ',
      title: 'เห็นงานใกล้ตัว รับงานได้ทันที',
      description: 'ค้นหางานผ่าน Fleet Radar พร้อมเส้นทาง สถานะงาน และรายได้แบบเรียลไทม์',
      href: activeRole === 'Driver' ? `//fleet.${baseDomain}/` : `//fleet.${baseDomain}/login`,
      icon: Truck,
      action: 'เปิด Fleet Portal',
      tone: 'driver' as const,
    },
  ];

  return (
    <div className="landing-shell">
      <nav className="landing-nav">
        <Link href="/" className="landing-brand" aria-label="SwiftPath หน้าแรก">
          <span className="landing-brand-mark"><PackageCheck size={19} /></span>
          <span>Swift<strong>Path</strong></span>
        </Link>
        <div className="landing-nav-actions">
          <Link href="/guide" className="landing-nav-link">วิธีใช้งาน</Link>
          <Link href="/track" className="landing-nav-link">ติดตามพัสดุ</Link>
          <a
            href={activeHref || `//app.${baseDomain}/login`}
            className="landing-nav-cta"
          >
            {activeMeta ? `เปิด ${activeMeta.portalLabel}` : 'เข้าสู่ระบบ'} <ArrowUpRight size={15} />
          </a>
        </div>
      </nav>

      {activeMeta && activeHref && (
        <div className="w-[min(1220px,calc(100%-2rem))] mx-auto mt-3">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[var(--brand-50)] border border-[var(--brand-200)] text-sm">
            <div className="flex items-center gap-2 text-[var(--n-800)]">
              <span className="w-2 h-2 rounded-full bg-[var(--brand-solid)] shrink-0" />
              <span>
                กำลังเข้าสู่ระบบในฐานะ <strong>{activeMeta.label}</strong> ({activeMeta.portalLabel})
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href={activeHref}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--brand-solid)] text-white text-xs font-bold no-underline hover:opacity-90 transition-opacity"
              >
                ไปที่แดชบอร์ด <ArrowUpRight size={14} />
              </a>
              <button
                type="button"
                onClick={handleSwitchLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[var(--n-200)] text-[var(--n-700)] text-xs font-bold cursor-pointer hover:border-[var(--brand-400)] hover:text-[var(--brand-700)] transition-colors disabled:opacity-50"
              >
                <LogOut size={13} />
                {loggingOut ? 'กำลังออก...' : 'ออกจากระบบเพื่อสลับบทบาท'}
              </button>
            </div>
          </div>
        </div>
      )}

      <main>
        <section className="landing-hero">
          <div className="landing-glow landing-glow-one" />
          <div className="landing-glow landing-glow-two" />

          <div className="landing-hero-copy sp-animate">
            <div className="landing-kicker">
              <span className="landing-live-dot" />
              Logistics operating system
            </div>
            <h1>
              ส่งทุกออเดอร์<br />
              <span>ไปถึงอย่างมั่นใจ</span>
            </h1>
            <p>
              แพลตฟอร์มขนส่งที่เชื่อมลูกค้า ร้านค้า และคนขับไว้ด้วยกัน
              ตั้งแต่สร้างออเดอร์จนถึงส่งสำเร็จ—รวดเร็ว โปร่งใส และติดตามได้
            </p>
            <div className="landing-hero-actions">
              <a
                href={activeRole === 'Merchant' ? `//store.${baseDomain}/` : `//store.${baseDomain}/register`}
                onClick={(e) => handlePortalClick(e, 'merchant')}
                className="landing-primary-action"
              >
                {activeRole === 'Merchant' ? 'เปิด Store Portal' : 'เริ่มต้นสำหรับร้านค้า'} <ArrowRight size={18} />
              </a>
              <Link href="/track" className="landing-secondary-action">
                <Radar size={17} /> ติดตามพัสดุ
              </Link>
            </div>
            <div className="landing-proof-row">
              <span><CheckCircle2 size={15} /> ติดตามแบบ Real-time</span>
              <span><CheckCircle2 size={15} /> แยก Portal ตามบทบาท</span>
              <span><CheckCircle2 size={15} /> รองรับทุกอุปกรณ์</span>
            </div>
          </div>

          <div className="landing-visual sp-animate-d2" aria-label="ตัวอย่างภาพรวมระบบขนส่ง">
            <div className="landing-visual-topbar">
              <span><i /> Live operations</span>
              <span>Today, 10:42</span>
            </div>
            <div className="landing-visual-map">
              <div className="route-line route-line-one" />
              <div className="route-line route-line-two" />
              <span className="map-point map-point-a"><Store size={15} /></span>
              <span className="map-point map-point-b"><Truck size={15} /></span>
              <span className="map-point map-point-c"><MapPinned size={15} /></span>
              <div className="delivery-pill">
                <span className="delivery-icon"><Truck size={17} /></span>
                <span><small>กำลังจัดส่ง</small><strong>SP-2048-TH</strong></span>
                <em>12 นาที</em>
              </div>
            </div>
            <div className="landing-visual-stats">
              <div><span>ส่งสำเร็จ</span><strong>98.7%</strong><small>+4.2%</small></div>
              <div><span>งานวันนี้</span><strong>248</strong><small>Live</small></div>
              <div><span>เวลาเฉลี่ย</span><strong>34m</strong><small>-8m</small></div>
            </div>
          </div>
        </section>

        <section className="landing-portals">
          <div className="landing-section-heading">
            <div>
              <span>One network, three experiences</span>
              <h2>พื้นที่ทำงานที่ออกแบบมาเพื่อคุณ</h2>
            </div>
            <p>แต่ละบทบาทเห็นเฉพาะเครื่องมือที่จำเป็น จึงเริ่มงานได้เร็วและใช้งานได้โดยไม่ซับซ้อน</p>
          </div>

          <div className="landing-portal-grid sp-stagger">
            {portals.map(({ label, title, description, href, icon: Icon, action, tone }) => (
              <a
                key={tone}
                href={href}
                onClick={(e) => handlePortalClick(e, tone)}
                className={`landing-portal-card landing-portal-${tone}`}
              >
                <div className="landing-portal-head">
                  <span className="landing-portal-icon"><Icon size={22} /></span>
                  <span className="landing-portal-label">{label}</span>
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
                <span className="landing-portal-action">{action} <ArrowUpRight size={16} /></span>
              </a>
            ))}
          </div>
        </section>

        <section className="landing-capabilities">
          <div className="landing-capability-copy">
            <span className="landing-section-tag">Built for daily operations</span>
            <h2>ข้อมูลที่ต้องใช้<br />อยู่ตรงที่ต้องเห็น</h2>
            <p>ลดงานซ้ำและการสลับหน้าจอ ด้วย workflow ที่พาทุกฝ่ายไปในทิศทางเดียวกัน</p>
            <a
              href={activeRole === 'Customer' ? `//app.${baseDomain}/` : `//app.${baseDomain}/register`}
              onClick={(e) => handlePortalClick(e, 'customer')}
            >
              {activeRole === 'Customer' ? 'เปิด Customer Portal' : 'สร้างบัญชีลูกค้า'} <ArrowRight size={16} />
            </a>
          </div>
          <div className="landing-feature-list">
            {[
              [BarChart3, 'แดชบอร์ดธุรกิจ', 'ดูยอดขาย สถานะออเดอร์ และประสิทธิภาพการจัดส่งแบบสรุป'],
              [Radar, 'Fleet Radar', 'กระจายงานให้คนขับและเห็นงานที่พร้อมรับในพื้นที่ได้ทันที'],
              [CloudSun, 'Smart weather pricing', 'คำนวณผลกระทบจากสภาพอากาศเพื่อราคาและ ETA ที่แม่นยำขึ้น'],
              [WalletCards, 'Wallet & payment', 'จัดการยอดคงเหลือและประวัติรายการทางการเงินอย่างเป็นระบบ'],
            ].map(([Icon, title, description]) => {
              const FeatureIcon = Icon as typeof BarChart3;
              return (
                <div className="landing-feature" key={title as string}>
                  <span><FeatureIcon size={20} /></span>
                  <div><h3>{title as string}</h3><p>{description as string}</p></div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="landing-cta">
          <div>
            <span><ShieldCheck size={17} /> SwiftPath Network</span>
            <h2>พร้อมเปลี่ยนทุกการจัดส่ง<br />ให้จัดการง่ายขึ้นหรือยัง?</h2>
          </div>
          <a
            href={activeRole === 'Merchant' ? `//store.${baseDomain}/` : `//store.${baseDomain}/register`}
            onClick={(e) => handlePortalClick(e, 'merchant')}
          >
            {activeRole === 'Merchant' ? 'เปิด Store Portal' : 'สมัครเป็นร้านค้า'} <ArrowRight size={18} />
          </a>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-brand">
          <span className="landing-brand-mark"><PackageCheck size={18} /></span>
          <span>Swift<strong>Path</strong></span>
        </div>
        <p><Link href="/guide">คู่มือเริ่มต้นใช้งาน</Link> · ระบบจัดการขนส่งสำหรับธุรกิจและชีวิตประจำวัน</p>
        <span>© 2026 SwiftPath Logistics</span>
      </footer>
    </div>
  );
}
