
/* =========================================================
   HIPSTER - MOBILE DRAWER
   DYNAMIC ADMIN CATEGORY + BRAND DROPDOWN
   BROWSER BACK NAVIGATION INTEGRATED
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    const toggle = document.getElementById("mobileDrawerToggle");
    const drawer = document.getElementById("mobileNavigationDrawer");
    const backdrop = document.getElementById("mobileDrawerBackdrop");
    const closeButton = document.getElementById("mobileDrawerClose");

    if (!toggle || !drawer || !backdrop || !closeButton) {
        console.error("HIPSTER Mobile Drawer: Elements missing.");
        return;
    }

    addMobileDrawerStyles();


    /* =====================================================
       HIDE DRAWER - ACTUAL CLOSE
       HISTORY CALLBACK USES THIS FUNCTION
    ===================================================== */

    function hideDrawer() {

        drawer.classList.remove("open");
        backdrop.classList.remove("open");
        toggle.classList.remove("active");

        document.body.classList.remove("mobile-drawer-open");

        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation menu");

        drawer.setAttribute("aria-hidden", "true");

    }


    /* =====================================================
       OPEN DRAWER
    ===================================================== */

    function openDrawer() {

        if (window.innerWidth > 600) return;

        if (drawer.classList.contains("open")) return;

        drawer.classList.add("open");
        backdrop.classList.add("open");
        toggle.classList.add("active");

        document.body.classList.add("mobile-drawer-open");

        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "Close navigation menu");

        drawer.setAttribute("aria-hidden", "false");


        /* REGISTER BROWSER HISTORY */

        const historyManager = window.HIPSTER_OVERLAY_HISTORY;

        if (historyManager) {

            historyManager.open("mobile-drawer", function () {

                hideDrawer();

                return true;

            });

        }

    }


    /* =====================================================
       CLOSE DRAWER
       SYNC WITH BROWSER HISTORY
    ===================================================== */

    function closeDrawer() {

        if (!drawer.classList.contains("open")) return;

        const historyManager = window.HIPSTER_OVERLAY_HISTORY;

        if (historyManager) {

            // Close only when drawer is the topmost overlay.

            if (historyManager.isTop("mobile-drawer")) {

                historyManager.close("mobile-drawer");

                return;

            }

            // Another overlay is above the drawer.
            // Keep drawer and history entry synchronized.

            return;

        }

        hideDrawer();

    }


    /* =====================================================
       TOGGLE BUTTON
    ===================================================== */

    toggle.addEventListener("click", function () {

        if (drawer.classList.contains("open")) {

            closeDrawer();

        } else {

            openDrawer();

        }

    });


    /* =====================================================
       CLOSE BUTTON + BACKDROP
    ===================================================== */

    closeButton.addEventListener("click", closeDrawer);

    backdrop.addEventListener("click", closeDrawer);


    /* =====================================================
       ACCORDION OPEN / CLOSE
    ===================================================== */

    drawer.querySelectorAll(".mobile-drawer-accordion")
        .forEach(button => {

            button.addEventListener("click", function () {

                const submenuId =
                    button.getAttribute("aria-controls");

                const submenu =
                    document.getElementById(submenuId);

                if (!submenu) return;

                const isOpen =
                    button.getAttribute("aria-expanded") === "true";


                // Close all accordion menus

                drawer.querySelectorAll(".mobile-drawer-accordion")
                    .forEach(otherButton => {

                        const otherId =
                            otherButton.getAttribute("aria-controls");

                        const otherMenu =
                            document.getElementById(otherId);

                        otherButton.setAttribute(
                            "aria-expanded",
                            "false"
                        );

                        if (otherMenu) {
                            otherMenu.hidden = true;
                        }

                        const arrow =
                            otherButton.querySelector(
                                ".mobile-drawer-arrow"
                            );

                        if (arrow) {
                            arrow.textContent = "+";
                        }

                    });


                // Open selected menu

                if (!isOpen) {

                    submenu.hidden = false;

                    button.setAttribute(
                        "aria-expanded",
                        "true"
                    );

                    const arrow =
                        button.querySelector(
                            ".mobile-drawer-arrow"
                        );

                    if (arrow) {
                        arrow.textContent = "−";
                    }

                }

            });

        });


    /* =====================================================
       NORMAL NAVIGATION LINKS
    ===================================================== */

    drawer.querySelectorAll(".mobile-drawer-normal-link")
        .forEach(link => {

            link.addEventListener("click", function () {

                closeDrawer();

            });

        });


    /* =====================================================
       SLUG GENERATOR
    ===================================================== */

    function getSlug(value) {

        return String(value || "")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");

    }


    /* =====================================================
       BRAND NAME
    ===================================================== */

    function getBrand(brand) {

        if (typeof brand === "string") {
            return brand.trim();
        }

        if (brand && typeof brand === "object") {
            return String(brand.name || "").trim();
        }

        return "";

    }


    /* =====================================================
       LOAD DYNAMIC ADMIN MENUS
    ===================================================== */

    function loadMobileDynamicMenus() {

        const categoryContainer =
            document.getElementById("mobileClothingLinks");

        const brandContainer =
            document.getElementById("mobileBrandLinks");

        const data = window.HIPSTER_STOREFRONT_DATA;

        if (!categoryContainer || !brandContainer || !data) return;

        const products = Array.isArray(data.products)
            ? data.products
            : [];

        const categories = Array.isArray(data.categories)
            ? data.categories
            : [];

        categoryContainer.innerHTML = "";
        brandContainer.innerHTML = "";


        /* VIEW ALL CLOTHING */

        const viewAll = document.createElement("a");

        viewAll.href = "#clothing";
        viewAll.textContent = "View All Clothing";

        categoryContainer.appendChild(viewAll);


        /* ADMIN CATEGORIES */

        categories.forEach(category => {

            if (!category || !category.name) return;

            const matchingProducts = products.filter(product => {

                return typeof productMatchesCategory === "function"
                    ? productMatchesCategory(product, category)
                    : false;

            });

            if (!matchingProducts.length) return;

            const slug = getSlug(
                category.slug || category.name
            );

            const link = document.createElement("a");

            link.href = "#category-" + slug;
            link.textContent = category.name;

            categoryContainer.appendChild(link);

        });


        /* VIEW ALL BRANDS */

        const allBrandsLink = document.createElement("a");

        allBrandsLink.href = "#brands";
        allBrandsLink.textContent = "View All Brands";

        brandContainer.appendChild(allBrandsLink);


        /* CLOTHING PRODUCTS */

        const clothingProducts = products.filter(product => {

            return categories.some(category => {

                return typeof productMatchesCategory === "function" &&
                    productMatchesCategory(product, category);

            });

        });


        /* COLLECT BRANDS */

        const brandGroups = new Map();

        clothingProducts.forEach(product => {

            const brandName = getBrand(product.brand);

            if (!brandName) return;

            const key = brandName.toLowerCase();

            if (!brandGroups.has(key)) {
                brandGroups.set(key, brandName);
            }

        });


        /* DISPLAY BRANDS */

        [...brandGroups.values()]
            .sort((a, b) => a.localeCompare(b))
            .forEach(brandName => {

                const link = document.createElement("a");

                link.href = "#brand-" + getSlug(brandName);
                link.textContent = brandName;

                brandContainer.appendChild(link);

            });

        console.log("HIPSTER Mobile Dynamic Menus Updated.");

    }


    /* =====================================================
       WAIT FOR STOREFRONT DATA
    ===================================================== */

    document.addEventListener(
        "hipsterStorefrontReady",
        loadMobileDynamicMenus
    );

    if (window.HIPSTER_STOREFRONT_DATA) {
        loadMobileDynamicMenus();
    }


    /* =====================================================
       CLOSE AFTER CATEGORY / BRAND CLICK
    ===================================================== */

    drawer.addEventListener("click", function (event) {

        const submenuLink = event.target.closest(
            ".mobile-drawer-submenu a"
        );

        if (submenuLink) {
            closeDrawer();
        }

    });


    /* =====================================================
       LOGO
    ===================================================== */

    const logo = drawer.querySelector(".mobile-drawer-logo");

    if (logo) {
        logo.addEventListener("click", closeDrawer);
    }


    /* =====================================================
       ESCAPE KEY
       CLOSE ONLY TOPMOST OVERLAY
    ===================================================== */

    document.addEventListener("keydown", function (event) {

        if (event.key !== "Escape") return;

        const historyManager = window.HIPSTER_OVERLAY_HISTORY;

        if (historyManager) {

            if (historyManager.isTop("mobile-drawer")) {
                closeDrawer();
            }

        } else if (drawer.classList.contains("open")) {

            closeDrawer();

        }

    });


    /* =====================================================
       DESKTOP RESIZE
    ===================================================== */

    window.addEventListener("resize", function () {

        if (window.innerWidth > 600) {
            closeDrawer();
        }

    });

});


