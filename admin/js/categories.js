/* =========================================================
   HIPSTER ADMIN
   CATEGORY MANAGEMENT
========================================================= */

const API_BASE_URL =
    "https://hipster-iota.vercel.app/api/categories";


/* =========================================================
   DOM ELEMENTS
========================================================= */

const categoriesTableBody =
    document.getElementById(
        "categoryTableBody"
    );

const categorySearchInput =
    document.getElementById(
        "categorySearch"
    );

const addCategoryButton =
    document.getElementById(
        "addCategoryButton"
    );

const emptyAddCategoryButton =
    document.getElementById(
        "emptyAddCategoryButton"
    );

const categoryModal =
    document.getElementById(
        "categoryModal"
    );

const categoryModalTitle =
    document.getElementById(
        "categoryModalTitle"
    );

const categoryModalDescription =
    document.getElementById(
        "categoryModalDescription"
    );

const closeCategoryModalButton =
    document.getElementById(
        "closeCategoryModal"
    );

const cancelCategoryButton =
    document.getElementById(
        "cancelCategoryButton"
    );

const categoryForm =
    document.getElementById(
        "categoryForm"
    );

const categoryIdInput =
    document.getElementById(
        "categoryId"
    );

const rootCategoryInput =
    document.getElementById(
        "rootCategory"
    );

const categoryLevelInput =
    document.getElementById(
        "categoryLevel"
    );

const categoryLevelGroup =
    document.getElementById(
        "categoryLevelGroup"
    );

const parentCategoryGroup =
    document.getElementById(
        "parentCategoryGroup"
    );

const parentCategoryInput =
    document.getElementById(
        "parentCategory"
    );

const categoryNameInput =
    document.getElementById(
        "categoryName"
    );
    const categoryNameGroup =
    document.getElementById(
        "categoryNameGroup"
    );
    const categoryNameLabel =
    document.getElementById(
        "categoryNameLabel"
    );

const categoryDescriptionInput =
    document.getElementById(
        "categoryDescription"
    );

const categoryStatusGroup =
    document.getElementById(
        "categoryStatusGroup"
    );

const categoryStatusInput =
    document.getElementById(
        "categoryStatus"
    );

const categoryFormError =
    document.getElementById(
        "categoryFormError"
    );

const saveCategoryButton =
    document.getElementById(
        "saveCategoryButton"
    );

const saveCategoryButtonText =
    document.getElementById(
        "saveCategoryButtonText"
    );

const deleteModal =
    document.getElementById(
        "deleteModal"
    );

const cancelDeleteButton =
    document.getElementById(
        "cancelDeleteButton"
    );

const confirmDeleteButton =
    document.getElementById(
        "confirmDeleteButton"
    );

const totalCategoriesElement =
    document.getElementById(
        "totalCategories"
    );

const activeCategoriesElement =
    document.getElementById(
        "activeCategories"
    );

const inactiveCategoriesElement =
    document.getElementById(
        "inactiveCategories"
    );

const emptyState =
    document.getElementById(
        "emptyCategoryState"
    );

const tableWrapper =
    document.querySelector(
        ".category-table-wrapper"
    );


/* =========================================================
   STATE
========================================================= */

let categories = [];

// Stores the IDs of main categories currently expanded.
let expandedCategoryIds = new Set();

/* =========================================================
   CATEGORY HIERARCHY HELPERS
========================================================= */

const getParentCategoryId = (category) => {

    if (!category || !category.parentCategory) {
        return null;
    }

    return typeof category.parentCategory === "object"
        ? category.parentCategory._id
        : category.parentCategory;
};


const getMainCategories = (rootCategory) => {

    return categories.filter((category) => {

        return (
            category.isActive &&
            !getParentCategoryId(category) &&
            category.rootCategory === rootCategory
        );
    });
};


const populateParentCategoryOptions = (
    rootCategory,
    selectedParentId = ""
) => {

    if (!parentCategoryInput) {
        return;
    }

    parentCategoryInput.innerHTML = `
        <option value="">
            Select parent category
        </option>
    `;

    const mainCategories = categories.filter((category) => {

        return (
            category.isActive &&
            !getParentCategoryId(category) &&
            String(category.rootCategory || "").trim() ===
                String(rootCategory || "").trim()
        );
    });

    if (mainCategories.length === 0) {

        const option = document.createElement("option");

        option.value = "";
        option.textContent =
            "No main categories available. Create one first.";

        parentCategoryInput.appendChild(option);
        parentCategoryInput.disabled = true;

        return;
    }

    mainCategories.forEach((category) => {

        const option = document.createElement("option");

        option.value = category._id;
        option.textContent = category.name;

        if (String(category._id) === String(selectedParentId)) {
            option.selected = true;
        }

        parentCategoryInput.appendChild(option);
    });

    parentCategoryInput.disabled = false;
};

