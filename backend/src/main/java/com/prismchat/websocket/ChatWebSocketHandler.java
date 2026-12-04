package com.prismchat.websocket;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.prismchat.dto.ApiDtos;
import com.prismchat.security.JwtTokenProvider;
import com.prismchat.service.ChatService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Component
@RequiredArgsConstructor
public class ChatWebSocketHandler extends TextWebSocketHandler {

    private final JwtTokenProvider jwtTokenProvider;
    private final ChatService chatService;
    private final ObjectMapper objectMapper;

    private final Map<String, String> sessionUsers = new ConcurrentHashMap<>();

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        JsonNode payload = objectMapper.readTree(message.getPayload());
        String type = payload.path("type").asText();

        if ("auth".equals(type)) {
            String token = payload.path("token").asText();
            if (jwtTokenProvider.validateToken(token)) {
                Claims claims = jwtTokenProvider.parseToken(token);
                sessionUsers.put(session.getId(), claims.getSubject());
                sendJson(session, Map.of("type", "auth:ok", "userId", claims.getSubject()));
            } else {
                sendJson(session, Map.of("type", "error", "message", "Invalid or expired JWT token"));
                session.close(CloseStatus.POLICY_VIOLATION);
            }
            return;
        }

        String userId = sessionUsers.get(session.getId());
        if (userId == null) {
            sendJson(session, Map.of("type", "error", "message", "Authenticate WebSocket connection first."));
            return;
        }

        if ("chat:send".equals(type)) {
            String chatSessionId = payload.path("sessionId").asText();
            String content = payload.path("content").asText();
            String category = payload.path("category").asText("Learning");

            sendJson(session, Map.of("type", "chat:typing", "sessionId", chatSessionId, "typing", true));
            String remoteAddr = session.getRemoteAddress() != null && session.getRemoteAddress().getAddress() != null
                    ? session.getRemoteAddress().getAddress().getHostAddress()
                    : null;
            String clientIp = ChatService.resolveClientIp(
                    session.getHandshakeHeaders().getFirst("CF-Connecting-IP"),
                    session.getHandshakeHeaders().getFirst("X-Forwarded-For"),
                    remoteAddr);
            try {
                Map<String, Object> result = chatService.sendMessage(
                        userId,
                        chatSessionId,
                        new ApiDtos.SendMessageRequest(content, category),
                        clientIp
                );
                sendJson(session, Map.of(
                        "type", "chat:complete",
                        "sessionId", chatSessionId,
                        "session", result.get("session"),
                        "userMessage", result.get("userMessage"),
                        "assistantMessage", result.get("assistantMessage")
                ));
            } catch (Exception ex) {
                sendJson(session, Map.of(
                        "type", "chat:error",
                        "sessionId", chatSessionId,
                        "message", ex.getMessage() != null ? ex.getMessage() : "Failed to generate reply"
                ));
            } finally {
                sendJson(session, Map.of("type", "chat:typing", "sessionId", chatSessionId, "typing", false));
            }
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessionUsers.remove(session.getId());
    }

    private void sendJson(WebSocketSession session, Object data) throws IOException {
        if (session.isOpen()) {
            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(data)));
        }
    }
}
