
/* =========================================
   GREENLEAF GROCERS
   SUPPLIERS PAGE JAVASCRIPT
   DATABASE CONNECTED VERSION
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* =========================================
       1. INITIALIZE HTML ELEMENTS
    ========================================= */

    const supplierTableBody = document.getElementById("supplierTableBody");
    const supplierSearch = document.getElementById("supplierSearch");
    const supplierCount = document.getElementById("supplierCount");

    const totalSuppliersElement = document.getElementById("totalSuppliers");
    const activeSuppliersElement = document.getElementById("activeSuppliers");
    const inactiveSuppliersElement = document.getElementById("inactiveSuppliers");
    const totalProductsElement = document.getElementById("totalProductsSupplied");

    // Add Supplier Modal
    const addSupplierBtn = document.getElementById("addSupplierBtn");
    const addSupplierModal = document.getElementById("addSupplierModal");
    const addSupplierForm = document.getElementById("addSupplierForm");
    const closeAddSupplierModal = document.getElementById("closeAddSupplierModal");
    const cancelAddSupplier = document.getElementById("cancelAddSupplier");

    // Supplier Details Modal
    const supplierDetailsModal = document.getElementById("supplierDetailsModal");
    const closeSupplierModal = document.getElementById("closeSupplierModal");
    const doneSupplierModal = document.getElementById("doneSupplierModal");

    // Edit Supplier Modal
    const editSupplierModal = document.getElementById("editSupplierModal");
    const editSupplierForm = document.getElementById("editSupplierForm");
    const closeEditSupplierModal = document.getElementById("closeEditSupplierModal");
    const cancelEditSupplier = document.getElementById("cancelEditSupplier");

    let suppliers = [];
    let editingSupplierId = null;
    let previousFocusedElement = null;

    if (
        !supplierTableBody ||
        !supplierSearch ||
        !supplierCount ||
        !totalSuppliersElement ||
        !activeSuppliersElement ||
        !inactiveSuppliersElement ||
        !totalProductsElement
    ) {
        console.error("Supplier Directory: Required HTML elements are missing.");
        return;
    }

    /* =========================================
       2. NOTIFICATIONS
    ========================================= */

    const notifications = window.GreenLeafNotifications;

    function showSupplierToast(type, title, message) {
        if (notifications && typeof notifications.showToast === "function") {
            notifications.showToast(type, title, message);
        } else {
            console.error("GreenLeaf Notifications: showToast() unavailable.");
        }
    }

    function showSupplierConfirm(title, message) {
        if (notifications && typeof notifications.showConfirm === "function") {
            return notifications.showConfirm(title, message);
        }

        console.error("GreenLeaf Notifications: showConfirm() unavailable.");
        return Promise.resolve(false);
    }

    /* =========================================
       3. API HELPER
    ========================================= */

    async function apiRequest(url, options = {}) {

        const response = await fetch(url, {
            ...options,
            headers: {
                "Accept": "application/json",
                ...(options.headers || {})
            }
        });

        let result;

        try {
            result = await response.json();
        } catch {
            throw new Error("The server returned an invalid response.");
        }

        if (!response.ok || result.success === false) {
            throw new Error(result.message || "Something went wrong.");
        }

        return result;
    }

    /* =========================================
       4. GENERAL HELPERS
    ========================================= */

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    function restorePreviousFocus() {

        if (
            previousFocusedElement &&
            document.contains(previousFocusedElement)
        ) {
            previousFocusedElement.focus();
        }

        previousFocusedElement = null;
    }

    function updateSupplierCount(count) {
        supplierCount.textContent =
            `${count} ${count === 1 ? "Supplier" : "Suppliers"}`;
    }

    function showModal(modal) {
        if (!modal) return;

        modal.classList.add("show");
        modal.setAttribute("aria-hidden", "false");
    }

    function hideModal(modal) {
        if (!modal) return;

        modal.classList.remove("show");
        modal.setAttribute("aria-hidden", "true");
    }

    function isValidEmail(email) {

        if (!email) return true;

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function isValidPhone(phone) {
        return /^[0-9]{10}$/.test(phone);
    }

    function getSupplierById(id) {
        return suppliers.find(supplier => supplier.id === Number(id));
    }

    /* =========================================
       5. LOAD SUPPLIERS FROM DATABASE
    ========================================= */

    async function loadSuppliers() {

        supplierTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-suppliers">
                    Loading suppliers...
                </td>
            </tr>
        `;

        try {

            const result = await apiRequest("/suppliers");

            suppliers = result.suppliers || [];

            updateSummaryCards(result.summary);
            searchSuppliers();

        } catch (error) {

            console.error("Load Suppliers Error:", error);

            supplierTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-suppliers">
                        Unable to load suppliers. Please refresh the page.
                    </td>
                </tr>
            `;

            updateSupplierCount(0);

            showSupplierToast(
                "error",
                "Loading Failed",
                error.message
            );
        }
    }

    /* =========================================
       6. UPDATE SUMMARY CARDS
    ========================================= */

    function updateSummaryCards(summary = null) {

        const total = summary
            ? summary.total
            : suppliers.length;

        const active = summary
            ? summary.active
            : suppliers.filter(s => s.status === "Active").length;

        const inactive = summary
            ? summary.inactive
            : suppliers.filter(s => s.status === "Inactive").length;

        const totalProducts = summary
            ? summary.products
            : suppliers.reduce((sum, supplier) => {
                return sum + Number(supplier.products || 0);
            }, 0);

        totalSuppliersElement.textContent = total;
        activeSuppliersElement.textContent = active;
        inactiveSuppliersElement.textContent = inactive;
        totalProductsElement.textContent = totalProducts;
    }

    /* =========================================
       7. DISPLAY SUPPLIER TABLE
    ========================================= */

    function displaySuppliers(supplierList) {

        supplierTableBody.innerHTML = "";

        if (supplierList.length === 0) {

            supplierTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-suppliers">
                        <i class="fa-solid fa-box-open"></i>
                        <p>No suppliers found.</p>
                    </td>
                </tr>
            `;

            updateSupplierCount(0);
            return;
        }

        supplierList.forEach(function (supplier) {

            const row = document.createElement("tr");

            const statusClass = supplier.status === "Active"
                ? "active-status"
                : "inactive-status";

            row.innerHTML = `

                <td>
                    <div class="supplier-name-cell">
                        <span class="supplier-avatar">
                            ${escapeHTML(supplier.name.charAt(0).toUpperCase())}
                        </span>

                        <strong>${escapeHTML(supplier.name)}</strong>
                    </div>
                </td>

                <td>${escapeHTML(supplier.category)}</td>

                <td>${escapeHTML(supplier.phone)}</td>

                <td>${Number(supplier.products || 0)}</td>

                <td>
                    <span class="supplier-status ${statusClass}">
                        ${escapeHTML(supplier.status)}
                    </span>
                </td>

                <td>
                    <div class="supplier-actions">

                        <button
                            type="button"
                            class="action-btn view-btn"
                            data-id="${supplier.id}"
                            title="View Details"
                            aria-label="View ${escapeHTML(supplier.name)}">

                            <i class="fa-solid fa-eye"></i>
                        </button>

                        <button
                            type="button"
                            class="action-btn edit-btn"
                            data-id="${supplier.id}"
                            title="Edit Supplier"
                            aria-label="Edit ${escapeHTML(supplier.name)}">

                            <i class="fa-solid fa-pen"></i>
                        </button>

                        <button
                            type="button"
                            class="action-btn delete-btn"
                            data-id="${supplier.id}"
                            title="Delete Supplier"
                            aria-label="Delete ${escapeHTML(supplier.name)}">

                            <i class="fa-solid fa-trash"></i>
                        </button>

                    </div>
                </td>
            `;

            supplierTableBody.appendChild(row);
        });

        updateSupplierCount(supplierList.length);
    }

    /* =========================================
       8. SEARCH SUPPLIERS
    ========================================= */

    function searchSuppliers() {

        const searchValue = supplierSearch.value.trim().toLowerCase();

        const filteredSuppliers = suppliers.filter(function (supplier) {

            return (
                (supplier.name || "").toLowerCase().includes(searchValue) ||
                (supplier.category || "").toLowerCase().includes(searchValue) ||
                (supplier.phone || "").toLowerCase().includes(searchValue) ||
                (supplier.contactPerson || "").toLowerCase().includes(searchValue) ||
                (supplier.email || "").toLowerCase().includes(searchValue) ||
                (supplier.address || "").toLowerCase().includes(searchValue)
            );
        });

        displaySuppliers(filteredSuppliers);
    }

    supplierSearch.addEventListener("input", searchSuppliers);

    /* =========================================
       9. ADD SUPPLIER
    ========================================= */

    function openAddSupplier() {

        if (!addSupplierModal || !addSupplierForm) return;

        previousFocusedElement = document.activeElement;

        addSupplierForm.reset();

        showModal(addSupplierModal);

        const nameInput = document.getElementById("addSupplierName");

        if (nameInput) nameInput.focus();
    }

    function closeAddSupplier() {

        if (!addSupplierModal) return;

        hideModal(addSupplierModal);

        if (addSupplierForm) {
            addSupplierForm.reset();
        }

        restorePreviousFocus();
    }

    async function saveNewSupplier(event) {

        event.preventDefault();

        if (!addSupplierForm) return;

        const nameInput = document.getElementById("addSupplierName");
        const contactInput = document.getElementById("addSupplierContactPerson");
        const phoneInput = document.getElementById("addSupplierPhone");
        const emailInput = document.getElementById("addSupplierEmail");
        const addressInput = document.getElementById("addSupplierAddress");
        const categoryInput = document.getElementById("addSupplierCategory");
        const statusInput = document.getElementById("addSupplierStatus");

        if (
            !nameInput ||
            !contactInput ||
            !phoneInput ||
            !emailInput ||
            !addressInput ||
            !categoryInput ||
            !statusInput
        ) {
            console.error("Add Supplier form fields are missing.");
            return;
        }

        const name = nameInput.value.trim();
        const contactPerson = contactInput.value.trim();
        const phone = phoneInput.value.trim();
        const email = emailInput.value.trim();
        const address = addressInput.value.trim();
        const category = categoryInput.value;
        const status = statusInput.value;

        if (!name || !contactPerson || !phone || !category || !status) {

            showSupplierToast(
                "warning",
                "Missing Information",
                "Please fill in all required supplier fields."
            );

            return;
        }

        if (!isValidPhone(phone)) {

            showSupplierToast(
                "error",
                "Invalid Phone",
                "Please enter a valid 10-digit phone number."
            );

            phoneInput.focus();
            return;
        }

        if (!isValidEmail(email)) {

            showSupplierToast(
                "error",
                "Invalid Email",
                "Please enter a valid email address."
            );

            emailInput.focus();
            return;
        }

        const submitButton = addSupplierForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) submitButton.disabled = true;

        try {

            const formData = new FormData(addSupplierForm);

            const result = await apiRequest("/suppliers", {
                method: "POST",
                body: formData
            });

            closeAddSupplier();

            supplierSearch.value = "";

            await loadSuppliers();

            showSupplierToast(
                "success",
                "Supplier Added",
                result.message || `${name} has been added successfully.`
            );

        } catch (error) {

            showSupplierToast(
                "error",
                "Unable to Add Supplier",
                error.message
            );

        } finally {

            if (submitButton) submitButton.disabled = false;
        }
    }

    if (addSupplierBtn) {
        addSupplierBtn.addEventListener("click", openAddSupplier);
    }

    if (addSupplierForm) {
        addSupplierForm.addEventListener("submit", saveNewSupplier);
    }

    if (closeAddSupplierModal) {
        closeAddSupplierModal.addEventListener("click", closeAddSupplier);
    }

    if (cancelAddSupplier) {
        cancelAddSupplier.addEventListener("click", closeAddSupplier);
    }

    if (addSupplierModal) {

        addSupplierModal.addEventListener("click", function (event) {

            if (event.target === addSupplierModal) {
                closeAddSupplier();
            }
        });
    }

    /* =========================================
       10. SUPPLIER DETAILS
    ========================================= */

    function displaySupplierProducts(products) {

        const productsList = document.getElementById(
            "modalSupplierProductsList"
        );

        const productCount = document.getElementById(
            "modalSupplierProductCount"
        );

        const emptyMessage = document.getElementById(
            "emptySupplierProducts"
        );

        if (!productsList || !productCount || !emptyMessage) return;

        productsList.innerHTML = "";

        productCount.textContent =
            `${products.length} ${products.length === 1 ? "Product" : "Products"}`;

        if (products.length === 0) {

            emptyMessage.hidden = false;
            return;
        }

        emptyMessage.hidden = true;

        products.forEach(function (product) {

            const productItem = document.createElement("div");

            productItem.className = "supplier-product-item";

            productItem.innerHTML = `
                <div class="supplier-product-icon">
                    <i class="fa-solid fa-box"></i>
                </div>

                <span class="supplier-product-name">
                    ${escapeHTML(product.name)}
                </span>
            `;

            productsList.appendChild(productItem);
        });
    }

    async function openSupplierDetails(supplierId) {

        if (!supplierDetailsModal) return;

        try {

            const result = await apiRequest(
                `/suppliers/${supplierId}`
            );

            const supplier = result.supplier;

            const avatar = document.getElementById("modalSupplierAvatar");
            const nameElement = document.getElementById("modalSupplierName");
            const idElement = document.getElementById("modalSupplierId");
            const categoryElement = document.getElementById("modalSupplierCategory");
            const phoneElement = document.getElementById("modalSupplierPhone");
            const productsElement = document.getElementById("modalSupplierProducts");
            const statusElement = document.getElementById("modalSupplierStatus");
            const contactElement = document.getElementById("modalSupplierContactPerson");
            const emailElement = document.getElementById("modalSupplierEmail");
            const addressElement = document.getElementById("modalSupplierAddress");
            const purchaseValueElement = document.getElementById("modalSupplierPurchaseValue");

            if (avatar) {
                avatar.textContent = supplier.supplier_name.charAt(0).toUpperCase();
            }

            if (nameElement) {
                nameElement.textContent = supplier.supplier_name;
            }

            if (idElement) {
                idElement.textContent =
                    "SUP-" + String(supplier.id).padStart(3, "0");
            }

            if (categoryElement) {
                categoryElement.textContent = supplier.category;
            }

            if (phoneElement) {
                phoneElement.textContent = supplier.phone;
            }

            if (productsElement) {
                productsElement.textContent = supplier.product_count;
            }

            if (statusElement) {

                statusElement.textContent = supplier.status;

                statusElement.className = "supplier-status " +
                    (supplier.status === "Active"
                        ? "active-status"
                        : "inactive-status");
            }

            if (contactElement) {
                contactElement.textContent =
                    supplier.contact_person || "Not provided";
            }

            if (emailElement) {
                emailElement.textContent =
                    supplier.email || "Not provided";
            }

            if (addressElement) {
                addressElement.textContent =
                    supplier.address || "Not provided";
            }

            if (purchaseValueElement) {
                purchaseValueElement.textContent = "Not available";
            }

            displaySupplierProducts(supplier.products || []);

            previousFocusedElement = document.activeElement;

            showModal(supplierDetailsModal);

            if (closeSupplierModal) {
                closeSupplierModal.focus();
            }

        } catch (error) {

            showSupplierToast(
                "error",
                "Unable to Load Details",
                error.message
            );
        }
    }

    function closeSupplierDetails() {

        if (!supplierDetailsModal) return;

        hideModal(supplierDetailsModal);

        restorePreviousFocus();
    }

    /* =========================================
       11. EDIT SUPPLIER
    ========================================= */

    function openEditSupplier(supplierId) {

        const supplier = getSupplierById(supplierId);

        if (!supplier || !editSupplierModal || !editSupplierForm) return;

        const nameInput = document.getElementById("editSupplierName");
        const contactInput = document.getElementById("editSupplierContactPerson");
        const categoryInput = document.getElementById("editSupplierCategory");
        const phoneInput = document.getElementById("editSupplierPhone");
        const emailInput = document.getElementById("editSupplierEmail");
        const addressInput = document.getElementById("editSupplierAddress");
        const productsInput = document.getElementById("editSupplierProducts");
        const statusInput = document.getElementById("editSupplierStatus");

        if (
            !nameInput ||
            !contactInput ||
            !categoryInput ||
            !phoneInput ||
            !emailInput ||
            !addressInput ||
            !statusInput
        ) {
            console.error("Edit Supplier form fields are missing.");
            return;
        }

        editingSupplierId = supplierId;

        nameInput.value = supplier.name;
        contactInput.value = supplier.contactPerson || "";
        categoryInput.value = supplier.category;
        phoneInput.value = supplier.phone;
        emailInput.value = supplier.email || "";
        addressInput.value = supplier.address || "";
        statusInput.value = supplier.status;

        // Product count comes from linked database products.
        if (productsInput) {
            productsInput.value = supplier.products || 0;
            productsInput.readOnly = true;
        }

        previousFocusedElement = document.activeElement;

        showModal(editSupplierModal);

        nameInput.focus();
    }

    function closeEditSupplier() {

        if (!editSupplierModal) return;

        hideModal(editSupplierModal);

        editingSupplierId = null;

        if (editSupplierForm) {
            editSupplierForm.reset();
        }

        restorePreviousFocus();
    }

    async function saveEditedSupplier(event) {

        event.preventDefault();

        if (editingSupplierId === null) return;

        const nameInput = document.getElementById("editSupplierName");
        const contactInput = document.getElementById("editSupplierContactPerson");
        const categoryInput = document.getElementById("editSupplierCategory");
        const phoneInput = document.getElementById("editSupplierPhone");
        const emailInput = document.getElementById("editSupplierEmail");
        const addressInput = document.getElementById("editSupplierAddress");
        const statusInput = document.getElementById("editSupplierStatus");

        if (
            !nameInput ||
            !contactInput ||
            !categoryInput ||
            !phoneInput ||
            !emailInput ||
            !addressInput ||
            !statusInput
        ) {
            console.error("Edit Supplier form fields are missing.");
            return;
        }

        const name = nameInput.value.trim();
        const contactPerson = contactInput.value.trim();
        const category = categoryInput.value;
        const phone = phoneInput.value.trim();
        const email = emailInput.value.trim();
        const address = addressInput.value.trim();
        const status = statusInput.value;

        if (!name || !contactPerson || !phone || !category || !status) {

            showSupplierToast(
                "warning",
                "Missing Information",
                "Please fill in all required supplier fields."
            );

            return;
        }

        if (!isValidPhone(phone)) {

            showSupplierToast(
                "error",
                "Invalid Phone",
                "Please enter a valid 10-digit phone number."
            );

            phoneInput.focus();
            return;
        }

        if (!isValidEmail(email)) {

            showSupplierToast(
                "error",
                "Invalid Email",
                "Please enter a valid email address."
            );

            emailInput.focus();
            return;
        }

        const submitButton = editSupplierForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) submitButton.disabled = true;

        try {

            const formData = new FormData(editSupplierForm);

            const result = await apiRequest(
                `/suppliers/${editingSupplierId}/update`,
                {
                    method: "POST",
                    body: formData
                }
            );

            closeEditSupplier();

            await loadSuppliers();

            showSupplierToast(
                "success",
                "Supplier Updated",
                result.message || "Supplier updated successfully."
            );

        } catch (error) {

            showSupplierToast(
                "error",
                "Update Failed",
                error.message
            );

        } finally {

            if (submitButton) submitButton.disabled = false;
        }
    }

    if (editSupplierForm) {
        editSupplierForm.addEventListener("submit", saveEditedSupplier);
    }

    if (closeEditSupplierModal) {
        closeEditSupplierModal.addEventListener("click", closeEditSupplier);
    }

    if (cancelEditSupplier) {
        cancelEditSupplier.addEventListener("click", closeEditSupplier);
    }

    if (editSupplierModal) {

        editSupplierModal.addEventListener("click", function (event) {

            if (event.target === editSupplierModal) {
                closeEditSupplier();
            }
        });
    }

    /* =========================================
       12. DELETE SUPPLIER
    ========================================= */

    async function deleteSupplier(supplierId) {

        const supplier = getSupplierById(supplierId);

        if (!supplier) return;

        const confirmation = await showSupplierConfirm(
            "Delete Supplier?",
            `Are you sure you want to delete "${supplier.name}"? Its linked products will be kept but unlinked from this supplier.`
        );

        if (!confirmation) return;

        try {

            const result = await apiRequest(
                `/suppliers/${supplierId}/delete`,
                {
                    method: "POST"
                }
            );

            await loadSuppliers();

            showSupplierToast(
                "success",
                "Supplier Deleted",
                result.message || `${supplier.name} has been deleted.`
            );

        } catch (error) {

            showSupplierToast(
                "error",
                "Delete Failed",
                error.message
            );
        }
    }

    /* =========================================
       13. TABLE ACTION HANDLING
    ========================================= */

    supplierTableBody.addEventListener("click", function (event) {

        const actionButton = event.target.closest("button[data-id]");

        if (!actionButton || !supplierTableBody.contains(actionButton)) return;

        const supplierId = Number(actionButton.dataset.id);

        if (!Number.isInteger(supplierId)) return;

        if (actionButton.classList.contains("view-btn")) {
            openSupplierDetails(supplierId);
        }

        else if (actionButton.classList.contains("edit-btn")) {
            openEditSupplier(supplierId);
        }

        else if (actionButton.classList.contains("delete-btn")) {
            deleteSupplier(supplierId);
        }
    });

    /* =========================================
       14. DETAILS MODAL EVENTS
    ========================================= */

    if (closeSupplierModal) {
        closeSupplierModal.addEventListener("click", closeSupplierDetails);
    }

    if (doneSupplierModal) {
        doneSupplierModal.addEventListener("click", closeSupplierDetails);
    }

    if (supplierDetailsModal) {

        supplierDetailsModal.addEventListener("click", function (event) {

            if (event.target === supplierDetailsModal) {
                closeSupplierDetails();
            }
        });
    }

    /* =========================================
       15. ESCAPE KEY
    ========================================= */

    document.addEventListener("keydown", function (event) {

        if (event.key !== "Escape") return;

        if (addSupplierModal?.classList.contains("show")) {
            closeAddSupplier();
        }

        else if (supplierDetailsModal?.classList.contains("show")) {
            closeSupplierDetails();
        }

        else if (editSupplierModal?.classList.contains("show")) {
            closeEditSupplier();
        }
    });

    /* =========================================
       16. INITIALIZE DIRECTORY
    ========================================= */

    loadSuppliers();

});
