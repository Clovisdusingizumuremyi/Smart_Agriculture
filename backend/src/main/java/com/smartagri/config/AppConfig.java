package com.smartagri.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class AppConfig {
    /** Shared HTTP client for the weather API and AI service, with sensible timeouts. */
    @Bean
    public RestClient.Builder restClientBuilder() {
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(5_000);
        f.setReadTimeout(20_000);
        return RestClient.builder().requestFactory(f);
    }
}
