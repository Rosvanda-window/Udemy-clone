package com.elearning.common.error;

/** Generic error codes produced by the shared handlers. Services define their own business codes. */
public final class ErrorCodes {

    public static final String VALIDATION_FAILED = "VALIDATION_FAILED";
    public static final String UNAUTHORIZED = "UNAUTHORIZED";
    public static final String FORBIDDEN = "FORBIDDEN";
    public static final String INTERNAL_ERROR = "INTERNAL_ERROR";

    /** ProblemDetail property names. */
    public static final String CODE_PROPERTY = "code";
    public static final String FIELD_ERRORS_PROPERTY = "fieldErrors";

    private ErrorCodes() {
    }
}
