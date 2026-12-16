package com.elearning.course.course;

import java.util.UUID;

import com.elearning.course.course.dto.CreateLectureRequest;
import com.elearning.course.course.dto.CreateSectionRequest;
import com.elearning.course.course.dto.LectureResponse;
import com.elearning.course.course.dto.OrderRequest;
import com.elearning.course.course.dto.SectionResponse;
import com.elearning.course.course.dto.UpdateLectureRequest;
import com.elearning.course.course.dto.VideoUploadRequest;
import com.elearning.course.course.dto.VideoUploadResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/instructor")
@PreAuthorize("hasRole('INSTRUCTOR')")
public class CurriculumController {

    private final CurriculumService service;

    CurriculumController(CurriculumService service) {
        this.service = service;
    }

    @PostMapping("/courses/{courseId}/sections")
    @ResponseStatus(HttpStatus.CREATED)
    public SectionResponse createSection(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId,
                                         @Valid @RequestBody CreateSectionRequest request) {
        return service.createSection(jwt, courseId, request.title());
    }

    @PutMapping("/courses/{courseId}/sections/order")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorderSections(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId,
                                @Valid @RequestBody OrderRequest request) {
        service.reorderSections(jwt, courseId, request.ids());
    }

    @PutMapping("/sections/{sectionId}")
    public SectionResponse renameSection(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID sectionId,
                                         @Valid @RequestBody CreateSectionRequest request) {
        return service.renameSection(jwt, sectionId, request.title());
    }

    @DeleteMapping("/sections/{sectionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSection(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID sectionId) {
        service.deleteSection(jwt, sectionId);
    }

    @PostMapping("/sections/{sectionId}/lectures")
    @ResponseStatus(HttpStatus.CREATED)
    public LectureResponse createLecture(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID sectionId,
                                         @Valid @RequestBody CreateLectureRequest request) {
        return service.createLecture(jwt, sectionId, request);
    }

    @PutMapping("/sections/{sectionId}/lectures/order")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorderLectures(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID sectionId,
                                @Valid @RequestBody OrderRequest request) {
        service.reorderLectures(jwt, sectionId, request.ids());
    }

    @PutMapping("/lectures/{lectureId}")
    public LectureResponse updateLecture(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID lectureId,
                                         @Valid @RequestBody UpdateLectureRequest request) {
        return service.updateLecture(jwt, lectureId, request);
    }

    @DeleteMapping("/lectures/{lectureId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteLecture(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID lectureId) {
        service.deleteLecture(jwt, lectureId);
    }

    @PostMapping("/lectures/{lectureId}/video-upload")
    public VideoUploadResponse videoUpload(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID lectureId,
                                           @RequestBody(required = false) @Valid VideoUploadRequest request) {
        return service.createVideoUpload(jwt, lectureId, request == null ? null : request.fileName());
    }

    /** Checks Mux and returns the lecture with its new status. The studio calls this while a video is processing. */
    @PostMapping("/lectures/{lectureId}/video-sync")
    public LectureResponse videoSync(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID lectureId) {
        return service.syncVideo(jwt, lectureId);
    }
}
