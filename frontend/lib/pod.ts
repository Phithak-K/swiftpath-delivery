const LEGACY_TINY_MOCK_PREFIX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';

/**
 * ตรวจสอบว่ารูป POD เป็นภาพจำลอง 1x1 พิกเซลแบบเก่าหรือไม่
 * เพื่อไม่ให้หน้าประวัติแสดงเป็นกล่องสีดำทึบจากข้อมูลทดสอบเดิมในฐานข้อมูล
 */
export function isTinyMockPod(url?: string | null): boolean {
  if (!url) return false;
  return url.startsWith(LEGACY_TINY_MOCK_PREFIX);
}

/**
 * สร้างภาพ PNG หลักฐานการส่งมอบ (POD) สำหรับโหมด Demo ด้วย Canvas
 * คืนค่าเป็น data:image/png;base64,... ที่ผ่านการตรวจสอบรูปแบบของ Backend
 */
export function createDemoPodDataUrl(trackingNumber?: string): string {
  if (typeof document === 'undefined') {
    return `${LEGACY_TINY_MOCK_PREFIX}CAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=`;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return `${LEGACY_TINY_MOCK_PREFIX}CAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=`;
  }

  // พื้นหลังการ์ดสีอบอุ่น
  ctx.fillStyle = '#fffdfa';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // แถบสีส้มแบรนด์ด้านบน
  ctx.fillStyle = '#f25a19';
  ctx.fillRect(0, 0, canvas.width, 10);

  // เส้นกรอบประด้านใน
  ctx.strokeStyle = '#dcd9d4';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.strokeRect(18, 26, canvas.width - 36, canvas.height - 44);
  ctx.setLineDash([]);

  // วงกลมเครื่องหมายถูกสีเขียว
  ctx.fillStyle = '#e6f4ea';
  ctx.beginPath();
  ctx.arc(240, 86, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#137333';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(226, 86);
  ctx.lineTo(236, 97);
  ctx.lineTo(256, 75);
  ctx.stroke();

  // ข้อความหัวข้อ + รหัสพัสดุ + เวลา
  ctx.textAlign = 'center';
  ctx.fillStyle = '#137333';
  ctx.font = '700 13px sans-serif';
  ctx.fillText('SWIFTPATH · PROOF OF DELIVERY (DEMO)', 240, 142);

  ctx.fillStyle = '#171310';
  ctx.font = '800 24px sans-serif';
  ctx.fillText(trackingNumber || 'DELIVERED', 240, 178);

  const timestamp = new Date().toLocaleString('th-TH', {
    timeZone: 'Asia/Bangkok',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  ctx.fillStyle = '#706c67';
  ctx.font = '500 14px sans-serif';
  ctx.fillText(`ยืนยันการส่งมอบเมื่อ ${timestamp}`, 240, 210);

  ctx.fillStyle = '#b35200';
  ctx.font = '700 12px sans-serif';
  ctx.fillText('VERIFIED BY FLEET PORTAL', 240, 240);

  return canvas.toDataURL('image/png');
}
