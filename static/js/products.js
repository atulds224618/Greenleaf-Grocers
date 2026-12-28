/* =========================================
   GREENLEAF GROCERS
   PRODUCTS PAGE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // ==========================================
    // 1. GET HTML ELEMENTS
    // ==========================================

    const productSearch = document.getElementById("productSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const sortProductsSelect = document.getElementById("sortProducts");

    const productTableBody = document.getElementById("productTableBody");
    const productEmptyRow = document.getElementById("productEmptyRow");

    const productModal = document.getElementById("productModal");
    const productForm = document.getElementById("productForm");

    const openProductModal = document.getElementById("openProductModal");
    const closeProductModal = document.getElementById("closeProductModal");
    const cancelProductModal = document.getElementById("cancelProductModal");

    const productIdInput = document.getElementById("productId");
    const productModalTitle = document.getElementById("productModalTitle");
    const saveProductButton = document.getElementById("saveProductButton");

    const totalProductsElement = document.getElementById("totalProducts");
    const lowStockElement = document.getElementById("lowStockProducts");
    const outOfStockElement = document.getElementById("outOfStockProducts");
    const inventoryValueElement = document.getElementById("totalInventoryValue");
    const inventoryValueNote = document.getElementById("inventoryValueNote");

    const expiryAlertList = document.getElementById("expiryAlertList");
    const expiryAlertCount = document.getElementById("expiryAlertCount");

    let editingRow = null;

    // Save the original Flask URL for adding products.
    const productsUrl = productForm.action;


    // ==========================================
    // 2. CHECK NOTIFICATION SYSTEM
    // ==========================================

    const notifications = window.GreenLeafNotifications;

    if (
        !notifications ||
        typeof notifications.showToast !== "function" ||
        typeof notifications.showConfirm !== "function"
    ) {
        console.error(
            "GreenLeaf notification system not found. Check script loading order."
        );
        return;
    }


    // ==========================================
    // 3. FORM FIELDS
    // ==========================================

    const fields = {
        name: document.getElementById("productName"),
        brand: document.getElementById("productBrand"),
        barcode: document.getElementById("productBarcode"),
        category: document.getElementById("productCategory"),
        purchaseCost: document.getElementById("purchaseCost"),
        sellingPrice: document.getElementById("sellingPrice"),
        mrp: document.getElementById("productMRP"),
        gst: document.getElementById("productGST"),
        stock: document.getElementById("openingStock"),
        unit: document.getElementById("productUnit"),
        reorderLevel: document.getElementById("reorderLevel"),
        reorderQuantity: document.getElementById("reorderQuantity"),
        supplier: document.getElementById("productSupplier"),
        expiry: document.getElementById("productExpiry"),
        status: document.getElementById("productStatus")
    };


    // ==========================================
    // 4. PRODUCT ID GENERATION
    // ==========================================

    function findNextProductNumber() {

        const rows = productTableBody.querySelectorAll(
            "tr[data-product-id]"
        );

        let highestNumber = 0;

        rows.forEach(function (row) {

            const match = (row.dataset.productId || "")
                .match(/GL-PROD-(\d+)/);

            if (match) {
                highestNumber = Math.max(
                    highestNumber,
                    Number(match[1])
                );
            }

        });

        return highestNumber + 1;
    }


    function generateProductId() {

        // Flask generates the actual SKU after saving.
        productIdInput.value = "Auto-generated";

    }


    // ==========================================
    // 5. MODAL AND FORM MANAGEMENT
    // ==========================================

    function setFormMode(isEditing) {

        fields.purchaseCost.required = true;
        fields.sellingPrice.required = true;
        fields.mrp.required = true;
        fields.unit.required = true;
        fields.reorderQuantity.required = true;

    }


    function resetForm() {

        editingRow = null;

        productForm.reset();

        // Restore the Add Product endpoint.
        productForm.action = productsUrl;

        setFormMode(false);

        productModalTitle.textContent = "Add New Product";
        saveProductButton.textContent = "Add Product";

        generateProductId();

    }


    function openModal() {

        resetForm();

        productModal.classList.add("active");

    }


    function closeModal() {

        productModal.classList.remove("active");

    }


    openProductModal.addEventListener("click", openModal);

    closeProductModal.addEventListener("click", closeModal);

    cancelProductModal.addEventListener("click", closeModal);


    productModal.addEventListener("click", function (event) {

        if (event.target === productModal) {
            closeModal();
        }

    });


    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Escape" &&
            productModal.classList.contains("active")
        ) {
            closeModal();
        }

    });


    // ==========================================
    // 6. HELPER FUNCTIONS
    // ==========================================

    function getProductRows() {

        return Array.from(
            productTableBody.querySelectorAll("tr[data-product-id]")
        );

    }


    function getActiveProductRows() {

        return getProductRows().filter(function (row) {

            return row.dataset.status !== "inactive";

        });

    }


    function getNumericValue(value) {

        const number = Number(value);

        return Number.isFinite(number) ? number : 0;

    }


    function formatCurrency(value) {

        return "₹" + value.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    }


    function formatExpiryDate(dateValue) {

        if (!dateValue) {
            return "—";
        }

        const parts = dateValue.split("-").map(Number);

        if (parts.length !== 3 || parts.some(Number.isNaN)) {
            return "—";
        }

        const date = new Date(
            parts[0],
            parts[1] - 1,
            parts[2]
        );

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    }


    function getDateInputValue(displayValue) {

        if (!displayValue || displayValue === "—") {
            return "";
        }

        if (/^\d{4}-\d{2}-\d{2}$/.test(displayValue)) {
            return displayValue;
        }

        const parsedDate = new Date(displayValue);

        if (Number.isNaN(parsedDate.getTime())) {
            return "";
        }

        const year = parsedDate.getFullYear();

        const month = String(
            parsedDate.getMonth() + 1
        ).padStart(2, "0");

        const day = String(parsedDate.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;

    }


    // ==========================================
    // 7. STOCK BADGE
    // ==========================================

    function updateStockBadge(row) {

        const stockCell = row.cells[3];

        stockCell.replaceChildren();

        const badge = document.createElement("span");

        if (row.dataset.status === "inactive") {

            badge.className = "stock-out";
            badge.textContent = "Inactive";

        }

        else {

            const stock = getNumericValue(row.dataset.stock);
            const reorderLevel = getNumericValue(row.dataset.reorder);

            if (stock === 0) {

                badge.className = "stock-out";
                badge.textContent = "Out of stock";

            }

            else if (stock <= reorderLevel) {

                badge.className = "stock-low";
                badge.textContent = stock + " left";

            }

            else {

                badge.className = "stock-good";
                badge.textContent = stock + " in stock";

            }

        }

        stockCell.appendChild(badge);

    }


    // ==========================================
    // 8. PRODUCT SUMMARY CARDS
    // ==========================================

    function updateProductSummary() {

        const activeRows = getActiveProductRows();

        let lowStock = 0;
        let outOfStock = 0;

        let inventoryValue = 0;
        let productsWithCost = 0;
        let productsMissingCost = 0;

        activeRows.forEach(function (row) {

            const stock = getNumericValue(row.dataset.stock);
            const reorderLevel = getNumericValue(row.dataset.reorder);

            if (stock === 0) {
                outOfStock++;
            }

            else if (stock <= reorderLevel) {
                lowStock++;
            }

            const costText = row.dataset.purchaseCost;

            if (
                costText !== undefined &&
                costText.trim() !== "" &&
                Number.isFinite(Number(costText)) &&
                Number(costText) >= 0
            ) {

                inventoryValue += Number(costText) * stock;
                productsWithCost++;

            }

            else {

                productsMissingCost++;

            }

        });


        totalProductsElement.textContent = activeRows.length;
        lowStockElement.textContent = lowStock;
        outOfStockElement.textContent = outOfStock;


        if (productsWithCost === 0) {

            inventoryValueElement.textContent = "—";

            inventoryValueNote.textContent =
                "Add purchase costs to calculate";

        }

        else {

            inventoryValueElement.textContent =
                formatCurrency(inventoryValue);

            inventoryValueNote.textContent =
                productsMissingCost > 0
                    ? "Partial value — some costs missing"
                    : "Purchase cost × current stock";

        }

    }


    // ==========================================
    // 9. SORT PRODUCTS
    // ==========================================

    function sortProducts() {

        const sortValue = sortProductsSelect.value;

        const rows = getProductRows();

        rows.sort(function (a, b) {

            const nameA = a.cells[0].textContent.trim().toLowerCase();
            const nameB = b.cells[0].textContent.trim().toLowerCase();

            const priceA = getNumericValue(
                a.cells[2].textContent.replace(/[^\d.-]/g, "")
            );

            const priceB = getNumericValue(
                b.cells[2].textContent.replace(/[^\d.-]/g, "")
            );

            const stockA = getNumericValue(a.dataset.stock);
            const stockB = getNumericValue(b.dataset.stock);

            let comparison = 0;

            switch (sortValue) {

                case "name-asc":
                    comparison = nameA.localeCompare(nameB);
                    break;

                case "name-desc":
                    comparison = nameB.localeCompare(nameA);
                    break;

                case "price-asc":
                    comparison = priceA - priceB;
                    break;

                case "price-desc":
                    comparison = priceB - priceA;
                    break;

                case "stock-asc":
                    comparison = stockA - stockB;
                    break;

                case "stock-desc":
                    comparison = stockB - stockA;
                    break;

            }

            if (comparison === 0) {

                return (a.dataset.productId || "").localeCompare(
                    b.dataset.productId || "",
                    undefined,
                    { numeric: true }
                );

            }

            return comparison;

        });


        rows.forEach(function (row) {

            productTableBody.insertBefore(row, productEmptyRow);

        });

    }


    // ==========================================
    // 10. SEARCH AND CATEGORY FILTER
    // ==========================================

    function filterProducts() {

        const searchTerm = productSearch.value.toLowerCase().trim();

        const selectedCategory = categoryFilter.value;

        const rows = getProductRows();

        let visibleProducts = 0;

        rows.forEach(function (row) {

            const productName =
                row.cells[0].textContent.toLowerCase();

            const productCategory =
                (row.dataset.category || "").toLowerCase();

            const productId =
                (row.dataset.productId || "").toLowerCase();

            const productBrand =
                (row.dataset.brand || "").toLowerCase();

            const productBarcode =
                (row.dataset.barcode || "").toLowerCase();

            const matchesSearch =
                productName.includes(searchTerm) ||
                productCategory.includes(searchTerm) ||
                productId.includes(searchTerm) ||
                productBrand.includes(searchTerm) ||
                productBarcode.includes(searchTerm);

            const matchesCategory =
                selectedCategory === "" ||
                row.dataset.category === selectedCategory;

            const isVisible = matchesSearch && matchesCategory;

            row.style.display = isVisible ? "" : "none";

            if (isVisible) {
                visibleProducts++;
            }

        });


        productEmptyRow.style.display =
            visibleProducts === 0 ? "" : "none";

        sortProducts();

    }


    productSearch.addEventListener("input", filterProducts);

    categoryFilter.addEventListener("change", filterProducts);

    sortProductsSelect.addEventListener("change", filterProducts);


    // ==========================================
    // 11. EDIT PRODUCT
    // ==========================================

    function startEditingProduct(row) {

        editingRow = row;

        productForm.reset();

        setFormMode(true);

        // Point the form to the Flask Update endpoint.
        const databaseId = row.dataset.dbId;

        if (!databaseId) {
            notifications.showToast(
                "error",
                "Cannot edit product",
                "Database ID is missing for this product."
            );
            return;
        }

        productForm.action =
            `${productsUrl}/${encodeURIComponent(databaseId)}/update`;

        productIdInput.value = row.dataset.productId || "";

        fields.name.value = row.cells[0].textContent.trim();
        fields.category.value = row.dataset.category || "";

        fields.brand.value = row.dataset.brand || "";
        fields.barcode.value = row.dataset.barcode || "";

        fields.sellingPrice.value =
            row.cells[2].textContent
                .replace(/[^\d.-]/g, "")
                .trim();

        fields.purchaseCost.value = row.dataset.purchaseCost || "";
        fields.mrp.value = row.dataset.mrp || "";
        fields.gst.value = row.dataset.gst || "";

        fields.stock.value = row.dataset.stock ?? "0";
        fields.reorderLevel.value = row.dataset.reorder ?? "0";
        fields.reorderQuantity.value = row.dataset.reorderQuantity || "10";

        fields.unit.value = row.dataset.unit || "";
        fields.supplier.value = row.dataset.supplier || "";

        fields.expiry.value =
            row.dataset.expiry ||
            getDateInputValue(row.cells[4].textContent.trim());

        fields.status.value = row.dataset.status || "active";

        productModalTitle.textContent = "Edit Product";
        saveProductButton.textContent = "Save Changes";

        productModal.classList.add("active");

    }


    // ==========================================
    // 12. EXPIRY ALERT SYSTEM
    // ==========================================

    function renderExpiryAlerts() {

        const today = new Date();

        today.setHours(0, 0, 0, 0);

        const alerts = [];

        getActiveProductRows().forEach(function (row) {

            const productName = row.cells[0].textContent.trim();

            const expiryDate = row.dataset.expiry;

            const stock = getNumericValue(row.dataset.stock);

            if (!expiryDate || stock <= 0) {
                return;
            }

            const [year, month, day] = expiryDate.split("-").map(Number);

            const expiry = new Date(year, month - 1, day);

            expiry.setHours(0, 0, 0, 0);

            if (Number.isNaN(expiry.getTime())) {
                return;
            }

            const difference = expiry.getTime() - today.getTime();

            const daysRemaining = Math.round(
                difference / (1000 * 60 * 60 * 24)
            );

            let alertType;
            let label;
            let message;

            if (daysRemaining < 0) {

                alertType = "expired";
                label = "Expired";
                message = "This product has expired.";

            }

            else if (daysRemaining <= 7) {

                alertType = "urgent";

                label = daysRemaining === 0
                    ? "Expires today"
                    : `${daysRemaining} days left`;

                message = "Immediate attention required.";

            }

            else if (daysRemaining <= 30) {

                alertType = "upcoming";
                label = `${daysRemaining} days left`;
                message = "Expiry approaching.";

            }

            else {
                return;
            }

            alerts.push({
                name: productName,
                expiry: expiry,
                days: daysRemaining,
                type: alertType,
                label: label,
                message: message
            });

        });


        const priority = {
            expired: 1,
            urgent: 2,
            upcoming: 3
        };

        alerts.sort(function (a, b) {

            if (priority[a.type] !== priority[b.type]) {
                return priority[a.type] - priority[b.type];
            }

            return a.days - b.days;

        });


        expiryAlertCount.textContent =
            `${alerts.length} ${alerts.length === 1 ? "Alert" : "Alerts"}`;

        expiryAlertList.replaceChildren();


        if (alerts.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.className = "expiry-empty";

            emptyMessage.textContent =
                "No expiry alerts. Your inventory looks good!";

            expiryAlertList.appendChild(emptyMessage);

            return;

        }


        alerts.forEach(function (alert) {

            const alertCard = document.createElement("div");

            alertCard.className =
                `expiry-alert-card ${alert.type}`;

            const details = document.createElement("div");

            details.className = "expiry-alert-details";

            const productTitle = document.createElement("h3");

            productTitle.textContent = alert.name;

            const expiryText = document.createElement("p");

            expiryText.textContent =
                `Expires on ${alert.expiry.toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                })}`;

            const message = document.createElement("span");

            message.textContent = alert.message;

            details.append(productTitle, expiryText, message);

            const status = document.createElement("span");

            status.className = "expiry-status";

            status.textContent = alert.label;

            alertCard.append(details, status);

            expiryAlertList.appendChild(alertCard);

        });

    }


    // ==========================================
    // 13. REFRESH PAGE
    // ==========================================

    function refreshProductPage() {

        getProductRows().forEach(updateStockBadge);

        filterProducts();

        updateProductSummary();

        renderExpiryAlerts();

    }


    // ==========================================
    // 14. DELETE PRODUCT
    // ==========================================

    async function deleteProduct(row) {

        const productName = row.cells[0].textContent.trim();

        const databaseId = row.dataset.dbId;

        if (!databaseId) {
            notifications.showToast(
                "error",
                "Cannot delete product",
                "Database ID is missing for this product."
            );
            return;
        }

        const confirmed = await notifications.showConfirm(
            "Delete this product?",
            `Are you sure you want to permanently delete "${productName}"? This action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        try {

            const response = await fetch(
                `${productsUrl}/${encodeURIComponent(databaseId)}/delete`,
                {
                    method: "POST",
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to delete product.");
            }

            notifications.showToast(
                "success",
                "Product deleted!",
                result.message || `"${productName}" has been removed from your inventory.`
            );

            window.location.reload();

        } catch (error) {

            console.error("Delete Product Error:", error);

            notifications.showToast(
                "error",
                "Could not delete product",
                error.message || "A network error occurred. Please try again."
            );

        }

    }


    // ==========================================
    // 15. EDIT AND DELETE BUTTONS
    // ==========================================

    productTableBody.addEventListener("click", function (event) {

        const clickedButton = event.target.closest("button");

        if (!clickedButton) {
            return;
        }

        const productRow = clickedButton.closest("tr[data-product-id]");

        if (!productRow) {
            return;
        }

        if (clickedButton.classList.contains("edit-btn")) {

            startEditingProduct(productRow);

        }

        else if (clickedButton.classList.contains("delete-btn")) {

            deleteProduct(productRow);

        }

    });


    // ==========================================
    // 16. FORM VALIDATION
    // ==========================================

    function validateProductData(data) {

        if (!data.name) {

            notifications.showToast(
                "error",
                "Product name required",
                "Please enter a product name."
            );

            fields.name.focus();
            return false;
        }


        if (!data.category) {

            notifications.showToast(
                "error",
                "Category required",
                "Please select a product category."
            );

            fields.category.focus();
            return false;
        }


        if (
            data.purchaseCost === "" ||
            !Number.isFinite(Number(data.purchaseCost)) ||
            Number(data.purchaseCost) < 0
        ) {

            notifications.showToast(
                "error",
                "Invalid purchase cost",
                "Please enter a valid purchase cost."
            );

            fields.purchaseCost.focus();
            return false;
        }


        if (
            data.sellingPrice === "" ||
            !Number.isFinite(Number(data.sellingPrice)) ||
            Number(data.sellingPrice) < 0
        ) {

            notifications.showToast(
                "error",
                "Invalid selling price",
                "Please enter a valid selling price."
            );

            fields.sellingPrice.focus();
            return false;
        }


        if (
            data.mrp === "" ||
            !Number.isFinite(Number(data.mrp)) ||
            Number(data.mrp) < Number(data.sellingPrice)
        ) {

            notifications.showToast(
                "error",
                "Invalid MRP",
                "MRP must be equal to or greater than the selling price."
            );

            fields.mrp.focus();
            return false;
        }


        if (
            data.stock === "" ||
            !Number.isInteger(Number(data.stock)) ||
            Number(data.stock) < 0
        ) {

            notifications.showToast(
                "error",
                "Invalid stock",
                "Stock must be a non-negative whole number."
            );

            fields.stock.focus();
            return false;
        }


        if (
            data.reorderLevel === "" ||
            !Number.isInteger(Number(data.reorderLevel)) ||
            Number(data.reorderLevel) < 0
        ) {

            notifications.showToast(
                "error",
                "Invalid reorder level",
                "Reorder level must be a non-negative whole number."
            );

            fields.reorderLevel.focus();
            return false;
        }


        if (
            data.reorderQuantity === "" ||
            !Number.isInteger(Number(data.reorderQuantity)) ||
            Number(data.reorderQuantity) < 1
        ) {

            notifications.showToast(
                "error",
                "Invalid reorder quantity",
                "Reorder quantity must be at least 1."
            );

            fields.reorderQuantity.focus();
            return false;
        }


        if (!data.unit) {

            notifications.showToast(
                "error",
                "Unit required",
                "Please select a unit of measure."
            );

            fields.unit.focus();
            return false;
        }


        if (
            data.gst !== "" &&
            (
                !Number.isFinite(Number(data.gst)) ||
                Number(data.gst) < 0 ||
                Number(data.gst) > 100
            )
        ) {

            notifications.showToast(
                "error",
                "Invalid GST",
                "Please select a valid GST percentage."
            );

            fields.gst.focus();
            return false;
        }


        if (!["active", "inactive"].includes(data.status)) {

            notifications.showToast(
                "error",
                "Invalid status",
                "Please select a valid product status."
            );

            fields.status.focus();
            return false;
        }

        return true;

    }


    // ==========================================
    // 17. ADD OR UPDATE PRODUCT
    // ==========================================

    productForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const productData = {

            productId: productIdInput.value,

            name: fields.name.value.trim(),
            brand: fields.brand.value.trim(),
            barcode: fields.barcode.value.trim(),
            category: fields.category.value,

            purchaseCost: fields.purchaseCost.value,
            sellingPrice: fields.sellingPrice.value,
            mrp: fields.mrp.value,
            gst: fields.gst.value || "0",

            stock: fields.stock.value,
            unit: fields.unit.value,
            reorderLevel: fields.reorderLevel.value,
            reorderQuantity: fields.reorderQuantity.value,

            supplier: fields.supplier.value,
            expiry: fields.expiry.value,
            status: fields.status.value

        };


        if (!validateProductData(productData)) {
            return;
        }


        const isEditing = Boolean(editingRow);

        saveProductButton.disabled = true;

        saveProductButton.textContent =
            isEditing ? "Saving..." : "Adding...";


        try {

            const response = await fetch(productForm.action, {

                method: "POST",

                body: new FormData(productForm),

                headers: {
                    "Accept": "application/json"
                }

            });


            const result = await response.json();


            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Unable to save the product."
                );

            }


            notifications.showToast(
                "success",
                isEditing ? "Product updated!" : "Product added!",
                result.message || (
                    isEditing
                        ? "Your product details have been updated successfully."
                        : "The new product has been added to your inventory."
                )
            );


            closeModal();

            window.location.reload();


        } catch (error) {

            console.error("Save Product Error:", error);

            notifications.showToast(
                "error",
                "Could not save product",
                error.message || "A network error occurred. Please try again."
            );

        } finally {

            saveProductButton.disabled = false;

            saveProductButton.textContent =
                isEditing ? "Save Changes" : "Add Product";

        }

    });


    // ==========================================
    // 18. INITIALIZE DATABASE PRODUCTS
    // ==========================================

    getProductRows().forEach(function (row) {

        if (!row.dataset.status) {
            row.dataset.status = "active";
        }

        if (!row.dataset.stock) {
            row.dataset.stock = "0";
        }

        if (!row.dataset.reorder) {
            row.dataset.reorder = "0";
        }

        if (!row.dataset.expiry) {
            row.dataset.expiry = getDateInputValue(
                row.cells[4].textContent.trim()
            );
        }

        updateStockBadge(row);

    });


    // ==========================================
    // 19. INITIALIZE PAGE
    // ==========================================

    refreshProductPage();

});