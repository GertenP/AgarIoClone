export const START_MASS = 20;
export const MIN_SPLIT_MASS = 36;
export const MIN_EJECT_MASS = 36;
export const EJECT_COST = 16;
export const EJECT_MASS = 13;
export const MAX_CELLS = 16;
export const FOOD_MASS = 1;
export const FOOD_RADIUS = 9;
export const EJECT_RADIUS = 16;
export const VIRUS_MASS = 100;
export const VIRUS_MAX_FEED = 7;
export const EAT_RATIO = 1.25;
export const DECAY_PER_SECOND = 0.002;
export const DECAY_MIN_MASS = 60;

let nextId = 1;

export function newId() {
    return nextId++;
}

export function massToRadius(mass) {
    return Math.sqrt(mass) * 10;
}

export function speedForMass(mass) {
    return 6.0 * Math.pow(mass, -0.22);
}

export function mergeDelayMs(mass) {
    return 10000 + mass * 20;
}

export function randomColor() {
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 70%, 50%)`;
}

export function darker(color) {
    return color.replace(/(\d+)%\)$/, (_, light) => `${Math.max(0, Number(light) - 15)}%)`);
}

export function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

export class Cell {
    constructor(owner, x, y, mass) {
        this.id = newId();
        this.owner = owner;
        this.x = x;
        this.y = y;
        this.mass = mass;
        this.boostX = 0;
        this.boostY = 0;
        this.mergeAt = 0;
    }

    get radius() {
        return massToRadius(this.mass);
    }

    canMerge(now) {
        return now >= this.mergeAt;
    }
}

export class Owner {
    constructor(name, color, isBot) {
        this.id = newId();
        this.name = name;
        this.color = color;
        this.isBot = isBot;
        this.cells = [];
        this.targetX = 0;
        this.targetY = 0;
        this.alive = true;
    }

    get totalMass() {
        return this.cells.reduce((sum, cell) => sum + cell.mass, 0);
    }

    get largestCell() {
        return this.cells.reduce((best, cell) => (!best || cell.mass > best.mass ? cell : best), null);
    }

    get center() {
        const total = this.totalMass;
        if (total === 0) {
            return { x: this.targetX, y: this.targetY };
        }
        let x = 0;
        let y = 0;
        for (const cell of this.cells) {
            x += cell.x * cell.mass;
            y += cell.y * cell.mass;
        }
        return { x: x / total, y: y / total };
    }
}

export class Food {
    constructor(x, y) {
        this.id = newId();
        this.x = x;
        this.y = y;
        this.mass = FOOD_MASS;
        this.radius = FOOD_RADIUS;
        this.color = randomColor();
    }
}

export class Ejected {
    constructor(x, y, vx, vy, color, ownerId, now) {
        this.id = newId();
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.mass = EJECT_MASS;
        this.radius = EJECT_RADIUS;
        this.color = color;
        this.ownerId = ownerId;
        this.createdAt = now;
    }
}

export class Virus {
    constructor(x, y) {
        this.id = newId();
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.mass = VIRUS_MASS;
        this.fed = 0;
    }

    get radius() {
        return massToRadius(this.mass) * 0.9;
    }
}
