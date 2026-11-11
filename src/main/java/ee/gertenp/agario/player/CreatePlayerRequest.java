package ee.gertenp.agario.player;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreatePlayerRequest(
        @NotBlank
        @Size(min = 2, max = 16)
        String nickname
) {
}
