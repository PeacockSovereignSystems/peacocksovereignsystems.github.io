"use strict";

/* PIKU’S TERRATRAIL. Native Canvas game; no engine or external asset requests. */
(() => {
    const BEST_KEY = "peacock-terrestrial-empire-piku-best";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let activeGame = null;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const mod = (value, divisor) => ((value % divisor) + divisor) % divisor;
    const formatScore = (value) => {
        try { return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value); }
        catch { return value.toString(); }
    };
    const readBest = () => {
        try {
            const value = window.localStorage.getItem(BEST_KEY) || "0";
            return /^\d+$/.test(value) ? BigInt(value) : 0n;
        } catch { return 0n; }
    };
    const writeBest = (value) => {
        try { window.localStorage.setItem(BEST_KEY, value.toString()); } catch { /* Keep the run playable when storage is blocked. */ }
    };

    /* Side profile of the official peacock graph mark: edges and consensus nodes only. */
    const drawPiku = (ctx, mood, time, angerAmount = 0) => {
        const angry = mood === "angry";
        const happy = mood === "happy";
        const surprised = mood === "surprised" || mood === "failure";
        const anger = angry ? clamp(angerAmount, 0, 1) : 0;
        const tailRaise = happy ? -3 : 0;
        const anchor = { x: -3, y: -7 };
        const tips = [[-57, -28], [-62, -14], [-65, 0], [-59, 15], [-48, 25]];
        ctx.save();
        ctx.strokeStyle = happy ? "#f8d65c" : "#edb91f";
        ctx.fillStyle = happy ? "#f8d65c" : "#edb91f";
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        tips.forEach(([rawX, rawY], index) => {
            const x = anchor.x + (rawX - anchor.x) * (1 - .34 * anger);
            const y = anchor.y + (rawY - anchor.y) * (1 - .2 * anger) + tailRaise;
            const midX = anchor.x + (x - anchor.x) * .58;
            const midY = anchor.y + (y - anchor.y) * .58;
            ctx.beginPath();
            ctx.moveTo(anchor.x, anchor.y);
            ctx.lineTo(midX, midY);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.fillStyle = index === 2 ? "#b99aff" : happy ? "#f8d65c" : "#f0c431";
            ctx.beginPath();
            ctx.arc(x, y, happy ? 3.4 : 2.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(midX, midY, 1.55, 0, Math.PI * 2);
            ctx.fill();
        });

        // The long center stem and short foot echo the original emblem's body axis.
        ctx.strokeStyle = "#edb91f";
        ctx.lineWidth = 2.35;
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.lineTo(0, 27);
        ctx.moveTo(-9, 28);
        ctx.lineTo(9, 28);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 27, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // A clean, forward-pointing triangular head is the turned side view of the logo's core.
        ctx.strokeStyle = "#f0c431";
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(0, 1);
        ctx.lineTo(19, -7);
        ctx.closePath();
        ctx.stroke();

        // One small graph node reads as the eye; no cartoon pupil or beak is added.
        ctx.fillStyle = angry ? "#d4b4ff" : happy ? "#f8d65c" : "#b99aff";
        ctx.beginPath();
        ctx.arc(7, -7, angry ? 1.25 + (1 - anger) : surprised ? 2.5 : 2.0, 0, Math.PI * 2);
        ctx.fill();

        // Three crest nodes and links extend the graph silhouette above the head.
        const crestLift = angry ? -2.5 * anger : surprised ? -4 : 0;
        const crest = [[-1, -24 + crestLift], [7, -31 + crestLift], [15, -24 + crestLift]];
        ctx.strokeStyle = "#e9b92e";
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        crest.forEach(([x, y]) => { ctx.lineTo(x, y); });
        ctx.stroke();
        crest.forEach(([x, y], index) => {
            ctx.fillStyle = index === 1 && (happy || surprised) ? "#c7a6ff" : "#f2c53c";
            ctx.beginPath();
            ctx.arc(x, y, surprised && index === 1 ? 2.9 : 2.3, 0, Math.PI * 2);
            ctx.fill();
        });

        if (angry) {
            // A small red alert graph keeps the reaction in the same point-and-edge language.
            const pulse = .78 + Math.sin(time * 18) * .12;
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.strokeStyle = "#ef5967";
            ctx.fillStyle = "#ff7881";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(16, -22);
            ctx.lineTo(21, -28);
            ctx.lineTo(27, -24);
            ctx.stroke();
            [[16, -22], [21, -28], [27, -24]].forEach(([x, y]) => {
                ctx.beginPath();
                ctx.arc(x, y, 1.8, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();
        }
        ctx.restore();
    };

    /* Rounded bathyscaphe with a transparent cockpit and visible graph mascot. */
    // Piku's unarmed field rover, with independent wheels and a survey mast.
    const drawRover = (ctx, x, y, scale, mood, time, dust = true, anger = 0) => {
        ctx.save();
        ctx.translate(x, y + Math.sin(time * 13) * .85);
        ctx.scale(scale, scale);
        if (dust) {
            for (let i = 0; i < 7; i++) {
                const dx = -91 - mod(time * 48 + i * 13, 49);
                const dy = 28 + Math.sin(time * 3 + i * 2) * 5;
                ctx.fillStyle = `rgba(211,169,99,${.28 - (i % 3) * .055})`;
                ctx.beginPath(); ctx.arc(dx, dy, 1.2 + i * .22, 0, Math.PI * 2); ctx.fill();
            }
        }
        const wheel = (wx, wy, radius) => {
            ctx.save(); ctx.translate(wx, wy);
            ctx.fillStyle = "#17121e"; ctx.strokeStyle = "#b08bce"; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.rotate(-time * 7);
            ctx.strokeStyle = "#70558e"; ctx.lineWidth = 2;
            for (let i = 0; i < 6; i++) {
                ctx.rotate(Math.PI / 3);
                ctx.beginPath(); ctx.moveTo(0, -radius * .3); ctx.lineTo(0, -radius * .83); ctx.stroke();
            }
            ctx.fillStyle = "#f2b600"; ctx.beginPath(); ctx.arc(0, 0, radius * .25, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        };
        wheel(-50, 18, 17); wheel(57, 18, 17);
        const hull = ctx.createLinearGradient(0, -38, 0, 24);
        hull.addColorStop(0, "#64428a"); hull.addColorStop(.5, "#352049"); hull.addColorStop(1, "#160f23");
        ctx.fillStyle = hull; ctx.strokeStyle = "#b783ff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-89, 5); ctx.lineTo(-73, -19); ctx.lineTo(-26, -29);
        ctx.lineTo(40, -26); ctx.lineTo(84, -5); ctx.lineTo(91, 10); ctx.lineTo(68, 21);
        ctx.lineTo(-68, 21); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#20152f"; ctx.strokeStyle = "#d1a7ff";
        ctx.beginPath(); ctx.moveTo(-32, -23); ctx.quadraticCurveTo(-25, -58, 8, -56);
        ctx.quadraticCurveTo(39, -54, 46, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.translate(4, -30); ctx.scale(.58, .58); drawPiku(ctx, mood, time, anger); ctx.restore();
        ctx.strokeStyle = "#f2b600"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-64, -19); ctx.lineTo(-72, -43); ctx.lineTo(-60, -48); ctx.stroke();
        ctx.fillStyle = "#ffd75b"; ctx.beginPath(); ctx.arc(-60, -48, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(68, -3); ctx.lineTo(84, 1); ctx.stroke();
        wheel(-49, 24, 19); wheel(56, 24, 19);
        ctx.restore();
    };

    const drawSideViewArt = (canvas) => {
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(1, rect.width);
        const height = Math.max(1, rect.height);
        const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.save();
        const scale = Math.min(width / 360, height / 118);
        ctx.translate(width / 2, height / 2 + 2);
        drawRover(ctx, 0, 0, scale, "normal", .25, false);
        ctx.restore();
    };

    const makeRockVertices = (radius, seed) => {
        let value = seed >>> 0;
        const random = () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
        const count = 8;
        return Array.from({ length: count }, (_, i) => {
            const angle = i / count * Math.PI * 2;
            const distance = radius * (.74 + random() * .43);
            return [Math.cos(angle) * distance, Math.sin(angle) * distance];
        });
    };

    // Collision shapes use the same local coordinates as drawRover. Decorative
    // dust, the survey antenna and the glow are deliberately non-solid.
    const roverBody = [[-89,5],[-73,-19],[-26,-29],[40,-26],[84,-5],[91,10],[68,21],[-68,21]];
    const curvePoints = (a, c, b) => Array.from({ length: 12 }, (_, i) => {
        const t = (i + 1) / 12, u = 1 - t;
        return [u*u*a[0] + 2*u*t*c[0] + t*t*b[0], u*u*a[1] + 2*u*t*c[1] + t*t*b[1]];
    });
    const roverCanopy = [[-32,-23], ...curvePoints([-32,-23],[-25,-58],[8,-56]),
        ...curvePoints([8,-56],[39,-54],[46,-24])];
    const roverWheels = [[-49,24,18], [56,24,18]];
    const debrisShapes = [[-.38,.18,.58],[.35,.2,.62],[0,-.32,.67]];
    const debrisPolygons = radius => debrisShapes.map(([dx,dy,size]) =>
        Array.from({ length: 7 }, (_, i) => {
            const angle = i * Math.PI * 2 / 7, r = radius * size;
            return [dx * radius + Math.cos(angle) * r, dy * radius + Math.sin(angle) * r * .72];
        }));
    const insidePolygon = (x, y, polygon) => {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const [ax,ay] = polygon[j], [bx,by] = polygon[i];
            if ((ay > y) !== (by > y) && x < ax + (bx-ax) * (y-ay) / (by-ay)) inside = !inside;
        }
        return inside;
    };
    const circleHitsPolygon = (x, y, radius, polygon) => {
        if (insidePolygon(x, y, polygon)) return true;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const [ax,ay] = polygon[j], [bx,by] = polygon[i];
            const dx = bx-ax, dy = by-ay;
            const t = clamp(((x-ax)*dx + (y-ay)*dy) / (dx*dx + dy*dy || 1), 0, 1);
            if ((x-ax-t*dx)**2 + (y-ay-t*dy)**2 <= radius*radius) return true;
        }
        return false;
    };
    const polygonsHit = (a, b) => {
        if (insidePolygon(a[0][0], a[0][1], b) || insidePolygon(b[0][0], b[0][1], a)) return true;
        const cross = (p,q,r) => (q[0]-p[0])*(r[1]-p[1]) - (q[1]-p[1])*(r[0]-p[0]);
        for (let i = 0, j = a.length - 1; i < a.length; j = i++)
            for (let k = 0, l = b.length - 1; k < b.length; l = k++)
                if (cross(a[j],a[i],b[l])*cross(a[j],a[i],b[k]) < 0 &&
                    cross(b[l],b[k],a[j])*cross(b[l],b[k],a[i]) < 0) return true;
        return false;
    };
    const roverHitsObstacle = (object, dx, dy, scale) => {
        // Convert the obstacle's painted vertices into rover-local coordinates.
        const shapes = object.kind === "rock" ? [object.vertices] : debrisPolygons(object.radius);
        return shapes.some(shape => {
            const local = shape.map(([x,y]) => [(dx+x)/scale, (dy+y)/scale]);
            return polygonsHit(roverBody, local) || polygonsHit(roverCanopy, local) ||
                roverWheels.some(([x,y,r]) => circleHitsPolygon(x,y,r,local));
        });
    };

    class PikuTerrestrialRun {
        constructor() {
            this.abort = new AbortController();
            this.root = null;
            this.mascotTimer = 0;
            this.sideViewCanvas = null;
            this.worldCanvas = null;
            this.worldCtx = null;
            this.backgroundOpacity = parseFloat(getComputedStyle(document.documentElement)
                .getPropertyValue("--terrestrial-background-opacity")) || .22;
            this.playScreen = null;
            this.animationFrame = 0;
            this.lastFrameTime = 0;
            this.resizeObserver = null;
            this.usingResizeObserver = typeof ResizeObserver !== "undefined";
            this.state = "intro";
            this.game = null;
            this.best = readBest();
            this.input = { keys: new Set(), pointers: new Map(), dragPointer: null, dragY: null };
            this.previousOverflow = document.body.style.overflow;
            this.closed = false;
            this.hud = {};
        }

        mount() {
            const node = document.createElement("div");
            node.id = "piku-game-root";
            node.className = "piku-game-root";
            node.setAttribute("role", "dialog");
            node.setAttribute("aria-modal", "true");
            node.setAttribute("aria-labelledby", "piku-dialog-title");
            node.tabIndex = -1;
            node.innerHTML = `
                <div class="piku-shell">
                    <header class="piku-topbar">
                        <img src="assets/logo/icon_dark.png" alt="">
                        <strong>PIKU’S TERRATRAIL</strong>
                        <span>A TINY ROVER. AN EXPANSIVE FIELD.</span>
                    </header>
                    <main class="piku-screen">
                        <section class="piku-intro-screen" data-piku-screen="intro" aria-labelledby="piku-dialog-title">
                            <div class="piku-intro-copy">
                                <p class="piku-kicker">PEACOCK TERRESTRIAL EMPIRE PRESENTS</p>
                                <h1 id="piku-dialog-title">MEET PIKU</h1>
                                <p class="piku-subtitle">The Tiny Captain of the Terrain</p>
                                <div class="piku-introduction">
                                    <p>Meet Piku, the tiniest explorer at Peacock Terrestrial Empire!</p>
                                    <p>He is a curious little peacock with a very big personality. He loves exploring rugged terrain aboard his small survey rover.</p>
                                    <p>Today, he is setting off on another field expedition.</p>
                                    <p>Would you like to join his adventure?</p>
                                </div>
                                <div class="piku-controls-guide" aria-label="Game controls">
                                    <div><strong>KEYBOARD</strong><span>Space / W / ↑ jump · Esc pause</span></div>
                                    <div><strong>TOUCH</strong><span>Tap the game or JUMP to jump over rocks</span></div>
                                </div>
                                <div class="piku-intro-actions">
                                    <button class="piku-button piku-button-primary" type="button" data-action="join">Join the Adventure</button>
                                    <button class="piku-button piku-button-quiet" type="button" data-action="home">Home</button>
                                </div>
                            </div>
                            <div class="piku-intro-art">
                                <div class="piku-front-view-window">
                                    <button class="piku-mascot-button" type="button" data-piku-mascot aria-label="Gently tap Piku to ruffle his feathers">
                                        <svg class="piku-peacock" viewBox="190 160 770 820" role="img" aria-label="The Peacock Terrestrial Empire peacock graph mark, reproduced as gold balls and sticks without the outer ring or wordmark.">
                                            <g class="piku-graph-mark">
                                                <g class="piku-tail-fan" fill="none" stroke="#edb91f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
                                                    <path d="M265 485 475 560 M353 305 495 490 M570 194 570 372 M786 305 644 490 M875 485 664 560" />
                                                    <path d="M538 427 571 510 M571 404 571 510 M606 427 571 510" />
                                                </g>
                                                <g class="piku-mark-nodes" fill="#edb91f">
                                                    <circle cx="265" cy="485" r="14"/><circle cx="353" cy="305" r="14"/><circle cx="570" cy="194" r="14"/><circle cx="786" cy="305" r="14"/><circle cx="875" cy="485" r="14"/>
                                                    <circle cx="538" cy="427" r="12"/><circle cx="571" cy="404" r="12"/><circle cx="606" cy="427" r="12"/>
                                                </g>
                                                <g class="piku-peacock-body" fill="none" stroke="#edb91f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
                                                    <path d="M531 512 H612 L572 590 Z M572 590 V954 M524 954 H620" />
                                                </g>
                                            </g>
                                        </svg>
                                        <span class="piku-huff-emoji" aria-hidden="true">💢</span>
                                        <span class="piku-nose-huff" aria-hidden="true"><i></i><i></i><i></i></span>
                                        <span class="piku-huff-message" aria-hidden="true">Psst… he’s adorable, but don’t make him angry!</span>
                                    </button>
                                </div>
                                <div class="piku-side-view-window">
                                    <canvas id="piku-side-view-art" aria-label="Piku in side profile, driving his small survey rover." role="img"></canvas>
                                    <p class="piku-art-caption">Terrestrial Survey Rover</p>
                                </div>
                            </div>
                        </section>
                        <section class="piku-play-screen" data-piku-screen="play" aria-label="Terrestrial expedition" hidden>
                            <canvas class="piku-world-canvas" tabindex="-1" aria-label="Side-scrolling terrestrial survey game"></canvas>
                            <div class="piku-hud" aria-label="Mission status">
                                <div class="piku-stat"><span>SCORE</span><strong data-hud="score">0</strong></div>
                                <div class="piku-stat"><span>BEST</span><strong data-hud="best">0</strong></div>
                                <div class="piku-stat"><span>DISTANCE</span><strong data-hud="distance">0 m</strong></div>
                                <div class="piku-hull" aria-label="Rover integrity"><span class="piku-hull-label">HULL</span><i></i><i></i><i></i></div>
                                <button class="piku-pause-button" type="button" data-action="pause">PAUSE · ESC</button>
                            </div>
                            <p class="piku-orientation-note" aria-hidden="true">Landscape gives Piku more room to explore</p>
                            <p class="piku-play-hint piku-hint-keyboard" aria-hidden="true">SPACE / ↑ JUMP · ESC PAUSE</p>
                            <p class="piku-play-hint piku-hint-touch" aria-hidden="true">TAP TO JUMP</p>
                            <button class="piku-home-button" type="button" data-action="home">HOME</button>
                            <div class="piku-touch-controls" aria-label="Touch controls">
                                <button class="piku-control-button piku-scanner-button" type="button" data-action="jump">JUMP</button>
                            </div>
                            <section class="piku-game-modal" data-piku-modal="pause" aria-labelledby="piku-pause-title" hidden>
                                <div class="piku-modal-card">
                                    <p class="piku-modal-kicker">EXPEDITION PAUSED</p>
                                    <h2 id="piku-pause-title">Take a breather</h2>
                                    <p>Piku is waiting at the controls.</p>
                                    <div class="piku-modal-actions">
                                        <button class="piku-button piku-button-primary" type="button" data-action="resume">Resume</button>
                                        <button class="piku-button" type="button" data-action="restart">Restart</button>
                                        <button class="piku-button piku-button-quiet" type="button" data-action="home">Home</button>
                                    </div>
                                </div>
                            </section>
                        </section>
                        <section class="piku-gameover-screen" data-piku-screen="gameover" aria-labelledby="piku-gameover-title" hidden>
                            <div class="piku-modal-card">
                                <p class="piku-modal-kicker">EXPEDITION REPORT</p>
                                <h2 id="piku-gameover-title">MISSION FAILED</h2>
                                <p>Piku is very grumpy.</p>
                                <dl class="piku-modal-stats">
                                    <div><dt>FINAL SCORE</dt><dd data-result="score">0</dd></div>
                                    <div><dt>BEST SCORE</dt><dd data-result="best">0</dd></div>
                                    <div><dt>DISTANCE</dt><dd data-result="distance">0 m</dd></div>
                                </dl>
                                <div class="piku-modal-actions">
                                    <button class="piku-button piku-button-primary" type="button" data-action="restart">Try Again</button>
                                    <button class="piku-button piku-button-quiet" type="button" data-action="home">Home</button>
                                </div>
                            </div>
                        </section>
                    </main>
                </div>`;
            document.body.append(node);
            window.TerrestrialBackground?.attach(node);
            this.root = node;
            this.worldCanvas = node.querySelector(".piku-world-canvas");
            this.sideViewCanvas = node.querySelector("#piku-side-view-art");
            this.worldCtx = this.worldCanvas.getContext("2d", { alpha: true });
            this.introScreen = node.querySelector('[data-piku-screen="intro"]');
            this.playScreen = node.querySelector(".piku-play-screen");
            this.gameoverScreen = node.querySelector('[data-piku-screen="gameover"]');
            this.hud = {
                score: node.querySelector('[data-hud="score"]'),
                best: node.querySelector('[data-hud="best"]'),
                distance: node.querySelector('[data-hud="distance"]'),
                hull: Array.from(node.querySelectorAll(".piku-hull i")),
                pauseModal: node.querySelector('[data-piku-modal="pause"]'),
                resultScore: node.querySelector('[data-result="score"]'),
                resultBest: node.querySelector('[data-result="best"]'),
                resultDistance: node.querySelector('[data-result="distance"]')
            };

            this.site = document.querySelector(".site-frame");
            this.previousSiteInert = this.site ? this.site.inert : false;
            if (this.site) this.site.inert = true;
            this.previousOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
            document.body.classList.remove("nav-open");
            document.querySelector(".menu-toggle")?.setAttribute("aria-expanded", "false");
            document.documentElement.classList.add("piku-game-active");

            this.bindInput();
            this.observeSize();
            this.resize();
            this.refreshHud(true);
            this.root.focus({ preventScroll: true });
        }

        bindInput() {
            const signal = this.abort.signal;
            this.root.addEventListener("click", (event) => {
                const mascot = event.target instanceof Element ? event.target.closest("[data-piku-mascot]") : null;
                if (mascot && this.state === "intro") {
                    this.ruffleMascot(mascot);
                    return;
                }
                const control = event.target instanceof Element ? event.target.closest("[data-action]") : null;
                if (!control) return;
                const action = control.dataset.action;
                if (action === "home") this.home();
                else if (action === "join") this.startRun();
                else if (action === "pause") this.pause();
                else if (action === "resume") this.resume();
                else if (action === "restart") this.startRun();
                else if (action === "jump") this.jump();
            }, { signal });

            this.root.addEventListener("pointerdown", (event) => {
                if (!(event.target instanceof Element)) return;
                const hold = event.target.closest("[data-hold]");
                if (hold && this.state === "playing") {
                    event.preventDefault();
                    this.input.pointers.set(event.pointerId, hold.dataset.hold);
                    hold.classList.add("is-active");
                    try { hold.setPointerCapture(event.pointerId); } catch { /* Pointer capture is optional. */ }
                    return;
                }
                if (event.target === this.worldCanvas && this.state === "playing") {
                    event.preventDefault();
                    this.jump();
                }
            }, { signal });

            const releasePointer = (event) => {
                if (this.input.pointers.has(event.pointerId)) {
                    const hold = this.input.pointers.get(event.pointerId);
                    this.input.pointers.delete(event.pointerId);
                    const button = this.root.querySelector(`[data-hold="${hold}"]`);
                    if (button && !Array.from(this.input.pointers.values()).includes(hold)) button.classList.remove("is-active");
                }
                if (this.input.dragPointer === event.pointerId) {
                    this.input.dragPointer = null;
                    this.input.dragY = null;
                }
            };
            this.root.addEventListener("pointerup", releasePointer, { signal });
            this.root.addEventListener("pointercancel", releasePointer, { signal });
            this.root.addEventListener("lostpointercapture", releasePointer, { signal });
            this.root.addEventListener("pointermove", (event) => {
                if (this.input.dragPointer === event.pointerId && this.state === "playing") this.setDragTarget(event.clientY);
            }, { signal });

            this.root.addEventListener("keydown", (event) => {
                if (event.key === "Tab") this.trapFocus(event);
                if (event.key === "Escape") {
                    event.preventDefault();
                    if (this.state === "playing") this.pause();
                    else if (this.state === "paused") this.resume();
                    else this.home();
                    return;
                }
                if (this.state !== "playing") return;
                const key = event.key.toLowerCase();
                if (["arrowup", "w", " ", "spacebar"].includes(key)) {
                    event.preventDefault();
                    if (!event.repeat) this.jump();
                }
            }, { signal });
            this.root.addEventListener("keyup", (event) => {
                this.input.keys.delete(event.key.toLowerCase());
            }, { signal });
            window.addEventListener("blur", () => this.clearInput(), { signal });
            document.addEventListener("visibilitychange", () => {
                if (document.hidden && this.state === "playing") this.pause(false);
            }, { signal });
            if (!this.usingResizeObserver) window.addEventListener("resize", () => this.resize(), { signal });
        }

        trapFocus(event) {
            const focusable = Array.from(this.root.querySelectorAll('button:not(:disabled), [tabindex="0"]')).filter((node) => !node.closest("[hidden]"));
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && (document.activeElement === first || document.activeElement === this.root)) {
                event.preventDefault(); last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault(); first.focus();
            }
        }

        observeSize() {
            if (this.usingResizeObserver) {
                this.resizeObserver = new ResizeObserver(() => this.resize());
                this.resizeObserver.observe(this.root);
                this.resizeObserver.observe(this.playScreen);
                this.resizeObserver.observe(this.sideViewCanvas.parentElement);
            }
        }

        resizeCanvas(canvas) {
            const rect = canvas.getBoundingClientRect();
            const width = Math.max(1, rect.width);
            const height = Math.max(1, rect.height);
            const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
            const pixelWidth = Math.round(width * dpr);
            const pixelHeight = Math.round(height * dpr);
            if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
                canvas.width = pixelWidth;
                canvas.height = pixelHeight;
            }
            const ctx = canvas.getContext("2d");
            if (!ctx) return null;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            return { ctx, width, height };
        }

        resize() {
            if (this.closed || !this.root) return;
            drawSideViewArt(this.sideViewCanvas);
            const world = this.resizeCanvas(this.worldCanvas);
            if (world) {
                this.width = world.width;
                this.height = world.height;
                this.worldCtx = world.ctx;
                if (this.game) this.drawFrame();
            }
        }

        ruffleMascot(mascot) {
            if (this.mascotTimer) window.clearTimeout(this.mascotTimer);
            mascot.classList.remove("is-ruffled");
            void mascot.offsetWidth;
            mascot.classList.add("is-ruffled");
            this.mascotTimer = window.setTimeout(() => {
                mascot.classList.remove("is-ruffled");
                this.mascotTimer = 0;
            }, 3600);
        }

        setDragTarget(clientY) {
            const rect = this.worldCanvas.getBoundingClientRect();
            this.input.dragY = (clientY - rect.top) / Math.max(1, rect.height) * this.height;
        }

        clearInput() {
            this.input.keys.clear();
            this.input.pointers.clear();
            this.input.dragPointer = null;
            this.input.dragY = null;
            this.root?.querySelectorAll(".piku-control-button.is-active").forEach((node) => node.classList.remove("is-active"));
        }

        groundY() {
            return this.height - Math.max(75, Math.min(108, this.height * .23));
        }

        restingY() {
            return this.groundY() - 43 * clamp(this.width / 470, .72, 1.04);
        }

        jump() {
            if (this.state !== "playing" || !this.game) return;
            if (this.game.jumpAge === null && this.game.y >= this.restingY() - 1) {
                this.game.vy = -560;
                this.game.jumpAge = 0;
                this.game.jumpStartOffset = this.game.leadOffset;
            }
        }

        safeBounds() {
            const ground = this.restingY();
            return { top: ground - 110, bottom: ground };
        }

        random(game) {
            game.seed = (game.seed * 1664525 + 1013904223) >>> 0;
            return game.seed / 4294967296;
        }

        startRun() {
            this.stopFrame();
            this.clearInput();
            this.game = null;
            this.setScreen("playing");
            this.resize();
            this.best = readBest();
            this.game = {
                worldX: 0, distance: 0, y: this.restingY(), vy: 0,
                jumpAge: null, jumpStartOffset: 0, leadOffset: 0,
                speed: 225, score: 0n, best: this.best, hull: 3, elapsed: 0,
                objects: [], nextSpawn: Math.max(390, this.width * .82), seed: (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0,
                invulnerable: 0, mood: "normal", moodUntil: 0, moodStarted: 0, scannerCooldown: 0, scannerAge: -1,
                failureAt: -1, lastDistanceHud: -1, lastHudScanner: ""
            };
            this.refreshHud(true);
            this.root.querySelector(".piku-world-canvas").focus({ preventScroll: true });
            this.lastFrameTime = 0;
            this.startFrame();
        }

        spawnEncounter(x) {
            const game = this.game;
            const difficulty = Math.min(1, game.distance / 6500);
            const radius = 19 + difficulty * 8 + this.random(game) * 5;
            const y = this.groundY() - radius * .65;
            const seed = Math.floor(this.random(game) * 0xffffffff) >>> 0;
            const debris = this.random(game) < .43;
            game.objects.push({ kind: debris ? "debris" : "rock", x, y, radius, seed, vertices: makeRockVertices(radius, seed) });

            const pickupY = this.restingY() - 65 - this.random(game) * 20;
            const roll = this.random(game);
            const value = roll < .045 ? 100n : roll < .24 ? 50n : 10n;
            game.objects.push({ kind: "research", x: x - 150 - this.random(game) * 50, y: pickupY, radius: value === 100n ? 11 : 8, value, hidden: false, revealedUntil: -1, phase: this.random(game) * Math.PI * 2 });

        }

        update(dt) {
            const game = this.game;
            if (!game) return;
            game.elapsed += dt;
            game.invulnerable = Math.max(0, game.invulnerable - dt);
            if (game.mood !== "normal" && game.elapsed >= game.moodUntil) game.mood = "normal";

            if (this.state === "failure") {
                if (game.elapsed - game.failureAt >= .82) this.showGameOver();
                return;
            }

            game.vy += 900 * dt;
            game.y += game.vy * dt;
            let extraTravel = 0;
            if (game.jumpAge !== null) {
                game.jumpAge += dt;
                const progress = clamp(game.jumpAge / .8, 0, 1);
                const eased = progress * progress * (3 - 2 * progress);
                const target = Math.max(game.jumpStartOffset, 44 * clamp(this.width / 470, .72, 1.04));
                const offset = game.jumpStartOffset + (target - game.jumpStartOffset) * eased;
                extraTravel = Math.max(0, offset - game.leadOffset);
                game.leadOffset = offset;
            } else {
                // Let the camera catch up after landing without moving the rover backward.
                game.leadOffset *= Math.exp(-6 * dt);
            }
            if (game.y >= this.restingY() && game.vy >= 0) {
                game.y = this.restingY();
                game.vy = 0;
                game.jumpAge = null;
            }

            game.speed = 1.5 * Math.min(315, 150 + Math.sqrt(game.distance) * 2.25);
            game.worldX += game.speed * dt + extraTravel;
            game.distance = game.worldX;
            const difficulty = Math.min(1, game.distance / 6500);
            const gap = Math.max(310, 500 - difficulty * 125);
            const generateTo = game.worldX + this.width + 520;
            while (game.nextSpawn < generateTo) {
                this.spawnEncounter(game.nextSpawn);
                game.nextSpawn += gap * (.84 + this.random(game) * .34);
            }

            for (let i = game.objects.length - 1; i >= 0; i--) {
                const object = game.objects[i];
                if (object.x < game.worldX - 180) { game.objects.splice(i, 1); continue; }
                // Both screen positions include playerScreenX, so it cancels
                // when measuring the distance from the rover to the obstacle.
                const dx = object.x - game.worldX;
                if (object.kind === "research") {
                    const revealed = !object.hidden || object.revealedUntil >= game.elapsed;
                    if (revealed && Math.hypot(dx, object.y - game.y) < object.radius + 24) {
                        game.score += object.value;
                        if (game.score > game.best) { game.best = game.score; this.best = game.best; writeBest(game.best); }
                        game.mood = object.value === 100n ? "surprised" : "happy";
                        game.moodUntil = game.elapsed + .72;
                        game.moodStarted = game.elapsed;
                        game.objects.splice(i, 1);
                        this.refreshHud(true);
                    }
                } else if (game.invulnerable <= 0 &&
                    Math.abs(dx) <= 92 * clamp(this.width / 470, .72, 1.04) + object.radius * 1.2 &&
                    roverHitsObstacle(object, dx,
                        object.y - game.y - Math.sin(game.elapsed * 13) * .85,
                        clamp(this.width / 470, .72, 1.04))) {
                    this.hitObstacle();
                    break;
                }
            }

            if (game.lastDistanceHud < Math.floor(game.distance / 10)) {
                game.lastDistanceHud = Math.floor(game.distance / 10);
                this.refreshHud(false);
            }
        }

        playerScreenX() { return clamp(this.width * .24, 92, 175); }

        hitObstacle() {
            const game = this.game;
            game.hull -= 1;
            game.invulnerable = 1.35;
            game.vy = 0;
            game.mood = game.hull <= 0 ? "failure" : "angry";
            game.moodUntil = game.elapsed + 1;
            game.moodStarted = game.elapsed;
            this.refreshHud(true);
            if (game.hull <= 0) {
                game.failureAt = game.elapsed;
                this.clearInput();
                this.state = "failure";
            }
        }

        startFrame() {
            if (this.animationFrame || this.closed) return;
            this.animationFrame = window.requestAnimationFrame((time) => this.frame(time));
        }

        stopFrame() {
            if (this.animationFrame) window.cancelAnimationFrame(this.animationFrame);
            this.animationFrame = 0;
            this.lastFrameTime = 0;
        }

        frame(now) {
            this.animationFrame = 0;
            if (this.closed || !["playing", "failure"].includes(this.state)) return;
            const dt = this.lastFrameTime ? clamp((now - this.lastFrameTime) / 1000, 0, .05) : 0;
            this.lastFrameTime = now;
            let remaining = dt;
            while (remaining > 0) {
                const step = Math.min(remaining, 1 / 120);
                this.update(step);
                remaining -= step;
            }
            this.drawFrame();
            if (["playing", "failure"].includes(this.state)) this.animationFrame = window.requestAnimationFrame((time) => this.frame(time));
        }

        drawBackground(ctx, width, height, game) {
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = "#000";
            ctx.fillRect(0, 0, width, height);
            const ground = this.groundY();
            ctx.fillStyle = "#10091a";
            ctx.fillRect(0, ground, width, height - ground);
            ctx.strokeStyle = "#b783ff";
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(width, ground); ctx.stroke();
            ctx.strokeStyle = "rgba(183,131,255,.32)";
            ctx.lineWidth = 1;
            const cameraX = game.worldX - game.leadOffset;
            const offset = mod(cameraX, 42);
            for (let x = -offset; x < width + 42; x += 42) {
                ctx.beginPath(); ctx.moveTo(x, ground + 10); ctx.lineTo(x + 12, ground + 10);
                ctx.moveTo(x + 20, ground + 22); ctx.lineTo(x + 27, ground + 22); ctx.stroke();
            }
            const field = window.TerrestrialBackground;
            if (!field) return;
            const stationary = field.motion.matches;
            ctx.save();
            ctx.globalAlpha = this.backgroundOpacity;
            field.draw(ctx, width, height, field.origin + (stationary ? 0 : cameraX * .18),
                stationary ? 0 : game.elapsed);
            ctx.restore();
        }

        drawObstacle(ctx, object, screenX, game) {
            ctx.save(); ctx.translate(screenX, object.y);
            if (object.kind === "rock") {
                const fill = ctx.createLinearGradient(-object.radius, -object.radius, object.radius, object.radius);
                fill.addColorStop(0, "#49405b"); fill.addColorStop(1, "#191626");
                ctx.fillStyle = fill; ctx.strokeStyle = "rgba(177, 151, 211, .65)"; ctx.lineWidth = 1.5;
                ctx.beginPath();
                object.vertices.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = "rgba(187, 162, 218, .36)";
                for (let i = 0; i < object.vertices.length; i += 2) {
                    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(object.vertices[i][0], object.vertices[i][1]); ctx.stroke();
                    ctx.fillStyle = "#b79be0"; ctx.beginPath(); ctx.arc(object.vertices[i][0], object.vertices[i][1], 1.9, 0, Math.PI * 2); ctx.fill();
                }
            } else {
                // Clustered stones and a low scrub canopy mark rough ground.
                for (const polygon of debrisPolygons(object.radius)) {
                    ctx.fillStyle = "#352640"; ctx.strokeStyle = "#a489c6"; ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    polygon.forEach(([px,py], i) => i ? ctx.lineTo(px,py) : ctx.moveTo(px,py));
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                }
            }
            ctx.restore();
        }

        drawResearch(ctx, object, x, game) {
            const revealed = !object.hidden || object.revealedUntil >= game.elapsed;
            if (!revealed) return;
            const pulse = 1 + Math.sin(game.elapsed * 4 + object.phase) * .08;
            ctx.save(); ctx.translate(x, object.y); ctx.scale(pulse, pulse);
            const color = object.value === 100n ? "#f5ca42" : object.value === 50n ? "#8de2eb" : "#c7a6ff";
            ctx.shadowColor = color; ctx.shadowBlur = 13;
            if (object.value === 50n) {
                ctx.fillStyle = "rgba(35, 70, 91, .92)"; ctx.strokeStyle = color; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-9, -12, 18, 24, 5); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(5, -4); ctx.moveTo(-5, 3); ctx.lineTo(5, 3); ctx.stroke();
            } else {
                ctx.strokeStyle = color; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.arc(0, 0, object.radius + 3, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-object.radius, 0); ctx.lineTo(object.radius, 0); ctx.moveTo(0, -object.radius); ctx.lineTo(0, object.radius); ctx.stroke();
                ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, object.radius * .38, 0, Math.PI * 2); ctx.fill();
            }
            ctx.shadowBlur = 0; ctx.restore();
        }

        drawFrame() {
            if (!this.worldCtx || !this.game || !this.width || !this.height) return;
            const ctx = this.worldCtx;
            const width = this.width;
            const height = this.height;
            const game = this.game;
            const playerX = this.playerScreenX();
            this.drawBackground(ctx, width, height, game);

            for (const object of game.objects) {
                const screenX = playerX + object.x - (game.worldX - game.leadOffset);
                if (screenX < -100 || screenX > width + 100) continue;
                if (object.kind === "research") this.drawResearch(ctx, object, screenX, game);
                else this.drawObstacle(ctx, object, screenX, game);
            }

            if (game.invulnerable > 0 && Math.floor(game.elapsed * 12) % 2 === 0) ctx.globalAlpha = .63;
            const mood = this.state === "failure" ? "failure" : game.mood;
            const roverScale = clamp(width / 470, .72, 1.04);
            const angerProgress = clamp((game.elapsed - game.moodStarted) / Math.max(.01, game.moodUntil - game.moodStarted), 0, 1);
            const angerAmount = game.mood === "angry" ? Math.sin(angerProgress * Math.PI) : 0;
            drawRover(ctx, playerX + game.leadOffset, game.y, roverScale, mood, game.elapsed, true, angerAmount);
            ctx.globalAlpha = 1;

            if (game.invulnerable > 1.05) {
                ctx.strokeStyle = "rgba(255, 208, 93, .42)"; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(playerX + game.leadOffset, game.y, 43 * roverScale, 0, Math.PI * 2); ctx.stroke();
            }
        }

        refreshHud(force) {
            if (!this.game) return;
            const game = this.game;
            const distanceText = game.distance < 1000 ? `${Math.floor(game.distance)} m` : `${(game.distance / 1000).toFixed(1)} km`;
            const distanceBucket = Math.floor(game.distance / 10);
            if (force || this.hud.score.textContent !== formatScore(game.score)) this.hud.score.textContent = formatScore(game.score);
            if (force || this.hud.best.textContent !== formatScore(game.best)) this.hud.best.textContent = formatScore(game.best);
            if (force || game.lastDistanceHud === distanceBucket) this.hud.distance.textContent = distanceText;
            this.hud.hull.forEach((node, index) => node.classList.toggle("is-empty", index >= game.hull));

        }

        setScreen(state) {
            this.state = state;
            this.playScreen.dataset.state = state;
            this.introScreen.hidden = state !== "intro";
            this.playScreen.hidden = !["playing", "paused", "failure"].includes(state);
            this.gameoverScreen.hidden = state !== "gameover";
            this.root.classList.toggle("piku-game-screen-active", state !== "intro");
            this.root.classList.toggle("piku-flight-visible", ["playing", "paused", "failure"].includes(state));
            this.hud.pauseModal.hidden = state !== "paused";
        }

        showGameOver() {
            if (this.state === "gameover") return;
            this.stopFrame();
            this.setScreen("gameover");
            const game = this.game;
            this.hud.resultScore.textContent = formatScore(game.score);
            this.hud.resultBest.textContent = formatScore(game.best);
            this.hud.resultDistance.textContent = game.distance < 1000 ? `${Math.floor(game.distance)} m` : `${(game.distance / 1000).toFixed(1)} km`;
            this.gameoverScreen.querySelector('[data-action="restart"]').focus({ preventScroll: true });
        }

        pause(moveFocus = true) {
            if (this.state !== "playing") return;
            this.stopFrame(); this.clearInput(); this.setScreen("paused");
            if (moveFocus) this.hud.pauseModal.querySelector('[data-action="resume"]').focus({ preventScroll: true });
        }

        resume() {
            if (this.state !== "paused") return;
            this.clearInput(); this.setScreen("playing");
            this.root.querySelector(".piku-world-canvas").focus({ preventScroll: true });
            this.lastFrameTime = 0; this.startFrame();
        }

        home() {
            if (this.closed) return;
            this.closed = true;
            this.stopFrame();
            this.abort.abort();
            if (this.resizeObserver) this.resizeObserver.disconnect();
            if (this.mascotTimer) window.clearTimeout(this.mascotTimer);
            this.clearInput();
            this.game?.objects.splice(0);
            this.game = null;
            document.body.classList.remove("nav-open");
            document.querySelector(".menu-toggle")?.setAttribute("aria-expanded", "false");

            const finishHome = () => {
                document.body.style.overflow = this.previousOverflow;
                if (this.site) this.site.inert = this.previousSiteInert;
                document.documentElement.classList.remove("piku-game-active");
                this.root.remove();
                activeGame = null;
            };
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                finishHome();
                return;
            }
            this.root.classList.add("is-dissolving");
            window.setTimeout(finishHome, 580);
        }
    }

    window.PikuTerrestrialRun = {
        open() {
            if (activeGame && !activeGame.closed) {
                activeGame.root.focus({ preventScroll: true });
                return;
            }
            activeGame = new PikuTerrestrialRun();
            activeGame.mount();
        }
    };
})();
