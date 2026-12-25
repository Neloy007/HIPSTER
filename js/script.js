
/* =========================================================
   HIPSTER - MAIN WEBSITE JAVASCRIPT
   REAL ADMIN PRODUCTS ONLY
   LIVE PRODUCT SEARCH + FULL RESULTS + QUICK VIEW
   NATIVE BROWSER BACK NAVIGATION
========================================================= */


/* =========================================================
   GLOBAL SETTINGS
========================================================= */

const HIPSTER_SEARCH_CONFIG = {
    maxSuggestions: 6,
    minCharacters: 1
};

let hipsterSelectedSuggestion = -1;
let hipsterSearchInitialized = false;


/* =========================================================
   SEARCH RESULTS BACK NAVIGATION
========================================================= */

function closeFullSearchResults() {

    const section = document.getElementById("hipsterSearchPage");

    if (!section) {
        return;
    }

    section.remove();

    const elements = getSearchElements();

    if (elements.input) {
        elements.input.focus();
    }
}

function requestSearchResultsClose() {

    const historyManager = window.HIPSTER_OVERLAY_HISTORY;

    if (historyManager && historyManager.isTop("search-results")) {

        historyManager.close("search-results");

    } else {

        closeFullSearchResults();
    }
}


/* =========================================================
   DOM READY
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    initializeSliders();
    initializeSearch();
    initializeHeaderButtons();
    initializeNewsletter();
    initializeNavigation();
    updateCartCount();

    console.log("HIPSTER WEBSITE READY");
});


/* =========================================================
   GET REAL ADMIN PRODUCTS
========================================================= */

function getRealStorefrontProducts() {

    const data = window.HIPSTER_STOREFRONT_DATA;

    if (!data || !Array.isArray(data.products)) {
        return [];
    }

    if (data.isDemo === true) {
        return [];
    }

    return data.products.filter(function (product) {

        if (!product || !product._id) {
            return false;
        }

        if (
            product.isActive === false ||
            product.active === false ||
            product.status === "inactive"
        ) {
            return false;
        }

        return true;
    });
}


/* =========================================================
   NORMALIZE SEARCH TEXT
========================================================= */

function normalizeSearchText(value) {

    return String(value || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^\p{L}\p{N}]/gu, "");
}


/* =========================================================
   GET PRODUCT CATEGORY TEXT
========================================================= */

function getSearchProductCategory(product) {

    const categories = [];
    const storeData = window.HIPSTER_STOREFRONT_DATA;

    function addCategory(value) {

        if (!value) return;

        if (typeof value === "string") {
            categories.push(value);
            return;
        }

        if (typeof value === "object") {

            if (value.name) categories.push(value.name);
            if (value.title) categories.push(value.title);
            if (value.slug) categories.push(value.slug);
        }
    }

    addCategory(product.category);
    addCategory(product.categoryId);
    addCategory(product.category_id);

    if (Array.isArray(product.categories)) {
        product.categories.forEach(addCategory);
    }

    if (!storeData || !Array.isArray(storeData.categories)) {
        return categories.join(" ");
    }

    const productCategoryIds = [];

    [
        product.category,
        product.categoryId,
        product.category_id,
        ...(Array.isArray(product.categories) ? product.categories : [])
    ].forEach(function (item) {

        if (typeof item === "string") {
            productCategoryIds.push(item);
        }

        if (item && typeof item === "object") {

            if (item._id) {
                productCategoryIds.push(String(item._id));
            }

            if (item.id) {
                productCategoryIds.push(String(item.id));
            }
        }
    });

    storeData.categories.forEach(function (category) {

        if (!category) return;

        const categoryId = String(
            category._id || category.id || ""
        );

        if (
            categoryId &&
            productCategoryIds.includes(categoryId)
        ) {
            if (category.name) categories.push(category.name);
            if (category.slug) categories.push(category.slug);
        }
    });

    return categories.join(" ");
}


/* =========================================================
   PRODUCT NAME SEARCH TEXT
========================================================= */

function getProductSearchText(product) {

    const brand = typeof product.brand === "object" &&
        product.brand !== null
        ? (
            product.brand.name ||
            product.brand.title ||
            ""
        )
        : (product.brand || "");

    return normalizeSearchText(
        (product.name || product.title || "") + " " + brand
    );
}


/* =========================================================
   SEARCH MATCHING
========================================================= */

