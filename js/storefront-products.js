/* =========================================================
   HIPSTER - COMPLETE REAL ADMIN DATA STOREFRONT
   FIXED HOMEPAGE SECTIONS
   LATEST DROP = ALL ADMIN FEATURED PRODUCTS
   SHIRTS / T-SHIRTS / PANT / ACCESSORIES
   OTHER ADMIN CATEGORIES = DYNAMIC
   REAL PRODUCTS ONLY
   NO DEMO PRODUCTS
   QUICK VIEW + SIZE + COLOR
   LIVE STOCK AVAILABILITY
   CART ANIMATION LOCK
   EXPLORE + FILTER + SORT
   NATIVE BACK NAVIGATION
========================================================= */


/* =========================================================
   1. LOAD STOREFRONT + NATIVE BACK HISTORY
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    /* NATIVE OVERLAY BACK HISTORY */

    (function () {

        if (window.HIPSTER_OVERLAY_HISTORY) return;

        const stack = [];
        let entryId = 0;
        let forcedCloseKey = null;
        let previousScrollRestoration = "auto";

        function pushEntry(entry) {

            if (stack.length === 0 &&
                history.scrollRestoration !== "manual") {
                previousScrollRestoration = history.scrollRestoration;
                history.scrollRestoration = "manual";
            }

            entry.id = ++entryId;
            entry.scrollY = window.scrollY;

            stack.push(entry);

            history.pushState(
                {
                    ...(history.state || {}),
                    hipsterOverlayId: entry.id
                },
                ""
            );
        }

        window.HIPSTER_OVERLAY_HISTORY = {

            open(key, closeCallback) {

                if (stack.some(item => item.key === key)) return;

                pushEntry({
                    key,
                    closeCallback
                });
            },

            close(key, force = false) {

                const index = stack.findIndex(item =>
                    item.key === key
                );

                if (index === -1) return;
                if (index !== stack.length - 1) return;

                if (force) {
                    forcedCloseKey = key;
                }

                history.back();
            },

            isTop(key) {

                return stack.length > 0 &&
                    stack[stack.length - 1].key === key;
            }
        };

        window.addEventListener("popstate", () => {

            if (!stack.length) return;

            const entry = stack.pop();

            const forced = forcedCloseKey === entry.key;
            forcedCloseKey = null;

            const closed = entry.closeCallback(forced);

            if (closed === false) {
                pushEntry(entry);
                return;
            }

            const html = document.documentElement;
            const oldBehavior = html.style.scrollBehavior;

            html.style.scrollBehavior = "auto";

            window.scrollTo(0, entry.scrollY);

            requestAnimationFrame(() => {
                html.style.scrollBehavior = oldBehavior;
            });

            if (stack.length === 0) {
                history.scrollRestoration = previousScrollRestoration;
            }
        });

    })();


    loadStorefrontProducts();
    initializeHipsterExplore();
});


/* =========================================================
   LOAD REAL ADMIN PRODUCTS
========================================================= */

async function loadStorefrontProducts() {

    const latestContainer =
        document.getElementById("latestProducts");

    console.log("Loading HIPSTER real products...");

    let products = [];
    let categories = [];

    try {

        const results = await Promise.allSettled([
            getProducts(),
            getCategories()
        ]);

        if (
            results[0].status === "fulfilled" &&
            Array.isArray(results[0].value)
        ) {

            products = results[0].value.filter(product =>
                product && product.isActive !== false
            );

        } else {

            console.error(
                "Product API failed:",
                results[0].reason
            );
        }

        if (
            results[1].status === "fulfilled" &&
            Array.isArray(results[1].value)
        ) {

            categories = results[1].value.filter(category =>
                category && category.isActive !== false
            );

        } else {

            console.error(
                "Category API failed:",
                results[1].reason
            );
        }

        window.HIPSTER_STOREFRONT_DATA = {
            products,
            categories,
            isDemo: false
        };


        /* LATEST DROP = ALL FEATURED ACTIVE PRODUCTS */

        const featuredProducts = products.filter(product =>
            product &&
            product.isActive !== false &&
            product.isFeatured === true
        );

        if (latestContainer) {

            renderStorefrontProducts(
                latestContainer,
                featuredProducts
            );

            const latestSection =
                latestContainer.closest("section");

            if (latestSection) {
                latestSection.style.display = "";
            }
        }


        /* SEND REAL DATA EVENT */

        document.dispatchEvent(
            new CustomEvent("hipsterStorefrontReady", {
                detail: window.HIPSTER_STOREFRONT_DATA
            })
        );


        /* RENDER SECTIONS */

        addPermanentSectionStyles();
        renderClothingSections(categories, products);

        renderBrandSections(categories, products);
        renderSaleSection(products);
initializeDynamicSliderDots();

        initializeStorefrontSectionFilter();

        console.log(
            "HIPSTER storefront loaded successfully."
        );

        console.log("Real Products:", products.length);

        console.log(
            "Featured Products:",
            featuredProducts.length
        );

        console.log(
            "Real Categories:",
            categories.length
        );

    } catch (error) {

        console.error(
            "Storefront loading failed:",
            error
        );

        window.HIPSTER_STOREFRONT_DATA = {
            products: [],
            categories: [],
            isDemo: false
        };

        document.dispatchEvent(
            new CustomEvent("hipsterStorefrontReady", {
                detail: window.HIPSTER_STOREFRONT_DATA
            })
        );

        if (latestContainer) {

            latestContainer.innerHTML = "";

            const latestSection =
                latestContainer.closest("section");

            if (latestSection) {
                latestSection.style.display = "";
            }
        }

        addPermanentSectionStyles();
        renderClothingSections([], []);

        renderBrandSections([], []);
        renderSaleSection([]);
initializeStorefrontSectionFilter();
    }
}


/* =========================================================
   2. RENDER LATEST PRODUCTS
========================================================= */

function updateLatestDropsEmptyState(container, hasProducts) {

    if (!container || container.id !== "latestProducts") return;

    const section = container.closest("#latest");
    if (!section) return;

    const header = section.querySelector(".section-header");
    const sliderWrapper = container.closest(".product-slider-wrapper");
    const dots = section.querySelector(".slider-dots");

    let comingSoon = section.querySelector(".latest-coming-soon");

    if (hasProducts) {

        comingSoon?.remove();

        if (sliderWrapper) sliderWrapper.style.display = "";
        else container.style.display = "";

        if (dots) dots.style.display = "";

        if (header && !header.querySelector(".explore-button")) {

            const button = document.createElement("button");
            button.type = "button";
            button.className = "shop-now-button explore-button";
            button.dataset.exploreSlider = "latestProducts";
            button.textContent = "EXPLORE";

            header.appendChild(button);
        }

        return;
    }

    header?.querySelector(".explore-button")?.remove();

    if (sliderWrapper) sliderWrapper.style.display = "none";
    else container.style.display = "none";

    if (dots) dots.style.display = "none";

    if (!comingSoon) {

        comingSoon = document.createElement("div");
        comingSoon.className = "section-coming-soon latest-coming-soon";

        comingSoon.innerHTML = `
            <p>HIPSTER COLLECTION</p>
            <h3>COMING SOON</h3>
        `;

        if (sliderWrapper) {
            sliderWrapper.insertAdjacentElement("afterend", comingSoon);
        } else {
            section.appendChild(comingSoon);
        }
    }
}


/* RENDER STOREFRONT PRODUCTS */
function renderStorefrontProducts(container, products) {

    if (!container) return;

    container.innerHTML = "";

    const safeProducts = Array.isArray(products) ? products : [];

    safeProducts.forEach(product => {

        container.appendChild(
            createProductCard(product)
        );
    });

    if (container.id === "latestProducts") {
        updateLatestDropsEmptyState(container, safeProducts.length > 0);
    }
}
/* =========================================================
   DYNAMIC SALE SECTION
========================================================= */
function renderSaleSection(products) {
    const section = document.getElementById("sale");
    const container = document.getElementById("saleProducts");

    if (!section || !container) return;

    section.classList.add("sale-coming-soon");

    container.innerHTML = `
        <div class="section-coming-soon">
            <p>HIPSTER COLLECTION</p>
            <h3>COMING SOON</h3>
        </div>
    `;
}


/* =========================================================
   3. FIXED HOMEPAGE CLOTHING SECTIONS
========================================================= */


