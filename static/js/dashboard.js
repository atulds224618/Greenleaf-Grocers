
document.addEventListener("DOMContentLoaded", function () {

    /* =========================================
       1. INITIALIZE DASHBOARD ELEMENTS
    ========================================= */

    const totalRevenue = document.getElementById("totalRevenue");
    const averageBillValue = document.getElementById("averageBillValue");
    const stockTurnover = document.getElementById("stockTurnover");
    const lowStockCount = document.getElementById("lowStockCount");

    const topCategoryShare = document.getElementById("topCategoryShare");
    const topCategoryName = document.getElementById("topCategoryName");

    const salesChartBars = document.getElementById("salesChartBars");
    const chartYLabels = document.getElementById("chartYLabels");

    const lowStockList = document.querySelector(".stock-list");
    const recentSalesBody = document.getElementById("recentSalesBody");


    /* =========================================
       2. HELPER FUNCTIONS
    ========================================= */

    // Format numbers into Indian currency format.
    function formatCurrency(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);

    }


    // Safely create a table cell.
    function createTableCell(value) {

        const cell = document.createElement("td");
        cell.textContent = value;

        return cell;

    }


    /* =========================================
       3. FETCH DASHBOARD DATA FROM BACKEND
    ========================================= */

    async function loadDashboardData() {

        try {

            const response = await fetch("/api/dashboard");

            if (!response.ok) {
                throw new Error("Unable to fetch dashboard data.");
            }

            const data = await response.json();

            if (!data.success) {
                throw new Error(
                    data.message || "Dashboard data unavailable."
                );
            }

            // Update dashboard sections.
            updateKPIs(data.kpis);

            updateSalesChart(data.sales_overview);

            updateLowStockItems(data.low_stock_items);

            updateRecentSales(data.recent_sales);

        } catch (error) {

            console.error("Dashboard Error:", error);

            totalRevenue.textContent = "Unavailable";
            averageBillValue.textContent = "Unavailable";
            stockTurnover.textContent = "Unavailable";
            lowStockCount.textContent = "Unavailable";

            topCategoryShare.textContent = "Unavailable";
            topCategoryName.textContent = "Data unavailable";

            salesChartBars.innerHTML = `
                <p class="chart-empty">
                    Unable to load sales data.
                </p>
            `;

            lowStockList.innerHTML = `
                <div class="stock-item">
                    <div>
                        <strong>Unable to load stock data.</strong>
                        <small>Please try again later.</small>
                    </div>
                </div>
            `;

            recentSalesBody.innerHTML = `
                <tr>
                    <td colspan="6">
                        Unable to load recent sales.
                    </td>
                </tr>
            `;

        }

    }


    /* =========================================
       4. UPDATE KPI CARDS
    ========================================= */

    function updateKPIs(kpis) {

        totalRevenue.textContent = formatCurrency(
            kpis.total_revenue
        );

        averageBillValue.textContent = formatCurrency(
            kpis.average_bill_value
        );

        // Estimated inventory turnover.
        stockTurnover.textContent =
            `${Number(kpis.inventory_turnover || 0).toFixed(2)}x`;

        // Add a tooltip explaining the estimate.
        stockTurnover.title =
            `Estimated turnover based on average inventory value of ${
                formatCurrency(kpis.average_inventory_value)
            }`;

        lowStockCount.textContent = kpis.low_stock_count;

        topCategoryShare.textContent =
            `${Number(kpis.top_category_share || 0).toFixed(2)}%`;

        topCategoryName.textContent =
            kpis.top_category || "No sales yet";

    }


    /* =========================================
       5. UPDATE SALES OVERVIEW CHART
    ========================================= */

    function updateSalesChart(salesData) {

        salesChartBars.innerHTML = "";
        chartYLabels.innerHTML = "";

        if (!salesData || salesData.length === 0) {

            salesChartBars.textContent =
                "No sales data available.";

            return;

        }

        // Find the highest daily revenue.
        const highestRevenue = Math.max(
            ...salesData.map(day => Number(day.revenue) || 0),
            0
        );

        // Set chart maximum.
        const chartMaximum = Math.max(
            1000,
            Math.ceil(highestRevenue / 1000) * 1000
        );

        // Generate Y-axis labels.
        for (let i = 5; i >= 0; i--) {

            const labelValue = (chartMaximum / 5) * i;

            const label = document.createElement("span");

            label.textContent =
                labelValue >= 1000
                    ? `₹${labelValue / 1000}k`
                    : `₹${labelValue}`;

            chartYLabels.appendChild(label);

        }

        // Generate daily sales bars.
        salesData.forEach(day => {

            const revenue = Number(day.revenue) || 0;

            const column = document.createElement("div");
            column.className = "chart-column";

            const bar = document.createElement("div");
            bar.className = "bar";

            const barHeight =
                (revenue / chartMaximum) * 100;

            bar.style.height = `${barHeight}%`;

            bar.title =
                `${day.label}: ${formatCurrency(revenue)}`;

            const dayLabel = document.createElement("span");

            dayLabel.textContent = day.label;

            column.appendChild(bar);
            column.appendChild(dayLabel);

            salesChartBars.appendChild(column);

        });

    }


    /* =========================================
       6. UPDATE LOW STOCK ITEMS
    ========================================= */

    function updateLowStockItems(products) {

        lowStockList.innerHTML = "";

        if (!products || products.length === 0) {

            const emptyMessage = document.createElement("div");

            emptyMessage.className = "stock-item";

            const messageContent = document.createElement("div");

            const messageTitle = document.createElement("strong");

            messageTitle.textContent =
                "All products are well stocked!";

            const messageDescription =
                document.createElement("small");

            messageDescription.textContent =
                "No items currently need restocking.";

            messageContent.appendChild(messageTitle);
            messageContent.appendChild(messageDescription);

            emptyMessage.appendChild(messageContent);

            lowStockList.appendChild(emptyMessage);

            return;

        }

        products.forEach(product => {

            const stockItem = document.createElement("div");

            stockItem.className = "stock-item";

            const productInfo = document.createElement("div");

            const productName = document.createElement("strong");

            productName.textContent =
                product.product_name;

            const productCategory = document.createElement("small");

            productCategory.textContent =
                product.category || "Uncategorized";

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


    /* =========================================
       7. UPDATE RECENT SALES TABLE
    ========================================= */

    function updateRecentSales(sales) {

        recentSalesBody.innerHTML = "";

        // Handle empty sales history.
        if (!sales || sales.length === 0) {

            const row = document.createElement("tr");

            const cell = document.createElement("td");

            cell.colSpan = 6;

            cell.textContent =
                "No sales transactions available yet.";

            row.appendChild(cell);

            recentSalesBody.appendChild(row);

            return;

        }

        // Generate a row for every recent sale.
        sales.forEach(sale => {

            const row = document.createElement("tr");

            // Sale ID / Invoice Number
            row.appendChild(
                createTableCell(sale.invoice_number || "N/A")
            );

            // Sale Date
            row.appendChild(
                createTableCell(sale.sale_date || "N/A")
            );

            // Customer Name
            row.appendChild(
                createTableCell(
                    sale.customer_name || "Walk-in Customer"
                )
            );

            // Total Items
            row.appendChild(
                createTableCell(
                    sale.total_items ?? 0
                )
            );

            // Grand Total
            row.appendChild(
                createTableCell(
                    formatCurrency(sale.grand_total)
                )
            );

            // Payment Status
            const statusCell = document.createElement("td");

            const statusBadge = document.createElement("span");

            statusBadge.className = "status-badge";

            const status = String(
                sale.payment_status || "Unknown"
            );

            statusBadge.textContent = status;

            statusCell.appendChild(statusBadge);

            row.appendChild(statusCell);

            recentSalesBody.appendChild(row);

        });

    }


    /* =========================================
       8. INITIALIZE DASHBOARD
    ========================================= */

    loadDashboardData();

});
