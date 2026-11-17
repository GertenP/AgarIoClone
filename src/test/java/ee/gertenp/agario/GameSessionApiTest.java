package ee.gertenp.agario;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
class GameSessionApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void listsSeededGameModes() throws Exception {
        mockMvc.perform(get("/api/game-modes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].code").value("EASY"));
    }

    @Test
    void sameNicknameReturnsSamePlayer() throws Exception {
        long first = createPlayer("Gerten");
        long second = createPlayer("gerten");
        assertThat(second).isEqualTo(first);
    }

    @Test
    void rejectsInvalidNickname() throws Exception {
        mockMvc.perform(post("/api/players")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nickname\":\"<script>\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.nickname").exists());
    }

    @Test
    void tracksPersonalBestPerMode() throws Exception {
        long playerId = createPlayer("BestTester");

        submit(playerId, "NORMAL", 120, 150)
                .andExpect(jsonPath("$.personalBest").value(true))
                .andExpect(jsonPath("$.previousBest").doesNotExist());

        submit(playerId, "NORMAL", 80, 100)
                .andExpect(jsonPath("$.personalBest").value(false))
                .andExpect(jsonPath("$.previousBest").value(150));

        submit(playerId, "NORMAL", 0, 300)
                .andExpect(jsonPath("$.personalBest").value(true));

        mockMvc.perform(get("/api/players/{id}/sessions/best", playerId).param("mode", "normal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].maxMass").value(300))
                .andExpect(jsonPath("$[2].maxMass").value(100));

        mockMvc.perform(get("/api/players/{id}/stats", playerId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totals.gamesPlayed").value(3))
                .andExpect(jsonPath("$.totals.bestMass").value(300))
                .andExpect(jsonPath("$.perMode", hasSize(1)));
    }

    @Test
    void rejectsFinalMassAboveMaxMass() throws Exception {
        long playerId = createPlayer("Cheater");
        submit(playerId, "EASY", 500, 100).andExpect(status().isBadRequest());
    }

    @Test
    void returnsNotFoundForUnknownPlayer() throws Exception {
        mockMvc.perform(get("/api/players/{id}/stats", 999_999))
                .andExpect(status().isNotFound());
    }

    private long createPlayer(String nickname) throws Exception {
        String body = mockMvc.perform(post("/api/players")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nickname\":\"" + nickname + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode node = objectMapper.readTree(body);
        return node.get("id").asLong();
    }

    private ResultActions submit(long playerId, String mode, int finalMass, int maxMass) throws Exception {
        String json = """
                {"modeCode":"%s","finalMass":%d,"maxMass":%d,"foodEaten":42,"cellsEaten":3,
                 "timeAliveSeconds":95,"bestRank":2,"startedAt":"%s"}
                """.formatted(mode, finalMass, maxMass, OffsetDateTime.now().minusMinutes(2));
        return mockMvc.perform(post("/api/players/{id}/sessions", playerId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }
}
