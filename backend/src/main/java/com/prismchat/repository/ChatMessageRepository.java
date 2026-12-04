package com.prismchat.repository;

import com.prismchat.model.ChatMessage;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends MongoRepository<ChatMessage, String> {
    List<ChatMessage> findBySessionIdOrderByCreatedAtAsc(String sessionId);
    Optional<ChatMessage> findByIdAndUserId(String id, String userId);
    long countByUserId(String userId);
    long countByUserIdAndRoleAndCreatedAtAfter(String userId, ChatMessage.MessageRole role, Instant after);
    long countByClientIpAndRoleAndCreatedAtAfter(String clientIp, ChatMessage.MessageRole role, Instant after);
    long countByRole(ChatMessage.MessageRole role);
    long countByRating(Integer rating);
    List<ChatMessage> findTop50ByRatingIsNotNullOrderByCreatedAtDesc();
    void deleteBySessionId(String sessionId);
}
