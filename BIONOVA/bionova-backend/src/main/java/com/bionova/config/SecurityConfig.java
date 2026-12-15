package com.bionova.config;

import com.bionova.security.JwtAuthFilter;
import com.bionova.security.RbacGuardFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfig {

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:3000,https://bionova-sandbox.vercel.app,https://bionova-sable.vercel.app,https://bionova.atirathholdings.com,http://bionova.atirathholdings.com}")
    private String allowedOrigins;

    private final JwtAuthFilter jwtAuthFilter;
    private final RbacGuardFilter rbacGuardFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter, RbacGuardFilter rbacGuardFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.rbacGuardFilter = rbacGuardFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                // CORS preflight must never require authentication
                .requestMatchers(org.springframework.http.HttpMethod.OPTIONS, "/**").permitAll()
                // Public endpoints – no token needed
                .requestMatchers(
                    "/ws/**",
                    "/api/auth/**",
                    "/api/external-tasks/**",
                    "/api/storage/view",
                    "/api/storage/download",
                    "/api/inventory/sku/**",
                    // Swagger UI
                    "/swagger-ui.html",
                    "/swagger-ui/**",
                    "/api-docs",
                    "/api-docs/**",
                    "/v3/api-docs",
                    "/v3/api-docs/**"
                ).permitAll()
                // Everything else requires a valid JWT
                .anyRequest().authenticated()
            )

            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterAfter(rbacGuardFilter, JwtAuthFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        // Trim whitespace so comma-separated env values ("a, b") never fail
        // origin matching due to accidental spaces after commas. Always
        // union with the built-in defaults so the custom domain (and the
        // Vercel/localhost origins) work even if FRONTEND_URLS is set in
        // the environment without them.
        java.util.LinkedHashSet<String> originSet = new java.util.LinkedHashSet<>(Arrays.asList(
                "http://localhost:5173", "http://localhost:3000",
                "https://bionova-sandbox.vercel.app", "https://bionova-sable.vercel.app",
                "https://bionova.atirathholdings.com", "http://bionova.atirathholdings.com"));
        Arrays.stream(allowedOrigins.split(",")).map(String::trim)
                .filter(o -> !o.isEmpty()).forEach(originSet::add);
        List<String> origins = List.copyOf(originSet);
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        configuration.setExposedHeaders(List.of("Authorization", "Content-Type"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
