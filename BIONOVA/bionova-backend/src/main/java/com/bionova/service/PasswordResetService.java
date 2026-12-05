package com.bionova.service;

import com.bionova.entity.Employee;
import com.bionova.entity.PasswordResetToken;
import com.bionova.repository.EmployeeRepository;
import com.bionova.repository.PasswordResetTokenRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.logging.Logger;

@Service
public class PasswordResetService {

    private static final Logger log = Logger.getLogger(PasswordResetService.class.getName());

    private final EmployeeRepository employeeRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.base-url:https://bionova-sable.vercel.app}")
    private String baseUrl;

    @Value("${app.server-base-url:http://localhost:8080}")
    private String serverBaseUrl;

    @Value("${app.mobile-base-url:bionova://reset-password}")
    private String mobileBaseUrl;

    @Value("${app.mobile-app-link-url:https://bionova-rjii.onrender.com/reset-password}")
    private String mobileAppLinkUrl;

    @Value("${app.mail.async:true}")
    private boolean asyncMail;

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;

    public PasswordResetService(EmployeeRepository employeeRepository,
                                PasswordResetTokenRepository tokenRepository,
                                EmailService emailService,
                                PasswordEncoder passwordEncoder) {
        this.employeeRepository = employeeRepository;
        this.tokenRepository = tokenRepository;
        this.emailService = emailService;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Legacy method for backward compatibility
     */
    @Transactional
    public String sendResetLink(String email) {
        return sendResetLink(email, null, null, null, null, null, null);
    }

    @Transactional
    public String sendResetLink(String email, String source, String client, String platform,
                                String redirectUrl, String userAgent, String clientTypeHeader) {
        return sendResetLink(email, source, client, platform, redirectUrl, userAgent, clientTypeHeader, null, null);
    }

    /**
     * Step 1 — User enters email → generate token → send reset link (App vs Web)
     */
    @Transactional
    public String sendResetLink(String email, String source, String client, String platform,
                                String redirectUrl, String userAgent, String clientTypeHeader,
                                String originHeader, String refererHeader) {
        String cleanEmail = email != null ? email.trim() : "";
        if (cleanEmail.isEmpty()) {
            return "INVALID_EMAIL";
        }

        Employee employee = employeeRepository.findByEmailIgnoreCase(cleanEmail).orElse(null);

        if (employee == null) {
            return "INVALID_EMAIL";
        }

        // Verify mail transport is configured & reachable before saving/returning
        emailService.verifyResetMailTransportReady();

        String targetEmail = employee.getEmail() != null ? employee.getEmail().trim() : cleanEmail;

        // Single-statement delete avoids extra SELECT + per-row DELETE roundtrips
        tokenRepository.deleteByEmailIgnoreCase(targetEmail);

        // Generate a secure random token
        String token = UUID.randomUUID().toString();

        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setToken(token);
        resetToken.setEmail(targetEmail);
        resetToken.setExpiresAt(LocalDateTime.now().plusMinutes(30));
        resetToken.setUsed(false);
        tokenRepository.saveAndFlush(resetToken);

        boolean isApp = isAppRequest(source, client, platform, userAgent, clientTypeHeader);
        String resolvedWebBase = resolveWebBaseUrl(redirectUrl, originHeader, refererHeader);
        String resetLink = buildResetLink(token, isApp, redirectUrl, resolvedWebBase);

        log.info("Generating password reset link for email=" + targetEmail + " (isApp=" + isApp + "): " + resetLink);

        sendEmail(targetEmail, employee.getFirstName(), resetLink, isApp, token, resolvedWebBase);

        return "Password reset link has been sent to your email.";
    }

    public boolean isAppRequest(String source, String client, String platform, String userAgent, String clientTypeHeader) {
        if ("app".equalsIgnoreCase(source) || "mobile".equalsIgnoreCase(source) ||
            "app".equalsIgnoreCase(client) || "mobile".equalsIgnoreCase(client)) {
            return true;
        }
        if ("android".equalsIgnoreCase(platform) || "ios".equalsIgnoreCase(platform) ||
            "mobile".equalsIgnoreCase(platform) || "app".equalsIgnoreCase(platform)) {
            return true;
        }
        if ("app".equalsIgnoreCase(clientTypeHeader) || "mobile".equalsIgnoreCase(clientTypeHeader)) {
            return true;
        }
        if (userAgent != null) {
            String uaLower = userAgent.toLowerCase();
            if (uaLower.contains("dart") || uaLower.contains("flutter") || uaLower.contains("cbg_app") ||
                uaLower.contains("okhttp")) {
                return true;
            }
        }
        return false;
    }

    private String formatWebResetUrl(String base, String token) {
        String trimmed = (base != null && !base.trim().isEmpty()) ? base.trim() : "https://bionova-sable.vercel.app";
        if (!trimmed.contains("?")) {
            while (trimmed.endsWith("/")) {
                trimmed = trimmed.substring(0, trimmed.length() - 1);
            }
        }
        if (!trimmed.contains("/reset-password")) {
            trimmed = trimmed + "/reset-password";
        }
        String separator = trimmed.contains("?") ? "&" : "?";
        return trimmed + separator + "token=" + token;
    }

    /**
     * Checks whether a redirect URL / Origin belongs to a permitted web frontend (localhost, Vercel, or configured origin).
     */
    public boolean isAllowedWebOriginOrUrl(String rawUrl) {
        if (rawUrl == null) {
            return false;
        }
        String trimmed = rawUrl.trim();
        if (trimmed.isEmpty() || "null".equalsIgnoreCase(trimmed)) {
            return false;
        }
        try {
            URI uri = URI.create(trimmed);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (scheme == null || host == null) {
                return false;
            }
            if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
                return false;
            }
            String hostLower = host.toLowerCase();
            if ("localhost".equals(hostLower) || "127.0.0.1".equals(hostLower) || "[::1]".equals(hostLower)) {
                // Avoid resolving to backend API host/port (e.g. Swagger UI on serverBaseUrl)
                return !matchesServerBaseAuthority(uri);
            }
            if (hostLower.endsWith(".vercel.app")) {
                return true;
            }
            if (matchesUriHost(baseUrl, hostLower)) {
                return true;
            }
            if (allowedOrigins != null) {
                for (String origin : allowedOrigins.split(",")) {
                    String candidate = origin.trim();
                    if (!candidate.isEmpty() && !candidate.contains("*") && matchesUriHost(candidate, hostLower)) {
                        return true;
                    }
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean matchesServerBaseAuthority(URI candidateUri) {
        try {
            if (serverBaseUrl == null || serverBaseUrl.trim().isEmpty()) {
                return false;
            }
            URI serverUri = URI.create(serverBaseUrl.trim());
            if (serverUri.getHost() == null || candidateUri.getHost() == null) {
                return false;
            }
            return serverUri.getHost().equalsIgnoreCase(candidateUri.getHost())
                    && serverUri.getPort() == candidateUri.getPort();
        } catch (Exception e) {
            return false;
        }
    }

    private boolean matchesUriHost(String urlString, String expectedHostLower) {
        try {
            if (urlString == null || urlString.trim().isEmpty()) {
                return false;
            }
            URI uri = URI.create(urlString.trim());
            return uri.getHost() != null && uri.getHost().equalsIgnoreCase(expectedHostLower);
        } catch (Exception e) {
            return false;
        }
    }

    private String extractOrigin(String rawUrl) {
        try {
            URI uri = URI.create(rawUrl.trim());
            int port = uri.getPort();
            return uri.getScheme().toLowerCase() + "://" + uri.getHost() + (port != -1 ? ":" + port : "");
        } catch (Exception e) {
            return null;
        }
    }

    private String resolveWebBaseUrl(String customRedirectUrl, String originHeader, String refererHeader) {
        if (customRedirectUrl != null && isHttpUrl(customRedirectUrl) && isAllowedWebOriginOrUrl(customRedirectUrl)) {
            return customRedirectUrl.trim();
        }
        if (originHeader != null && isAllowedWebOriginOrUrl(originHeader)) {
            String origin = extractOrigin(originHeader);
            if (origin != null) {
                return origin;
            }
        }
        if (refererHeader != null && isAllowedWebOriginOrUrl(refererHeader)) {
            String origin = extractOrigin(refererHeader);
            if (origin != null) {
                return origin;
            }
        }
        return (baseUrl != null && !baseUrl.trim().isEmpty()) ? baseUrl.trim() : "https://bionova-sable.vercel.app";
    }

    private boolean isHttpUrl(String url) {
        String lower = url.trim().toLowerCase();
        return lower.startsWith("http://") || lower.startsWith("https://");
    }

    private String buildResetLink(String token, boolean isApp, String customRedirectUrl, String resolvedWebBase) {
        // Preserve custom non-HTTP deep-link schemes (e.g. bionova://reset-password)
        if (customRedirectUrl != null && !customRedirectUrl.trim().isEmpty() && !isHttpUrl(customRedirectUrl)) {
            String trimmed = customRedirectUrl.trim();
            String separator = trimmed.contains("?") ? "&" : "?";
            return trimmed + separator + "token=" + token;
        }
        if (isApp) {
            // For app requests, use HTTP/HTTPS smart bridge link so Gmail/Outlook email clients render it as a clickable button
            String targetBridge = serverBaseUrl.trim() + "/api/auth/open-reset";
            String separator = targetBridge.contains("?") ? "&" : "?";
            String encodedWebBase = URLEncoder.encode(resolvedWebBase, StandardCharsets.UTF_8);
            return targetBridge + separator + "token=" + token + "&webBase=" + encodedWebBase;
        } else {
            // For web requests, use the originating frontend URL (local / sable / sandbox)
            return formatWebResetUrl(resolvedWebBase, token);
        }
    }

    private void sendEmail(String toEmail, String firstName, String resetLink, boolean isApp, String token, String resolvedWebBase) {
        String name = (firstName != null && !firstName.isEmpty()) ? firstName : "User";
        String subject = "BIONOVA – Password Reset Request";
        String webResetLink = formatWebResetUrl(resolvedWebBase, token);

        String htmlContent = "<!DOCTYPE html>" +
                "<html><head><meta charset='utf-8'/></head>" +
                "<body style='font-family: Arial, sans-serif; background-color: #f4f6f9; padding: 20px;'>" +
                "<div style='max-width: 500px; margin: 0 auto; background: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1);'>" +
                "<h2 style='color: #2563EB; margin-top: 0;'>BIONOVA</h2>" +
                "<p>Hello <strong>" + name + "</strong>,</p>" +
                "<p>You requested to reset your BIONOVA account password. Click below to reset your password :</p>" +
                "<p style='margin: 25px 0; text-align: center;'>" +
                "<a href='" + resetLink + "' style='background-color: #2563EB; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;'>Reset Password " + (isApp ? "in App" : "on Website") + "</a>" +
                "</p>" +
                (isApp ? "<p style='font-size: 13px; color: #666; text-align: center;'>Opening email on a Laptop or Web Browser?<br/><a href='" + webResetLink + "' style='color: #2563EB; font-weight: bold;'>Click here to reset on Website</a></p>" : "") +
                "<p style='font-size: 13px; color: #666;'>If the button above does not open directly, copy and paste this link into your application or browser:</p>" +
                "<p style='font-size: 13px; word-break: break-all; color: #2563EB;'><a href='" + resetLink + "'>" + resetLink + "</a></p>" +
                "<hr style='border: none; border-top: 1px solid #eee; margin: 20px 0;'/>" +
                "<p style='font-size: 12px; color: #888;'>If you did NOT request this, please ignore this email.</p>" +
                "</div></body></html>";

        String textContent = "Hello " + name + ",\n\n" +
                "You requested to reset your BIONOVA account password.\n\n" +
                "Click the link below to set a new password (valid for 30 minutes):\n" +
                resetLink + "\n\n" +
                (isApp ? "Opening on laptop/desktop? Use web link:\n" + webResetLink + "\n\n" : "") +
                "If you did NOT request this, please ignore this email.\n\n" +
                "– BIONOVA Team";

        if (asyncMail) {
            emailService.sendPasswordResetEmailAsync(toEmail, subject, textContent, htmlContent);
        } else {
            emailService.sendPasswordResetEmailSync(toEmail, subject, textContent, htmlContent);
        }
    }

    /**
     * Validate token without resetting password (used on page load)
     */
    public String validateToken(String token) {
        if (token == null || token.trim().isEmpty()) {
            return "INVALID_TOKEN";
        }
        PasswordResetToken resetToken = tokenRepository.findByToken(token.trim()).orElse(null);

        if (resetToken == null) {
            return "INVALID_TOKEN";
        }
        if (resetToken.isUsed()) {
            return "TOKEN_USED";
        }
        if (resetToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            return "TOKEN_EXPIRED";
        }
        return "VALID";
    }

    /**
     * Step 2 — User clicks link in email → submit new password
     */
    @Transactional
    public String resetPassword(String token, String newPassword) {
        PasswordResetToken resetToken = tokenRepository.findByToken(token).orElse(null);

        if (resetToken == null) {
            return "INVALID_TOKEN";
        }
        if (resetToken.isUsed()) {
            return "TOKEN_USED";
        }
        if (resetToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            return "TOKEN_EXPIRED";
        }

        // Update the employee password
        Employee employee = employeeRepository.findByEmailIgnoreCase(resetToken.getEmail()).orElse(null);
        if (employee == null) {
            return "INVALID_TOKEN";
        }

        if (employee.getPassword() != null && passwordEncoder.matches(newPassword, employee.getPassword())) {
            return "SAME_AS_OLD_PASSWORD";
        }

        employee.setPassword(passwordEncoder.encode(newPassword));
        employeeRepository.save(employee);

        // Mark token as used
        resetToken.setUsed(true);
        tokenRepository.save(resetToken);

        return "SUCCESS";
    }
}

