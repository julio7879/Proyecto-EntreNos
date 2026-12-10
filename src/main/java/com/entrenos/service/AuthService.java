package com.entrenos.service;

import com.entrenos.config.JwtUtil;
import com.entrenos.dto.AuthDtos.*;
import com.entrenos.model.*;
import com.entrenos.repository.PsychologistProfileRepository;
import com.entrenos.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PsychologistProfileRepository psychologistRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository,
                       PsychologistProfileRepository psychologistRepo,
                       PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.psychologistRepo = psychologistRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @Transactional
    public AuthResponse registerAnonymous(RegisterAnonymousRequest req) {
        if (!req.acceptedLegal()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debes aceptar los términos y el aviso legal.");
        }
        if (userRepository.existsByAlias(req.alias())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El alias ya está en uso. Prueba con otro.");
        }
        User user = new User(req.alias(), passwordEncoder.encode(req.password()), Role.ANONYMOUS);
        user.setAcceptedLegalAt(Instant.now());
        user = userRepository.save(user);

        String token = jwtUtil.generateToken(user.getId(), user.getAlias(), user.getRole().name());
        return new AuthResponse(token, new UserPublicDto(user.getId().toString(), user.getAlias(), user.getRole().name(), null));
    }

    @Transactional
    public AuthResponse registerPsychologist(RegisterPsychologistRequest req) {
        if (!req.acceptedLegal()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debes aceptar los términos.");
        }
        if (userRepository.existsByAlias(req.alias())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El alias ya está en uso.");
        }
        User user = new User(req.alias(), passwordEncoder.encode(req.password()), Role.PSYCHOLOGIST);
        user.setAcceptedLegalAt(Instant.now());
        user = userRepository.save(user);

        PsychologistProfile profile = new PsychologistProfile();
        profile.setUserId(user.getId());
        profile.setFullName(req.fullName());
        profile.setLicenseNumber(req.licenseNumber());
        profile.setCity(req.city());
        profile.setSpecialty(req.specialty());
        profile.setContactInfo(req.contactInfo());
        profile.setPhotoUrl(req.photoUrl() != null ? req.photoUrl() : "https://via.placeholder.com/150");
        profile.setVerificationStatus(VerificationStatus.PENDING);
        psychologistRepo.save(profile);

        String token = jwtUtil.generateToken(user.getId(), user.getAlias(), user.getRole().name());
        return new AuthResponse(token, new UserPublicDto(user.getId().toString(), user.getAlias(),
                user.getRole().name(), VerificationStatus.PENDING.name()));
    }

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByAlias(req.alias())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas"));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas");
        }

        String verificationStatus = null;
        if (user.getRole() == Role.PSYCHOLOGIST) {
            verificationStatus = psychologistRepo.findById(user.getId())
                    .map(p -> p.getVerificationStatus().name())
                    .orElse("PENDING");
        }

        String token = jwtUtil.generateToken(user.getId(), user.getAlias(), user.getRole().name());
        return new AuthResponse(token, new UserPublicDto(user.getId().toString(), user.getAlias(),
                user.getRole().name(), verificationStatus));
    }
}
