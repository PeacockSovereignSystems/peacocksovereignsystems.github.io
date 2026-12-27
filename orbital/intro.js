"use strict";

(() => {
    const root = document.documentElement;
    if (!root.classList.contains("intro-active")) return;

    const overlay = document.querySelector("#cinematic-intro");
    const site = document.querySelector(".site-frame");
    const skip = document.querySelector("#intro-skip");
    const scenes = Array.from(document.querySelectorAll(".intro-scene"));
    const caption = document.querySelector(".intro-caption");
    const captionIndex = document.querySelector(".intro-caption-index");
    const captionTitle = document.querySelector(".intro-caption-title");
    const convergence = document.querySelector(".intro-convergence");
    const lockup = document.querySelector(".intro-lockup");
    const music = document.querySelector("#intro-music");
    const soundToggle = document.querySelector("#intro-sound");
    let musicStartedAt = 0;
    let musicFade = 0;
    let soundEnabled = true;
    const updateSoundLabel = () => {
        if (!soundToggle) return;
        soundToggle.textContent = soundEnabled ? "Disable audio" : "Audio off";
        soundToggle.setAttribute("aria-pressed", String(soundEnabled));
        soundToggle.title = soundEnabled ? "Disable intro audio" : "Enable intro audio";
    };
    const markAudioUnavailable = () => {
        if (!soundToggle) return;
        soundToggle.textContent = "Audio unavailable";
        soundToggle.title = "The intro audio could not be loaded or decoded";
        soundToggle.disabled = true;
    };
    const playMusic = () => {
        if (!music || !musicStartedAt || !soundEnabled || finished) return;
        if (musicFade) cancelAnimationFrame(musicFade);
        musicFade = 0;
        music.muted = false;
        music.volume = .62;
        const elapsed = (performance.now() - musicStartedAt) / 1000;
        if (Number.isFinite(music.duration) && elapsed >= music.duration) return;
        try { music.currentTime = elapsed; } catch { /* Metadata may still be loading. */ }
        music.play()?.then(() => {
            if (finished || !soundEnabled) music.pause();
        }).catch((error) => {
            // Autoplay denial can be retried after a gesture.
            if (error.name === "NotSupportedError") markAudioUnavailable();
        });
    };
    const fadeMusic = () => {
        if (!music || music.paused || musicFade) return;
        const start = performance.now();
        const volume = music.volume;
        const fade = (time) => {
            const progress = Math.min(1, (time - start) / 180);
            music.volume = Math.max(0, volume * (1 - progress));
            if (progress < 1) musicFade = requestAnimationFrame(fade);
            else {
                music.pause();
                musicFade = 0;
            }
        };
        musicFade = requestAnimationFrame(fade);
    };
    const retryMusicOnGesture = (event) => {
        if (soundToggle?.contains(event.target) || !soundEnabled || !music?.paused) return;
        playMusic();
    };
    if (music && soundToggle) {
        updateSoundLabel();
        document.addEventListener("pointerdown", retryMusicOnGesture, { capture: true });
        document.addEventListener("pointerup", retryMusicOnGesture, { capture: true });
        document.addEventListener("click", retryMusicOnGesture, { capture: true });
        document.addEventListener("keydown", retryMusicOnGesture, { capture: true });
        music.addEventListener("error", markAudioUnavailable);
        soundToggle.addEventListener("click", () => {
            soundEnabled = !soundEnabled;
            if (soundEnabled) playMusic();
            else {
                if (musicFade) cancelAnimationFrame(musicFade);
                musicFade = 0;
                music.pause();
            }
            updateSoundLabel();
        });
    }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timers = new Set();
    const capabilities = [
        "Orbital Mechanics",
        "Spacecraft Guidance",
        "Space Environment",
        "Space Robotics",
        "Satellite Constellations"
    ];
    let finished = false;
    let flightLogo = null;
    let flightAnimation = null;

    if (!overlay || !site || !skip || !caption || !captionIndex || !captionTitle || scenes.length !== 5) {
        root.classList.remove("intro-active");
        window.dispatchEvent(new Event("pd-intro-dismissed"));
        return;
    }

    const tagline = lockup?.querySelector(".intro-tagline");
    const taglineText = tagline?.querySelector("span");
    const logoMark = lockup?.querySelector(".intro-logo-mark");
    const syncEmblemBounds = () => {
        const svg = convergence?.querySelector("svg");
        if (!svg || !logoMark) return;
        // Layout offsets exclude the reveal animation's transforms.
        Object.assign(svg.style, {
            left: logoMark.offsetLeft + "px",
            top: logoMark.offsetTop + "px",
            width: logoMark.offsetWidth + "px",
            height: logoMark.offsetHeight + "px"
        });
    };
    const fitTagline = () => {
        if (!tagline || !taglineText || !logoMark) return;
        tagline.style.removeProperty("font-size");
        const textWidth = taglineText.offsetWidth;
        const targetWidth = logoMark.offsetWidth * 0.8;
        const fontSize = parseFloat(window.getComputedStyle(tagline).fontSize);
        if (textWidth && targetWidth && fontSize) {
            tagline.style.fontSize = `${fontSize * targetWidth / textWidth}px`;
        }
        syncEmblemBounds();
    };
    fitTagline();
    document.fonts?.ready.then(fitTagline);
    window.addEventListener("resize", fitTagline, { passive: true });

    // Each shot is a small 3D wireframe projected into the SVG viewBox. The
    // vertices are the balls; the edges are the sticks. Far-side edges dim
    // naturally, giving the models depth without adding decorative clutter.
    const createGraph = () => ({ vertices: [], edges: [], positions: new Map() });
    const addVertex = (graph, x, y, z, options = {}) => {
        const key = [x, y, z].map(value => value.toFixed(4)).join(",");
        if (graph.positions.has(key)) {
            const index = graph.positions.get(key);
            if (options.accent) graph.vertices[index].accent = true;
            return index;
        }
        const index = graph.vertices.length;
        graph.vertices.push({ x, y, z, radius: options.radius || 4.6, accent: Boolean(options.accent) });
        graph.positions.set(key, index);
        return index;
    };
    const addEdge = (graph, a, b, kind = "model") => graph.edges.push({ a, b, kind });
    const addChain = (graph, points, kind = "model", options = {}) => {
        const vertices = points.map(([x, y, z], index) => addVertex(graph, x, y, z, {
            radius: options.radius || (index === 0 || index === points.length - 1 ? 5.4 : 4.2),
            accent: options.accent
        }));
        for (let index = 1; index < vertices.length; index += 1) addEdge(graph, vertices[index - 1], vertices[index], kind);
        return vertices;
    };

    // A simple satellite bus with two solar arrays, projected into each scene.
    const addSpacecraft = (graph, { x = 0, y = 0, z = 0, scale = 1, yaw = 0 } = {}) => {
        const point = (px, py, pz) => [
            x + scale * (px * Math.cos(yaw) + pz * Math.sin(yaw)),
            y + scale * py,
            z + scale * (-px * Math.sin(yaw) + pz * Math.cos(yaw))
        ];
        const chain = (points, kind = "model") => addChain(graph, points.map(p => point(...p)), kind);
        chain([[-.55,-.5,-.5],[.55,-.5,-.5],[.55,.5,-.5],[-.55,.5,-.5],[-.55,-.5,-.5]]);
        chain([[-.55,-.5,.5],[.55,-.5,.5],[.55,.5,.5],[-.55,.5,.5],[-.55,-.5,.5]]);
        for (const px of [-.55,.55]) for (const py of [-.5,.5]) chain([[px,py,-.5],[px,py,.5]]);
        for (const side of [-1,1]) {
            chain([[0,0,side*.5],[0,0,side*.9]], "accent");
            chain([[-.75,0,side*.9],[.75,0,side*.9],[.75,0,side*2.1],[-.75,0,side*2.1],[-.75,0,side*.9]]);
            chain([[0,0,side*.9],[0,0,side*2.1]]);
            chain([[-.75,0,side*1.5],[.75,0,side*1.5]]);
        }
    };

    const addArrow = (graph, from, to, kind = "accent") => {
        const start = addVertex(graph, ...from, { radius: 4.5 });
        const tip = addVertex(graph, ...to, { radius: 6, accent: true });
        addEdge(graph, start, tip, kind);
        const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
        const length = Math.hypot(dx, dy, dz) || 1;
        const side = [dy / length, -dx / length, 0];
        const wingA = addVertex(graph, to[0] - dx / length * 0.22 + side[0] * 0.15, to[1] - dy / length * 0.22 + side[1] * 0.15, to[2] - dz / length * 0.22 + side[2] * 0.15, { radius: 3.5 });
        const wingB = addVertex(graph, to[0] - dx / length * 0.22 - side[0] * 0.15, to[1] - dy / length * 0.22 - side[1] * 0.15, to[2] - dz / length * 0.22 - side[2] * 0.15, { radius: 3.5 });
        addEdge(graph, tip, wingA, kind);
        addEdge(graph, tip, wingB, kind);
    };

    const addGlobe = (graph, center, radius) => {
        const point = (lat, lon) => [
            center[0] + radius * Math.cos(lat) * Math.cos(lon),
            center[1] + radius * Math.sin(lat),
            center[2] + radius * Math.cos(lat) * Math.sin(lon)
        ];
        for (const lat of [-Math.PI / 3, -Math.PI / 6, 0, Math.PI / 6, Math.PI / 3]) {
            const ring = Array.from({ length: 17 }, (_, i) => point(lat, i * Math.PI / 8));
            addChain(graph, ring, "grid", { radius: 2.2 });
        }
        for (const lon of [0, Math.PI / 3, 2 * Math.PI / 3]) {
            const arc = Array.from({ length: 13 }, (_, i) => {
                const angle = i * Math.PI / 6;
                return [
                    center[0] + radius * Math.cos(angle) * Math.cos(lon),
                    center[1] + radius * Math.sin(angle),
                    center[2] + radius * Math.cos(angle) * Math.sin(lon)
                ];
            });
            addChain(graph, arc, "grid", { radius: 2.2 });
        }
    };

    const shotGeometry = (() => {
        // A planet with a single inclined orbital path.
        const orbital = createGraph();
        addGlobe(orbital, [0, 0, 0], 1.1);
        const orbit = Array.from({ length: 33 }, (_, i) => {
            const angle = i * Math.PI / 16;
            return [3.7 * Math.cos(angle), 1.15 * Math.sin(angle), 2.3 * Math.sin(angle)];
        });
        addChain(orbital, orbit, "route", { radius: 3.4, accent: true });
        addSpacecraft(orbital, { x: 3.1, y: 0.7, z: 1.2, scale: 0.42, yaw: 0.6 });

        // A spacecraft and a separated guidance trajectory.
        const guidance = createGraph();
        addChain(guidance, [
            [-4.2,-1.0,1.5], [-3,-0.8,1.1], [-1.7,-0.55,.65],
            [-.2,-.3,.2], [1.4,0,-.35], [3.1,.3,-.9], [4.2,.55,-1.2]
        ], "route", { radius: 5, accent: true });
        addSpacecraft(guidance, { x: -.5, y: 1.25, z: .1, scale: 1.05, yaw: .4 });
        addArrow(guidance, [1.8,1.25,-.6], [3.4,1.6,-1.1]);

        // A sparse terrain mesh and a survey line over the surface.
        const terrain = createGraph();
        const xs = [-3.8,-2.3,-.8,.8,2.3,3.8];
        const zs = [-2,-1,0,1,2];
        const surface = (x,z) => [x, .34 * Math.cos(x * .8) * Math.sin(z * 1.3) - .8, z];
        for (const x of xs) addChain(terrain, zs.map(z => surface(x,z)), "grid", { radius: 2.7 });
        for (const z of zs) addChain(terrain, xs.map(x => surface(x,z)), "grid", { radius: 2.7 });
        addChain(terrain, [[-3.4,.4,-1.4],[-1.8,.55,-.8],[0,.7,-.2],[1.8,.8,.5],[3.4,.9,1.1]], "route", { radius: 4.5, accent: true });
        addSpacecraft(terrain, { x: -3.1, y: 1.2, z: -1.4, scale: .52 });

        // A robotic arm reaching from a lander toward a sample.
        const robotics = createGraph();
        const base = [
            [-2.8,-.8,-1],[-.9,-.8,-1],[-.9,-.8,1],[-2.8,-.8,1],[-2.8,-.8,-1]
        ];
        addChain(robotics, base, "grid", { radius: 4 });
        addChain(robotics, [
            [-2.8,-.8,-1],[-2.8,-.3,-1],[-.9,-.3,-1],[-.9,-.8,-1]
        ], "model", { radius: 3 });
        addChain(robotics, [
            [-2.8,-.3,-1],[-2.8,-.3,1],[-.9,-.3,1],[-.9,-.3,-1]
        ], "model", { radius: 3 });
        addChain(robotics, [
            [-2.8,-.3,1],[-2.8,-.8,1]
        ], "model", { radius: 3 });
        addChain(robotics, [[-1.9,-.8,0],[-1.9,.2,0],[-.5,1.4,.2],[1.2,1.1,.5],[2.1,.15,.7]], "accent", { radius: 7, accent: true });
        addChain(robotics, [[2.1,.15,.7],[2.55,-.15,.5],[2.4,-.45,.5]], "model", { radius: 3.5 });
        addChain(robotics, [[2.1,.15,.7],[1.85,-.15,.95],[2,-.45,.95]], "model", { radius: 3.5 });
        addChain(robotics, [[1.4,-.9,-.1],[2.8,-.9,-.1],[2.8,-.9,1.4],[1.4,-.9,1.4],[1.4,-.9,-.1]], "grid", { radius: 3 });

        // Three satellites with clear separation and inter-satellite links.
        const constellation = createGraph();
        const positions = [
            { x: -4, y: .3, z: .2, yaw: .05 },
            { x: 1.5, y: .9, z: -3.1, yaw: -.6 },
            { x: 2.8, y: -.5, z: 2.8, yaw: .6 }
        ];
        const centers = positions.map(p => addVertex(constellation, p.x, p.y, p.z, { radius: 5, accent: true }));
        for (let i = 0; i < 3; i++) addEdge(constellation, centers[i], centers[(i + 1) % 3], "network");
        positions.forEach(p => addSpacecraft(constellation, { ...p, scale: .52 }));
        return [orbital, guidance, terrain, robotics, constellation];
    })();

    const svgNS = "http://www.w3.org/2000/svg";
    const projection = (vertex) => [
        600 + (vertex.x - vertex.z) * 75,
        338 + ((vertex.x + vertex.z) * 0.46 - vertex.y) * 82
    ];
    const buildScene = (scene, graph, index) => {
        // Fit every domain graphic into the same invisible stage. This keeps
        // the fleet and other compact subjects as present as the larger models.
        const projectedVertices = graph.vertices.map(projection);
        const bounds = projectedVertices.reduce((current, [x, y]) => ({
            left: Math.min(current.left, x),
            right: Math.max(current.right, x),
            top: Math.min(current.top, y),
            bottom: Math.max(current.bottom, y)
        }), { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity });
        const frame = { x: 600, y: 325, width: 1050, height: 510 };
        const fitScale = Math.min(
            frame.width / Math.max(1, bounds.right - bounds.left),
            frame.height / Math.max(1, bounds.bottom - bounds.top)
        );
        const boundsCenterX = (bounds.left + bounds.right) / 2;
        const boundsCenterY = (bounds.top + bounds.bottom) / 2;
        const fitPosition = (vertex) => {
            const [x, y] = projection(vertex);
            return [
                frame.x + (x - boundsCenterX) * fitScale,
                frame.y + (y - boundsCenterY) * fitScale
            ];
        };

        const appendLayer = (className, suffix) => {
            const layer = document.createElementNS(svgNS, "g");
            layer.setAttribute("class", className);
            const defs = document.createElementNS(svgNS, "defs");
            const ball = document.createElementNS(svgNS, "radialGradient");
            ball.setAttribute("id", `graph-ball-${index}-${suffix}`);
            ball.setAttribute("cx", "29%");
            ball.setAttribute("cy", "23%");
            ball.setAttribute("r", "78%");
            [["0%", "#effdff"], ["28%", "#83ddf2"], ["100%", "#2d668f"]].forEach(([offset, color]) => {
                const stop = document.createElementNS(svgNS, "stop");
                stop.setAttribute("offset", offset);
                stop.setAttribute("stop-color", color);
                ball.append(stop);
            });
            const gold = document.createElementNS(svgNS, "radialGradient");
            gold.setAttribute("id", `graph-gold-${index}-${suffix}`);
            gold.setAttribute("cx", "29%");
            gold.setAttribute("cy", "23%");
            [["0%", "#fff2ae"], ["34%", "#f4c950"], ["100%", "#9c6520"]].forEach(([offset, color]) => {
                const stop = document.createElementNS(svgNS, "stop");
                stop.setAttribute("offset", offset);
                stop.setAttribute("stop-color", color);
                gold.append(stop);
            });
            defs.append(ball, gold);
            const back = document.createElementNS(svgNS, "g");
            back.setAttribute("class", "graph-lines-back");
            const front = document.createElementNS(svgNS, "g");
            front.setAttribute("class", "graph-lines");
            const accents = document.createElementNS(svgNS, "g");
            accents.setAttribute("class", "graph-lines-accent");
            const links = document.createElementNS(svgNS, "g");
            links.setAttribute("class", "graph-links");

            graph.edges.forEach((edge) => {
                const a = graph.vertices[edge.a];
                const b = graph.vertices[edge.b];
                const [x1, y1] = fitPosition(a);
                const [x2, y2] = fitPosition(b);
                const line = document.createElementNS(svgNS, "path");
                line.setAttribute("d", `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`);
                if (edge.kind === "network") links.append(line);
                else if (edge.kind === "accent" || edge.kind === "route") accents.append(line);
                else if ((a.z + b.z) < -0.04) back.append(line);
                else front.append(line);
            });

            const points = document.createElementNS(svgNS, "g");
            points.setAttribute("class", "graph-points");
            graph.vertices
                .map((vertex) => ({ vertex, position: fitPosition(vertex) }))
                .sort((a, b) => a.vertex.z - b.vertex.z)
                .forEach(({ vertex, position: [cx, cy] }) => {
                    const circle = document.createElementNS(svgNS, "circle");
                    circle.setAttribute("cx", cx.toFixed(1));
                    circle.setAttribute("cy", cy.toFixed(1));
                    circle.setAttribute("r", String(vertex.radius * Math.min(fitScale, 0.85)));
                    circle.setAttribute("class", `graph-node${vertex.accent ? " graph-node-accent" : ""}${vertex.z < -0.04 ? " graph-node-back" : ""}`);
                    circle.setAttribute("fill", `url(#graph-${vertex.accent ? "gold" : "ball"}-${index}-${suffix})`);
                    points.append(circle);
                });

            layer.append(defs, links, back, front, accents, points);
            return layer;
        };
        scene.replaceChildren(appendLayer("art-base", "base"), appendLayer("art-lit", "lit"));
    };
    scenes.forEach((scene, index) => buildScene(scene, shotGeometry[index], index));

    const later = (callback, delay) => {
        const timer = window.setTimeout(() => {
            timers.delete(timer);
            callback();
        }, delay);
        timers.add(timer);
        return timer;
    };

    const clearTimers = () => {
        timers.forEach(window.clearTimeout);
        timers.clear();
        if (window.__pdIntroFailsafe) {
            window.clearTimeout(window.__pdIntroFailsafe);
            window.__pdIntroFailsafe = null;
        }
    };

    const release = () => {
        if (finished) return;
        finished = true;
        document.removeEventListener("pointerdown", retryMusicOnGesture, true);
        document.removeEventListener("pointerup", retryMusicOnGesture, true);
        document.removeEventListener("click", retryMusicOnGesture, true);
        document.removeEventListener("keydown", retryMusicOnGesture, true);
        fadeMusic();
        clearTimers();
        flightAnimation?.cancel();
        flightAnimation = null;
        flightLogo?.remove();
        flightLogo = null;
        scenes.forEach((scene) => scene.classList.remove("is-active"));
        caption.classList.remove("is-active");
        convergence.classList.remove("is-active", "is-handing-off");
        lockup.classList.remove("is-active");
        root.classList.remove("intro-active", "intro-fading", "intro-handoff");
        overlay.setAttribute("aria-hidden", "true");
        site.inert = false;
        document.body.style.removeProperty("overflow");
        if (overlay.contains(document.activeElement)) skip.blur();
        window.dispatchEvent(new Event("pd-intro-dismissed"));
    };

    const createLogoFlight = () => {
        const source = lockup.querySelector(".intro-logo-mark");
        const target = document.querySelector(".brand-logo-shell");
        if (!source || !target || typeof source.animate !== "function") return null;

        const from = source.getBoundingClientRect();
        const to = target.getBoundingClientRect();
        if (!from.width || !from.height || !to.width || !to.height) return null;

        const flight = source.cloneNode(true);
        flight.className = "intro-flight-logo";
        flight.setAttribute("aria-hidden", "true");
        flight.querySelector(".intro-logo-glint")?.remove();
        Object.assign(flight.style, {
            left: `${from.left}px`,
            top: `${from.top}px`,
            width: `${from.width}px`,
            height: `${from.height}px`
        });
        document.body.append(flight);

        try {
            const animation = flight.animate([
                { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
                { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` }
            ], {
                duration: 1120,
                easing: "cubic-bezier(.2, .72, .2, 1)",
                fill: "forwards"
            });
            return { element: flight, animation };
        } catch (error) {
            flight.remove();
            return null;
        }
    };

    const beginDismiss = ({ handoff = false } = {}) => {
        if (finished || root.classList.contains("intro-fading")) return;
        clearTimers();
        if (!handoff) fadeMusic();
        const logoFlight = handoff && !reducedMotion.matches ? createLogoFlight() : null;
        root.classList.add("intro-fading");
        site.inert = false;
        if (logoFlight) {
            flightLogo = logoFlight.element;
            flightAnimation = logoFlight.animation;
            root.classList.add("intro-handoff");
            overlay.setAttribute("aria-hidden", "true");
            flightAnimation.onfinish = () => release();
            later(release, 1500);
            return;
        }
        later(release, 736);
    };

    const startScene = (index, elapsedInShot = 0) => {
        if (finished) return;
        scenes.forEach((scene, current) => {
            if (current === index) {
                scene.querySelector(".art-lit").style.animationDelay = `-${elapsedInShot}ms`;
            }
            scene.classList.toggle("is-active", current === index);
            scene.dataset.direction = current % 2 === 0 ? "ltr" : "rtl";
        });
        scenes[index].setAttribute("aria-label", `Scene ${index + 1} of 5`);
        caption.classList.remove("is-active");
        caption.dataset.shot = String(index + 1);
        captionIndex.textContent = `${String(index + 1).padStart(2, "0")} / 05`;
        captionTitle.textContent = capabilities[index];
        void caption.offsetWidth;
        caption.classList.add("is-active");
    };

    const playIntro = () => {
        if (reducedMotion.matches) return;
        clearTimers();
        finished = false;
        scenes.forEach((scene) => scene.classList.remove("is-active"));
        caption.classList.remove("is-active");
        convergence.classList.remove("is-active", "is-handing-off");
        lockup.classList.remove("is-active");
        root.classList.remove("intro-fading");
        root.classList.add("intro-active");
        site.inert = true;
        overlay.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
        musicStartedAt = performance.now();
        playMusic();
        skip.focus({ preventScroll: true });

        window.__pdIntroFailsafe = window.setTimeout(() => {
            if (!finished) release();
        }, 16000);

        // Use the music clock for shot boundaries so timer delays do not
        // accumulate between the light sweeps and their recorded pulses.
        const atIntroTime = (callback, offset) => {
            later(callback, Math.max(0, musicStartedAt + offset - performance.now()));
        };
        const advance = () => {
            if (finished) return;
            const elapsed = performance.now() - musicStartedAt;
            const shot = Math.max(0, Math.floor((elapsed - 400) / 600));
            if (shot < scenes.length) {
                startScene(shot, Math.max(0, elapsed - (400 + shot * 600)));
                atIntroTime(advance, 400 + (shot + 1) * 600);
                return;
            }
            scenes.forEach((scene) => scene.classList.remove("is-active"));
            caption.classList.remove("is-active");
            convergence.classList.add("is-active");
            // Hand off immediately after both 800ms revolutions.
            later(() => {
                const motion = document.querySelector("#emblem-orbit-motion");
                if (motion?.beginElement) {
                    motion.parentElement.setAttribute("visibility", "visible");
                    motion.beginElement();
                }
                later(() => {
                    if (finished || root.classList.contains("intro-fading")) return;
                    convergence.classList.add("is-handing-off");
                    lockup.classList.add("is-active");
                    later(() => convergence.classList.remove("is-active", "is-handing-off"), 380);
                    later(() => beginDismiss({ handoff: true }), 2520);
                }, 1600);
            }, 500);
        };
        atIntroTime(advance, 400);
    };

    skip.addEventListener("click", beginDismiss);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !finished) beginDismiss();
    });

    const onMotionChange = (event) => {
        if (event.matches) beginDismiss();
    };
    reducedMotion.addEventListener?.("change", onMotionChange);
    playIntro();
})();
