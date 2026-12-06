package com.smartagri.service;

import com.smartagri.exception.ApiException;
import com.smartagri.model.Farm;
import com.smartagri.model.WeatherRecord;
import com.smartagri.repository.WeatherRecordRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Weather integration using the free Open-Meteo API (no API key, fair-use limit ~10,000 calls/day,
 * non-commercial use). The farm's latitude/longitude are required.
 */
@Service
public class WeatherService {
    private static final Logger log = LoggerFactory.getLogger(WeatherService.class);
    private final RestClient client;
    private final String baseUrl;
    private final WeatherRecordRepository records;
    private final FarmService farmService;

    public WeatherService(RestClient.Builder builder, @Value("${app.weather.base-url}") String baseUrl,
                          WeatherRecordRepository records, FarmService farmService) {
        this.client = builder.build();
        this.baseUrl = baseUrl;
        this.records = records;
        this.farmService = farmService;
    }

    public Map<String, Object> forFarm(Long farmId) {
        Farm farm = farmService.get(farmId);
        Map<String, Object> data = fetch(farm);
        data.put("history", records.findTop30ByFarmIdOrderByRecordedAtDesc(farmId));
        return data;
    }

    /** Calls Open-Meteo and converts the response into a front-end friendly structure. */
    @SuppressWarnings("unchecked")
    public Map<String, Object> fetch(Farm farm) {
        if (farm.getLatitude() == null || farm.getLongitude() == null) {
            throw ApiException.badRequest("Add latitude and longitude to the farm to see its weather");
        }
        String url = baseUrl + "?latitude=" + farm.getLatitude() + "&longitude=" + farm.getLongitude()
                + "&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m"
                + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max"
                + "&timezone=auto&forecast_days=7";
        Map<String, Object> raw;
        try {
            raw = client.get().uri(url).retrieve().body(Map.class);
        } catch (RestClientException e) {
            log.warn("Weather API call failed: {}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Weather service is currently unavailable. Please try again later.");
        }
        if (raw == null) throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Empty weather response");

        Map<String, Object> cur = (Map<String, Object>) raw.getOrDefault("current", Map.of());
        Map<String, Object> current = new LinkedHashMap<>();
        Integer code = toInt(cur.get("weather_code"));
        current.put("time", cur.get("time"));
        current.put("temperature", cur.get("temperature_2m"));
        current.put("humidity", cur.get("relative_humidity_2m"));
        current.put("precipitation", cur.get("precipitation"));
        current.put("rain", cur.get("rain"));
        current.put("windSpeed", cur.get("wind_speed_10m"));
        current.put("weatherCode", code);
        current.put("description", describe(code));

        Map<String, Object> d = (Map<String, Object>) raw.getOrDefault("daily", Map.of());
        List<Object> days = (List<Object>) d.getOrDefault("time", List.of());
        List<Map<String, Object>> forecast = new ArrayList<>();
        for (int i = 0; i < days.size(); i++) {
            Map<String, Object> day = new LinkedHashMap<>();
            Integer dc = toInt(at(d, "weather_code", i));
            day.put("date", days.get(i));
            day.put("weatherCode", dc);
            day.put("description", describe(dc));
            day.put("tempMax", at(d, "temperature_2m_max", i));
            day.put("tempMin", at(d, "temperature_2m_min", i));
            day.put("precipitationSum", at(d, "precipitation_sum", i));
            day.put("precipitationProbability", at(d, "precipitation_probability_max", i));
            forecast.add(day);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("farmId", farm.getId());
        out.put("farmName", farm.getName());
        out.put("location", farm.getLocation());
        out.put("current", current);
        out.put("forecast", forecast);
        out.put("advice", advice(current, forecast));
        out.put("source", "Open-Meteo.com");
        return out;
    }

    public WeatherRecord saveSnapshot(Farm farm, Map<String, Object> data) {
        @SuppressWarnings("unchecked")
        Map<String, Object> c = (Map<String, Object>) data.get("current");
        WeatherRecord r = new WeatherRecord();
        r.setFarm(farm);
        r.setRecordedAt(LocalDateTime.now());
        r.setTemperatureC(toDouble(c.get("temperature")));
        r.setHumidity(toDouble(c.get("humidity")));
        r.setPrecipitationMm(toDouble(c.get("precipitation")));
        r.setWindSpeedKmh(toDouble(c.get("windSpeed")));
        r.setWeatherCode(toInt(c.get("weatherCode")));
        r.setSummary((String) c.get("description"));
        return records.save(r);
    }

    /** Simple rule-based agronomic hints derived from the forecast. */
    public List<String> advice(Map<String, Object> current, List<Map<String, Object>> forecast) {
        List<String> tips = new ArrayList<>();
        double rainNext2 = 0;
        double maxTemp = -100;
        for (int i = 0; i < Math.min(2, forecast.size()); i++) {
            Double p = toDouble(forecast.get(i).get("precipitationSum"));
            rainNext2 += p == null ? 0 : p;
            Double t = toDouble(forecast.get(i).get("tempMax"));
            if (t != null) maxTemp = Math.max(maxTemp, t);
        }
        if (rainNext2 >= 10) tips.add(String.format("%.0f mm of rain expected in the next 48h - consider postponing irrigation and fertilizer application.", rainNext2));
        if (rainNext2 >= 30) tips.add("Heavy rainfall expected - check field drainage to prevent waterlogging.");
        if (maxTemp >= 32) tips.add(String.format("High temperatures up to %.0f°C - irrigate early morning or evening to reduce evaporation.", maxTemp));
        Double wind = toDouble(current.get("windSpeed"));
        if (wind != null && wind >= 25) tips.add("Strong wind - avoid spraying pesticides today (drift risk).");
        if (tips.isEmpty()) tips.add("No adverse weather expected in the next 48 hours.");
        return tips;
    }

    private static Object at(Map<String, Object> d, String key, int i) {
        Object v = d.get(key);
        return v instanceof List<?> l && i < l.size() ? l.get(i) : null;
    }

    private static Integer toInt(Object o) { return o instanceof Number n ? n.intValue() : null; }
    static Double toDouble(Object o) { return o instanceof Number n ? n.doubleValue() : null; }

    /** WMO weather interpretation codes used by Open-Meteo. */
    public static String describe(Integer code) {
        if (code == null) return "Unknown";
        return switch (code) {
            case 0 -> "Clear sky";
            case 1, 2 -> "Partly cloudy";
            case 3 -> "Overcast";
            case 45, 48 -> "Fog";
            case 51, 53, 55, 56, 57 -> "Drizzle";
            case 61, 63, 66 -> "Rain";
            case 65, 67 -> "Heavy rain";
            case 71, 73, 75, 77 -> "Snow";
            case 80, 81 -> "Rain showers";
            case 82 -> "Violent rain showers";
            case 95, 96, 99 -> "Thunderstorm";
            default -> "Code " + code;
        };
    }
}
