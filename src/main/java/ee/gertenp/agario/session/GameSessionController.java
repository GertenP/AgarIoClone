package ee.gertenp.agario.session;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/players/{playerId}")
public class GameSessionController {

    private final GameSessionService sessionService;

    public GameSessionController(GameSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping("/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public SubmitSessionResponse submit(@PathVariable Long playerId,
                                        @Valid @RequestBody SubmitSessionRequest request) {
        return sessionService.submit(playerId, request);
    }

    @GetMapping("/sessions/best")
    public List<GameSessionDto> best(@PathVariable Long playerId,
                                     @RequestParam(required = false) String mode,
                                     @RequestParam(defaultValue = "10") int limit) {
        return sessionService.best(playerId, mode, limit);
    }

    @GetMapping("/sessions/recent")
    public List<GameSessionDto> recent(@PathVariable Long playerId,
                                       @RequestParam(defaultValue = "10") int limit) {
        return sessionService.recent(playerId, limit);
    }

    @GetMapping("/stats")
    public PlayerStatsDto stats(@PathVariable Long playerId) {
        return sessionService.stats(playerId);
    }
}
