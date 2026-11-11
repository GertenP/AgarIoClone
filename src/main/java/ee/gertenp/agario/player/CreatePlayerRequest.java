package ee.gertenp.agario.player;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreatePlayerRequest(
        @NotBlank
        @Size(min = 2, max = 16)
        @Pattern(regexp = "^[\\p{L}\\p{N}_\\- ]+$", message = "may contain only letters, numbers, spaces, _ and -")
        String nickname
) {
}
