package com.prismchat.service;

import com.prismchat.dto.ApiDtos;
import com.prismchat.model.ChatMessage;
import com.prismchat.model.ChatSession;
import com.prismchat.model.User;
import com.prismchat.repository.ChatMessageRepository;
import com.prismchat.repository.ChatSessionRepository;
import com.prismchat.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatSessionRepository sessionRepository;
    private final ChatMessageRepository messageRepository;
    private final UserRepository userRepository;
    private final LlmService llmService;
    private final RateLimiterService rateLimiterService;

    private static final int DAILY_MESSAGE_LIMIT = 5;
    private static final int DAILY_NETWORK_LIMIT = 5;
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    public List<ChatSession> getUserSessions(String userId) {
        return sessionRepository.findByUserIdOrderByUpdatedAtDesc(userId);
    }

    public ChatSession createSession(String userId, ApiDtos.CreateSessionRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        String defaultCat = user.getPreferences() != null ? user.getPreferences().getDefaultCategory() : "Learning";
        String category = StringUtils.hasText(req.category()) ? req.category() : defaultCat;
        String title = StringUtils.hasText(req.title()) ? req.title().trim() : "New Conversation";

        ChatSession session = ChatSession.builder()
                .userId(userId)
                .title(title)
                .category(category)
                .build();
        return sessionRepository.save(session);
    }

    public ChatSession updateSessionTitle(String userId, String sessionId, String title) {
        ChatSession session = sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found."));
        session.setTitle(title.trim());
        return sessionRepository.save(session);
    }

    public void deleteSession(String userId, String sessionId) {
        ChatSession session = sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found."));
        messageRepository.deleteBySessionId(session.getId());
        sessionRepository.delete(session);
    }

    public List<ChatMessage> getSessionMessages(String userId, String sessionId) {
        sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found."));
        return messageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId);
    }

    public Map<String, Object> sendMessage(String userId, String sessionId, ApiDtos.SendMessageRequest req, String clientIp) {
        if (!rateLimiterService.allowRequest(userId)) {
            throw new IllegalStateException("Rate limit exceeded. Please wait a moment before sending another message.");
        }

        Instant startOfToday = LocalDate.now(IST).atStartOfDay(IST).toInstant();
        long usedToday = messageRepository.countByUserIdAndRoleAndCreatedAtAfter(
                userId, ChatMessage.MessageRole.assistant, startOfToday);
        if (usedToday >= DAILY_MESSAGE_LIMIT) {
            throw new IllegalStateException("Rate limit exceeded: you can send " + DAILY_MESSAGE_LIMIT + " messages per day. Please try again tomorrow.");
        }
        if (StringUtils.hasText(clientIp)) {
            long usedByNetwork = messageRepository.countByClientIpAndRoleAndCreatedAtAfter(
                    clientIp, ChatMessage.MessageRole.assistant, startOfToday);
            if (usedByNetwork >= DAILY_NETWORK_LIMIT) {
                throw new IllegalStateException("Rate limit exceeded: this network has used its " + DAILY_NETWORK_LIMIT + " messages for today. Please try again tomorrow.");
            }
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
        ChatSession session = sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found."));

        List<ChatMessage> history = messageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId);
        String activeCategory = StringUtils.hasText(req.category()) ? req.category() : session.getCategory();

        ChatMessage userMessage = messageRepository.save(ChatMessage.builder()
                .sessionId(sessionId)
                .userId(userId)
                .role(ChatMessage.MessageRole.user)
                .content(req.content().trim())
                .category(activeCategory)
                .clientIp(clientIp)
                .build());

        LlmService.GenerationResult result = llmService.generateReply(
                history,
                req.content().trim(),
                activeCategory,
                user.getPreferences()
        );

        ChatMessage assistantMessage = messageRepository.save(ChatMessage.builder()
                .sessionId(sessionId)
                .userId(userId)
                .role(ChatMessage.MessageRole.assistant)
                .content(result.content())
                .category(activeCategory)
                .clientIp(clientIp)
                .latencyMs(result.latencyMs())
                .cached(result.cached())
                .build());

        if ("New Conversation".equals(session.getTitle())) {
            String trimmed = req.content().trim();
            session.setTitle(trimmed.length() > 48 ? trimmed.substring(0, 48) + "..." : trimmed);
        }
        session.setCategory(activeCategory);
        session.setMessageCount(history.size() + 2);
        sessionRepository.save(session);

        user.setLastActiveAt(Instant.now());
        userRepository.save(user);

        return Map.of(
                "session", session,
                "userMessage", userMessage,
                "assistantMessage", assistantMessage
        );
    }

    /** Picks the caller's real address: Cloudflare header first, then X-Forwarded-For, then the socket address. */
    public static String resolveClientIp(String cfConnectingIp, String forwardedFor, String remoteAddr) {
        if (StringUtils.hasText(cfConnectingIp)) {
            return cfConnectingIp.trim();
        }
        if (StringUtils.hasText(forwardedFor)) {
            return forwardedFor.split(",")[0].trim();
        }
        return remoteAddr;
    }

    public ChatMessage submitFeedback(String userId, String messageId, ApiDtos.FeedbackRequest req) {
        ChatMessage message = messageRepository.findByIdAndUserId(messageId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Message not found."));
        message.setRating(req.rating());
        message.setFeedbackComment(req.comment() != null ? req.comment().trim() : null);
        return messageRepository.save(message);
    }
}
