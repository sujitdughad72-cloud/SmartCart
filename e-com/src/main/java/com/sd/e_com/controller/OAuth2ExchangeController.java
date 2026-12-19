package com.sd.e_com.controller;

import com.sd.e_com.service.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
public class OAuth2ExchangeController {

    private static final String PENDING_GOOGLE_USERNAME = "pendingGoogleUsername";
    private static final String PENDING_GOOGLE_CREATED_AT = "pendingGoogleCreatedAt";
    private static final long EXCHANGE_TTL_MILLIS = 5 * 60 * 1000;

    private final JwtService jwtService;

    public OAuth2ExchangeController(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @GetMapping("/oauth2/csrf")
    public Map<String, String> csrf(CsrfToken csrfToken) {
        return Map.of(
                "token", csrfToken.getToken(),
                "headerName", csrfToken.getHeaderName()
        );
    }

    @PostMapping("/oauth2/exchange")
    public ResponseEntity<String> exchange(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Google login exchange is missing");
        }

        String username;
        Long createdAt;
        try {
            synchronized (session) {
                Object savedUsername = session.getAttribute(PENDING_GOOGLE_USERNAME);
                Object timestamp = session.getAttribute(PENDING_GOOGLE_CREATED_AT);
                username = savedUsername instanceof String ? (String) savedUsername : null;
                createdAt = timestamp instanceof Number ? ((Number) timestamp).longValue() : null;
                session.removeAttribute(PENDING_GOOGLE_USERNAME);
                session.removeAttribute(PENDING_GOOGLE_CREATED_AT);
                session.invalidate();
            }
        } catch (IllegalStateException alreadyConsumed) {
            return exchangeRejected();
        }

        long now = Instant.now().toEpochMilli();
        if (username == null || createdAt == null
                || createdAt > now || now - createdAt > EXCHANGE_TTL_MILLIS) {
            return exchangeRejected();
        }

        return ResponseEntity.ok(jwtService.generateToken(username));
    }

    private ResponseEntity<String> exchangeRejected() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body("Google login exchange is invalid or expired");
    }
}
