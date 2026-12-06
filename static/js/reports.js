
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
       2. CURRENT DATE
    ========================================= */

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    function formatDate(date) {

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

    if (currentDateElement) {
        currentDateElement.textContent = formatDate(today);
    }

    /* =========================================
       3. SAMPLE REVENUE DATA
    ========================================= */

    // Temporary demo data.
    // Later this data will come from the database.

    const sampleSalesData = [
        4200, 5600, 3800, 7200, 6100,
        4900, 8500, 9200, 5400, 6800,
        7600, 4300, 8100, 9500, 6200,
        7100, 8800, 5200, 6700, 10300,
        7900, 5900, 8600, 11200, 7400,
        9300, 6500, 9800, 12000, 8900
    ];

    const salesData = [];

    for (let i = 29; i >= 0; i--) {

        const date = new Date(today);
        date.setDate(today.getDate() - i);

        salesData.push({

            date: new Date(
                date.getFullYear(),
                date.getMonth(),
                date.getDate()
            ),

            revenue: sampleSalesData[29 - i]

        });

    }

    /* =========================================
       4. HELPER FUNCTIONS
    ========================================= */

    function formatCurrency(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(amount);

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

    // Previous period with the same number of days.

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

    function getRevenueForPeriod(startDate, endDate) {

        return salesData.filter(function (sale) {

            return (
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

    function updateRevenueSummary(currentData, previousData) {

        const currentTotal = currentData.reduce(
            (total, sale) => total + sale.revenue,
            0
        );

        const previousTotal = previousData.reduce(
            (total, sale) => total + sale.revenue,
            0
        );

        if (totalRevenueElement) {
            totalRevenueElement.textContent =
                formatCurrency(currentTotal);
        }

        if (previousRevenueElement) {
            previousRevenueElement.textContent =
                formatCurrency(previousTotal);
        }

        let growth = 0;

        if (previousTotal > 0) {

            growth = (
                (currentTotal - previousTotal) /
                previousTotal
            ) * 100;

        } else if (currentTotal > 0) {

            growth = 100;

        }

        const growthText =
            (growth > 0 ? "+" : "") +
            growth.toFixed(1) +
            "%";

        if (revenueGrowthElement) {
            revenueGrowthElement.textContent = growthText;
        }

        if (revenueGrowthElement && growthDescriptionElement) {

            if (growth > 0) {

                revenueGrowthElement.style.color = "#238354";

                growthDescriptionElement.textContent =
                    "Increase compared with previous period";

            } else if (growth < 0) {

                revenueGrowthElement.style.color = "#d84f55";

                growthDescriptionElement.textContent =
                    "Decrease compared with previous period";

            } else {

                revenueGrowthElement.style.color = "#758b82";

                growthDescriptionElement.textContent =
                    "No revenue change compared with previous period";

            }

        }

    }

    /* =========================================
       11. HIGHEST AND LOWEST REVENUE DAYS
    ========================================= */

    function updateHighestLowest(data) {

        if (data.length === 0) {

            if (highestRevenueElement) {
                highestRevenueElement.textContent = "₹0";
            }

            if (highestRevenueDateElement) {
                highestRevenueDateElement.textContent = "No data available";
            }

            if (lowestRevenueElement) {
                lowestRevenueElement.textContent = "₹0";
            }

            if (lowestRevenueDateElement) {
                lowestRevenueDateElement.textContent = "No data available";
            }

            return;

        }

        const highest = data.reduce((a, b) =>
            a.revenue > b.revenue ? a : b
        );

        const lowest = data.reduce((a, b) =>
            a.revenue < b.revenue ? a : b
        );

        if (highestRevenueElement) {
            highestRevenueElement.textContent =
                formatCurrency(highest.revenue);
        }

        if (highestRevenueDateElement) {
            highestRevenueDateElement.textContent =
                formatDate(highest.date);
        }

        if (lowestRevenueElement) {
            lowestRevenueElement.textContent =
                formatCurrency(lowest.revenue);
        }

        if (lowestRevenueDateElement) {
            lowestRevenueDateElement.textContent =
                formatDate(lowest.date);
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
       13. MAIN REPORT UPDATE FUNCTION
    ========================================= */

    function updateReport(startDate, endDate, period) {

        const currentData = getRevenueForPeriod(
            startDate,
            endDate
        );

        const previousPeriod = getPreviousPeriod(
            startDate,
            endDate
        );

        const previousData = getRevenueForPeriod(
            previousPeriod.start,
            previousPeriod.end
        );

        updateRevenueSummary(currentData, previousData);

        updateHighestLowest(currentData);

        updateRevenueChart(
            currentData,
            previousData,
            period
        );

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

        button.addEventListener("click", function () {

            const period = button.dataset.period;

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

            updateReport(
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

        applyDateFilter.addEventListener("click", function () {

            if (
                !startDateInput ||
                !endDateInput ||
                !startDateInput.value ||
                !endDateInput.value
            ) {

                alert("Please select both start and end dates.");

                return;

            }

            const startDate = new Date(
                startDateInput.value + "T00:00:00"
            );

            const endDate = new Date(
                endDateInput.value + "T00:00:00"
            );

            if (startDate > endDate) {

                alert("Start date cannot be after end date.");

                return;

            }

            if (endDate > today) {

                alert("End date cannot be in the future.");

                return;

            }

            setActivePeriod(null);

            updateReport(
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
       17. PRODUCT PERFORMANCE DATA
    ========================================= */

    // Revenue = Units Sold × Selling Price.
    // Each product belongs to a category.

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

    function formatProductCurrency(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(amount);

    }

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

    // Group products according to their categories.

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

    // Convert category object into an array.

    const categoryData = Object.values(categorySales);

    // Calculate total category revenue.

    const totalCategoryRevenue = categoryData.reduce(
        (total, category) => total + category.revenue,
        0
    );

    // Calculate each category's revenue contribution.

    categoryData.forEach(category => {

        category.contribution = totalCategoryRevenue > 0
            ? (category.revenue / totalCategoryRevenue) * 100
            : 0;

    });

    // Sort categories by revenue, highest to lowest.

    categoryData.sort((a, b) => b.revenue - a.revenue);

    // Find the best and lowest revenue categories.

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

});
