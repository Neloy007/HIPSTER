
/* =========================================================
   HIPSTER - COMPLETE DYNAMIC STOREFRONT
   DEMO + REAL PRODUCTS + CATEGORY + BRAND FILTER
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    loadStorefrontProducts();
});


/* =========================================================
   DEMO CATEGORIES
========================================================= */

const HIPSTER_DEMO_CATEGORIES = [
    { _id: "demo-shirt", name: "Shirts", slug: "shirts", isActive: true },
    { _id: "demo-tshirt", name: "T-Shirts", slug: "t-shirts", isActive: true },
    { _id: "demo-hoodie", name: "Hoodies", slug: "hoodies", isActive: true },
    { _id: "demo-jeans", name: "Jeans", slug: "jeans", isActive: true },
    { _id: "demo-jacket", name: "Jackets", slug: "jackets", isActive: true }
];


/* =========================================================
   DEMO PRODUCTS - 24 PRODUCTS
========================================================= */

const HIPSTER_DEMO_PRODUCTS = [

    // NIKE
    { _id: "demo-1", name: "Nike Sportswear Essential Tee", brand: "Nike", category: "demo-tshirt", price: 30, images: ["images/product-1.jpeg"], isActive: true },
    { _id: "demo-2", name: "Nike Club Fleece Hoodie", brand: "Nike", category: "demo-hoodie", price: 65, images: ["images/product-2.jpeg"], isActive: true },
    { _id: "demo-3", name: "Nike Training Jacket", brand: "Nike", category: "demo-jacket", price: 75, images: ["images/product-3.jpeg"], isActive: true },

    // ADIDAS
    { _id: "demo-4", name: "Adidas Originals Graphic Tee", brand: "Adidas", category: "demo-tshirt", price: 32, images: ["images/product-4.jpeg"], isActive: true },
    { _id: "demo-5", name: "Adidas Essentials Hoodie", brand: "Adidas", category: "demo-hoodie", price: 60, images: ["images/product-5.jpeg"], isActive: true },
    { _id: "demo-6", name: "Adidas Track Jacket", brand: "Adidas", category: "demo-jacket", price: 80, images: ["images/product-6.jpeg"], isActive: true },

    // PUMA
    { _id: "demo-7", name: "Puma Classic Logo T-Shirt", brand: "PUMA", category: "demo-tshirt", price: 28, images: ["images/product-1.jpeg"], isActive: true },
    { _id: "demo-8", name: "Puma Essentials Hoodie", brand: "PUMA", category: "demo-hoodie", price: 55, images: ["images/product-2.jpeg"], isActive: true },
    { _id: "demo-9", name: "Puma Casual Shirt", brand: "PUMA", category: "demo-shirt", price: 38, images: ["images/product-3.jpeg"], isActive: true },

    // ZARA
    { _id: "demo-10", name: "Zara Regular Fit Shirt", brand: "Zara", category: "demo-shirt", price: 42, images: ["images/product-4.jpeg"], isActive: true },
    { _id: "demo-11", name: "Zara Basic Cotton Tee", brand: "Zara", category: "demo-tshirt", price: 25, images: ["images/product-5.jpeg"], isActive: true },
    { _id: "demo-12", name: "Zara Denim Jacket", brand: "Zara", category: "demo-jacket", price: 85, images: ["images/product-6.jpeg"], isActive: true },

    // H&M
    { _id: "demo-13", name: "H&M Regular Fit Cotton Shirt", brand: "H&M", category: "demo-shirt", price: 35, images: ["images/product-1.jpeg"], isActive: true },
    { _id: "demo-14", name: "H&M Relaxed Fit T-Shirt", brand: "H&M", category: "demo-tshirt", price: 22, images: ["images/product-2.jpeg"], isActive: true },
    { _id: "demo-15", name: "H&M Relaxed Fit Hoodie", brand: "H&M", category: "demo-hoodie", price: 45, images: ["images/product-3.jpeg"], isActive: true },

    // LEVI'S
    { _id: "demo-16", name: "Levi's Classic Denim Jeans", brand: "Levi's", category: "demo-jeans", price: 75, images: ["images/product-4.jpeg"], isActive: true },
    { _id: "demo-17", name: "Levi's Graphic Logo Tee", brand: "Levi's", category: "demo-tshirt", price: 35, images: ["images/product-5.jpeg"], isActive: true },
    { _id: "demo-18", name: "Levi's Trucker Denim Jacket", brand: "Levi's", category: "demo-jacket", price: 95, images: ["images/product-6.jpeg"], isActive: true },

    // UNIQLO
    { _id: "demo-19", name: "Uniqlo Oxford Shirt", brand: "Uniqlo", category: "demo-shirt", price: 39, images: ["images/product-1.jpeg"], isActive: true },
    { _id: "demo-20", name: "Uniqlo AIRism T-Shirt", brand: "Uniqlo", category: "demo-tshirt", price: 25, images: ["images/product-2.jpeg"], isActive: true },
    { _id: "demo-21", name: "Uniqlo Relaxed Fit Jeans", brand: "Uniqlo", category: "demo-jeans", price: 55, images: ["images/product-3.jpeg"], isActive: true },

    // TOMMY HILFIGER
    { _id: "demo-22", name: "Tommy Hilfiger Polo Shirt", brand: "Tommy Hilfiger", category: "demo-shirt", price: 65, images: ["images/product-4.jpeg"], isActive: true },
    { _id: "demo-23", name: "Tommy Hilfiger Signature Tee", brand: "Tommy Hilfiger", category: "demo-tshirt", price: 45, images: ["images/product-5.jpeg"], isActive: true },
    { _id: "demo-24", name: "Tommy Hilfiger Casual Hoodie", brand: "Tommy Hilfiger", category: "demo-hoodie", price: 85, images: ["images/product-6.jpeg"], isActive: true }

];


