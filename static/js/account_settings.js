
/* =========================================
   GREENLEAF GROCERS
   ACCOUNT SETTINGS JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // 1. PASSWORD VISIBILITY
    // =====================================

    const passwordToggleButtons = document.querySelectorAll(
        ".password-toggle"
    );

    passwordToggleButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            const targetId = button.dataset.target;
            const passwordInput = document.getElementById(targetId);
            const icon = button.querySelector("i");

            if (!passwordInput || !icon) return;

            const isPasswordHidden =
                passwordInput.type === "password";

            passwordInput.type = isPasswordHidden
                ? "text"
                : "password";

            icon.classList.toggle(
                "fa-eye",
                !isPasswordHidden
            );

            icon.classList.toggle(
                "fa-eye-slash",
                isPasswordHidden
            );

            button.setAttribute(
                "aria-label",
                isPasswordHidden
                    ? "Hide password"
                    : "Show password"
            );

        });

    });


    // =====================================
    // 2. PASSWORD CONFIRMATION
    // =====================================

    const settingsForm = document.querySelector(".settings-form");

    const currentPassword = document.getElementById(
        "current_password"
    );

    const newPassword = document.getElementById(
        "new_password"
    );

    const confirmPassword = document.getElementById(
        "confirm_password"
    );

    if (!settingsForm || !currentPassword ||
        !newPassword || !confirmPassword) {
        return;
    }

    settingsForm.addEventListener("submit", function (event) {

        const current = currentPassword.value;
        const newPass = newPassword.value;
        const confirm = confirmPassword.value;

        // Password change requested
        const passwordChangeRequested =
            current || newPass || confirm;

        if (passwordChangeRequested) {

            // Current password is required
            if (!current) {
                event.preventDefault();
                alert("Please enter your current password.");
                currentPassword.focus();
                return;
            }

            // Minimum password length
            if (newPass.length < 8) {
                event.preventDefault();
                alert("Your new password must contain at least 8 characters.");
                newPassword.focus();
                return;
            }

            // Password confirmation
            if (newPass !== confirm) {
                event.preventDefault();
                alert("New password and confirmation do not match.");
                confirmPassword.focus();
                return;
            }

        }

    });

});
