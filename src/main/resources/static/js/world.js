import {
    Cell, Ejected, Food, Owner, Virus,
    DECAY_MIN_MASS, DECAY_PER_SECOND, EAT_RATIO, EJECT_COST, EJECT_MASS, MAX_CELLS,
    MIN_EJECT_MASS, MIN_SPLIT_MASS, START_MASS, VIRUS_MASS, VIRUS_MAX_FEED,
    clamp, distance, massToRadius, mergeDelayMs, randomColor, speedForMass,
} from "./entities.js";
import { BOT_NAMES, BotBrain } from "./bot.js";

const BOOST_DECAY = 0.9;
const BOT_RESPAWN_MS = 4000;

export class World {
    constructor(mode, playerName) {
        this.size = mode.mapSize;
        this.mode = mode;
        this.owners = [];
        this.brains = new Map();
        this.food = [];
        this.ejected = [];
        this.viruses = [];
        this.respawnQueue = [];
        this.now = 0;
        this.listeners = { foodEaten: () => {}, cellEaten: () => {} };

        this.player = new Owner(playerName, randomColor(), false);
        this.owners.push(this.player);
        this.spawnOwnerCell(this.player, START_MASS);

        const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
        for (let i = 0; i < mode.botCount; i++) {
            this.spawnBot(names[i % names.length], true);
        }
        for (let i = 0; i < mode.foodCount; i++) {
            this.food.push(this.randomFood());
        }
        for (let i = 0; i < mode.virusCount; i++) {
            const pos = this.safePosition(150);
            this.viruses.push(new Virus(pos.x, pos.y));
        }
    }

    on(event, handler) {
        this.listeners[event] = handler;
    }

    spawnBot(name, initial) {
        const bot = new Owner(name, randomColor(), true);
        const mass = initial ? START_MASS + Math.pow(Math.random(), 2.2) * 400 : START_MASS + Math.random() * 30;
        this.owners.push(bot);
        this.spawnOwnerCell(bot, mass);
        this.brains.set(bot.id, new BotBrain(bot, this));
        return bot;
    }

    spawnOwnerCell(owner, mass) {
        const pos = this.safePosition(massToRadius(mass) + 200);
        owner.cells.push(new Cell(owner, pos.x, pos.y, mass));
        owner.targetX = pos.x;
        owner.targetY = pos.y;
    }

    safePosition(clearance) {
        let best = null;
        let bestDistance = -1;
        for (let attempt = 0; attempt < 20; attempt++) {
            const candidate = { x: 100 + Math.random() * (this.size - 200), y: 100 + Math.random() * (this.size - 200) };
            let nearest = Infinity;
            for (const owner of this.owners) {
                for (const cell of owner.cells) {
                    nearest = Math.min(nearest, distance(candidate, cell) - cell.radius);
                }
            }
            for (const virus of this.viruses) {
                nearest = Math.min(nearest, distance(candidate, virus) - virus.radius);
            }
            if (nearest > clearance) {
                return candidate;
            }
            if (nearest > bestDistance) {
                bestDistance = nearest;
                best = candidate;
            }
        }
        return best;
    }

    randomFood() {
        return new Food(Math.random() * this.size, Math.random() * this.size);
    }

    split(owner) {
        const cells = [...owner.cells].sort((a, b) => b.mass - a.mass);
        for (const cell of cells) {
            if (owner.cells.length >= MAX_CELLS) {
                break;
            }
            if (cell.mass < MIN_SPLIT_MASS) {
                continue;
            }
            const dx = owner.targetX - cell.x;
            const dy = owner.targetY - cell.y;
            const len = Math.hypot(dx, dy) || 1;
            const half = cell.mass / 2;
            cell.mass = half;
            const piece = new Cell(owner, cell.x + (dx / len) * 2, cell.y + (dy / len) * 2, half);
            const boost = 14 + massToRadius(half) * 0.12;
            piece.boostX = (dx / len) * boost;
            piece.boostY = (dy / len) * boost;
            const mergeAt = this.now + mergeDelayMs(half * 2);
            piece.mergeAt = mergeAt;
            cell.mergeAt = Math.max(cell.mergeAt, mergeAt);
            owner.cells.push(piece);
        }
    }

    eject(owner) {
        for (const cell of owner.cells) {
            if (cell.mass < MIN_EJECT_MASS) {
                continue;
            }
            const dx = owner.targetX - cell.x;
            const dy = owner.targetY - cell.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = dx / len;
            const ny = dy / len;
            cell.mass -= EJECT_COST;
            const r = cell.radius;
            const spread = (Math.random() - 0.5) * 0.25;
            const ex = nx * Math.cos(spread) - ny * Math.sin(spread);
            const ey = nx * Math.sin(spread) + ny * Math.cos(spread);
            this.ejected.push(new Ejected(cell.x + ex * (r + 18), cell.y + ey * (r + 18), ex * 24, ey * 24,
                owner.color, owner.id, this.now));
        }
    }