/* Permanent empty-section styling */
function addPermanentSectionStyles() {
    if (document.getElementById("hipsterPermanentSectionStyles")) return;

    const style = document.createElement("style");
    style.id = "hipsterPermanentSectionStyles";
    style.textContent = `
        .section-coming-soon {
            min-height: 220px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #f7f7f7;
            text-align: center;
            padding: 30px;
        }
        .section-coming-soon p {
            font-size: 11px;
            letter-spacing: 4px;
            color: #777;
        }
        .section-coming-soon h3 {
            font-size: 25px;
            letter-spacing: 3px;
            margin: 12px 0;
        }
        @media (max-width: 600px) {
            .section-coming-soon { min-height: 160px; }
            .section-coming-soon h3 { font-size: 20px; }
        }
    `;
    document.head.appendChild(style);
}

function renderClothingSections(categories, products) {
    const container = document.getElementById("clothingSections");
    if (!container) return;

    container.innerHTML = "";

    const normalize = value =>
        String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

    const getCategoryId = value => {
        if (!value) return "";
        if (typeof value === "object") {
            return String(value._id || value.id || "");
        }
        return String(value);
    };

    const hasParent = category =>
        Boolean(getCategoryId(category && category.parentCategory));

    const fixedCategories = [
        { title: "Shirts", aliases: ["shirts"], fallbackSlug: "shirts" },
        { title: "T-shirt", aliases: ["tshirt", "tshirts"], fallbackSlug: "t-shirt" },
        { title: "Pants", aliases: ["pants", "pant"], fallbackSlug: "pants" },
        { title: "Shoes", aliases: ["shoes", "shoe"], fallbackSlug: "shoes" },
        { title: "Accessories", aliases: ["accessories", "accessory"], fallbackSlug: "accessories" }
    ];

    const mainCategories = categories.filter(category =>
        category &&
        category.name &&
        category.isActive !== false &&
        !hasParent(category)
    );

    fixedCategories.forEach((fixedCategory, index) => {
        const category = mainCategories.find(item => {
            const names = [
                normalize(item.name),
                normalize(item.slug)
            ];

            return fixedCategory.aliases.some(alias =>
                names.includes(normalize(alias))
            );
        }) || null;

        const slug = category
            ? String(category.slug || category.name)
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")
            : fixedCategory.fallbackSlug;

        const sectionId = "category-" + slug;

        const sectionProducts = category
            ? products.filter(product =>
                productMatchesCategory(product, category)
            )
            : [];

        const section = createProductSection({
            title: fixedCategory.title,
            id: sectionId,
            sliderId: "categorySlider-" + slug,
            dotsId: "categoryDots-" + slug,
            products: sectionProducts
        });

        section.dataset.homeFixed = "true";
        section.dataset.fixedOrder = String(index + 1);
        section.dataset.mainCategoryId = category
            ? String(category._id || category.id || "")
            : "";

        container.appendChild(section);
    });

    console.log(
        "Fixed Homepage category sections rendered:",
        fixedCategories.map(item => item.title).join(", ")
    );
}
/* Checks whether a product belongs to a root category through its subcategory hierarchy. */
function productBelongsToRoot(product, categories, rootName) {
    if (!product || !Array.isArray(categories)) return false;

    const getId = value => {
        if (!value) return "";
        if (typeof value === "object") {
            return String(value._id || value.id || "");
        }
        return String(value);
    };

    const assignedId = getId(
        product.category || product.categoryId || product.category_id
    );

    let current = categories.find(category =>
        getId(category) === assignedId
    );

    const visited = new Set();

    while (current && !visited.has(getId(current))) {
        const currentId = getId(current);
        if (currentId) visited.add(currentId);

        if (
            String(current.rootCategory || "").toLowerCase().replace(/[^a-z0-9]/g, "") ===
            String(rootName || "").toLowerCase().replace(/[^a-z0-9]/g, "")
        ) {
            return true;
        }

        const parentId = getId(current.parentCategory);
        if (!parentId) break;

        current = categories.find(category =>
            getId(category) === parentId
        );
    }

    return false;
}
/* =========================================================
   4. ACCESSORIES STYLES
========================================================= */

function addAccessoriesStyles() {

    if (
        document.getElementById("hipsterAccessoriesStyles")
    ) return;

    const style = document.createElement("style");

    style.id = "hipsterAccessoriesStyles";

    style.textContent = `

        .accessories-coming-soon {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1.5px;
            color: #888;
            border: 1px solid #ccc;
            padding: 9px 14px;
        }

        .accessories-coming-soon-content {
            min-height: 220px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #f7f7f7;
            text-align: center;
            padding: 30px;
        }

        .accessories-coming-soon-content p {
            font-size: 11px;
            letter-spacing: 4px;
            color: #777;
        }

        .accessories-coming-soon-content h3 {
            font-size: 25px;
            letter-spacing: 3px;
            margin: 12px 0;
        }

        @media (max-width: 600px) {

            .accessories-coming-soon-content {
                min-height: 160px;
            }

            .accessories-coming-soon-content h3 {
                font-size: 20px;
            }

        }

    `;

    document.head.appendChild(style);
}


/* =========================================================
   5. BRAND SECTIONS
========================================================= */

function renderBrandSections(categories, products) {

    const container = document.getElementById("brandSections");
    if (!container) return;

    container.innerHTML = "";

    const routes = ["Clothing", "Shoes", "Accessories"];

    routes.forEach(rootName => {

        const brandGroups = new Map();

        const routeProducts = (Array.isArray(products) ? products : [])
            .filter(product =>
                productBelongsToRoot(product, categories, rootName)
            );

        routeProducts.forEach(product => {

            const brandName = getBrandName(product.brand);
            if (!brandName) return;

            const key = brandName.toLowerCase();

            if (!brandGroups.has(key)) {
                brandGroups.set(key, {
                    name: brandName,
                    products: []
                });
            }

            brandGroups.get(key).products.push(product);
        });

        brandGroups.forEach(brand => {

            const brandSlug = getSafeSlug(brand.name);
            const routeSlug = getSafeSlug(rootName);

            container.appendChild(
                createProductSection({
                    title: brand.name,
                    id: `brand-${routeSlug}-${brandSlug}`,
                    sliderId: `brandSlider-${routeSlug}-${brandSlug}`,
                    dotsId: `brandDots-${routeSlug}-${brandSlug}`,
                    products: brand.products
                })
            );
        });

    });
}

/* =========================================================
   6. CREATE PRODUCT SECTION
========================================================= */

function createProductSection({
    title,
    id,
    sliderId,
    dotsId,
    products
}) {
    const section = document.createElement("section");
    section.className = "product-section";
    section.id = id;

    const header = document.createElement("div");
    header.className = "section-header";

    const heading = document.createElement("h2");
    heading.textContent = title;

    header.appendChild(heading);
    section.appendChild(header);

    if (!Array.isArray(products) || products.length === 0) {
        const comingSoon = document.createElement("div");
        comingSoon.className = "section-coming-soon";
        comingSoon.innerHTML = `
            <p>HIPSTER COLLECTION</p>
            <h3>COMING SOON</h3>
        `;
        section.appendChild(comingSoon);
        return section;
    }

    const exploreButton = document.createElement("button");
    exploreButton.type = "button";
    exploreButton.className = "shop-now-button explore-button";
    exploreButton.dataset.exploreSlider = sliderId;
    exploreButton.textContent = "EXPLORE";
    header.appendChild(exploreButton);

    const wrapper = document.createElement("div");
    wrapper.className = "product-slider-wrapper";

    const previous = document.createElement("button");
    previous.className = "slider-arrow slider-arrow-left";
    previous.dataset.slider = sliderId;
    previous.dataset.direction = "prev";
    previous.setAttribute("aria-label", `Previous ${title}`);
    previous.innerHTML = "&#10094;";

    const slider = document.createElement("div");
    slider.className = "product-slider";
    slider.id = sliderId;

    products.forEach(product => {
        slider.appendChild(createProductCard(product));
    });

    const next = document.createElement("button");
    next.className = "slider-arrow slider-arrow-right";
    next.dataset.slider = sliderId;
    next.dataset.direction = "next";
    next.setAttribute("aria-label", `Next ${title}`);
    next.innerHTML = "&#10095;";

    wrapper.appendChild(previous);
    wrapper.appendChild(slider);
    wrapper.appendChild(next);
    section.appendChild(wrapper);

    const dots = document.createElement("div");
    dots.className = "slider-dots";
    dots.id = dotsId;

    for (let i = 0; i < 4; i++) {
        const dot = document.createElement("span");
        dot.className = i === 0
            ? "slider-dot active"
            : "slider-dot";
        dots.appendChild(dot);
    }

    section.appendChild(dots);
    return section;
}
/* =========================================================
   7. CATEGORY MATCHING
========================================================= */

