import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

interface ProvinceGeo {
  en: string;
  lat: number;
  lng: number;
}

export interface WeatherEntry {
  main: string;
  description: string;
}

export interface WeatherResult {
  name?: string;
  coord?: { lat: number; lon: number };
  weather: WeatherEntry[];
  main?: { temp?: number };
  source?: 'openweathermap' | 'open-meteo';
}

export interface WeatherHotspot {
  city: string;
  condition: string;
  temp?: number;
  description: string;
}

interface OpenMeteoForecastResponse {
  current?: {
    weather_code?: number;
    temperature_2m?: number;
  };
}

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    latitude?: number;
    longitude?: number;
    name?: string;
  }>;
}

const THAI_PROVINCE_MAP: Record<string, ProvinceGeo> = {
  กรุงเทพ: { en: 'Bangkok,TH', lat: 13.7563, lng: 100.5018 },
  กรุงเทพมหานคร: { en: 'Bangkok,TH', lat: 13.7563, lng: 100.5018 },
  กทม: { en: 'Bangkok,TH', lat: 13.7563, lng: 100.5018 },
  bangkok: { en: 'Bangkok,TH', lat: 13.7563, lng: 100.5018 },
  ปทุมธานี: { en: 'Pathum Thani,TH', lat: 14.0208, lng: 100.525 },
  นนทบุรี: { en: 'Nonthaburi,TH', lat: 13.8621, lng: 100.5144 },
  สมุทรปราการ: { en: 'Samut Prakan,TH', lat: 13.5991, lng: 100.5998 },
  สมุทรสาคร: { en: 'Samut Sakhon,TH', lat: 13.5475, lng: 100.2744 },
  นครปฐม: { en: 'Nakhon Pathom,TH', lat: 13.8196, lng: 100.0622 },
  อยุธยา: { en: 'Phra Nakhon Si Ayutthaya,TH', lat: 14.3532, lng: 100.5689 },
  พระนครศรีอยุธยา: {
    en: 'Phra Nakhon Si Ayutthaya,TH',
    lat: 14.3532,
    lng: 100.5689,
  },
  ชลบุรี: { en: 'Chonburi,TH', lat: 13.3611, lng: 100.9847 },
  พัทยา: { en: 'Pattaya,TH', lat: 12.9236, lng: 100.8825 },
  ระยอง: { en: 'Rayong,TH', lat: 12.6814, lng: 101.2816 },
  ฉะเชิงเทรา: { en: 'Chachoengsao,TH', lat: 13.6904, lng: 101.078 },
  เชียงใหม่: { en: 'Chiang Mai,TH', lat: 18.7883, lng: 98.9853 },
  เชียงราย: { en: 'Chiang Rai,TH', lat: 19.9105, lng: 99.8406 },
  ลำปาง: { en: 'Lampang,TH', lat: 18.2888, lng: 99.4909 },
  พิษณุโลก: { en: 'Phitsanulok,TH', lat: 16.8211, lng: 100.2659 },
  นครสวรรค์: { en: 'Nakhon Sawan,TH', lat: 15.703, lng: 100.1372 },
  ขอนแก่น: { en: 'Khon Kaen,TH', lat: 16.4322, lng: 102.8236 },
  อุดรธานี: { en: 'Udon Thani,TH', lat: 17.4138, lng: 102.7872 },
  นครราชสีมา: { en: 'Nakhon Ratchasima,TH', lat: 14.9799, lng: 102.0978 },
  โคราช: { en: 'Nakhon Ratchasima,TH', lat: 14.9799, lng: 102.0978 },
  อุบลราชธานี: { en: 'Ubon Ratchathani,TH', lat: 15.2287, lng: 104.8564 },
  บุรีรัมย์: { en: 'Buriram,TH', lat: 14.993, lng: 103.1029 },
  ภูเก็ต: { en: 'Phuket,TH', lat: 7.8804, lng: 98.3923 },
  phuket: { en: 'Phuket,TH', lat: 7.8804, lng: 98.3923 },
  สุราษฎร์ธานี: { en: 'Surat Thani,TH', lat: 9.1382, lng: 99.3217 },
  สงขลา: { en: 'Songkhla,TH', lat: 7.1897, lng: 100.5954 },
  หาดใหญ่: { en: 'Hat Yai,TH', lat: 7.0086, lng: 100.4747 },
  กระบี่: { en: 'Krabi,TH', lat: 8.0863, lng: 98.9063 },
  พังงา: { en: 'Phang Nga,TH', lat: 8.4501, lng: 98.5255 },
  ตรัง: { en: 'Trang,TH', lat: 7.5594, lng: 99.611 },
  นครศรีธรรมราช: { en: 'Nakhon Si Thammarat,TH', lat: 8.4304, lng: 99.9631 },
  ประจวบคีรีขันธ์: { en: 'Prachuap Khiri Khan,TH', lat: 11.8124, lng: 99.7973 },
  หัวหิน: { en: 'Hua Hin,TH', lat: 12.5684, lng: 99.9577 },
  เพชรบุรี: { en: 'Phetchaburi,TH', lat: 13.1119, lng: 99.9398 },
  ราชบุรี: { en: 'Ratchaburi,TH', lat: 13.5283, lng: 99.8134 },
  กาญจนบุรี: { en: 'Kanchanaburi,TH', lat: 14.0228, lng: 99.5328 },
  สระบุรี: { en: 'Saraburi,TH', lat: 14.5289, lng: 100.9101 },
};

