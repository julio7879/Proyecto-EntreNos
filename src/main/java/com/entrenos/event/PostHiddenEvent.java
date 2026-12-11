package com.entrenos.event;

import java.util.UUID;

public record PostHiddenEvent(UUID actorId, UUID postId, UUID forumId, String reason, int resolvedReports) {}