function getMatchingSearchProducts(query) {

    const normalizedQuery = normalizeSearchText(query);

    if (!normalizedQuery) {
        return [];
    }

    const products = getRealStorefrontProducts();

    return products.filter(function (product) {

        const searchableText = getProductSearchText(product);

        if (searchableText.includes(normalizedQuery)) {
            return true;
        }

        if (normalizedQuery.endsWith("s")) {

            const singular = normalizedQuery.slice(0, -1);

            if (singular.length >= 2) {
                return searchableText.includes(singular);
            }
        }

        return false;
    });
}


/* =========================================================
   SEARCH ELEMENTS
========================================================= */

function getSearchElements() {

    return {
        input: document.getElementById("searchInput"),
        button: document.getElementById("searchButton")
    };
}


/* =========================================================
   SEARCH CSS
========================================================= */

function initializeSearchStyles() {

    if (document.getElementById("hipsterSearchStyles")) {
        return;
    }

    const style = document.createElement("style");

    style.id = "hipsterSearchStyles";

    style.textContent = `

        .search-container {
            position: relative;
        }

        .hipster-search-dropdown {
            display: none;
            position: absolute;
            top: calc(100% + 10px);
            left: 0;
            width: 100%;
            min-width: 280px;
            max-height: 440px;
            overflow-y: auto;
            background: #fff;
            border: 1px solid #e8e8e8;
            border-radius: 8px;
            box-shadow: 0 12px 35px rgba(0,0,0,.12);
            z-index: 99999;
            padding: 8px;
        }

        .hipster-search-dropdown.active {
            display: block;
        }

        .hipster-search-item {
            display: flex;
            align-items: center;
            gap: 12px;
            width: 100%;
            padding: 10px;
            border: 0;
            background: #fff;
            text-align: left;
            cursor: pointer;
            border-radius: 6px;
        }

        .hipster-search-item:hover,
        .hipster-search-item.selected {
            background: #f5f5f5;
        }

        .hipster-search-item img {
            width: 54px;
            height: 62px;
            object-fit: cover;
            border-radius: 4px;
            flex-shrink: 0;
        }

        .hipster-search-info {
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 5px;
        }

        .hipster-search-name {
            font-size: 13px;
            font-weight: 600;
            color: #171717;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .hipster-search-brand {
            font-size: 11px;
            color: #777;
        }

        .hipster-search-price {
            font-size: 12px;
            color: #222;
            font-weight: 600;
        }

        .hipster-search-message {
            padding: 20px 12px;
            text-align: center;
            font-size: 13px;
            color: #777;
        }

        .hipster-search-view-all {
            width: 100%;
            padding: 13px 10px;
            border: 0;
            border-top: 1px solid #eee;
            background: #fff;
            cursor: pointer;
            font-size: 12px;
            font-weight: 700;
        }

        .hipster-search-view-all:hover {
            background: #f7f7f7;
        }

        #hipsterSearchPage {
            width: 100%;
            padding: 35px 5%;
            min-height: 350px;
        }

        .hipster-search-heading {
            margin-bottom: 25px;
        }

        .hipster-search-heading h2 {
            font-size: 25px;
            margin-bottom: 8px;
        }

        .hipster-search-heading p {
            color: #777;
            font-size: 13px;
        }

        .hipster-search-grid {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 22px;
        }

        .hipster-search-fallback-card {
            cursor: pointer;
            min-width: 0;
        }

        .hipster-search-fallback-card img {
            width: 100%;
            aspect-ratio: 3 / 4;
            object-fit: cover;
        }

        .hipster-search-fallback-card h3 {
            font-size: 14px;
            margin: 10px 0 5px;
        }

        .hipster-search-fallback-card p {
            font-size: 13px;
            font-weight: 600;
        }

        .hipster-search-empty {
            padding: 50px 15px;
            text-align: center;
            color: #777;
        }

        .hipster-search-close {
            margin-bottom: 20px;
            padding: 9px 15px;
            border: 1px solid #ddd;
            background: #fff;
            cursor: pointer;
        }

        @media(max-width: 900px) {
            .hipster-search-grid {
                grid-template-columns: repeat(3, minmax(0, 1fr));
            }
        }

        @media(max-width: 600px) {
            .hipster-search-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 12px;
            }

            #hipsterSearchPage {
                padding: 25px 4%;
            }

            .hipster-search-dropdown {
                min-width: 250px;
            }
        }

    `;

    document.head.appendChild(style);
}


/* =========================================================
   CREATE SEARCH DROPDOWN
========================================================= */

