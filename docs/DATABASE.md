# Database structure

PostgreSQL 17, schema managed by Flyway (`src/main/resources/db/migration`).

## ER diagram

```mermaid
erDiagram
    PLAYERS ||--o{ GAME_SESSIONS : plays
    GAME_MODES ||--o{ GAME_SESSIONS : "played in"

    PLAYERS {
        BIGINT id PK
        VARCHAR(16) nickname UK "NOT NULL"
        TIMESTAMPTZ created_at "NOT NULL, default now"
    }

    GAME_MODES {
        BIGINT id PK
        VARCHAR(20) code UK "EASY | NORMAL | HARD"
        VARCHAR(50) name "NOT NULL"
        INTEGER map_size "1000..10000"
        INTEGER bot_count ">= 0"
        INTEGER food_count ">= 0"
        INTEGER virus_count ">= 0"
    }

    GAME_SESSIONS {
        BIGINT id PK
        BIGINT player_id FK "-> players.id, ON DELETE CASCADE"
        BIGINT game_mode_id FK "-> game_modes.id"
        INTEGER final_mass "NOT NULL"
        INTEGER max_mass "NOT NULL, >= final_mass"
        INTEGER food_eaten "default 0"
        INTEGER cells_eaten "default 0"
        INTEGER time_alive_seconds "NOT NULL"
        INTEGER best_rank ">= 1"
        TIMESTAMPTZ started_at "NOT NULL"
        TIMESTAMPTZ ended_at "NOT NULL, default now"
    }
```

## Tables

### `players`

One row per nickname. The game is single player, so a "player" is just a local profile that owns the saved results.

| Column       | Type                       | Constraints                          | Description              |
|--------------|----------------------------|--------------------------------------|--------------------------|
| `id`         | `BIGINT`                   | PK, identity                         |                          |
| `nickname`   | `VARCHAR(16)`              | NOT NULL, UNIQUE (`uq_players_nickname`) | Name shown on the cell |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | NOT NULL, default `CURRENT_TIMESTAMP` | When the profile was created |

### `game_modes`

Lookup table with difficulty presets. Seeded by migration `V2`.

| Column        | Type          | Constraints                         | Description                     |
|---------------|---------------|-------------------------------------|---------------------------------|
| `id`          | `BIGINT`      | PK, identity                        |                                 |
| `code`        | `VARCHAR(20)` | NOT NULL, UNIQUE (`uq_game_modes_code`) | Stable code used by the API |
| `name`        | `VARCHAR(50)` | NOT NULL                            | Display name                    |
| `map_size`    | `INTEGER`     | NOT NULL, CHECK 1000..10000         | World width/height in units     |
| `bot_count`   | `INTEGER`     | NOT NULL, CHECK >= 0                | Number of AI opponents          |
| `food_count`  | `INTEGER`     | NOT NULL, CHECK >= 0                | Food pellets kept on the map    |
| `virus_count` | `INTEGER`     | NOT NULL, CHECK >= 0                | Green spiky viruses on the map  |

Seed data:

| code   | name   | map_size | bot_count | food_count | virus_count |
|--------|--------|----------|-----------|------------|-------------|
| EASY   | Easy   | 3000     | 10        | 600        | 8           |
| NORMAL | Normal | 4000     | 20        | 900        | 14          |
| HARD   | Hard   | 5000     | 35        | 1200       | 20          |

### `game_sessions`

One row per finished game (the player's cell got eaten). Personal bests are calculated from this table.

| Column               | Type                       | Constraints                                              | Description                                  |
|----------------------|----------------------------|----------------------------------------------------------|----------------------------------------------|
| `id`                 | `BIGINT`                   | PK, identity                                             |                                              |
| `player_id`          | `BIGINT`                   | NOT NULL, FK → `players.id` ON DELETE CASCADE            | Who played                                   |
| `game_mode_id`       | `BIGINT`                   | NOT NULL, FK → `game_modes.id`                           | Difficulty played                            |
| `final_mass`         | `INTEGER`                  | NOT NULL, CHECK >= 0                                     | Mass at the end of the game                  |
| `max_mass`           | `INTEGER`                  | NOT NULL, CHECK `max_mass >= final_mass`                 | Highest total mass reached (the score)       |
| `food_eaten`         | `INTEGER`                  | NOT NULL, default 0, CHECK >= 0                          | Food and ejected pellets eaten               |
| `cells_eaten`        | `INTEGER`                  | NOT NULL, default 0, CHECK >= 0                          | Enemy cells eaten                            |
| `time_alive_seconds` | `INTEGER`                  | NOT NULL, CHECK >= 0                                     | Survival time                                |
| `best_rank`          | `INTEGER`                  | NOT NULL, CHECK >= 1                                     | Best position reached on the live leaderboard |
| `started_at`         | `TIMESTAMP WITH TIME ZONE` | NOT NULL                                                 | Game start                                   |
| `ended_at`           | `TIMESTAMP WITH TIME ZONE` | NOT NULL, default `CURRENT_TIMESTAMP`                    | Game end (set by server)                     |

Indexes:

- `idx_game_sessions_player_max_mass (player_id, max_mass DESC)` – "my best results" list
- `idx_game_sessions_player_mode (player_id, game_mode_id)` – per mode stats and personal best check

## Relationships

| From                         | To               | Cardinality | On delete |
|------------------------------|------------------|-------------|-----------|
| `game_sessions.player_id`    | `players.id`     | many to one | CASCADE   |
| `game_sessions.game_mode_id` | `game_modes.id`  | many to one | RESTRICT  |

## Data flow

```mermaid
flowchart LR
    A[Enter nickname] -->|POST /api/players| B[(players)]
    B --> C[Choose mode]
    C -->|GET /api/game-modes| D[(game_modes)]
    C --> E[Play in browser]
    E -->|cell eaten| F[POST /api/players/id/sessions]
    F --> G[(game_sessions)]
    G -->|compare with previous max_mass| H{New personal best?}
    H --> I[Game over screen]
    G -->|GET sessions/best, recent, stats| J[Menu: my best results]
```

## Useful queries

Personal best per mode:

```sql
SELECT m.code, MAX(s.max_mass) AS best_mass, COUNT(*) AS games
FROM game_sessions s
JOIN game_modes m ON m.id = s.game_mode_id
WHERE s.player_id = :playerId
GROUP BY m.id, m.code
ORDER BY m.id;
```

Top 10 results of a player:

```sql
SELECT s.*
FROM game_sessions s
WHERE s.player_id = :playerId
ORDER BY s.max_mass DESC, s.time_alive_seconds ASC
LIMIT 10;
```