/* =========================================================
   LOAD STOREFRONT
========================================================= */

async function loadStorefrontProducts() {

    const latestContainer = document.getElementById("latestProducts");

    try {

        console.log("Loading HIPSTER storefront...");

        const results = await Promise.allSettled([
            getProducts(),
            getCategories()
        ]);

        const allProducts =
            results[0].status === "fulfilled" &&
            Array.isArray(results[0].value)
                ? results[0].value
                : [];

        const allCategories =
            results[1].status === "fulfilled" &&
            Array.isArray(results[1].value)
                ? results[1].value
                : [];

        const realProducts = allProducts.filter(
            product => product && product.isActive !== false
        );

        const realCategories = allCategories.filter(
            category => category && category.isActive !== false
        );

        let products;
        let categories;
        let isDemo = false;

        if (realProducts.length > 0) {

            products = realProducts;
            categories = realCategories;

            console.log("REAL PRODUCT MODE");

        } else {

            products = HIPSTER_DEMO_PRODUCTS;
            categories = HIPSTER_DEMO_CATEGORIES;
            isDemo = true;

            console.log("DEMO MODE ACTIVE");

        }

        window.HIPSTER_STOREFRONT_DATA = {
            products,
            categories,
            isDemo
        };

        document.dispatchEvent(
            new CustomEvent("hipsterStorefrontReady", {
                detail: window.HIPSTER_STOREFRONT_DATA
            })
        );

        if (latestContainer) {
            const latestSection = latestContainer.closest("section");

            if (latestSection) {
                latestSection.style.display = "none";
            }
        }

        renderClothingSections(categories, products);
        renderBrandSections(categories, products);

        initializeDynamicSliderDots();
        initializeStorefrontSectionFilter();

        console.log("HIPSTER storefront loaded!");

    } catch (error) {

        console.error("Storefront loading failed:", error);

        window.HIPSTER_STOREFRONT_DATA = {
            products: HIPSTER_DEMO_PRODUCTS,
            categories: HIPSTER_DEMO_CATEGORIES,
            isDemo: true
        };

        document.dispatchEvent(
            new CustomEvent("hipsterStorefrontReady", {
                detail: window.HIPSTER_STOREFRONT_DATA
            })
        );

        renderStorefrontProducts(latestContainer, HIPSTER_DEMO_PRODUCTS);
        renderClothingSections(HIPSTER_DEMO_CATEGORIES, HIPSTER_DEMO_PRODUCTS);
        renderBrandSections(HIPSTER_DEMO_CATEGORIES, HIPSTER_DEMO_PRODUCTS);

        initializeDynamicSliderDots();
        initializeStorefrontSectionFilter();

    }
}