function createSearchDropdown() {

    let dropdown = document.getElementById(
        "hipsterSearchDropdown"
    );

    if (dropdown) {
        return dropdown;
    }

    const elements = getSearchElements();

    if (!elements.input) {
        return null;
    }

    const container = elements.input.closest(
        ".search-container"
    );

    if (!container) {
        return null;
    }

    dropdown = document.createElement("div");

    dropdown.id = "hipsterSearchDropdown";
    dropdown.className = "hipster-search-dropdown";
    dropdown.setAttribute("role", "listbox");

    container.appendChild(dropdown);

    return dropdown;
}


/* =========================================================
   GET PRODUCT IMAGE
========================================================= */

function getSearchProductImage(product) {

    if (typeof window.getProductImage === "function") {

        const image = window.getProductImage(product);

        if (image) return image;
    }

    if (product.image) {
        return product.image;
    }

    if (
        Array.isArray(product.images) &&
        product.images.length > 0
    ) {

        const firstImage = product.images[0];

        if (typeof firstImage === "string") {
            return firstImage;
        }

        if (firstImage && firstImage.url) {
            return firstImage.url;
        }
    }

    return "";
}


/* =========================================================
   GET PRODUCT PRICE
========================================================= */

function getSearchProductPrice(product) {

    const price = product.price;

    if (
        price === undefined ||
        price === null ||
        price === ""
    ) {
        return "";
    }

    const number = Number(price);

    if (!Number.isFinite(number)) {
        return "";
    }

    return "à§³" + number.toLocaleString("en-BD");
}


/* =========================================================
   GET BRAND NAME
========================================================= */

function getSearchBrandName(product) {

    if (!product.brand) {
        return "";
    }

    if (typeof product.brand === "object") {

        return (
            product.brand.name ||
            product.brand.title ||
            ""
        );
    }

    return String(product.brand);
}


/* =========================================================
   OPEN QUICK VIEW
========================================================= */

function openSearchProduct(product) {

    if (!product) {
        return;
    }

    if (typeof window.openProductQuickView === "function") {

        window.openProductQuickView(product);
        return;
    }

    console.warn(
        "Quick View is not available. Check storefront Quick View initialization."
    );

    const cards = document.querySelectorAll(
        ".product-card[data-product-id]"
    );

    cards.forEach(function (card) {

        if (
            card.dataset.productId === String(product._id)
        ) {
            card.click();
        }
    });
}


/* =========================================================
   CREATE LIVE SUGGESTION
========================================================= */

function createSearchSuggestion(product, index) {

    const button = document.createElement("button");

    button.type = "button";
    button.className = "hipster-search-item";
    button.setAttribute("role", "option");
    button.dataset.index = String(index);

    const image = document.createElement("img");

    image.src = getSearchProductImage(product);
    image.alt = product.name || "Product";
    image.loading = "lazy";

    image.addEventListener("error", function () {
        image.style.display = "none";
    });

    const info = document.createElement("div");

    info.className = "hipster-search-info";

    const name = document.createElement("span");

    name.className = "hipster-search-name";
    name.textContent =
        product.name || product.title || "Untitled Product";

    const brand = document.createElement("span");

    brand.className = "hipster-search-brand";
    brand.textContent = getSearchBrandName(product);

    const price = document.createElement("span");

    price.className = "hipster-search-price";
    price.textContent = getSearchProductPrice(product);

    info.append(name, brand, price);
    button.append(image, info);

    button.addEventListener("click", function () {

        closeSearchDropdown();
        openSearchProduct(product);
    });

    return button;
}


/* =========================================================
   CLOSE SEARCH DROPDOWN
========================================================= */

function closeSearchDropdown() {

    const dropdown = document.getElementById(
        "hipsterSearchDropdown"
    );

    if (!dropdown) {
        return;
    }

    dropdown.classList.remove("active");

    hipsterSelectedSuggestion = -1;
}


/* =========================================================
   UPDATE SEARCH DROPDOWN
========================================================= */