function productMatchesCategory(product, category) {
    if (!product || !category) return false;

    const categories =
        (window.HIPSTER_STOREFRONT_DATA &&
         window.HIPSTER_STOREFRONT_DATA.categories) || [];

    const normalize = value =>
        String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

    const getId = value => {
        if (!value) return "";
        if (typeof value === "object") {
            return String(value._id || value.id || "");
        }
        return String(value);
    };

    const targetId = getId(category);
    const targetName = normalize(category.name);
    const targetSlug = normalize(category.slug);

    const assignedId = getId(
        product.category || product.categoryId || product.category_id
    );

    if (!assignedId) {
        const productCategories = Array.isArray(product.categories)
            ? product.categories
            : [];

        return productCategories.some(item => {
            const itemId = getId(item);
            return (
                (targetId && itemId === targetId) ||
                normalize(item && item.name) === targetName ||
                normalize(item && item.slug) === targetSlug
            );
        });
    }

    let current = categories.find(item =>
        getId(item) === assignedId
    );

    const visited = new Set();

    while (current) {
        const currentId = getId(current);

        if (currentId && visited.has(currentId)) break;
        if (currentId) visited.add(currentId);

        if (
            (targetId && currentId === targetId) ||
            (targetName && normalize(current.name) === targetName) ||
            (targetSlug && normalize(current.slug) === targetSlug)
        ) {
            return true;
        }

        const parentId = getId(current.parentCategory);
        if (!parentId) break;

        current = categories.find(item =>
            getId(item) === parentId
        );
    }

    return false;
}
/* =========================================================
   8. BRAND NAME
========================================================= */

function getBrandName(brand) {

    if (typeof brand === "string") {

        return brand.trim();
    }

    if (brand && typeof brand === "object") {

        return String(brand.name || "").trim();
    }

    return "";
}


/* =========================================================
   9. SAFE SLUG
========================================================= */

