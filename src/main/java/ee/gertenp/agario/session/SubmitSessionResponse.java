package ee.gertenp.agario.session;

public record SubmitSessionResponse(GameSessionDto session, boolean personalBest, Integer previousBest) {
}
