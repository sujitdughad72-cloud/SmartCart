package com.sd.e_com.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.*;

@Service
public class JwtService {

    private final SecretKey secretKey;

    public JwtService() {
        secretKey = Jwts.SIG.HS256.key().build();
    }

    public SecretKey getKey() {
        return secretKey;
    }

    public String generateToken(String username)
    {

        Map<String, Object> claims = new HashMap<>();

        return Jwts.builder()
                .claims(claims)
                .subject(username)
                .issuedAt(new Date(System.currentTimeMillis()))
                .expiration(new Date(System.currentTimeMillis() + 1000 * 60 * 15))
                .signWith(getKey(), Jwts.SIG.HS256)
                .compact();
    }
    public String extractUserName(String token) {

        Claims claims = Jwts.parser()
                .verifyWith(getKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();

        if (claims.getExpiration() == null
                || claims.getSubject() == null
                || claims.getSubject().isBlank()) {

            throw new JwtException("Invalid token claims");
        }

        return claims.getSubject();
    }
}