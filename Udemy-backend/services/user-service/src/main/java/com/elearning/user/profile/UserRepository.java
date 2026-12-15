package com.elearning.user.profile;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

/** Spring writes the SQL for us: findById, save, and so on. */
public interface UserRepository extends JpaRepository<User, UUID> {

    Page<User> findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(String name, String email, Pageable pageable);
}
