package com.sd.e_com.service;

import com.sd.e_com.model.Users;
import com.sd.e_com.reposatory.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class OAuth2Service {

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public Users saveGoogleUser(OidcUser oidcUser) {

        String googleId = oidcUser.getSubject();
        String email = oidcUser.getEmail();

        Users user = userRepo.findByGoogleId(googleId)
                .orElse(null);

        if (user == null) {

            user = new Users();

            user.setUsername("google_" + UUID.randomUUID());

            user.setEmail(email);
            user.setGoogleId(googleId);
            user.setProvider("GOOGLE");
            user.setRole("CUSTOMER");

            user.setPassword(
                    passwordEncoder.encode(UUID.randomUUID().toString())
            );

            user = userRepo.save(user);
        }

        return user;
    }
}