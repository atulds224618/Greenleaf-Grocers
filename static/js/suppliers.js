
/* =========================================
   GREENLEAF GROCERS
   SUPPLIERS PAGE JAVASCRIPT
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


    // Currently editing supplier ID
    let editingSupplierId = null;


    // Previously focused element
    let previousFocusedElement = null;


    // Check essential elements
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
       2. NOTIFICATION SYSTEM
    ========================================= */

    const notifications = window.GreenLeafNotifications;


    // Display toast notifications
    function showSupplierToast(type, title, message) {

        if (
            notifications &&
            typeof notifications.showToast === "function"
        ) {

            notifications.showToast(type, title, message);

        } else {

            console.error(
                "GreenLeaf Notifications: showToast() is unavailable."
            );

        }

    }


    // Display confirmation dialog
    function showSupplierConfirm(title, message) {

        if (
            notifications &&
            typeof notifications.showConfirm === "function"
        ) {

            return notifications.showConfirm(title, message);

        }

        console.error(
            "GreenLeaf Notifications: showConfirm() is unavailable."
        );

        return Promise.resolve(false);

    }



    /* =========================================
       3. SUPPLIER MOCK DATA
    ========================================= */

    let suppliers = [

        {
            id: 1,
            name: "FreshFarm Ltd.",
            contactPerson: "Rahul Sharma",
            category: "Vegetables",
            phone: "98765XXXXX",
            email: "freshfarm@example.com",
            address: "Solan, Himachal Pradesh",
            products: 12,
            productItems: [
                "Fresh Tomatoes",
                "Potatoes",
                "Onions",
                "Green Peas"
            ],
            status: "Active"
        },

        {
            id: 2,
            name: "DairyFresh Co.",
            contactPerson: "Amit Verma",
            category: "Dairy",
            phone: "98765XXXXX",
            email: "dairyfresh@example.com",
            address: "Shimla, Himachal Pradesh",
            products: 8,
            productItems: [
                "Full Cream Milk",
                "Fresh Paneer",
                "Butter",
                "Cheese"
            ],
            status: "Active"
        },

        {
            id: 3,
            name: "GrainWorld",
            contactPerson: "Suresh Kumar",
            category: "Grains",
            phone: "98765XXXXX",
            email: "grainworld@example.com",
            address: "Chandigarh, India",
            products: 15,
            productItems: [
                "Basmati Rice",
                "Wheat Flour",
                "Toor Dal",
                "Chana Dal"
            ],
            status: "Active"
        },

        {
            id: 4,
            name: "DailyNeeds",
            contactPerson: "Priya Mehta",
            category: "FMCG",
            phone: "98765XXXXX",
            email: "dailyneeds@example.com",
            address: "Baddi, Himachal Pradesh",
            products: 10,
            productItems: [
                "Bathing Soap",
                "Dishwashing Liquid",
                "Laundry Detergent",
                "Toothpaste"
            ],
            status: "Inactive"
        }

    ];



    /* =========================================
       4. HELPER FUNCTIONS
    ========================================= */


    // Escape HTML to prevent HTML injection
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


    // Generate next unique supplier ID
    function getNextSupplierId() {

        return suppliers.length > 0
            ? Math.max(...suppliers.map(supplier => supplier.id)) + 1
            : 1;

    }


    // Restore keyboard focus
    function restorePreviousFocus() {

        if (
            previousFocusedElement &&
            document.contains(previousFocusedElement)
        ) {

            previousFocusedElement.focus();

        }

        previousFocusedElement = null;

    }


    // Update supplier count
    function updateSupplierCount(count) {

        supplierCount.textContent =
            `${count} ${count === 1 ? "Supplier" : "Suppliers"}`;

    }


    // Validate email
    function isValidEmail(email) {

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        return emailPattern.test(email);

    }


    // Validate phone number
    function isValidPhone(phone) {

        const phoneDigits = phone.replace(/\D/g, "");

        return phoneDigits.length >= 10 && phoneDigits.length <= 15;

    }


    // Update modal visibility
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



    /* =========================================
       5. UPDATE SUMMARY CARDS
    ========================================= */

    function updateSummaryCards() {

        const total = suppliers.length;


        const active = suppliers.filter(function (supplier) {

            return supplier.status === "Active";

        }).length;


        const inactive = suppliers.filter(function (supplier) {

            return supplier.status === "Inactive";

        }).length;


        const totalProducts = suppliers.reduce(function (sum, supplier) {

            return sum + supplier.products;

        }, 0);


        totalSuppliersElement.textContent = total;
        activeSuppliersElement.textContent = active;
        inactiveSuppliersElement.textContent = inactive;
        totalProductsElement.textContent = totalProducts;

    }



    /* =========================================
       6. DISPLAY SUPPLIER TABLE
    ========================================= */

    function displaySuppliers(supplierList) {

        supplierTableBody.innerHTML = "";


        // Empty search results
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


        // Generate supplier rows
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

                <td>${supplier.products}</td>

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
       7. SEARCH SUPPLIERS
    ========================================= */

    function searchSuppliers() {

        const searchValue = supplierSearch.value.trim().toLowerCase();


        const filteredSuppliers = suppliers.filter(function (supplier) {

            return (

                supplier.name.toLowerCase().includes(searchValue) ||

                supplier.category.toLowerCase().includes(searchValue) ||

                supplier.phone.toLowerCase().includes(searchValue) ||

                supplier.contactPerson.toLowerCase().includes(searchValue) ||

                supplier.email.toLowerCase().includes(searchValue) ||

                supplier.address.toLowerCase().includes(searchValue)

            );

        });


        displaySuppliers(filteredSuppliers);

    }


    supplierSearch.addEventListener("input", searchSuppliers);



    /* =========================================
       8. ADD SUPPLIER FUNCTIONALITY
    ========================================= */


    // Open Add Supplier Modal
    function openAddSupplier() {

        if (!addSupplierModal || !addSupplierForm) {

            console.error("Add Supplier modal HTML is missing.");
            return;

        }


        previousFocusedElement = document.activeElement;

        addSupplierForm.reset();

        showModal(addSupplierModal);


        const nameInput = document.getElementById("addSupplierName");

        if (nameInput) nameInput.focus();

    }



    // Close Add Supplier Modal
    function closeAddSupplier() {

        if (!addSupplierModal) return;

        hideModal(addSupplierModal);

        if (addSupplierForm) {
            addSupplierForm.reset();
        }

        restorePreviousFocus();

    }



    // Save New Supplier
    function saveNewSupplier(event) {

        event.preventDefault();


        const nameInput = document.getElementById("addSupplierName");
        const contactInput = document.getElementById("addSupplierContactPerson");
        const phoneInput = document.getElementById("addSupplierPhone");
        const emailInput = document.getElementById("addSupplierEmail");
        const addressInput = document.getElementById("addSupplierAddress");
        const categoryInput = document.getElementById("addSupplierCategory");
        const statusInput = document.getElementById("addSupplierStatus");


        // Check required form elements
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
        const category = categoryInput.value.trim();
        const status = statusInput.value;


        // Validate required fields
        if (
            !name ||
            !contactPerson ||
            !phone ||
            !email ||
            !address ||
            !category ||
            !["Active", "Inactive"].includes(status)
        ) {

            showSupplierToast(
                "warning",
                "Missing Information",
                "Please fill in all supplier details correctly."
            );

            return;

        }


        // Validate email
        if (!isValidEmail(email)) {

            showSupplierToast(
                "error",
                "Invalid Email",
                "Please enter a valid email address."
            );

            emailInput.focus();
            return;

        }


        // Validate phone
        if (!isValidPhone(phone)) {

            showSupplierToast(
                "error",
                "Invalid Phone Number",
                "Please enter a valid phone number containing 10 to 15 digits."
            );

            phoneInput.focus();
            return;

        }


        // Create new supplier
        const newSupplier = {

            id: getNextSupplierId(),
            name: name,
            contactPerson: contactPerson,
            phone: phone,
            email: email,
            address: address,
            category: category,
            products: 0,
            productItems: [],
            status: status

        };


        suppliers.push(newSupplier);


        // Refresh directory
        supplierSearch.value = "";

        searchSuppliers();
        updateSummaryCards();


        closeAddSupplier();


        // Success notification
        showSupplierToast(
            "success",
            "Supplier Added",
            `${newSupplier.name} has been added successfully.`
        );

    }



    // Add Supplier events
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
       9. SUPPLIER DETAILS MODAL
    ========================================= */


    // Display supplier's mock product list
    function displaySupplierProducts(supplier) {

        const productsList = document.getElementById(
            "modalSupplierProductsList"
        );

        const productCount = document.getElementById(
            "modalSupplierProductCount"
        );

        const emptyMessage = document.getElementById(
            "emptySupplierProducts"
        );


        if (!productsList || !productCount || !emptyMessage) {

            console.error("Supplier product section elements are missing.");
            return;

        }


        const productItems = supplier.productItems || [];


        // Clear previous supplier products
        productsList.innerHTML = "";


        // Update displayed sample product count
        productCount.textContent =
            `${productItems.length} Sample ${productItems.length === 1 ? "Product" : "Products"}`;


        // Handle empty product list
        if (productItems.length === 0) {

            emptyMessage.hidden = false;
            return;

        }


        emptyMessage.hidden = true;


        // Generate product items
        productItems.forEach(function (productName) {

            const productItem = document.createElement("div");

            productItem.className = "supplier-product-item";

            productItem.innerHTML = `
                <div class="supplier-product-icon">
                    <i class="fa-solid fa-box"></i>
                </div>

                <span class="supplier-product-name">
                    ${escapeHTML(productName)}
                </span>
            `;

            productsList.appendChild(productItem);

        });

    }



    // Open Supplier Details Modal
    function openSupplierDetails(supplierId) {

        const supplier = suppliers.find(function (item) {
            return item.id === supplierId;
        });


        if (!supplier || !supplierDetailsModal) return;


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


        if (avatar) {
            avatar.textContent = supplier.name.charAt(0).toUpperCase();
        }

        if (nameElement) {
            nameElement.textContent = supplier.name;
        }

        if (idElement) {
            idElement.textContent = "SUP-" + String(supplier.id).padStart(3, "0");
        }

        if (categoryElement) {
            categoryElement.textContent = supplier.category;
        }

        if (phoneElement) {
            phoneElement.textContent = supplier.phone;
        }

        if (productsElement) {
            productsElement.textContent = supplier.products;
        }

        if (statusElement) {

            statusElement.textContent = supplier.status;

            statusElement.className = "supplier-status " +
                (supplier.status === "Active"
                    ? "active-status"
                    : "inactive-status");

        }

        if (contactElement) {
            contactElement.textContent = supplier.contactPerson || "Not provided";
        }

        if (emailElement) {
            emailElement.textContent = supplier.email || "Not provided";
        }

        if (addressElement) {
            addressElement.textContent = supplier.address || "Not provided";
        }


        // Display supplier's mock products
        displaySupplierProducts(supplier);


        previousFocusedElement = document.activeElement;

        showModal(supplierDetailsModal);


        if (closeSupplierModal) {
            closeSupplierModal.focus();
        }

    }



    // Close Supplier Details Modal
    function closeSupplierDetails() {

        if (!supplierDetailsModal) return;

        hideModal(supplierDetailsModal);

        restorePreviousFocus();

    }



    /* =========================================
       10. EDIT SUPPLIER FUNCTIONALITY
    ========================================= */


    // Open Edit Supplier Modal
    function openEditSupplier(supplierId) {

        const supplier = suppliers.find(function (item) {
            return item.id === supplierId;
        });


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
            !productsInput ||
            !statusInput
        ) {

            console.error("Edit Supplier form fields are missing.");
            return;

        }


        editingSupplierId = supplierId;


        // Populate all Edit form fields
        nameInput.value = supplier.name;
        contactInput.value = supplier.contactPerson || "";
        categoryInput.value = supplier.category;
        phoneInput.value = supplier.phone;
        emailInput.value = supplier.email || "";
        addressInput.value = supplier.address || "";
        productsInput.value = supplier.products;
        statusInput.value = supplier.status;


        previousFocusedElement = document.activeElement;

        showModal(editSupplierModal);

        nameInput.focus();

    }



    // Close Edit Supplier Modal
    function closeEditSupplier() {

        if (!editSupplierModal) return;

        hideModal(editSupplierModal);

        editingSupplierId = null;


        if (editSupplierForm) {
            editSupplierForm.reset();
        }


        restorePreviousFocus();

    }



    // Save Edited Supplier
    function saveEditedSupplier(event) {

        event.preventDefault();


        if (editingSupplierId === null) return;


        const supplier = suppliers.find(function (item) {
            return item.id === editingSupplierId;
        });


        if (!supplier) return;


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
            !productsInput ||
            !statusInput
        ) {

            console.error("Edit Supplier form fields are missing.");
            return;

        }


        const updatedName = nameInput.value.trim();
        const updatedContactPerson = contactInput.value.trim();
        const updatedCategory = categoryInput.value.trim();
        const updatedPhone = phoneInput.value.trim();
        const updatedEmail = emailInput.value.trim();
        const updatedAddress = addressInput.value.trim();
        const updatedProducts = Number(productsInput.value);
        const updatedStatus = statusInput.value;


        // Validate required fields
        if (
            !updatedName ||
            !updatedContactPerson ||
            !updatedCategory ||
            !updatedPhone ||
            !updatedEmail ||
            !updatedAddress ||
            productsInput.value.trim() === "" ||
            !Number.isInteger(updatedProducts) ||
            updatedProducts < 0 ||
            !["Active", "Inactive"].includes(updatedStatus)
        ) {

            showSupplierToast(
                "warning",
                "Invalid Information",
                "Please enter valid supplier information."
            );

            return;

        }


        // Validate email
        if (!isValidEmail(updatedEmail)) {

            showSupplierToast(
                "error",
                "Invalid Email",
                "Please enter a valid email address."
            );

            emailInput.focus();
            return;

        }


        // Validate phone
        if (!isValidPhone(updatedPhone)) {

            showSupplierToast(
                "error",
                "Invalid Phone Number",
                "Please enter a valid phone number containing 10 to 15 digits."
            );

            phoneInput.focus();
            return;

        }


        // Update supplier object
        supplier.name = updatedName;
        supplier.contactPerson = updatedContactPerson;
        supplier.category = updatedCategory;
        supplier.phone = updatedPhone;
        supplier.email = updatedEmail;
        supplier.address = updatedAddress;
        supplier.products = updatedProducts;
        supplier.status = updatedStatus;


        // Refresh table and summary cards
        searchSuppliers();
        updateSummaryCards();


        closeEditSupplier();


        // Success notification
        showSupplierToast(
            "success",
            "Supplier Updated",
            `${supplier.name} has been updated successfully.`
        );

    }



    // Edit Supplier events
    if (editSupplierForm) {

        editSupplierForm.addEventListener(
            "submit",
            saveEditedSupplier
        );

    }

    if (closeEditSupplierModal) {

        closeEditSupplierModal.addEventListener(
            "click",
            closeEditSupplier
        );

    }

    if (cancelEditSupplier) {

        cancelEditSupplier.addEventListener(
            "click",
            closeEditSupplier
        );

    }

    if (editSupplierModal) {

        editSupplierModal.addEventListener("click", function (event) {

            if (event.target === editSupplierModal) {
                closeEditSupplier();
            }

        });

    }



    /* =========================================
       11. DELETE SUPPLIER FUNCTIONALITY
    ========================================= */

    async function deleteSupplier(supplierId) {

        const supplier = suppliers.find(function (item) {
            return item.id === supplierId;
        });


        if (!supplier) return;


        // Show custom confirmation dialog
        const confirmation = await showSupplierConfirm(
            "Delete Supplier?",
            `Are you sure you want to delete "${supplier.name}"? This action cannot be undone.`
        );


        // Stop if user cancels
        if (!confirmation) return;


        // Remove supplier
        suppliers = suppliers.filter(function (item) {
            return item.id !== supplierId;
        });


        // Refresh directory and summary
        searchSuppliers();
        updateSummaryCards();


        // Success notification
        showSupplierToast(
            "success",
            "Supplier Deleted",
            `${supplier.name} has been deleted successfully.`
        );

    }



    /* =========================================
       12. SUPPLIER TABLE ACTION HANDLING
    ========================================= */

    supplierTableBody.addEventListener("click", function (event) {

        const actionButton = event.target.closest("button[data-id]");


        if (!actionButton || !supplierTableBody.contains(actionButton)) return;


        const supplierId = Number(actionButton.dataset.id);


        if (!Number.isInteger(supplierId)) return;


        // VIEW SUPPLIER
        if (actionButton.classList.contains("view-btn")) {

            openSupplierDetails(supplierId);

        }


        // EDIT SUPPLIER
        else if (actionButton.classList.contains("edit-btn")) {

            openEditSupplier(supplierId);

        }


        // DELETE SUPPLIER
        else if (actionButton.classList.contains("delete-btn")) {

            deleteSupplier(supplierId);

        }

    });



    /* =========================================
       13. SUPPLIER DETAILS MODAL EVENTS
    ========================================= */

    if (closeSupplierModal) {

        closeSupplierModal.addEventListener(
            "click",
            closeSupplierDetails
        );

    }

    if (doneSupplierModal) {

        doneSupplierModal.addEventListener(
            "click",
            closeSupplierDetails
        );

    }

    if (supplierDetailsModal) {

        supplierDetailsModal.addEventListener("click", function (event) {

            if (event.target === supplierDetailsModal) {
                closeSupplierDetails();
            }

        });

    }



    /* =========================================
       14. ESCAPE KEY HANDLING
    ========================================= */

    document.addEventListener("keydown", function (event) {

        if (event.key !== "Escape") return;


        if (
            addSupplierModal &&
            addSupplierModal.classList.contains("show")
        ) {

            closeAddSupplier();

        }

        else if (
            supplierDetailsModal &&
            supplierDetailsModal.classList.contains("show")
        ) {

            closeSupplierDetails();

        }

        else if (
            editSupplierModal &&
            editSupplierModal.classList.contains("show")
        ) {

            closeEditSupplier();

        }

    });



    /* =========================================
       15. INITIALIZE SUPPLIER DIRECTORY
    ========================================= */

    displaySuppliers(suppliers);

    updateSummaryCards();


});
