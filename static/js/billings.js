
/* =========================================
   GREENLEAF GROCERS
   BILLING PAGE JAVASCRIPT
   DATABASE CONNECTED VERSION
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* =========================================
       1. INITIALIZE ELEMENTS
    ========================================= */

    const productSearch = document.getElementById("productSearch");
    const productGrid = document.getElementById("productGrid");
    const productCount = document.getElementById("productCount");
    const emptyProducts = document.getElementById("emptyProducts");
    const categoryFilter = document.getElementById("categoryFilter");

    const cartItems = document.getElementById("cartItems");
    const emptyCart = document.getElementById("emptyCart");
    const cartItemCount = document.getElementById("cartItemCount");
    const clearCartButton = document.getElementById("clearCartButton");

    const customerName = document.getElementById("customerName");
    const customerPhone = document.getElementById("customerPhone");

    const subtotalAmount = document.getElementById("subtotalAmount");
    const discountType = document.getElementById("discountType");
    const discountValue = document.getElementById("discountValue");
    const discountAmount = document.getElementById("discountAmount");
    const gstAmount = document.getElementById("gstAmount");
    const grandTotal = document.getElementById("grandTotal");

    const paymentOptions = document.querySelectorAll(
        'input[name="paymentMethod"]'
    );

    const paymentOptionLabels = document.querySelectorAll(".payment-option");

    const previewInvoiceButton = document.getElementById("previewInvoiceButton");
    const completeSaleButton = document.getElementById("completeSaleButton");
    const newSaleButton = document.getElementById("newSaleButton");

    const invoiceModal = document.getElementById("invoiceModal");
    const closeInvoiceModal = document.getElementById("closeInvoiceModal");
    const closeInvoiceButton = document.getElementById("closeInvoiceButton");
    const printInvoiceButton = document.getElementById("printInvoiceButton");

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

    /* =========================================
       2. INITIALIZE VARIABLES
    ========================================= */

    const cart = new Map();

    let products = [];
    let selectedCategory = "All";
    let saleCompleted = false;
    let isProcessingSale = false;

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
       3. DISPLAY CURRENT DATE
    ========================================= */

    const currentDate = document.getElementById("currentDate");

    if (currentDate) {
        currentDate.textContent = new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    /* =========================================
       4. FORMAT CURRENCY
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
       5. ROUND MONEY
    ========================================= */

    function roundMoney(amount) {

        return Math.round((amount + Number.EPSILON) * 100) / 100;

    }

    /* =========================================
       6. LOAD PRODUCTS FROM DATABASE API
    ========================================= */

    async function loadProducts() {

        productGrid.innerHTML = "";
        productGrid.hidden = false;
        emptyProducts.hidden = true;

        productCount.textContent = "Loading products...";

        const loadingMessage = document.createElement("p");

        loadingMessage.className = "loading-products";
        loadingMessage.textContent = "Loading products from your inventory...";

        productGrid.appendChild(loadingMessage);

        try {

            const response = await fetch("/api/billing/products");

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load products."
                );
            }

            products = data.products || [];

            productGrid.innerHTML = "";

            if (products.length === 0) {

                productCount.textContent = "0 Products";
                productGrid.hidden = true;
                emptyProducts.hidden = false;

                return;

            }

            renderCategoryButtons();
            renderProducts();

        } catch (error) {

            console.error("Product loading error:", error);

            productGrid.innerHTML = "";

            productCount.textContent = "Products unavailable";
            productGrid.hidden = true;
            emptyProducts.hidden = false;

            const message = emptyProducts.querySelector("p");

            if (message) {
                message.textContent =
                    "Unable to load products. Please refresh the page and try again.";
            }

            notifications.showToast(
                "error",
                "Products Could Not Load",
                "Please check your connection and try again."
            );

        }

    }

    /* =========================================
       7. GENERATE CATEGORY FILTER BUTTONS
    ========================================= */

    function renderCategoryButtons() {

        const categories = [
            "All",
            ...new Set(
                products.map(function (product) {
                    return product.category;
                }).filter(Boolean)
            )
        ];

        categoryFilter.innerHTML = "";

        if (!categories.includes(selectedCategory)) {
            selectedCategory = "All";
        }

        categories.forEach(function (category) {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "category-button";

            if (category === selectedCategory) {
                button.classList.add("active");
            }

            button.dataset.category = category;
            button.textContent = category;

            categoryFilter.appendChild(button);

        });

    }

    /* =========================================
       8. CREATE PRODUCT CARD
       MATCHES ORIGINAL HTML AND CSS
    ========================================= */

    function createProductCard(product) {

        const card = document.createElement("article");

        card.className = "product-card";

        card.dataset.id = String(product.id);
        card.dataset.barcode = product.barcode || "";
        card.dataset.name = product.name || "";
        card.dataset.category = product.category || "";
        card.dataset.price = product.price;
        card.dataset.stock = product.stock;
        card.dataset.gst = product.gst;

        // Category visual settings
        const categorySettings = {
            grocery: {
                emoji: "🌾",
                color: "visual-green"
            },
            groceries: {
                emoji: "🌾",
                color: "visual-green"
            },
            dairy: {
                emoji: "🥛",
                color: "visual-blue"
            },
            bakery: {
                emoji: "🍞",
                color: "visual-yellow"
            },
            vegetables: {
                emoji: "🥬",
                color: "visual-green"
            },
            fruits: {
                emoji: "🍎",
                color: "visual-orange"
            },
            snacks: {
                emoji: "🍪",
                color: "visual-pink"
            },
            beverages: {
                emoji: "🧃",
                color: "visual-orange"
            },
            household: {
                emoji: "🧼",
                color: "visual-purple"
            }
        };

        const categoryKey = String(product.category || "")
            .trim()
            .toLowerCase();

        const visual = categorySettings[categoryKey] || {
            emoji: "🛍️",
            color: "visual-green"
        };

        // Product visual
        const productVisual = document.createElement("div");

        productVisual.className =
            "product-visual " + visual.color;

        const productEmoji = document.createElement("span");

        productEmoji.className = "product-emoji";
        productEmoji.textContent = visual.emoji;

        const categoryTag = document.createElement("span");

        categoryTag.className = "product-category-tag";
        categoryTag.textContent = product.category || "Other";

        productVisual.appendChild(productEmoji);
        productVisual.appendChild(categoryTag);

        // Product details
        const productDetails = document.createElement("div");

        productDetails.className = "product-details";

        const productId = document.createElement("span");

        productId.className = "product-id";
        productId.textContent = product.sku || "N/A";

        const productName = document.createElement("h4");

        productName.textContent = product.name || "Unnamed Product";

        // Stock information
        const productStock = document.createElement("p");

        productStock.className = "product-stock";

        const stockDot = document.createElement("span");

        stockDot.className = "stock-dot";

        const stockQuantity = Number(product.stock) || 0;
        const stockUnit = product.unit || "units";

        productStock.appendChild(stockDot);

        if (stockQuantity <= 0) {

            productStock.classList.add("out-stock");

            productStock.appendChild(
                document.createTextNode("Out of stock")
            );

        } else if (stockQuantity <= 5) {

            productStock.classList.add("low-stock");

            productStock.appendChild(
                document.createTextNode(
                    "Only " + stockQuantity + " " + stockUnit + " left"
                )
            );

        } else {

            productStock.appendChild(
                document.createTextNode(
                    stockQuantity + " " + stockUnit + " available"
                )
            );

        }

        // Price and add button
        const cardBottom = document.createElement("div");

        cardBottom.className = "product-card-bottom";

        const productPrice = document.createElement("strong");

        productPrice.textContent = formatCurrency(
            Number(product.price) || 0
        );

        const addButton = document.createElement("button");

        addButton.type = "button";
        addButton.className = "add-product-button";
        addButton.textContent = "+";

        addButton.setAttribute(
            "aria-label",
            "Add " + product.name + " to cart"
        );

        addButton.disabled = stockQuantity <= 0;

        if (stockQuantity <= 0) {
            card.classList.add("out-of-stock");
        }

        cardBottom.appendChild(productPrice);
        cardBottom.appendChild(addButton);

        // Assemble original card structure
        productDetails.appendChild(productId);
        productDetails.appendChild(productName);
        productDetails.appendChild(productStock);
        productDetails.appendChild(cardBottom);

        card.appendChild(productVisual);
        card.appendChild(productDetails);

        return card;

    }

    /* =========================================
       9. RENDER PRODUCTS
    ========================================= */

    function renderProducts() {

        productGrid.innerHTML = "";

        products.forEach(function (product) {

            const card = createProductCard(product);

            productGrid.appendChild(card);

        });

        filterProducts();

    }

    /* =========================================
       10. PRODUCT SEARCH & CATEGORY FILTER
    ========================================= */

    function filterProducts() {

        const searchText = productSearch.value.trim().toLowerCase();

        let visibleProducts = 0;

        const productCards = productGrid.querySelectorAll(".product-card");

        productCards.forEach(function (card) {

            const productName = card.dataset.name.toLowerCase();
            const productId = card.dataset.id.toLowerCase();
            const productBarcode = card.dataset.barcode.toLowerCase();
            const productCategory = card.dataset.category.toLowerCase();

            const product = products.find(function (item) {
                return String(item.id) === productId;
            });

            const productSku = product
                ? String(product.sku).toLowerCase()
                : "";

            const matchesSearch =
                productName.includes(searchText) ||
                productId.includes(searchText) ||
                productBarcode.includes(searchText) ||
                productSku.includes(searchText);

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
       11. SEARCH INPUT EVENT
    ========================================= */

    productSearch.addEventListener("input", function () {

        filterProducts();

    });

    /* =========================================
       12. CATEGORY BUTTON EVENTS
    ========================================= */

    categoryFilter.addEventListener("click", function (event) {

        const clickedButton = event.target.closest(".category-button");

        if (!clickedButton || isProcessingSale) {
            return;
        }

        selectedCategory = clickedButton.dataset.category;

        categoryFilter.querySelectorAll(".category-button").forEach(
            function (button) {

                button.classList.remove("active");

            }
        );

        clickedButton.classList.add("active");

        filterProducts();

    });

    /* =========================================
       13. CREATE CART BUTTON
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
       14. CALCULATE BILL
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
       15. UPDATE BILL DISPLAY
    ========================================= */

    function updateBillCalculations() {

        const bill = calculateBill();

        subtotalAmount.textContent = formatCurrency(bill.subtotal);
        discountAmount.textContent = formatCurrency(bill.discount);
        gstAmount.textContent = formatCurrency(bill.gst);
        grandTotal.textContent = formatCurrency(bill.grandTotal);

    }

    /* =========================================
       16. UPDATE CHECKOUT BUTTONS
    ========================================= */

    function updateCheckoutButtons() {

        const hasProducts = cart.size > 0;

        previewInvoiceButton.disabled =
            !hasProducts || isProcessingSale;

        completeSaleButton.disabled =
            !hasProducts || saleCompleted || isProcessingSale;

        clearCartButton.disabled =
            cart.size === 0 || saleCompleted || isProcessingSale;

        newSaleButton.disabled = isProcessingSale;

    }

    /* =========================================
       17. RENDER CART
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

            const productInfo = document.createElement("div");

            productInfo.className = "cart-item-info";

            const productName = document.createElement("h4");

            productName.textContent = item.name;

            const productId = document.createElement("p");

            productId.textContent = item.sku;

            productInfo.appendChild(productName);
            productInfo.appendChild(productId);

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

            if (
                item.quantity >= item.stock ||
                isProcessingSale ||
                saleCompleted
            ) {
                increaseButton.disabled = true;
            }

            if (isProcessingSale || saleCompleted) {
                decreaseButton.disabled = true;
            }

            quantityControls.appendChild(decreaseButton);
            quantityControls.appendChild(quantityText);
            quantityControls.appendChild(increaseButton);

            const productTotal = document.createElement("strong");

            productTotal.className = "cart-item-total";

            productTotal.textContent =
                formatCurrency(item.price * item.quantity);

            const removeButton = createCartButton(
                "×",
                "remove-cart-item",
                "remove",
                "Remove " + item.name
            );

            removeButton.disabled = isProcessingSale || saleCompleted;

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
       18. ADD PRODUCT TO CART
    ========================================= */

    function addToCart(card) {

        if (saleCompleted || isProcessingSale) {

            return;

        }

        const productId = card.dataset.id;
        const productName = card.dataset.name;
        const productPrice = Number(card.dataset.price);
        const productStock = Number(card.dataset.stock);
        const productGst = Number(card.dataset.gst);

        const product = products.find(function (item) {
            return String(item.id) === productId;
        });

        if (!product) {
            return;
        }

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
                sku: product.sku,
                price: productPrice,
                stock: productStock,
                gst: productGst,
                quantity: 1

            });

        }

        renderCart();

    }

    /* =========================================
       19. PRODUCT ADD BUTTON EVENT
    ========================================= */

    productGrid.addEventListener("click", function (event) {

        const addButton = event.target.closest(".add-product-button");

        if (!addButton || addButton.disabled || isProcessingSale) {
            return;
        }

        const productCard = addButton.closest(".product-card");

        if (!productCard) {
            return;
        }

        addToCart(productCard);

    });

    /* =========================================
       20. CART QUANTITY & REMOVE EVENTS
    ========================================= */

    cartItems.addEventListener("click", function (event) {

        const clickedButton = event.target.closest("button[data-action]");

        if (!clickedButton || isProcessingSale) {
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
       21. CLEAR ENTIRE CART
    ========================================= */

    clearCartButton.addEventListener("click", async function () {

        if (cart.size === 0 || saleCompleted || isProcessingSale) {
            return;
        }

        const confirmClear = await notifications.showConfirm(
            "Clear Entire Cart",
            "Are you sure you want to clear all products from the cart?"
        );

        if (!confirmClear || isProcessingSale || saleCompleted) {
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
       22. DISCOUNT INPUT EVENTS
    ========================================= */

    discountValue.addEventListener("input", function () {

        updateBillCalculations();

    });

    discountType.addEventListener("change", function () {

        updateBillCalculations();

    });

    /* =========================================
       23. PAYMENT METHOD SELECTION
    ========================================= */

    paymentOptions.forEach(function (radio) {

        radio.addEventListener("change", function () {

            if (isProcessingSale || saleCompleted) {
                return;
            }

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
       24. CUSTOMER VALIDATION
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
       25. GET SELECTED PAYMENT METHOD
    ========================================= */

    function getSelectedPaymentMethod() {

        const selectedPayment = document.querySelector(
            'input[name="paymentMethod"]:checked'
        );

        return selectedPayment ? selectedPayment.value : "Cash";

    }

    /* =========================================
       26. GENERATE PREVIEW INVOICE NUMBER
    ========================================= */

    function generateInvoiceNumber() {

        const today = new Date();

        const datePart =
            today.getFullYear().toString() +
            String(today.getMonth() + 1).padStart(2, "0") +
            String(today.getDate()).padStart(2, "0");

        return "PREVIEW-" + datePart;

    }

    /* =========================================
       27. BUILD INVOICE
    ========================================= */

    function buildInvoice() {

        const bill = calculateBill();

        const name = customerName.value.trim() || "Walk-in Customer";
        const phone = customerPhone.value.trim();

        const selectedPayment = getSelectedPaymentMethod();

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

        invoiceItems.innerHTML = "";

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

        invoiceSubtotal.textContent = formatCurrency(bill.subtotal);
        invoiceDiscount.textContent = formatCurrency(bill.discount);
        invoiceGst.textContent = formatCurrency(bill.gst);
        invoiceGrandTotal.textContent = formatCurrency(bill.grandTotal);

        invoicePayment.textContent = selectedPayment;

    }

    /* =========================================
       28. OPEN & CLOSE INVOICE MODAL
    ========================================= */

    function openInvoiceModal() {

        invoiceModal.classList.add("show");
        invoiceModal.setAttribute("aria-hidden", "false");

        closeInvoiceModal.focus();

    }

    function closeInvoice() {

        invoiceModal.classList.remove("show");
        invoiceModal.setAttribute("aria-hidden", "true");

        previewInvoiceButton.focus();

    }

    closeInvoiceModal.addEventListener("click", closeInvoice);

    closeInvoiceButton.addEventListener("click", closeInvoice);

    invoiceModal.addEventListener("click", function (event) {

        if (event.target === invoiceModal) {
            closeInvoice();
        }

    });

    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Escape" &&
            invoiceModal.classList.contains("show")
        ) {

            closeInvoice();

        }

    });

    /* =========================================
       29. PREVIEW INVOICE
    ========================================= */

    previewInvoiceButton.addEventListener("click", function () {

        if (isProcessingSale) {
            return;
        }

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
       30. COMPLETE SALE - DATABASE CONNECTED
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

        if (saleCompleted || isProcessingSale) {
            return;
        }

        if (!validateCustomerDetails()) {
            return;
        }

        const confirmation = await notifications.showConfirm(
            "Complete Sale",
            "Are you sure you want to complete this sale?"
        );

        if (!confirmation || saleCompleted || isProcessingSale) {
            return;
        }

        // Lock billing controls during the request
        isProcessingSale = true;

        completeSaleButton.textContent = "Processing...";

        updateCheckoutButtons();

        try {

            // Prepare cart items for the backend
            const saleItems = Array.from(cart.values()).map(function (item) {

                return {
                    product_id: Number(item.id),
                    quantity: item.quantity
                };

            });

            // Prepare sale information
            const saleData = {

                customer_name: customerName.value.trim(),
                customer_phone: customerPhone.value.trim(),

                payment_method: getSelectedPaymentMethod(),

                discount_type: discountType.value,
                discount_value: Number(discountValue.value) || 0,

                items: saleItems

            };

            // Send sale to Flask backend
            const response = await fetch("/api/billing/sales", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(saleData)

            });

            const data = await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message || "Unable to complete the sale."
                );

            }

            // Build invoice using the saved cart
            buildInvoice();

            // Replace preview number with actual database invoice number
            invoiceNumber.textContent = data.invoice_number;

            // Display actual amounts calculated by the backend
            invoiceSubtotal.textContent = formatCurrency(data.subtotal);
            invoiceDiscount.textContent = formatCurrency(data.discount);
            invoiceGst.textContent = formatCurrency(data.gst_amount);
            invoiceGrandTotal.textContent = formatCurrency(data.grand_total);

            // Mark sale completed after successful database response
            saleCompleted = true;

            // Open invoice
            openInvoiceModal();

            // Refresh inventory to reflect updated stock
            await loadProducts();

            notifications.showToast(
                "success",
                "Sale Completed Successfully!",
                "Invoice " + data.invoice_number +
                " has been saved and inventory has been updated."
            );

        } catch (error) {

            console.error("Sale completion error:", error);

            notifications.showToast(
                "error",
                "Sale Could Not Be Completed",
                error.message || "Something went wrong. Please try again."
            );

        } finally {

            // Unlock billing controls
            isProcessingSale = false;

            // Restore button state
            completeSaleButton.textContent = "Complete Sale";

            updateCheckoutButtons();

        }

    });

    /* =========================================
       31. PRINT INVOICE
    ========================================= */

    printInvoiceButton.addEventListener("click", function () {

        window.print();

    });

    /* =========================================
       32. START A NEW SALE
    ========================================= */

    newSaleButton.addEventListener("click", async function () {

        if (isProcessingSale) {
            return;
        }

        if (cart.size > 0 && !saleCompleted) {

            const confirmation = await notifications.showConfirm(
                "Start New Sale",
                "The current unsaved bill will be cleared. Do you want to continue?"
            );

            if (!confirmation || isProcessingSale) {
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
       33. INITIALIZE PAGE
    ========================================= */

    renderCart();

    loadProducts();

});
