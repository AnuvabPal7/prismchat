package com.prismchat.controller;

import com.prismchat.dto.ApiDtos;
import com.prismchat.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("status", "ok", "runtime", "spring-boot"));
    }

    @GetMapping("/auth/status")
    public ResponseEntity<ApiDtos.AuthStatusResponse> status() {
        return ResponseEntity.ok(authService.getStatus());
    }

    @PostMapping("/auth/register")
    public ResponseEntity<ApiDtos.AuthResponse> register(@Valid @RequestBody ApiDtos.RegisterRequest request) {
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/auth/login")
    public ResponseEntity<ApiDtos.AuthResponse> login(@Valid @RequestBody ApiDtos.LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/auth/me")
    public ResponseEntity<ApiDtos.UserDto> me(Authentication authentication) {
        return ResponseEntity.ok(authService.getUserProfile(authentication.getName()));
    }

    @PutMapping("/user/preferences")
    public ResponseEntity<ApiDtos.UserDto> updatePreferences(
            Authentication authentication,
            @Valid @RequestBody ApiDtos.PreferencesRequest request
    ) {
        return ResponseEntity.ok(authService.updatePreferences(authentication.getName(), request));
    }
}
