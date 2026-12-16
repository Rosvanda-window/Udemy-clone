package com.elearning.course.course;

import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.elearning.common.error.ApiException;
import com.elearning.course.course.dto.CreateLectureRequest;
import com.elearning.course.course.dto.LectureResponse;
import com.elearning.course.course.dto.SectionResponse;
import com.elearning.course.course.dto.UpdateLectureRequest;
import com.elearning.course.course.dto.VideoUploadResponse;
import com.elearning.course.media.MuxClient;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Sections and lectures of a course. Every call checks that the instructor owns the course. */
@Service
@Transactional
public class CurriculumService {

    private final SectionRepository sectionRepository;
    private final LectureRepository lectureRepository;
    private final OwnedCourses ownedCourses;
    private final MuxClient muxClient;

    CurriculumService(SectionRepository sectionRepository,
                      LectureRepository lectureRepository,
                      OwnedCourses ownedCourses,
                      MuxClient muxClient) {
        this.sectionRepository = sectionRepository;
        this.lectureRepository = lectureRepository;
        this.ownedCourses = ownedCourses;
        this.muxClient = muxClient;
    }

    // ---------------- sections ----------------

    public SectionResponse createSection(Jwt jwt, UUID courseId, String title) {
        Course course = ownedCourses.requireEditable(courseId, jwt);
        int position = sectionRepository.maxPosition(course.getId()) + 1;
        Section section = sectionRepository.save(Section.create(course.getId(), title.trim(), position));
        return new SectionResponse(section.getId(), section.getTitle(), List.of());
    }

    public SectionResponse renameSection(Jwt jwt, UUID sectionId, String title) {
        Section section = editableSection(jwt, sectionId);
        section.rename(title.trim());
        List<LectureResponse> lectures = lectureRepository.findBySectionIdOrderByPositionAsc(sectionId).stream()
                .map(lecture -> CourseMapper.lecture(lecture, true))
                .toList();
        return new SectionResponse(section.getId(), section.getTitle(), lectures);
    }

    public void deleteSection(Jwt jwt, UUID sectionId) {
        Section section = editableSection(jwt, sectionId);
        lectureRepository.deleteBySectionId(sectionId);
        sectionRepository.delete(section);
    }

    /** {@code ids} must contain every section of the course once. */
    public void reorderSections(Jwt jwt, UUID courseId, List<UUID> ids) {
        Course course = ownedCourses.requireEditable(courseId, jwt);
        List<Section> sections = sectionRepository.findByCourseIdOrderByPositionAsc(course.getId());
        Map<UUID, Section> byId = sections.stream().collect(Collectors.toMap(Section::getId, Function.identity()));
        requireSameIds(byId.keySet(), ids);
        for (int position = 0; position < ids.size(); position++) {
            byId.get(ids.get(position)).moveTo(position);
        }
    }

    // ---------------- lectures ----------------

    public LectureResponse createLecture(Jwt jwt, UUID sectionId, CreateLectureRequest request) {
        Section section = editableSection(jwt, sectionId);
        if (request.type() == LectureType.ARTICLE && (request.article() == null || request.article().isBlank())) {
            throw ApiException.badRequest("ARTICLE_EMPTY", "Write the article text.");
        }
        int position = lectureRepository.maxPosition(sectionId) + 1;
        Lecture lecture = lectureRepository.save(Lecture.create(sectionId, section.getCourseId(),
                request.title().trim(), request.type(), request.freePreview(), request.article(), position));
        return CourseMapper.lecture(lecture, true);
    }

    public LectureResponse updateLecture(Jwt jwt, UUID lectureId, UpdateLectureRequest request) {
        Lecture lecture = editableLecture(jwt, lectureId);
        if (lecture.getType() == LectureType.ARTICLE && (request.article() == null || request.article().isBlank())) {
            throw ApiException.badRequest("ARTICLE_EMPTY", "Write the article text.");
        }
        lecture.update(request.title().trim(), request.freePreview(), request.article());
        return CourseMapper.lecture(lecture, true);
    }

