import { EAT_RATIO, MAX_CELLS, MIN_SPLIT_MASS, VIRUS_MASS, distance } from "./entities.js";

export const BOT_NAMES = [
    "Blobby", "Nom Nom", "Tallinn", "Pixel", "Sputnik", "Kringel", "Mochi", "Vortex", "Bubbles",
    "Kana", "Ninja", "Doge", "Comet", "Pelmeen", "Atom", "Gulp", "Viking", "Sirup", "Hunter",
    "Kilu", "Orbit", "Shadow", "Mango", "Rocket", "Plankton", "Titan", "Siil", "Nova", "Zigzag",
    "Kohuke", "Echo", "Neutron", "Waffle", "Polar", "Blink", "Karu", "Rebel", "Saturn", "Puff",
];

const THINK_INTERVAL_MS = 180;

export class BotBrain {
    constructor(owner, world) {
        this.owner = owner;
        this.world = world;
        this.nextThinkAt = 0;
        this.wanderX = Math.random() * world.size;
        this.wanderY = Math.random() * world.size;
        this.courage = 0.6 + Math.random() * 0.8;
    }

    think(now) {
        if (now < this.nextThinkAt || this.owner.cells.length === 0) {
            return;
        }
        this.nextThinkAt = now + THINK_INTERVAL_MS + Math.random() * 120;

        const main = this.owner.largestCell;
        const view = main.radius * 5 + 450;

        let fleeX = 0;
        let fleeY = 0;
        let threatened = false;
        let prey = null;
        let preyScore = 0;

        for (const other of this.world.owners) {
            if (other === this.owner) {
                continue;
            }
            for (const cell of other.cells) {
                const d = distance(main, cell);
                if (d > view + cell.radius) {
                    continue;
                }
                if (cell.mass > main.mass * EAT_RATIO) {
                    const danger = cell.radius + 220 * this.courage + (cell.mass > main.mass * 2.6 ? 300 : 0);
                    if (d < danger + main.radius) {
                        const weight = 1 / Math.max(d - cell.radius, 1);
                        fleeX += (main.x - cell.x) * weight;
                        fleeY += (main.y - cell.y) * weight;
                        threatened = true;
                    }
                } else if (main.mass > cell.mass * EAT_RATIO) {
                    const score = cell.mass / Math.max(d, 1);
                    if (score > preyScore) {
                        preyScore = score;
                        prey = cell;
                    }
                }
            }
        }

        if (threatened) {
            const len = Math.hypot(fleeX, fleeY) || 1;
            this.owner.targetX = main.x + (fleeX / len) * 600;
            this.owner.targetY = main.y + (fleeY / len) * 600;
            this.avoidWalls(main);
            return;
        }

        if (prey) {
            this.owner.targetX = prey.x;
            this.owner.targetY = prey.y;
            this.trySplitKill(main, prey);
            return;
        }

        const food = this.findFood(main, view);
        if (food) {
            this.owner.targetX = food.x;
            this.owner.targetY = food.y;
            return;
        }

        if (Math.hypot(this.wanderX - main.x, this.wanderY - main.y) < 100) {
            this.wanderX = Math.random() * this.world.size;
            this.wanderY = Math.random() * this.world.size;
        }
        this.owner.targetX = this.wanderX;
        this.owner.targetY = this.wanderY;
    }

    findFood(main, view) {
        let best = null;
        let bestScore = 0;
        const avoidViruses = main.mass > VIRUS_MASS * 1.3;
        const consider = (item) => {
            const d = distance(main, item);
            if (d > view) {
                return;
            }
            if (avoidViruses && this.nearVirus(item, main.radius)) {
                return;
            }
            const score = item.mass / (d + 30);
            if (score > bestScore) {
                bestScore = score;
                best = item;
            }
        };
        for (const item of this.world.food) {
            consider(item);
        }
        for (const item of this.world.ejected) {
            consider(item);
        }
        return best;
    }

    nearVirus(point, radius) {
        for (const virus of this.world.viruses) {
            if (distance(point, virus) < virus.radius + radius * 0.8) {
                return true;
            }
        }
        return false;
    }

    trySplitKill(main, prey) {
        if (this.owner.cells.length >= 2 || this.owner.cells.length >= MAX_CELLS) {
            return;
        }
        if (main.mass < MIN_SPLIT_MASS || main.mass / 2 < prey.mass * EAT_RATIO) {
            return;
        }
        const d = distance(main, prey);
        if (d < main.radius * 3.5 && d > main.radius * 0.5 && Math.random() < 0.35 * this.courage) {
            this.world.split(this.owner);
        }
    }

    avoidWalls(main) {
        const margin = main.radius + 50;
        const size = this.world.size;
        if (main.x < margin || main.x > size - margin) {
            this.owner.targetY += main.y < size / 2 ? 400 : -400;
        }
        if (main.y < margin || main.y > size - margin) {
            this.owner.targetX += main.x < size / 2 ? 400 : -400;
        }
    }
}
