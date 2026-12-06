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

    function formatDate(date) {
        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    // Format date for HTML date inputs without timezone issues.

    function formatInputDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    currentDateElement.textContent = formatDate(today);

    /* =========================================
       3. SAMPLE SALES DATA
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

    // Convert a number into Indian Rupee format.

    function formatCurrency(amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(amount);
    }

    // Format a date for chart labels.

    function formatShortDate(date) {
        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short"
        });
    }

    // Get the start of the week (Monday).

    function getWeekStart(date) {

        const result = new Date(date);
        const day = result.getDay();
        const difference = day === 0 ? -6 : 1 - day;

        result.setDate(result.getDate() + difference);
        result.setHours(0, 0, 0, 0);

        return result;
    }

    // Get the start of the month.

    function getMonthStart(date) {
        return new Date(
            date.getFullYear(),
            date.getMonth(),
            1
        );
    }

    // Get the previous comparable period.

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
       5. CHART INITIALIZATION
    ========================================= */

    let revenueChart = null;

    // Do not stop the entire script if Chart.js is unavailable.
    // Product Performance can still load independently.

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
                                return "₹" + value.toLocaleString("en-IN");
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
            function (total, sale) {
                return total + sale.revenue;
            },
            0
        );

        const previousTotal = previousData.reduce(
            function (total, sale) {
                return total + sale.revenue;
            },
            0
        );

        totalRevenueElement.textContent =
            formatCurrency(currentTotal);

        previousRevenueElement.textContent =
            formatCurrency(previousTotal);

        // Calculate percentage growth.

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

        revenueGrowthElement.textContent = growthText;

        // Change growth card colour based on performance.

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

    /* =========================================
       11. FIND HIGHEST AND LOWEST REVENUE DAYS
    ========================================= */

    function updateHighestLowest(data) {

        if (data.length === 0) {

            highestRevenueElement.textContent = "₹0";
            highestRevenueDateElement.textContent = "No data available";

            lowestRevenueElement.textContent = "₹0";
            lowestRevenueDateElement.textContent = "No data available";

            return;
        }

        const highest = data.reduce(function (a, b) {
            return a.revenue > b.revenue ? a : b;
        });

        const lowest = data.reduce(function (a, b) {
            return a.revenue < b.revenue ? a : b;
        });

        highestRevenueElement.textContent =
            formatCurrency(highest.revenue);

        highestRevenueDateElement.textContent =
            formatDate(highest.date);

        lowestRevenueElement.textContent =
            formatCurrency(lowest.revenue);

        lowestRevenueDateElement.textContent =
            formatDate(lowest.date);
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

            chartDescription.textContent =
                "Daily revenue performance";

        } else if (period === "weekly") {

            currentGrouped = groupWeeklyRevenue(currentData);
            previousGrouped = groupWeeklyRevenue(previousData);

            chartDescription.textContent =
                "Weekly revenue performance";

        } else {

            currentGrouped = groupMonthlyRevenue(currentData);
            previousGrouped = groupMonthlyRevenue(previousData);

            chartDescription.textContent =
                "Monthly revenue performance";

        }

        const labels = currentGrouped.map(function (item) {
            return item.label;
        });

        const currentValues = currentGrouped.map(function (item) {
            return item.revenue;
        });

        const previousValues = previousGrouped.map(function (item) {
            return item.revenue;
        });

        // Align previous-period values with current chart labels.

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

        // Get current period sales.

        const currentData = getRevenueForPeriod(
            startDate,
            endDate
        );

        // Calculate previous comparable period.

        const previousPeriod = getPreviousPeriod(
            startDate,
            endDate
        );

        const previousData = getRevenueForPeriod(
            previousPeriod.start,
            previousPeriod.end
        );

        // Update all report sections.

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
        end.setHours(0, 0, 0, 0);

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

            startDateInput.value =
                formatInputDate(dates.start);

            endDateInput.value =
                formatInputDate(dates.end);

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

    applyDateFilter.addEventListener("click", function () {

        if (!startDateInput.value || !endDateInput.value) {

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

    /* =========================================
       16. INITIALIZE REPORT
    ========================================= */

    const initialDates = getPeriodDates("daily");

    startDateInput.value =
        formatInputDate(initialDates.start);

    endDateInput.value =
        formatInputDate(initialDates.end);

    updateReport(
        initialDates.start,
        initialDates.end,
        "daily"
    );

    /* =========================================
       17. PRODUCT PERFORMANCE
    ========================================= */

    // Sample product sales data.
    // Revenue = Units Sold × Selling Price.

    const productSalesData = [

        { name: "Basmati Rice 5kg", units: 145, price: 650 },
        { name: "Amul Milk 1L", units: 132, price: 65 },
        { name: "Wheat Flour 10kg", units: 118, price: 480 },
        { name: "Sunflower Oil 1L", units: 105, price: 145 },
        { name: "Tata Salt 1kg", units: 98, price: 28 },
        { name: "Sugar 5kg", units: 87, price: 240 },
        { name: "Maggi Noodles Pack", units: 76, price: 60 },
        { name: "Tea Powder 500g", units: 64, price: 220 },
        { name: "Toor Dal 1kg", units: 52, price: 160 },
        { name: "Detergent 2kg", units: 45, price: 190 },
        { name: "Cornflakes 500g", units: 12, price: 180 },
        { name: "Peanut Butter 1kg", units: 9, price: 320 },
        { name: "Olive Oil 500ml", units: 7, price: 450 },
        { name: "Organic Honey 500g", units: 5, price: 280 },
        { name: "Almonds 250g", units: 3, price: 350 }

    ];

    // Calculate revenue for every product.

    const productsWithRevenue = productSalesData.map(product => ({

        ...product,

        revenue: product.units * product.price

    }));

    // Sort products by units sold (highest to lowest).

    const sortedProducts = [...productsWithRevenue].sort(
        (a, b) => b.units - a.units
    );

    // Get top 10 products.

    const topProducts = sortedProducts.slice(0, 10);

    // Get least-selling 5 products.

    const leastProducts = [...sortedProducts]
        .reverse()
        .slice(0, 5);

    // Format product revenue in Indian Rupees.

    function formatProductCurrency(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(amount);

    }

    /* =========================================
       18. UPDATE PRODUCT SUMMARY CARDS
    ========================================= */

    const totalUnits = productsWithRevenue.reduce(
        (sum, product) => sum + product.units,
        0
    );

    const totalProductRevenue = productsWithRevenue.reduce(
        (sum, product) => sum + product.revenue,
        0
    );

    document.getElementById("totalUnitsSold").textContent =
        totalUnits.toLocaleString("en-IN");

    document.getElementById("productTotalRevenue").textContent =
        formatProductCurrency(totalProductRevenue);

    document.getElementById("productsAnalyzed").textContent =
        productsWithRevenue.length;

    /* =========================================
       19. DYNAMIC PRODUCT PERFORMANCE LABELS
    ========================================= */

    const productTableBody = document.getElementById(
        "productPerformanceBody"
    );

    const totalProductUnits = totalUnits;

    productTableBody.innerHTML = sortedProducts.map(product => {

        // Calculate this product's share of total units sold.

        const salesShare = totalProductUnits > 0
            ? (product.units / totalProductUnits) * 100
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

    /* =========================================
       20. LEAST-SELLING PRODUCTS
    ========================================= */

    const leastSellingContainer = document.getElementById(
        "leastSellingProducts"
    );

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

    /* =========================================
       21. TOP 10 PRODUCTS CHART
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

});