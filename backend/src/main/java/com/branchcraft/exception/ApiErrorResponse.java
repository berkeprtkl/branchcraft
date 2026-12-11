package com.branchcraft.exception;

import java.time.Instant;
import java.util.List;

public record ApiErrorResponse(
        int status,
        String error,
        List<String> details,
        Instant timestamp
) {
}
