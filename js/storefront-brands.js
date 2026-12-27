/* =========================================================
   HIPSTER - ROUTE BASED DYNAMIC BRAND MENU
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    document.addEventListener(
        "hipsterStorefrontReady",
        loadStorefrontBrands
    );

    if (window.HIPSTER_STOREFRONT_DATA) {
        loadStorefrontBrands();
    }

});

function loadStorefrontBrands() {

    const brandLinks = document.getElementById("brandLinks");
    const data = window.HIPSTER_STOREFRONT_DATA;

    if (!brandLinks || !data) return;

    const products = Array.isArray(data.products) ? data.products : [];
    const categories = Array.isArray(data.categories) ? data.categories : [];

    const routes = ["Clothing", "Shoes", "Accessories"];

    brandLinks.innerHTML = "";

    const viewAll = document.createElement("a");
    viewAll.href = "#brands";
    viewAll.textContent = "View All Brands";
    viewAll.className = "strong";
    brandLinks.appendChild(viewAll);

    const routeButtons = document.createElement("div");
    routeButtons.className = "brand-route-buttons";

    const brandLists = document.createElement("div");
    brandLists.className = "brand-route-lists";

    routes.forEach((route, index) => {

        const routeSlug = route.toLowerCase();

        const button = document.createElement("button");
        button.type = "button";
        button.className = "brand-route-button";
        button.dataset.brandRoute = route;
        button.textContent = route;

        if (index === 0) button.classList.add("active");

        routeButtons.appendChild(button);

        const list = document.createElement("div");
        list.className = "brand-route-list";
        list.dataset.brandList = route;
        list.hidden = index !== 0;

        const groups = new Map();

        products
            .filter(product =>
                typeof productBelongsToRoot === "function" &&
                productBelongsToRoot(product, categories, route)
            )
            .forEach(product => {

                const brand = typeof getBrandName === "function"
                    ? getBrandName(product.brand)
                    : (
                        typeof product.brand === "string"
                            ? product.brand.trim()
                            : String(product.brand?.name || "").trim()
                    );

                if (!brand) return;

                const key = brand.toLowerCase();

                if (!groups.has(key)) groups.set(key, brand);

            });

        const sortedBrands = [...groups.values()]
            .sort((a, b) => a.localeCompare(b));

        if (!sortedBrands.length) {

            const empty = document.createElement("p");
            empty.className = "brand-route-empty";
            empty.textContent = "No brands available yet.";
            list.appendChild(empty);

        } else {

            sortedBrands.forEach(brand => {

                const slug = String(brand)
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, "");

                const link = document.createElement("a");
                link.href = "#brand-" + routeSlug + "-" + slug;
                link.textContent = brand;

                list.appendChild(link);

            });

        }

        brandLists.appendChild(list);

    });

    brandLinks.appendChild(routeButtons);
    brandLinks.appendChild(brandLists);

    brandLinks.onclick = function (event) {

        const button = event.target.closest("[data-brand-route]");
        if (!button) return;

        const selectedRoute = button.dataset.brandRoute;

        routeButtons.querySelectorAll(".brand-route-button")
            .forEach(item => {
                item.classList.toggle("active", item === button);
            });

        brandLists.querySelectorAll(".brand-route-list")
            .forEach(list => {
                list.hidden = list.dataset.brandList !== selectedRoute;
            });

    };

    console.log("HIPSTER Brand Routes Updated!");

}