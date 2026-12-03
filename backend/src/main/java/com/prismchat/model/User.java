package com.prismchat.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "users")
public class User {

    @Id
    private String id;

    private String name;

    @Indexed(unique = true)
    private String email;

    private String passwordHash;

    @Builder.Default
    private Role role = Role.USER;

    @Builder.Default
    private UserPreferences preferences = new UserPreferences();

    @CreatedDate
    private Instant createdAt;

    private Instant lastActiveAt;

    public enum Role {
        USER, ADMIN
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserPreferences {
        @Builder.Default
        private String chatbotName = "Prism";
        @Builder.Default
        private String themeMode = "light";
        @Builder.Default
        private String defaultCategory = "Learning";
        @Builder.Default
        private String language = "English";
        @Builder.Default
        private String customInstructions = "";
    }
}