function updateSearchDropdown(query) {

    const dropdown = createSearchDropdown();

    if (!dropdown) {
        return;
    }

    dropdown.innerHTML = "";

    if (
        !query ||
        query.trim().length < HIPSTER_SEARCH_CONFIG.minCharacters
    ) {
        closeSearchDropdown();
        return;
    }

    const data = window.HIPSTER_STOREFRONT_DATA;

    if (!data || !Array.isArray(data.products)) {

        const message = document.createElement("div");

        message.className = "hipster-search-message";
        message.textContent = "Loading products...";

        dropdown.appendChild(message);
        dropdown.classList.add("active");

        return;
    }

    if (data.isDemo === true) {

        const message = document.createElement("div");

        message.className = "hipster-search-message";
        message.textContent =
            "Real product data is currently unavailable.";

        dropdown.appendChild(message);
        dropdown.classList.add("active");

        return;
    }

    const products = getMatchingSearchProducts(query);

    if (!products.length) {

        const message = document.createElement("div");

        message.className = "hipster-search-message";
        message.textContent =
            'No products found for "' + query + '"';

        dropdown.appendChild(message);
        dropdown.classList.add("active");

        return;
    }

    const suggestions = products.slice(
        0,
        HIPSTER_SEARCH_CONFIG.maxSuggestions
    );

    suggestions.forEach(function (product, index) {

        dropdown.appendChild(
            createSearchSuggestion(product, index)
        );
    });

    if (products.length > HIPSTER_SEARCH_CONFIG.maxSuggestions) {

        const viewAll = document.createElement("button");

        viewAll.type = "button";
        viewAll.className = "hipster-search-view-all";

        viewAll.textContent =
            "VIEW ALL " + products.length + " PRODUCTS";

        viewAll.addEventListener("click", function () {

            showFullSearchResults(query);
        });

        dropdown.appendChild(viewAll);
    }

    dropdown.classList.add("active");

    hipsterSelectedSuggestion = -1;
}


/* =========================================================
   CREATE FULL SEARCH SECTION
========================================================= */

function createFullSearchSection() {

    let section = document.getElementById(
        "hipsterSearchPage"
    );

    if (section) {
        return section;
    }

    section = document.createElement("section");

    section.id = "hipsterSearchPage";

    const main = document.querySelector("main");

    if (main) {
        main.appendChild(section);
    } else {
        document.body.appendChild(section);
    }

    return section;
}


/* =========================================================
   CREATE FALLBACK PRODUCT CARD
========================================================= */

function createSearchFallbackCard(product) {

    const card = document.createElement("article");

    card.className = "hipster-search-fallback-card";

    const image = document.createElement("img");

    image.src = getSearchProductImage(product);
    image.alt = product.name || "Product";
    image.loading = "lazy";

    image.addEventListener("error", function () {
        image.style.display = "none";
    });

    const name = document.createElement("h3");

    name.textContent =
        product.name || product.title || "Product";

    const price = document.createElement("p");

    price.textContent = getSearchProductPrice(product);

    card.append(image, name, price);

    card.addEventListener("click", function () {

        openSearchProduct(product);
    });

    return card;
}


/* =========================================================
   FULL SEARCH RESULTS
========================================================= */

