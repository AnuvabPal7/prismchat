package com.prismchat.dto;

import com.prismchat.model.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class ApiDtos {

    private ApiDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 80) String name,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 128) String password,
            boolean claimAdmin,
            String adminPasscode
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record UserDto(
            String id,
            String name,
            String email,
            String role,
            User.UserPreferences preferences,
            Instant createdAt
    ) {}

    public record AuthResponse(
            String token,
            UserDto user
    ) {}

    public record AuthStatusResponse(
            boolean adminClaimed,
            boolean passcodeConfigured
    ) {}

    public record PreferencesRequest(
            @NotBlank @Size(min = 1, max = 40) String chatbotName,
            @NotBlank String themeMode,
            @NotBlank String defaultCategory,
            @NotBlank String language,
            @Size(max = 1000) String customInstructions
    ) {}

    public record CreateSessionRequest(
            @Size(max = 120) String title,
            String category
    ) {}

    public record UpdateSessionRequest(
            @NotBlank @Size(min = 1, max = 120) String title
    ) {}

    public record SendMessageRequest(
            @NotBlank @Size(max = 8000) String content,
            String category
    ) {}

    public record FeedbackRequest(
            @Min(-1) @Max(1) Integer rating,
            @Size(max = 500) String comment
    ) {}

    public record UserActivityRow(
            String id,
            String name,
            String email,
            String role,
            long sessionCount,
            long messageCount,
            Instant lastActiveAt
    ) {}

    public record FeedbackEntryDto(
            String messageId,
            String sessionId,
            String userName,
            String category,
            Integer rating,
            String feedbackComment,
            String contentPreview,
            Instant createdAt
    ) {}

    public record AnalyticsResponse(
            long totalUsers,
            long activeUsers24h,
            long totalSessions,
            long totalMessages,
            long aiResponsesCount,
            double avgLatencyMs,
            double cacheHitRate,
            long positiveRatings,
            long negativeRatings,
            Map<String, Long> categoryBreakdown,
            List<UserActivityRow> userActivity,
            List<FeedbackEntryDto> recentFeedback
    ) {}
}
