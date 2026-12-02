import { darker } from "./entities.js";

const GRID_STEP = 50;

export class Renderer {
    constructor(canvas, minimap) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.minimap = minimap;
        this.minimapCtx = minimap.getContext("2d");
        this.resize();
        window.addEventListener("resize", () => this.resize());
    }

    resize() {
        const ratio = window.devicePixelRatio || 1;
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width * ratio;
        this.canvas.height = this.height * ratio;
        this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    render(world, camera) {
        const ctx = this.ctx;
        ctx.save();
        ctx.fillStyle = "#f2fbff";
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.translate(this.width / 2, this.height / 2);
        ctx.scale(camera.scale, camera.scale);
        ctx.translate(-camera.x, -camera.y);

        const view = this.visibleBounds(camera);
        this.drawGrid(ctx, world, view);

        for (const food of world.food) {
            if (this.inView(food, view)) {
                this.drawCircle(ctx, food.x, food.y, food.radius, food.color);
            }
        }
        for (const pellet of world.ejected) {
            if (this.inView(pellet, view)) {
                this.drawCircle(ctx, pellet.x, pellet.y, pellet.radius, pellet.color, darker(pellet.color), 3);
            }
        }

        const cells = [];
        for (const owner of world.owners) {
            for (const cell of owner.cells) {
                if (this.inView(cell, view, cell.radius)) {
                    cells.push(cell);
                }
            }
        }
        const virusesOnTop = [];
        for (const virus of world.viruses) {
            if (this.inView(virus, view, virus.radius)) {
                virusesOnTop.push(virus);
            }
        }

        const drawables = [
            ...cells.map((cell) => ({ mass: cell.mass, draw: () => this.drawCell(ctx, cell, world.player) })),
            ...virusesOnTop.map((virus) => ({ mass: virus.mass * 1.3, draw: () => this.drawVirus(ctx, virus) })),
        ];
        drawables.sort((a, b) => a.mass - b.mass);
        for (const item of drawables) {
            item.draw();
        }

        ctx.restore();
        this.drawMinimap(world, camera);
    }

    visibleBounds(camera) {
        const halfW = this.width / 2 / camera.scale;
        const halfH = this.height / 2 / camera.scale;
        return { left: camera.x - halfW, right: camera.x + halfW, top: camera.y - halfH, bottom: camera.y + halfH };
    }

    inView(item, view, margin = 20) {
        return item.x + margin > view.left && item.x - margin < view.right
            && item.y + margin > view.top && item.y - margin < view.bottom;
    }

    drawGrid(ctx, world, view) {
        ctx.strokeStyle = "rgba(0, 0, 0, 0.13)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        const startX = Math.max(0, Math.floor(view.left / GRID_STEP) * GRID_STEP);
        const endX = Math.min(world.size, view.right);
        const startY = Math.max(0, Math.floor(view.top / GRID_STEP) * GRID_STEP);
        const endY = Math.min(world.size, view.bottom);
        for (let x = startX; x <= endX; x += GRID_STEP) {
            ctx.moveTo(x, Math.max(0, view.top));
            ctx.lineTo(x, endY);
        }
        for (let y = startY; y <= endY; y += GRID_STEP) {
            ctx.moveTo(Math.max(0, view.left), y);
            ctx.lineTo(endX, y);
        }
        ctx.stroke();
        ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
        ctx.lineWidth = 4;
        ctx.strokeRect(0, 0, world.size, world.size);
    }

    drawCircle(ctx, x, y, r, fill, stroke, lineWidth) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
            ctx.lineWidth = lineWidth;
            ctx.strokeStyle = stroke;
            ctx.stroke();
        }
    }

    drawCell(ctx, cell, player) {
        const r = cell.radius;
        const color = cell.owner.color;
        this.drawCircle(ctx, cell.x, cell.y, r, color, darker(color), Math.max(3, r * 0.06));
        if (r < 18) {
            return;
        }
        const fontSize = Math.max(12, r * 0.45);
        ctx.font = `bold ${fontSize}px Ubuntu, "Segoe UI", Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = Math.max(2, fontSize * 0.12);
        ctx.strokeStyle = "#000";
        ctx.fillStyle = "#fff";
        ctx.strokeText(cell.owner.name, cell.x, cell.y);
        ctx.fillText(cell.owner.name, cell.x, cell.y);
        if (cell.owner === player && r > 30) {
            const massSize = fontSize * 0.6;
            ctx.font = `bold ${massSize}px Ubuntu, "Segoe UI", Arial, sans-serif`;
            const text = Math.floor(cell.mass).toString();
            ctx.strokeText(text, cell.x, cell.y + fontSize * 0.85);
            ctx.fillText(text, cell.x, cell.y + fontSize * 0.85);
        }
    }

    drawVirus(ctx, virus) {
        const r = virus.radius;
        const spikes = 40;
        ctx.beginPath();
        for (let i = 0; i <= spikes * 2; i++) {
            const angle = (Math.PI * i) / spikes;
            const radius = i % 2 === 0 ? r : r * 0.92;
            const px = virus.x + Math.cos(angle) * radius;
            const py = virus.y + Math.sin(angle) * radius;
            if (i === 0) {
                ctx.moveTo(px, py);
            } else {
                ctx.lineTo(px, py);
            }
        }
        ctx.closePath();
        ctx.fillStyle = "rgba(51, 255, 51, 0.85)";
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#22bb22";
        ctx.stroke();
    }

    drawMinimap(world, camera) {
        const ctx = this.minimapCtx;
        const size = this.minimap.width;
        const scale = size / world.size;
        ctx.clearRect(0, 0, size, size);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
        ctx.lineWidth = 1;
        const view = this.visibleBounds(camera);
        ctx.strokeRect(view.left * scale, view.top * scale, (view.right - view.left) * scale, (view.bottom - view.top) * scale);
        for (const cell of world.player.cells) {
            ctx.beginPath();
            ctx.arc(cell.x * scale, cell.y * scale, Math.max(2, cell.radius * scale), 0, Math.PI * 2);
            ctx.fillStyle = world.player.color;
            ctx.fill();
        }
    }
}
