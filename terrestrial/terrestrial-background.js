"use strict";

// Shared terrain mesh for the site and Piku. The cursor leaves short wheel tracks.
(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(pointer: fine)");
    const canvases = new Set();
    const origin = 2400;
    const hash = (x, y) => {
        const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        return n - Math.floor(n);
    };
    function draw(ctx, width, height, travel, time) {
        const spacing = Math.max(55, Math.min(105, width / 11));
        const first = Math.floor(travel / spacing) - 2;
        const last = Math.ceil((travel + width) / spacing) + 2;
        const point = (col, row) => {
            const x = col * spacing - travel;
            const ridge = Math.sin(col * .49 + row * .42 + time * .09) * .48 +
                Math.cos(col * .23 - row * .72) * .3 + Math.sin(col * .13 + row * .9) * .22;
            return [x + row * spacing * .35 + (hash(col, row) - .5) * spacing * .14,
                height * (.13 + row * .12) - ridge * height * .10];
        };
        ctx.save();
        ctx.lineWidth = .85;
        ctx.beginPath();
        for (let col = first; col < last; col++) {
            for (let row = 0; row < 8; row++) {
                const a = point(col, row), b = point(col + 1, row), c = point(col, row + 1);
                ctx.moveTo(...a); ctx.lineTo(...b);
                ctx.moveTo(...a); ctx.lineTo(...c);
                if ((col + row) % 2 === 0) {
                    ctx.moveTo(...a); ctx.lineTo(...point(col + 1, row + 1));
                }
            }
        }
        ctx.strokeStyle = "rgba(155,66,255,.42)";
        ctx.stroke();
        for (let col = first; col <= last; col++) {
            for (let row = 0; row <= 8; row++) {
                const [x,y] = point(col, row);
                ctx.fillStyle = hash(col + 7, row) > .84 ? "rgba(242,182,0,.8)" : "rgba(183,131,255,.58)";
                ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
    }
    function attach(parent) {
        const canvas = document.createElement("canvas");
        canvas.className = "terrestrial-background-canvas";
        canvas.setAttribute("aria-hidden", "true");
        parent.prepend(canvas);
        canvases.add(canvas);
        return canvas;
    }
    let frame = 0, lastPaint = 0;
    function paint(time) {
        frame = 0;
        if (document.hidden) return;
        if (!lastPaint || time - lastPaint >= 40) {
            lastPaint = time;
            for (const canvas of canvases) {
                if (!canvas.isConnected) { canvases.delete(canvas); continue; }
                if (canvas.parentElement?.classList.contains("piku-flight-visible") ||
                    (canvas.parentElement === document.body && document.documentElement.classList.contains("piku-game-active"))) continue;
                const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio || 1, 1.25);
                if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
                    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
                }
                const ctx = canvas.getContext("2d");
                if (!ctx) continue;
                ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
                ctx.clearRect(0, 0, w, h);
                const seconds = motion.matches ? 0 : time / 1000;
                draw(ctx, w, h, origin + seconds * 8, seconds);
            }
        }
        if (!motion.matches) frame = requestAnimationFrame(paint);
    }
    function refresh() {
        if (frame) cancelAnimationFrame(frame);
        lastPaint = 0;
        frame = requestAnimationFrame(paint);
    }
    window.TerrestrialBackground = { attach, draw, origin, motion, refresh };
    document.addEventListener("DOMContentLoaded", () => {
        if (!document.createElement("canvas").getContext("2d")) return;
        attach(document.body);
        document.documentElement.classList.add("terrestrial-background-ready");
        refresh();

        const canvas = document.createElement("canvas");
        canvas.className = "terrain-track-cursor";
        canvas.setAttribute("aria-hidden", "true");
        document.body.append(canvas);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const tracks = [];
        let previous = null, cursorFrame = 0, width = 0, height = 0;
        function clear() {
            if (cursorFrame) cancelAnimationFrame(cursorFrame);
            cursorFrame = 0; tracks.length = 0; previous = null;
            ctx.clearRect(0, 0, width, height);
        }
        function resize() {
            clear();
            width = innerWidth; height = innerHeight;
            const ratio = Math.min(devicePixelRatio || 1, 1.5);
            canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        }
        function render(time) {
            cursorFrame = 0;
            if (motion.matches || !fine.matches || document.hidden) { clear(); return; }
            ctx.clearRect(0, 0, width, height);
            while (tracks.length && time - tracks[0].time > 680) tracks.shift();
            for (const track of tracks) {
                const alpha = Math.max(0, 1 - (time - track.time) / 680) * .72;
                ctx.save(); ctx.translate(track.x, track.y); ctx.rotate(track.angle);
                ctx.strokeStyle = `rgba(242,182,0,${alpha})`;
                ctx.lineWidth = 1.5;
                for (const side of [-1, 1]) {
                    const y = side * 5;
                    ctx.beginPath(); ctx.moveTo(-3, y - 1.8); ctx.lineTo(2, y + 1.8); ctx.stroke();
                }
                ctx.restore();
            }
            if (tracks.length) cursorFrame = requestAnimationFrame(render);
        }
        document.addEventListener("pointermove", event => {
            if (motion.matches || !fine.matches || event.pointerType === "touch") return;
            const point = { x: event.clientX, y: event.clientY };
            if (!previous) { previous = point; return; }
            const dx = point.x - previous.x, dy = point.y - previous.y;
            const distance = Math.hypot(dx, dy);
            if (distance < 8) return;
            const steps = Math.min(35, Math.ceil(distance / 8));
            for (let i = 1; i <= steps; i++) {
                tracks.push({ x: previous.x + dx * i / steps, y: previous.y + dy * i / steps,
                    angle: Math.atan2(dy, dx), time: performance.now() });
            }
            if (tracks.length > 180) tracks.splice(0, tracks.length - 180);
            previous = point;
            if (!cursorFrame) cursorFrame = requestAnimationFrame(render);
        }, { passive: true, capture: true });
        document.documentElement.addEventListener("pointerleave", clear);
        document.addEventListener("visibilitychange", clear);
        addEventListener("resize", resize, { passive: true });
        motion.addEventListener?.("change", clear);
        fine.addEventListener?.("change", clear);
        resize();
    });
    addEventListener("resize", refresh, { passive: true });
    document.addEventListener("visibilitychange", refresh);
    motion.addEventListener?.("change", refresh);
})();
