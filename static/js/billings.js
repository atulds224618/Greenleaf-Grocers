/* =========================================
   GREENLEAF GROCERS
   BILLING PAGE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* =========================================
       1. INITIALIZE ELEMENTS
    ========================================= */

    // Product search
    const productSearch = document.getElementById("productSearch");
    const productGrid = document.getElementById("productGrid");
    const productCount = document.getElementById("productCount");
    const emptyProducts = document.getElementById("emptyProducts");

    // Category filter
    const categoryFilter = document.getElementById("categoryFilter");
    const categoryButtons = document.querySelectorAll(".category-button");

    // Product cards
    const productCards = document.querySelectorAll(".product-card");

    // Cart elements
    const cartItems = document.getElementById("cartItems");
    const emptyCart = document.getElementById("emptyCart");
    const cartItemCount = document.getElementById("cartItemCount");
    const clearCartButton = document.getElementById("clearCartButton");

    // Customer details
    const customerName = document.getElementById("customerName");
    const customerPhone = document.getElementById("customerPhone");

    // Billing calculation elements
    const subtotalAmount = document.getElementById("subtotalAmount");
    const discountType = document.getElementById("discountType");
    const discountValue = document.getElementById("discountValue");
    const discountAmount = document.getElementById("discountAmount");
    const gstAmount = document.getElementById("gstAmount");
    const grandTotal = document.getElementById("grandTotal");

    // Payment elements
    const paymentOptions = document.querySelectorAll(
        'input[name="paymentMethod"]'
    );

    const paymentOptionLabels = document.querySelectorAll(".payment-option");

    // Checkout buttons
    const previewInvoiceButton = document.getElementById("previewInvoiceButton");
    const completeSaleButton = document.getElementById("completeSaleButton");
    const newSaleButton = document.getElementById("newSaleButton");

    // Invoice modal elements
    const invoiceModal = document.getElementById("invoiceModal");
    const closeInvoiceModal = document.getElementById("closeInvoiceModal");
    const closeInvoiceButton = document.getElementById("closeInvoiceButton");
    const printInvoiceButton = document.getElementById("printInvoiceButton");

    // Invoice details
    const invoiceNumber = document.getElementById("invoiceNumber");
    const invoiceDate = document.getElementById("invoiceDate");
    const invoiceCustomer = document.getElementById("invoiceCustomer");
    const invoicePhone = document.getElementById("invoicePhone");
    const invoiceItems = document.getElementById("invoiceItems");
    const invoiceSubtotal = document.getElementById("invoiceSubtotal");
    const invoiceDiscount = document.getElementById("invoiceDiscount");
    const invoiceGst = document.getElementById("invoiceGst");
    const invoiceGrandTotal = document.getElementById("invoiceGrandTotal");
    const invoicePayment = document.getElementById("invoicePayment");

    // Store cart products
    const cart = new Map();

    let selectedCategory = "All";
    let invoiceCounter = 1;
    let saleCompleted = false;


    /* =========================================
       1.1 INITIALIZE NOTIFICATION SYSTEM
    ========================================= */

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


    /* =========================================
       2. DISPLAY CURRENT DATE
    ========================================= */

    const currentDate = document.getElementById("currentDate");

    if (currentDate) {

        const today = new Date();

        currentDate.textContent = today.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    }


    /* =========================================
       3. PRODUCT SEARCH & CATEGORY FILTER
    ========================================= */

    function filterProducts() {

        const searchText = productSearch.value.trim().toLowerCase();

        let visibleProducts = 0;

        productCards.forEach(function (card) {

            const productName = card.dataset.name.toLowerCase();
            const productId = card.dataset.id.toLowerCase();
            const productBarcode = card.dataset.barcode.toLowerCase();
            const productCategory = card.dataset.category.toLowerCase();

            const matchesSearch =
                productName.includes(searchText) ||
                productId.includes(searchText) ||
                productBarcode.includes(searchText);

            const matchesCategory =
                selectedCategory === "All" ||
                productCategory === selectedCategory.toLowerCase();

            if (matchesSearch && matchesCategory) {

                card.hidden = false;
                visibleProducts++;

            } else {

                card.hidden = true;

            }

        });

        productCount.textContent =
            visibleProducts +
            (visibleProducts === 1 ? " Product" : " Products");

        emptyProducts.hidden = visibleProducts !== 0;
        productGrid.hidden = visibleProducts === 0;

    }


    /* =========================================
       4. SEARCH INPUT EVENT
    ========================================= */

    productSearch.addEventListener("input", function () {

        filterProducts();

    });


    /* =========================================
       5. CATEGORY BUTTON EVENTS
    ========================================= */

    categoryFilter.addEventListener("click", function (event) {

        const clickedButton = event.target.closest(".category-button");

        if (!clickedButton) {
            return;
        }

        selectedCategory = clickedButton.dataset.category;

        categoryButtons.forEach(function (button) {

            button.classList.remove("active");

        });

        clickedButton.classList.add("active");

        filterProducts();

    });


    /* =========================================
       6. FORMAT CURRENCY
    ========================================= */

    function formatCurrency(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);

    }


    /* =========================================
       7. ROUND MONEY
    ========================================= */

    function roundMoney(amount) {

        return Math.round((amount + Number.EPSILON) * 100) / 100;

    }


    /* =========================================
       8. CREATE CART BUTTON
    ========================================= */

    function createCartButton(text, className, action, label) {

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = text;
        button.className = className;
        button.dataset.action = action;
        button.setAttribute("aria-label", label);

        return button;

    }


    /* =========================================
       9. CALCULATE BILL
    ========================================= */

    function calculateBill() {

        let subtotal = 0;

        cart.forEach(function (item) {

            subtotal += item.price * item.quantity;

        });

        subtotal = roundMoney(subtotal);

        let enteredDiscount = Number(discountValue.value) || 0;

        enteredDiscount = Math.max(0, enteredDiscount);

        let discount = 0;

        if (discountType.value === "percent") {

            enteredDiscount = Math.min(enteredDiscount, 100);

            discount = subtotal * enteredDiscount / 100;

        } else {

            discount = Math.min(enteredDiscount, subtotal);

        }

        discount = roundMoney(discount);

        let totalGst = 0;

        cart.forEach(function (item) {

            const itemSubtotal = item.price * item.quantity;

            const itemDiscount = subtotal > 0
                ? discount * (itemSubtotal / subtotal)
                : 0;

            const taxableAmount = itemSubtotal - itemDiscount;

            const itemGst = taxableAmount * item.gst / 100;

            totalGst += itemGst;

        });

        totalGst = roundMoney(totalGst);

        const finalTotal = roundMoney(
            subtotal - discount + totalGst
        );

        return {
            subtotal: subtotal,
            discount: discount,
            gst: totalGst,
            grandTotal: finalTotal
        };

    }


    /* =========================================
       10. UPDATE BILL DISPLAY
    ========================================= */

    function updateBillCalculations() {

        const bill = calculateBill();

        subtotalAmount.textContent =
            formatCurrency(bill.subtotal);

        discountAmount.textContent =
            formatCurrency(bill.discount);

        gstAmount.textContent =
            formatCurrency(bill.gst);

        grandTotal.textContent =
            formatCurrency(bill.grandTotal);

    }


    /* =========================================
       11. UPDATE CHECKOUT BUTTONS
    ========================================= */

    function updateCheckoutButtons() {

        const hasProducts = cart.size > 0;

        previewInvoiceButton.disabled =
            !hasProducts;

        completeSaleButton.disabled =
            !hasProducts || saleCompleted;

    }


    /* =========================================
       12. RENDER CART
    ========================================= */

    function renderCart() {

        cartItems.innerHTML = "";

        let totalQuantity = 0;

        cart.forEach(function (item) {

            totalQuantity += item.quantity;

        });

        cartItemCount.textContent =
            totalQuantity +
            (totalQuantity === 1 ? " item" : " items");

        if (cart.size === 0) {

            cartItems.appendChild(emptyCart);
            emptyCart.hidden = false;

            updateBillCalculations();
            updateCheckoutButtons();

            return;

        }

        emptyCart.hidden = true;

        cart.forEach(function (item) {

            const cartRow = document.createElement("div");
            cartRow.className = "cart-item";
            cartRow.dataset.id = item.id;

            // Product information
            const productInfo = document.createElement("div");
            productInfo.className = "cart-item-info";

            const productName = document.createElement("h4");
            productName.textContent = item.name;

            const productId = document.createElement("p");
            productId.textContent = item.id;

            productInfo.appendChild(productName);
            productInfo.appendChild(productId);

            // Quantity controls
            const quantityControls = document.createElement("div");
            quantityControls.className = "cart-quantity-controls";

            const decreaseButton = createCartButton(
                "−",
                "quantity-button decrease-button",
                "decrease",
                "Decrease quantity"
            );

            const quantityText = document.createElement("span");
            quantityText.className = "quantity-value";
            quantityText.textContent = item.quantity;

            const increaseButton = createCartButton(
                "+",
                "quantity-button increase-button",
                "increase",
                "Increase quantity"
            );

            if (item.quantity >= item.stock) {
                increaseButton.disabled = true;
            }

            quantityControls.appendChild(decreaseButton);
            quantityControls.appendChild(quantityText);
            quantityControls.appendChild(increaseButton);

            // Product total
            const productTotal = document.createElement("strong");
            productTotal.className = "cart-item-total";

            productTotal.textContent =
                formatCurrency(item.price * item.quantity);

            // Remove button
            const removeButton = createCartButton(
                "×",
                "remove-cart-item",
                "remove",
                "Remove " + item.name
            );

            cartRow.appendChild(productInfo);
            cartRow.appendChild(quantityControls);
            cartRow.appendChild(productTotal);
            cartRow.appendChild(removeButton);

            cartItems.appendChild(cartRow);

        });

        updateBillCalculations();
        updateCheckoutButtons();

    }


    /* =========================================
       13. ADD PRODUCT TO CART
    ========================================= */

    function addToCart(card) {

        if (saleCompleted) {

            notifications.showToast(
                "warning",
                "Sale Already Completed",
                "Please start a new sale before adding more products."
            );

            return;
        }

        const productId = card.dataset.id;
        const productName = card.dataset.name;
        const productPrice = Number(card.dataset.price);
        const productStock = Number(card.dataset.stock);
        const productGst = Number(card.dataset.gst);

        const existingProduct = cart.get(productId);

        const currentQuantity = existingProduct
            ? existingProduct.quantity
            : 0;

        if (currentQuantity >= productStock) {

            notifications.showToast(
                "warning",
                "Stock Limit Reached",
                "Maximum available stock reached for " + productName + "."
            );

            return;

        }

        if (existingProduct) {

            existingProduct.quantity++;

        } else {

            cart.set(productId, {

                id: productId,
                name: productName,
                price: productPrice,
                stock: productStock,
                gst: productGst,
                quantity: 1

            });

        }

        renderCart();

    }


    /* =========================================
       14. PRODUCT ADD BUTTON EVENT
    ========================================= */

    productGrid.addEventListener("click", function (event) {

        const addButton = event.target.closest(".add-product-button");

        if (!addButton || addButton.disabled) {
            return;
        }

        const productCard = addButton.closest(".product-card");

        if (!productCard) {
            return;
        }

        addToCart(productCard);

    });


    /* =========================================
       15. CART QUANTITY & REMOVE EVENTS
    ========================================= */

    cartItems.addEventListener("click", function (event) {

        const clickedButton = event.target.closest("button[data-action]");

        if (!clickedButton) {
            return;
        }

        if (saleCompleted) {
            return;
        }

        const cartRow = clickedButton.closest(".cart-item");

        if (!cartRow) {
            return;
        }

        const productId = cartRow.dataset.id;
        const action = clickedButton.dataset.action;

        const item = cart.get(productId);

        if (!item) {
            return;
        }

        if (action === "increase") {

            if (item.quantity < item.stock) {

                item.quantity++;

            } else {

                notifications.showToast(
                    "warning",
                    "Stock Limit Reached",
                    "Maximum available stock reached for " + item.name + "."
                );

            }

        } else if (action === "decrease") {

            item.quantity--;

            if (item.quantity <= 0) {
                cart.delete(productId);
            }

        } else if (action === "remove") {

            cart.delete(productId);

            notifications.showToast(
                "success",
                "Product Removed",
                item.name + " has been removed from the cart."
            );

        }

        renderCart();

    });


    /* =========================================
       16. CLEAR ENTIRE CART
    ========================================= */

    clearCartButton.addEventListener("click", async function () {

        if (cart.size === 0 || saleCompleted) {
            return;
        }

        const confirmClear = await notifications.showConfirm(
            "Clear Entire Cart",
            "Are you sure you want to clear all products from the cart?"
        );

        if (!confirmClear) {
            return;
        }

        cart.clear();

        renderCart();

        notifications.showToast(
            "success",
            "Cart Cleared",
            "All products have been removed from the cart."
        );

    });


    /* =========================================
       17. DISCOUNT INPUT EVENTS
    ========================================= */

    discountValue.addEventListener("input", function () {

        updateBillCalculations();

    });

    discountType.addEventListener("change", function () {

        updateBillCalculations();

    });


    /* =========================================
       18. PAYMENT METHOD SELECTION
    ========================================= */

    paymentOptions.forEach(function (radio) {

        radio.addEventListener("change", function () {

            paymentOptionLabels.forEach(function (label) {

                label.classList.remove("selected");

            });

            const selectedLabel = radio.closest(".payment-option");

            if (selectedLabel) {
                selectedLabel.classList.add("selected");
            }

        });

    });


    /* =========================================
       19. CUSTOMER VALIDATION
    ========================================= */

    function validateCustomerDetails() {

        const phone = customerPhone.value.trim();

        if (phone !== "" && !/^\d{10}$/.test(phone)) {

            notifications.showToast(
                "error",
                "Invalid Phone Number",
                "Please enter a valid 10-digit customer phone number."
            );

            customerPhone.focus();

            return false;

        }

        return true;

    }


    /* =========================================
       20. GET SELECTED PAYMENT METHOD
    ========================================= */

    function getSelectedPaymentMethod() {

        const selectedPayment = document.querySelector(
            'input[name="paymentMethod"]:checked'
        );

        return selectedPayment ? selectedPayment.value : "Cash";

    }


    /* =========================================
       21. GENERATE INVOICE NUMBER
    ========================================= */

    function generateInvoiceNumber() {

        const today = new Date();

        const datePart =
            today.getFullYear().toString() +
            String(today.getMonth() + 1).padStart(2, "0") +
            String(today.getDate()).padStart(2, "0");

        const numberPart = String(invoiceCounter).padStart(4, "0");

        return "DEMO-" + datePart + "-" + numberPart;

    }


    /* =========================================
       22. BUILD INVOICE
    ========================================= */

    function buildInvoice() {

        const bill = calculateBill();

        const name = customerName.value.trim() || "Walk-in Customer";
        const phone = customerPhone.value.trim();

        const selectedPayment = getSelectedPaymentMethod();

        // Invoice metadata
        invoiceNumber.textContent = generateInvoiceNumber();

        invoiceDate.textContent = new Date().toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });

        invoiceCustomer.textContent = name;
        invoicePhone.textContent = phone || "-";

        // Clear previous invoice items
        invoiceItems.innerHTML = "";

        // Add cart products to invoice
        cart.forEach(function (item) {

            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            nameCell.textContent = item.name;

            const quantityCell = document.createElement("td");
            quantityCell.textContent = item.quantity;

            const priceCell = document.createElement("td");
            priceCell.textContent = formatCurrency(item.price);

            const totalCell = document.createElement("td");
            totalCell.textContent = formatCurrency(
                item.price * item.quantity
            );

            row.appendChild(nameCell);
            row.appendChild(quantityCell);
            row.appendChild(priceCell);
            row.appendChild(totalCell);

            invoiceItems.appendChild(row);

        });

        // Invoice totals
        invoiceSubtotal.textContent = formatCurrency(bill.subtotal);
        invoiceDiscount.textContent = formatCurrency(bill.discount);
        invoiceGst.textContent = formatCurrency(bill.gst);
        invoiceGrandTotal.textContent = formatCurrency(bill.grandTotal);

        invoicePayment.textContent = selectedPayment;

    }


    /* =========================================
       23. OPEN & CLOSE INVOICE MODAL
    ========================================= */

    function openInvoiceModal() {

        invoiceModal.classList.add("show");
        invoiceModal.setAttribute("aria-hidden", "false");

        // Move keyboard focus to the close button
        closeInvoiceModal.focus();

    }

    function closeInvoice() {

        invoiceModal.classList.remove("show");
        invoiceModal.setAttribute("aria-hidden", "true");

        // Return focus to the Preview Invoice button
        previewInvoiceButton.focus();

    }

    // Close using the top-right cross button
    closeInvoiceModal.addEventListener("click", closeInvoice);

    // Close using the bottom Close button
    closeInvoiceButton.addEventListener("click", closeInvoice);

    // Close when clicking outside the invoice
    invoiceModal.addEventListener("click", function (event) {

        if (event.target === invoiceModal) {
            closeInvoice();
        }

    });

    // Close using Escape key
    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Escape" &&
            invoiceModal.classList.contains("show")
        ) {

            closeInvoice();

        }

    });


    /* =========================================
       24. PREVIEW INVOICE
    ========================================= */

    previewInvoiceButton.addEventListener("click", function () {

        if (cart.size === 0) {

            notifications.showToast(
                "warning",
                "Cart Is Empty",
                "Please add products before previewing the invoice."
            );

            return;

        }

        if (!validateCustomerDetails()) {
            return;
        }

        buildInvoice();
        openInvoiceModal();

    });


    /* =========================================
       25. COMPLETE SALE
    ========================================= */

    completeSaleButton.addEventListener("click", async function () {

        if (cart.size === 0) {

            notifications.showToast(
                "warning",
                "Cart Is Empty",
                "Please add products before completing the sale."
            );

            return;
        }

        if (saleCompleted) {
            return;
        }

        if (!validateCustomerDetails()) {
            return;
        }

        const confirmation = await notifications.showConfirm(
            "Complete Sale",
            "Are you sure you want to complete this sale?"
        );

        if (!confirmation) {
            return;
        }

        // Prevent another sale from being completed
        if (saleCompleted) {
            return;
        }

        buildInvoice();

        saleCompleted = true;

        updateCheckoutButtons();

        openInvoiceModal();

        invoiceCounter++;

        notifications.showToast(
            "success",
            "Demo Sale Completed",
            "Invoice generated successfully. This sale has not been saved to the database or deducted from inventory."
        );

    });


    /* =========================================
       26. PRINT INVOICE
    ========================================= */

    printInvoiceButton.addEventListener("click", function () {

        window.print();

    });


    /* =========================================
       27. START A NEW SALE
    ========================================= */

    newSaleButton.addEventListener("click", async function () {

        if (cart.size > 0 && !saleCompleted) {

            const confirmation = await notifications.showConfirm(
                "Start New Sale",
                "The current unsaved bill will be cleared. Do you want to continue?"
            );

            if (!confirmation) {
                return;
            }

        }

        cart.clear();

        saleCompleted = false;

        customerName.value = "";
        customerPhone.value = "";

        discountValue.value = "0";
        discountType.value = "percent";

        const cashPayment = document.querySelector(
            'input[name="paymentMethod"][value="Cash"]'
        );

        if (cashPayment) {

            cashPayment.checked = true;

            paymentOptionLabels.forEach(function (label) {
                label.classList.remove("selected");
            });

            const cashLabel = cashPayment.closest(".payment-option");

            if (cashLabel) {
                cashLabel.classList.add("selected");
            }

        }

        closeInvoice();

        renderCart();

        notifications.showToast(
            "success",
            "New Sale Started",
            "The billing page is ready for a new sale."
        );

    });


    /* =========================================
       28. INITIALIZE PAGE
    ========================================= */

    filterProducts();

    renderCart();

});