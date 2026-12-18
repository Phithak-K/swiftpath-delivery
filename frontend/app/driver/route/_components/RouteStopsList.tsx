'use client';

import Link from 'next/link';
import { Clock, MapPin, Navigation, Phone } from 'lucide-react';
import { OptimizedStopItem } from './types';

interface RouteStopsListProps {
  totalStops: number;
  stops: OptimizedStopItem[];
  onOpenSingleStop: (stop: OptimizedStopItem) => void;
}

export default function RouteStopsList({
  totalStops,
  stops,
  onOpenSingleStop,
}: RouteStopsListProps) {
  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
        <h3 className="sp-font-display text-lg font-bold text-[var(--n-900)]">
          ลำดับจุดจัดส่งตามแผน ({totalStops} จุด)
        </h3>
        <span className="text-xs text-[var(--n-500)]">เรียงลำดับใกล้ที่สุดไปไกลที่สุด</span>
      </div>

      <div className="space-y-3">
        {stops.map((stop) => (
          <div
            key={stop.orderId}
            className="sp-card p-4 rounded-xl border border-[var(--n-200)] hover:border-[var(--brand-400)] transition-all bg-[var(--n-50)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                {/* Step Badge */}
                <div className="w-9 h-9 rounded-full bg-[var(--brand-500)] text-white font-black text-sm flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  {stop.step}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-base text-[var(--n-900)] break-words">
                      {stop.receiverName}
                    </span>
                    <span className="sp-mono text-[11px] font-bold text-[var(--brand-600)] bg-[var(--brand-50)] px-2 py-0.5 rounded">
                      {stop.trackingNumber}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--n-200)] text-[var(--n-700)]">
                      {stop.status}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--n-600)] mt-1.5 flex items-start gap-1 break-words">
                    <MapPin size={13} className="text-[var(--n-400)] shrink-0 mt-0.5" />
                    <span>{stop.address}</span>
                  </p>

                  {/* Leg Distance & Estimated Minutes */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2 text-xs font-semibold">
                    <span className="text-[var(--brand-600)] flex items-center gap-1 whitespace-nowrap">
                      <Navigation size={12} /> +{stop.legDistanceKm} กม.
                    </span>
                    <span className="text-[var(--n-500)] flex items-center gap-1 whitespace-nowrap">
                      <Clock size={12} /> ~{stop.estimatedMinutesFromPrev} นาที
                    </span>
                    {stop.receiverPhone && (
                      <a
                        href={`tel:${stop.receiverPhone}`}
                        className="text-[var(--success-text)] hover:opacity-80 flex items-center gap-1 whitespace-nowrap"
                      >
                        <Phone size={12} /> {stop.receiverPhone}
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Stop Action Buttons */}
              <div className="grid grid-cols-2 sm:flex sm:flex-col gap-2 sm:gap-1.5 shrink-0 w-full sm:w-auto">
                <button
                  onClick={() => onOpenSingleStop(stop)}
                  title="เปิดนำทางเฉพาะจุดนี้"
                  className="sp-btn-ghost text-xs px-2.5 py-2 sm:py-1.5 rounded-lg border border-[var(--n-200)] hover:bg-[var(--n-200)] flex items-center justify-center gap-1 text-[var(--n-700)] font-semibold whitespace-nowrap"
                >
                  <Navigation size={12} /> นำทางจุดนี้
                </button>
                <Link
                  href={`/driver/orders/${stop.orderId}`}
                  className="sp-btn-ghost text-xs px-2.5 py-2 sm:py-1.5 rounded-lg border border-[var(--n-200)] hover:bg-[var(--n-200)] flex items-center justify-center text-[var(--brand-600)] font-bold text-center no-underline whitespace-nowrap"
                >
                  ดูออเดอร์
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
