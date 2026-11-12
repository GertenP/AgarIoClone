package ee.gertenp.agario.mode;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/game-modes")
public class GameModeController {

    private final GameModeRepository gameModeRepository;

    public GameModeController(GameModeRepository gameModeRepository) {
        this.gameModeRepository = gameModeRepository;
    }

    @GetMapping
    public List<GameModeDto> list() {
        return gameModeRepository.findAll(Sort.by("id")).stream()
                .map(GameModeDto::from)
                .toList();
    }
}
