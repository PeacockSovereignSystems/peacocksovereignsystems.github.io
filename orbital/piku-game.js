"use strict";

/* PIKU’S STARFLUTTER. Native Canvas game; no engine or external asset requests. */
(() => {
    const BEST_KEY = "peacock-orbital-empire-piku-orbit-best";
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
    // Original, unarmed spacecraft silhouette with a compact cockpit for Piku.
    const drawSpacecraft = (ctx, x, y, scale, mood, time, exhaust = true, anger = 0) => {
        ctx.save();
        ctx.translate(x, y + Math.sin(time * 2.5) * 1.4);
        ctx.scale(scale, scale);
        if (exhaust) {
            const plume = ctx.createLinearGradient(-155, 0, -88, 0);
            plume.addColorStop(0, "rgba(142, 94, 255, 0)");
            plume.addColorStop(1, "rgba(190, 160, 255, .8)");
            ctx.fillStyle = plume;
            ctx.beginPath(); ctx.moveTo(-92, -11); ctx.lineTo(-155 - Math.sin(time * 17) * 5, 0);
            ctx.lineTo(-92, 11); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = "#392755"; ctx.strokeStyle = "#ad87e0"; ctx.lineWidth = 2;
        for (const side of [-1, 1]) {
            ctx.beginPath(); ctx.moveTo(17, side * 19); ctx.lineTo(-43, side * 58);
            ctx.lineTo(-94, side * 48); ctx.lineTo(-63, side * 15); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#e7b947";
            ctx.beginPath(); ctx.moveTo(-72, side * 43); ctx.lineTo(-37, side * 47); ctx.stroke();
            ctx.strokeStyle = "#ad87e0";
        }
        const hull = ctx.createLinearGradient(0, -36, 0, 36);
        hull.addColorStop(0, "#59417d"); hull.addColorStop(.48, "#2c2044"); hull.addColorStop(1, "#171024");
        ctx.fillStyle = hull;
        ctx.beginPath(); ctx.moveTo(-100, -19); ctx.lineTo(-59, -34); ctx.lineTo(30, -30);
        ctx.lineTo(104, -7); ctx.lineTo(119, 0); ctx.lineTo(104, 7); ctx.lineTo(30, 30);
        ctx.lineTo(-59, 34); ctx.lineTo(-100, 19); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(39, 35, 68, .94)"; ctx.strokeStyle = "#a9c9f2";
        ctx.beginPath(); ctx.ellipse(-6, -2, 54, 39, -.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.translate(-4, 0); ctx.scale(.76, .76); drawPiku(ctx, mood, time, anger); ctx.restore();
        ctx.fillStyle = "#e9ba35"; ctx.beginPath(); ctx.arc(83, 0, 3, 0, Math.PI * 2); ctx.fill();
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
        drawSpacecraft(ctx, 0, 0, scale, "normal", .25, false);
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

    class PikuOrbitRun {
        constructor() {
            this.abort = new AbortController();
            this.root = null;
            this.mascotTimer = 0;
            this.sideViewCanvas = null;
            this.worldCanvas = null;
            this.worldCtx = null;
            this.backgroundOpacity = parseFloat(getComputedStyle(document.documentElement)
                .getPropertyValue("--orbital-background-opacity")) || .22;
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
                        <strong>PIKU’S STARFLUTTER</strong>
                        <span>A TINY PILOT. AN ENORMOUS ORBIT.</span>
                    </header>
                    <main class="piku-screen">
                        <section class="piku-intro-screen" data-piku-screen="intro" aria-labelledby="piku-dialog-title">
                            <div class="piku-intro-copy">
                                <p class="piku-kicker">PEACOCK ORBITAL EMPIRE PRESENTS</p>
                                <h1 id="piku-dialog-title">MEET PIKU</h1>
                                <p class="piku-subtitle">The Tiny Pilot of Orbit</p>
                                <div class="piku-introduction">
                                    <p>Meet Piku, the tiniest explorer at Peacock Orbital Empire!</p>
                                    <p>He is a curious little peacock with a very big personality. He loves exploring distant orbital regions aboard his small spacecraft.</p>
                                    <p>Today, he is setting off on another orbital expedition.</p>
                                    <p>Would you like to join his adventure?</p>
                                </div>
                                <div class="piku-controls-guide" aria-label="Game controls">
                                    <div><strong>KEYBOARD</strong><span>W / ↑ rise · S / ↓ descend · Space scan · Esc pause</span></div>
                                    <div><strong>TOUCH</strong><span>Drag up or down to steer · hold UP / DOWN · tap SCAN to scan</span></div>
                                </div>
                                <div class="piku-intro-actions">
                                    <button class="piku-button piku-button-primary" type="button" data-action="join">Join the Adventure</button>
                                    <button class="piku-button piku-button-quiet" type="button" data-action="home">Home</button>
                                </div>
                            </div>
                            <div class="piku-intro-art">
                                <div class="piku-front-view-window">
                                    <button class="piku-mascot-button" type="button" data-piku-mascot aria-label="Gently tap Piku to ruffle his feathers">
                                        <svg class="piku-peacock" viewBox="190 160 770 820" role="img" aria-label="The Peacock Orbital Empire peacock graph mark, reproduced as gold balls and sticks without the outer ring or wordmark.">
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
                                    <canvas id="piku-side-view-art" aria-label="Piku in side profile, piloting his small spacecraft." role="img"></canvas>
                                    <p class="piku-art-caption">Orbital Spacecraft</p>
                                </div>
                            </div>
                        </section>
                        <section class="piku-play-screen" data-piku-screen="play" aria-label="Orbital expedition" hidden>
                            <canvas class="piku-world-canvas" tabindex="-1" aria-label="Side-scrolling space exploration game"></canvas>
                            <div class="piku-hud" aria-label="Mission status">
                                <div class="piku-stat"><span>SCORE</span><strong data-hud="score">0</strong></div>
                                <div class="piku-stat"><span>BEST</span><strong data-hud="best">0</strong></div>
                                <div class="piku-stat"><span>DISTANCE</span><strong data-hud="distance">0 m</strong></div>
                                <div class="piku-hull" aria-label="Spacecraft hull integrity"><span class="piku-hull-label">HULL</span><i></i><i></i><i></i></div>
                                <button class="piku-pause-button" type="button" data-action="pause">PAUSE · ESC</button>
                            </div>
                            <p class="piku-orientation-note" aria-hidden="true">Landscape gives Piku more room to explore</p>
                            <p class="piku-play-hint piku-hint-keyboard" aria-hidden="true">W / ↑ RISE · S / ↓ DESCEND · SPACE SCAN · ESC PAUSE</p>
                            <p class="piku-play-hint piku-hint-touch" aria-hidden="true">DRAG TO STEER · UP / DOWN TO MOVE · SCAN TO REVEAL</p>
                            <button class="piku-home-button" type="button" data-action="home">HOME</button>
                            <div class="piku-touch-controls" aria-label="Touch controls">
                                <div class="piku-move-pad">
                                    <button class="piku-control-button" type="button" data-hold="up" aria-label="Move spacecraft up">UP</button>
                                    <button class="piku-control-button" type="button" data-hold="down" aria-label="Move spacecraft down">DOWN</button>
                                </div>
                                <button class="piku-control-button piku-scanner-button" type="button" data-action="scanner" aria-label="Activate scanner">SCAN</button>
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
            window.OrbitalBackground?.attach(node);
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
                scannerButton: node.querySelector('[data-action="scanner"]'),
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
                else if (action === "scanner") this.activateScanner();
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
                    this.input.dragPointer = event.pointerId;
                    this.setDragTarget(event.clientY);
                    try { this.worldCanvas.setPointerCapture(event.pointerId); } catch { /* Pointer capture is optional. */ }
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
                if (["arrowup", "arrowdown", "w", "s", " "].includes(key)) event.preventDefault();
                if (["arrowup", "arrowdown", "w", "s"].includes(key)) this.input.keys.add(key);
                if ((key === " " || key === "spacebar") && !event.repeat) this.activateScanner();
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

        safeBounds() {
            const top = Math.max(58, Math.min(86, this.height * .2));
            const bottom = Math.max(top + 50, this.height - Math.max(75, Math.min(108, this.height * .23)));
            return { top, bottom };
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
            const bounds = this.safeBounds();
            this.game = {
                worldX: 0, distance: 0, y: (bounds.top + bounds.bottom) / 2, vy: 0,
                speed: 150, score: 0n, best: this.best, hull: 3, elapsed: 0,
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
            const bounds = this.safeBounds();
            const span = Math.max(36, bounds.bottom - bounds.top);
            const difficulty = Math.min(1, game.distance / 6500);
            const radius = Math.min(span * .19, 22 + difficulty * 14 + this.random(game) * 5);
            const y = bounds.top + radius + this.random(game) * Math.max(1, span - radius * 2);
            const seed = Math.floor(this.random(game) * 0xffffffff) >>> 0;
            const debris = this.random(game) < .43;
            game.objects.push({ kind: debris ? "debris" : "rock", x, y, radius, seed, vertices: makeRockVertices(radius, seed) });

            const pickupY = clamp(y + (this.random(game) < .5 ? -1 : 1) * (radius + 58 + this.random(game) * 40), bounds.top + 12, bounds.bottom - 12);
            const roll = this.random(game);
            const value = roll < .045 ? 100n : roll < .24 ? 50n : 10n;
            game.objects.push({ kind: "research", x: x - 150 - this.random(game) * 50, y: pickupY, radius: value === 100n ? 11 : 8, value, hidden: value === 50n && this.random(game) < .7, revealedUntil: -1, phase: this.random(game) * Math.PI * 2 });
            if (this.random(game) < .22) {
                const secondY = clamp(bounds.top + this.random(game) * span, bounds.top + 14, bounds.bottom - 14);
                game.objects.push({ kind: "research", x: x + 135, y: secondY, radius: 7, value: 10n, hidden: false, revealedUntil: 0, phase: this.random(game) * Math.PI * 2 });
            }
        }

        update(dt) {
            const game = this.game;
            if (!game) return;
            game.elapsed += dt;
            game.invulnerable = Math.max(0, game.invulnerable - dt);
            game.scannerCooldown = Math.max(0, game.scannerCooldown - dt);
            if (game.scannerAge >= 0) game.scannerAge += dt;
            if (game.mood !== "normal" && game.elapsed >= game.moodUntil) game.mood = "normal";

            if (this.state === "failure") {
                if (game.elapsed - game.failureAt >= .82) this.showGameOver();
                return;
            }

            const bounds = this.safeBounds();
            const up = this.input.keys.has("arrowup") || this.input.keys.has("w") || Array.from(this.input.pointers.values()).includes("up");
            const down = this.input.keys.has("arrowdown") || this.input.keys.has("s") || Array.from(this.input.pointers.values()).includes("down");
            let acceleration = (down ? 420 : 0) - (up ? 420 : 0);
            if (this.input.dragY !== null) acceleration = clamp((this.input.dragY - game.y) * 21, -1170, 1170);
            game.vy = (game.vy + acceleration * dt) * Math.exp(-4.1 * dt);
            game.vy = clamp(game.vy, -250, 250);
            game.y = clamp(game.y + game.vy * dt, bounds.top, bounds.bottom);

            game.speed = Math.min(315, 150 + Math.sqrt(game.distance) * 2.25);
            game.worldX += game.speed * dt;
            game.distance = game.worldX;
            const difficulty = Math.min(1, game.distance / 6500);
            const gap = Math.max(310, 500 - difficulty * 125);
            const generateTo = game.worldX + this.width + 520;
            while (game.nextSpawn < generateTo) {
                this.spawnEncounter(game.nextSpawn);
                game.nextSpawn += gap * (.84 + this.random(game) * .34);
            }

            const playerX = this.playerScreenX();
            for (let i = game.objects.length - 1; i >= 0; i--) {
                const object = game.objects[i];
                if (object.x < game.worldX - 180) { game.objects.splice(i, 1); continue; }
                if (object.kind === "research") {
                    const revealed = !object.hidden || object.revealedUntil >= game.elapsed;
                    if (revealed && Math.hypot(object.x - game.worldX - playerX, object.y - game.y) < object.radius + 24) {
                        game.score += object.value;
                        if (game.score > game.best) { game.best = game.score; this.best = game.best; writeBest(game.best); }
                        game.mood = object.value === 100n ? "surprised" : "happy";
                        game.moodUntil = game.elapsed + .72;
                        game.moodStarted = game.elapsed;
                        game.objects.splice(i, 1);
                        this.refreshHud(true);
                    }
                } else if (game.invulnerable <= 0 && Math.hypot(object.x - game.worldX - playerX, game.y - object.y) < object.radius + 29) {
                    this.hitObstacle();
                    break;
                }
            }

            if (game.lastDistanceHud < Math.floor(game.distance / 10)) {
                game.lastDistanceHud = Math.floor(game.distance / 10);
                this.refreshHud(false);
            }
            this.refreshScannerHud();
        }

        playerScreenX() { return clamp(this.width * .24, 92, 175); }

        hitObstacle() {
            const game = this.game;
            game.hull -= 1;
            game.invulnerable = 1.35;
            game.vy += game.y > (this.safeBounds().top + this.safeBounds().bottom) / 2 ? -92 : 92;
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

        activateScanner() {
            if (this.state !== "playing" || !this.game || this.game.scannerCooldown > 0) return;
            const game = this.game;
            game.scannerCooldown = 4.5;
            game.scannerAge = 0;
            game.objects.forEach((object) => {
                if (object.kind === "research" && object.hidden && Math.abs(object.x - game.worldX) < this.width * .8 && Math.abs(object.y - game.y) < this.height * .7) {
                    object.revealedUntil = game.elapsed + 2.8;
                }
            });
            this.refreshScannerHud();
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
            if (dt > 0) this.update(dt);
            this.drawFrame();
            if (["playing", "failure"].includes(this.state)) this.animationFrame = window.requestAnimationFrame((time) => this.frame(time));
        }

        drawBackground(ctx, width, height, game) {
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = "#000";
            ctx.fillRect(0, 0, width, height);
            const field = window.OrbitalBackground;
            if (!field) return;
            const stationary = field.motion.matches;
            ctx.save();
            ctx.globalAlpha = this.backgroundOpacity;
            field.draw(ctx, width, height, field.origin + (stationary ? 0 : game.worldX * .18),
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
                // Fragmented satellite panels form a distinct debris silhouette.
                ctx.rotate(Math.sin(object.seed) * .35);
                ctx.fillStyle = "#312244"; ctx.strokeStyle = "#a489c6"; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.rect(-object.radius * .28, -object.radius * .65, object.radius * .56, object.radius * 1.3);
                ctx.fill(); ctx.stroke();
                for (const side of [-1, 1]) {
                    const x = side < 0 ? -object.radius : object.radius * .3;
                    ctx.fillStyle = "#302c60"; ctx.beginPath();
                    ctx.rect(x, -object.radius * .42, object.radius * .7, object.radius * .84); ctx.fill(); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + object.radius * .7, 0); ctx.stroke();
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
                const screenX = playerX + object.x - game.worldX;
                if (screenX < -100 || screenX > width + 100) continue;
                if (object.kind === "research") this.drawResearch(ctx, object, screenX, game);
                else this.drawObstacle(ctx, object, screenX, game);
            }

            if (game.scannerAge >= 0 && game.scannerAge < 1.12) {
                const progress = game.scannerAge / 1.12;
                const radius = progress * Math.max(width, height) * .78;
                ctx.save(); ctx.globalAlpha = (1 - progress) * .72;
                ctx.strokeStyle = "#a4e3ed"; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(playerX, game.y, radius, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = "rgba(183, 148, 232, .78)"; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.arc(playerX, game.y, radius * .86, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }

            if (game.invulnerable > 0 && Math.floor(game.elapsed * 12) % 2 === 0) ctx.globalAlpha = .63;
            const mood = this.state === "failure" ? "failure" : game.mood;
            const spacecraftScale = clamp(width / 470, .72, 1.04);
            const angerProgress = clamp((game.elapsed - game.moodStarted) / Math.max(.01, game.moodUntil - game.moodStarted), 0, 1);
            const angerAmount = game.mood === "angry" ? Math.sin(angerProgress * Math.PI) : 0;
            drawSpacecraft(ctx, playerX, game.y, spacecraftScale, mood, game.elapsed, true, angerAmount);
            ctx.globalAlpha = 1;

            if (game.invulnerable > 1.05) {
                ctx.strokeStyle = "rgba(255, 208, 93, .42)"; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(playerX, game.y, 43 * spacecraftScale, 0, Math.PI * 2); ctx.stroke();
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
            if (force) this.refreshScannerHud();
        }

        refreshScannerHud() {
            if (!this.game || !this.hud.scannerButton) return;
            const remain = this.game.scannerCooldown;
            const text = remain > 0 ? `SCAN ${remain.toFixed(1)}s` : "SCAN";
            if (this.game.lastHudScanner === text) return;
            this.game.lastHudScanner = text;
            this.hud.scannerButton.textContent = text;
            this.hud.scannerButton.setAttribute("aria-label", remain > 0 ? `Scanner recharging, ${remain.toFixed(1)} seconds` : "Activate scanner");
            this.hud.scannerButton.disabled = remain > 0;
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

    window.PikuOrbitRun = {
        open() {
            if (activeGame && !activeGame.closed) {
                activeGame.root.focus({ preventScroll: true });
                return;
            }
            activeGame = new PikuOrbitRun();
            activeGame.mount();
        }
    };
})();