/* =========================================================
   UPDATE FORM FIELDS
========================================================= */

const updateCategoryLevelFields = (
    selectedParentId = ""
) => {

    const categoryLevel =
        categoryLevelInput?.value || "main";

    const isMainCategory =
        categoryLevel === "main";

    const isSubcategory =
        categoryLevel === "subcategory";

    const hasRootCategory =
        Boolean(rootCategoryInput?.value);


    // Show category type after selecting a root category.

    if (categoryLevelGroup) {
        categoryLevelGroup.hidden = !hasRootCategory;
    }


    // Category name is required for both types.

    if (categoryNameGroup) {
        categoryNameGroup.hidden =
            !isMainCategory && !isSubcategory;
    }

    if (categoryNameInput) {

        categoryNameInput.required =
            isMainCategory || isSubcategory;

        categoryNameInput.placeholder =
            isSubcategory
                ? "e.g. Oversized, Regular Fit, Polo"
                : "e.g. T-Shirts, Shirts, Jeans";
    }


    // Update category name label.

    if (categoryNameLabel) {

        categoryNameLabel.textContent =
            isSubcategory
                ? "Subcategory Name"
                : "Main Category Name";
    }


    // Show parent selection only for subcategories.

    if (parentCategoryGroup) {
        parentCategoryGroup.hidden = !isSubcategory;
    }

    if (parentCategoryInput) {

        parentCategoryInput.required =
            isSubcategory;
    }


    // Populate parent categories for subcategories.

    if (isSubcategory) {

        populateParentCategoryOptions(
            rootCategoryInput.value,
            selectedParentId
        );

    } else if (parentCategoryInput) {

        parentCategoryInput.value = "";
        parentCategoryInput.disabled = false;
    }
};


/* =========================================================
   HIERARCHY FORM EVENTS
========================================================= */

// When root category changes, reset the next selections.

rootCategoryInput?.addEventListener(
    "change",
    () => {

        categoryLevelInput.value = "main";

        categoryNameInput.value = "";

        parentCategoryInput.value = "";

        updateCategoryLevelFields();
    }
);


// When category type changes, reset dependent fields.

categoryLevelInput?.addEventListener(
    "change",
    () => {

        categoryNameInput.value = "";

        parentCategoryInput.value = "";

        updateCategoryLevelFields();
    }
);


let categoryToDelete = null;


/* =========================================================
   AUTHENTICATION
========================================================= */

const getAdminToken = () => {

    return localStorage.getItem(
        "hipsterAdminToken"
    );
};


/* =========================================================
   API HELPER
========================================================= */

const apiRequest = async (
    url,
    options = {}
) => {

    const token =
        getAdminToken();

    const headers = {
        "Content-Type":
            "application/json",

        ...(options.headers || {}),
    };


    /*
        Protected API requests require
        the admin JWT.
    */

    if (token) {

        headers.Authorization =
            `Bearer ${token}`;
    }


    const response =
        await fetch(
            url,
            {
                ...options,
                headers,
            }
        );


    let data = null;


    try {

        data =
            await response.json();

    } catch (error) {

        data = null;
    }


    if (!response.ok) {

        throw new Error(
            data?.message ||
            `Request failed with status ${response.status}`
        );
    }


    return data;
};


/* =========================================================
   LOAD CATEGORIES
========================================================= */

const loadCategories = async () => {

    try {

        showLoadingState();


        const response =
            await apiRequest(
                API_BASE_URL
            );


        categories =
            response?.data?.categories ||
            [];
            // Expand all main categories that have subcategories by default.
expandedCategoryIds = new Set(
    categories
        .filter((category) => {
            return (
                !getParentCategoryId(category) &&
                categories.some((item) => {
                    return (
                        getParentCategoryId(item) === category._id
                    );
                })
            );
        })
        .map((category) => category._id)
);


        renderCategories(
            categories
        );


        updateCategorySummary(
            categories
        );

    } catch (error) {

        console.error(
            "Failed to load categories:",
            error
        );


        showTableError(
            error.message ||
            "Failed to load categories."
        );
    }
};