function getSafeSlug(value) {

    return String(value || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}


/* =========================================================
   10. PRODUCT IMAGE
========================================================= */

function getProductImage(product) {

    if (
        Array.isArray(product.images) &&
        product.images.length
    ) {

        const firstImage = product.images[0];

        if (
            typeof firstImage === "string" &&
            firstImage.trim()
        ) {

            return firstImage;
        }

        if (
            firstImage &&
            typeof firstImage.url === "string" &&
            firstImage.url.trim()
        ) {

            return firstImage.url;
        }
    }

    if (
        typeof product.image === "string" &&
        product.image.trim()
    ) {

        return product.image;
    }

    if (
        typeof product.imageUrl === "string" &&
        product.imageUrl.trim()
    ) {

        return product.imageUrl;
    }

    return null;
}


/* =========================================================
   11. CREATE REAL PRODUCT CARD
========================================================= */

function createProductCard(product) {

    const article = document.createElement("article");

    article.className = "product-card";

    article.dataset.productId = String(
        product._id || product.id || ""
    );

    article.dataset.brand = getBrandName(product.brand);

    article.dataset.name = product.name || "";


    const imageLink = document.createElement("a");

    imageLink.href = "#";

    imageLink.className = "product-image-link";


    const image = document.createElement("img");

    const imageUrl = getProductImage(product);

    if (imageUrl) {
        image.src = imageUrl;
    }

    image.alt = product.name || "HIPSTER product";

    image.loading = "lazy";

    image.onerror = function () {

        this.onerror = null;

        this.removeAttribute("src");
    };

    imageLink.appendChild(image);


    const productInfo = document.createElement("div");

    productInfo.className = "product-info";


    const productName = document.createElement("h3");

    productName.textContent =
        product.name || "Unnamed product";


    const productPrice = document.createElement("p");

    productPrice.className = "product-price";

    const price = Number(product.price);

    productPrice.textContent = Number.isFinite(price)
        ? `\u09F3${price.toFixed(2)}`
        : "\u09F30.00";


    productInfo.appendChild(productName);

    productInfo.appendChild(productPrice);


    article.appendChild(imageLink);

    article.appendChild(productInfo);

    return article;
}


/* =========================================================
   12. DYNAMIC SLIDER DOTS
========================================================= */

function initializeDynamicSliderDots() {

    const sections = document.querySelectorAll(

        "#clothingSections .product-section, " +

        "#brandSections .product-section"

    );

    sections.forEach(section => {

        const slider =
            section.querySelector(".product-slider");

        const dotsContainer =
            section.querySelector(".slider-dots");

        if (!slider || !dotsContainer) return;

        const dots =
            dotsContainer.querySelectorAll(".slider-dot");

        if (!dots.length) return;

        if (slider.dataset.dotsReady === "true") return;

        slider.dataset.dotsReady = "true";


        slider.addEventListener("scroll", () => {

            const maxScroll =
                slider.scrollWidth - slider.clientWidth;

            if (maxScroll <= 0) return;

            const percentage =
                slider.scrollLeft / maxScroll;

            const activeIndex = Math.min(

                dots.length - 1,

                Math.round(
                    percentage * (dots.length - 1)
                )

            );

            dots.forEach((dot, index) => {

                dot.classList.toggle(
                    "active",
                    index === activeIndex
                );
            });
        });


        dots.forEach((dot, index) => {

            dot.addEventListener("click", () => {

                const maxScroll =
                    slider.scrollWidth - slider.clientWidth;

                slider.scrollTo({

                    left: maxScroll * (

                        index / Math.max(
                            1,
                            dots.length - 1
                        )

                    ),

                    behavior: "smooth"

                });
            });
        });
    });
}


/* =========================================================
   13. CATEGORY + BRAND SECTION FILTER
   LATEST DROP HIDES WHEN CATEGORY / BRAND SELECTED
========================================================= */

function initializeStorefrontSectionFilter() {

    const clothingContainer =
        document.getElementById("clothingSections");

    const brandContainer =
        document.getElementById("brandSections");

    const latestSection =
        document.getElementById("latest");

    if (!clothingContainer || !brandContainer) return;


    function hideAllSections() {

        document.querySelectorAll(

            "#clothingSections .product-section, " +

            "#brandSections .product-section"

        ).forEach(section => {

            section.style.display = "none";
        });
    }


    function setLatestVisibility(show) {

        if (!latestSection) return;

        latestSection.style.display = show ? "" : "none";
    }


    function showFixedSections(hideLatest = false) {

        hideAllSections();

        clothingContainer
            .querySelectorAll(
                '.product-section[data-home-fixed="true"]'
            )
            .forEach(section => {

                section.style.display = "";
            });

        setLatestVisibility(!hideLatest);
    }


    function showRootSections(rootName) {

        hideAllSections();

        const normalizedRoot = String(rootName || "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

        clothingContainer
            .querySelectorAll('.product-section[data-root-category]')
            .forEach(section => {
                if (section.dataset.rootCategory === normalizedRoot) {
                    section.style.display = "";
                }
            });

        setLatestVisibility(false);
    }

    /* INITIAL HOMEPAGE */

    showFixedSections(false);


    if (
        document.body.dataset.storefrontFilterReady === "true"
    ) return;

    document.body.dataset.storefrontFilterReady = "true";


    document.addEventListener("click", function(event) {

        const link = event.target.closest("a");

        if (!link) return;

        const href = link.getAttribute("href");

        if (!href || !href.startsWith("#")) return;


        /* VIEW ALL ROOT CATEGORIES */

        const rootMenuLinks = {
            "#clothing": "Clothing",
            "#shoes": "Shoes",
            "#accessories": "Accessories"
        };

        if (rootMenuLinks[href]) {

            event.preventDefault();

            showRootSections(rootMenuLinks[href]);

            clothingContainer.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

            return;
        }


        /* ALL BRANDS */

        if (href === "#brands") {

            event.preventDefault();

            hideAllSections();

            setLatestVisibility(false);

            brandContainer
                .querySelectorAll(".product-section")
                .forEach(section => {

                    section.style.display = "";
                });

            brandContainer.scrollIntoView({

                behavior: "smooth",

                block: "start"

            });

            return;
        }


        /* SELECTED CATEGORY / BRAND */

        let target;

        try {

            target = document.getElementById(
                decodeURIComponent(href.slice(1))
            );

        } catch (error) {

            return;
        }

        if (
            !target ||
            !target.classList.contains("product-section")
        ) return;

        if (
            !target.closest("#clothingSections") &&
            !target.closest("#brandSections")
        ) return;

        event.preventDefault();

        hideAllSections();

        setLatestVisibility(false);

        target.style.display = "";

        target.scrollIntoView({

            behavior: "smooth",

            block: "start"

        });

    });
}


/* =========================================================
   14. QUICK VIEW READY EVENT
========================================================= */

document.addEventListener("hipsterStorefrontReady", () => {

    initializeProductQuickView();

});


/* =========================================================
   15. GET ADMIN STOCK
========================================================= */

function getProductStock(product) {

    if (!product) return null;

    const stockValue =
        product.availableStock !== undefined &&
        product.availableStock !== null &&
        String(product.availableStock).trim() !== ""
            ? product.availableStock
            : product.stock;

    if (
        stockValue === undefined ||
        stockValue === null ||
        String(stockValue).trim() === ""
    ) {
        return null;
    }

    const stock = Number(stockValue);

    if (!Number.isFinite(stock) || stock < 0) {
        return null;
    }

    return Math.floor(stock);
}


/* LIVE STOCK AVAILABILITY REFRESH */

async function refreshStorefrontStockAvailability() {

    if (window.HIPSTER_STOCK_REFRESHING) return;

    window.HIPSTER_STOCK_REFRESHING = true;

    try {

        const freshProducts = await getProducts();

        if (!Array.isArray(freshProducts)) return;

        const existingProducts =
            window.HIPSTER_STOREFRONT_DATA?.products;

        if (!Array.isArray(existingProducts)) return;

        const freshMap = new Map();

        freshProducts.forEach(product => {

            const id = String(product?._id || product?.id || "");

            if (id) {
                freshMap.set(id, product);
            }

        });

        existingProducts.forEach(product => {

            const id = String(product?._id || product?.id || "");

            const fresh = freshMap.get(id);

            if (fresh) {
                Object.assign(product, fresh);
            }

        });

        if (
            typeof window.HIPSTER_REFRESH_QUICK_VIEW_STOCK ===
            "function"
        ) {
            window.HIPSTER_REFRESH_QUICK_VIEW_STOCK(freshProducts);
        }

    } catch (error) {

        console.warn(
            "HIPSTER stock refresh failed:",
            error
        );

    } finally {

        window.HIPSTER_STOCK_REFRESHING = false;

    }

}


/* REFRESH AFTER RESERVATION CHANGES */

document.addEventListener(
    "hipsterStockReservationUpdated",
    refreshStorefrontStockAvailability
);


/* AUTOMATIC STOCK REFRESH */

document.addEventListener("hipsterStorefrontReady", () => {

    refreshStorefrontStockAvailability();

    if (!window.HIPSTER_STOCK_REFRESH_TIMER) {

        window.HIPSTER_STOCK_REFRESH_TIMER =
            setInterval(
                refreshStorefrontStockAvailability,
                10000
            );

    }

});


/* =========================================================
   16. STOCK AVAILABILITY CSS
========================================================= */

function addStockAvailabilityStyles() {

    if (
        document.getElementById("hipsterStockStyles")
    ) return;

    const style = document.createElement("style");

    style.id = "hipsterStockStyles";

    style.textContent = `

        .quick-view-stock {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            margin: 12px 0 18px;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: 700;
            letter-spacing: 1px;
            text-transform: uppercase;
        }

        .quick-view-stock::before {
            content: "";
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: currentColor;
        }

        .quick-view-stock.in-stock {
            color: #16834a;
            background: #eaf7ef;
        }

        .quick-view-stock.low-stock {
            color: #b7791f;
            background: #fff5df;
        }

        .quick-view-stock.out-of-stock {
            color: #c62828;
            background: #fdecec;
        }

        .quick-view-stock.stock-not-set {
            color: #777;
            background: #eeeeee;
        }

        .quick-view-add:disabled {
            opacity: .45;
            cursor: not-allowed;
            pointer-events: none;
        }

        #quickViewMinus:disabled,
        #quickViewPlus:disabled {
            opacity: .4;
            cursor: not-allowed;
        }

    `;

    document.head.appendChild(style);
}


/* =========================================================
   17. INITIALIZE PRODUCT QUICK VIEW
========================================================= */

function initializeProductQuickView() {

    if (
        document.getElementById("hipsterQuickView")
    ) return;

    addStockAvailabilityStyles();


    const modal = document.createElement("div");

    modal.id = "hipsterQuickView";

    modal.innerHTML = `

        <div class="quick-view-backdrop"></div>

        <div class="quick-view-modal">

            <button
                class="quick-view-close"
                aria-label="Close"
            >
                &times;
            </button>

            <div class="quick-view-content">

                <div class="quick-view-gallery">

                    <div class="quick-view-main-image">

                        <img
                            id="quickViewMainImage"
                            src=""
                            alt=""
                        >

                    </div>

                    <div
                        class="quick-view-thumbnails"
                        id="quickViewThumbnails"
                    ></div>

                </div>


                <div class="quick-view-details">

                    <p
                        class="quick-view-brand"
                        id="quickViewBrand"
                    ></p>

                    <h2 id="quickViewName"></h2>

                    <p
                        class="quick-view-price"
                        id="quickViewPrice"
                    ></p>

                    <div
                        id="quickViewStock"
                        class="quick-view-stock stock-not-set"
                        aria-live="polite"
                    >
                        STOCK NOT SET
                    </div>


                    <div class="quick-view-description">

                        <h4>Product Description</h4>

                        <p id="quickViewDescription">
                            No description available.
                        </p>

                    </div>


                    <div class="quick-view-size">

                        <h4>Select Size</h4>

                        <div
                            class="quick-view-size-options"
                            id="quickViewSizes"
                        ></div>

                    </div>


                    <div class="quick-view-color">

                        <h4>Select Color</h4>

                        <div
                            class="quick-view-color-options"
                            id="quickViewColors"
                        ></div>

                    </div>


                    <div class="quick-view-quantity">

                        <h4>Quantity</h4>

                        <div>

                            <button
                                id="quickViewMinus"
                                type="button"
                            >
                                \u2212
                            </button>

                            <span id="quickViewQuantity">1</span>

                            <button
                                id="quickViewPlus"
                                type="button"
                            >
                                +
                            </button>

                        </div>

                    </div>


                    <button
                        class="quick-view-add"
                        type="button"
                    >
                        ADD TO BAG
                    </button>

                </div>

            </div>

        </div>

    `;

    document.body.appendChild(modal);
    let quantity = 1;

    let selectedSize = "";

    let selectedColor = "";

    let currentProduct = null;

    let isAddingToBag = false;
    let addRequestInProgress = false;


    const addToBagButton =
        modal.querySelector(".quick-view-add");

    const stockElement =
        document.getElementById("quickViewStock");

    const quantityElement =
        document.getElementById("quickViewQuantity");

    const minusButton =
        document.getElementById("quickViewMinus");

    const plusButton =
        document.getElementById("quickViewPlus");


    function resetAddToBagState() {

        isAddingToBag = false;

        addToBagButton.disabled = false;

        addToBagButton.textContent = "ADD TO BAG";

        updateStockAvailability();
    }


    function updateStockAvailability() {

        if (!currentProduct) return;

        const stock = getProductStock(currentProduct);

        stockElement.className = "quick-view-stock";


        if (stock === null) {

            stockElement.textContent = "STOCK NOT SET";

            stockElement.classList.add("stock-not-set");

            addToBagButton.disabled = true;

            addToBagButton.textContent =
                "STOCK UNAVAILABLE";

            minusButton.disabled = true;

            plusButton.disabled = true;

            return;
        }


        if (stock <= 0) {

            stockElement.textContent = "OUT OF STOCK";

            stockElement.classList.add("out-of-stock");

            addToBagButton.disabled = true;

            addToBagButton.textContent = "OUT OF STOCK";

            minusButton.disabled = true;

            plusButton.disabled = true;

            quantity = 1;

            quantityElement.textContent = "1";

            return;
        }


        if (stock <= 5) {

            stockElement.textContent =
                `ONLY ${stock} LEFT`;

            stockElement.classList.add("low-stock");

        } else {

            stockElement.textContent = "IN STOCK";

            stockElement.classList.add("in-stock");
        }


        if (quantity > stock) {

            quantity = stock;
        }

        quantity = Math.max(1, quantity);

        quantityElement.textContent = quantity;

        minusButton.disabled = quantity <= 1;

        plusButton.disabled = quantity >= stock;

        addToBagButton.disabled = addRequestInProgress;

        addToBagButton.textContent = addRequestInProgress
            ? "ADDING..."
            : "ADD TO BAG";
    }

    window.HIPSTER_REFRESH_QUICK_VIEW_STOCK = function(freshProducts) {

        if (!currentProduct || !Array.isArray(freshProducts)) {
            return;
        }

        const currentId = String(
            currentProduct._id || currentProduct.id || ""
        );

        const fresh = freshProducts.find(product =>
            String(product?._id || product?.id || "") === currentId
        );

        if (fresh) {
            Object.assign(currentProduct, fresh);
            updateStockAvailability();
        }

    };


    /* CART ANIMATION FINISHED */

    document.addEventListener(
        "hipsterCartAnimationFinished",
        resetAddToBagState
    );


    /* OPEN QUICK VIEW FROM PRODUCT CARD */

    document.addEventListener("click", function(event) {

    const target = event.target;

    if (!(target instanceof Element)) return;

    // Do not open Quick View when clicking interactive controls.
    if (
        target.closest(
            "button, input, select, textarea, label, [data-no-quick-view]"
        )
    ) {
        return;
    }

    const card = target.closest(".product-card");

    if (!card) return;

    event.preventDefault();

    const productId = card.dataset.productId;

    if (!productId) return;

    const products =
        window.HIPSTER_STOREFRONT_DATA?.products || [];

    const product = products.find(item =>
        String(item._id || item.id || "") === String(productId)
    );

    if (!product) {
        console.warn("HIPSTER: Product not found for card:", productId);
        return;
    }

    if (typeof window.openProductQuickView !== "function") {
        console.error("HIPSTER: Quick View function is unavailable.");
        return;
    }

    window.openProductQuickView(product);

});


    /* CLOSE QUICK VIEW */

    function requestQuickViewClose() {

        if (addRequestInProgress) return;

        if (
            window.HIPSTER_OVERLAY_HISTORY?.isTop("quick-view")
        ) {

            window.HIPSTER_OVERLAY_HISTORY.close(
                "quick-view"
            );

        } else {

            closeProductQuickView();
        }
    }


    modal.querySelector(".quick-view-close")
        .addEventListener(
            "click",
            requestQuickViewClose
        );


    modal.querySelector(".quick-view-backdrop")
        .addEventListener(
            "click",
            requestQuickViewClose
        );


    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            !addRequestInProgress &&
            window.HIPSTER_OVERLAY_HISTORY?.isTop("quick-view")
        ) {

            requestQuickViewClose();
        }

    });


    /* QUANTITY MINUS */

    minusButton.addEventListener("click", () => {

        if (addRequestInProgress) return;

        quantity = Math.max(1, quantity - 1);

        updateStockAvailability();

    });


    /* QUANTITY PLUS */

    plusButton.addEventListener("click", () => {

        if (addRequestInProgress) return;

        const stock = getProductStock(currentProduct);

        if (stock === null || stock <= 0) return;

        if (quantity >= stock) return;

        quantity++;

        updateStockAvailability();

    });


    /* ADD TO BAG */

    addToBagButton.addEventListener(
        "click",
        async function() {

            if (!currentProduct || addRequestInProgress) return;

            const stock = getProductStock(currentProduct);

            if (stock === null || stock <= 0) {

                updateStockAvailability();

                return;
            }

            if (quantity > stock) {

                quantity = stock;

                updateStockAvailability();

                return;
            }

            if (!window.HIPSTER_CART) {

                console.error(
                    "HIPSTER CART is not loaded. Check cart.js script."
                );

                return;
            }

            isAddingToBag = true;
            addRequestInProgress = true;

            addToBagButton.disabled = true;

            addToBagButton.textContent = "ADDING...";

            try {

                const productToAdd = currentProduct;
                const quantityToAdd = quantity;
                const sizeToAdd = selectedSize;
                const colorToAdd = selectedColor;
                const mainImage = document.getElementById("quickViewMainImage");

                const success = await window.HIPSTER_CART.addToBag(
                    productToAdd,
                    quantityToAdd,
                    sizeToAdd,
                    colorToAdd,
                    mainImage
                );

                if (success) {

                    if (currentProduct === productToAdd) addToBagButton.textContent = "ADDED TO BAG \u2713";

                    console.log(
                        "Added to HIPSTER Bag:", productToAdd.name
                    );

                } else {

                    resetAddToBagState();
                }

            } catch (error) {

                console.error(
                    "HIPSTER Add to Bag error:",
                    error
                );

                resetAddToBagState();
            } finally {
                isAddingToBag = false;
                addRequestInProgress = false;
                updateStockAvailability();
            }

        }
    );


    /* OPEN PRODUCT QUICK VIEW */

    window.openProductQuickView = function(product) {

        if (!product) return;

        currentProduct = product;

        quantity = 1;

        selectedSize = "";

        selectedColor = "";

        resetAddToBagState();

        quantityElement.textContent = "1";


        document.getElementById(
            "quickViewName"
        ).textContent = product.name || "";


        document.getElementById(
            "quickViewBrand"
        ).textContent = getBrandName(product.brand);


        document.getElementById(
            "quickViewPrice"
        ).textContent =
            "\u09F3" + Number(product.price || 0).toFixed(2);


        /* STOCK */

        updateStockAvailability();


        /* DESCRIPTION */

        const descriptionElement =
            document.getElementById(
                "quickViewDescription"
            );

        descriptionElement.textContent =

            typeof product.description === "string" &&
            product.description.trim()

                ? product.description.trim()

                : "No description available.";


        /* IMAGES */

        const images = Array.isArray(product.images)

            ? product.images.map(image => {

                if (typeof image === "string") {
                    return image;
                }

                return image?.url || "";

            }).filter(Boolean)

            : [];


        const fallbackImage = getProductImage(product);

        if (!images.length && fallbackImage) {

            images.push(fallbackImage);
        }


        const mainImage =
            document.getElementById(
                "quickViewMainImage"
            );

        mainImage.removeAttribute("src");

        if (images.length) {

            mainImage.src = images[0];
        }

        mainImage.alt =
            product.name || "HIPSTER product";


        const thumbnails =
            document.getElementById(
                "quickViewThumbnails"
            );

        thumbnails.innerHTML = "";


        images.forEach(src => {

            const img = document.createElement("img");

            img.src = src;

            img.alt = product.name || "Product image";

            img.addEventListener("click", () => {

                if (addRequestInProgress) return;

                mainImage.src = src;
            });

            thumbnails.appendChild(img);

        });


        /* ADMIN SIZES */

        const sizesContainer =
            document.getElementById(
                "quickViewSizes"
            );

        sizesContainer.innerHTML = "";

        const sizes = Array.isArray(product.sizes)
            ? product.sizes
            : [];


        if (sizes.length) {

            sizes.forEach(size => {

                const sizeValue =
                    typeof size === "object"

                        ? size.name || size.value || ""

                        : String(size);

                if (!sizeValue) return;

                const button =
                    document.createElement("button");

                button.type = "button";

                button.textContent = sizeValue;

                button.addEventListener("click", () => {

                    if (addRequestInProgress) return;

                    sizesContainer
                        .querySelectorAll("button")
                        .forEach(item => {

                            item.classList.remove("selected");

                        });

                    button.classList.add("selected");

                    selectedSize = sizeValue;

                });

                sizesContainer.appendChild(button);

            });

        } else {

            sizesContainer.textContent =
                "No sizes available";
        }


        /* ADMIN COLORS */

        const colorsContainer =
            document.getElementById(
                "quickViewColors"
            );

        colorsContainer.innerHTML = "";

        const colors = Array.isArray(product.colors)
            ? product.colors
            : [];


        if (colors.length) {

            colors.forEach(color => {

                const colorName =
                    typeof color === "object"

                        ? color.name || color.value || ""

                        : String(color);

                const colorHex =
                    typeof color === "object"

                        ? color.hex ||
                          color.code ||
                          "#cccccc"

                        : color;

                const colorButton =
                    document.createElement("button");

                colorButton.type = "button";

                colorButton.className =
                    "quick-view-color-swatch";

                colorButton.style.backgroundColor =
                    colorHex;

                colorButton.title = colorName;

                colorButton.setAttribute(
                    "aria-label",
                    colorName || "Product color"
                );

                colorButton.addEventListener("click", () => {

                    if (addRequestInProgress) return;

                    colorsContainer
                        .querySelectorAll("button")
                        .forEach(item => {

                            item.classList.remove("selected");

                        });

                    colorButton.classList.add("selected");

                    selectedColor = colorName;

                });

                colorsContainer.appendChild(colorButton);

            });

        } else {

            colorsContainer.textContent =
                "No colors available";
        }


        /* SHOW MODAL */

        modal.classList.add("active");

        document.body.classList.add("quick-view-open");


        /* REGISTER QUICK VIEW IN BROWSER HISTORY */

        window.HIPSTER_OVERLAY_HISTORY?.open(

            "quick-view",

            (forced) => {

                if (addRequestInProgress && !forced) {

                    return false;
                }

                hideProductQuickView();

                return true;
            }

        );

    };

}


