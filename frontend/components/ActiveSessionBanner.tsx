'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowUpRight, LogOut } from 'lucide-react';
import { handleLogout as clearSession } from '@/lib/auth';
import {
  ActiveRole,
  getRoleDashboardHref,
  ROLE_META,
} from '@/lib/portal';

interface ActiveSessionBannerProps {
  activeRole: ActiveRole | null;
  baseDomain: string;
  onLoggedOut: () => void;
  variant?: 'light' | 'dark';
  className?: string;
}

export default function ActiveSessionBanner({
  activeRole,
  baseDomain,
  onLoggedOut,
  variant = 'light',
  className = '',
}: ActiveSessionBannerProps) {
  const [loggingOut, setLoggingOut] = useState(false);

  if (!activeRole) return null;

  const activeMeta = ROLE_META[activeRole];
  const activeHref = getRoleDashboardHref(activeRole, baseDomain);
  const isDark = variant === 'dark';

  const handleSwitchLogout = async () => {
    setLoggingOut(true);
    try {
      await clearSession();
      onLoggedOut();
      toast.success('ออกจากระบบเรียบร้อยแล้ว สามารถเลือกเข้าสู่ระบบบทบาทอื่นได้เลย');
    } catch {
      toast.error('ไม่สามารถออกจากระบบได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className={className}>
      <div
        className={
          isDark
            ? 'flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-zinc-900/90 border border-orange-500/35 text-sm'
            : 'flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[var(--brand-50)] border border-[var(--brand-200)] text-sm'
        }
      >
        <div
          className={
            isDark
              ? 'flex items-center gap-2 text-zinc-100'
              : 'flex items-center gap-2 text-[var(--n-800)]'
          }
        >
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
            className={
              isDark
                ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-bold cursor-pointer hover:border-orange-400 hover:text-orange-300 transition-colors disabled:opacity-50'
                : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[var(--n-200)] text-[var(--n-700)] text-xs font-bold cursor-pointer hover:border-[var(--brand-400)] hover:text-[var(--brand-700)] transition-colors disabled:opacity-50'
            }
          >
            <LogOut size={13} />
            {loggingOut ? 'กำลังออก...' : 'ออกจากระบบเพื่อสลับบทบาท'}
          </button>
        </div>
      </div>
    </div>
  );
}
