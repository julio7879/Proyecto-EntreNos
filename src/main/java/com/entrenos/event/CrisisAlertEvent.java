package com.entrenos.event;

import com.entrenos.dto.ModerationDtos.Engine;

import java.util.UUID;

public record CrisisAlertEvent(UUID actorId, Engine engineUsed) {}
