package com.entrenos.repository;

import com.entrenos.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByAlias(String alias);
    boolean existsByAlias(String alias);
    long countByRole(com.entrenos.model.Role role);
}