/* =========================================================
   LATEST PRODUCTS
========================================================= */

function renderStorefrontProducts(container, products) {

    if (!container) return;

    container.innerHTML = "";

    products.forEach(product => {
        container.appendChild(createProductCard(product));
    });

}


/* =========================================================
   CLOTHING CATEGORY SECTIONS
========================================================= */

function renderClothingSections(categories, products) {

    const container = document.getElementById("clothingSections");

    if (!container) return;

    container.innerHTML = "";

    categories.forEach(category => {

        const categoryProducts = products.filter(product =>
            productMatchesCategory(product, category)
        );

        if (!categoryProducts.length) return;

        const slug = getSafeSlug(category.slug || category.name);

        container.appendChild(
            createProductSection({
                title: category.name,
                id: `category-${slug}`,
                sliderId: `categorySlider-${slug}`,
                dotsId: `categoryDots-${slug}`,
                products: categoryProducts
            })
        );

    });

}


/* =========================================================
   BRAND SECTIONS
========================================================= */

function renderBrandSections(categories, products) {

    const container = document.getElementById("brandSections");

    if (!container) return;

    container.innerHTML = "";

    const clothingProducts = products.filter(product =>
        categories.some(category =>
            productMatchesCategory(product, category)
        )
    );

    const brandGroups = new Map();

    clothingProducts.forEach(product => {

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

        const slug = getSafeSlug(brand.name);

        container.appendChild(
            createProductSection({
                title: brand.name,
                id: `brand-${slug}`,
                sliderId: `brandSlider-${slug}`,
                dotsId: `brandDots-${slug}`,
                products: brand.products
            })
        );

    });

}


/* =========================================================
   CREATE PRODUCT SECTION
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

    const shopLink = document.createElement("a");
    shopLink.href = "#";
    shopLink.className = "shop-now-button";
    shopLink.textContent = "SHOP NOW";

    header.appendChild(heading);
    header.appendChild(shopLink);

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

    section.appendChild(header);
    section.appendChild(wrapper);
    section.appendChild(dots);

    return section;

}


/* =========================================================
   CATEGORY MATCHING
========================================================= */

function productMatchesCategory(product, category) {

    const productCategory = product.category;

    if (!productCategory) return false;

    const productCategoryId =
        typeof productCategory === "object"
            ? String(productCategory._id || "")
            : String(productCategory);

    const categoryId = String(category._id || "");

    if (productCategoryId && categoryId &&
        productCategoryId === categoryId) {
        return true;
    }

    const productCategoryName =
        typeof productCategory === "object"
            ? productCategory.name
            : "";

    return typeof productCategoryName === "string" &&
        productCategoryName.toLowerCase() ===
        String(category.name).toLowerCase();

}


/* =========================================================
   BRAND NAME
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
   SAFE SLUG
========================================================= */

function getSafeSlug(value) {

    return String(value)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

}


/* =========================================================
   CREATE PRODUCT CARD
========================================================= */

