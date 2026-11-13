package ee.gertenp.agario.session;

import java.util.List;

public record PlayerStatsDto(Long playerId, String nickname, PlayerTotals totals, List<ModeBest> perMode) {
}
