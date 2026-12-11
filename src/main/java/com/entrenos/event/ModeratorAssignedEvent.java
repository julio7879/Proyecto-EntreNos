package com.entrenos.event;

import java.util.UUID;

public record ModeratorAssignedEvent(UUID actorId, UUID forumId, UUID moderatorId) {}
