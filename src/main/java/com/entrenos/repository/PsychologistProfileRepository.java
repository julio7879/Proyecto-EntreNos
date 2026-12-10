package com.entrenos.repository;

import com.entrenos.model.PsychologistProfile;
import com.entrenos.model.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface PsychologistProfileRepository extends JpaRepository<PsychologistProfile, UUID> {
    List<PsychologistProfile> findByVerificationStatus(VerificationStatus status);
    List<PsychologistProfile> findByVerificationStatusAndCityContainingIgnoreCase(VerificationStatus status, String city);
    long countByVerificationStatus(VerificationStatus status);
}