const isPermanentMainCategory = (category) => {
    if (!category || getParentCategoryId(category)) {
        return false;
    }

    const key = String(category.name || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

    return [
        "shirts",
        "tshirt",
        "pants",
        "shoes",
        "accessories"
    ].includes(key);
};


/* =========================================================
   RENDER CATEGORIES
========================================================= */

const renderCategories = (categoryList) => {

    if (!categoriesTableBody) {
        return;
    }

    categoriesTableBody.innerHTML = "";

    if (!categoryList || categoryList.length === 0) {
        showEmptyState();
        return;
    }

    hideEmptyState();

    // IDs of categories that should appear in the current view.
    const visibleIds = new Set(
        categoryList.map((category) => category._id)
    );

    // If a subcategory matches a search, also show its parent.
    categoryList.forEach((category) => {

        const parentId = getParentCategoryId(category);

        if (parentId) {
            visibleIds.add(parentId);
        }
    });

    // Only display categories without a parent as main rows.
    const mainCategories = categories.filter((category) => {

        return (
            !getParentCategoryId(category) &&
            visibleIds.has(category._id)
        );
    });

    mainCategories.forEach((category) => {

        // Find direct subcategories belonging to this main category.
        const subcategories = categories.filter((item) => {

            return (
                getParentCategoryId(item) === category._id &&
                visibleIds.has(item._id)
            );
        });

        const isExpanded =
            expandedCategoryIds.has(category._id);

        // Render main category row.
        const mainRow = createCategoryRow(
            category,
            {
                isSubcategory: false,
                hasChildren: subcategories.length > 0,
                isExpanded,
            }
        );

        categoriesTableBody.appendChild(mainRow);

        // Render child rows only when expanded.
        if (isExpanded) {

            subcategories.forEach((subcategory) => {

                const childRow = createCategoryRow(
                    subcategory,
                    {
                        isSubcategory: true,
                        hasChildren: false,
                        isExpanded: false,
                    }
                );

                categoriesTableBody.appendChild(childRow);
            });
        }
    });
};


/* =========================================================
   CREATE CATEGORY TABLE ROW
========================================================= */

const createCategoryRow = (
    category,
    {
        isSubcategory = false,
        hasChildren = false,
        isExpanded = false,
    } = {}
) => {

    const row = document.createElement("tr");

    row.className = isSubcategory
        ? "category-row category-row--subcategory"
        : "category-row category-row--main";


    const parentId = getParentCategoryId(category);

    const parentCategory = parentId
        ? categories.find((item) => item._id === parentId)
        : null;


    const hierarchyLabel = isSubcategory
        ? `${escapeHtml(category.rootCategory || "Root not assigned")} → ${escapeHtml(parentCategory?.name || "Unknown")}`
        : `${escapeHtml(category.rootCategory || "Root not assigned")} → Main Category`;


    const categoryName = escapeHtml(category.name);

    const categoryId = escapeHtml(category._id);

    const categorySlug = escapeHtml(category.slug);

    const categoryDescription = category.description
        ? escapeHtml(category.description)
        : "No description";

    const permanentCategory =
        !isSubcategory && isPermanentMainCategory(category);


    const expandControl = hasChildren
        ? `
            <button
                type="button"
                class="category-expand-button"
                data-action="toggle-children"
                data-id="${categoryId}"
                aria-expanded="${isExpanded}"
                aria-label="${isExpanded ? "Collapse" : "Expand"} subcategories of ${categoryName}"
                title="${isExpanded ? "Collapse subcategories" : "Expand subcategories"}"
            >
                ${isExpanded ? "−" : "+"}
            </button>
        `
        : `
            <span class="category-expand-spacer"></span>
        `;

    const addSubcategoryControl = !isSubcategory
    ? `
        <button
            type="button"
            class="category-add-subcategory-button"
            data-action="add-subcategory"
            data-id="${categoryId}"
            aria-label="Add subcategory under ${categoryName}"
            title="Add subcategory"
        >
            +
        </button>
    `
    : "";


    row.innerHTML = `

        <td>

            <div class="category-name ${isSubcategory ? "subcategory-name" : ""}">

                ${expandControl}

                ${addSubcategoryControl}

                <span class="category-avatar">
                    ${escapeHtml(getCategoryInitial(category.name))}
                </span>

                <div>

                    <strong>
                        ${categoryName}
                    </strong>

                    <small>
                        ${hierarchyLabel}
                    </small>

                </div>

            </div>

        </td>


        <td>

            <code>
                ${categorySlug}
            </code>

        </td>


        <td>

            <span class="category-description">
                ${categoryDescription}
            </span>

        </td>


        <td>

            <span class="status-badge ${category.isActive ? "active" : "inactive"}">

                ${category.isActive ? "Active" : "Inactive"}

            </span>

        </td>


        <td>

            <span class="created-date">
                ${formatDate(category.createdAt)}
            </span>

        </td>


        <td>

            <div class="category-actions">

                <button
                    type="button"
                    class="table-action edit"
                    data-action="edit"
                    data-id="${categoryId}"
                >
                    Edit
                </button>


                <button
                    type="button"
                    class="table-action status"
                    data-action="status"
                    data-id="${categoryId}"
                    ${permanentCategory ? "disabled title=\"Permanent homepage category cannot be deactivated\"" : ""}
                >
                    ${permanentCategory ? "Protected" : (category.isActive ? "Deactivate" : "Activate")}
                </button>


                <button
                    type="button"
                    class="table-action delete"
                    data-action="delete"
                    data-id="${categoryId}"
                    ${permanentCategory ? "disabled title=\"Permanent homepage category cannot be deleted\"" : ""}
                >
                    ${permanentCategory ? "Protected" : "Delete"}
                </button>

            </div>

        </td>

    `;

    return row;
};


/* =========================================================
   SUMMARY
========================================================= */

const updateCategorySummary = (
    categoryList
) => {

    const total =
        categoryList.length;


    const active =
        categoryList.filter(
            (category) =>
                category.isActive
        ).length;


    const inactive =
        categoryList.filter(
            (category) =>
                !category.isActive
        ).length;


    if (totalCategoriesElement) {

        totalCategoriesElement.textContent =
            total;
    }


    if (activeCategoriesElement) {

        activeCategoriesElement.textContent =
            active;
    }


    if (inactiveCategoriesElement) {

        inactiveCategoriesElement.textContent =
            inactive;
    }
};


/* =========================================================
   SEARCH
========================================================= */

const searchCategories = () => {

    const searchTerm =
        categorySearchInput?.value
            .trim()
            .toLowerCase() || "";


    if (!searchTerm) {

        renderCategories(
            categories
        );

        return;
    }


    const filteredCategories =
        categories.filter(
            (category) => {

                return (

                    category.name
                        ?.toLowerCase()
                        .includes(
                            searchTerm
                        )

                    ||

                    category.slug
                        ?.toLowerCase()
                        .includes(
                            searchTerm
                        )

                    ||

                    category.description
                        ?.toLowerCase()
                        .includes(
                            searchTerm
                        )
                );
            }
        );


    renderCategories(
        filteredCategories
    );
};


/* =========================================================
   OPEN ADD CATEGORY MODAL
========================================================= */

const openAddCategoryModal = () => {

    if (!categoryModal) {
        return;
    }

    categoryModalTitle.textContent =
        "Add Main Category";

    if (categoryModalDescription) {

        categoryModalDescription.textContent =
            "Create a new main category for your store.";
    }

    categoryIdInput.value = "";

    rootCategoryInput.value = "";

    categoryLevelInput.value = "main";

    categoryNameInput.value = "";

    categoryDescriptionInput.value = "";

    parentCategoryInput.value = "";

    parentCategoryInput.disabled = false;

    rootCategoryInput.disabled = false;


    updateCategoryLevelFields();


    if (categoryStatusGroup) {
        categoryStatusGroup.hidden = true;
    }

    clearFormError();


    if (saveCategoryButtonText) {

        saveCategoryButtonText.textContent =
            "Create Main Category";
    }

    if (saveCategoryButton) {
        saveCategoryButton.disabled = false;
    }


    categoryModal.hidden = false;

    categoryModal.classList.add("is-open");

    document.body.classList.add("modal-open");


    setTimeout(
        () => {
            rootCategoryInput?.focus();
        },
        100
    );
};

/* =========================================================
   OPEN ADD SUBCATEGORY MODAL
========================================================= */

const openAddSubcategoryModal = (categoryId) => {

    const parentCategory = categories.find(
        (category) => category._id === categoryId
    );

    if (!parentCategory) {

        console.error(
            "Parent category not found:",
            categoryId
        );

        return;
    }

    if (!parentCategory.isActive) {

        showErrorMessage(
            "Activate this main category before adding subcategories."
        );

        return;
    }


    categoryModalTitle.textContent =
        "Add Subcategory";

    if (categoryModalDescription) {

        categoryModalDescription.textContent =
            `Create a subcategory under ${parentCategory.name}.`;
    }


    categoryIdInput.value = "";

    rootCategoryInput.value =
        parentCategory.rootCategory || "";

    categoryLevelInput.value = "subcategory";

    categoryNameInput.value = "";

    categoryDescriptionInput.value = "";


    rootCategoryInput.disabled = true;

    parentCategoryInput.disabled = false;


    updateCategoryLevelFields(
        parentCategory._id
    );


    parentCategoryInput.value =
        parentCategory._id;

    parentCategoryInput.disabled = true;


    if (categoryStatusGroup) {
        categoryStatusGroup.hidden = true;
    }

    clearFormError();


    if (saveCategoryButtonText) {

        saveCategoryButtonText.textContent =
            "Create Subcategory";
    }

    if (saveCategoryButton) {
        saveCategoryButton.disabled = false;
    }


    categoryModal.hidden = false;

    categoryModal.classList.add("is-open");

    document.body.classList.add("modal-open");


    setTimeout(
        () => {
            categoryNameInput?.focus();
        },
        100
    );
};


/* =========================================================
   OPEN EDIT CATEGORY MODAL
========================================================= */

const openEditCategoryModal = (
    categoryId
) => {

    const category =
        categories.find(
            (item) =>
                item._id === categoryId
        );

    if (!category) {

        console.error(
            "Category not found:",
            categoryId
        );

        return;
    }


    categoryModalTitle.textContent =
        "Edit Category";

    if (categoryModalDescription) {

        categoryModalDescription.textContent =
            "Update your store category.";
    }


    categoryIdInput.value =
        category._id;

    rootCategoryInput.value =
    category.rootCategory ||
    (
        category.name.trim().toLowerCase() === "t-shirt"
            ? "Clothing"
            : ""
    );

    categoryNameInput.value =
        category.name || "";

    categoryDescriptionInput.value =
        category.description || "";


    const existingParentId =
        getParentCategoryId(category);


    categoryLevelInput.value =
        existingParentId
            ? "subcategory"
            : "main";


    updateCategoryLevelFields(
        existingParentId || ""
    );


    if (categoryStatusGroup) {
        categoryStatusGroup.hidden = false;
    }

    if (categoryStatusInput) {

        categoryStatusInput.value =
            category.isActive
                ? "true"
                : "false";
    }


    clearFormError();


    if (saveCategoryButtonText) {

        saveCategoryButtonText.textContent =
            "Save Changes";
    }

    if (saveCategoryButton) {
        saveCategoryButton.disabled = false;
    }


    categoryModal.hidden = false;

    categoryModal.classList.add("is-open");

    document.body.classList.add("modal-open");


    setTimeout(
        () => {
            categoryNameInput?.focus();
        },
        100
    );
};


/* =========================================================
   CLOSE CATEGORY MODAL
========================================================= */

const closeCategoryModal = () => {

    if (!categoryModal) {
        return;
    }


    categoryModal.classList.remove(
        "is-open"
    );


    categoryModal.hidden =
        true;


    document.body.classList.remove(
        "modal-open"
    );
};


/* =========================================================
   SAVE CATEGORY
========================================================= */

const saveCategory = async (event) => {

    event.preventDefault();


    const name =
        categoryNameInput.value.trim();

    const description =
        categoryDescriptionInput.value.trim();

    const categoryId =
        categoryIdInput.value.trim();

    const rootCategory =
        rootCategoryInput.value;

    const categoryLevel =
        categoryLevelInput.value;

    const parentCategory =
        categoryLevel === "subcategory"
            ? parentCategoryInput.value
            : null;


    /* =====================================================
       VALIDATION
    ===================================================== */

    if (!rootCategory) {

        showFormError(
            "Please select a root category."
        );

        rootCategoryInput.focus();

        return;
    }


    if (
        categoryLevel !== "main" &&
        categoryLevel !== "subcategory"
    ) {

        showFormError(
            "Please select a category type."
        );

        categoryLevelInput.focus();

        return;
    }


    if (
        categoryLevel === "subcategory" &&
        !parentCategory
    ) {

        showFormError(
            "Please select an existing main category first."
        );

        parentCategoryInput.focus();

        return;
    }


    if (!name) {

        showFormError(
            "Category name is required."
        );

        categoryNameInput.focus();

        return;
    }


    if (name.length < 2) {

        showFormError(
            "Category name must be at least 2 characters long."
        );

        categoryNameInput.focus();

        return;
    }


    if (name.length > 50) {

        showFormError(
            "Category name cannot exceed 50 characters."
        );

        categoryNameInput.focus();

        return;
    }


    if (description.length > 300) {

        showFormError(
            "Category description cannot exceed 300 characters."
        );

        categoryDescriptionInput.focus();

        return;
    }


    /* =====================================================
       AUTH CHECK
    ===================================================== */

    const token =
        getAdminToken();

    if (!token) {

        showFormError(
            "You are not logged in as an administrator. Please log in again."
        );

        return;
    }


    clearFormError();

    setSaveButtonLoading(true);


    try {

        /* =================================================
           CREATE
        ================================================= */

        if (!categoryId) {

            await apiRequest(
                API_BASE_URL,
                {
                    method: "POST",

                    body: JSON.stringify({
                        name,
                        description,
                        rootCategory,
                        parentCategory,
                    }),
                }
            );


            closeCategoryModal();

            await loadCategories();

            showSuccessMessage(
                "Category created successfully."
            );

            return;
        }


        /* =================================================
           UPDATE
        ================================================= */

        await apiRequest(
            `${API_BASE_URL}/${categoryId}`,
            {
                method: "PUT",

                body: JSON.stringify({
                    name,
                    description,
                    rootCategory,
                    parentCategory,
                }),
            }
        );


        /* =================================================
           UPDATE STATUS
        ================================================= */

        const originalCategory =
            categories.find(
                (category) =>
                    category._id === categoryId
            );


        const selectedStatus =
            categoryStatusInput?.value === "true";


        if (
            originalCategory &&
            originalCategory.isActive !== selectedStatus
        ) {

            await apiRequest(
                `${API_BASE_URL}/${categoryId}/status`,
                {
                    method: "PATCH",

                    body: JSON.stringify({
                        isActive: selectedStatus,
                    }),
                }
            );
        }


        closeCategoryModal();

        await loadCategories();

        showSuccessMessage(
            "Category updated successfully."
        );

    } catch (error) {

        console.error(
            "Failed to save category:",
            error
        );

        showFormError(
            error.message ||
            "Failed to save category."
        );

    } finally {

        setSaveButtonLoading(false);
    }
};


/* =========================================================
   CHANGE CATEGORY STATUS
========================================================= */

const changeCategoryStatus = async (
    categoryId
) => {

    const category =
        categories.find(
            (item) =>
                item._id === categoryId
        );


    if (!category) {
        return;
    }


    const newStatus =
        !category.isActive;


    if (!newStatus && isPermanentMainCategory(category)) {
        showErrorMessage(
            `"${category.name}" is a permanent homepage category and cannot be deactivated.`
        );
        return;
    }


    const actionText =
        newStatus
            ? "activate"
            : "deactivate";


    const confirmed =
        window.confirm(
            `Are you sure you want to ${actionText} "${category.name}"?`
        );


    if (!confirmed) {
        return;
    }


    try {

        await apiRequest(
            `${API_BASE_URL}/${categoryId}/status`,
            {
                method: "PATCH",

                body: JSON.stringify({
                    isActive:
                        newStatus,
                }),
            }
        );


        await loadCategories();


        showSuccessMessage(
            `Category ${
                newStatus
                    ? "activated"
                    : "deactivated"
            } successfully.`
        );

    } catch (error) {

        console.error(
            "Failed to change category status:",
            error
        );


        showErrorMessage(
            error.message ||
            "Failed to update category status."
        );
    }
};


/* =========================================================
   OPEN DELETE MODAL
========================================================= */

const openDeleteModal = (
    categoryId
) => {

    const category =
        categories.find(
            (item) =>
                item._id === categoryId
        );


    if (!category) {
        return;
    }


    if (isPermanentMainCategory(category)) {
        showErrorMessage(
            `"${category.name}" is a permanent homepage category and cannot be deleted.`
        );
        return;
    }


    categoryToDelete =
        category;


    const deleteMessage =
        document.getElementById(
            "deleteModalMessage"
        );


    if (deleteMessage) {

        deleteMessage.textContent =
            `The category "${category.name}" will be deactivated. Products using it will not be deleted.`;
    }


    deleteModal?.classList.add(
        "is-open"
    );


    if (deleteModal) {

        deleteModal.hidden =
            false;
    }


    document.body.classList.add(
        "modal-open"
    );
};


/* =========================================================
   CONFIRM DELETE
========================================================= */

const deleteCategory = async () => {

    if (!categoryToDelete) {
        return;
    }


    if (isPermanentMainCategory(categoryToDelete)) {
        showErrorMessage(
            `"${categoryToDelete.name}" is a permanent homepage category and cannot be deleted.`
        );
        return;
    }


    const categoryId =
        categoryToDelete._id;


    try {

        setDeleteButtonLoading(
            true
        );


        await apiRequest(
            `${API_BASE_URL}/${categoryId}`,
            {
                method: "DELETE",
            }
        );


        closeDeleteModal();


        categoryToDelete =
            null;


        await loadCategories();


        showSuccessMessage(
            "Category deleted successfully."
        );

    } catch (error) {

        console.error(
            "Failed to delete category:",
            error
        );


        showErrorMessage(
            error.message ||
            "Failed to delete category."
        );

    } finally {

        setDeleteButtonLoading(
            false
        );
    }
};


/* =========================================================
   CLOSE DELETE MODAL
========================================================= */

const closeDeleteModal = () => {

    if (deleteModal) {

        deleteModal.classList.remove(
            "is-open"
        );

        deleteModal.hidden =
            true;
    }


    document.body.classList.remove(
        "modal-open"
    );


    categoryToDelete =
        null;
};


/* =========================================================
   TABLE ACTIONS
========================================================= */

const handleCategoryTableClick = (event) => {

    const button = event.target.closest("[data-action]");

    if (!button) {
        return;
    }

    const action = button.dataset.action;

    const categoryId = button.dataset.id;

    if (!categoryId) {
        return;
    }


    // Expand or collapse subcategories.
    if (action === "toggle-children") {

        if (expandedCategoryIds.has(categoryId)) {

            expandedCategoryIds.delete(categoryId);

        } else {

            expandedCategoryIds.add(categoryId);
        }

        // Re-render while preserving the current search.
        searchCategories();

        return;
    }


    if (action === "add-subcategory") {

        openAddSubcategoryModal(categoryId);

        return;
    }


    if (action === "edit") {

        openEditCategoryModal(categoryId);

        return;
    }


    if (action === "status") {

        changeCategoryStatus(categoryId);

        return;
    }


    if (action === "delete") {

        openDeleteModal(categoryId);

        return;
    }
};


/* =========================================================
   FORM ERROR
========================================================= */

const showFormError = (
    message
) => {

    if (!categoryFormError) {
        return;
    }


    categoryFormError.textContent =
        message;


    categoryFormError.hidden =
        false;
};


const clearFormError = () => {

    if (!categoryFormError) {
        return;
    }


    categoryFormError.textContent =
        "";


    categoryFormError.hidden =
        true;
};


/* =========================================================
   SAVE BUTTON LOADING
========================================================= */

const setSaveButtonLoading = (
    loading
) => {

    if (!saveCategoryButton) {
        return;
    }


    if (loading) {

        saveCategoryButton.disabled =
            true;


        if (saveCategoryButtonText) {

            saveCategoryButtonText.textContent =
                "Saving...";
        }

    } else {

        saveCategoryButton.disabled =
            false;


        if (
            categoryIdInput.value.trim()
        ) {

            if (saveCategoryButtonText) {

                saveCategoryButtonText.textContent =
                    "Save Changes";
            }

        } else {

            if (saveCategoryButtonText) {

                saveCategoryButtonText.textContent =
                    "Create Category";
            }
        }
    }
};


/* =========================================================
   DELETE BUTTON LOADING
========================================================= */

const setDeleteButtonLoading = (
    loading
) => {

    if (!confirmDeleteButton) {
        return;
    }


    if (loading) {

        confirmDeleteButton.disabled =
            true;

        confirmDeleteButton.textContent =
            "Deleting...";

    } else {

        confirmDeleteButton.disabled =
            false;

        confirmDeleteButton.textContent =
            "Delete Category";
    }
};


/* =========================================================
   LOADING STATE
========================================================= */

const showLoadingState = () => {

    if (!categoriesTableBody) {
        return;
    }


    hideEmptyState();


    categoriesTableBody.innerHTML = `
        <tr>

            <td
                colspan="6"
                class="table-loading"
            >
                Loading categories...
            </td>

        </tr>
    `;
};


/* =========================================================
   TABLE ERROR
========================================================= */

const showTableError = (
    message
) => {

    if (!categoriesTableBody) {
        return;
    }


    hideEmptyState();


    categoriesTableBody.innerHTML = `
        <tr>

            <td
                colspan="6"
                class="table-error"
            >
                ${escapeHtml(message)}
            </td>

        </tr>
    `;
};


/* =========================================================
   EMPTY STATE
========================================================= */

const showEmptyState = () => {

    if (tableWrapper) {

        tableWrapper.style.display =
            "none";
    }


    if (emptyState) {

        emptyState.hidden =
            false;

        emptyState.style.display =
            "block";
    }
};


const hideEmptyState = () => {

    if (tableWrapper) {

        tableWrapper.style.display =
            "block";
    }


    if (emptyState) {

        emptyState.hidden =
            true;

        emptyState.style.display =
            "none";
    }
};


/* =========================================================
   SUCCESS MESSAGE
========================================================= */

const showSuccessMessage = (
    message
) => {

    createToast(
        message,
        "success"
    );
};


/* =========================================================
   ERROR MESSAGE
========================================================= */

const showErrorMessage = (
    message
) => {

    createToast(
        message,
        "error"
    );
};


/* =========================================================
   TOAST
========================================================= */

const createToast = (
    message,
    type
) => {

    const existingToast =
        document.querySelector(
            ".admin-toast"
        );


    if (existingToast) {

        existingToast.remove();
    }


    const toast =
        document.createElement(
            "div"
        );


    toast.className =
        `admin-toast admin-toast-${type}`;


    toast.textContent =
        message;


    document.body.appendChild(
        toast
    );


    requestAnimationFrame(
        () => {

            toast.classList.add(
                "show"
            );
        }
    );


    setTimeout(
        () => {

            toast.classList.remove(
                "show"
            );


            setTimeout(
                () => {

                    toast.remove();

                },
                300
            );

        },
        3000
    );
};


/* =========================================================
   DATE FORMAT
========================================================= */

const formatDate = (
    dateString
) => {

    if (!dateString) {
        return "—";
    }


    const date =
        new Date(dateString);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "—";
    }


    return date.toLocaleDateString(
        "en-US",
        {
            year: "numeric",
            month: "short",
            day: "numeric",
        }
    );
};


