package ee.gertenp.agario.session;

import ee.gertenp.agario.mode.GameMode;
import ee.gertenp.agario.player.Player;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "game_sessions")
public class GameSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "player_id", nullable = false)
    private Player player;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_mode_id", nullable = false)
    private GameMode gameMode;

    @Column(name = "final_mass", nullable = false)
    private int finalMass;

    @Column(name = "max_mass", nullable = false)
    private int maxMass;

    @Column(name = "food_eaten", nullable = false)
    private int foodEaten;

    @Column(name = "cells_eaten", nullable = false)
    private int cellsEaten;

    @Column(name = "time_alive_seconds", nullable = false)
    private int timeAliveSeconds;

    @Column(name = "best_rank", nullable = false)
    private int bestRank;

    @Column(name = "started_at", nullable = false)
    private OffsetDateTime startedAt;

    @Column(name = "ended_at", nullable = false)
    private OffsetDateTime endedAt;

    protected GameSession() {
    }

    public GameSession(Player player, GameMode gameMode, int finalMass, int maxMass, int foodEaten,
                       int cellsEaten, int timeAliveSeconds, int bestRank,
                       OffsetDateTime startedAt, OffsetDateTime endedAt) {
        this.player = player;
        this.gameMode = gameMode;
        this.finalMass = finalMass;
        this.maxMass = maxMass;
        this.foodEaten = foodEaten;
        this.cellsEaten = cellsEaten;
        this.timeAliveSeconds = timeAliveSeconds;
        this.bestRank = bestRank;
        this.startedAt = startedAt;
        this.endedAt = endedAt;
    }

    public Long getId() {
        return id;
    }

    public Player getPlayer() {
        return player;
    }

    public GameMode getGameMode() {
        return gameMode;
    }

    public int getFinalMass() {
        return finalMass;
    }

    public int getMaxMass() {
        return maxMass;
    }

    public int getFoodEaten() {
        return foodEaten;
    }

    public int getCellsEaten() {
        return cellsEaten;
    }

    public int getTimeAliveSeconds() {
        return timeAliveSeconds;
    }

    public int getBestRank() {
        return bestRank;
    }

    public OffsetDateTime getStartedAt() {
        return startedAt;
    }

    public OffsetDateTime getEndedAt() {
        return endedAt;
    }
}
