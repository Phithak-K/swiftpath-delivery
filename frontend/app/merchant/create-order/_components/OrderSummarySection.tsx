'use client';

import { CheckCircle, CloudRain, Shield, Truck } from 'lucide-react';
import { MerchantDriver, OrderFormData, OrderItem, WeatherData } from './types';

interface OrderSummarySectionProps {
  items: OrderItem[];
  drivers: MerchantDriver[];
  formData: OrderFormData;
  weatherData: WeatherData | null;
  surgeAmount: number;
  grandTotal: number;
  onChangeForm: React.Dispatch<React.SetStateAction<OrderFormData>>;
}

export default function OrderSummarySection({
  items,
  drivers,
  formData,
  weatherData,
  surgeAmount,
  grandTotal,
  onChangeForm,
}: OrderSummarySectionProps) {
  const selectableDrivers = drivers.filter((d) => d.isVerified && d.isActive !== false);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
      <div className="sp-card flex flex-col gap-4 bg-white">
        <h3 className="sp-caps text-[var(--n-400)]">บริการเสริม</h3>
        <div className="sp-checkbox">
          <input
            type="checkbox"
            id="insure"
            checked={formData.hasInsurance}
            onChange={e => onChangeForm({ ...formData, hasInsurance: e.target.checked })}
          />
          <label htmlFor="insure" className="sp-checkbox-label flex items-center gap-2">
            <Shield size={14} className="text-[var(--brand-500)]" />
            SwiftPath Insurance (+฿50)
          </label>
        </div>

        <div className="sp-field pt-3 border-t border-[var(--n-150)]">
          <label htmlFor="assign-driver" className="sp-label flex items-center gap-1.5">
            <Truck size={13} className="text-[var(--brand-500)]" />
            มอบหมายคนขับทันที (ไม่บังคับ)
          </label>
          <select
            id="assign-driver"
            value={formData.driverId}
            onChange={(e) => onChangeForm({ ...formData, driverId: e.target.value })}
            className="sp-input text-sm"
          >
            <option value="">ไม่ระบุ — ส่งเข้า Radar ให้คนขับในร้านกดรับเอง</option>
            {selectableDrivers.map((d) => {
              const activeCount = d.activeOrderCount ?? 0;
              const loadLabel = activeCount > 0 ? `กำลังส่ง ${activeCount} งาน` : 'ว่าง';
              const vehicle = [d.vehiclePlate, d.vehicleType].filter(Boolean).join(' · ');
              return (
                <option key={d.id} value={String(d.id)}>
                  {d.name || `คนขับ #${d.id}`}{vehicle ? ` (${vehicle})` : ''} — {loadLabel}
                </option>
              );
            })}
          </select>
          <p className="text-[0.72rem] text-[var(--n-500)] leading-snug">
            {selectableDrivers.length === 0
              ? 'ยังไม่มีคนขับที่ยืนยันตัวตนในร้าน ออเดอร์จะถูกส่งเข้า Radar อัตโนมัติ'
              : 'หากเลือกคนขับ ระบบจะมอบหมายงานให้ทันที และคนขับยังคงรับงานพ่วงหลายจุดเพื่อจัดเส้นทางได้'}
          </p>
        </div>
        {weatherData && (
          <div className={`p-3 rounded-lg text-[0.8rem] flex gap-2 ${weatherData.surge > 0 ? 'bg-[var(--warning-bg)] text-[var(--warning-text)]' : 'bg-[var(--success-bg)] text-[var(--success-text)]'}`}>
            {weatherData.surge > 0 ? <CloudRain size={16} /> : <CheckCircle size={16} />}
            <div>
              <span className="font-bold">
                {weatherData.description || weatherData.main}
                {weatherData.temp !== undefined ? ` (${weatherData.temp}°C)` : ''}
              </span>
              : {weatherData.surge > 0 ? `Surge +฿${weatherData.surge.toFixed(0)}` : 'ไม่มีค่าเพิ่ม'}
              <div className="opacity-80 text-[0.7rem]">ETA ≈ {weatherData.eta} นาที</div>
            </div>
          </div>
        )}
      </div>

      <div className="sp-card bg-[var(--n-50)]">
        <h3 className="sp-caps text-[var(--n-600)] mb-5">สรุปยอดชำระ</h3>
        <div className="flex flex-col gap-2">
          {items.map((item, idx) => (
            <div key={idx} className="flex justify-between gap-3 text-[0.8rem]">
              <span className="text-[var(--n-600)]">{item.productName || `รายการ ${idx + 1}`} ×{item.quantity}</span>
              <span className="text-[var(--n-900)] font-semibold shrink-0">฿{((Number(item.unitPrice) || 0) * (Number(item.quantity) || 0)).toLocaleString('th-TH', { minimumFractionDigits: 2 })}</span>
            </div>
          ))}
          <div className="h-px bg-[var(--n-200)] my-1" />
          {surgeAmount > 0 && (
            <div className="flex justify-between text-[0.8rem]">
              <span className="text-[var(--n-600)]">Surge ({weatherData?.description || weatherData?.main})</span>
              <span className="text-[var(--brand-600)] font-semibold">+฿{surgeAmount.toFixed(0)}</span>
            </div>
          )}
          {formData.hasInsurance && (
            <div className="flex justify-between text-[0.8rem]">
              <span className="text-[var(--n-600)]">ประกันภัย</span>
              <span className="text-[oklch(55%_0.15_270)] font-semibold">+฿50</span>
            </div>
          )}
          <div className="h-px bg-[var(--n-200)] my-1" />
          <div className="flex justify-between items-baseline">
            <span className="sp-caps text-[var(--n-500)]">รวมสุทธิ</span>
            <span className="sp-font-display text-[1.75rem] font-black text-[var(--n-900)]">
              ฿{grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
