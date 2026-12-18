import { Test, TestingModule } from '@nestjs/testing';
import { WeatherService } from './weather.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

describe('WeatherService', () => {
  let service: WeatherService;
  let mockConfigGet: jest.Mock;
  let axiosGetSpy: jest.SpyInstance;

  beforeEach(async () => {
    jest.restoreAllMocks();
    mockConfigGet = jest.fn().mockReturnValue('test-api-key');
    axiosGetSpy = jest.spyOn(axios, 'get');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WeatherService,
        {
          provide: ConfigService,
          useValue: { get: mockConfigGet },
        },
      ],
    }).compile();

    service = module.get<WeatherService>(WeatherService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should query OpenWeatherMap by lat/lng when WEATHER_API_KEY is present', async () => {
    axiosGetSpy.mockResolvedValueOnce({
      data: {
        name: 'Phuket',
        weather: [{ main: 'Rain', description: 'ฝนตกปานกลาง' }],
        main: { temp: 28 },
      },
    });

    const res = await service.getWeatherByCoords(
      7.9079094,
      98.3847254,
      'ภูเก็ต',
    );

    const [calledUrl, calledConfig] = axiosGetSpy.mock.calls[0] as [
      string,
      { params: Record<string, unknown> },
    ];
    expect(calledUrl).toBe('https://api.openweathermap.org/data/2.5/weather');
    expect(calledConfig.params).toMatchObject({
      lat: 7.9079094,
      lon: 98.3847254,
      appid: 'test-api-key',
    });
    expect(res?.weather[0].main).toBe('Rain');
    expect(res?.source).toBe('openweathermap');
  });

  it('should fall back to Open-Meteo when WEATHER_API_KEY is missing', async () => {
    mockConfigGet.mockReturnValue(undefined);
    axiosGetSpy.mockResolvedValueOnce({
      data: {
        current: { weather_code: 61, temperature_2m: 29.4 },
      },
    });

    const res = await service.getWeatherByCoords(
      7.9079094,
      98.3847254,
      'ภูเก็ต',
    );

    const [calledUrl, calledConfig] = axiosGetSpy.mock.calls[0] as [
      string,
      { params: Record<string, unknown> },
    ];
    expect(calledUrl).toBe('https://api.open-meteo.com/v1/forecast');
    expect(calledConfig.params).toMatchObject({
      latitude: 7.9079094,
      longitude: 98.3847254,
    });
    expect(res?.weather[0].main).toBe('Rain');
    expect(res?.main?.temp).toBe(29.4);
    expect(res?.source).toBe('open-meteo');
  });

  it('should map Thai province name (ภูเก็ต) and fall back to Open-Meteo if OWM fails', async () => {
    axiosGetSpy
      .mockRejectedValueOnce(new Error('Unauthorized'))
      .mockResolvedValueOnce({
        data: {
          current: { weather_code: 2, temperature_2m: 31.2 },
        },
      });

    const res = await service.getWeather('จ.ภูเก็ต');

    const [calledUrl, calledConfig] = axiosGetSpy.mock.calls[0] as [
      string,
      { params: Record<string, unknown> },
    ];
    expect(calledUrl).toBe('https://api.openweathermap.org/data/2.5/weather');
    expect(calledConfig.params).toMatchObject({ q: 'Phuket,TH' });
    expect(res?.weather[0].main).toBe('Clouds');
    expect(res?.source).toBe('open-meteo');
  });

  it('should reject out-of-range coordinates', async () => {
    const res = await service.getWeatherByCoords(999, 100);
    expect(res).toBeNull();
    expect(axiosGetSpy).not.toHaveBeenCalled();
  });
});
