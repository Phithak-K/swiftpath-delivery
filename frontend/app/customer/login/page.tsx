'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';

import { handleLoginCallback } from '@/lib/auth';
import ActiveSessionBanner from '@/components/ActiveSessionBanner';
import { useActiveSession } from '@/lib/useActiveSession';

export default function CustomerLoginPage() {
  const { baseDomain, activeRole, clearActiveRole, guardPortalClick } = useActiveSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    setNeedsVerification(false);

    try {
      // [SEC-01 FIX] Route through Next.js proxy — backend URL never exposed to browser
      const response = await fetch('/api/proxy/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: 'Customer' }),
      });

      const data = await response.json();

      if (response.ok) {
        // [SEC-01/SEC-03 FIX] Server sets HttpOnly cookie — token is XSS-safe
        const { redirectUrl } = await handleLoginCallback(data);
        window.location.href = redirectUrl;
      } else {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
        if (msg.includes('ยังไม่ได้ยืนยัน')) {
          setNeedsVerification(true);
          setErrorMsg('บัญชีนี้ยังไม่ได้ยืนยันตัวตน กรุณาตรวจสอบ OTP ในอีเมลของคุณ');
        } else {
          setErrorMsg(msg);
        }
      }
    } catch (error) {
      console.warn('Login request failed:', error);
      setErrorMsg('ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="sp-auth-wrap">
      <div className="sp-auth-form-panel">
        <div style={{ maxWidth: '400px', width: '100%' }}>
          <ActiveSessionBanner
            activeRole={activeRole}
            baseDomain={baseDomain}
            onLoggedOut={clearActiveRole}
            className="mb-6"
          />
          <div className="sp-animate" style={{ marginBottom: '2.5rem' }}>
            <span className="sp-logo">Swift<span className="sp-logo-accent">Path</span></span>
          </div>

          <div className="sp-animate-d1" style={{ marginBottom: '2rem' }}>
            <span className="sp-section-eyebrow">Customer Access</span>
            <h1 className="sp-font-display sp-text-xl" style={{ fontWeight: 900 }}>เข้าสู่ระบบ</h1>
            <p style={{ color: 'var(--n-500)', marginTop: '0.375rem', fontSize: '0.9rem' }}>
              สั่งของและติดตามพัสดุของคุณ
            </p>
          </div>

          {errorMsg && (
            <div className={`sp-alert sp-alert-error sp-animate`} style={{ marginBottom: '1.25rem' }}>
              {errorMsg}
              {needsVerification && (
                <div style={{ marginTop: '0.5rem' }}>
                  <Link href={`/verify-otp?email=${encodeURIComponent(email)}`} style={{ fontWeight: 900, textDecoration: 'underline' }}>
                    → ยืนยัน OTP อีกครั้ง
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleLogin} className="sp-animate-d2" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="sp-field">
              <label className="sp-label">อีเมล หรือ Username</label>
              <input
                type="text" required value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="sp-input"
                placeholder="อีเมล หรือ Username"
              />
            </div>
            <div className="sp-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.375rem' }}>
                <label className="sp-label" style={{ marginBottom: 0 }}>รหัสผ่าน</label>
                <Link href="/forgot-password" style={{ fontSize: '0.875rem', color: 'var(--brand-500)', fontWeight: 500, textDecoration: 'none' }}>ลืมรหัสผ่าน?</Link>
              </div>
              <div className="sp-input-wrap">
                <input
                  type={showPw ? 'text' : 'password'} required value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="sp-input"
                  placeholder="••••••••"
                />
                <button type="button" className="sp-input-toggle" onClick={() => setShowPw(!showPw)}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button
              type="submit" disabled={isLoading}
              className="sp-btn-brand sp-btn-full"
              style={{ marginTop: '0.5rem', padding: '0.875rem' }}
            >
              {isLoading ? <span className="sp-spinner" /> : <>เข้าสู่ระบบ <ArrowRight size={16} /></>}
            </button>
          </form>

          <div className="sp-animate-d3" style={{ marginTop: '1.5rem' }}>
            <p style={{ fontSize: '0.875rem', color: 'var(--n-500)' }}>
              ยังไม่มีบัญชี?{' '}
              <Link href="/register" className="sp-link">สมัครสมาชิก</Link>
            </p>
          </div>

          <div className="sp-divider" style={{ marginTop: '2rem' }} />
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <a href={`//store.${baseDomain}/login`} onClick={(e) => guardPortalClick(e, 'merchant')}>
              <button type="button" className="sp-btn-ghost" style={{ fontSize: '0.8rem' }}>เข้าสู่ระบบร้านค้า</button>
            </a>
            <a href={`//fleet.${baseDomain}/login`} onClick={(e) => guardPortalClick(e, 'driver')}>
              <button type="button" className="sp-btn-ghost" style={{ fontSize: '0.8rem' }}>เข้าสู่ระบบคนขับ</button>
            </a>
          </div>
        </div>
      </div>

      <div className="sp-auth-brand-panel">
        <span className="sp-logo-dark" style={{ color: '#faf9f7' }}>Swift<span className="sp-logo-accent">Path</span></span>
        <div>
          <p className="sp-caps" style={{ color: 'var(--brand-400)', marginBottom: '1rem' }}>Personal Courier</p>
          <p className="sp-font-display sp-text-xl" style={{ fontWeight: 900, color: '#faf9f7', lineHeight: 1.1 }}>
            ส่งง่าย สบายใจ<br />ถึงไวทุกออเดอร์
          </p>
          <p style={{ marginTop: '1.5rem', color: '#d4d4d8', fontSize: '0.9rem', maxWidth: '32ch' }}>
            ระบบคำนวณราคาโปร่งใส และประกันภัยสินค้าทุกรายการเพื่อความปลอดภัยสูงสุด
          </p>
        </div>
        <div style={{ display: 'flex', gap: '2rem' }}>
          <div>
            <p className="sp-font-display" style={{ fontSize: '1.75rem', fontWeight: 900, color: '#faf9f7' }}>LIVE</p>
            <p className="sp-caps" style={{ color: '#a1a1aa' }}>Tracking</p>
          </div>
          <div>
            <p className="sp-font-display" style={{ fontSize: '1.75rem', fontWeight: 900, color: '#faf9f7' }}>Free</p>
            <p className="sp-caps" style={{ color: '#a1a1aa' }}>Insurance</p>
          </div>
        </div>
      </div>
    </div>
  );
}
