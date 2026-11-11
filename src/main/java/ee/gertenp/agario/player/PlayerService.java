package ee.gertenp.agario.player;

import ee.gertenp.agario.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlayerService {

    private final PlayerRepository playerRepository;

    public PlayerService(PlayerRepository playerRepository) {
        this.playerRepository = playerRepository;
    }

    @Transactional
    public Player getOrCreate(String nickname) {
        String trimmed = nickname.trim();
        return playerRepository.findByNicknameIgnoreCase(trimmed)
                .orElseGet(() -> playerRepository.save(new Player(trimmed)));
    }

    @Transactional(readOnly = true)
    public Player getById(Long id) {
        return playerRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Player " + id + " not found"));
    }
}
