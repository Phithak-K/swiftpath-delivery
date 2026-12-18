'use client';

import { Package, MapPin, Phone, Navigation } from 'lucide-react';
import { DriverOrder } from './types';

interface DriverOrderInfoCardsProps {
  order: DriverOrder;
}

export default function DriverOrderInfoCards({ order }: DriverOrderInfoCardsProps) {
  return (
    <>
      <div className="sp-card mb-5">
        <h3 className="sp-caps text-[var(--n-500)] mb-4">จุดหมายปลายทาง</h3>
        <div className="flex gap-3.5">
          <MapPin size={18} className="text-[var(--brand-500)] mt-1 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-[var(--n-900)]">{order.receiverName}</p>
            <p className="text-sm text-[var(--n-600)] mt-0.5 break-words">{order.address}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4">
          <a
            href={`tel:${order.receiverPhone}`}
            className="sp-btn-touch sp-btn-touch-ghost text-sm font-bold px-3 py-3 no-underline flex items-center justify-center gap-2 whitespace-nowrap min-w-0"
          >
            <Phone size={16} className="shrink-0" /> โทรหาผู้รับ
          </a>
          <a
            href={
              order.lat && order.lng
                ? `https://www.google.com/maps/dir/?api=1&destination=${order.lat},${order.lng}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`
            }
            target="_blank"
            rel="noreferrer"
            className="sp-btn-touch sp-btn-touch-ghost text-sm font-bold px-3 py-3 no-underline flex items-center justify-center gap-2 whitespace-nowrap min-w-0"
          >
            <Navigation size={16} className="shrink-0" /> นำทาง
          </a>
        </div>
      </div>

      <div className="sp-card mb-10">
        <h3 className="sp-caps text-[var(--n-500)] mb-4">รายละเอียดสินค้า</h3>
        <div className="flex justify-between items-center">
          <div className="flex gap-3.5 items-center">
            <Package size={20} className="text-[var(--n-500)]" />
            <div>
              <p className="font-semibold text-[var(--n-900)]">{order.productName}</p>
              <p className="text-xs text-[var(--n-600)]">จำนวน {order.quantity} รายการ</p>
            </div>
          </div>
          <div className="text-right">
            <p className="sp-stat-number text-[var(--n-900)] text-xl">฿{Number(order.totalPrice || order.price).toLocaleString()}</p>
            <span className="sp-caps text-[var(--success-text)] text-[0.6rem]">COD รองรับ</span>
          </div>
        </div>
      </div>
    </>
  );
}
