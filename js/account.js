/* =========================================================
   HIPSTER
   Customer Account
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {
        loadCustomerAccount();
        initializeAccountEditor();
    }
);


/* =========================================================
   DISPLAY CUSTOMER INFORMATION
========================================================= */

function displayCustomerInformation(customer) {

    const accountName = document.getElementById("accountName");
    const accountEmail = document.getElementById("accountEmail");
    const accountRole = document.getElementById("accountRole");

    if (accountName) {
        accountName.textContent = customer.name || "Not provided";
    }

    if (accountEmail) {
        accountEmail.textContent = customer.email || "Not provided";
    }

    if (accountRole) {
        accountRole.textContent = customer.role || "CUSTOMER";
    }

}


/* =========================================================
   LOAD CUSTOMER ACCOUNT
========================================================= */

async function loadCustomerAccount() {

    const loading = document.getElementById("accountLoading");
    const error = document.getElementById("accountError");
    const accountCard = document.getElementById("accountCard");

    try {

        const customer = await getCurrentCustomer();

        if (!customer) {
            const requestedPage =
                new URLSearchParams(window.location.search).get("redirect");

            const allowedPages = [
                "checkout.html",
                "account.html",
                "tracking.html"
            ];

            const destination = allowedPages.includes(requestedPage)
                ? requestedPage
                : "account.html";

            window.location.href =
                "login.html?redirect=" + encodeURIComponent(destination);
            return;
        }

        displayCustomerInformation(customer);

        const nameInput = document.getElementById("editAccountName");
        const emailInput = document.getElementById("editAccountEmail");

        if (nameInput) {
            nameInput.value = customer.name || "";
        }

        if (emailInput) {
            emailInput.value = customer.email || "";
        }

        if (loading) {
            loading.hidden = true;
        }

        if (error) {
            error.hidden = true;
        }

        if (accountCard) {
            accountCard.hidden = false;
        }

    } catch (accountError) {

        console.error("Failed to load customer account:", accountError);

        if (loading) {
            loading.hidden = true;
        }

        if (error) {
            error.hidden = false;
        }

    }

}


/* =========================================================
   EDIT ACCOUNT
========================================================= */

function initializeAccountEditor() {

    const editButton = document.getElementById("editAccountButton");
    const editForm = document.getElementById("editAccountForm");
    const cancelButton = document.getElementById("cancelAccountEdit");
    const saveButton = document.getElementById("saveAccountButton");
    const message = document.getElementById("editAccountMessage");
    const nameInput = document.getElementById("editAccountName");
    const emailInput = document.getElementById("editAccountEmail");

    if (
        !editButton ||
        !editForm ||
        !cancelButton ||
        !saveButton ||
        !message ||
        !nameInput ||
        !emailInput
    ) {
        return;
    }

    function showMessage(text, type) {
        message.textContent = text;
        message.className = "edit-account-message " + type;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "edit-account-message";
    }

    editButton.addEventListener("click", function () {

        clearMessage();

        editForm.hidden = false;
        editButton.hidden = true;

        nameInput.focus();

    });

    cancelButton.addEventListener("click", function () {

        clearMessage();

        editForm.reset();
        editForm.hidden = true;
        editButton.hidden = false;

        loadCustomerAccount();

    });

    editForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const name = nameInput.value.trim();
        const email = emailInput.value.trim().toLowerCase();

        if (name.length < 2 || name.length > 50) {
            showMessage("Name must be between 2 and 50 characters.", "error");
            nameInput.focus();
            return;
        }

        if (!emailInput.validity.valid) {
            showMessage("Please enter a valid email address.", "error");
            emailInput.focus();
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "SAVING...";
        cancelButton.disabled = true;
        clearMessage();

        try {

            const updatedCustomer = await updateCustomerAccount(name, email);

            if (!updatedCustomer) {
                throw new Error("The server did not return updated account details.");
            }

            displayCustomerInformation(updatedCustomer);

            nameInput.value = updatedCustomer.name || name;
            emailInput.value = updatedCustomer.email || email;

            showMessage("Account updated successfully.", "success");

        } catch (error) {

            console.error("Account update failed:", error);

            showMessage(
                error.message || "Failed to update account. Please try again.",
                "error"
            );

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "SAVE CHANGES";
            cancelButton.disabled = false;

        }

    });

}


/* =========================================================
   LOGOUT
========================================================= */

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", function () {

        logoutCustomer();

        window.location.href = "index.html";

    });

}