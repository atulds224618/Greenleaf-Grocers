
document.addEventListener("DOMContentLoaded", function () {

    // ==========================================
    // 1. GET DASHBOARD ELEMENTS
    // ==========================================

    const totalRevenue = document.getElementById("totalRevenue");
    const averageBillValue = document.getElementById("averageBillValue");
    const lowStockCount = document.getElementById("lowStockCount");
    const topCategoryShare = document.getElementById("topCategoryShare");
    const topCategoryName = document.getElementById("topCategoryName");

    const salesChartBars = document.getElementById("salesChartBars");
    const chartYLabels = document.getElementById("chartYLabels");

    const lowStockList = document.querySelector(".stock-list");


    // ==========================================
    // 2. FORMAT CURRENCY
    // ==========================================

    function formatCurrency(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(amount);

    }


    // ==========================================
    // 3. LOAD DASHBOARD DATA
    // ==========================================

    async function loadDashboardData() {

        try {

            const response = await fetch("/api/dashboard");

            if (!response.ok) {
                throw new Error("Unable to fetch dashboard data.");
            }

            const data = await response.json();

            if (!data.success) {
                throw new Error(data.message || "Dashboard data unavailable.");
            }

            // Update KPI cards
            updateKPIs(data.kpis);

            // Update sales chart
            updateSalesChart(data.sales_overview);

            // Update low stock products
            updateLowStockItems(data.low_stock_items);

        }

        catch (error) {

            console.error("Dashboard Error:", error);

            totalRevenue.textContent = "Unavailable";
            averageBillValue.textContent = "Unavailable";
            lowStockCount.textContent = "Unavailable";
            topCategoryShare.textContent = "Unavailable";

        }

    }


    // ==========================================
    // 4. UPDATE KPI CARDS
    // ==========================================

    function updateKPIs(kpis) {

        totalRevenue.textContent = formatCurrency(
            kpis.total_revenue
        );

        averageBillValue.textContent = formatCurrency(
            kpis.average_bill_value
        );

        lowStockCount.textContent = kpis.low_stock_count;

        topCategoryShare.textContent =
            `${kpis.top_category_share.toFixed(2)}%`;

        topCategoryName.textContent =
            kpis.top_category || "No sales yet";

    }


    // ==========================================
    // 5. UPDATE SALES OVERVIEW CHART
    // ==========================================

    function updateSalesChart(salesData) {

        salesChartBars.innerHTML = "";
        chartYLabels.innerHTML = "";

        if (!salesData || salesData.length === 0) {

            salesChartBars.textContent = "No sales data available.";
            return;

        }

        // Find highest daily revenue
        const highestRevenue = Math.max(
            ...salesData.map(day => day.revenue),
            0
        );

        // Calculate a suitable chart scale
        const chartMaximum = Math.max(
            1000,
            Math.ceil(highestRevenue / 1000) * 1000
        );

        // Generate six Y-axis labels
        for (let i = 5; i >= 0; i--) {

            const labelValue = (chartMaximum / 5) * i;

            const label = document.createElement("span");

            label.textContent =
                labelValue >= 1000
                    ? `₹${labelValue / 1000}k`
                    : `₹${labelValue}`;

            chartYLabels.appendChild(label);

        }

        // Generate daily bars
        salesData.forEach(day => {

            const column = document.createElement("div");
            column.className = "chart-column";

            const bar = document.createElement("div");
            bar.className = "bar";

            const barHeight =
                (day.revenue / chartMaximum) * 100;

            bar.style.height = `${barHeight}%`;

            // Show revenue when hovering over a bar
            bar.title = `${day.label}: ${formatCurrency(day.revenue)}`;

            const dayLabel = document.createElement("span");
            dayLabel.textContent = day.label;

            column.appendChild(bar);
            column.appendChild(dayLabel);

            salesChartBars.appendChild(column);

        });

    }


    // ==========================================
    // 6. UPDATE LOW STOCK PRODUCTS
    // ==========================================

    function updateLowStockItems(products) {

        // Clear existing hardcoded products
        lowStockList.innerHTML = "";

        // Handle empty stock list
        if (!products || products.length === 0) {

            const emptyMessage = document.createElement("div");

            emptyMessage.className = "stock-item";

            const messageContent = document.createElement("div");

            const messageTitle = document.createElement("strong");
            messageTitle.textContent = "All products are well stocked!";

            const messageDescription = document.createElement("small");
            messageDescription.textContent =
                "No items currently need restocking.";

            messageContent.appendChild(messageTitle);
            messageContent.appendChild(messageDescription);

            emptyMessage.appendChild(messageContent);

            lowStockList.appendChild(emptyMessage);

            return;

        }

        // Display actual low-stock products
        products.forEach(product => {

            const stockItem = document.createElement("div");

            stockItem.className = "stock-item";

            const productInfo = document.createElement("div");

            const productName = document.createElement("strong");
            productName.textContent = product.product_name;

            const productCategory = document.createElement("small");
            productCategory.textContent = product.category;

            productInfo.appendChild(productName);
            productInfo.appendChild(productCategory);

            const stockBadge = document.createElement("span");

            stockBadge.className = "stock-badge";

            stockBadge.textContent =
                `${product.stock_quantity} ${product.unit} left`;

            stockItem.appendChild(productInfo);
            stockItem.appendChild(stockBadge);

            lowStockList.appendChild(stockItem);

        });

    }


    // ==========================================
    // 7. INITIALIZE DASHBOARD
    // ==========================================

    loadDashboardData();

});
