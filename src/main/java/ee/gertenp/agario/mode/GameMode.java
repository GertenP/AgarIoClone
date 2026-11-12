package ee.gertenp.agario.mode;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "game_modes")
public class GameMode {

    @Id
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(name = "map_size", nullable = false)
    private int mapSize;

    @Column(name = "bot_count", nullable = false)
    private int botCount;

    @Column(name = "food_count", nullable = false)
    private int foodCount;

    @Column(name = "virus_count", nullable = false)
    private int virusCount;

    protected GameMode() {
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public int getMapSize() {
        return mapSize;
    }

    public int getBotCount() {
        return botCount;
    }

    public int getFoodCount() {
        return foodCount;
    }

    public int getVirusCount() {
        return virusCount;
    }
}
