/* =========================================
   GREENLEAF GROCERS
   REUSABLE PROFILE MENU
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // Get profile menu elements
    const profileMenu = document.getElementById("profileMenu");
    const profileTrigger = document.getElementById("profileTrigger");
    const profileDropdown = document.getElementById("profileDropdown");

    // Stop if the profile menu doesn't exist on this page
    if (!profileMenu || !profileTrigger || !profileDropdown) {
        return;
    }

    // Open or close dropdown when profile is clicked
    profileTrigger.addEventListener("click", function () {

        const isExpanded =
            profileTrigger.getAttribute("aria-expanded") === "true";

        profileTrigger.setAttribute("aria-expanded", !isExpanded);
        profileDropdown.hidden = isExpanded;
    });

    // Close dropdown when clicking outside it
    document.addEventListener("click", function (event) {

        if (!profileMenu.contains(event.target)) {
            closeDropdown();
        }
    });

    // Close dropdown when Escape key is pressed
    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            closeDropdown();
        }
    });

    // Reusable close function
    function closeDropdown() {
        profileTrigger.setAttribute("aria-expanded", "false");
        profileDropdown.hidden = true;
    }

});