'use client';

import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { getCookie } from '@/lib/cookies';
import {
  ActiveRole,
  deriveBaseDomain,
  getInitialBaseDomain,
  parseActiveRole,
  PortalTone,
  ROLE_META,
} from '@/lib/portal';

export function useActiveSession() {
  const [baseDomain, setBaseDomain] = useState<string>(getInitialBaseDomain);
  const [activeRole, setActiveRole] = useState<ActiveRole | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled || typeof window === 'undefined') return;
      setBaseDomain(deriveBaseDomain());
      setActiveRole(parseActiveRole(getCookie('role')));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const guardPortalClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, targetTone: PortalTone) => {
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
    },
    [activeRole],
  );

  const clearActiveRole = useCallback(() => {
    setActiveRole(null);
  }, []);

  return {
    baseDomain,
    activeRole,
    clearActiveRole,
    guardPortalClick,
  };
}
