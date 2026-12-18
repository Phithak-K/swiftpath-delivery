'use client';

import { useRef } from 'react';
import { Camera, CheckCircle, DollarSign, ImagePlus, Zap } from 'lucide-react';
import { toast } from 'react-hot-toast';
import QRScanner from '@/components/QRScanner';
import { createDemoPodDataUrl } from '@/lib/pod';
import { DriverOrder, PaymentTab } from './types';

interface DriverOrderActionsProps {
  order: DriverOrder;
  updating: boolean;
  proofImage: string | null;
  paymentTab: PaymentTab;
  onSetProofImage: (img: string | null) => void;
  onSetPaymentTab: (tab: PaymentTab) => void;
  onUpdateStatus: (endpoint: string, extraBody?: Record<string, unknown>) => Promise<void>;
  onReportIssue: () => void;
}

export default function DriverOrderActions({
  order,
  updating,
  proofImage,
  paymentTab,
  onSetProofImage,
  onSetPaymentTab,
  onUpdateStatus,
  onReportIssue,
}: DriverOrderActionsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      toast.error('รูปภาพใหญ่เกินไป กรุณาเลือกรูปไม่เกิน 5MB');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        onSetProofImage(reader.result);
        toast.success('แนบภาพหลักฐานการส่งเรียบร้อยแล้ว');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="sp-animate-d2">
      {order.status === 'ACCEPTED' && (
        <button
          onClick={() => onUpdateStatus('pickup')}
          disabled={updating}
          className="sp-btn-touch sp-btn-touch-full"
        >
          {updating ? <span className="sp-spinner" /> : 'ยืนยันการรับพัสดุ'}
        </button>
      )}

      {order.status === 'PICKED_UP' && (
        <button
          onClick={() => onUpdateStatus('ship')}
          disabled={updating}
          className="sp-btn-touch sp-btn-touch-full"
        >
          {updating ? <span className="sp-spinner" /> : 'เริ่มการจัดส่ง'}
        </button>
      )}

      {order.status === 'SHIPPING' && (
        <div className="sp-card border border-dashed border-[var(--n-300)] bg-[var(--n-50)]">
          <p className="sp-caps text-center text-[var(--n-500)] mb-4">หลักฐานการส่ง (POD)</p>

          {proofImage ? (
            <div className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={proofImage}
                alt="Proof of Delivery"
                className="w-full max-w-[280px] max-h-[180px] object-contain mx-auto rounded-xl mb-4 border border-[var(--n-200)] bg-white"
              />
              <button
                type="button"
                onClick={() => onSetProofImage(null)}
                className="sp-btn-touch-ghost text-xs font-bold py-2 px-4 rounded-full cursor-pointer"
              >
                ถ่ายใหม่
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full p-6 border-2 border-dashed border-[var(--n-300)] rounded-2xl bg-[var(--surface-raised)] text-[var(--n-600)] cursor-pointer flex flex-col items-center hover:border-[var(--brand-500)] transition-colors"
              >
                <Camera size={28} className="mb-2 text-[var(--brand-500)]" />
                <p className="text-sm font-bold text-[var(--n-900)]">ถ่ายรูป / เลือกรูปหลักฐาน</p>
                <p className="text-xs text-[var(--n-500)] mt-0.5">รองรับกล้องมือถือหรือไฟล์ภาพ (ไม่เกิน 5MB)</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetProofImage(createDemoPodDataUrl(order.trackingNumber));
                  toast.success('สร้างภาพหลักฐานจำลอง (Demo POD) สำเร็จ');
                }}
                className="sp-btn-ghost w-full py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <ImagePlus size={14} /> ใช้ภาพหลักฐานจำลอง (Demo)
              </button>
            </div>
          )}

          <button
            onClick={() => onUpdateStatus('complete', { proofOfDelivery: proofImage })}
            disabled={!proofImage || updating}
            className="sp-btn-touch sp-btn-touch-full mt-5"
          >
            {updating ? <span className="sp-spinner" /> : 'ปิดเสร็จสิ้นงานส่ง'}
          </button>
        </div>
      )}

      {order.status === 'DELIVERED' && order.paymentStatus === 'Unpaid' && (
        <div className="sp-card border border-[var(--n-200)] bg-[var(--n-50)]">
          <h3 className="sp-caps text-[var(--n-600)] mb-4 text-center">ช่องทางการรับเงิน</h3>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => onSetPaymentTab('qr')}
              className={`flex-1 p-3 rounded-lg text-xs font-semibold cursor-pointer border ${paymentTab === 'qr' ? 'bg-[var(--brand-500)] text-white border-[var(--brand-500)]' : 'bg-[var(--n-100)] text-[var(--n-500)] border-[var(--n-300)]'}`}
            >
              ลูกค้าสแกน QR
            </button>
            <button
              onClick={() => onSetPaymentTab('cash')}
              className={`flex-1 p-3 rounded-lg text-xs font-semibold cursor-pointer border ${paymentTab === 'cash' ? 'bg-[var(--success-bg)] text-[var(--success-text)] border-[var(--success-text)]' : 'bg-[var(--n-100)] text-[var(--n-500)] border-[var(--n-300)]'}`}
            >
              รับเงินสด/โอนแล้ว
            </button>
          </div>

          {paymentTab === 'qr' ? (
            <div className="text-center bg-[var(--n-100)] border border-[var(--brand-200)] rounded-xl py-6 px-4">
              <Zap size={24} className="text-[var(--brand-600)] mx-auto mb-3" />
              <h3 className="font-bold text-[var(--n-900)]">รอสแกน QR รับเงิน</h3>
              <p className="text-xs text-[var(--n-600)] mb-6">สแกน QR จากมือถือลูกค้าเพื่อยืนยันการชำระเงิน</p>
              <div className="p-4 bg-[var(--n-50)] inline-block rounded-xl">
                <QRScanner
                  onScanSuccess={async (text) => {
                    try {
                      const data = JSON.parse(text) as { orderId?: number; type?: string };
                      if (data.orderId === order.id && data.type === 'SwiftPath_Payment') {
                        await onUpdateStatus('pay');
                      } else {
                        toast.error('QR ไม่ถูกต้องสำหรับออเดอร์นี้');
                      }
                    } catch {
                      toast.error('QR ไม่ถูกต้อง');
                    }
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <DollarSign size={32} className="text-[var(--success-text)] mx-auto mb-2" />
              <div className="text-3xl font-black text-[var(--n-900)] mb-2">
                ฿{Number(order.totalPrice || order.price || 0).toLocaleString()}
              </div>
              <h3 className="text-[var(--n-800)] mb-2 font-semibold">ยอดที่ต้องเรียกเก็บ</h3>
              <p className="text-xs text-[var(--n-500)] mb-6">กดยืนยันหากคุณได้รับเงินสด หรือลูกค้าชำระเงินเรียบร้อยแล้ว</p>
              <button
                onClick={() => onUpdateStatus('pay')}
                disabled={updating}
                className="sp-btn-touch sp-btn-touch-full bg-[var(--success-text)]"
              >
                {updating ? <span className="sp-spinner" /> : 'ยืนยันรับเงินเรียบร้อย'}
              </button>
            </div>
          )}
        </div>
      )}

      {order.paymentStatus === 'Paid' && (
        <div className="sp-card text-center bg-[rgba(46,125,50,0.05)] border border-[var(--success-text)]">
          <CheckCircle size={32} className="text-[var(--success-text)] mx-auto mb-3" />
          <h3 className="font-black text-[var(--success-text)]">งานสำเร็จ</h3>
          <p className="text-xs text-[var(--n-600)]">ยอดเงินโอนเข้าวอลเล็ทของคุณแล้ว</p>
        </div>
      )}

      {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && order.paymentStatus !== 'Paid' && (
        <div className="mt-6 text-center">
          <button
            onClick={onReportIssue}
            className="bg-transparent border-none text-[var(--error-text)] text-xs underline cursor-pointer"
          >
            รายงานปัญหา / ส่งไม่สำเร็จ
          </button>
        </div>
      )}
    </div>
  );
}
