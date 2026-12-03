package com.prismchat.service;

import com.prismchat.dto.ApiDtos;
import com.prismchat.model.User;
import com.prismchat.repository.UserRepository;
import com.prismchat.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    @Value("${app.admin.passcode:}")
    private String configuredAdminPasscode;

    public ApiDtos.AuthStatusResponse getStatus() {
        boolean adminClaimed = userRepository.existsByRole(User.Role.ADMIN);
        boolean passcodeConfigured = StringUtils.hasText(configuredAdminPasscode);
        return new ApiDtos.AuthStatusResponse(adminClaimed, passcodeConfigured);
    }

    public ApiDtos.AuthResponse register(ApiDtos.RegisterRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        boolean adminExists = userRepository.existsByRole(User.Role.ADMIN);
        User.Role assignedRole = User.Role.USER;

        if (req.claimAdmin()) {
            if (StringUtils.hasText(configuredAdminPasscode)) {
                if (!configuredAdminPasscode.equals(req.adminPasscode())) {
                    throw new SecurityException("Invalid administrator passcode.");
                }
                assignedRole = User.Role.ADMIN;
            } else if (!adminExists) {
                assignedRole = User.Role.ADMIN;
            } else {
                throw new SecurityException("Workspace administrator has already been claimed.");
            }
        } else if (!adminExists) {
            assignedRole = User.Role.ADMIN;
        }

        User user = User.builder()
                .name(req.name().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(req.password()))
                .role(assignedRole)
                .preferences(new User.UserPreferences())
                .lastActiveAt(Instant.now())
                .build();

        User saved = userRepository.save(user);
        String token = jwtTokenProvider.generateToken(saved.getId(), saved.getEmail(), saved.getRole().name());
        return new ApiDtos.AuthResponse(token, toDto(saved));
    }

    public ApiDtos.AuthResponse login(ApiDtos.LoginRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new SecurityException("Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new SecurityException("Invalid email or password.");
        }

        user.setLastActiveAt(Instant.now());
        userRepository.save(user);

        String token = jwtTokenProvider.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return new ApiDtos.AuthResponse(token, toDto(user));
    }

    public ApiDtos.UserDto getUserProfile(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
        return toDto(user);
    }

    public ApiDtos.UserDto updatePreferences(String userId, ApiDtos.PreferencesRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        User.UserPreferences prefs = user.getPreferences() != null ? user.getPreferences() : new User.UserPreferences();
        prefs.setChatbotName(req.chatbotName().trim());
        prefs.setThemeMode("dark".equalsIgnoreCase(req.themeMode()) ? "dark" : "light");
        prefs.setDefaultCategory(req.defaultCategory());
        prefs.setLanguage(req.language());
        prefs.setCustomInstructions(req.customInstructions() != null ? req.customInstructions().trim() : "");

        user.setPreferences(prefs);
        user.setLastActiveAt(Instant.now());
        return toDto(userRepository.save(user));
    }

    public ApiDtos.UserDto toDto(User user) {
        return new ApiDtos.UserDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name(),
                user.getPreferences(),
                user.getCreatedAt()
        );
    }
}