/* =========================================================
   18. CLOSE QUICK VIEW
========================================================= */

function hideProductQuickView() {

    document.getElementById("hipsterQuickView")
        ?.classList.remove("active");

    document.body.classList.remove("quick-view-open");
}


function closeProductQuickView() {

    if (
        window.HIPSTER_OVERLAY_HISTORY?.isTop("quick-view")
    ) {

        window.HIPSTER_OVERLAY_HISTORY.close(
            "quick-view",
            true
        );

        return;
    }

    hideProductQuickView();
}


/* =========================================================
   19. EXPLORE INITIALIZATION
========================================================= */

function initializeHipsterExplore() {

    if (
        document.body.dataset.exploreReady === "true"
    ) return;

    document.body.dataset.exploreReady = "true";

    addExploreStyles();


    /* LATEST DROPS EMPTY / EXPLORE STATE */

    const latestSection =
        document.getElementById("latest");

    const latestProductsContainer =
        document.getElementById("latestProducts");

    if (latestSection && latestProductsContainer) {

        updateLatestDropsEmptyState(
            latestProductsContainer,
            latestProductsContainer.querySelectorAll(".product-card").length > 0
        );
    }

    /* EXPLORE VIEW */

    const explore = document.createElement("div");

    explore.id = "hipsterExploreView";

    explore.className = "hipster-explore-view";

    explore.innerHTML = `

        <div class="hipster-explore-header">

            <div>

                <p class="hipster-explore-small-title">
                    HIPSTER COLLECTION
                </p>

                <h2 id="hipsterExploreTitle">
                    Explore Products
                </h2>

                <p id="hipsterExploreCount">
                    0 Products
                </p>

            </div>

            <button
                type="button"
                class="hipster-explore-close"
                id="hipsterExploreClose"
                aria-label="Close Explore"
                title="Back to website"
            >

                <span aria-hidden="true">&times;</span>

            </button>

        </div>


        <div class="hipster-explore-layout">

            <aside class="hipster-explore-sidebar">

                <div class="hipster-filter-heading">

                    <h3>FILTER</h3>

                    <button
                        type="button"
                        id="hipsterClearFilters"
                    >
                        CLEAR ALL
                    </button>

                </div>


                <div class="hipster-filter-group">

                    <label for="hipsterFilterCategory">
                        CATEGORY
                    </label>

                    <select id="hipsterFilterCategory">

                        <option value="">
                            All Categories
                        </option>

                    </select>

                </div>


                <div class="hipster-filter-group">

                    <label for="hipsterFilterBrand">
                        BRAND
                    </label>

                    <select id="hipsterFilterBrand">

                        <option value="">
                            All Brands
                        </option>

                    </select>

                </div>


                <div class="hipster-filter-group">

                    <h4>SIZE</h4>

                    <div
                        class="hipster-filter-options"
                        id="hipsterFilterSizes"
                    ></div>

                </div>


                <div class="hipster-filter-group">

                    <h4>COLOR</h4>

                    <div
                        class="hipster-filter-options"
                        id="hipsterFilterColors"
                    ></div>

                </div>


                <div class="hipster-filter-group">

                    <h4>PRICE RANGE</h4>

                    <div class="hipster-price-inputs">

                        <input
                            type="number"
                            id="hipsterMinPrice"
                            placeholder="Min \u09F3"
                            min="0"
                        >

                        <span>\u2013</span>
                        <input
                            type="number"
                            id="hipsterMaxPrice"
                            placeholder="Max \u09F3"
                            min="0"
                        >

                    </div>

                </div>

            </aside>


            <div class="hipster-explore-main">

                <div class="hipster-explore-toolbar">

                    <span>PRODUCTS</span>
                    <select id="hipsterProductSort">

                        <option value="default">
                            Recommended
                        </option>

                        <option value="low-high">
                            Price: Low to High
                        </option>

                        <option value="high-low">
                            Price: High to Low
                        </option>

                        <option value="name">
                            Name: A to Z
                        </option>

                    </select>

                </div>


                <div
                    class="hipster-explore-products"
                    id="hipsterExploreProducts"
                ></div>


                <p
                    class="hipster-explore-empty"
                    id="hipsterExploreEmpty"
                    hidden
                >
                    No products found. Try changing your filters.
                </p>

            </div>

        </div>

    `;

    document.body.appendChild(explore);


    /* ELEMENTS */

    const closeButton =
        document.getElementById("hipsterExploreClose");

    const categorySelect =
        document.getElementById("hipsterFilterCategory");

    const brandSelect =
        document.getElementById("hipsterFilterBrand");

    const sizesContainer =
        document.getElementById("hipsterFilterSizes");

    const colorsContainer =
        document.getElementById("hipsterFilterColors");

    const minPriceInput =
        document.getElementById("hipsterMinPrice");

    const maxPriceInput =
        document.getElementById("hipsterMaxPrice");

    const sortSelect =
        document.getElementById("hipsterProductSort");

    const productsContainer =
        document.getElementById("hipsterExploreProducts");

    const countElement =
        document.getElementById("hipsterExploreCount");

    const emptyElement =
        document.getElementById("hipsterExploreEmpty");


    let currentProducts = [];

    let currentCategories = [];

    let previousScrollPosition = 0;

    let previousBodyOverflow = "";


    /* GET ADMIN SIZE / COLOR VALUES */

    function getAdminOptionValues(value) {

        if (Array.isArray(value)) {

            return value.map(item => {

                if (
                    typeof item === "object" &&
                    item !== null
                ) {

                    return String(
                        item.name || item.value || ""
                    ).trim();
                }

                return String(item || "").trim();

            }).filter(Boolean);
        }

        if (
            typeof value === "string" &&
            value.trim()
        ) {

            return value
                .split(",")
                .map(item => item.trim())
                .filter(Boolean);
        }

        return [];
    }


    /* GET UNIQUE FILTER VALUES */

    function getUniqueValues(products, property) {

        const values = new Set();

        products.forEach(product => {

            getAdminOptionValues(
                product[property]
            ).forEach(value => {

                values.add(value);
            });
        });

        return [...values].sort((a, b) =>
            a.localeCompare(b)
        );
    }


    /* CREATE FILTER CHECKBOXES */

    function createFilterCheckboxes(
        container,
        values,
        name
    ) {

        container.innerHTML = "";

        values.forEach(value => {

            const label =
                document.createElement("label");

            label.className =
                "hipster-filter-checkbox";

            const checkbox =
                document.createElement("input");

            checkbox.type = "checkbox";

            checkbox.value = value;

            checkbox.dataset.filterType = name;

            const text =
                document.createElement("span");

            text.textContent = value;

            label.appendChild(checkbox);

            label.appendChild(text);

            container.appendChild(label);

        });
    }


    /* POPULATE ADMIN FILTER DATA */

    function populateExploreFilters(exploreCategories) {

        const storeData =
            window.HIPSTER_STOREFRONT_DATA || {};

        currentCategories =
            storeData.categories || [];

        const allowedCategories =
            Array.isArray(exploreCategories)
                ? exploreCategories
                : currentCategories;

        /* CATEGORIES */

        categorySelect.innerHTML =
            '<option value="">All Subcategories</option>';

        allowedCategories.forEach(category => {
const categoryIndex =
                currentCategories.indexOf(category);

            if (categoryIndex < 0) return;

            const option =
                document.createElement("option");

            option.value = String(categoryIndex);
            option.textContent = category.name;

            categorySelect.appendChild(option);

        });

        /* BRANDS */

        const brands = [
            ...new Set(
                currentProducts
                    .map(product => getBrandName(product.brand))
                    .filter(Boolean)
            )
        ].sort();

        brandSelect.innerHTML =
            '<option value="">All Brands</option>';

        brands.forEach(brand => {

            const option =
                document.createElement("option");

            option.value = brand;
            option.textContent = brand;

            brandSelect.appendChild(option);

        });

        /* SIZES */

        createFilterCheckboxes(
            sizesContainer,
            getUniqueValues(currentProducts, "sizes"),
            "size"
        );

        /* COLORS */

        createFilterCheckboxes(
            colorsContainer,
            getUniqueValues(currentProducts, "colors"),
            "color"
        );

    }


    /* GET CHECKED FILTER VALUES */

    function getCheckedValues(container) {

        return [

            ...container.querySelectorAll(
                'input[type="checkbox"]:checked'
            )

        ].map(input => input.value);
    }


    /* APPLY ALL FILTERS */

    function applyExploreFilters() {

        let filtered = [...currentProducts];

        const selectedCategory =
            categorySelect.value;

        const selectedBrand =
            brandSelect.value;

        const selectedSizes =
            getCheckedValues(sizesContainer);

        const selectedColors =
            getCheckedValues(colorsContainer);

        const minPrice =
            minPriceInput.value === ""
                ? null
                : Number(minPriceInput.value);

        const maxPrice =
            maxPriceInput.value === ""
                ? null
                : Number(maxPriceInput.value);


        /* CATEGORY */

        if (selectedCategory !== "") {

            const category =
                currentCategories[
                    Number(selectedCategory)
                ];

            if (category) {

                filtered = filtered.filter(product =>

                    productMatchesCategory(
                        product,
                        category
                    )

                );
            }
        }


        /* BRAND */

        if (selectedBrand) {

            filtered = filtered.filter(product =>

                getBrandName(product.brand) ===
                selectedBrand

            );
        }


        /* SIZE */

        if (selectedSizes.length) {

            filtered = filtered.filter(product => {

                const productSizes =
                    getAdminOptionValues(product.sizes);

                return selectedSizes.some(size =>

                    productSizes.includes(size)

                );
            });
        }


        /* COLOR */

        if (selectedColors.length) {

            filtered = filtered.filter(product => {

                const productColors =
                    getAdminOptionValues(product.colors);

                return selectedColors.some(color =>

                    productColors.includes(color)

                );
            });
        }


        /* MIN PRICE */

        if (
            minPrice !== null &&
            Number.isFinite(minPrice)
        ) {

            filtered = filtered.filter(product =>

                Number(product.price) >= minPrice

            );
        }


        /* MAX PRICE */

        if (
            maxPrice !== null &&
            Number.isFinite(maxPrice)
        ) {

            filtered = filtered.filter(product =>

                Number(product.price) <= maxPrice

            );
        }


        /* SORT */

        if (sortSelect.value === "low-high") {

            filtered.sort((a, b) =>

                Number(a.price || 0) -
                Number(b.price || 0)

            );

        } else if (sortSelect.value === "high-low") {

            filtered.sort((a, b) =>

                Number(b.price || 0) -
                Number(a.price || 0)

            );

        } else if (sortSelect.value === "name") {

            filtered.sort((a, b) =>

                String(a.name || "").localeCompare(
                    String(b.name || "")
                )

            );
        }


        /* RENDER RESULTS */

        productsContainer.innerHTML = "";

        filtered.forEach(product => {

            productsContainer.appendChild(
                createProductCard(product)
            );
        });


        countElement.textContent =
            `${filtered.length} Products`;

        emptyElement.hidden =
            filtered.length !== 0;

        productsContainer.style.display =
            filtered.length ? "grid" : "none";

    }


    /* OPEN EXPLORE VIEW */

    function openExplore(sliderId, title, sectionId) {

        const storeData =
            window.HIPSTER_STOREFRONT_DATA || {};

        const allProducts =
            storeData.products || [];

        currentCategories =
            storeData.categories || [];


        /* LATEST DROP = ALL FEATURED ACTIVE PRODUCTS */

        if (sliderId === "latestProducts") {

            currentProducts = allProducts.filter(product =>

                product &&
                product.isActive !== false &&
                product.isFeatured === true

            );

        } else {

            /* OTHER SECTIONS = PRODUCTS FROM THAT SLIDER */

            const slider =
                document.getElementById(sliderId);

            if (!slider) return;

            const productIds = [

                ...slider.querySelectorAll(".product-card")

            ].map(card => card.dataset.productId);


            currentProducts = allProducts.filter(product => {

                const id = String(
                    product._id || product.id || ""
                );

                return productIds.includes(id);

            });
        }


        if (!currentProducts.length) {

            console.warn(
                "No real products found for Explore:",
                sliderId
            );

            return;
        }


        previousScrollPosition = window.scrollY;

        previousBodyOverflow =
            document.body.style.overflow;


        document.getElementById(
            "hipsterExploreTitle"
        ).textContent = title || "Explore Products";


        /* GET ONLY THE SUBCATEGORIES FOR THIS HOMEPAGE SECTION */

        const normalizeCategoryName = value =>
            String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

        const getCategoryId = value => {
            if (!value) return "";
            if (typeof value === "object") {
                return String(value._id || value.id || "");
            }
            return String(value);
        };

        const categoryHasParent = category =>
            Boolean(getCategoryId(category && category.parentCategory));

        let exploreCategories = [];

        const sectionKey =
            String(sectionId || "").toLowerCase();

        const selectedMainCategory = currentCategories.find(category => {
            if (!category || categoryHasParent(category)) return false;

            const slug = String(category.slug || category.name || "")
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "");

            return "category-" + slug === sectionKey;
        });

        if (selectedMainCategory) {

            const mainCategoryId = getCategoryId(selectedMainCategory);

            exploreCategories = currentCategories.filter(category =>
                category &&
                category.isActive !== false &&
                categoryHasParent(category) &&
                getCategoryId(category.parentCategory) === mainCategoryId
            );

        } else {

            /* Latest Drops and other non-category sections retain relevant categories. */

            exploreCategories = currentCategories.filter(category =>
                currentProducts.some(product =>
                    productMatchesCategory(product, category)
                )
            );

        }
        populateExploreFilters(exploreCategories);


        categorySelect.value = "";

        brandSelect.value = "";

        minPriceInput.value = "";

        maxPriceInput.value = "";

        sortSelect.value = "default";


        sizesContainer
            .querySelectorAll('input[type="checkbox"]')
            .forEach(input => {

                input.checked = false;

            });


        colorsContainer
            .querySelectorAll('input[type="checkbox"]')
            .forEach(input => {

                input.checked = false;

            });


        applyExploreFilters();


        explore.classList.add("active");

        document.body.classList.add(
            "hipster-explore-open"
        );

        document.body.style.overflow = "hidden";


        /* REGISTER EXPLORE IN BROWSER HISTORY */

        window.HIPSTER_OVERLAY_HISTORY?.open(

            "explore",

            () => {

                closeExplore();

                return true;
            }

        );


        explore.scrollTop = 0;

        closeButton.focus();

    }


    /* CLOSE EXPLORE */

    function closeExplore() {

        if (!explore.classList.contains("active")) {
            return;
        }

        explore.classList.remove("active");

        document.body.classList.remove(
            "hipster-explore-open"
        );

        document.body.style.overflow =
            previousBodyOverflow;

        window.scrollTo({

            top: previousScrollPosition,

            left: 0,

            behavior: "instant"

        });

    }


    /* EXPLORE BUTTON CLICK */

    document.addEventListener("click", event => {

        const button =
            event.target.closest(".explore-button");

        if (!button) return;

        event.preventDefault();

        const sliderId =
            button.dataset.exploreSlider;

        const section =
            button.closest(".product-section");

        const heading = section
            ? section.querySelector(
                ".section-header h2"
            )
            : null;

        openExplore(
            sliderId,
            heading
                ? heading.textContent
                : "Explore Products",
            section ? section.id : ""
        );

    });


    /* FILTER EVENTS */

    categorySelect.addEventListener(
        "change",
        applyExploreFilters
    );

    brandSelect.addEventListener(
        "change",
        applyExploreFilters
    );

    sizesContainer.addEventListener(
        "change",
        applyExploreFilters
    );

    colorsContainer.addEventListener(
        "change",
        applyExploreFilters
    );

    minPriceInput.addEventListener(
        "input",
        applyExploreFilters
    );

    maxPriceInput.addEventListener(
        "input",
        applyExploreFilters
    );

    sortSelect.addEventListener(
        "change",
        applyExploreFilters
    );


    /* CLEAR FILTERS */

    document.getElementById(
        "hipsterClearFilters"
    ).addEventListener("click", () => {

        categorySelect.value = "";

        brandSelect.value = "";

        minPriceInput.value = "";

        maxPriceInput.value = "";

        sortSelect.value = "default";


        sizesContainer
            .querySelectorAll("input")
            .forEach(input => {

                input.checked = false;

            });


        colorsContainer
            .querySelectorAll("input")
            .forEach(input => {

                input.checked = false;

            });


        applyExploreFilters();

    });


    /* CLOSE BUTTON */

    closeButton.addEventListener("click", () => {

        if (
            window.HIPSTER_OVERLAY_HISTORY?.isTop("explore")
        ) {

            window.HIPSTER_OVERLAY_HISTORY.close(
                "explore"
            );

        } else {

            closeExplore();
        }

    });


    /* ESCAPE - CLOSE ONLY TOP OVERLAY */

    document.addEventListener("keydown", event => {

        if (

            event.key === "Escape" &&

            explore.classList.contains("active") &&

            window.HIPSTER_OVERLAY_HISTORY?.isTop("explore")

        ) {

            window.HIPSTER_OVERLAY_HISTORY.close(
                "explore"
            );
        }

    });

}