/* =========================================================
   CATEGORY INITIAL
========================================================= */

const getCategoryInitial = (
    name
) => {

    if (!name) {
        return "?";
    }


    return name
        .trim()
        .charAt(0)
        .toUpperCase();
};


/* =========================================================
   HTML ESCAPE
========================================================= */

const escapeHtml = (
    value
) => {

    if (
        value === null ||
        value === undefined
    ) {

        return "";
    }


    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );
};


/* =========================================================
   MODAL BACKDROP CLICK
========================================================= */

const handleModalBackdropClick = (
    event
) => {

    if (
        event.target ===
        categoryModal
    ) {

        closeCategoryModal();
    }


    if (
        event.target ===
        deleteModal
    ) {

        closeDeleteModal();
    }
};


/* =========================================================
   ESCAPE KEY
========================================================= */

const handleEscapeKey = (
    event
) => {

    if (event.key !== "Escape") {
        return;
    }


    closeCategoryModal();

    closeDeleteModal();
};


/* =========================================================
   EVENT LISTENERS
========================================================= */

addCategoryButton?.addEventListener(
    "click",
    openAddCategoryModal
);


emptyAddCategoryButton?.addEventListener(
    "click",
    openAddCategoryModal
);


closeCategoryModalButton?.addEventListener(
    "click",
    closeCategoryModal
);


cancelCategoryButton?.addEventListener(
    "click",
    closeCategoryModal
);


categoryForm?.addEventListener(
    "submit",
    saveCategory
);


categorySearchInput?.addEventListener(
    "input",
    searchCategories
);


categoriesTableBody?.addEventListener(
    "click",
    handleCategoryTableClick
);


cancelDeleteButton?.addEventListener(
    "click",
    closeDeleteModal
);


confirmDeleteButton?.addEventListener(
    "click",
    deleteCategory
);


categoryModal?.addEventListener(
    "click",
    handleModalBackdropClick
);


deleteModal?.addEventListener(
    "click",
    handleModalBackdropClick
);


document.addEventListener(
    "keydown",
    handleEscapeKey
);


/* =========================================================
   INITIALIZE
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        loadCategories();


        console.log(
            "HIPSTER Categories initialized"
        );
    }
);