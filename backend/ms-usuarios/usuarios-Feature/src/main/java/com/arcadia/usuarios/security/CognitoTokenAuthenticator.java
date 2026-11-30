package com.arcadia.usuarios.security;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jwt.SignedJWT;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.stereotype.Component;
import java.text.ParseException;
import java.util.List;

@Component
public class CognitoTokenAuthenticator {
    private final NimbusJwtDecoder decoder;

    public CognitoTokenAuthenticator(
            @Value("${arcadia.cognito.issuer:}") String issuer,
            @Value("${arcadia.cognito.client-id:}") String clientId) {
        if (issuer.isBlank() || clientId.isBlank()) {
            decoder = null;
            return;
        }
        decoder = NimbusJwtDecoder.withJwkSetUri(issuer + "/.well-known/jwks.json")
                .jwsAlgorithm(SignatureAlgorithm.RS256).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(issuer), clientValidator(clientId)));
    }

    static OAuth2TokenValidator<Jwt> clientValidator(String clientId) {
        return jwt -> {
            if ("access".equals(jwt.getClaimAsString("token_use"))
                    && clientId.equals(jwt.getClaimAsString("client_id"))
                    && jwt.getExpiresAt() != null
                    && jwt.getSubject() != null && !jwt.getSubject().isBlank()) {
                return OAuth2TokenValidatorResult.success();
            }
            return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Invalid Cognito access token", null));
        };
    }

    // Header inspection only selects the validation path. It never authenticates.
    public boolean isCandidate(String token) {
        try { return JWSAlgorithm.RS256.equals(SignedJWT.parse(token).getHeader().getAlgorithm()); }
        catch (ParseException | IllegalArgumentException e) { return false; }
    }

    public UsernamePasswordAuthenticationToken authenticate(String token) {
        if (decoder == null) return null;
        try {
            Jwt jwt = decoder.decode(token);
            List<String> groups = jwt.getClaimAsStringList("cognito:groups");
            String role = groups != null && groups.contains("ADMIN") ? "ROLE_ADMIN" : "ROLE_CLIENTE";
            return new UsernamePasswordAuthenticationToken(jwt.getSubject(), null,
                    List.of(new SimpleGrantedAuthority(role)));
        } catch (JwtException | IllegalArgumentException e) {
            return null;
        }
    }
}