const HOTSPOT_CITIES: Array<{
  label: string;
  query: string;
  lat: number;
  lng: number;
}> = [
  { label: 'Bangkok', query: 'Bangkok,TH', lat: 13.7563, lng: 100.5018 },
  { label: 'Chiang Mai', query: 'Chiang Mai,TH', lat: 18.7883, lng: 98.9853 },
  { label: 'Phuket', query: 'Phuket,TH', lat: 7.8804, lng: 98.3923 },
  { label: 'Chonburi', query: 'Chonburi,TH', lat: 13.3611, lng: 100.9847 },
  { label: 'Khon Kaen', query: 'Khon Kaen,TH', lat: 16.4322, lng: 102.8236 },
  {
    label: 'Korat',
    query: 'Nakhon Ratchasima,TH',
    lat: 14.9799,
    lng: 102.0978,
  },
  { label: 'Surat Thani', query: 'Surat Thani,TH', lat: 9.1382, lng: 99.3217 },
  { label: 'Hat Yai', query: 'Hat Yai,TH', lat: 7.0086, lng: 100.4747 },
];

function mapWmoWeatherCode(code: number): WeatherEntry {
  if (code === 0) return { main: 'Clear', description: 'ท้องฟ้าแจ่มใส' };
  if ([1, 2, 3].includes(code)) {
    return { main: 'Clouds', description: 'มีเมฆบางส่วน' };
  }
  if ([45, 48].includes(code)) return { main: 'Mist', description: 'มีหมอก' };
  if ([51, 53, 55, 56, 57].includes(code)) {
    return { main: 'Drizzle', description: 'ฝนปรอยๆ' };
  }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return { main: 'Rain', description: 'ฝนตก' };
  }
  if ([95, 96, 99].includes(code)) {
    return { main: 'Thunderstorm', description: 'พายุฝนฟ้าคะนอง' };
  }
  return { main: 'Clouds', description: 'มีเมฆ' };
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === 'string') return msg;
  }
  return 'unknown error';
}

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);
  private readonly httpTimeoutMs = 5000;

  constructor(private configService: ConfigService) {}

  private normalizeCityKey(rawCity: string): string {
    return rawCity
      .trim()
      .replace(/^จ\.?\s*/i, '')
      .replace(/^จังหวัด\s*/i, '')
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  private lookupProvince(rawCity: string): ProvinceGeo | null {
    const key = this.normalizeCityKey(rawCity);
    if (!key) return null;
    if (THAI_PROVINCE_MAP[key]) return THAI_PROVINCE_MAP[key];
    for (const [k, geo] of Object.entries(THAI_PROVINCE_MAP)) {
      if (key.includes(k)) return geo;
    }
    return null;
  }

  private async fetchOpenMeteoByCoords(
    lat: number,
    lng: number,
    label?: string,
  ): Promise<WeatherResult | null> {
    try {
      const response = await axios.get<OpenMeteoForecastResponse>(
        'https://api.open-meteo.com/v1/forecast',
        {
          timeout: this.httpTimeoutMs,
          params: {
            latitude: lat,
            longitude: lng,
            current: 'weather_code,temperature_2m',
            timezone: 'Asia/Bangkok',
          },
        },
      );

      const current = response.data?.current;
      if (!current || typeof current.weather_code !== 'number') {
        return null;
      }

      const mapped = mapWmoWeatherCode(current.weather_code);
      return {
        name: label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        coord: { lat, lon: lng },
        weather: [mapped],
        main: { temp: current.temperature_2m },
        source: 'open-meteo',
      };
    } catch (error: unknown) {
      this.logger.warn(
        `Open-Meteo fallback failed for (${lat}, ${lng}): ${getErrorMessage(error)}`,
      );
      return null;
    }
  }

  private async geocodeCity(
    city: string,
  ): Promise<{ lat: number; lng: number; name: string } | null> {
    try {
      const response = await axios.get<OpenMeteoGeocodeResponse>(
        'https://geocoding-api.open-meteo.com/v1/search',
        {
          timeout: this.httpTimeoutMs,
          params: {
            name: city.replace(/,TH$/i, '').trim(),
            count: 1,
            language: 'th',
            format: 'json',
          },
        },
      );
      const first = response.data?.results?.[0];
      if (
        !first ||
        typeof first.latitude !== 'number' ||
        typeof first.longitude !== 'number'
      ) {
        return null;
      }
      return {
        lat: first.latitude,
        lng: first.longitude,
        name: first.name || city,
      };
    } catch {
      return null;
    }
  }

  async getWeatherByCoords(
    lat: number,
    lng: number,
    label?: string,
  ): Promise<WeatherResult | null> {
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return null;
    }

    const apiKey = this.configService.get<string>('WEATHER_API_KEY');
    if (apiKey) {
      try {
        const response = await axios.get<WeatherResult>(
          'https://api.openweathermap.org/data/2.5/weather',
          {
            timeout: this.httpTimeoutMs,
            params: {
              lat,
              lon: lng,
              appid: apiKey,
              units: 'metric',
              lang: 'th',
            },
          },
        );
        if (response.data?.weather?.length > 0) {
          return { ...response.data, source: 'openweathermap' };
        }
      } catch (error: unknown) {
        this.logger.warn(
          `OWM coord lookup failed for (${lat}, ${lng}), trying Open-Meteo: ${getErrorMessage(error)}`,
        );
      }
    }

    return this.fetchOpenMeteoByCoords(lat, lng, label);
  }

  async getWeather(city: string): Promise<WeatherResult | null> {
    const cleaned = city.trim();
    if (!cleaned) return null;

    const province = this.lookupProvince(cleaned);
    const owmQuery = province?.en || cleaned;
    const apiKey = this.configService.get<string>('WEATHER_API_KEY');

    if (apiKey) {
      try {
        const response = await axios.get<WeatherResult>(
          'https://api.openweathermap.org/data/2.5/weather',
          {
            timeout: this.httpTimeoutMs,
            params: {
              q: owmQuery,
              appid: apiKey,
              units: 'metric',
              lang: 'th',
            },
          },
        );
        if (response.data?.weather?.length > 0) {
          return { ...response.data, source: 'openweathermap' };
        }
      } catch (error: unknown) {
        this.logger.warn(
          `OWM city lookup failed for "${owmQuery}" (${getErrorMessage(error)}), falling back to Open-Meteo`,
        );
      }
    } else {
      this.logger.debug(
        'WEATHER_API_KEY is not set; using Open-Meteo fallback',
      );
    }

    if (province) {
      return this.fetchOpenMeteoByCoords(province.lat, province.lng, cleaned);
    }

    const geo = await this.geocodeCity(owmQuery);
    if (geo) {
      return this.fetchOpenMeteoByCoords(geo.lat, geo.lng, geo.name);
    }

    return null;
  }

  async getHotspots(): Promise<WeatherHotspot[]> {
    const results = await Promise.all(
      HOTSPOT_CITIES.map(async (entry): Promise<WeatherHotspot | null> => {
        try {
          const data = await this.getWeatherByCoords(
            entry.lat,
            entry.lng,
            entry.label,
          );
          if (data?.weather?.length) {
            const main = data.weather[0].main;
            if (
              main === 'Rain' ||
              main === 'Thunderstorm' ||
              main === 'Drizzle'
            ) {
              return {
                city: entry.label,
                condition: main,
                temp: data.main?.temp,
                description: data.weather[0].description,
              };
            }
          }
        } catch {
          // Silently skip failed cities
        }
        return null;
      }),
    );

    return results.filter((item): item is WeatherHotspot => item !== null);
  }
}
