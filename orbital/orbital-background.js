"use strict";

// Shared, non-repeating background for the website and the Piku screens.
(() => {
    const seed = (() => {
        if (window.crypto?.getRandomValues) {
            const value = new Uint32Array(1);
            window.crypto.getRandomValues(value);
            return value[0];
        }
        return Math.floor(Math.random() * 0xffffffff);
    })();
    const hash = (n) => {
        n = Math.imul(n ^ seed, 0x45d9f3b);
        n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
        return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    const random = (index) => {
        let state = (hash(index) * 4294967296) >>> 0;
        return () => {
            state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
            return state / 4294967296;
        };
    };
    const chunkWidth = 880;
    const motionRate = 1.8;
    const mesh = Array.from({ length: 9 }, (_, i) =>
        Array.from({ length: 18 }, (_, j) => {
            const lat = -Math.PI / 2 + i * Math.PI / 8;
            const lon = (j + (i % 2) / 2) * Math.PI / 9;
            return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
        }));

    function planet(ctx, x, y, radius, tilt, angle, ringAngle, hasRings) {
        const ca = Math.cos(angle), sa = Math.sin(angle);
        const ct = Math.cos(tilt), st = Math.sin(tilt);
        const rows = mesh.map(row => row.map(([a, b, c]) => {
            const xx = a * ca - c * sa, zz = a * sa + c * ca;
            return [x + radius * xx, y + radius * (b * ct - zz * st), b * st + zz * ct];
        }));
        ctx.lineWidth = .9;
        for (const front of [false, true]) {
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                for (let j = 0; j < 18; j++) {
                    const a = rows[i][j];
                    for (const b of [rows[i][(j + 1) % 18], rows[i + 1][j], rows[i + 1][(j + 1) % 18]]) {
                        if ((a[2] + b[2] > 0) !== front) continue;
                        ctx.moveTo(a[0], a[1]);
                        ctx.lineTo(b[0], b[1]);
                    }
                }
            }
            ctx.strokeStyle = front ? "rgba(181,143,231,.75)" : "rgba(181,143,231,.20)";
            ctx.stroke();
        }
        if (hasRings) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(ringAngle);
            ctx.strokeStyle = "rgba(232,188,113,.65)";
            for (const scale of [1.26, 1.4, 1.52]) {
                ctx.beginPath();
                ctx.ellipse(0, 0, radius * scale, radius * scale * .24, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    function satellite(ctx, x, y, size, angle) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(size / 70, size / 70);
        ctx.strokeStyle = "rgba(184,147,229,.65)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(-9, -11, 18, 22);
        ctx.moveTo(-9, -11); ctx.lineTo(9, 11);
        ctx.moveTo(-9, 0); ctx.lineTo(-15, 0);
        ctx.moveTo(9, 0); ctx.lineTo(15, 0);
        ctx.moveTo(0, -11); ctx.lineTo(0, -22);
        ctx.moveTo(-5, -24); ctx.lineTo(0, -20); ctx.lineTo(5, -24);
        for (const start of [-42, 15]) {
            ctx.rect(start, -13, 27, 26);
            for (let col = 0; col < 3; col++) {
                const px = start + col * 9;
                ctx.moveTo(px, -13); ctx.lineTo(px + 9, 13);
                ctx.moveTo(px, 0); ctx.lineTo(px + 9, 0);
                ctx.moveTo(px, -13); ctx.lineTo(px, 13);
            }
        }
        ctx.stroke();
        ctx.restore();
    }

    function draw(ctx, width, height, travel, time) {
        // Scale the shared background clock and travel distance for every
        // screen, including the game, without changing gameplay speed.
        travel = origin + (travel - origin) * motionRate;
        time *= motionRate;
        const first = Math.floor(travel / chunkWidth) - 1;
        const count = Math.ceil(width / chunkWidth) + 3;
        ctx.save();
        // A continuous irregular network crosses chunk boundaries.
        const point = (col, row) => [
            col * 110 - travel + (hash(col * 137 + row * 43) - .5) * 55,
            height * (row / 8 + (hash(col * 331 + row * 71) - .5) * .065)
        ];
        const colStart = Math.floor(travel / 110) - 1;
        const colEnd = Math.ceil((travel + width) / 110) + 1;
        ctx.lineWidth = .8;
        ctx.beginPath();
        for (let col = colStart; col < colEnd; col++) {
            for (let row = 0; row <= 8; row++) {
                const a = point(col, row);
                const b = point(col + 1, row);
                if (hash(col * 47 + row * 89) > .35) {
                    ctx.moveTo(...a); ctx.lineTo(...b);
                }
                if (row < 8 && hash(col * 79 + row * 31) > .28) {
                    const c = point(col, row + 1);
                    ctx.moveTo(...a); ctx.lineTo(...c);
                    if (hash(col * 29 + row * 97) > .3) {
                        const d = point(col + 1, row + 1);
                        ctx.moveTo(...a); ctx.lineTo(...d);
                    }
                }
            }
        }
        ctx.strokeStyle = "rgba(151,108,199,.20)";
        ctx.stroke();
        for (let col = colStart; col <= colEnd; col++) {
            for (let row = 0; row <= 8; row++) {
                if (hash(col * 101 + row * 17) < .43) continue;
                const [x, y] = point(col, row);
                ctx.fillStyle = "rgba(194,155,238,.52)";
                ctx.beginPath(); ctx.arc(x, y, 1.45, 0, Math.PI * 2); ctx.fill();
            }
        }
        for (let chunk = first; chunk < first + count; chunk++) {
            const rng = random(chunk * 7919 + 41);
            const left = chunk * chunkWidth - travel;
            for (let i = 0; i < 45; i++) {
                const x = left + rng() * chunkWidth, y = rng() * height;
                ctx.fillStyle = rng() > .8 ? "rgba(239,194,119,.62)" : "rgba(207,176,248,.56)";
                ctx.beginPath(); ctx.arc(x, y, .55 + rng() * 1.25, 0, Math.PI * 2); ctx.fill();
            }
            const planetCount = rng() < .25 ? 0 : rng() < .75 ? 1 : 2;
            for (let i = 0; i < planetCount; i++) {
                const x = left + chunkWidth * ((i + .25 + rng() * .5) / planetCount);
                const y = height * (.14 + rng() * .72);
                const radius = Math.min(height * .16, 34 + rng() * 66);
                const tilt = -.65 + rng() * 1.3;
                const phase = rng() * Math.PI * 2;
                const speed = (Math.PI * 2) / (38 + rng() * 35);
                const ringAngle = -.8 + rng() * 1.6;
                const rings = rng() < .32;
                planet(ctx, x, y, radius, tilt, phase + time * speed, ringAngle, rings);
            }
            if (rng() < .38) {
                satellite(ctx, left + rng() * chunkWidth, height * (.18 + rng() * .64),
                    44 + rng() * 35, -.9 + rng() * 1.8);
            }
        }
        ctx.restore();
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const origin = hash(918273) * 100000;
    const canvases = new Set();
    let frame = 0;
    let lastPaint = 0;
    function attach(parent) {
        const canvas = document.createElement("canvas");
        canvas.className = "orbital-background-canvas";
        canvas.setAttribute("aria-hidden", "true");
        parent.prepend(canvas);
        canvases.add(canvas);
        return canvas;
    }
    function paint(time) {
        frame = 0;
        if (document.hidden) return;
        if (time - lastPaint >= 30 || !lastPaint) {
            lastPaint = time;
            for (const canvas of canvases) {
                if (!canvas.isConnected) { canvases.delete(canvas); continue; }
                if (canvas.parentElement?.classList.contains("piku-flight-visible")) continue;
                if (canvas.parentElement === document.body && document.documentElement.classList.contains("piku-game-active")) continue;
                const width = window.innerWidth, height = window.innerHeight;
                const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
                const pw = Math.round(width * ratio), ph = Math.round(height * ratio);
                if (canvas.width !== pw || canvas.height !== ph) {
                    canvas.width = pw; canvas.height = ph;
                }
                const ctx = canvas.getContext("2d");
                if (!ctx) continue;
                ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
                ctx.clearRect(0, 0, width, height);
                const seconds = motion.matches ? 0 : time / 1000;
                draw(ctx, width, height, origin + seconds * 12, seconds);
            }
        }
        if (!motion.matches) frame = requestAnimationFrame(paint);
    }
    const refresh = () => {
        if (frame) cancelAnimationFrame(frame);
        lastPaint = 0;
        frame = requestAnimationFrame(paint);
    };
    window.OrbitalBackground = { attach, draw, origin, motion, refresh };
    document.addEventListener("DOMContentLoaded", () => {
        if (!document.createElement("canvas").getContext("2d")) return;
        attach(document.body);
        document.documentElement.classList.add("orbital-background-ready");
        refresh();
    });
    window.addEventListener("resize", refresh, { passive: true });
    document.addEventListener("visibilitychange", refresh);
    motion.addEventListener?.("change", refresh);
})();
