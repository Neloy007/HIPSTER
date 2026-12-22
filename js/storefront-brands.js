
/* =========================================================
   HIPSTER
   DYNAMIC BRAND MENU
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    // Wait for storefront data
    document.addEventListener(
        "hipsterStorefrontReady",
        loadStorefrontBrands
    );

    // Support if data is already loaded
    if (window.HIPSTER_STOREFRONT_DATA) {
        loadStorefrontBrands();
    }

});


/* =========================================================
   LOAD BRAND MENU
========================================================= */

function loadStorefrontBrands() {

    const brandLinks =
        document.getElementById("brandLinks");

    if (!brandLinks) {
        console.error("Brand menu not found!");
        return;
    }

    const data = window.HIPSTER_STOREFRONT_DATA;

    if (!data || !Array.isArray(data.products)) {
        return;
    }

    const brands = new Map();

    data.products.forEach(function (product) {

        if (!product || !product.brand) return;

        const brand = String(product.brand).trim();

        if (!brand) return;

        const key = brand.toLowerCase();

        if (!brands.has(key)) {
            brands.set(key, brand);
        }

    });

    // Clear old links
    brandLinks.innerHTML = "";

    // View All Brands
    const viewAll = document.createElement("a");

    viewAll.href = "#brands";
    viewAll.textContent = "View All Brands";
    viewAll.className = "strong";

    brandLinks.appendChild(viewAll);


    // Add brand links
    Array.from(brands.values())
        .sort((a, b) => a.localeCompare(b))
        .forEach(function (brand) {

            const slug = brand
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "");

            const link = document.createElement("a");

            link.href = "#brand-" + slug;
            link.textContent = brand;

            brandLinks.appendChild(link);

        });

    console.log("Brand menu updated!");

}