    update(dt, now) {
        this.now = now;
        for (const brain of this.brains.values()) {
            brain.think(now);
        }
        for (const owner of this.owners) {
            this.moveOwner(owner, dt);
        }
        this.moveProjectiles(dt);
        for (const owner of this.owners) {
            this.resolveOwnCells(owner);
        }
        this.eatFood();
        this.eatEjected();
        this.eatViruses();
        this.eatCells();
        this.decay(dt);
        this.cleanupDead(now);
        this.respawn(now);
        while (this.food.length < this.mode.foodCount) {
            this.food.push(this.randomFood());
        }
        while (this.viruses.length < this.mode.virusCount) {
            const pos = this.safePosition(150);
            this.viruses.push(new Virus(pos.x, pos.y));
        }
    }

    moveOwner(owner, dt) {
        for (const cell of owner.cells) {
            const dx = owner.targetX - cell.x;
            const dy = owner.targetY - cell.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1) {
                const factor = Math.min(1, dist / Math.max(cell.radius, 30));
                const speed = speedForMass(cell.mass) * factor * dt;
                cell.x += (dx / dist) * speed;
                cell.y += (dy / dist) * speed;
            }
            cell.x += cell.boostX * dt;
            cell.y += cell.boostY * dt;
            const decay = Math.pow(BOOST_DECAY, dt);
            cell.boostX *= decay;
            cell.boostY *= decay;
            cell.x = clamp(cell.x, 0, this.size);
            cell.y = clamp(cell.y, 0, this.size);
        }
    }

    moveProjectiles(dt) {
        const decay = Math.pow(BOOST_DECAY, dt);
        for (const item of [...this.ejected, ...this.viruses]) {
            if (Math.abs(item.vx) + Math.abs(item.vy) < 0.05) {
                continue;
            }
            item.x = clamp(item.x + item.vx * dt, 0, this.size);
            item.y = clamp(item.y + item.vy * dt, 0, this.size);
            item.vx *= decay;
            item.vy *= decay;
        }
    }

    resolveOwnCells(owner) {
        const cells = owner.cells;
        for (let i = 0; i < cells.length; i++) {
            for (let j = i + 1; j < cells.length; j++) {
                const a = cells[i];
                const b = cells[j];
                if (a.mass === 0 || b.mass === 0) {
                    continue;
                }
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy) || 0.01;
                const ra = a.radius;
                const rb = b.radius;
                const mergeable = a.canMerge(this.now) && b.canMerge(this.now);
                if (mergeable) {
                    if (dist < Math.max(ra, rb)) {
                        const big = a.mass >= b.mass ? a : b;
                        const small = big === a ? b : a;
                        big.mass += small.mass;
                        small.mass = 0;
                    }
                    continue;
                }
                const overlap = ra + rb - dist;
                if (overlap > 0) {
                    const boosting = Math.hypot(a.boostX, a.boostY) > 3 || Math.hypot(b.boostX, b.boostY) > 3;
                    const push = overlap * (boosting ? 0.05 : 0.5);
                    const total = a.mass + b.mass;
                    a.x -= (dx / dist) * push * (b.mass / total);
                    a.y -= (dy / dist) * push * (b.mass / total);
                    b.x += (dx / dist) * push * (a.mass / total);
                    b.y += (dy / dist) * push * (a.mass / total);
                }
            }
        }
        owner.cells = cells.filter((cell) => cell.mass > 0);
    }

    eatFood() {
        for (const owner of this.owners) {
            for (const cell of owner.cells) {
                const r = cell.radius;
                const r2 = r * r;
                for (let i = this.food.length - 1; i >= 0; i--) {
                    const food = this.food[i];
                    const dx = food.x - cell.x;
                    if (dx > r || dx < -r) {
                        continue;
                    }
                    const dy = food.y - cell.y;
                    if (dx * dx + dy * dy < r2) {
                        cell.mass += food.mass;
                        this.food[i] = this.food[this.food.length - 1];
                        this.food.pop();
                        if (owner === this.player) {
                            this.listeners.foodEaten(food.mass);
                        }
                    }
                }
            }
        }
    }

    eatEjected() {
        for (let i = this.ejected.length - 1; i >= 0; i--) {
            const pellet = this.ejected[i];
            let eaten = false;
            for (const virus of this.viruses) {
                if (distance(pellet, virus) < virus.radius) {
                    this.feedVirus(virus, pellet);
                    eaten = true;
                    break;
                }
            }
            if (!eaten) {
                outer:
                for (const owner of this.owners) {
                    if (owner.id === pellet.ownerId && this.now - pellet.createdAt < 600) {
                        continue;
                    }
                    for (const cell of owner.cells) {
                        if (cell.mass > EJECT_MASS * EAT_RATIO && distance(cell, pellet) < cell.radius) {
                            cell.mass += pellet.mass;
                            eaten = true;
                            if (owner === this.player) {
                                this.listeners.foodEaten(pellet.mass);
                            }
                            break outer;
                        }
                    }
                }
            }
            if (eaten) {
                this.ejected.splice(i, 1);
            }
        }
    }

    feedVirus(virus, pellet) {
        virus.fed += 1;
        virus.mass += pellet.mass * 0.6;
        if (virus.fed >= VIRUS_MAX_FEED) {
            virus.fed = 0;
            virus.mass = VIRUS_MASS;
            const len = Math.hypot(pellet.vx, pellet.vy) || 1;
            const child = new Virus(virus.x, virus.y);
            child.vx = (pellet.vx / len) * 26;
            child.vy = (pellet.vy / len) * 26;
            this.viruses.push(child);
        }
    }

    eatViruses() {
        for (let v = this.viruses.length - 1; v >= 0; v--) {
            const virus = this.viruses[v];
            const vr = virus.radius;
            let consumed = false;
            for (const owner of this.owners) {
                for (const cell of owner.cells) {
                    if (cell.mass > virus.mass * 1.33 && distance(cell, virus) < cell.radius - vr * 0.4) {
                        cell.mass += virus.mass;
                        this.popCell(owner, cell);
                        consumed = true;
                        break;
                    }
                }
                if (consumed) {
                    break;
                }
            }
            if (consumed) {
                this.viruses.splice(v, 1);
            }
        }
    }

    popCell(owner, cell) {
        const slots = MAX_CELLS - owner.cells.length;
        if (slots <= 0) {
            return;
        }
        const pieces = Math.min(slots, Math.max(3, Math.floor(cell.mass / 40)));
        const pieceMass = cell.mass / (pieces + 1);
        cell.mass = pieceMass;
        const mergeAt = this.now + mergeDelayMs(pieceMass * (pieces + 1));
        cell.mergeAt = Math.max(cell.mergeAt, mergeAt);
        for (let i = 0; i < pieces; i++) {
            const angle = (Math.PI * 2 * i) / pieces + Math.random() * 0.3;
            const piece = new Cell(owner, cell.x, cell.y, pieceMass);
            const boost = 10 + massToRadius(pieceMass) * 0.1;
            piece.boostX = Math.cos(angle) * boost;
            piece.boostY = Math.sin(angle) * boost;
            piece.mergeAt = mergeAt;
            owner.cells.push(piece);
        }
    }

    eatCells() {
        const all = [];
        for (const owner of this.owners) {
            for (const cell of owner.cells) {
                all.push(cell);
            }
        }
        all.sort((a, b) => b.mass - a.mass);
        for (let i = 0; i < all.length; i++) {
            const eater = all[i];
            if (eater.mass === 0) {
                continue;
            }
            for (let j = i + 1; j < all.length; j++) {
                const prey = all[j];
                if (prey.mass === 0 || prey.owner === eater.owner) {
                    continue;
                }
                if (eater.mass < prey.mass * EAT_RATIO) {
                    continue;
                }
                if (distance(eater, prey) < eater.radius - prey.radius * 0.4) {
                    eater.mass += prey.mass;
                    prey.mass = 0;
                    if (eater.owner === this.player) {
                        this.listeners.cellEaten(prey);
                    }
                }
            }
        }
        for (const owner of this.owners) {
            owner.cells = owner.cells.filter((cell) => cell.mass > 0);
        }
    }

    decay(dt) {
        const factor = DECAY_PER_SECOND * (dt / 60);
        for (const owner of this.owners) {
            for (const cell of owner.cells) {
                if (cell.mass > DECAY_MIN_MASS) {
                    cell.mass -= cell.mass * factor;
                }
            }
        }
    }

    cleanupDead(now) {
        for (const owner of this.owners) {
            if (owner.alive && owner.cells.length === 0) {
                owner.alive = false;
                if (owner.isBot) {
                    this.respawnQueue.push({ name: owner.name, at: now + BOT_RESPAWN_MS + Math.random() * 3000 });
                    this.brains.delete(owner.id);
                }
            }
        }
        this.owners = this.owners.filter((owner) => owner.alive || owner === this.player);
    }

    respawn(now) {
        const ready = this.respawnQueue.filter((entry) => entry.at <= now);
        this.respawnQueue = this.respawnQueue.filter((entry) => entry.at > now);
        for (const entry of ready) {
            this.spawnBot(entry.name, false);
        }
    }

    leaderboard() {
        return this.owners
            .filter((owner) => owner.cells.length > 0)
            .map((owner) => ({ name: owner.name, mass: owner.totalMass, isPlayer: owner === this.player }))
            .sort((a, b) => b.mass - a.mass);
    }
}
