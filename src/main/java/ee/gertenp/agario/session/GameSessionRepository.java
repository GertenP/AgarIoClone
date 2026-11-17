package ee.gertenp.agario.session;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GameSessionRepository extends JpaRepository<GameSession, Long> {

    @Query("""
            select s from GameSession s join fetch s.gameMode
            where s.player.id = :playerId
            order by s.maxMass desc, s.timeAliveSeconds asc, s.endedAt asc
            """)
    List<GameSession> findBestByPlayer(@Param("playerId") Long playerId, Pageable pageable);

    @Query("""
            select s from GameSession s join fetch s.gameMode
            where s.player.id = :playerId and upper(s.gameMode.code) = upper(:modeCode)
            order by s.maxMass desc, s.timeAliveSeconds asc, s.endedAt asc
            """)
    List<GameSession> findBestByPlayerAndMode(@Param("playerId") Long playerId,
                                              @Param("modeCode") String modeCode,
                                              Pageable pageable);

    @Query("""
            select s from GameSession s join fetch s.gameMode
            where s.player.id = :playerId
            order by s.endedAt desc
            """)
    List<GameSession> findRecentByPlayer(@Param("playerId") Long playerId, Pageable pageable);

    @Query("""
            select max(s.maxMass) from GameSession s
            where s.player.id = :playerId and s.gameMode.id = :modeId and s.id <> :excludedId
            """)
    Optional<Integer> findBestMassExcluding(@Param("playerId") Long playerId,
                                            @Param("modeId") Long modeId,
                                            @Param("excludedId") Long excludedId);

    @Query("""
            select new ee.gertenp.agario.session.PlayerTotals(
                count(s), coalesce(max(s.maxMass), 0), coalesce(sum(s.foodEaten), 0),
                coalesce(sum(s.cellsEaten), 0), coalesce(sum(s.timeAliveSeconds), 0),
                coalesce(min(s.bestRank), 0))
            from GameSession s where s.player.id = :playerId
            """)
    PlayerTotals findTotals(@Param("playerId") Long playerId);

    @Query("""
            select new ee.gertenp.agario.session.ModeBest(m.code, m.name, count(s), max(s.maxMass))
            from GameSession s join s.gameMode m
            where s.player.id = :playerId
            group by m.id, m.code, m.name
            order by m.id
            """)
    List<ModeBest> findBestPerMode(@Param("playerId") Long playerId);
}
