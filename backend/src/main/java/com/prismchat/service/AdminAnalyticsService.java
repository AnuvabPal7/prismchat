package com.prismchat.service;

import com.prismchat.dto.ApiDtos;
import com.prismchat.model.ChatMessage;
import com.prismchat.model.User;
import com.prismchat.repository.ChatMessageRepository;
import com.prismchat.repository.ChatSessionRepository;
import com.prismchat.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminAnalyticsService {

    private final UserRepository userRepository;
    private final ChatSessionRepository sessionRepository;
    private final ChatMessageRepository messageRepository;

    public ApiDtos.AnalyticsResponse getAnalytics() {
        List<User> users = userRepository.findAll();
        List<ChatMessage> allMessages = messageRepository.findAll();

        long totalUsers = users.size();
        long activeUsers24h = userRepository.countByLastActiveAtAfter(Instant.now().minus(24, ChronoUnit.HOURS));
        long totalSessions = sessionRepository.count();
        long totalMessages = allMessages.size();

        List<ChatMessage> aiMessages = allMessages.stream()
                .filter(m -> m.getRole() == ChatMessage.MessageRole.assistant)
                .toList();

        long aiResponsesCount = aiMessages.size();
        double avgLatencyMs = aiMessages.stream()
                .mapToLong(ChatMessage::getLatencyMs)
                .average()
                .orElse(0.0);

        long cachedCount = aiMessages.stream().filter(ChatMessage::isCached).count();
        double cacheHitRate = aiResponsesCount > 0 ? (cachedCount * 100.0) / aiResponsesCount : 0.0;

        long positiveRatings = messageRepository.countByRating(1);
        long negativeRatings = messageRepository.countByRating(-1);

        Map<String, Long> categoryBreakdown = new HashMap<>();
        for (ChatMessage msg : allMessages) {
            if (msg.getRole() == ChatMessage.MessageRole.user) {
                String cat = msg.getCategory() != null ? msg.getCategory() : "Learning";
                categoryBreakdown.merge(cat, 1L, Long::sum);
            }
        }

        Map<String, String> userNames = new HashMap<>();
        List<ApiDtos.UserActivityRow> userActivity = users.stream().map(u -> {
            userNames.put(u.getId(), u.getName());
            return new ApiDtos.UserActivityRow(
                    u.getId(),
                    u.getName(),
                    u.getEmail(),
                    u.getRole().name(),
                    sessionRepository.countByUserId(u.getId()),
                    messageRepository.countByUserId(u.getId()),
                    u.getLastActiveAt()
            );
        }).toList();

        List<ApiDtos.FeedbackEntryDto> recentFeedback = messageRepository
                .findTop50ByRatingIsNotNullOrderByCreatedAtDesc()
                .stream()
                .map(m -> new ApiDtos.FeedbackEntryDto(
                        m.getId(),
                        m.getSessionId(),
                        userNames.getOrDefault(m.getUserId(), "User"),
                        m.getCategory(),
                        m.getRating(),
                        m.getFeedbackComment(),
                        m.getContent().length() > 140 ? m.getContent().substring(0, 140) + "..." : m.getContent(),
                        m.getCreatedAt()
                ))
                .toList();

        return new ApiDtos.AnalyticsResponse(
                totalUsers,
                activeUsers24h,
                totalSessions,
                totalMessages,
                aiResponsesCount,
                Math.round(avgLatencyMs * 10.0) / 10.0,
                Math.round(cacheHitRate * 10.0) / 10.0,
                positiveRatings,
                negativeRatings,
                categoryBreakdown,
                userActivity,
                recentFeedback
        );
    }
}
