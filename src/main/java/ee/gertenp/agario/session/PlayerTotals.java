package ee.gertenp.agario.session;

public record PlayerTotals(Long gamesPlayed, Integer bestMass, Long totalFoodEaten, Long totalCellsEaten,
                           Long totalTimeAliveSeconds, Integer bestRank) {
}