function showFullSearchResults(query) {

    query = String(query || "").trim();

    if (!query) {
        return;
    }

    const section = createFullSearchSection();

    if (!section) {
        return;
    }

    closeSearchDropdown();

    section.innerHTML = "";

    /*
       Register Search Results in browser history.
       If Quick View opens afterward, it becomes
       the top history entry.
    */

    if (window.HIPSTER_OVERLAY_HISTORY) {

        window.HIPSTER_OVERLAY_HISTORY.open(
            "search-results",
            function () {

                closeFullSearchResults();

                return true;
            }
        );
    }

    const closeButton = document.createElement("button");

    closeButton.className = "hipster-search-close";
    closeButton.textContent = "â† Back to shopping";

    closeButton.addEventListener("click", function () {

        requestSearchResultsClose();
    });

    section.appendChild(closeButton);

    const heading = document.createElement("div");

    heading.className = "hipster-search-heading";

    const title = document.createElement("h2");

    title.textContent = 'Search results for "' + query + '"';

    const description = document.createElement("p");

    const products = getMatchingSearchProducts(query);

    description.textContent =
        products.length + " products found";

    heading.append(title, description);
    section.appendChild(heading);

    const data = window.HIPSTER_STOREFRONT_DATA;

    if (!data || !Array.isArray(data.products)) {

        const empty = document.createElement("div");

        empty.className = "hipster-search-empty";
        empty.textContent =
            "Products are still loading. Please try again.";

        section.appendChild(empty);

        section.scrollIntoView({ behavior: "smooth" });

        return;
    }

    if (data.isDemo === true) {

        const empty = document.createElement("div");

        empty.className = "hipster-search-empty";
        empty.textContent =
            "Real product data is currently unavailable.";

        section.appendChild(empty);

        section.scrollIntoView({ behavior: "smooth" });

        return;
    }

    if (!products.length) {

        const empty = document.createElement("div");

        empty.className = "hipster-search-empty";
        empty.textContent =
            "No matching products found. Try another search.";

        section.appendChild(empty);

        section.scrollIntoView({ behavior: "smooth" });

        return;
    }

    const grid = document.createElement("div");

    grid.className = "hipster-search-grid";

    products.forEach(function (product) {

        let card = null;

        if (typeof window.createProductCard === "function") {

            card = window.createProductCard(product);

        } else if (typeof createProductCard === "function") {

            card = createProductCard(product);
        }

        if (card) {

            grid.appendChild(card);

        } else {

            grid.appendChild(
                createSearchFallbackCard(product)
            );
        }
    });

    section.appendChild(grid);

    section.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


/* =========================================================
   KEYBOARD SUGGESTION SELECTION
========================================================= */

function updateSelectedSuggestion(items) {

    items.forEach(function (item, index) {

        item.classList.toggle(
            "selected",
            index === hipsterSelectedSuggestion
        );
    });

    if (items[hipsterSelectedSuggestion]) {

        items[hipsterSelectedSuggestion].scrollIntoView({
            block: "nearest"
        });
    }
}


/* =========================================================
   INITIALIZE SEARCH
========================================================= */

function initializeSearch() {

    if (hipsterSearchInitialized) {
        return;
    }

    const elements = getSearchElements();

    if (!elements.input) {

        console.warn("Search input not found.");
        return;
    }

    initializeSearchStyles();
    createSearchDropdown();

    const input = elements.input;

    input.addEventListener("input", function () {

        updateSearchDropdown(input.value);
    });

    input.addEventListener("keydown", function (event) {

        const dropdown = document.getElementById(
            "hipsterSearchDropdown"
        );

        const isOpen =
            dropdown && dropdown.classList.contains("active");

        if (event.key === "Enter") {

            event.preventDefault();

            if (
                isOpen &&
                hipsterSelectedSuggestion >= 0
            ) {

                const items = dropdown.querySelectorAll(
                    ".hipster-search-item"
                );

                if (items[hipsterSelectedSuggestion]) {
                    items[hipsterSelectedSuggestion].click();
                    return;
                }
            }

            if (input.value.trim()) {
                showFullSearchResults(input.value.trim());
            }

            return;
        }

        if (!isOpen) {
            return;
        }

        const items = dropdown.querySelectorAll(
            ".hipster-search-item"
        );

        if (!items.length) {
            return;
        }

        if (event.key === "ArrowDown") {

            event.preventDefault();

            hipsterSelectedSuggestion++;

            if (hipsterSelectedSuggestion >= items.length) {
                hipsterSelectedSuggestion = 0;
            }

            updateSelectedSuggestion(items);
        }

        if (event.key === "ArrowUp") {

            event.preventDefault();

            hipsterSelectedSuggestion--;

            if (hipsterSelectedSuggestion < 0) {
                hipsterSelectedSuggestion = items.length - 1;
            }

            updateSelectedSuggestion(items);
        }

        if (event.key === "Escape") {

            closeSearchDropdown();
            input.blur();
        }
    });

    if (elements.button) {

        elements.button.addEventListener("click", function (event) {

            event.preventDefault();

            const query = input.value.trim();

            if (!query) {
                input.focus();
                return;
            }

            showFullSearchResults(query);
        });
    }

    document.addEventListener("click", function (event) {

        const container = input.closest(".search-container");

        if (
            container &&
            !container.contains(event.target)
        ) {
            closeSearchDropdown();
        }
    });

    document.addEventListener(
        "hipsterStorefrontReady",
        function () {

            if (input.value.trim()) {
                updateSearchDropdown(input.value);
            }
        }
    );

    hipsterSearchInitialized = true;
}


/* =========================================================
   PRODUCT SLIDERS
========================================================= */

function initializeSliders() {

    const sliders = document.querySelectorAll(
        ".product-slider, .products-slider, .slider-track"
    );

    sliders.forEach(function (slider) {

        const container = slider.parentElement;

        if (!container) {
            return;
        }

        const nextButton = container.querySelector(
            ".slider-next, .next-button, .next"
        );

        const prevButton = container.querySelector(
            ".slider-prev, .prev-button, .prev"
        );

        if (nextButton) {

            nextButton.addEventListener("click", function () {

                slider.scrollBy({
                    left: slider.clientWidth * 0.8,
                    behavior: "smooth"
                });
            });
        }

        if (prevButton) {

            prevButton.addEventListener("click", function () {

                slider.scrollBy({
                    left: -slider.clientWidth * 0.8,
                    behavior: "smooth"
                });
            });
        }
    });
}


/* =========================================================
   HEADER BUTTONS
========================================================= */

function initializeHeaderButtons() {

    const searchButton = document.getElementById(
        "searchButton"
    );

    if (searchButton) {

        searchButton.setAttribute(
            "aria-label",
            "Search products"
        );
    }

    const accountButtons = document.querySelectorAll(
        "#accountButton, .account-button, .user-button, [data-action='account']"
    );

    accountButtons.forEach(function (button) {

        if (button.dataset.accountHandlerReady === "true") {
            return;
        }

        button.dataset.accountHandlerReady = "true";

        button.addEventListener("click", function (event) {
            event.preventDefault();

            const customerToken = localStorage.getItem("hipsterCustomerToken");

            if (customerToken) {
                window.location.href = "account.html";
                return;
            }

            window.location.href = "login.html";
        });
    });
}


/* =========================================================
   NEWSLETTER
========================================================= */

function initializeNewsletter() {

    const form = document.querySelector(
        ".newsletter-form, #newsletterForm"
    );

    if (!form) {
        return;
    }

    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const input = form.querySelector(
            "input[type='email']"
        );

        if (!input) {
            return;
        }

        const email = input.value.trim();

        if (!email) {
            alert("Please enter your email address.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

            alert("Please enter a valid email address.");
            return;
        }

        alert("Thank you for subscribing!");

        input.value = "";
    });
}


