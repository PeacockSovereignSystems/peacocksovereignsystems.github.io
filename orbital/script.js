"use strict";

/* ================================================================
   PEACOCK ORBITAL EMPIRE
   Single-page website interaction script
   ================================================================ */


/* Add the JavaScript-enabled class immediately. */

document.documentElement.classList.add("js");


document.addEventListener("DOMContentLoaded", () => {

    /* ============================================================
       1. ELEMENT REFERENCES
       ============================================================ */

    const body = document.body;

    const menuToggle = document.querySelector(".menu-toggle");

    const sidebar = document.querySelector("#site-navigation");

    const navLinks = Array.from(
        document.querySelectorAll("[data-nav-link]")
    );

    const pageSections = Array.from(
        document.querySelectorAll("[data-section]")
    );

    const revealElements = Array.from(
        document.querySelectorAll(".reveal")
    );

    const fallbackImages = Array.from(
        document.querySelectorAll("[data-fallback-image]")
    );

    const backToTopButton =
        document.querySelector("#back-to-top");

    // One continuous, pointer-transparent stroke, rendered only while moving or fading.
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");
    const trailCanvas = document.createElement("canvas");
    trailCanvas.className = "spacetime-trail";
    trailCanvas.setAttribute("aria-hidden", "true");
    const ctx = trailCanvas.getContext("2d");
    if (ctx) {
        body.append(trailCanvas);
        const points = [];
        const lifetime = 360;
        let frame = 0;
        let lastMovement = 0;
        let width = 0;
        let height = 0;

        const resizeTrail = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
            trailCanvas.width = Math.round(width * ratio);
            trailCanvas.height = Math.round(height * ratio);
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        };
        const clearTrail = () => {
            if (frame) cancelAnimationFrame(frame);
            frame = 0;
            points.length = 0;
            ctx.clearRect(0, 0, width, height);
        };
        const drawTrail = (time) => {
            frame = 0;
            if (document.hidden || reducedMotion.matches || !finePointer.matches) {
                clearTrail();
                return;
            }
            ctx.clearRect(0, 0, width, height);
            while (points.length && time - points[0].time > lifetime) points.shift();
            if (points.length > 120) points.splice(0, points.length - 120);

            if (points.length > 1) {
                const first = points[0];
                const last = points[points.length - 1];
                ctx.beginPath();
                ctx.moveTo(first.x, first.y);
                for (let i = 1; i < points.length - 1; i++) {
                    const p = points[i];
                    const next = points[i + 1];
                    ctx.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2);
                }
                ctx.lineTo(last.x, last.y);
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                const gradient = ctx.createLinearGradient(first.x, first.y,
                    last.x === first.x && last.y === first.y ? last.x + 1 : last.x, last.y);
                gradient.addColorStop(0, "rgba(174, 120, 255, 0)");
                gradient.addColorStop(.45, "rgba(174, 120, 255, .30)");
                gradient.addColorStop(1, "rgba(195, 155, 255, .68)");
                ctx.globalAlpha = Math.min(1, Math.max(0, 1 - (time - lastMovement) / lifetime));
                ctx.strokeStyle = gradient;
                ctx.lineWidth = 4;
                ctx.globalAlpha *= .22;
                ctx.stroke();
                ctx.globalAlpha = Math.min(1, Math.max(0, 1 - (time - lastMovement) / lifetime));
                ctx.lineWidth = 1.8;
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
            if (points.length) frame = requestAnimationFrame(drawTrail);
        };
        const updateTrail = (event) => {
            if (reducedMotion.matches || !finePointer.matches || document.hidden ||
                event.pointerType === "touch") return;
            const samples = event.getCoalescedEvents?.() || [];
            const now = performance.now();
            for (const sample of samples.length ? samples : [event]) {
                const previous = points[points.length - 1];
                if (!previous || previous.x !== sample.clientX || previous.y !== sample.clientY) {
                    points.push({ x: sample.clientX, y: sample.clientY, time: now });
                }
            }
            // The final point is the actual pointer position, with no easing delay.
            const last = points[points.length - 1];
            if (!last || last.x !== event.clientX || last.y !== event.clientY) {
                points.push({ x: event.clientX, y: event.clientY, time: now });
            }
            lastMovement = now;
            if (!frame) frame = requestAnimationFrame(drawTrail);
        };
        resizeTrail();
        window.addEventListener("resize", resizeTrail, { passive: true });
        document.addEventListener("pointermove", updateTrail, { passive: true, capture: true });
        document.addEventListener("visibilitychange", clearTrail);
        document.documentElement.addEventListener("pointerleave", clearTrail);
        reducedMotion.addEventListener?.("change", clearTrail);
        finePointer.addEventListener?.("change", clearTrail);
    }

    const contactEmail = document.querySelector('meta[name="poe-contact-email"]')?.content.trim();
    if (contactEmail) {
        document.querySelectorAll("[data-contact-link]").forEach((link) => {
            const query = new URLSearchParams();
            if (link.dataset.contactSubject) query.set("subject", link.dataset.contactSubject);
            if (link.dataset.contactBody) query.set("body", link.dataset.contactBody);
            const queryString = query.toString();
            link.href = `mailto:${contactEmail}${queryString ? `?${queryString}` : ""}`;
            if (link.hasAttribute("data-contact-label")) link.textContent = contactEmail;
        });
    }

    const briefingForm = document.querySelector("[data-briefing-form]");
    if (briefingForm && contactEmail) {
        briefingForm.method = "POST";
        briefingForm.action = `https://formsubmit.co/ajax/${encodeURIComponent(contactEmail)}`;

        briefingForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const submitButton = briefingForm.querySelector('[type="submit"]');
            const status = briefingForm.querySelector("[data-briefing-status]");
            if (!submitButton || !status) return;

            submitButton.disabled = true;
            status.textContent = "Sending your inquiry…";

            try {
                const response = await fetch(briefingForm.action, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify(Object.fromEntries(new FormData(briefingForm)))
                });
                const result = await response.json();

                if (!response.ok || result.success === false || result.success === "false") {
                    throw new Error(result.message || "The message could not be sent.");
                }

                briefingForm.reset();
                status.textContent = "Your inquiry has been submitted. Thank you.";
            } catch (error) {
                status.textContent = "We couldn't send that just now. Please try again or email us directly.";
            } finally {
                submitButton.disabled = false;
            }
        });
    }


    /* ============================================================
       3. IMAGE FALLBACKS
       ============================================================ */

    const applyImageFallback = (image) => {
        const parent = image.parentElement;

        if (parent) {
            parent.classList.add("has-missing-image");
        }
    };


    fallbackImages.forEach((image) => {

        image.addEventListener("error", () => {
            applyImageFallback(image);
        });

        /*
         * This also catches images that failed before the event
         * listener was attached.
         */

        if (
            image.complete &&
            image.naturalWidth === 0
        ) {
            applyImageFallback(image);
        }

    });


    /* ============================================================
       4. MOBILE NAVIGATION
       ============================================================ */

    const closeMobileNavigation = () => {

        body.classList.remove("nav-open");

        if (menuToggle) {
            menuToggle.setAttribute(
                "aria-expanded",
                "false"
            );
        }

    };


    const openMobileNavigation = () => {

        body.classList.add("nav-open");

        if (menuToggle) {
            menuToggle.setAttribute(
                "aria-expanded",
                "true"
            );
        }

    };


    if (menuToggle && sidebar) {

        menuToggle.addEventListener("click", () => {

            const isOpen =
                body.classList.contains("nav-open");

            if (isOpen) {
                closeMobileNavigation();
            } else {
                openMobileNavigation();
            }

        });

    }


    navLinks.forEach((link) => {

        link.addEventListener("click", () => {

            if (window.innerWidth <= 840) {
                closeMobileNavigation();
            }

        });

    });


    window.addEventListener("resize", () => {

        if (window.innerWidth > 840) {
            closeMobileNavigation();
        }

    });


    document.addEventListener("keydown", (event) => {

        if (
            event.key === "Escape" &&
            body.classList.contains("nav-open")
        ) {
            closeMobileNavigation();

            if (menuToggle) {
                menuToggle.focus();
            }
        }

    });


    /* ============================================================
       5. SCROLL REVEAL
       ============================================================ */

    const prefersReducedMotion =
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

    const productArchitectureDetails = Array.from(
        document.querySelectorAll(
            "#heritage-simulators .product-architecture"
        )
    );

    productArchitectureDetails.forEach((details) => {
        const summary = details.querySelector("summary");
        const panel = details.querySelector(
            ".product-architecture-panel"
        );

        if (!summary || !panel) {
            return;
        }

        summary.addEventListener("click", (event) => {
            event.preventDefault();

            if (details.dataset.animating === "true") {
                return;
            }

            const opening = !details.open;

            if (
                window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches
            ) {
                details.open = opening;
                return;
            }

            details.dataset.animating = "true";
            panel.style.overflowY = "hidden";

            if (opening) {
                details.open = true;
                panel.style.height = "0px";
                panel.style.opacity = "0";
            } else {
                panel.style.height = `${panel.getBoundingClientRect().height}px`;
                panel.style.opacity = "1";
            }

            panel.getBoundingClientRect();

            let fallbackTimer;

            const finishAnimation = () => {
                if (details.dataset.animating !== "true") {
                    return;
                }

                window.clearTimeout(fallbackTimer);
                panel.removeEventListener(
                    "transitionend",
                    finishOnTransition
                );
                panel.removeEventListener(
                    "transitioncancel",
                    finishOnTransition
                );

                if (!opening) {
                    details.open = false;
                }

                panel.style.removeProperty("height");
                panel.style.removeProperty("opacity");
                panel.style.removeProperty("overflow-y");
                delete details.dataset.animating;
            };

            const finishOnTransition = (transitionEvent) => {
                if (
                    transitionEvent.target === panel &&
                    transitionEvent.propertyName === "height"
                ) {
                    finishAnimation();
                }
            };

            panel.addEventListener(
                "transitionend",
                finishOnTransition
            );
            panel.addEventListener(
                "transitioncancel",
                finishOnTransition
            );

            window.requestAnimationFrame(() => {
                if (details.dataset.animating !== "true") {
                    return;
                }

                if (opening) {
                    panel.style.height = `${panel.scrollHeight}px`;
                    panel.style.opacity = "1";
                } else {
                    panel.style.height = "0px";
                    panel.style.opacity = "0";
                }
            });

            fallbackTimer = window.setTimeout(
                finishAnimation,
                450
            );
        });
    });


    if (
        "IntersectionObserver" in window &&
        !prefersReducedMotion
    ) {

        const revealObserver =
            new IntersectionObserver(
                (entries, observer) => {

                    entries.forEach((entry) => {

                        if (!entry.isIntersecting) {
                            return;
                        }

                        entry.target.classList.add(
                            "is-visible"
                        );

                        observer.unobserve(entry.target);

                    });

                },
                {
                    threshold: 0.08,
                    rootMargin: "0px 0px -40px 0px"
                }
            );


        revealElements.forEach((element) => {
            revealObserver.observe(element);
        });

    } else {

        revealElements.forEach((element) => {
            element.classList.add("is-visible");
        });

    }


    /* ============================================================
       6. ACTIVE NAVIGATION SECTION
       ============================================================ */

    const setActiveNavigationLink = (sectionId) => {

        navLinks.forEach((link) => {

            const linkTarget =
                link.getAttribute("href");

            const shouldBeActive =
                linkTarget === `#${sectionId}`;

            link.classList.toggle(
                "is-active",
                shouldBeActive
            );

            if (shouldBeActive) {
                link.setAttribute(
                    "aria-current",
                    "location"
                );
            } else {
                link.removeAttribute("aria-current");
            }

        });

    };


    // Section height must not affect whether its navigation link can activate.
    const updateActiveNavigation = () => {
        if (backToTopButton) {
            backToTopButton.hidden = window.scrollY <= 600;
        }

        if (pageSections.length === 0) {
            return;
        }

        const readingLine = window.innerHeight * 0.18;
        let activeSection = pageSections[0];

        for (const section of pageSections) {
            if (section.getBoundingClientRect().top > readingLine) {
                break;
            }
            activeSection = section;
        }

        setActiveNavigationLink(activeSection.id);
    };

    let navigationFramePending = false;
    const scheduleNavigationUpdate = () => {
        if (navigationFramePending) {
            return;
        }
        navigationFramePending = true;
        window.requestAnimationFrame(() => {
            navigationFramePending = false;
            updateActiveNavigation();
        });
    };

    window.addEventListener("scroll", scheduleNavigationUpdate, { passive: true });
    window.addEventListener("resize", scheduleNavigationUpdate);
    window.addEventListener("pageshow", scheduleNavigationUpdate);
    window.addEventListener("load", scheduleNavigationUpdate);
    updateActiveNavigation();


    /* ============================================================
       7. SMOOTH INTERNAL NAVIGATION
       ============================================================ */

    const internalLinks = Array.from(
        document.querySelectorAll(
            'a[href^="#"]'
        )
    );


    internalLinks.forEach((link) => {

        link.addEventListener("click", (event) => {

            const targetId =
                link.getAttribute("href");

            if (
                !targetId ||
                targetId === "#"
            ) {
                return;
            }

            const targetElement =
                document.querySelector(targetId);

            if (!targetElement) {
                return;
            }

            /*
             * Native smooth scrolling remains the default.
             * Reduced-motion users receive immediate navigation.
             */

            if (prefersReducedMotion) {

                event.preventDefault();

                targetElement.scrollIntoView({
                    behavior: "auto",
                    block: "start"
                });

            }

        });

    });


    /* ============================================================
       8. EXTERNAL LINK SAFETY
       ============================================================ */

    const externalLinks = Array.from(
        document.querySelectorAll(
            'a[target="_blank"]'
        )
    );


    externalLinks.forEach((link) => {

        const existingRel =
            link.getAttribute("rel") || "";

        const requiredValues = [
            "noopener",
            "noreferrer"
        ];

        const relValues =
            new Set(
                existingRel
                    .split(/\s+/)
                    .filter(Boolean)
            );

        requiredValues.forEach((value) => {
            relValues.add(value);
        });

        link.setAttribute(
            "rel",
            Array.from(relValues).join(" ")
        );

    });

});
