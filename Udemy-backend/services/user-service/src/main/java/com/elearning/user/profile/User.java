package com.elearning.user.profile;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** The public profile of one person. The id is the Keycloak user id (JWT "sub"). */
@Entity
@Table(name = "users")
public class User {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String name;

    private String headline;

    @Column(columnDefinition = "text")
    private String bio;

    @Column(name = "avatar_key")
    private String avatarKey;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** JPA needs an empty constructor. */
    protected User() {
    }

    public static User create(UUID id, String email, String name) {
        User user = new User();
        user.id = id;
        user.email = email;
        user.name = name;
        user.createdAt = Instant.now();
        user.updatedAt = user.createdAt;
        return user;
    }

    public void updateProfile(String name, String headline, String bio) {
        this.name = name;
        this.headline = headline;
        this.bio = bio;
        this.updatedAt = Instant.now();
    }

    public void changeAvatar(String avatarKey) {
        this.avatarKey = avatarKey;
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getName() {
        return name;
    }

    public String getHeadline() {
        return headline;
    }

    public String getBio() {
        return bio;
    }

    public String getAvatarKey() {
        return avatarKey;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
