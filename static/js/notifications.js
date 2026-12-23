
/* =========================================
   GREENLEAF GROCERS
   GLOBAL NOTIFICATION SYSTEM
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // ==========================================
    // 1. CREATE TOAST CONTAINER
    // ==========================================

    const container = document.createElement("div");

    container.className = "gl-toast-container";
    container.setAttribute("aria-live", "polite");
    container.setAttribute("aria-atomic", "false");

    document.body.appendChild(container);


    // ==========================================
    // 2. SHOW TOAST NOTIFICATION
    // ==========================================

    function showToast(type, title, message) {

        const icons = {
            success: "✓",
            error: "!",
            warning: "!"
        };

        const toast = document.createElement("div");
        toast.className = `gl-toast ${type}`;

        const icon = document.createElement("div");
        icon.className = "gl-toast-icon";
        icon.textContent = icons[type] || "i";

        const content = document.createElement("div");
        content.className = "gl-toast-content";

        const heading = document.createElement("p");
        heading.className = "gl-toast-title";
        heading.textContent = title;

        const description = document.createElement("p");
        description.className = "gl-toast-message";
        description.textContent = message;

        const closeButton = document.createElement("button");
        closeButton.className = "gl-toast-close";
        closeButton.type = "button";
        closeButton.textContent = "×";
        closeButton.setAttribute("aria-label", "Close notification");

        content.append(heading, description);
        toast.append(icon, content, closeButton);

        container.appendChild(toast);

        let timeout = setTimeout(removeToast, 4000);

        function removeToast() {
            clearTimeout(timeout);
            toast.remove();
        }

        closeButton.addEventListener("click", removeToast);
    }


    // ==========================================
    // 3. CUSTOM CONFIRMATION MODAL
    // ==========================================

    function showConfirm(title, message) {

        return new Promise(function (resolve) {

            const overlay = document.createElement("div");
            overlay.className = "gl-confirm-overlay";

            const modal = document.createElement("div");
            modal.className = "gl-confirm-modal";

            modal.setAttribute("role", "alertdialog");
            modal.setAttribute("aria-modal", "true");

            const icon = document.createElement("div");
            icon.className = "gl-confirm-icon";
            icon.textContent = "⌫";

            const heading = document.createElement("h2");
            heading.className = "gl-confirm-title";
            heading.textContent = title;

            const description = document.createElement("p");
            description.className = "gl-confirm-message";
            description.textContent = message;

            const actions = document.createElement("div");
            actions.className = "gl-confirm-actions";

            const cancelButton = document.createElement("button");
            cancelButton.className =
                "gl-confirm-btn gl-confirm-cancel";
            cancelButton.type = "button";
            cancelButton.textContent = "Cancel";

            const confirmButton = document.createElement("button");
            confirmButton.className =
                "gl-confirm-btn gl-confirm-delete";
            confirmButton.type = "button";
            confirmButton.textContent = "Delete";

            actions.append(cancelButton, confirmButton);

            modal.append(icon, heading, description, actions);

            overlay.appendChild(modal);

            document.body.appendChild(overlay);

            function finish(result) {

                document.removeEventListener("keydown", handleKeydown);

                overlay.remove();

                resolve(result);
            }

            function handleKeydown(event) {

                if (event.key === "Escape") {
                    finish(false);
                }

            }

            cancelButton.addEventListener("click", function () {
                finish(false);
            });

            confirmButton.addEventListener("click", function () {
                finish(true);
            });

            overlay.addEventListener("click", function (event) {

                if (event.target === overlay) {
                    finish(false);
                }

            });

            document.addEventListener("keydown", handleKeydown);

            confirmButton.focus();

        });

    }


    // ==========================================
    // 4. MAKE FUNCTIONS AVAILABLE GLOBALLY
    // ==========================================

    window.GreenLeafNotifications = {
        showToast,
        showConfirm
    };

});
