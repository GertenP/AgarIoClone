package ee.gertenp.agario.player;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/players")
public class PlayerController {

    private final PlayerService playerService;

    public PlayerController(PlayerService playerService) {
        this.playerService = playerService;
    }

    @PostMapping
    public PlayerDto login(@Valid @RequestBody CreatePlayerRequest request) {
        return PlayerDto.from(playerService.getOrCreate(request.nickname()));
    }

    @GetMapping("/{id}")
    public PlayerDto get(@PathVariable Long id) {
        return PlayerDto.from(playerService.getById(id));
    }
}
