export interface OrderItem {
  productName: string;
  quantity: number | '';   // ✅ อนุญาตให้ว่างชั่วคราวขณะพิมพ์ได้
  unitPrice: number | '';  // ✅ อนุญาตให้ว่างชั่วคราวขณะพิมพ์ได้
  note: string;
  productId?: number;
  isCustom?: boolean;
}

export interface Product {
  id: number;
  name: string;
  unit: string;
  defaultPrice: number;
}

export interface MerchantDriver {
  id: number;
  name: string | null;
  phone: string | null;
  vehiclePlate: string | null;
  vehicleType: string | null;
  isActive: boolean;
  isVerified: boolean;
  activeOrderCount?: number;
}

export interface WeatherData {
  main: string;
  description?: string;
  temp?: number;
  surge: number;
  eta: number;
}

export interface OrderFormData {
  receiverName: string;
  receiverPhone: string;
  address: string;
  city: string;
  lat: string;
  lng: string;
  hasInsurance: boolean;
  driverId: string;
}

export const emptyItem = (): OrderItem => ({
  productName: '',
  quantity: '',
  unitPrice: '',
  note: '',
  isCustom: false,
});
