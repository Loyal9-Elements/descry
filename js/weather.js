const CONDITIONS = {
  0: ["Clear sky", "weather-clear-day", "weather-clear-night"],
  1: ["Mostly clear", "weather-partly-cloudy-day", "weather-partly-cloudy-night"],
  2: ["Partly cloudy", "weather-partly-cloudy-day", "weather-partly-cloudy-night"],
  3: ["Cloudy", "weather-cloudy", "weather-cloudy"],
  45: ["Fog", "weather-fog-day", "weather-fog-night"],
  48: ["Rime fog", "weather-fog-day", "weather-fog-night"],
  51: ["Light drizzle", "weather-drizzle", "weather-drizzle"],
  53: ["Drizzle", "weather-drizzle", "weather-drizzle"],
  55: ["Dense drizzle", "weather-drizzle", "weather-drizzle"],
  56: ["Freezing drizzle", "weather-drizzle", "weather-drizzle"],
  57: ["Freezing drizzle", "weather-drizzle", "weather-drizzle"],
  61: ["Light rain", "weather-rain-day", "weather-rain-night"],
  63: ["Rain", "weather-rain-day", "weather-rain-night"],
  65: ["Heavy rain", "weather-rain-day", "weather-rain-night"],
  66: ["Freezing rain", "weather-rain-day", "weather-rain-night"],
  67: ["Freezing rain", "weather-rain-day", "weather-rain-night"],
  71: ["Light snow", "weather-snow-day", "weather-snow-night"],
  73: ["Snow", "weather-snow-day", "weather-snow-night"],
  75: ["Heavy snow", "weather-snow-day", "weather-snow-night"],
  77: ["Snow grains", "weather-snow", "weather-snow"],
  80: ["Rain showers", "weather-showers-day", "weather-showers-night"],
  81: ["Rain showers", "weather-showers-day", "weather-showers-night"],
  82: ["Heavy showers", "weather-showers-day", "weather-showers-night"],
  85: ["Snow showers", "weather-snow-day", "weather-snow-night"],
  86: ["Snow showers", "weather-snow-day", "weather-snow-night"],
  95: ["Thunderstorm", "weather-thunderstorm-day", "weather-thunderstorm-night"],
  96: ["Thunderstorm, hail", "weather-thunderstorm-day", "weather-thunderstorm-night"],
  99: ["Thunderstorm, hail", "weather-thunderstorm-day", "weather-thunderstorm-night"]
};

export const WEATHER_STALE_AFTER_MS = 20 * 60 * 1000;

export function isWeatherFresh(savedAt, nowMs = Date.now()) {
  return Number.isFinite(savedAt) &&
    Number.isFinite(nowMs) &&
    nowMs >= savedAt &&
    nowMs - savedAt <= WEATHER_STALE_AFTER_MS;
}

export function getWeatherCondition(code, isDay = true) {
  const condition = CONDITIONS[code] || ["Conditions available", "weather-cloudy", "weather-cloudy"];
  return {
    description: condition[0],
    icon: condition[isDay ? 1 : 2]
  };
}

export function getWeatherBucket(weather, temperatureUnit = "F") {
  const code = weather?.current?.weather_code;
  const wind = weather?.current?.wind_speed_10m;
  const temperature = weather?.current?.temperature_2m;
  if (typeof wind === "number" && wind >= (temperatureUnit === "F" ? 25 : 40)) return "wind";
  if (typeof temperature === "number" && temperature <= (temperatureUnit === "F" ? 32 : 0)) return "cold";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return "wet";
  if ([45, 48, 71, 73, 75, 77, 85, 86].includes(code)) return "gray";
  if ([0, 1, 2].includes(code)) return "clear";
  return "cloudy";
}

export function buildForecastUrl(location, temperatureUnit = "F") {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day",
    hourly: "temperature_2m,precipitation_probability",
    forecast_days: "2",
    temperature_unit: temperatureUnit === "C" ? "celsius" : "fahrenheit",
    wind_speed_unit: temperatureUnit === "C" ? "kmh" : "mph",
    timezone: "auto"
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

export function buildGeocodingUrl(query) {
  const params = new URLSearchParams({
    name: query,
    count: "6",
    language: "en",
    format: "json"
  });
  return `https://geocoding-api.open-meteo.com/v1/search?${params}`;
}

export function formatTemperature(value, unit = "F") {
  return `${Math.round(value)}°${unit}`;
}

export function formatApiTime(timeString, locale) {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(timeString || "");
  if (!match) return "time unavailable";
  const date = new Date(Date.UTC(2000, 0, 1, Number(match[2]), Number(match[3])));
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

export function findNextForecastHour(weather) {
  const times = weather?.hourly?.time;
  const temperatures = weather?.hourly?.temperature_2m;
  if (!Array.isArray(times) || !Array.isArray(temperatures)) return null;
  const currentHour = weather.current?.time?.slice(0, 13);
  const index = times.findIndex((time) => time.slice(0, 13) > currentHour);
  if (index < 0 || typeof temperatures[index] !== "number") return null;
  return {
    time: times[index],
    temperature: temperatures[index],
    precipitationProbability: weather.hourly.precipitation_probability?.[index] ?? null
  };
}

export function convertForecastUnits(weather, fromUnit, toUnit) {
  if (fromUnit === toUnit) return weather;
  const convertTemperature = (value) => toUnit === "C" ? (value - 32) * 5 / 9 : value * 9 / 5 + 32;
  const convertWind = (value) => toUnit === "C" ? value * 1.609344 : value / 1.609344;
  return {
    ...weather,
    current: {
      ...weather.current,
      temperature_2m: convertTemperature(weather.current.temperature_2m),
      apparent_temperature: convertTemperature(weather.current.apparent_temperature),
      wind_speed_10m: convertWind(weather.current.wind_speed_10m)
    },
    hourly: {
      ...weather.hourly,
      temperature_2m: weather.hourly.temperature_2m.map(convertTemperature)
    }
  };
}
