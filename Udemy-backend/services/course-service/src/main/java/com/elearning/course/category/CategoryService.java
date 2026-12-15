package com.elearning.course.category;

import java.util.List;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.course.category.dto.CategoryResponse;
import com.elearning.course.course.CourseRepository;
import com.elearning.course.course.SlugGenerator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final CourseRepository courseRepository;

    CategoryService(CategoryRepository categoryRepository, CourseRepository courseRepository) {
        this.categoryRepository = categoryRepository;
        this.courseRepository = courseRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> list() {
        return categoryRepository.findAllByOrderByNameAsc().stream().map(CategoryResponse::from).toList();
    }

    public CategoryResponse create(String name) {
        String cleanName = name.trim();
        if (categoryRepository.existsByNameIgnoreCase(cleanName)) {
            throw nameTaken();
        }
        String slug = SlugGenerator.unique(cleanName, "category", categoryRepository::existsBySlug);
        return CategoryResponse.from(categoryRepository.save(Category.create(cleanName, slug)));
    }

    public CategoryResponse rename(UUID id, String name) {
        Category category = find(id);
        String cleanName = name.trim();
        if (!category.getName().equalsIgnoreCase(cleanName) && categoryRepository.existsByNameIgnoreCase(cleanName)) {
            throw nameTaken();
        }
        category.rename(cleanName);
        return CategoryResponse.from(category);
    }

    public void delete(UUID id) {
        Category category = find(id);
        if (courseRepository.existsByCategoryId(id)) {
            throw ApiException.conflict("CATEGORY_IN_USE", "This category has courses. Move them to another category first.");
        }
        categoryRepository.delete(category);
    }

    /** Used by the course form: the slug of a category, or an error if it does not exist. */
    @Transactional(readOnly = true)
    public Category requireBySlug(String slug) {
        return categoryRepository.findBySlug(slug)
                .orElseThrow(() -> ApiException.badRequest("CATEGORY_NOT_FOUND", "Choose a category from the list."));
    }

    private Category find(UUID id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("CATEGORY_NOT_FOUND", "We could not find this category."));
    }

    private static ApiException nameTaken() {
        return ApiException.conflict("CATEGORY_NAME_TAKEN", "A category with this name already exists.");
    }
}
