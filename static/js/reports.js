/* =========================================
   GREENLEAF GROCERS
   REPORTS & ANALYTICS JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* =========================================
       1. INITIALIZE ELEMENTS
    ========================================= */

    const currentDateElement = document.getElementById("currentDate");
    const periodButtons = document.querySelectorAll(".period-btn");

    const startDateInput = document.getElementById("startDate");
    const endDateInput = document.getElementById("endDate");
    const applyDateFilter = document.getElementById("applyDateFilter");

    const totalRevenueElement = document.getElementById("totalRevenue");
    const previousRevenueElement = document.getElementById("previousRevenue");
    const revenueGrowthElement = document.getElementById("revenueGrowth");
    const growthDescriptionElement = document.getElementById("growthDescription");

    const highestRevenueElement = document.getElementById("highestRevenue");
    const highestRevenueDateElement = document.getElementById("highestRevenueDate");

    const lowestRevenueElement = document.getElementById("lowestRevenue");
    const lowestRevenueDateElement = document.getElementById("lowestRevenueDate");

    const chartDescription = document.getElementById("chartDescription");
    const chartCanvas = document.getElementById("revenueChart");


    /* =========================================
       2. CURRENT DATE AND DATE HELPERS
    ========================================= */

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    function formatDate(date) {
        if (!date || Number.isNaN(date.getTime())) {
            return "N/A";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function formatInputDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function parseInputDate(value) {
        if (!value) {
            return null;
        }

        const parts = value.split("-").map(Number);

        if (parts.length !== 3 || parts.some(Number.isNaN)) {
            return null;
        }

        const [year, month, day] = parts;
        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return null;
        }

        date.setHours(0, 0, 0, 0);
        return date;
    }

    if (currentDateElement) {
        currentDateElement.textContent = formatDate(today);
    }


    /* =========================================
       3. REAL REVENUE DATA FROM BACKEND
    ========================================= */

    let salesData = [];
    let previousSalesData = [];

    let revenueReportData = null;
    let isRevenueLoading = false;
    let revenueRequestId = 0;


    /* =========================================
       4. HELPER FUNCTIONS
    ========================================= */

    function formatCurrency(amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    }

    function formatProductCurrency(amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(Number(amount) || 0);
    }

    function formatShortDate(date) {
        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short"
        });
    }

    // Start of week: Monday.
    function getWeekStart(date) {
        const result = new Date(date);
        const day = result.getDay();
        const difference = day === 0 ? -6 : 1 - day;

        result.setDate(result.getDate() + difference);
        result.setHours(0, 0, 0, 0);

        return result;
    }

    function getMonthStart(date) {
        return new Date(date.getFullYear(), date.getMonth(), 1);
    }

    function getPreviousPeriod(startDate, endDate) {
        const duration = Math.round((endDate - startDate) / 86400000) + 1;

        const previousEnd = new Date(startDate);
        previousEnd.setDate(previousEnd.getDate() - 1);

        const previousStart = new Date(previousEnd);
        previousStart.setDate(previousEnd.getDate() - duration + 1);

        return {
            start: previousStart,
            end: previousEnd
        };
    }


    /* =========================================
       5. REVENUE CHART INITIALIZATION
    ========================================= */

    let revenueChart = null;

    if (typeof Chart === "undefined") {
        console.error("Chart.js could not be loaded.");
    } else if (chartCanvas) {
        revenueChart = new Chart(chartCanvas, {
            type: "line",
            data: {
                labels: [],
                datasets: [
                    {
                        label: "Current Revenue",
                        data: [],
                        borderColor: "#21947a",
                        backgroundColor: "rgba(33, 148, 122, 0.12)",
                        borderWidth: 3,
                        fill: true,
                        tension: 0.35,
                        pointRadius: 4,
                        pointHoverRadius: 7,
                        pointBackgroundColor: "#ffffff",
                        pointBorderColor: "#21947a",
                        pointBorderWidth: 2
                    },
                    {
                        label: "Previous Revenue",
                        data: [],
                        borderColor: "#91aaa0",
                        backgroundColor: "rgba(145, 170, 160, 0.05)",
                        borderWidth: 2,
                        borderDash: [6, 5],
                        fill: false,
                        tension: 0.35,
                        pointRadius: 2,
                        pointHoverRadius: 5
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: "index",
                    intersect: false
                },
                plugins: {
                    legend: {
                        position: "bottom",
                        labels: {
                            usePointStyle: true,
                            padding: 20,
                            font: {
                                family: "Inter",
                                size: 11
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return (
                                    context.dataset.label +
                                    ": " +
                                    formatCurrency(context.parsed.y)
                                );
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: "#758b82",
                            maxRotation: 0,
                            autoSkip: true,
                            maxTicksLimit: 10
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: "#e8f0eb"
                        },
                        ticks: {
                            color: "#758b82",
                            callback: function (value) {
                                return "₹" + Number(value).toLocaleString("en-IN");
                            }
                        }
                    }
                }
            }
        });
    }


    /* =========================================
       6. GET REVENUE FOR A DATE RANGE
    ========================================= */

    function getRevenueForPeriod(data, startDate, endDate) {
        return data.filter(function (sale) {
            return sale.date && sale.date >= startDate && sale.date <= endDate;
        });
    }


    /* =========================================
       7. GROUP REVENUE BY DAY
    ========================================= */

    function groupDailyRevenue(data) {
        return data.map(function (sale) {
            return {
                label: formatShortDate(sale.date),
                revenue: sale.revenue
            };
        });
    }


    /* =========================================
       8. GROUP REVENUE BY WEEK
    ========================================= */

    function groupWeeklyRevenue(data) {
        const weeklyData = {};

        data.forEach(function (sale) {
            const weekStart = getWeekStart(sale.date);
            const key = formatInputDate(weekStart);

            if (!weeklyData[key]) {
                weeklyData[key] = {
                    date: weekStart,
                    revenue: 0
                };
            }

            weeklyData[key].revenue += sale.revenue;
        });

        return Object.values(weeklyData).map(function (week) {
            return {
                label: "Week of " + formatShortDate(week.date),
                revenue: week.revenue
            };
        });
    }


    /* =========================================
       9. GROUP REVENUE BY MONTH
    ========================================= */

    function groupMonthlyRevenue(data) {
        const monthlyData = {};

        data.forEach(function (sale) {
            const key = sale.date.getFullYear() + "-" + sale.date.getMonth();

            if (!monthlyData[key]) {
                monthlyData[key] = {
                    date: getMonthStart(sale.date),
                    revenue: 0
                };
            }

            monthlyData[key].revenue += sale.revenue;
        });

        return Object.values(monthlyData).map(function (month) {
            return {
                label: month.date.toLocaleDateString("en-IN", {
                    month: "short",
                    year: "numeric"
                }),
                revenue: month.revenue
            };
        });
    }


    /* =========================================
       10. UPDATE REVENUE SUMMARY
    ========================================= */

    function updateRevenueSummary(summary) {
        const currentTotal = Number(summary.total_revenue || 0);
        const previousTotal = Number(summary.previous_revenue || 0);
        const growth = Number(summary.revenue_growth || 0);

        if (totalRevenueElement) {
            totalRevenueElement.textContent = formatCurrency(currentTotal);
        }

        if (previousRevenueElement) {
            previousRevenueElement.textContent = formatCurrency(previousTotal);
        }

        if (!revenueGrowthElement || !growthDescriptionElement) {
            return;
        }

        if (previousTotal === 0 && currentTotal > 0) {
            revenueGrowthElement.textContent = "New";
            revenueGrowthElement.style.color = "#238354";
            growthDescriptionElement.textContent = "New revenue generated in this period";
        } else if (growth > 0) {
            revenueGrowthElement.textContent = "+" + growth.toFixed(1) + "%";
            revenueGrowthElement.style.color = "#238354";
            growthDescriptionElement.textContent = "Increase compared with previous period";
        } else if (growth < 0) {
            revenueGrowthElement.textContent = growth.toFixed(1) + "%";
            revenueGrowthElement.style.color = "#d84f55";
            growthDescriptionElement.textContent = "Decrease compared with previous period";
        } else {
            revenueGrowthElement.textContent = "0.0%";
            revenueGrowthElement.style.color = "#758b82";
            growthDescriptionElement.textContent = "No revenue change compared with previous period";
        }
    }


    /* =========================================
       11. HIGHEST AND LOWEST REVENUE DAYS
    ========================================= */

    function updateHighestLowest(highest, lowest) {
        if (highestRevenueElement) {
            highestRevenueElement.textContent = highest
                ? formatCurrency(highest.revenue)
                : formatCurrency(0);
        }

        if (highestRevenueDateElement) {
            highestRevenueDateElement.textContent = highest
                ? formatDate(parseInputDate(highest.date))
                : "No sales recorded";
        }

        if (lowestRevenueElement) {
            lowestRevenueElement.textContent = lowest
                ? formatCurrency(lowest.revenue)
                : formatCurrency(0);
        }

        if (lowestRevenueDateElement) {
            lowestRevenueDateElement.textContent = lowest
                ? formatDate(parseInputDate(lowest.date))
                : "No sales recorded";
        }
    }


    /* =========================================
       12. UPDATE REVENUE CHART
    ========================================= */

    function updateRevenueChart(currentData, previousData, period) {
        if (!revenueChart) {
            return;
        }

        let currentGrouped;
        let previousGrouped;

        if (period === "daily") {
            currentGrouped = groupDailyRevenue(currentData);
            previousGrouped = groupDailyRevenue(previousData);

            if (chartDescription) {
                chartDescription.textContent = "Daily revenue performance";
            }
        } else if (period === "weekly") {
            currentGrouped = groupWeeklyRevenue(currentData);
            previousGrouped = groupWeeklyRevenue(previousData);

            if (chartDescription) {
                chartDescription.textContent = "Weekly revenue performance";
            }
        } else {
            currentGrouped = groupMonthlyRevenue(currentData);
            previousGrouped = groupMonthlyRevenue(previousData);

            if (chartDescription) {
                chartDescription.textContent = "Monthly revenue performance";
            }
        }

        const labels = currentGrouped.map(item => item.label);
        const currentValues = currentGrouped.map(item => item.revenue);
        const previousValues = previousGrouped.map(item => item.revenue);

        const alignedPreviousValues = labels.map(function (_, index) {
            return previousValues[index] ?? null;
        });

        revenueChart.data.labels = labels;
        revenueChart.data.datasets[0].data = currentValues;
        revenueChart.data.datasets[1].data = alignedPreviousValues;
        revenueChart.update();
    }


    /* =========================================
       13. FETCH AND UPDATE REVENUE REPORT
    ========================================= */

    async function updateReport(startDate, endDate, period) {

        const currentRequestId = ++revenueRequestId;

        isRevenueLoading = true;

        if (chartDescription) {
            chartDescription.textContent = "Loading revenue data...";
        }

        try {

            const startDateValue = formatInputDate(startDate);
            const endDateValue = formatInputDate(endDate);

            const apiUrl =
                `/api/reports/revenue?start_date=${encodeURIComponent(startDateValue)}&end_date=${encodeURIComponent(endDateValue)}`;

            const response = await fetch(apiUrl, {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to load revenue report."
                );
            }

            if (currentRequestId !== revenueRequestId) {
                return;
            }

            revenueReportData = result;

            // Current revenue chart data
            salesData = (result.daily_data || []).map(function (item) {

                return {
                    date: parseInputDate(item.date),
                    revenue: Number(item.revenue || 0)
                };

            }).filter(item => item.date !== null);

            // Previous revenue chart data
            previousSalesData = (result.previous_daily_data || []).map(function (item) {

                return {
                    date: parseInputDate(item.date),
                    revenue: Number(item.revenue || 0)
                };

            }).filter(item => item.date !== null);

            // Revenue summary cards
            updateRevenueSummary(result.summary || {});

            // Highest and lowest revenue days
            updateHighestLowest(
                result.highest_revenue_day,
                result.lowest_revenue_day
            );

            // Update chart
            updateRevenueChart(
                salesData,
                previousSalesData,
                period
            );

            if (chartDescription) {

                chartDescription.textContent =
                    `Revenue performance from ${formatDate(startDate)} to ${formatDate(endDate)}`;

            }

        } catch (error) {

            if (currentRequestId !== revenueRequestId) {
                return;
            }

            console.error("Revenue Report Error:", error);

            if (chartDescription) {
                chartDescription.textContent =
                    "Unable to load revenue data.";
            }

            if (
                typeof GreenLeafNotifications !== "undefined" &&
                typeof GreenLeafNotifications.showToast === "function"
            ) {

                GreenLeafNotifications.showToast(
                    error.message || "Unable to load revenue report.",
                    "error"
                );

            } else {

                alert(error.message || "Unable to load revenue report.");

            }

        } finally {

            if (currentRequestId === revenueRequestId) {
                isRevenueLoading = false;
            }

        }

    }


    /* =========================================
       14. PERIOD BUTTONS
    ========================================= */

    function getPeriodDates(period) {
        const end = new Date(today);
        const start = new Date(today);

        if (period === "daily") {
            start.setDate(end.getDate() - 6);
        } else if (period === "weekly") {
            start.setDate(end.getDate() - 27);
        } else if (period === "monthly") {
            start.setDate(end.getDate() - 29);
        }

        return {
            start: start,
            end: end
        };
    }

    function setActivePeriod(period) {
        periodButtons.forEach(function (button) {
            button.classList.toggle("active", button.dataset.period === period);
        });
    }

    periodButtons.forEach(function (button) {
        button.addEventListener("click", async function () {
            const period = button.dataset.period;

            if (!["daily", "weekly", "monthly"].includes(period)) {
                return;
            }

            setActivePeriod(period);

            const dates = getPeriodDates(period);

            if (startDateInput) {
                startDateInput.value = formatInputDate(dates.start);
            }

            if (endDateInput) {
                endDateInput.value = formatInputDate(dates.end);
            }

            await updateReport(dates.start, dates.end, period);
            await updateProductPerformance(dates.start, dates.end);
            await updateCategoryAnalysis(dates.start, dates.end);
            await updatePaymentAnalysis(dates.start, dates.end);
        });
    });


    /* =========================================
       15. CUSTOM DATE FILTER
    ========================================= */

    if (applyDateFilter) {
        applyDateFilter.addEventListener("click", async function () {
            if (
                !startDateInput ||
                !endDateInput ||
                !startDateInput.value ||
                !endDateInput.value
            ) {
                alert("Please select both start and end dates.");
                return;
            }

            const startDate = parseInputDate(startDateInput.value);
            const endDate = parseInputDate(endDateInput.value);

            if (!startDate || !endDate) {
                alert("Please select valid dates.");
                return;
            }

            if (startDate > endDate) {
                alert("Start date cannot be after end date.");
                return;
            }

            if (endDate > today) {
                alert("End date cannot be in the future.");
                return;
            }

            setActivePeriod(null);

            await updateReport(startDate, endDate, "daily");
            await updateProductPerformance(startDate, endDate);
            await updateCategoryAnalysis(startDate, endDate);
            await updatePaymentAnalysis(startDate, endDate);
        });
    }


    /* =========================================
       16. INITIALIZE REVENUE REPORT
    ========================================= */

    const initialDates = getPeriodDates("daily");

    if (startDateInput) {
        startDateInput.value = formatInputDate(initialDates.start);
    }

    if (endDateInput) {
        endDateInput.value = formatInputDate(initialDates.end);
    }

    updateReport(initialDates.start, initialDates.end, "daily");


    /* =========================================
       17. PRODUCT PERFORMANCE DEMO DATA
    ========================================= */

    // Temporary sample data.
    // This section will be connected to SaleItem records later.
    const productSalesData = [
        { name: "Basmati Rice 5kg", units: 145, price: 650, category: "Grains & Staples" },
        { name: "Amul Milk 1L", units: 132, price: 65, category: "Dairy" },
        { name: "Wheat Flour 10kg", units: 118, price: 480, category: "Grains & Staples" },
        { name: "Sunflower Oil 1L", units: 105, price: 145, category: "Cooking Essentials" },
        { name: "Tata Salt 1kg", units: 98, price: 28, category: "Grains & Staples" },
        { name: "Sugar 5kg", units: 87, price: 240, category: "Grains & Staples" },
        { name: "Maggi Noodles Pack", units: 76, price: 60, category: "Snacks & Beverages" },
        { name: "Tea Powder 500g", units: 64, price: 220, category: "Snacks & Beverages" },
        { name: "Toor Dal 1kg", units: 52, price: 160, category: "Grains & Staples" },
        { name: "Detergent 2kg", units: 45, price: 190, category: "Household & Personal Care" },
        { name: "Cornflakes 500g", units: 12, price: 180, category: "Snacks & Beverages" },
        { name: "Peanut Butter 1kg", units: 9, price: 320, category: "Dry Fruits & Spreads" },
        { name: "Olive Oil 500ml", units: 7, price: 450, category: "Cooking Essentials" },
        { name: "Organic Honey 500g", units: 5, price: 280, category: "Dry Fruits & Spreads" },
        { name: "Almonds 250g", units: 3, price: 350, category: "Dry Fruits & Spreads" }
    ];


    /* =========================================
       18. PRODUCT PERFORMANCE ELEMENTS
    ========================================= */

    // Keep the sample data above for the Category Analysis section,
    // which will be connected to its own API in the next step.
    const productsWithRevenue = productSalesData.map(product => ({
        ...product,
        revenue: product.units * product.price
    }));

    const totalUnitsElement = document.getElementById("totalUnitsSold");
    const productRevenueElement = document.getElementById("productTotalRevenue");
    const productsAnalyzedElement = document.getElementById("productsAnalyzed");
    const productTableBody = document.getElementById("productPerformanceBody");
    const leastSellingContainer = document.getElementById("leastSellingProducts");
    const topProductsCanvas = document.getElementById("topProductsChart");

    let productPerformanceChart = null;
    let productRequestId = 0;


    /* =========================================
       19. PRODUCT PERFORMANCE HELPERS
    ========================================= */

    function escapeProductText(value) {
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

    function updateProductSummary(summary) {
        if (totalUnitsElement) {
            totalUnitsElement.textContent =
                Number(summary.total_units_sold || 0).toLocaleString("en-IN");
        }

        if (productRevenueElement) {
            productRevenueElement.textContent =
                formatProductCurrency(summary.total_revenue || 0);
        }

        if (productsAnalyzedElement) {
            productsAnalyzedElement.textContent =
                Number(summary.products_analyzed || 0).toLocaleString("en-IN");
        }
    }

    function renderProductPerformanceTable(products) {
        if (!productTableBody) {
            return;
        }

        if (!products.length) {
            productTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-state">
                        No product sales found for this date range.
                    </td>
                </tr>
            `;
            return;
        }

        const totalUnits = products.reduce(
            (total, product) => total + Number(product.units_sold || 0),
            0
        );

        const sortedProducts = [...products].sort(
            (a, b) => Number(b.units_sold || 0) - Number(a.units_sold || 0)
        );

        productTableBody.innerHTML = sortedProducts.map(product => {
            const units = Number(product.units_sold || 0);
            const revenue = Number(product.revenue || 0);
            const salesShare = totalUnits > 0 ? (units / totalUnits) * 100 : 0;

            let performance = "Low";
            let badgeClass = "low";

            if (salesShare >= 10) {
                performance = "High";
                badgeClass = "high";
            } else if (salesShare >= 5) {
                performance = "Medium";
                badgeClass = "medium";
            }

            const productName = escapeProductText(product.product_name || "Unnamed product");
            const sku = escapeProductText(product.sku || "");

            return `
                <tr>
                    <td class="product-name-cell">
                        ${productName}
                        ${sku ? `<small class="product-sku">${sku}</small>` : ""}
                    </td>
                    <td class="product-units-cell">
                        ${units.toLocaleString("en-IN")}
                    </td>
                    <td class="product-revenue-cell">
                        ${formatProductCurrency(revenue)}
                    </td>
                    <td>
                        <span class="performance-badge ${badgeClass}">
                            ${performance}
                        </span>
                    </td>
                </tr>
            `;
        }).join("");
    }

    function renderLeastSellingProducts(products) {
        if (!leastSellingContainer) {
            return;
        }

        if (!products.length) {
            leastSellingContainer.innerHTML = `
                <div class="empty-state">
                    No least-selling product data available for this date range.
                </div>
            `;
            return;
        }

        leastSellingContainer.innerHTML = products.map(product => {
            const name = escapeProductText(product.product_name || "Unnamed product");
            const sku = escapeProductText(product.sku || "");
            const units = Number(product.units_sold || 0);
            const revenue = Number(product.revenue || 0);

            return `
                <div class="least-selling-item">
                    <div>
                        <div class="least-product-name">${name}</div>
                        <div class="least-product-units">
                            ${sku ? `${sku} · ` : ""}Revenue: ${formatProductCurrency(revenue)}
                        </div>
                    </div>
                    <span class="least-selling-count">
                        ${units.toLocaleString("en-IN")} sold
                    </span>
                </div>
            `;
        }).join("");
    }


    /* =========================================
       20. TOP PRODUCTS CHART
    ========================================= */

    function updateProductPerformanceChart(products) {
        if (!topProductsCanvas || typeof Chart === "undefined") {
            return;
        }

        const topProducts = [...products]
            .sort((a, b) => Number(b.units_sold || 0) - Number(a.units_sold || 0))
            .slice(0, 10);

        const labels = topProducts.map(
            product => product.product_name || "Unnamed product"
        );
        const values = topProducts.map(
            product => Number(product.units_sold || 0)
        );

        if (productPerformanceChart) {
            productPerformanceChart.data.labels = labels;
            productPerformanceChart.data.datasets[0].data = values;
            productPerformanceChart.update();
            return;
        }

        productPerformanceChart = new Chart(topProductsCanvas, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [{
                    label: "Units Sold",
                    data: values,
                    backgroundColor: "#21947a",
                    hoverBackgroundColor: "#15594c",
                    borderRadius: 7,
                    barThickness: 17
                }]
            },
            options: {
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return ` ${context.parsed.x} units sold`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        grid: {
                            color: "#edf2ef"
                        },
                        ticks: {
                            precision: 0
                        },
                        title: {
                            display: true,
                            text: "Units Sold"
                        }
                    },
                    y: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }


    /* =========================================
       21. FETCH PRODUCT PERFORMANCE FROM BACKEND
    ========================================= */

    async function updateProductPerformance(startDate, endDate) {
        const currentRequestId = ++productRequestId;
        const start = formatInputDate(startDate);
        const end = formatInputDate(endDate);

        try {
            const response = await fetch(
                `/api/reports/products?start_date=${encodeURIComponent(start)}&end_date=${encodeURIComponent(end)}`,
                {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to load product performance report."
                );
            }

            // Ignore an older response if a newer date-filter request has started.
            if (currentRequestId !== productRequestId) {
                return;
            }

            const summary = result.summary || {};
            const products = Array.isArray(result.products) ? result.products : [];
            const leastSellingProducts = Array.isArray(result.least_selling_products)
                ? result.least_selling_products
                : [];

            updateProductSummary(summary);
            renderProductPerformanceTable(products);
            renderLeastSellingProducts(leastSellingProducts);
            updateProductPerformanceChart(products);
        } catch (error) {
            if (currentRequestId !== productRequestId) {
                return;
            }

            console.error("Product Performance Report Error:", error);

            if (
                typeof GreenLeafNotifications !== "undefined" &&
                typeof GreenLeafNotifications.showToast === "function"
            ) {
                GreenLeafNotifications.showToast(
                    error.message || "Unable to load product performance report.",
                    "error"
                );
            } else {
                alert(error.message || "Unable to load product performance report.");
            }
        }
    }


    /* =========================================
       22. INITIALIZE PRODUCT PERFORMANCE
    ========================================= */

    updateProductPerformance(initialDates.start, initialDates.end);
    


    
    /* =========================================
       23. CATEGORY ANALYSIS FROM BACKEND
    ========================================= */

    const totalCategoriesElement = document.getElementById("totalCategories");
    const bestCategoryElement = document.getElementById("bestCategory");
    const bestCategoryRevenueElement = document.getElementById("bestCategoryRevenue");
    const weakestCategoryElement = document.getElementById("weakestCategory");
    const weakestCategoryRevenueElement = document.getElementById("weakestCategoryRevenue");

    const categoryTableBody = document.getElementById("categoryPerformanceBody");
    const categoryChartCanvas = document.getElementById("categoryRevenueChart");

    let categoryRevenueChart = null;
    let categoryRequestId = 0;

    function updateCategorySummary(summary, bestCategory, weakestCategory) {

        if (totalCategoriesElement) {
            totalCategoriesElement.textContent =
                Number(summary.total_categories || 0).toLocaleString("en-IN");
        }

        if (bestCategoryElement) {
            bestCategoryElement.textContent =
                bestCategory ? bestCategory.category : "N/A";
        }

        if (bestCategoryRevenueElement) {
            bestCategoryRevenueElement.textContent =
                bestCategory
                    ? formatProductCurrency(bestCategory.revenue) + " revenue"
                    : "₹0 revenue";
        }

        if (weakestCategoryElement) {
            weakestCategoryElement.textContent =
                weakestCategory ? weakestCategory.category : "N/A";
        }

        if (weakestCategoryRevenueElement) {
            weakestCategoryRevenueElement.textContent =
                weakestCategory
                    ? formatProductCurrency(weakestCategory.revenue) + " revenue"
                    : "₹0 revenue";
        }
    }


    /* =========================================
       24. CATEGORY PERFORMANCE TABLE
    ========================================= */

    function renderCategoryTable(categories) {

        if (!categoryTableBody) {
            return;
        }

        if (!categories.length) {
            categoryTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-state">
                        No category sales found for this date range.
                    </td>
                </tr>
            `;
            return;
        }

        const totalRevenue = categories.reduce(
            (total, category) => total + Number(category.revenue || 0),
            0
        );

        categoryTableBody.innerHTML = categories.map(category => {

            const revenue = Number(category.revenue || 0);
            const units = Number(category.units_sold || 0);

            const contribution = totalRevenue > 0
                ? (revenue / totalRevenue) * 100
                : 0;

            const categoryName = escapeProductText(category.category || "Uncategorized");

            return `
                <tr>
                    <td class="category-name-cell">
                        ${categoryName}
                    </td>

                    <td>
                        ${units.toLocaleString("en-IN")}
                    </td>

                    <td class="category-revenue-cell">
                        ${formatProductCurrency(revenue)}
                    </td>

                    <td>
                        <div class="category-contribution">
                            <div class="contribution-track">
                                <div
                                    class="contribution-fill"
                                    style="width: ${contribution}%"
                                ></div>
                            </div>

                            <span class="contribution-value">
                                ${contribution.toFixed(1)}%
                            </span>
                        </div>
                    </td>
                </tr>
            `;

        }).join("");
    }


    /* =========================================
       25. CATEGORY REVENUE DOUGHNUT CHART
    ========================================= */

    function updateCategoryChart(categories) {

        if (!categoryChartCanvas || typeof Chart === "undefined") {
            return;
        }

        const labels = categories.map(
            category => category.category || "Uncategorized"
        );

        const values = categories.map(
            category => Number(category.revenue || 0)
        );

        const chartColors = [
            "#21947a",
            "#43b99a",
            "#e6b141",
            "#4d83c7",
            "#d87955",
            "#8b78bd"
        ];

        if (categoryRevenueChart) {

            categoryRevenueChart.data.labels = labels;
            categoryRevenueChart.data.datasets[0].data = values;
            categoryRevenueChart.update();

            return;
        }

        categoryRevenueChart = new Chart(categoryChartCanvas, {
            type: "doughnut",

            data: {
                labels: labels,

                datasets: [{
                    label: "Category Revenue",
                    data: values,
                    backgroundColor: labels.map(
                        (_, index) => chartColors[index % chartColors.length]
                    ),
                    borderColor: "#ffffff",
                    borderWidth: 3,
                    hoverOffset: 8
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "65%",

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            usePointStyle: true,
                            padding: 18,

                            font: {
                                family: "Inter",
                                size: 11
                            }
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return (
                                    " " +
                                    context.label +
                                    ": " +
                                    formatProductCurrency(context.parsed)
                                );
                            }
                        }
                    }
                }
            }
        });
    }


    /* =========================================
       26. FETCH CATEGORY ANALYSIS FROM BACKEND
    ========================================= */

    async function updateCategoryAnalysis(startDate, endDate) {

        const currentRequestId = ++categoryRequestId;

        const start = formatInputDate(startDate);
        const end = formatInputDate(endDate);

        try {

            const response = await fetch(
                `/api/reports/categories?start_date=${encodeURIComponent(start)}&end_date=${encodeURIComponent(end)}`,
                {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to load category analysis."
                );
            }

            // Ignore outdated responses.
            if (currentRequestId !== categoryRequestId) {
                return;
            }

            const summary = result.summary || {};

            const categories = Array.isArray(result.categories)
                ? result.categories
                : [];

            const bestCategory = result.best_category || null;
            const weakestCategory = result.weakest_category || null;

            updateCategorySummary(
                summary,
                bestCategory,
                weakestCategory
            );

            renderCategoryTable(categories);

            updateCategoryChart(categories);

        } catch (error) {

            if (currentRequestId !== categoryRequestId) {
                return;
            }

            console.error("Category Analysis Error:", error);

            if (
                typeof GreenLeafNotifications !== "undefined" &&
                typeof GreenLeafNotifications.showToast === "function"
            ) {

                GreenLeafNotifications.showToast(
                    error.message || "Unable to load category analysis.",
                    "error"
                );

            } else {

                alert(
                    error.message || "Unable to load category analysis."
                );

            }
        }
    }

    // Initialize Category Analysis
    updateCategoryAnalysis(initialDates.start, initialDates.end);



    
    /* =========================================
       27. PAYMENT ANALYSIS ELEMENTS
    ========================================= */

    const cashRevenueElement = document.getElementById("cashRevenue");
    const upiRevenueElement = document.getElementById("upiRevenue");
    const cardRevenueElement = document.getElementById("cardRevenue");

    const cashContributionElement = document.getElementById("cashContribution");
    const upiContributionElement = document.getElementById("upiContribution");
    const cardContributionElement = document.getElementById("cardContribution");

    const paymentChartCanvas = document.getElementById("paymentRevenueChart");
    const paymentTableBody = document.getElementById("paymentPerformanceBody");

    let paymentChart = null;
    let paymentRequestId = 0;


    /* =========================================
       28. PAYMENT SUMMARY CARDS
    ========================================= */

    function updatePaymentSummary(paymentMethods) {

        const paymentMap = {};

        paymentMethods.forEach(payment => {
            paymentMap[payment.method] = payment;
        });

        const cash = paymentMap["Cash"] || {};
        const upi = paymentMap["UPI"] || {};
        const card = paymentMap["Card"] || {};

        if (cashRevenueElement) {
            cashRevenueElement.textContent =
                formatProductCurrency(cash.revenue || 0);
        }

        if (cashContributionElement) {
            cashContributionElement.textContent =
                `${Number(cash.contribution || 0).toFixed(1)}% contribution`;
        }

        if (upiRevenueElement) {
            upiRevenueElement.textContent =
                formatProductCurrency(upi.revenue || 0);
        }

        if (upiContributionElement) {
            upiContributionElement.textContent =
                `${Number(upi.contribution || 0).toFixed(1)}% contribution`;
        }

        if (cardRevenueElement) {
            cardRevenueElement.textContent =
                formatProductCurrency(card.revenue || 0);
        }

        if (cardContributionElement) {
            cardContributionElement.textContent =
                `${Number(card.contribution || 0).toFixed(1)}% contribution`;
        }
    }


    /* =========================================
       29. PAYMENT REVENUE DOUGHNUT CHART
    ========================================= */

    function updatePaymentChart(paymentMethods) {

        if (!paymentChartCanvas || typeof Chart === "undefined") {
            return;
        }

        const labels = paymentMethods.map(payment => payment.method);

        const revenues = paymentMethods.map(
            payment => Number(payment.revenue || 0)
        );

        const colors = [
            "#e6b141",
            "#21947a",
            "#4d83c7"
        ];

        if (paymentChart) {

            paymentChart.data.labels = labels;
            paymentChart.data.datasets[0].data = revenues;
            paymentChart.update();

            return;
        }

        paymentChart = new Chart(paymentChartCanvas, {
            type: "doughnut",

            data: {
                labels: labels,

                datasets: [{
                    label: "Payment Revenue",
                    data: revenues,
                    backgroundColor: colors,
                    borderColor: "#ffffff",
                    borderWidth: 3,
                    hoverOffset: 8
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "65%",

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            usePointStyle: true,
                            padding: 20,

                            font: {
                                family: "Inter",
                                size: 11
                            }
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label: function (context) {

                                return (
                                    " " +
                                    context.label +
                                    ": " +
                                    formatProductCurrency(context.parsed)
                                );
                            }
                        }
                    }
                }
            }
        });
    }


    /* =========================================
       30. PAYMENT PERFORMANCE TABLE
    ========================================= */

    function renderPaymentTable(paymentMethods) {

        if (!paymentTableBody) {
            return;
        }

        const paymentIcons = {
            Cash: "fa-money-bill-wave",
            UPI: "fa-mobile-screen-button",
            Card: "fa-credit-card"
        };

        paymentTableBody.innerHTML = paymentMethods.map(payment => {

            const method = payment.method;
            const icon = paymentIcons[method] || "fa-wallet";

            const transactions = Number(payment.transactions || 0);
            const revenue = Number(payment.revenue || 0);
            const contribution = Number(payment.contribution || 0);

            return `
                <tr>
                    <td class="payment-method-cell">
                        <i class="fa-solid ${icon}"></i>
                        ${escapeProductText(method)}
                    </td>

                    <td>
                        ${transactions.toLocaleString("en-IN")}
                    </td>

                    <td class="payment-revenue-cell">
                        ${formatProductCurrency(revenue)}
                    </td>

                    <td>
                        <div class="payment-contribution">

                            <div class="contribution-track">
                                <div
                                    class="contribution-fill"
                                    style="width: ${Math.min(100, Math.max(0, contribution))}%"
                                ></div>
                            </div>

                            <span class="contribution-value">
                                ${contribution.toFixed(1)}%
                            </span>

                        </div>
                    </td>
                </tr>
            `;

        }).join("");
    }


    /* =========================================
       31. FETCH PAYMENT ANALYSIS FROM BACKEND
    ========================================= */

    async function updatePaymentAnalysis(startDate, endDate) {

        const currentRequestId = ++paymentRequestId;

        const start = formatInputDate(startDate);
        const end = formatInputDate(endDate);

        try {

            const response = await fetch(
                `/api/reports/payments?start_date=${encodeURIComponent(start)}&end_date=${encodeURIComponent(end)}`,
                {
                    method: "GET",

                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to load payment analysis."
                );
            }

            if (currentRequestId !== paymentRequestId) {
                return;
            }

            const paymentMethods = Array.isArray(result.payment_methods)
                ? result.payment_methods
                : [];

            updatePaymentSummary(paymentMethods);

            updatePaymentChart(paymentMethods);

            renderPaymentTable(paymentMethods);

        } catch (error) {

            if (currentRequestId !== paymentRequestId) {
                return;
            }

            console.error("Payment Analysis Error:", error);

            if (
                typeof GreenLeafNotifications !== "undefined" &&
                typeof GreenLeafNotifications.showToast === "function"
            ) {

                GreenLeafNotifications.showToast(
                    error.message || "Unable to load payment analysis.",
                    "error"
                );

            } else {

                alert(
                    error.message || "Unable to load payment analysis."
                );

            }
        }
    }


    /* =========================================
       32. INITIALIZE PAYMENT ANALYSIS
    ========================================= */

    updatePaymentAnalysis(initialDates.start, initialDates.end);



   
    /* =========================================
       33. DETAILED SALES REPORT ELEMENTS
    ========================================= */

    const salesSearch = document.getElementById("salesSearchInput");
    const salesStartDate = document.getElementById("salesStartDate");
    const salesEndDate = document.getElementById("salesEndDate");
    const applySalesFilter = document.getElementById("applySalesFilter");
    const resetSalesFilter = document.getElementById("resetSalesFilter");
    const salesRecordCount = document.getElementById("salesRecordCount");
    const salesReportBody = document.getElementById("detailedSalesTableBody");
    const completedTransactionCount = document.getElementById("completedTransactionCount");
    const detailedSalesTotal = document.getElementById("detailedSalesTotal");
    const salesEmptyState = document.getElementById("salesEmptyState");

    // Actual sales data will come from the backend.
    let salesReportData = [];
    let salesRequestId = 0;


    /* =========================================
       34. SALES REPORT HELPER FUNCTIONS
    ========================================= */

    function formatSalesDate(dateString) {
        const date = parseInputDate(dateString);

        if (!date) {
            return "Invalid date";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function escapeSalesText(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    }


    /* =========================================
       35. DISPLAY SALES REPORT TABLE
    ========================================= */

    function renderSalesReport(data) {

        if (!salesReportBody) {
            return;
        }

        const totalSalesAmount = data.reduce(
            (total, sale) => total + Number(sale.amount || 0),
            0
        );

        if (salesRecordCount) {
            salesRecordCount.textContent =
                `${data.length} transactions found`;
        }

        if (completedTransactionCount) {
            completedTransactionCount.textContent =
                data.length.toLocaleString("en-IN");
        }

        if (detailedSalesTotal) {
            detailedSalesTotal.textContent =
                formatProductCurrency(totalSalesAmount);
        }

        if (salesEmptyState) {
            salesEmptyState.style.display =
                data.length === 0 ? "block" : "none";
        }

        if (data.length === 0) {

            salesReportBody.innerHTML = `
                <tr>
                    <td colspan="6" class="sales-empty-state">
                        No completed transactions found.
                    </td>
                </tr>
            `;

            return;
        }

        salesReportBody.innerHTML = data.map(function (sale) {

            const paymentClass = String(sale.paymentMethod || "")
                .toLowerCase()
                .replace(/\s+/g, "-");

            return `
                <tr>

                    <td class="sales-invoice-cell">
                        ${escapeSalesText(sale.invoiceId)}
                    </td>

                    <td>
                        ${formatSalesDate(sale.date)}
                    </td>

                    <td class="sales-customer-cell">
                        <div class="sales-customer-name">
                            ${escapeSalesText(sale.customer)}
                        </div>

                        <div class="sales-customer-phone">
                            ${escapeSalesText(sale.phone || "—")}
                        </div>
                    </td>

                    <td>
                        <span class="sales-payment-method ${paymentClass}">
                            ${escapeSalesText(sale.paymentMethod)}
                        </span>
                    </td>

                    <td class="sales-amount-cell">
                        ${formatProductCurrency(Number(sale.amount || 0))}
                    </td>

                    <td>
                        <span class="sales-status-badge completed">
                            ${escapeSalesText(sale.status)}
                        </span>
                    </td>

                </tr>
            `;

        }).join("");
    }


    /* =========================================
       36. FETCH DETAILED SALES FROM BACKEND
    ========================================= */

    async function updateDetailedSalesReport(startDateValue = "", endDateValue = "") {

        const currentRequestId = ++salesRequestId;

        if (salesReportBody) {
            salesReportBody.innerHTML = `
                <tr>
                    <td colspan="6" class="sales-empty-state">
                        Loading sales transactions...
                    </td>
                </tr>
            `;
        }

        try {

            let apiUrl = "/api/reports/sales";

            const queryParameters = new URLSearchParams();

            if (startDateValue) {
                queryParameters.append("start_date", startDateValue);
            }

            if (endDateValue) {
                queryParameters.append("end_date", endDateValue);
            }

            if (queryParameters.toString()) {
                apiUrl += "?" + queryParameters.toString();
            }

            const response = await fetch(apiUrl, {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to load detailed sales report."
                );
            }

            // Ignore outdated API responses.
            if (currentRequestId !== salesRequestId) {
                return;
            }

            // Convert backend records into the existing frontend structure.
            salesReportData = (result.sales || []).map(function (sale) {

                return {
                    invoiceId: sale.invoice_number || "",
                    date: sale.sale_date || "",
                    customer: sale.customer_name || "Walk-in Customer",
                    phone: sale.customer_phone || "",
                    paymentMethod: sale.payment_method || "Unknown",
                    amount: Number(sale.grand_total || 0),

                    // Database Paid status is displayed as Completed.
                    status: String(sale.payment_status || "").toLowerCase() === "paid"
                        ? "Completed"
                        : sale.payment_status || "Unknown"
                };

            });

            // Apply the search field after fetching the latest records.
            filterSalesReport();

        } catch (error) {

            if (currentRequestId !== salesRequestId) {
                return;
            }

            console.error("Detailed Sales Report Error:", error);

            if (salesReportBody) {
                salesReportBody.innerHTML = `
                    <tr>
                        <td colspan="6" class="sales-empty-state">
                            Unable to load sales transactions.
                        </td>
                    </tr>
                `;
            }

            if (salesRecordCount) {
                salesRecordCount.textContent = "Unable to load transactions";
            }

            if (
                typeof GreenLeafNotifications !== "undefined" &&
                typeof GreenLeafNotifications.showToast === "function"
            ) {

                GreenLeafNotifications.showToast(
                    error.message || "Unable to load detailed sales report.",
                    "error"
                );

            } else {

                alert(
                    error.message || "Unable to load detailed sales report."
                );

            }
        }
    }


    /* =========================================
       37. FILTER SALES TRANSACTIONS
    ========================================= */

    function filterSalesReport() {

        const searchValue = salesSearch
            ? salesSearch.value.trim().toLowerCase()
            : "";

        const startValue = salesStartDate
            ? salesStartDate.value
            : "";

        const endValue = salesEndDate
            ? salesEndDate.value
            : "";

        const filteredSales = salesReportData.filter(function (sale) {

            const matchesStatus =
                String(sale.status).toLowerCase() === "completed";

            const searchableText = [
                sale.invoiceId,
                sale.customer,
                sale.phone,
                sale.paymentMethod
            ].join(" ").toLowerCase();

            const matchesSearch =
                searchableText.includes(searchValue);

            const matchesStartDate =
                !startValue || sale.date >= startValue;

            const matchesEndDate =
                !endValue || sale.date <= endValue;

            return (
                matchesStatus &&
                matchesSearch &&
                matchesStartDate &&
                matchesEndDate
            );

        });

        renderSalesReport(filteredSales);
    }


    /* =========================================
       38. APPLY SALES DATE FILTER
    ========================================= */

    if (applySalesFilter) {

        applySalesFilter.addEventListener("click", async function () {

            const startValue = salesStartDate
                ? salesStartDate.value
                : "";

            const endValue = salesEndDate
                ? salesEndDate.value
                : "";

            const startDate = startValue
                ? parseInputDate(startValue)
                : null;

            const endDate = endValue
                ? parseInputDate(endValue)
                : null;

            if (startValue && !startDate) {
                alert("Please select a valid start date.");
                return;
            }

            if (endValue && !endDate) {
                alert("Please select a valid end date.");
                return;
            }

            if (startValue && endValue && startValue > endValue) {
                alert("Start date cannot be after end date.");
                return;
            }

            const todayString = formatInputDate(today);

            if (startValue && startValue > todayString) {
                alert("Start date cannot be in the future.");
                return;
            }

            if (endValue && endValue > todayString) {
                alert("End date cannot be in the future.");
                return;
            }

            // Fetch actual records for the selected date range.
            await updateDetailedSalesReport(startValue, endValue);

        });
    }


    /* =========================================
       39. SALES SEARCH FUNCTIONALITY
    ========================================= */

    if (salesSearch) {

        salesSearch.addEventListener("input", function () {

            // Search the currently fetched database records.
            filterSalesReport();

        });
    }


    /* =========================================
       40. RESET AND INITIALIZE SALES REPORT
    ========================================= */

    if (resetSalesFilter) {

        resetSalesFilter.addEventListener("click", async function () {

            if (salesSearch) {
                salesSearch.value = "";
            }

            if (salesStartDate) {
                salesStartDate.value = "";
            }

            if (salesEndDate) {
                salesEndDate.value = "";
            }

            // No dates means fetch all paid transactions.
            await updateDetailedSalesReport();

        });
    }

    // Load actual database transactions when the page opens.
    updateDetailedSalesReport();
});