    public void deleteLecture(Jwt jwt, UUID lectureId) {
        lectureRepository.delete(editableLecture(jwt, lectureId));
    }

    /** {@code ids} must contain every lecture of the section once. */
    public void reorderLectures(Jwt jwt, UUID sectionId, List<UUID> ids) {
        editableSection(jwt, sectionId);
        Map<UUID, Lecture> byId = lectureRepository.findBySectionIdOrderByPositionAsc(sectionId).stream()
                .collect(Collectors.toMap(Lecture::getId, Function.identity()));
        requireSameIds(byId.keySet(), ids);
        for (int position = 0; position < ids.size(); position++) {
            byId.get(ids.get(position)).moveTo(position);
        }
    }

    // ---------------- video ----------------

    /** Starts a Mux direct upload for a VIDEO lecture. Mux tells us the result later through the webhook. */
    public VideoUploadResponse createVideoUpload(Jwt jwt, UUID lectureId, String fileName) {
        Lecture lecture = editableLecture(jwt, lectureId);
        if (lecture.getType() != LectureType.VIDEO) {
            throw ApiException.badRequest("NOT_A_VIDEO_LECTURE", "Only a video lecture can have a video.");
        }
        MuxClient.DirectUpload upload = muxClient.createDirectUpload();
        lecture.startUpload(upload.uploadId(), fileName == null || fileName.isBlank() ? null : fileName.trim());
        return new VideoUploadResponse(upload.uploadId(), upload.uploadUrl());
    }

    /**
     * Asks Mux where the video of a lecture stands and updates the lecture. The webhook does the same when Mux can
     * reach us. This call lets the studio finish the job without a webhook (local development, lost events).
     */
    public LectureResponse syncVideo(Jwt jwt, UUID lectureId) {
        Lecture lecture = editableLecture(jwt, lectureId);
        if (lecture.getType() != LectureType.VIDEO) {
            throw ApiException.badRequest("NOT_A_VIDEO_LECTURE", "Only a video lecture can have a video.");
        }
        if (lecture.getStatus() != LectureStatus.READY && lecture.getMuxUploadId() != null) {
            muxClient.checkUpload(lecture.getMuxUploadId()).ifPresent(state -> applyUploadState(lecture, state));
        }
        return CourseMapper.lecture(lecture, true);
    }

    private static void applyUploadState(Lecture lecture, MuxClient.UploadState state) {
        if (state.assetId() == null) {
            if (state.failed()) {
                lecture.assetFailed();
            }
            return;
        }
        if (lecture.getStatus() == LectureStatus.UPLOADING) {
            lecture.assetCreated(state.assetId());
        }
        if ("ready".equals(state.assetStatus())) {
            if (state.playbackId() == null) {
                lecture.assetFailed();
            } else {
                lecture.assetReady(state.assetId(), state.playbackId(), state.durationSeconds());
            }
        } else if ("errored".equals(state.assetStatus())) {
            lecture.assetFailed();
        }
    }

    // ---------------- helpers ----------------

    private Section editableSection(Jwt jwt, UUID sectionId) {
        Section section = sectionRepository.findById(sectionId)
                .orElseThrow(() -> ApiException.notFound("SECTION_NOT_FOUND", "We could not find this section."));
        ownedCourses.requireEditable(section.getCourseId(), jwt);
        return section;
    }

    private Lecture editableLecture(Jwt jwt, UUID lectureId) {
        Lecture lecture = lectureRepository.findById(lectureId)
                .orElseThrow(() -> ApiException.notFound("LECTURE_NOT_FOUND", "We could not find this lecture."));
        ownedCourses.requireEditable(lecture.getCourseId(), jwt);
        return lecture;
    }

    private static void requireSameIds(Collection<UUID> existing, List<UUID> requested) {
        if (requested.size() != existing.size() || !new HashSet<>(existing).equals(new HashSet<>(requested))) {
            throw ApiException.badRequest("ORDER_MISMATCH", "Send every item once, in the new order.");
        }
    }
}
