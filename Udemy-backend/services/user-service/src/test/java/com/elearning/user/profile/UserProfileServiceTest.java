package com.elearning.user.profile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.common.event.UserProfileUpdatedEvent;
import com.elearning.common.event.UserRegisteredEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.user.profile.dto.UpdateProfileRequest;
import com.elearning.user.storage.AvatarStorage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.PlatformTransactionManager;

class UserProfileServiceTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final OutboxWriter outboxWriter = mock(OutboxWriter.class);
    private final AvatarStorage avatarStorage = mock(AvatarStorage.class);

    private UserProfileService service;

    @BeforeEach
    void setUp() {
        service = new UserProfileService(userRepository, outboxWriter, avatarStorage, mock(PlatformTransactionManager.class));
    }

    private static Jwt token(UUID id, String email, String name, String preferredUsername) {
        Jwt.Builder builder = Jwt.withTokenValue("t").header("alg", "none").subject(id.toString());
        if (email != null) {
            builder.claim("email", email);
        }
        if (name != null) {
            builder.claim("name", name);
        }
        if (preferredUsername != null) {
            builder.claim("preferred_username", preferredUsername);
        }
        return builder.build();
    }

    @Test
    void newUserGetsAProfileAndOneEvent() {
        UUID id = UUID.randomUUID();
        when(userRepository.findById(id)).thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(call -> call.getArgument(0));

        User user = service.getOrCreate(token(id, "a@test.local", "Ann", null));

        assertThat(user.getId()).isEqualTo(id);
        assertThat(user.getName()).isEqualTo("Ann");
        verify(outboxWriter, times(1)).write(any(UserRegisteredEvent.class));
    }

    @Test
    void changingTheNameSendsOneProfileEventAndKeepingItSendsNone() {
        UUID id = UUID.randomUUID();
        User existing = User.create(id, "a@test.local", "Ann");
        when(userRepository.findById(id)).thenReturn(Optional.of(existing));
        Jwt jwt = token(id, "a@test.local", "Ann", null);

        service.updateProfile(jwt, new UpdateProfileRequest("Ann", "Hi", null, null));
        verify(outboxWriter, never()).write(any(UserProfileUpdatedEvent.class));

        service.updateProfile(jwt, new UpdateProfileRequest("Ann Lee", "Hi", null, null));
        verify(outboxWriter, times(1)).write(any(UserProfileUpdatedEvent.class));
    }

    @Test
    void existingUserIsReturnedWithoutANewEvent() {
        UUID id = UUID.randomUUID();
        User existing = User.create(id, "a@test.local", "Ann");
        when(userRepository.findById(id)).thenReturn(Optional.of(existing));

        assertThat(service.getOrCreate(token(id, "a@test.local", "Ann", null))).isSameAs(existing);

        verify(userRepository, never()).saveAndFlush(any());
        verify(outboxWriter, never()).write(any());
    }

    @Test
    void secondRequestAtTheSameTimeUsesTheProfileTheFirstOneSaved() {
        UUID id = UUID.randomUUID();
        User saved = User.create(id, "a@test.local", "Ann");
        when(userRepository.findById(id)).thenReturn(Optional.empty(), Optional.of(saved));
        when(userRepository.saveAndFlush(any(User.class))).thenThrow(new DataIntegrityViolationException("duplicate"));

        assertThat(service.getOrCreate(token(id, "a@test.local", "Ann", null))).isSameAs(saved);

        verify(outboxWriter, never()).write(any());
    }

    @Test
    void emailAlreadyUsedByAnotherAccountIsAConflict() {
        UUID id = UUID.randomUUID();
        when(userRepository.findById(id)).thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenThrow(new DataIntegrityViolationException("duplicate email"));

        assertThatThrownBy(() -> service.getOrCreate(token(id, "a@test.local", "Ann", null)))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getCode()).isEqualTo("EMAIL_TAKEN"));
    }

    @Test
    void tokenWithoutEmailIsRejected() {
        UUID id = UUID.randomUUID();
        when(userRepository.findById(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getOrCreate(token(id, null, "Ann", null)))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getCode()).isEqualTo("EMAIL_MISSING"));
    }

    @Test
    void nameFallsBackToUsernameThenEmail() {
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();
        when(userRepository.findById(any(UUID.class))).thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(call -> call.getArgument(0));

        assertThat(service.getOrCreate(token(first, "a@test.local", null, "ann01")).getName()).isEqualTo("ann01");
        assertThat(service.getOrCreate(token(second, "b@test.local", null, null)).getName()).isEqualTo("b@test.local");
    }
}