/* =========================================================
   20. EXPLORE VIEW STYLES
========================================================= */

function addExploreStyles() {

    if (
        document.getElementById("hipsterExploreStyles")
    ) return;

    const style = document.createElement("style");

    style.id = "hipsterExploreStyles";

    style.textContent = `

        .explore-button {
            cursor: pointer;
            border: none;
            font-family: inherit;
        }

        .hipster-explore-view {
            position: fixed;
            inset: 0;
            z-index: 99990;
            background: #fff;
            overflow-y: auto;
            display: none;
            color: #111;
        }

        .hipster-explore-view.active {
            display: block;
        }

        .hipster-explore-header {
            position: sticky;
            top: 0;
            z-index: 5;
            background: #fff;
            border-bottom: 1px solid #e8e8e8;
            padding: 22px 5%;
            padding-right: 90px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            min-height: 92px;
        }

        .hipster-explore-small-title {
            font-size: 10px;
            letter-spacing: 2px;
            color: #777;
            margin-bottom: 6px;
        }

        .hipster-explore-header h2 {
            font-size: 25px;
            margin: 0 0 5px;
        }

        #hipsterExploreCount {
            font-size: 12px;
            color: #777;
        }

        .hipster-explore-close {
            position: fixed;
            top: 20px;
            right: 28px;
            z-index: 99999;

            display: flex;
            align-items: center;
            justify-content: center;

            width: 48px;
            height: 48px;

            border: 1px solid #e2e2e2;
            border-radius: 50%;

            background: #ffffff;
            color: #111111;

            font-family: Arial, sans-serif;
            font-size: 30px;
            font-weight: 300;
            line-height: 1;

            cursor: pointer;

            box-shadow:
                0 3px 14px rgba(0, 0, 0, 0.09);

            transition:
                background 0.25s ease,
                color 0.25s ease,
                border-color 0.25s ease,
                transform 0.25s ease,
                box-shadow 0.25s ease;
        }

        .hipster-explore-close span {
            display: block;
            transform: translateY(-1px);
            pointer-events: none;
        }

        .hipster-explore-close:hover {
            background: #111111;
            color: #ffffff;
            border-color: #111111;
            transform: rotate(90deg);

            box-shadow:
                0 5px 18px rgba(0, 0, 0, 0.16);
        }

        .hipster-explore-close:active {
            transform: scale(0.92) rotate(90deg);
        }

        .hipster-explore-close:focus-visible {
            outline: 2px solid #111111;
            outline-offset: 4px;
        }

        .hipster-explore-layout {
            display: grid;
            grid-template-columns: 245px minmax(0, 1fr);
            gap: 35px;
            padding: 30px 5%;
        }

        .hipster-explore-sidebar {
            border-right: 1px solid #eee;
            padding-right: 24px;
        }

        .hipster-filter-heading {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 25px;
        }

        .hipster-filter-heading h3 {
            font-size: 15px;
            letter-spacing: 1px;
        }

        #hipsterClearFilters {
            border: 0;
            background: transparent;
            text-decoration: underline;
            cursor: pointer;
            font-size: 10px;
        }

        .hipster-filter-group {
            padding: 17px 0;
            border-top: 1px solid #eee;
        }

        .hipster-filter-group > label,
        .hipster-filter-group h4 {
            display: block;
            font-size: 12px;
            font-weight: 700;
            margin-bottom: 13px;
        }

        .hipster-filter-group select {
            width: 100%;
            padding: 11px;
            border: 1px solid #ddd;
            background: #fff;
            font-family: inherit;
        }

        .hipster-filter-options {
            display: flex;
            flex-direction: column;
            gap: 11px;
            max-height: 190px;
            overflow-y: auto;
        }

        .hipster-filter-checkbox {
            display: flex;
            align-items: center;
            gap: 9px;
            font-size: 12px;
            cursor: pointer;
        }

        .hipster-filter-checkbox input {
            width: 15px;
            height: 15px;
            accent-color: #111;
        }

        .hipster-price-inputs {
            display: flex;
            align-items: center;
            gap: 7px;
        }

        .hipster-price-inputs input {
            min-width: 0;
            width: 50%;
            padding: 10px 7px;
            border: 1px solid #ddd;
            font-family: inherit;
        }

        .hipster-explore-toolbar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 22px;
            font-size: 12px;
            font-weight: 700;
        }

        .hipster-explore-toolbar select {
            padding: 10px;
            border: 1px solid #ddd;
            background: #fff;
            font-family: inherit;
        }

        .hipster-explore-products {
            display: grid;
            grid-template-columns:
                repeat(4, minmax(0, 1fr));
            gap: 22px 14px;
        }

        .hipster-explore-products .product-card {
            min-width: 0;
            width: 100%;
        }

        .hipster-explore-empty {
            padding: 60px 15px;
            text-align: center;
            font-size: 14px;
            color: #777;
        }


        @media (max-width: 900px) {

            .hipster-explore-layout {
                grid-template-columns:
                    210px minmax(0, 1fr);

                gap: 20px;

                padding: 22px 3%;
            }

            .hipster-explore-products {
                grid-template-columns:
                    repeat(3, minmax(0, 1fr));
            }

        }


        @media (max-width: 600px) {

            .hipster-explore-header {
                padding: 15px;
                padding-right: 68px;
                min-height: 82px;
            }

            .hipster-explore-header h2 {
                font-size: 19px;
            }

            .hipster-explore-close {
                top: 14px;
                right: 14px;
                width: 40px;
                height: 40px;
                font-size: 27px;
            }

            .hipster-explore-layout {
                display: block;
                padding: 15px;
            }

            .hipster-explore-sidebar {
                border-right: 0;
                padding-right: 0;
                margin-bottom: 25px;
            }

            .hipster-explore-products {
                grid-template-columns:
                    repeat(2, minmax(0, 1fr));

                gap: 18px 10px;
            }

            .hipster-explore-toolbar {
                gap: 10px;
            }

            .hipster-explore-toolbar select {
                max-width: 170px;
            }

        }

    `;

    document.head.appendChild(style);
}