function createProductCard(product) {

    const article = document.createElement("article");

    article.className = "product-card";

    article.dataset.productId = String(product._id || "");
    article.dataset.brand = getBrandName(product.brand);
    article.dataset.name = product.name || "";

    const imageLink = document.createElement("a");

    imageLink.href = "#";
    imageLink.className = "product-image-link";

    const image = document.createElement("img");

    image.src = getProductImage(product) || "images/product-1.jpeg";
    image.alt = product.name || "HIPSTER product";

    image.onerror = function () {
        this.onerror = null;
        this.src = "images/product-1.jpeg";
    };

    imageLink.appendChild(image);

    const productInfo = document.createElement("div");
    productInfo.className = "product-info";

    const productName = document.createElement("h3");
    productName.textContent = product.name || "Unnamed product";

    const productPrice = document.createElement("p");
    productPrice.className = "product-price";

    const price = Number(product.price);

    productPrice.textContent = Number.isFinite(price)
        ? `$${price.toFixed(2)}`
        : "$0.00";

    productInfo.appendChild(productName);
    productInfo.appendChild(productPrice);

    article.appendChild(imageLink);
    article.appendChild(productInfo);

    return article;

}


/* =========================================================
   GET PRODUCT IMAGE
========================================================= */

function getProductImage(product) {

    if (Array.isArray(product.images) && product.images.length) {

        const firstImage = product.images[0];

        if (typeof firstImage === "string") {
            return firstImage;
        }

        if (firstImage && typeof firstImage.url === "string") {
            return firstImage.url;
        }

    }

    if (typeof product.image === "string" && product.image.trim()) {
        return product.image;
    }

    if (typeof product.imageUrl === "string" && product.imageUrl.trim()) {
        return product.imageUrl;
    }

    return null;

}


/* =========================================================
   DYNAMIC SLIDER DOTS
========================================================= */

function initializeDynamicSliderDots() {

    const sections = document.querySelectorAll(
        "#clothingSections .product-section, " +
        "#brandSections .product-section"
    );

    sections.forEach(section => {

        const slider = section.querySelector(".product-slider");
        const dotsContainer = section.querySelector(".slider-dots");

        if (!slider || !dotsContainer) return;

        const dots = dotsContainer.querySelectorAll(".slider-dot");

        if (!dots.length) return;

        slider.addEventListener("scroll", () => {

            const maxScroll = slider.scrollWidth - slider.clientWidth;

            if (maxScroll <= 0) return;

            const percentage = slider.scrollLeft / maxScroll;

            const activeIndex = Math.min(
                dots.length - 1,
                Math.round(percentage * (dots.length - 1))
            );

            dots.forEach((dot, index) => {
                dot.classList.toggle("active", index === activeIndex);
            });

        });

        dots.forEach((dot, index) => {

            dot.addEventListener("click", () => {

                const maxScroll = slider.scrollWidth - slider.clientWidth;

                slider.scrollTo({
                    left: maxScroll * (index / (dots.length - 1)),
                    behavior: "smooth"
                });

            });

        });

    });

}


/* =========================================================
   CATEGORY + BRAND FILTER
========================================================= */

