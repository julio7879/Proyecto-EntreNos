package com.entrenos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {

    public record RegisterAnonymousRequest(
            @NotBlank @Size(min = 3, max = 40) String alias,
            @NotBlank @Size(min = 8, max = 100) String password,
            boolean acceptedLegal
    ) {}

    public record RegisterPsychologistRequest(
            @NotBlank String alias,
            @NotBlank @Size(min = 8) String password,
            @NotBlank String fullName,
            @NotBlank String licenseNumber,
            String city,
            String specialty,
            String contactInfo,
            String photoUrl,
            boolean acceptedLegal
    ) {}

    public record LoginRequest(
            @NotBlank String alias,
            @NotBlank String password
    ) {}

    public record AuthResponse(
            String token,
            UserPublicDto user
    ) {}

    public record UserPublicDto(
            String id,
            String alias,
            String role,
            String verificationStatus // only for psychologists
    ) {}
}
