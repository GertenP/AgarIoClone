package ee.gertenp.agario.mode;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GameModeRepository extends JpaRepository<GameMode, Long> {

    Optional<GameMode> findByCodeIgnoreCase(String code);
}
