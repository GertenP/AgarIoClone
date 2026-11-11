package ee.gertenp.agario.player;

import java.time.OffsetDateTime;

public record PlayerDto(Long id, String nickname, OffsetDateTime createdAt) {

    public static PlayerDto from(Player player) {
        return new PlayerDto(player.getId(), player.getNickname(), player.getCreatedAt());
    }
}