/* =========================================================
   NAVIGATION
========================================================= */

function initializeNavigation() {

    const menuButtons = document.querySelectorAll(
        "[data-menu], .menu-toggle"
    );

    menuButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            const target = button.dataset.menu;

            if (!target) {
                return;
            }

            let menu = null;

            try {
                menu = document.querySelector(target);
            } catch (error) {
                console.warn("Invalid menu selector:", target);
            }

            if (menu) {
                menu.classList.toggle("active");
            }
        });
    });

    const anchorLinks = document.querySelectorAll(
        'a[href^="#"]'
    );

    anchorLinks.forEach(function (link) {

        link.addEventListener("click", function (event) {

            const targetId = link.getAttribute("href");

            if (!targetId || targetId === "#") {
                return;
            }

            let target = null;

            try {
                target = document.querySelector(targetId);
            } catch (error) {
                return;
            }

            if (!target) {
                return;
            }

            event.preventDefault();

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });
    });
}


/* =========================================================
   CART COUNT
========================================================= */

function updateCartCount() {

    const cartCountElements = document.querySelectorAll(
        ".cart-count, #cartCount"
    );

    let count = 0;

    try {

        const cart = JSON.parse(
            localStorage.getItem("cart") || "[]"
        );

        if (Array.isArray(cart)) {

            count = cart.reduce(function (total, item) {

                return total + Number(item.quantity || 1);

            }, 0);
        }

    } catch (error) {

        console.warn("Could not read cart data.");
    }

    cartCountElements.forEach(function (element) {

        element.textContent = count;
    });
}


/* =========================================================
   RESET PRODUCT FILTERS
========================================================= */

function resetProductFilters() {

    document.querySelectorAll(
        ".filter-checkbox, .brand-filter, .category-filter"
    ).forEach(function (input) {

        if (
            input.type === "checkbox" ||
            input.type === "radio"
        ) {
            input.checked = false;
        }
    });

    document.querySelectorAll(
        ".filter-select"
    ).forEach(function (select) {

        select.selectedIndex = 0;
    });

    document.querySelectorAll(
        ".product-card"
    ).forEach(function (card) {

        card.style.display = "";
    });
}


/* =========================================================
   WINDOW EVENTS
========================================================= */

window.addEventListener("resize", function () {

    closeSearchDropdown();
});


/* =========================================================
   GLOBAL FUNCTIONS
========================================================= */

window.showFullSearchResults = showFullSearchResults;
window.getMatchingSearchProducts = getMatchingSearchProducts;
window.resetProductFilters = resetProductFilters;
window.updateCartCount = updateCartCount;


