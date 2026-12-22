
/* =========================================================
   HIPSTER
   DYNAMIC CLOTHING CATEGORY MENU
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    // Wait for storefront data
    document.addEventListener(
        "hipsterStorefrontReady",
        loadClothingCategories
    );

    // Support if data is already loaded
    if (window.HIPSTER_STOREFRONT_DATA) {
        loadClothingCategories();
    }

});


/* =========================================================
   LOAD CATEGORY MENU
========================================================= */

function loadClothingCategories() {

    const links =
        document.getElementById("clothingCategoryLinks");

    if (!links) {
        console.error("Clothing category menu not found!");
        return;
    }

    const data = window.HIPSTER_STOREFRONT_DATA;

    if (!data || !Array.isArray(data.categories)) {
        return;
    }

    links.innerHTML = "";

    // View All Clothing
    const viewAll = document.createElement("a");

    viewAll.href = "#clothing";
    viewAll.textContent = "View All Clothing";
    viewAll.className = "strong";

    links.appendChild(viewAll);


    // Category links
    data.categories.forEach(function (category) {

        if (!category || !category.name) return;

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

        links.appendChild(link);

    });

    console.log("Clothing menu updated!");

}
