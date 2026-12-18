import {
  Controller,
  Get,
  Param,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { WeatherService } from './weather.service';

@Controller('weather')
export class WeatherController {
  constructor(private readonly weatherService: WeatherService) {}

  @Get('hotspots')
  async getHotspots() {
    return this.weatherService.getHotspots();
  }

  @Get('coords')
  async getWeatherByCoords(
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('city') city?: string,
  ) {
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (
      !lat ||
      !lng ||
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      throw new BadRequestException('Valid lat and lng are required');
    }

    const data = await this.weatherService.getWeatherByCoords(
      parsedLat,
      parsedLng,
      city?.trim() || undefined,
    );

    if (!data) {
      return { success: false, weather: [] };
    }

    return data;
  }

  @Get(':city')
  async getWeather(@Param('city') city: string) {
    if (!city || city.trim() === '') {
      throw new BadRequestException('City is required');
    }

    const data = await this.weatherService.getWeather(city);

    // Return empty payload if weather fetching fails, allowing frontend fallback logic
    if (!data) {
      return { success: false, weather: [] };
    }

    return data;
  }
}
