(() => {
    "use strict";

    function createModal() {
        let overlay = document.querySelector(".hipster-confirm-overlay");
        if (overlay) return overlay;

        overlay = document.createElement("div");
        overlay.className = "hipster-confirm-overlay";
        overlay.innerHTML = `
            <section class="hipster-confirm-modal"
                     role="dialog"
                     aria-modal="true"
                     aria-labelledby="hipsterConfirmTitle">
                <div class="hipster-confirm-icon">!</div>
                <h2 id="hipsterConfirmTitle"></h2>
                <p class="hipster-confirm-message"></p>
                <div class="hipster-confirm-actions">
                    <button type="button" class="hipster-confirm-cancel">Cancel</button>
                    <button type="button" class="hipster-confirm-accept">Confirm</button>
                </div>
            </section>
        `;

        document.body.appendChild(overlay);
        return overlay;
    }

    window.HipsterConfirm = function (options = {}) {
        const overlay = createModal();
        const title = overlay.querySelector("#hipsterConfirmTitle");
        const message = overlay.querySelector(".hipster-confirm-message");
        const cancel = overlay.querySelector(".hipster-confirm-cancel");
        const accept = overlay.querySelector(".hipster-confirm-accept");

        title.textContent = options.title || "Are you sure?";
        message.textContent = options.message || "Please confirm this action.";
        accept.textContent = options.confirmText || "Confirm";
        cancel.textContent = options.cancelText || "Cancel";

        accept.classList.toggle("is-danger", options.danger === true);
        overlay.classList.add("is-visible");
        document.body.classList.add("hipster-modal-open");

        return new Promise(resolve => {
            let finished = false;

            const close = result => {
                if (finished) return;
                finished = true;

                overlay.classList.remove("is-visible");
                document.body.classList.remove("hipster-modal-open");

                accept.removeEventListener("click", onAccept);
                cancel.removeEventListener("click", onCancel);
                overlay.removeEventListener("click", onBackdrop);
                document.removeEventListener("keydown", onKeydown);

                resolve(result);
            };

            const onAccept = () => close(true);
            const onCancel = () => close(false);
            const onBackdrop = event => {
                if (event.target === overlay) close(false);
            };
            const onKeydown = event => {
                if (event.key === "Escape") close(false);
            };

            accept.addEventListener("click", onAccept);
            cancel.addEventListener("click", onCancel);
            overlay.addEventListener("click", onBackdrop);
            document.addEventListener("keydown", onKeydown);

            cancel.focus();
        });
    };

    window.HipsterToast = function (message, type = "success") {
        let container = document.querySelector(".hipster-toast-container");

        if (!container) {
            container = document.createElement("div");
            container.className = "hipster-toast-container";
            container.setAttribute("aria-live", "polite");
            document.body.appendChild(container);
        }

        const toast = document.createElement("div");
        toast.className = `hipster-toast ${type === "error" ? "is-error" : "is-success"}`;

        const icon = document.createElement("span");
        icon.className = "hipster-toast-icon";
        icon.textContent = type === "error" ? "!" : "✓";

        const text = document.createElement("span");
        text.className = "hipster-toast-text";
        text.textContent = String(message || "Action completed.");

        toast.append(icon, text);
        container.appendChild(toast);

        requestAnimationFrame(() => toast.classList.add("is-visible"));

        window.setTimeout(() => {
            toast.classList.remove("is-visible");
            window.setTimeout(() => toast.remove(), 250);
        }, 3200);
    };
})();