function initializeStorefrontSectionFilter() {

    const clothingContainer = document.getElementById("clothingSections");
    const brandContainer = document.getElementById("brandSections");

    if (!clothingContainer || !brandContainer) return;

    function hideAllSections() {

        document.querySelectorAll(
            "#clothingSections .product-section, " +
            "#brandSections .product-section"
        ).forEach(section => {
            section.style.display = "none";
        });

    }

    // Initial view: show all clothing, hide all brand sections

    clothingContainer.querySelectorAll(".product-section")
        .forEach(section => section.style.display = "");

    brandContainer.querySelectorAll(".product-section")
        .forEach(section => section.style.display = "none");

    // Prevent duplicate event listeners

    if (document.body.dataset.storefrontFilterReady === "true") return;

    document.body.dataset.storefrontFilterReady = "true";

    document.addEventListener("click", function (event) {

        const link = event.target.closest("a");

        if (!link) return;

        const href = link.getAttribute("href");

        if (!href || !href.startsWith("#")) return;

        if (href === "#clothing") {

            event.preventDefault();
            hideAllSections();

            clothingContainer.querySelectorAll(".product-section")
                .forEach(section => section.style.display = "");

            clothingContainer.scrollIntoView({
                behavior: "smooth"
            });

            return;
        }

        if (href === "#brands") {

            event.preventDefault();
            hideAllSections();

            brandContainer.querySelectorAll(".product-section")
                .forEach(section => section.style.display = "");

            brandContainer.scrollIntoView({
                behavior: "smooth"
            });

            return;
        }

        const target = document.getElementById(
            decodeURIComponent(href.slice(1))
        );

        if (!target || !target.classList.contains("product-section")) {
            return;
        }

        if (!target.closest("#clothingSections") &&
            !target.closest("#brandSections")) {
            return;
        }

        event.preventDefault();

        hideAllSections();

        target.style.display = "";

        target.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });

}


/* =========================================================
   HIPSTER PRODUCT QUICK VIEW
   ADMIN DATA COMPATIBLE
========================================================= */

document.addEventListener("hipsterStorefrontReady", () => {
    initializeProductQuickView();
});


