
/* =========================================================
   HIPSTER - MEGA MENU
   NEW IN + CLOTHING
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    initializeMegaMenus();
});


/* =========================================================
   INITIALIZE MEGA MENUS
========================================================= */

function initializeMegaMenus() {

    const nav = document.querySelector(".category-menu");

    if (!nav) return;

    let closeTimer;


    function openMenu(item) {

        clearTimeout(closeTimer);

        closeAllMegaMenus();

        const panel = item.querySelector(".mega-panel");

        if (!panel) return;

        item.classList.add("mega-open");
        panel.classList.add("mega-visible");

    }


    function closeMenu(item) {

        closeTimer = setTimeout(() => {

            item.classList.remove("mega-open");

            const panel = item.querySelector(".mega-panel");

            if (panel) {
                panel.classList.remove("mega-visible");
            }

        }, 180);

    }


    function attachMenu(item) {

        if (item.dataset.megaInitialized === "true") return;

        const panel = item.querySelector(".mega-panel");

        if (!panel) return;

        item.dataset.megaInitialized = "true";

        item.addEventListener("mouseenter", () => {
            openMenu(item);
        });

        item.addEventListener("mouseleave", () => {
            closeMenu(item);
        });

        panel.addEventListener("mouseenter", () => {
            clearTimeout(closeTimer);
        });

        panel.addEventListener("mouseleave", () => {
            closeMenu(item);
        });

        const trigger = item.querySelector(".nav-link");

        if (trigger) {

            trigger.addEventListener("focus", () => {
                openMenu(item);
            });

            trigger.addEventListener("click", event => {
                event.preventDefault();
                openMenu(item);
            });

        }

    }


    function scanMenus() {

        nav.querySelectorAll(".nav-item.has-mega").forEach(item => {
            attachMenu(item);
        });

    }


    scanMenus();


    /* Observe dynamically created Clothing menu */

    const observer = new MutationObserver(() => {
        scanMenus();
    });

    observer.observe(nav, {
        childList: true,
        subtree: true
    });


    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeAllMegaMenus();
        }

    });

}


/* =========================================================
   CLOSE ALL MENUS
========================================================= */

function closeAllMegaMenus() {

    document.querySelectorAll(".nav-item.has-mega").forEach(item => {

        item.classList.remove("mega-open");

        const panel = item.querySelector(".mega-panel");

        if (panel) {
            panel.classList.remove("mega-visible");
        }

    });

}
