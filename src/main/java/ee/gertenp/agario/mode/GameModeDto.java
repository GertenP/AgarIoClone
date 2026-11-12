package ee.gertenp.agario.mode;

public record GameModeDto(String code, String name, int mapSize, int botCount, int foodCount, int virusCount) {

    public static GameModeDto from(GameMode mode) {
        return new GameModeDto(mode.getCode(), mode.getName(), mode.getMapSize(),
                mode.getBotCount(), mode.getFoodCount(), mode.getVirusCount());
    }
}
