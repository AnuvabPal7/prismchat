package com.prismchat.controller;

import com.prismchat.dto.ApiDtos;
import com.prismchat.model.ChatMessage;
import com.prismchat.model.ChatSession;
import com.prismchat.service.ChatService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chats")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @GetMapping("/sessions")
    public ResponseEntity<List<ChatSession>> listSessions(Authentication authentication) {
        return ResponseEntity.ok(chatService.getUserSessions(authentication.getName()));
    }

    @PostMapping("/sessions")
    public ResponseEntity<ChatSession> createSession(
            Authentication authentication,
            @Valid @RequestBody(required = false) ApiDtos.CreateSessionRequest request
    ) {
        ApiDtos.CreateSessionRequest safeReq = request != null
                ? request
                : new ApiDtos.CreateSessionRequest("New Conversation", null);
        return ResponseEntity.ok(chatService.createSession(authentication.getName(), safeReq));
    }

    @PatchMapping("/sessions/{sessionId}")
    public ResponseEntity<ChatSession> updateSession(
            Authentication authentication,
            @PathVariable String sessionId,
            @Valid @RequestBody ApiDtos.UpdateSessionRequest request
    ) {
        return ResponseEntity.ok(chatService.updateSessionTitle(authentication.getName(), sessionId, request.title()));
    }

    @DeleteMapping("/sessions/{sessionId}")
    public ResponseEntity<Void> deleteSession(
            Authentication authentication,
            @PathVariable String sessionId
    ) {
        chatService.deleteSession(authentication.getName(), sessionId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/sessions/{sessionId}/messages")
    public ResponseEntity<List<ChatMessage>> getMessages(
            Authentication authentication,
            @PathVariable String sessionId
    ) {
        return ResponseEntity.ok(chatService.getSessionMessages(authentication.getName(), sessionId));
    }

    @PostMapping("/sessions/{sessionId}/messages")
    public ResponseEntity<Map<String, Object>> sendMessage(
            Authentication authentication,
            @PathVariable String sessionId,
            @Valid @RequestBody ApiDtos.SendMessageRequest request,
            HttpServletRequest httpRequest
    ) {
        String clientIp = ChatService.resolveClientIp(
                httpRequest.getHeader("CF-Connecting-IP"),
                httpRequest.getHeader("X-Forwarded-For"),
                httpRequest.getRemoteAddr());
        return ResponseEntity.ok(chatService.sendMessage(authentication.getName(), sessionId, request, clientIp));
    }

    @PostMapping("/messages/{messageId}/feedback")
    public ResponseEntity<ChatMessage> submitFeedback(
            Authentication authentication,
            @PathVariable String messageId,
            @Valid @RequestBody ApiDtos.FeedbackRequest request
    ) {
        return ResponseEntity.ok(chatService.submitFeedback(authentication.getName(), messageId, request));
    }
}
