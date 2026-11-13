package ee.gertenp.agario.session;

import java.time.OffsetDateTime;

public record GameSessionDto(Long id, String modeCode, String modeName, int finalMass, int maxMass,
                             int foodEaten, int cellsEaten, int timeAliveSeconds, int bestRank,
                             OffsetDateTime startedAt, OffsetDateTime endedAt) {

    public static GameSessionDto from(GameSession session) {
        return new GameSessionDto(session.getId(), session.getGameMode().getCode(),
                session.getGameMode().getName(), session.getFinalMass(), session.getMaxMass(),
                session.getFoodEaten(), session.getCellsEaten(), session.getTimeAliveSeconds(),
                session.getBestRank(), session.getStartedAt(), session.getEndedAt());
    }
}
