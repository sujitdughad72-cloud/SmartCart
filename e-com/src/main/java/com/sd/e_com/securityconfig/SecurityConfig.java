package com.sd.e_com.securityconfig;

import com.sd.e_com.model.Users;
import com.sd.e_com.service.JwtService;
import com.sd.e_com.service.OAuth2Service;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.time.Instant;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private static final String PENDING_GOOGLE_USERNAME = "pendingGoogleUsername";
    private static final String PENDING_GOOGLE_CREATED_AT = "pendingGoogleCreatedAt";

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Bean
    @Order(1)
    public SecurityFilterChain oauth2FilterChain(HttpSecurity http,
                                                  OAuth2Service oauth2Service)
            throws Exception {

        http.securityMatcher("/oauth2/**", "/login/oauth2/**")
                .cors(Customizer.withDefaults())
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .oauth2Login(oauth -> oauth
                        .successHandler((request, response, authentication) -> {
                            if (!(authentication.getPrincipal()
                                    instanceof org.springframework.security.oauth2.core.oidc.user.OidcUser oidcUser)) {
                                response.sendRedirect(frontendUrl + "/oauth2/callback?error=google_login_failed");
                                return;
                            }

                            Users user = oauth2Service.saveGoogleUser(oidcUser);
                            HttpSession session = request.getSession(true);
                            session.setAttribute(PENDING_GOOGLE_USERNAME, user.getUsername());
                            session.setAttribute(PENDING_GOOGLE_CREATED_AT, Instant.now().toEpochMilli());
                            response.sendRedirect(frontendUrl + "/oauth2/callback");
                        })
                        .failureHandler((request, response, exception) ->
                                response.sendRedirect(frontendUrl
                                        + "/oauth2/callback?error=google_login_failed")));

        return http.build();
    }

    @Bean
    @Order(2)
    public SecurityFilterChain apiFilterChain(HttpSecurity http,
                                               JwtService jwtService,
                                               UserDetailsService userDetailsService)
            throws Exception {

        http.cors(Customizer.withDefaults())
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/csrf").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/products", "/api/product/**",
                                "/api/ai/search", "/api/ai/recommend/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/product", "/api/ai/index",
                                "/api/description").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/update/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/delete/**").hasRole("ADMIN")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/cart/**", "/api/wishlist/**",
                                "/api/address/**", "/api/checkout/**").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.POST, "/api/orders/place").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.GET, "/api/orders/**")
                                .hasAnyRole("ADMIN", "CUSTOMER")
                        .requestMatchers(HttpMethod.PUT, "/api/orders/*/cancel").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.DELETE, "/api/orders/**").hasRole("ADMIN")
                        .requestMatchers("/api/ai/chat").authenticated()
                        .requestMatchers("/api/**").denyAll()
                        .anyRequest().denyAll())
                .addFilterBefore(new JwtFilter(jwtService, userDetailsService),
                        UsernamePasswordAuthenticationFilter.class)
                .httpBasic(basic -> basic.disable())
                .formLogin(form -> form.disable())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, error) ->
                                response.setStatus(401))
                        .accessDeniedHandler((request, response, error) ->
                                response.setStatus(403)));

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration apiCors = new CorsConfiguration();
        apiCors.setAllowedOrigins(List.of(frontendUrl));
        apiCors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        apiCors.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-CSRF-TOKEN"));
        apiCors.setAllowCredentials(false);

        CorsConfiguration oauthCors = new CorsConfiguration();
        oauthCors.setAllowedOrigins(List.of(frontendUrl));
        oauthCors.setAllowedMethods(List.of("GET", "POST", "OPTIONS"));
        oauthCors.setAllowedHeaders(List.of("Content-Type", "X-CSRF-TOKEN"));
        oauthCors.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", apiCors);
        source.registerCorsConfiguration("/oauth2/**", oauthCors);
        source.registerCorsConfiguration("/login/oauth2/**", oauthCors);
        return source;
    }

    @Bean
    public AuthenticationManager authenticationManager(
            UserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return new ProviderManager(provider);
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
