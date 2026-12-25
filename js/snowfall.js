(function () {
    "use strict";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function startSnowfall() {
        if (document.getElementById("hipster-snowfall")) return;

        const canvas = document.createElement("canvas");
        canvas.id = "hipster-snowfall";

        Object.assign(canvas.style, {
            position: "fixed",
            inset: "0",
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: "99999",
            opacity: "1",
            transition: "opacity 1s ease"
        });

        document.body.appendChild(canvas);

        const ctx = canvas.getContext("2d");
        let width, height, flakes = [];
        let animationId;
        const startTime = performance.now();
        const duration = 15000;

        function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;

            canvas.width = width * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const count = width < 600 ? 28 : 55;

            flakes = Array.from({ length: count }, () => ({
                x: Math.random() * width,
                y: Math.random() * height,
                radius: 1 + Math.random() * 2.2,
                speed: 0.7 + Math.random() * 1.3,
                drift: -0.35 + Math.random() * 0.7,
                opacity: 0.35 + Math.random() * 0.55,
                phase: Math.random() * Math.PI * 2
            }));
        }

        function draw(now) {
            const elapsed = now - startTime;

            if (elapsed >= duration) {
                cancelAnimationFrame(animationId);
                canvas.remove();
                return;
            }

            if (elapsed >= duration - 1000) {
                canvas.style.opacity = "0";
            }

            ctx.clearRect(0, 0, width, height);

            flakes.forEach(flake => {
                flake.y += flake.speed;
                flake.x += flake.drift + Math.sin(now / 900 + flake.phase) * 0.25;

                if (flake.y > height + 5) {
                    flake.y = -5;
                    flake.x = Math.random() * width;
                }

                if (flake.x < -5) flake.x = width + 5;
                if (flake.x > width + 5) flake.x = -5;

                ctx.beginPath();
                ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(255,255,255," + flake.opacity + ")";
                ctx.shadowBlur = 5;
                ctx.shadowColor = "rgba(255,255,255,0.7)";
                ctx.fill();
            });

            ctx.shadowBlur = 0;
            animationId = requestAnimationFrame(draw);
        }

        resize();
        window.addEventListener("resize", resize);
        animationId = requestAnimationFrame(draw);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startSnowfall, { once: true });
    } else {
        startSnowfall();
    }
})();