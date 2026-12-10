package com.entrenos.strategy;

import com.entrenos.dto.ModerationDtos.ModerationResult;

public interface ModerationStrategy {
    ModerationResult analyze(String text);
}
