package com.entrenos.controller;

import com.entrenos.dto.AuthDtos.*;
import com.entrenos.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register/anonymous")
    public ResponseEntity<AuthResponse> registerAnonymous(@Valid @RequestBody RegisterAnonymousRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registerAnonymous(req));
    }

    @PostMapping("/register/psychologist")
    public ResponseEntity<AuthResponse> registerPsychologist(@Valid @RequestBody RegisterPsychologistRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registerPsychologist(req));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(authService.login(req));
    }
}
