package com.arcadia.usuarios.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.*;

class CognitoTokenAuthenticatorTest {
    private Jwt jwt(String use, String client) {
        return Jwt.withTokenValue("test").header("alg", "RS256")
                .subject("user-subject").issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(300))
                .claim("token_use", use).claim("client_id", client).build();
    }
    @Test void acceptsCorrectAccessTokenClaims() {
        assertFalse(CognitoTokenAuthenticator.clientValidator("client").validate(jwt("access", "client")).hasErrors());
    }
    @Test void rejectsWrongClient() {
        assertTrue(CognitoTokenAuthenticator.clientValidator("client").validate(jwt("access", "other")).hasErrors());
    }
    @Test void rejectsIdToken() {
        assertTrue(CognitoTokenAuthenticator.clientValidator("client").validate(jwt("id", "client")).hasErrors());
    }
}
