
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

        return new Date(
            date.getFullYear(),
            date.getMonth(),
            1
        );

    }

    function getPreviousPeriod(startDate, endDate) {

        const duration = Math.round(
            (endDate - startDate) / 86400000
        ) + 1;

        const previousEnd = new Date(startDate);
        previousEnd.setDate(previousEnd.getDate() - 1);

        const previousStart = new Date(previousEnd);
        previousStart.setDate(
            previousEnd.getDate() - duration + 1
        );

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

            return (
                sale.date &&
                sale.date >= startDate &&
                sale.date <= endDate
            );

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

            const key =
                sale.date.getFullYear() + "-" +
                sale.date.getMonth();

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

            totalRevenueElement.textContent =
                formatCurrency(currentTotal);

        }

        if (previousRevenueElement) {

            previousRevenueElement.textContent =
                formatCurrency(previousTotal);

        }

        if (!revenueGrowthElement || !growthDescriptionElement) {
            return;
        }

        if (previousTotal === 0 && currentTotal > 0) {

            revenueGrowthElement.textContent = "New";
            revenueGrowthElement.style.color = "#238354";

            growthDescriptionElement.textContent =
                "New revenue generated in this period";

        } else if (growth > 0) {

            revenueGrowthElement.textContent =
                "+" + growth.toFixed(1) + "%";

            revenueGrowthElement.style.color = "#238354";

            growthDescriptionElement.textContent =
                "Increase compared with previous period";

        } else if (growth < 0) {

            revenueGrowthElement.textContent =
                growth.toFixed(1) + "%";

            revenueGrowthElement.style.color = "#d84f55";

            growthDescriptionElement.textContent =
                "Decrease compared with previous period";

        } else {

            revenueGrowthElement.textContent = "0.0%";
            revenueGrowthElement.style.color = "#758b82";

            growthDescriptionElement.textContent =
                "No revenue change compared with previous period";

        }

    }


    /* =========================================
       11. HIGHEST AND LOWEST REVENUE DAYS
    ========================================= */

    function updateHighestLowest(highest, lowest) {

        if (highestRevenueElement) {

            highestRevenueElement.textContent =
                highest
                    ? formatCurrency(highest.revenue)
                    : formatCurrency(0);

        }

        if (highestRevenueDateElement) {

            highestRevenueDateElement.textContent =
                highest
                    ? formatDate(parseInputDate(highest.date))
                    : "No sales recorded";

        }

        if (lowestRevenueElement) {

            lowestRevenueElement.textContent =
                lowest
                    ? formatCurrency(lowest.revenue)
                    : formatCurrency(0);

        }

        if (lowestRevenueDateElement) {

            lowestRevenueDateElement.textContent =
                lowest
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
                chartDescription.textContent =
                    "Daily revenue performance";
            }

        } else if (period === "weekly") {

            currentGrouped = groupWeeklyRevenue(currentData);
            previousGrouped = groupWeeklyRevenue(previousData);

            if (chartDescription) {
                chartDescription.textContent =
                    "Weekly revenue performance";
            }

        } else {

            currentGrouped = groupMonthlyRevenue(currentData);
            previousGrouped = groupMonthlyRevenue(previousData);

            if (chartDescription) {
                chartDescription.textContent =
                    "Monthly revenue performance";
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

        revenueChart.data.datasets[1].data =
            alignedPreviousValues;

        revenueChart.update();

    }


    /* =========================================
       13. FETCH AND UPDATE REVENUE REPORT
    ========================================= */

    async function updateReport(startDate, endDate, period) {

        // Prevent older requests from overwriting newer selections.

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

            let result;

            try {
                result = await response.json();
            } catch (jsonError) {
                throw new Error("The server returned an invalid response.");
            }

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Unable to load revenue report."
                );

            }

            // Ignore an older response if a newer request has started.

            if (currentRequestId !== revenueRequestId) {
                return;
            }

            revenueReportData = result;

            salesData = (result.daily_data || []).map(function (item) {

                return {

                    date: parseInputDate(item.date),
                    revenue: Number(item.revenue || 0)

                };

            }).filter(item => item.date !== null);

            previousSalesData = (result.previous_daily_data || []).map(function (item) {

                return {

                    date: parseInputDate(item.date),
                    revenue: Number(item.revenue || 0)

                };

            }).filter(item => item.date !== null);

            updateRevenueSummary(result.summary || {});

            updateHighestLowest(
                result.highest_revenue_day,
                result.lowest_revenue_day
            );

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
       14. PERIOD BUTTON FUNCTIONALITY
    ========================================= */

    function getPeriodDates(period) {

        const end = new Date(today);
        let start = new Date(end);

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

            button.classList.toggle(
                "active",
                button.dataset.period === period
            );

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

                startDateInput.value =
                    formatInputDate(dates.start);

            }

            if (endDateInput) {

                endDateInput.value =
                    formatInputDate(dates.end);

            }

            await updateReport(
                dates.start,
                dates.end,
                period
            );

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

            await updateReport(
                startDate,
                endDate,
                "daily"
            );

        });

    }


    /* =========================================
       16. INITIALIZE REVENUE REPORT
    ========================================= */

    const initialDates = getPeriodDates("daily");

    if (startDateInput) {

        startDateInput.value =
            formatInputDate(initialDates.start);

    }

    if (endDateInput) {

        endDateInput.value =
            formatInputDate(initialDates.end);

    }

    updateReport(
        initialDates.start,
        initialDates.end,
        "daily"
    );


    /* =========================================
       17. PRODUCT PERFORMANCE DEMO DATA
    ========================================= */

    // Temporary sample data.
    // This section will be connected to SaleItem records later.

    const productSalesData = [

        {
            name: "Basmati Rice 5kg",
            units: 145,
            price: 650,
            category: "Grains & Staples"
        },

        {
            name: "Amul Milk 1L",
            units: 132,
            price: 65,
            category: "Dairy"
        },

        {
            name: "Wheat Flour 10kg",
            units: 118,
            price: 480,
            category: "Grains & Staples"
        },

        {
            name: "Sunflower Oil 1L",
            units: 105,
            price: 145,
            category: "Cooking Essentials"
        },

        {
            name: "Tata Salt 1kg",
            units: 98,
            price: 28,
            category: "Grains & Staples"
        },

        {
            name: "Sugar 5kg",
            units: 87,
            price: 240,
            category: "Grains & Staples"
        },

        {
            name: "Maggi Noodles Pack",
            units: 76,
            price: 60,
            category: "Snacks & Beverages"
        },

        {
            name: "Tea Powder 500g",
            units: 64,
            price: 220,
            category: "Snacks & Beverages"
        },

        {
            name: "Toor Dal 1kg",
            units: 52,
            price: 160,
            category: "Grains & Staples"
        },

        {
            name: "Detergent 2kg",
            units: 45,
            price: 190,
            category: "Household & Personal Care"
        },

        {
            name: "Cornflakes 500g",
            units: 12,
            price: 180,
            category: "Snacks & Beverages"
        },

        {
            name: "Peanut Butter 1kg",
            units: 9,
            price: 320,
            category: "Dry Fruits & Spreads"
        },

        {
            name: "Olive Oil 500ml",
            units: 7,
            price: 450,
            category: "Cooking Essentials"
        },

        {
            name: "Organic Honey 500g",
            units: 5,
            price: 280,
            category: "Dry Fruits & Spreads"
        },

        {
            name: "Almonds 250g",
            units: 3,
            price: 350,
            category: "Dry Fruits & Spreads"
        }

    ];


    /* =========================================
       18. PRODUCT REVENUE CALCULATION
    ========================================= */

    const productsWithRevenue = productSalesData.map(product => ({

        ...product,

        revenue: product.units * product.price

    }));

    const sortedProducts = [...productsWithRevenue].sort(
        (a, b) => b.units - a.units
    );

    const topProducts = sortedProducts.slice(0, 10);

    const leastProducts = [...sortedProducts]
        .reverse()
        .slice(0, 5);


    /* =========================================
       19. PRODUCT SUMMARY CARDS
    ========================================= */

    const totalUnits = productsWithRevenue.reduce(
        (sum, product) => sum + product.units,
        0
    );

    const totalProductRevenue = productsWithRevenue.reduce(
        (sum, product) => sum + product.revenue,
        0
    );

    const totalUnitsElement = document.getElementById("totalUnitsSold");

    const productRevenueElement = document.getElementById(
        "productTotalRevenue"
    );

    const productsAnalyzedElement = document.getElementById(
        "productsAnalyzed"
    );

    if (totalUnitsElement) {

        totalUnitsElement.textContent =
            totalUnits.toLocaleString("en-IN");

    }

    if (productRevenueElement) {

        productRevenueElement.textContent =
            formatProductCurrency(totalProductRevenue);

    }

    if (productsAnalyzedElement) {

        productsAnalyzedElement.textContent =
            productsWithRevenue.length;

    }


    /* =========================================
       20. PRODUCT PERFORMANCE TABLE
    ========================================= */

    const productTableBody = document.getElementById(
        "productPerformanceBody"
    );

    if (productTableBody) {

        productTableBody.innerHTML = sortedProducts.map(product => {

            const salesShare = totalUnits > 0
                ? (product.units / totalUnits) * 100
                : 0;

            let performance = "Low";
            let badgeClass = "low";

            if (salesShare >= 10) {

                performance = "High";
                badgeClass = "high";

            } else if (salesShare >= 5) {

                performance = "Medium";
                badgeClass = "medium";

            }

            return `

                <tr>

                    <td class="product-name-cell">
                        ${product.name}
                    </td>

                    <td class="product-units-cell">
                        ${product.units.toLocaleString("en-IN")}
                    </td>

                    <td class="product-revenue-cell">
                        ${formatProductCurrency(product.revenue)}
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


    /* =========================================
       21. LEAST-SELLING PRODUCTS
    ========================================= */

    const leastSellingContainer = document.getElementById(
        "leastSellingProducts"
    );

    if (leastSellingContainer) {

        leastSellingContainer.innerHTML = leastProducts.map(product => `

            <div class="least-selling-item">

                <div>

                    <div class="least-product-name">
                        ${product.name}
                    </div>

                    <div class="least-product-units">
                        Revenue: ${formatProductCurrency(product.revenue)}
                    </div>

                </div>

                <span class="least-selling-count">
                    ${product.units} sold
                </span>

            </div>

        `).join("");

    }


    /* =========================================
       22. TOP 10 PRODUCTS CHART
    ========================================= */

    const topProductsCanvas = document.getElementById(
        "topProductsChart"
    );

    if (topProductsCanvas && typeof Chart !== "undefined") {

        new Chart(topProductsCanvas, {

            type: "bar",

            data: {

                labels: topProducts.map(product => product.name),

                datasets: [{

                    label: "Units Sold",

                    data: topProducts.map(product => product.units),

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
       23. CATEGORY ANALYSIS
    ========================================= */

    const categorySales = {};

    productsWithRevenue.forEach(product => {

        const category = product.category;

        if (!categorySales[category]) {

            categorySales[category] = {

                name: category,
                units: 0,
                revenue: 0,
                products: 0

            };

        }

        categorySales[category].units += product.units;

        categorySales[category].revenue += product.revenue;

        categorySales[category].products += 1;

    });

    const categoryData = Object.values(categorySales);

    const totalCategoryRevenue = categoryData.reduce(
        (total, category) => total + category.revenue,
        0
    );

    categoryData.forEach(category => {

        category.contribution = totalCategoryRevenue > 0
            ? (category.revenue / totalCategoryRevenue) * 100
            : 0;

    });

    categoryData.sort((a, b) => b.revenue - a.revenue);

    const bestCategory = categoryData[0] || null;

    const weakestCategory =
        categoryData[categoryData.length - 1] || null;


    /* =========================================
       24. CATEGORY SUMMARY CARDS
    ========================================= */

    const totalCategoriesElement = document.getElementById(
        "totalCategories"
    );

    const bestCategoryElement = document.getElementById(
        "bestCategory"
    );

    const bestCategoryRevenueElement = document.getElementById(
        "bestCategoryRevenue"
    );

    const weakestCategoryElement = document.getElementById(
        "weakestCategory"
    );

    const weakestCategoryRevenueElement = document.getElementById(
        "weakestCategoryRevenue"
    );

    if (totalCategoriesElement) {

        totalCategoriesElement.textContent = categoryData.length;

    }

    if (bestCategoryElement) {

        bestCategoryElement.textContent =
            bestCategory ? bestCategory.name : "N/A";

    }

    if (bestCategoryRevenueElement) {

        bestCategoryRevenueElement.textContent =
            bestCategory
                ? formatProductCurrency(bestCategory.revenue) + " revenue"
                : "₹0 revenue";

    }

    if (weakestCategoryElement) {

        weakestCategoryElement.textContent =
            weakestCategory ? weakestCategory.name : "N/A";

    }

    if (weakestCategoryRevenueElement) {

        weakestCategoryRevenueElement.textContent =
            weakestCategory
                ? formatProductCurrency(weakestCategory.revenue) + " revenue"
                : "₹0 revenue";

    }


    /* =========================================
       25. CATEGORY PERFORMANCE TABLE
    ========================================= */

    const categoryTableBody = document.getElementById(
        "categoryPerformanceBody"
    );

    if (categoryTableBody) {

        categoryTableBody.innerHTML = categoryData.map(category => `

            <tr>

                <td class="category-name-cell">
                    ${category.name}
                </td>

                <td>
                    ${category.units.toLocaleString("en-IN")}
                </td>

                <td class="category-revenue-cell">
                    ${formatProductCurrency(category.revenue)}
                </td>

                <td>

                    <div class="category-contribution">

                        <div class="contribution-track">

                            <div
                                class="contribution-fill"
                                style="width: ${category.contribution}%"
                            ></div>

                        </div>

                        <span class="contribution-value">
                            ${category.contribution.toFixed(1)}%
                        </span>

                    </div>

                </td>

            </tr>

        `).join("");

    }


    /* =========================================
       26. CATEGORY REVENUE DOUGHNUT CHART
    ========================================= */

    const categoryChartCanvas = document.getElementById(
        "categoryRevenueChart"
    );

    if (categoryChartCanvas && typeof Chart !== "undefined") {

        new Chart(categoryChartCanvas, {

            type: "doughnut",

            data: {

                labels: categoryData.map(category => category.name),

                datasets: [{

                    label: "Category Revenue",

                    data: categoryData.map(category => category.revenue),

                    backgroundColor: [
                        "#21947a",
                        "#43b99a",
                        "#e6b141",
                        "#4d83c7",
                        "#d87955",
                        "#8b78bd"
                    ],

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
       27. PAYMENT TRANSACTION DEMO DATA
    ========================================= */

    const paymentData = [

        {
            transactionId: 101,
            amount: 1250,
            paymentMethod: "UPI",
            date: "2026-12-07"
        },

        {
            transactionId: 102,
            amount: 850,
            paymentMethod: "Cash",
            date: "2026-12-07"
        },

        {
            transactionId: 103,
            amount: 2100,
            paymentMethod: "Card",
            date: "2026-12-07"
        },

        {
            transactionId: 104,
            amount: 650,
            paymentMethod: "UPI",
            date: "2026-12-06"
        },

        {
            transactionId: 105,
            amount: 450,
            paymentMethod: "Cash",
            date: "2026-12-06"
        },

        {
            transactionId: 106,
            amount: 1800,
            paymentMethod: "Card",
            date: "2026-12-06"
        },

        {
            transactionId: 107,
            amount: 950,
            paymentMethod: "UPI",
            date: "2026-12-05"
        },

        {
            transactionId: 108,
            amount: 700,
            paymentMethod: "Cash",
            date: "2026-12-05"
        },

        {
            transactionId: 109,
            amount: 1450,
            paymentMethod: "UPI",
            date: "2026-12-05"
        },

        {
            transactionId: 110,
            amount: 1200,
            paymentMethod: "Card",
            date: "2026-12-05"
        }

    ];


    /* =========================================
       28. PAYMENT REVENUE CALCULATIONS
    ========================================= */

    const paymentMethods = ["Cash", "UPI", "Card"];

    const paymentSummary = paymentMethods.map(function (method) {

        const methodTransactions = paymentData.filter(function (transaction) {

            return transaction.paymentMethod === method;

        });

        const methodRevenue = methodTransactions.reduce(
            (total, transaction) => total + transaction.amount,
            0
        );

        return {

            method: method,

            transactions: methodTransactions.length,

            revenue: methodRevenue,

            contribution: 0

        };

    });

    const totalPaymentRevenue = paymentSummary.reduce(
        (total, payment) => total + payment.revenue,
        0
    );

    paymentSummary.forEach(function (payment) {

        payment.contribution = totalPaymentRevenue > 0
            ? (payment.revenue / totalPaymentRevenue) * 100
            : 0;

    });


    /* =========================================
       29. PAYMENT SUMMARY CARDS
    ========================================= */

    const cashRevenueElement = document.getElementById("cashRevenue");
    const upiRevenueElement = document.getElementById("upiRevenue");
    const cardRevenueElement = document.getElementById("cardRevenue");

    const cashContributionElement = document.getElementById(
        "cashContribution"
    );

    const upiContributionElement = document.getElementById(
        "upiContribution"
    );

    const cardContributionElement = document.getElementById(
        "cardContribution"
    );

    const cashPayment = paymentSummary.find(
        payment => payment.method === "Cash"
    );

    const upiPayment = paymentSummary.find(
        payment => payment.method === "UPI"
    );

    const cardPayment = paymentSummary.find(
        payment => payment.method === "Card"
    );

    if (cashRevenueElement && cashPayment) {

        cashRevenueElement.textContent =
            formatProductCurrency(cashPayment.revenue);

    }

    if (cashContributionElement && cashPayment) {

        cashContributionElement.textContent =
            cashPayment.contribution.toFixed(1) + "% contribution";

    }

    if (upiRevenueElement && upiPayment) {

        upiRevenueElement.textContent =
            formatProductCurrency(upiPayment.revenue);

    }

    if (upiContributionElement && upiPayment) {

        upiContributionElement.textContent =
            upiPayment.contribution.toFixed(1) + "% contribution";

    }

    if (cardRevenueElement && cardPayment) {

        cardRevenueElement.textContent =
            formatProductCurrency(cardPayment.revenue);

    }

    if (cardContributionElement && cardPayment) {

        cardContributionElement.textContent =
            cardPayment.contribution.toFixed(1) + "% contribution";

    }


    /* =========================================
       30. PAYMENT REVENUE DOUGHNUT CHART
    ========================================= */

    const paymentChartCanvas = document.getElementById(
        "paymentRevenueChart"
    );

    if (paymentChartCanvas && typeof Chart !== "undefined") {

        new Chart(paymentChartCanvas, {

            type: "doughnut",

            data: {

                labels: paymentSummary.map(payment => payment.method),

                datasets: [{

                    label: "Payment Revenue",

                    data: paymentSummary.map(payment => payment.revenue),

                    backgroundColor: [
                        "#e6b141",
                        "#21947a",
                        "#4d83c7"
                    ],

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

                                const payment = paymentSummary[context.dataIndex];

                                return (
                                    " " +
                                    payment.method +
                                    ": " +
                                    formatProductCurrency(payment.revenue) +
                                    " (" +
                                    payment.contribution.toFixed(1) +
                                    "%)"
                                );

                            }

                        }

                    }

                }

            }

        });

    }


    /* =========================================
       31. PAYMENT PERFORMANCE TABLE
    ========================================= */

    const paymentTableBody = document.getElementById(
        "paymentPerformanceBody"
    );

    if (paymentTableBody) {

        paymentTableBody.innerHTML = paymentSummary.map(payment => {

            let paymentIcon = "";

            if (payment.method === "Cash") {

                paymentIcon = "fa-money-bill-wave";

            } else if (payment.method === "UPI") {

                paymentIcon = "fa-mobile-screen-button";

            } else if (payment.method === "Card") {

                paymentIcon = "fa-credit-card";

            }

            return `

                <tr>

                    <td class="payment-method-cell">

                        <i class="fa-solid ${paymentIcon}"></i>

                        ${payment.method}

                    </td>

                    <td>
                        ${payment.transactions.toLocaleString("en-IN")}
                    </td>

                    <td class="payment-revenue-cell">
                        ${formatProductCurrency(payment.revenue)}
                    </td>

                    <td>

                        <div class="payment-contribution">

                            <div class="contribution-track">

                                <div
                                    class="contribution-fill"
                                    style="width: ${payment.contribution}%"
                                ></div>

                            </div>

                            <span class="contribution-value">
                                ${payment.contribution.toFixed(1)}%
                            </span>

                        </div>

                    </td>

                </tr>

            `;

        }).join("");

    }


    /* =========================================
       32. DETAILED SALES DEMO DATA
    ========================================= */

    const salesReportData = [

        {
            invoiceId: "INV-2026-001",
            date: "2026-12-07",
            customer: "Rahul Sharma",
            phone: "9876543210",
            paymentMethod: "UPI",
            amount: 1250,
            status: "Completed"
        },

        {
            invoiceId: "INV-2026-002",
            date: "2026-12-07",
            customer: "Priya Verma",
            phone: "9812345670",
            paymentMethod: "Cash",
            amount: 850,
            status: "Completed"
        },

        {
            invoiceId: "INV-2026-003",
            date: "2026-12-07",
            customer: "Aman Thakur",
            phone: "9876501234",
            paymentMethod: "Card",
            amount: 2100,
            status: "Completed"
        },

        {
            invoiceId: "INV-2026-004",
            date: "2026-12-06",
            customer: "Neha Gupta",
            phone: "9898765432",
            paymentMethod: "UPI",
            amount: 650,
            status: "Completed"
        },

        {
            invoiceId: "INV-2026-005",
            date: "2026-12-06",
            customer: "Karan Singh",
            phone: "9876123450",
            paymentMethod: "Cash",
            amount: 450,
            status: "Completed"
        },

        {
            invoiceId: "INV-2026-006",
            date: "2026-12-06",
            customer: "Simran Kaur",
            phone: "9811122233",
            paymentMethod: "Card",
            amount: 1800,
            status: "Completed"
        },

        {
            invoiceId: "INV-2026-007",
            date: "2026-12-05",
            customer: "Arjun Mehta",
            phone: "9890011223",
            paymentMethod: "UPI",
            amount: 950,
            status: "Completed"
        },

        {
            invoiceId: "INV-2026-008",
            date: "2026-12-05",
            customer: "Ananya Sharma",
            phone: "9870012345",
            paymentMethod: "Cash",
            amount: 700,
            status: "Completed"
        },

        {
            invoiceId: "INV-2026-009",
            date: "2026-12-05",
            customer: "Rohit Kumar",
            phone: "9810098765",
            paymentMethod: "UPI",
            amount: 1450,
            status: "Completed"
        },

        {
            invoiceId: "INV-2026-010",
            date: "2026-12-05",
            customer: "Isha Verma",
            phone: "9898989898",
            paymentMethod: "Card",
            amount: 1200,
            status: "Completed"
        }

    ];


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

    const completedTransactionCount = document.getElementById(
        "completedTransactionCount"
    );

    const detailedSalesTotal = document.getElementById(
        "detailedSalesTotal"
    );

    const salesEmptyState = document.getElementById("salesEmptyState");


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
                            ${escapeSalesText(sale.phone)}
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
       36. FILTER SALES TRANSACTIONS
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
       37. APPLY SALES DATE FILTER
    ========================================= */

    if (applySalesFilter) {

        applySalesFilter.addEventListener("click", function () {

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

            filterSalesReport();

        });

    }


    /* =========================================
       38. SALES SEARCH FUNCTIONALITY
    ========================================= */

    if (salesSearch) {

        salesSearch.addEventListener("input", function () {

            filterSalesReport();

        });

    }


    /* =========================================
       39. RESET SALES FILTERS
    ========================================= */

    if (resetSalesFilter) {

        resetSalesFilter.addEventListener("click", function () {

            if (salesSearch) {
                salesSearch.value = "";
            }

            if (salesStartDate) {
                salesStartDate.value = "";
            }

            if (salesEndDate) {
                salesEndDate.value = "";
            }

            renderSalesReport(
                salesReportData.filter(sale =>
                    sale.status.toLowerCase() === "completed"
                )
            );

        });

    }


    /* =========================================
       40. INITIALIZE DETAILED SALES REPORT
    ========================================= */

    renderSalesReport(
        salesReportData.filter(sale =>
            sale.status.toLowerCase() === "completed"
        )
    );


});
