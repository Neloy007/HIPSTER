/* =========================================================
   HIPSTER
   DYNAMIC ROOT CATEGORY MEGA MENUS
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    document.addEventListener(
        "hipsterStorefrontReady",
        loadDesktopCategoryMenus
    );

    if (window.HIPSTER_STOREFRONT_DATA) {
        loadDesktopCategoryMenus();
    }

});


function loadDesktopCategoryMenus() {

    const data = window.HIPSTER_STOREFRONT_DATA;

    if (!data || !Array.isArray(data.categories)) {
        return;
    }

    const menus = [
        {
            root: "clothing",
            containerId: "clothingCategoryLinks",
            label: "View All Clothing",
            href: "#clothing"
        },
        {
            root: "shoes",
            containerId: "shoesCategoryLinks",
            label: "View All Shoes",
            href: "#shoes"
        },
        {
            root: "accessories",
            containerId: "accessoriesCategoryLinks",
            label: "View All Accessories",
            href: "#accessories"
        }
    ];

    menus.forEach(function (menu) {

        const container =
            document.getElementById(menu.containerId);

        if (!container) return;

        container.innerHTML = "";

        const viewAll = document.createElement("a");

        viewAll.href = menu.href;
        viewAll.textContent = menu.label;
        viewAll.className = "strong";

        container.appendChild(viewAll);

        data.categories.forEach(function (category) {

            if (!category || !category.name) return;

            const rootValue =
                category.rootCategory &&
                typeof category.rootCategory === "object"
                    ? category.rootCategory.name
                    : category.rootCategory;

            const hasParent =
                category.parentCategory !== null &&
                category.parentCategory !== undefined &&
                category.parentCategory !== "";

            if (
                String(rootValue || "").trim().toLowerCase() !== menu.root ||
                hasParent
            ) {
                return;
            }

            const slug = String(
                category.slug || category.name
            )
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "");

            const link = document.createElement("a");

            link.href = "#category-" + slug;
            link.textContent = category.name;

            container.appendChild(link);

        });

    });

    console.log("Desktop category mega menus updated!");

}
