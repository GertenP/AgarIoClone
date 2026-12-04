# agar.clone

Single player [agar.io](https://agar.io) clone. You play against AI bots in the browser, and every finished game is saved so you can track your own best results.

Backend: Spring Boot 3 (Java 21), PostgreSQL, Flyway. Frontend: plain HTML5 canvas and JavaScript modules served by Spring Boot.

## Run with Docker

```bash
docker compose up --build
```

Open http://localhost:8080

## Run locally

```bash
docker compose up -d db
mvn spring-boot:run
```

Tests use an in-memory H2 database:

```bash
mvn test
```

## Controls

| Key   | Action                         |
|-------|--------------------------------|
| Mouse | Move                           |
| Space | Split                          |
| W     | Eject mass (hold to keep going)|
| P/Esc | Pause                          |

## Features

- Food, AI bots (chase, flee, split-kill), viruses that pop big cells and can be fed with ejected mass
- Splitting up to 16 cells, merging after a cooldown, mass decay, camera zoom based on size
- Live leaderboard and minimap
- Three difficulty modes (Easy, Normal, Hard) stored in the database
- Saved games, personal best detection per mode, "My best", "Recent" and "Stats" views

## API

| Method | Path                                         | Description                       |
|--------|----------------------------------------------|-----------------------------------|
| POST   | `/api/players`                               | Get or create player by nickname  |
| GET    | `/api/players/{id}`                          | Player info                       |
| GET    | `/api/game-modes`                            | Available modes                   |
| POST   | `/api/players/{id}/sessions`                 | Save finished game                |
| GET    | `/api/players/{id}/sessions/best?mode=&limit=` | Best results                    |
| GET    | `/api/players/{id}/sessions/recent?limit=`   | Latest games                      |
| GET    | `/api/players/{id}/stats`                    | Totals and best per mode          |

## Database

See [docs/DATABASE.md](docs/DATABASE.md).
