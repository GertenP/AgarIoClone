package ee.gertenp.agario.session;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import java.time.OffsetDateTime;

public record SubmitSessionRequest(
        @NotBlank String modeCode,
        @Min(0) @Max(10_000_000) int finalMass,
        @Min(1) @Max(10_000_000) int maxMass,
        @Min(0) int foodEaten,
        @Min(0) int cellsEaten,
        @Min(0) @Max(86_400) int timeAliveSeconds,
        @Min(1) int bestRank,
        @NotNull @PastOrPresent OffsetDateTime startedAt
) {
}