/* =========================================================
   MOBILE DRAWER STYLES
========================================================= */

function addMobileDrawerStyles() {

    let style = document.getElementById(
        "hipsterMobileDropdownStyles"
    );

    if (!style) {

        style = document.createElement("style");

        style.id = "hipsterMobileDropdownStyles";

        document.head.appendChild(style);

    }


    style.textContent = `

        /* MAIN NAVIGATION */

        .mobile-navigation-drawer .mobile-drawer-links {
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
        }


        /* MENU GROUP */

        .mobile-navigation-drawer .mobile-drawer-menu-group {
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            border-bottom: 1px solid #ededed;
            box-sizing: border-box !important;
        }


        /* ALL MAIN MENU ROWS */

        .mobile-navigation-drawer .mobile-drawer-normal-link,
        .mobile-navigation-drawer .mobile-drawer-accordion {

            width: 100% !important;

            height: 54px !important;
            min-height: 54px !important;

            padding: 0 8px 0 4px !important;
            margin: 0 !important;

            box-sizing: border-box !important;

            display: flex !important;

            flex-direction: row !important;

            align-items: center !important;

            justify-content: space-between !important;

            text-align: left !important;

            line-height: normal !important;

        }


        /* ACCORDION BUTTON */

        .mobile-navigation-drawer .mobile-drawer-accordion {

            border: none !important;

            background: transparent !important;

            font-family: inherit !important;

            font-size: 14px !important;

            font-weight: 600 !important;

            color: inherit !important;

            cursor: pointer;

        }


        /* RIGHT SIDE PLUS ICON */

        .mobile-navigation-drawer .mobile-drawer-arrow,
        .mobile-navigation-drawer
        .mobile-drawer-normal-link > span:not(.drawer-coming-soon) {

            display: block !important;

            width: 20px !important;

            min-width: 20px !important;

            height: auto !important;

            margin-left: auto !important;

            padding: 0 !important;

            text-align: center !important;

            flex-shrink: 0 !important;

            font-size: 21px !important;

            font-weight: 400 !important;

            line-height: 1 !important;

        }


        /* SALE BADGE */

        .mobile-navigation-drawer .drawer-coming-soon {

            margin-left: auto !important;

            flex-shrink: 0 !important;

            font-size: 10px !important;

        }


        /* DROPDOWN */

        .mobile-navigation-drawer .mobile-drawer-submenu {

            width: 100% !important;

            padding: 3px 20px 15px 30px !important;

            box-sizing: border-box !important;

            background: #f8f8f8;

        }


        .mobile-navigation-drawer .mobile-drawer-submenu[hidden] {

            display: none !important;

        }


        /* DROPDOWN LINKS */

        .mobile-navigation-drawer .mobile-drawer-submenu a {

            display: block;

            width: 100%;

            padding: 11px 0;

            color: #333;

            font-size: 12px;

            text-decoration: none;

            border-bottom: 1px solid #e9e9e9;

        }


        .mobile-navigation-drawer .mobile-drawer-submenu a:last-child {

            border-bottom: 0;

        }

    `;

}
