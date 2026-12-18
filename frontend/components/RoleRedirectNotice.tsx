'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import toast from 'react-hot-toast';
import { getCookie } from '@/lib/cookies';
import { parseActiveRole, ROLE_META, SUBDOMAIN_PORTAL_LABEL } from '@/lib/portal';

/**
 * Displays a clear toast notice whenever proxy.ts redirects a logged-in user
 * back to their active portal after attempting to open another role's portal.
 * Strips the query param immediately so page reloads do not re-trigger it.
 */
export default function RoleRedirectNotice() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const fromPortal = params.get('role_guard_from');
    if (!fromPortal) return;

    params.delete('role_guard_from');
    const cleanSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', cleanUrl);

    const activeRole = parseActiveRole(getCookie('role'));
    const attemptedLabel = SUBDOMAIN_PORTAL_LABEL[fromPortal];

    if (activeRole) {
      const meta = ROLE_META[activeRole];
      const targetPart = attemptedLabel ? ` หากต้องการเข้า ${attemptedLabel}` : ' หากต้องการสลับบทบาท';
      toast(
        `คุณกำลังเข้าสู่ระบบในฐานะ "${meta.label}" อยู่ จึงพากลับมายัง ${meta.portalLabel}${targetPart} กรุณากดออกจากระบบก่อน`,
        {
          id: 'role-redirect-notice',
          icon: '🔒',
          duration: 5000,
        },
      );
    } else if (attemptedLabel) {
      toast(
        `ไม่สามารถเข้า ${attemptedLabel} ด้วยบทบาทปัจจุบันได้ กรุณากดออกจากระบบก่อนสลับบทบาท`,
        {
          id: 'role-redirect-notice',
          icon: '🔒',
          duration: 5000,
        },
      );
    }
  }, [pathname]);

  return null;
}
