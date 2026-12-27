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
        "GNSS-Denied Navigation",
        "Ground Robotics",
        "Survey Coverage",
        "Field Perception",
        "Robot Coordination"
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

    // Project each terrain study as a ball-and-stick model.
    const addTerrain = (graph, flat = false) => {
        const height = (x, z) => flat ? -.7 : -.7 +
            .95 * Math.exp(-((x + 1.4) ** 2 + (z - .8) ** 2) / 4) + .17 * Math.sin(x * 1.1 + z * .6);
        const rows = [];
        for (let j = 0; j < 9; j++) {
            const row = [];
            for (let i = 0; i < 13; i++) {
                const x = -4 + i * 8 / 12, z = -3.2 + j * 6.4 / 8;
                row.push(addVertex(graph, x, height(x, z), z, { radius: 1.7 }));
            }
            rows.push(row);
        }
        rows.forEach((row, j) => row.forEach((id, i) => {
            if (i) addEdge(graph, row[i - 1], id, "grid");
            if (j) addEdge(graph, rows[j - 1][i], id, "grid");
        }));
        return height;
    };
    const addRover = (graph, x, y, z, scale = 1) => {
        const point = ([a, b, c]) => [x + a * scale, y + b * scale, z + c * scale];
        const chain = (points, kind = "model") => addChain(graph, points.map(point), kind, { radius: 3 });
        for (const h of [0, .4]) chain([[-.9,h,-.55],[.9,h,-.55],[.9,h,.55],[-.9,h,.55],[-.9,h,-.55]]);
        for (const a of [-.9,.9]) for (const c of [-.55,.55]) chain([[a,0,c],[a,.4,c]]);
        for (const a of [-.65,.65]) for (const c of [-.7,.7]) {
            chain(Array.from({length:13}, (_, i) => [a + .28 * Math.cos(i * Math.PI / 6), -.15 + .28 * Math.sin(i * Math.PI / 6), c]), "accent");
            chain([[a,-.15,c],[a,.13,c]], "accent");
        }
        chain([[0,.4,0],[0,1.15,0],[.3,1.15,0]], "accent");
        chain([[-.25,.4,-.3],[-.25,.65,.3],[.5,.65,.3],[.5,.4,-.3]]);
    };
    const shotGeometry = (() => {
        const navigation = createGraph();
        const navHeight = addTerrain(navigation);
        addRover(navigation, -2.8, navHeight(-2.8, -.8) + .43, -.8, .9);
        const route = [[-2.8,-.8],[-1.8,-.4],[-.6,.2],[.7,.5],[1.8,1.2],[3,1.5]];
        addChain(navigation, route.map(([x,z]) => [x, navHeight(x,z) + .08, z]), "accent", { radius: 3 });
        for (const [x,z] of [[-1.5,1.8],[.8,-1.5],[2.8,2.3]]) {
            addChain(navigation, [[x,navHeight(x,z),z],[x,navHeight(x,z)+.45,z]], "accent", { radius: 4, accent: true });
        }
        const rover = createGraph();
        const roverHeight = addTerrain(rover);
        addRover(rover, -1, roverHeight(-1, 0) + .43, 0, 1.15);
        const coverage = createGraph();
        addTerrain(coverage, true);
        const lanes = [];
        for (let j = 0; j < 7; j++) {
            const z = -2.8 + j * .92;
            lanes.push([j % 2 ? 3.5 : -3.5, -.62, z], [j % 2 ? -3.5 : 3.5, -.62, z]);
        }
        addChain(coverage, lanes, "accent", { radius: 3 });
        const mapping = createGraph();
        const mappingHeight = addTerrain(mapping);
        addRover(mapping, -1.4, mappingHeight(-1.4, 0) + .4, 0, .85);
        for (const [x,z] of [[1,-2],[3,-1],[3,1],[1,2.5],[-.5,2]]) {
            addChain(mapping, [[-1.4, .8, 0], [x, mappingHeight(x,z) + .03, z]], "accent", { radius: 2.5 });
        }
        const teams = createGraph();
        addTerrain(teams, true);
        const positions = [[-2,-1.5],[2,-1],[0,2]];
        positions.forEach(([x,z]) => addRover(teams, x, -.32, z, .65));
        addChain(teams, positions.concat([positions[0]]).map(([x,z]) => [x,.3,z]), "network", { radius: 3 });
        return [navigation, rover, coverage, mapping, teams];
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
            [["0%", "#f3eaff"], ["28%", "#b783ff"], ["100%", "#43008c"]].forEach(([offset, color]) => {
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
            // Hold the traced terrain emblem before the lockup handoff.
            later(() => {
                if (finished || root.classList.contains("intro-fading")) return;
                document.querySelector("#terrain-moving-dot")?.setAttribute("visibility", "visible");
                document.querySelector("#terrain-dot-motion")?.beginElement?.();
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