function initializeProductQuickView() {

    if (document.getElementById("hipsterQuickView")) return;

    const modal = document.createElement("div");

    modal.id = "hipsterQuickView";

    modal.innerHTML = `
        <div class="quick-view-backdrop"></div>

        <div class="quick-view-modal">

            <button class="quick-view-close" aria-label="Close">
                &times;
            </button>

            <div class="quick-view-content">

                <div class="quick-view-gallery">

                    <div class="quick-view-main-image">
                        <img id="quickViewMainImage" src="" alt="">
                    </div>

                    <div
                        class="quick-view-thumbnails"
                        id="quickViewThumbnails">
                    </div>

                </div>

                <div class="quick-view-details">

                    <p class="quick-view-brand" id="quickViewBrand"></p>

                    <h2 id="quickViewName"></h2>

                    <p class="quick-view-price" id="quickViewPrice"></p>

                    <div class="quick-view-size">

                        <h4>Select Size</h4>

                        <div
                            class="quick-view-size-options"
                            id="quickViewSizes">
                        </div>

                    </div>

                    <div class="quick-view-color">

                        <h4>Select Color</h4>

                        <div
                            class="quick-view-color-options"
                            id="quickViewColors">
                        </div>

                    </div>

                    <div class="quick-view-quantity">

                        <h4>Quantity</h4>

                        <div>

                            <button id="quickViewMinus">−</button>

                            <span id="quickViewQuantity">1</span>

                            <button id="quickViewPlus">+</button>

                        </div>

                    </div>

                    <button class="quick-view-add">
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


    /* =====================================================
       OPEN PRODUCT - SCROLL JUMP FIX
    ===================================================== */

    document.addEventListener("click", function(event) {

        const card = event.target.closest(".product-card");

        if (!card) return;

        // IMPORTANT: Prevent href="#" from jumping to page top
        event.preventDefault();

        const productId = card.dataset.productId;

        const products =
            window.HIPSTER_STOREFRONT_DATA?.products || [];

        const product = products.find(item =>
            String(item._id || "") === String(productId)
        );

        if (!product) return;

        openProductQuickView(product);

    });


    /* =====================================================
       CLOSE MODAL
    ===================================================== */

    modal.querySelector(".quick-view-close")
        .addEventListener("click", closeProductQuickView);

    modal.querySelector(".quick-view-backdrop")
        .addEventListener("click", closeProductQuickView);

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeProductQuickView();
        }

    });


    /* =====================================================
       QUANTITY
    ===================================================== */

    document.getElementById("quickViewMinus")
        .addEventListener("click", () => {

            quantity = Math.max(1, quantity - 1);

            document.getElementById("quickViewQuantity")
                .textContent = quantity;

        });


    document.getElementById("quickViewPlus")
        .addEventListener("click", () => {

            quantity++;

            document.getElementById("quickViewQuantity")
                .textContent = quantity;

        });


    /* =====================================================
       OPEN QUICK VIEW
    ===================================================== */

    window.openProductQuickView = function(product) {

        currentProduct = product;

        quantity = 1;

        selectedSize = "";
        selectedColor = "";

        document.getElementById("quickViewQuantity")
            .textContent = "1";

        document.getElementById("quickViewName")
            .textContent = product.name || "";

        document.getElementById("quickViewBrand")
            .textContent = getBrandName(product.brand);

        document.getElementById("quickViewPrice")
            .textContent = "$" +
            Number(product.price || 0).toFixed(2);


        /* ================================================
           PRODUCT IMAGES
        ================================================ */

        const images = Array.isArray(product.images)
            ? product.images.map(image =>
                typeof image === "string"
                    ? image
                    : image?.url
            ).filter(Boolean)
            : [];

        const mainImage =
            document.getElementById("quickViewMainImage");

        mainImage.src =
            images[0] ||
            getProductImage(product) ||
            "images/product-1.jpeg";

        mainImage.alt = product.name || "HIPSTER product";

        const thumbnails =
            document.getElementById("quickViewThumbnails");

        thumbnails.innerHTML = "";

        images.forEach((src, index) => {

            const img = document.createElement("img");

            img.src = src;
            img.alt = product.name || "Product image";

            img.addEventListener("click", () => {
                mainImage.src = src;
            });

            thumbnails.appendChild(img);

        });


        /* ================================================
           ADMIN PRODUCT SIZES
        ================================================ */

        const sizesContainer =
            document.getElementById("quickViewSizes");

        sizesContainer.innerHTML = "";

        const sizes = Array.isArray(product.sizes)
            ? product.sizes
            : [];

        if (sizes.length) {

            sizes.forEach(size => {

                const button = document.createElement("button");

                button.type = "button";
                button.textContent = size;

                button.addEventListener("click", () => {

                    sizesContainer
                        .querySelectorAll("button")
                        .forEach(item =>
                            item.classList.remove("selected")
                        );

                    button.classList.add("selected");

                    selectedSize = size;

                });

                sizesContainer.appendChild(button);

            });

        } else {

            sizesContainer.textContent = "No sizes available";

        }


        /* ================================================
           ADMIN PRODUCT COLORS
        ================================================ */

        const colorsContainer =
            document.getElementById("quickViewColors");

        colorsContainer.innerHTML = "";

        const colors = Array.isArray(product.colors)
            ? product.colors
            : [];

        if (colors.length) {

            colors.forEach(color => {

                const colorButton =
                    document.createElement("button");

                colorButton.type = "button";

                colorButton.className = "quick-view-color-swatch";

                colorButton.style.backgroundColor =
                    color.hex || "#cccccc";

                colorButton.title = color.name || "";

                colorButton.setAttribute(
                    "aria-label",
                    color.name || "Product color"
                );

                colorButton.addEventListener("click", () => {

                    colorsContainer
                        .querySelectorAll("button")
                        .forEach(item =>
                            item.classList.remove("selected")
                        );

                    colorButton.classList.add("selected");

                    selectedColor = color.name || "";

                });

                colorsContainer.appendChild(colorButton);

            });

        } else {

            colorsContainer.textContent = "No colors available";

        }


        /* ================================================
           SHOW MODAL
        ================================================ */

        modal.classList.add("active");

        document.body.classList.add("quick-view-open");

    };

}


/* =========================================================
   CLOSE QUICK VIEW
========================================================= */

function closeProductQuickView() {

    document.getElementById("hipsterQuickView")
        ?.classList.remove("active");

    document.body.classList.remove("quick-view-open");

}
