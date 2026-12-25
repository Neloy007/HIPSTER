
/* =========================================================
   HIPSTER - EXCLUSIVE MEGA MENU
   ONE MENU OPEN AT A TIME
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    const nav = document.querySelector(".category-menu");

    if (!nav) return;

    let closeTimer = null;

    function closeAllMenus() {

        nav.querySelectorAll(".nav-item.has-mega").forEach(item => {

            item.classList.remove("mega-open");

            const panel = item.querySelector(".mega-panel");

            if (panel) {
                panel.classList.remove("mega-visible");
            }

        });

    }

    function openMenu(item) {

        if (window.innerWidth <= 600) return;

        clearTimeout(closeTimer);

        // Close every other menu first
        closeAllMenus();

        const panel = item.querySelector(".mega-panel");

        if (!panel) return;

        item.classList.add("mega-open");
        panel.classList.add("mega-visible");

    }

    function scheduleClose() {

        clearTimeout(closeTimer);

        closeTimer = setTimeout(() => {
            closeAllMenus();
        }, 250);

    }

    function attachMenu(item) {

        if (item.dataset.megaInitialized === "true") return;

        const panel = item.querySelector(".mega-panel");
        const trigger = item.querySelector(".nav-link");

        if (!panel || !trigger) return;

        item.dataset.megaInitialized = "true";

        // Hover opens the selected menu
        item.addEventListener("mouseenter", () => {
            openMenu(item);
        });

        // Close only after leaving the complete menu area
        item.addEventListener("mouseleave", () => {
            scheduleClose();
        });

        // Click opens the selected menu without page scrolling
        trigger.addEventListener("click", event => {

            event.preventDefault();

            openMenu(item);

        });

        // Keep menu open while interacting with its panel
        panel.addEventListener("mouseenter", () => {
            clearTimeout(closeTimer);
        });

        panel.addEventListener("mouseleave", () => {
            scheduleClose();
        });

    }

    function scanMenus() {

        nav.querySelectorAll(".nav-item.has-mega").forEach(item => {
            attachMenu(item);
        });

    }

    scanMenus();

    // Support dynamically generated Clothing menu
    const observer = new MutationObserver(scanMenus);

    observer.observe(nav, {
        childList: true,
        subtree: true
    });

    // Close menus with Escape
    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            clearTimeout(closeTimer);
            closeAllMenus();
        }

    });

    // Close when clicking outside navigation
    document.addEventListener("click", event => {

        if (!nav.contains(event.target)) {
            clearTimeout(closeTimer);
            closeAllMenus();
        }

    });

    // Close on mobile
    window.addEventListener("resize", () => {

        if (window.innerWidth <= 600) {
            closeAllMenus();
        }

    });

});

/* HIPSTER SELLING FAST - LATEST DROPS ONLY */
document.addEventListener("DOMContentLoaded", function () {
    const style = document.createElement("style");
    style.textContent = `
        body.latest-drops-only main > #latest ~ * {
            display: none !important;
        }
    `;
    document.head.appendChild(style);

    document.addEventListener("click", function (event) {
        const link = event.target.closest("a");
        if (!link) return;

        const sellingFast =
            link.closest("#navNewIn") &&
            link.textContent.trim() === "New in: Selling fast";

        if (sellingFast) {
            document.body.classList.add("latest-drops-only");
        } else {
            document.body.classList.remove("latest-drops-only");
        }
    });
});
