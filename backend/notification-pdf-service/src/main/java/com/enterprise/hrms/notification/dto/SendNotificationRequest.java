package com.enterprise.hrms.notification.dto;

import com.enterprise.hrms.notification.entity.NotificationChannel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * Request payload for dispatching a notification.
 */
public record SendNotificationRequest(
        @NotBlank String recipient,
        @NotNull NotificationChannel channel,
        @NotBlank String templateCode,
        @NotBlank String subject
) {
}
