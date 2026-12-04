package com.prismchat.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "chat_messages")
@CompoundIndex(name = "session_created_idx", def = "{'sessionId': 1, 'createdAt': 1}")
public class ChatMessage {

    @Id
    private String id;

    @Indexed
    private String sessionId;

    @Indexed
    private String userId;

    private MessageRole role;

    private String content;

    private String category;

    @Indexed
    private String clientIp;

    private long latencyMs;

    private boolean cached;

    /**
     * 1 = positive (thumbs up), -1 = negative (thumbs down), null = unrated
     */
    private Integer rating;

    private String feedbackComment;

    @CreatedDate
    private Instant createdAt;

    public enum MessageRole {
        user, assistant
    }
}
