
/* =========================================
   GREENLEAF GROCERS
   GLOBAL NOTIFICATION SYSTEM
========================================= */

(function () {

    "use strict";

    let toastContainer = null;
    let confirmationOpen = false;


    /* ==========================================
       1. INITIALIZE TOAST CONTAINER
    ========================================== */

    function initializeNotifications() {

        if (toastContainer) {
            return;
        }

        toastContainer = document.createElement("div");

        toastContainer.className = "gl-toast-container";
        toastContainer.setAttribute("aria-live", "polite");
        toastContainer.setAttribute("aria-atomic", "false");

        document.body.appendChild(toastContainer);

    }


    /* ==========================================
       2. SHOW TOAST NOTIFICATION
    ========================================== */

    function showToast(type, title, message) {

        initializeNotifications();

        const icons = {
            success: "✓",
            error: "!",
            warning: "!",
            info: "i"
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

        closeButton.setAttribute(
            "aria-label",
            "Close notification"
        );

        content.append(heading, description);
        toast.append(icon, content, closeButton);

        toastContainer.appendChild(toast);

        let timeout = setTimeout(removeToast, 4000);

        function removeToast() {

            clearTimeout(timeout);

            toast.remove();

        }

        closeButton.addEventListener("click", removeToast);

    }


    /* ==========================================
       3. CUSTOM CONFIRMATION MODAL
    ========================================== */

    function showConfirm(title, message, options = {}) {

        if (confirmationOpen) {
            return Promise.resolve(false);
        }

        confirmationOpen = true;

        initializeNotifications();

        const settings = {

            confirmText: options.confirmText || "Confirm",

            confirmClass:
                options.confirmClass || "gl-confirm-primary",

            icon: options.icon || "?"

        };

        return new Promise(function (resolve) {

            const overlay = document.createElement("div");
            overlay.className = "gl-confirm-overlay";

            const modal = document.createElement("div");
            modal.className = "gl-confirm-modal";

            modal.setAttribute("role", "alertdialog");
            modal.setAttribute("aria-modal", "true");
            modal.setAttribute("aria-labelledby", "glConfirmTitle");
            modal.setAttribute("aria-describedby", "glConfirmMessage");

            const icon = document.createElement("div");
            icon.className = "gl-confirm-icon";
            icon.textContent = settings.icon;

            const heading = document.createElement("h2");
            heading.className = "gl-confirm-title";
            heading.id = "glConfirmTitle";
            heading.textContent = title;

            const description = document.createElement("p");
            description.className = "gl-confirm-message";
            description.id = "glConfirmMessage";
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
                `gl-confirm-btn ${settings.confirmClass}`;

            confirmButton.type = "button";
            confirmButton.textContent = settings.confirmText;

            actions.append(cancelButton, confirmButton);

            modal.append(
                icon,
                heading,
                description,
                actions
            );

            overlay.appendChild(modal);

            document.body.appendChild(overlay);


            /* ==================================
               FINISH CONFIRMATION
            ================================== */

            let finished = false;

            function finish(result) {

                if (finished) {
                    return;
                }

                finished = true;

                document.removeEventListener(
                    "keydown",
                    handleKeydown
                );

                overlay.remove();

                confirmationOpen = false;

                resolve(result);

            }


            /* ==================================
               KEYBOARD CONTROLS
            ================================== */

            function handleKeydown(event) {

                if (event.key === "Escape") {

                    event.preventDefault();

                    finish(false);

                    return;

                }

                if (event.key === "Tab") {

                    if (
                        event.shiftKey &&
                        document.activeElement === cancelButton
                    ) {

                        event.preventDefault();
                        confirmButton.focus();

                    } else if (
                        !event.shiftKey &&
                        document.activeElement === confirmButton
                    ) {

                        event.preventDefault();
                        cancelButton.focus();

                    }

                }

            }


            /* ==================================
               BUTTON EVENTS
            ================================== */

            cancelButton.addEventListener("click", function () {

                finish(false);

            });

            confirmButton.addEventListener("click", function () {

                finish(true);

            });


            /* ==================================
               OUTSIDE CLICK
            ================================== */

            overlay.addEventListener("click", function (event) {

                if (event.target === overlay) {

                    finish(false);

                }

            });


            /* ==================================
               INITIALIZE MODAL
            ================================== */

            document.addEventListener(
                "keydown",
                handleKeydown
            );

            cancelButton.focus();

        });

    }


    /* ==========================================
       4. EXPOSE GLOBAL API
    ========================================== */

    window.GreenLeafNotifications = {

        showToast: showToast,

        showConfirm: showConfirm

    };


    /* ==========================================
       5. INITIALIZE AFTER DOM LOAD
    ========================================== */

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initializeNotifications,
            { once: true }
        );

    } else {

        initializeNotifications();

    }

})();
