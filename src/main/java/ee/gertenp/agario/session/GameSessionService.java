package ee.gertenp.agario.session;

import ee.gertenp.agario.common.NotFoundException;
import ee.gertenp.agario.mode.GameMode;
import ee.gertenp.agario.mode.GameModeRepository;
import ee.gertenp.agario.player.Player;
import ee.gertenp.agario.player.PlayerService;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GameSessionService {

    private static final int MAX_LIMIT = 50;

    private final GameSessionRepository sessionRepository;
    private final GameModeRepository gameModeRepository;
    private final PlayerService playerService;

    public GameSessionService(GameSessionRepository sessionRepository,
                              GameModeRepository gameModeRepository,
                              PlayerService playerService) {
        this.sessionRepository = sessionRepository;
        this.gameModeRepository = gameModeRepository;
        this.playerService = playerService;
    }

    @Transactional
    public SubmitSessionResponse submit(Long playerId, SubmitSessionRequest request) {
        if (request.finalMass() > request.maxMass()) {
            throw new IllegalArgumentException("finalMass cannot be greater than maxMass");
        }
        Player player = playerService.getById(playerId);
        GameMode mode = gameModeRepository.findByCodeIgnoreCase(request.modeCode())
                .orElseThrow(() -> new NotFoundException("Game mode " + request.modeCode() + " not found"));

        OffsetDateTime endedAt = OffsetDateTime.now();
        OffsetDateTime startedAt = request.startedAt().isAfter(endedAt)
                ? endedAt.minusSeconds(request.timeAliveSeconds())
                : request.startedAt();

        GameSession saved = sessionRepository.save(new GameSession(player, mode, request.finalMass(),
                request.maxMass(), request.foodEaten(), request.cellsEaten(), request.timeAliveSeconds(),
                request.bestRank(), startedAt, endedAt));

        Integer previousBest = sessionRepository
                .findBestMassExcluding(playerId, mode.getId(), saved.getId())
                .orElse(null);
        boolean personalBest = previousBest == null || saved.getMaxMass() > previousBest;
        return new SubmitSessionResponse(GameSessionDto.from(saved), personalBest, previousBest);
    }

    @Transactional(readOnly = true)
    public List<GameSessionDto> best(Long playerId, String modeCode, int limit) {
        playerService.getById(playerId);
        PageRequest page = PageRequest.of(0, clamp(limit));
        List<GameSession> sessions = modeCode == null || modeCode.isBlank()
                ? sessionRepository.findBestByPlayer(playerId, page)
                : sessionRepository.findBestByPlayerAndMode(playerId, modeCode, page);
        return sessions.stream().map(GameSessionDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<GameSessionDto> recent(Long playerId, int limit) {
        playerService.getById(playerId);
        return sessionRepository.findRecentByPlayer(playerId, PageRequest.of(0, clamp(limit))).stream()
                .map(GameSessionDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PlayerStatsDto stats(Long playerId) {
        Player player = playerService.getById(playerId);
        return new PlayerStatsDto(player.getId(), player.getNickname(),
                sessionRepository.findTotals(playerId), sessionRepository.findBestPerMode(playerId));
    }

    private int clamp(int limit) {
        return Math.max(1, Math.min(limit, MAX_LIMIT));
    }
}
