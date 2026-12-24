
// ===================================
// 1. DATA AND ELEMENTS
// ===================================

let transactions = JSON.parse(
    localStorage.getItem("transactions")
) || [];

let editingId = null;

let categoryChart = null;
let monthlyChart = null;

const transactionForm = document.getElementById("transactionForm");
const transactionList = document.getElementById("transactionList");
const recentTransactions = document.getElementById("recentTransactions");

const themeToggle = document.getElementById("themeToggle");

const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const searchInput = document.getElementById("search");
const filterInput = document.getElementById("filter");

const analyticsMonth = document.getElementById("analyticsMonth");

// ===================================
// 2. HELPER FUNCTIONS
// ===================================

function getLocalDate() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getCurrentMonth() {
    return getLocalDate().slice(0, 7);
}

function formatMoney(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function saveData() {
    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function getAnalyticsTransactions() {
    const selectedMonth = analyticsMonth.value;

    if (!selectedMonth) {
        return transactions;
    }

    return transactions.filter(item =>
        item.date.startsWith(selectedMonth)
    );
}

// ===================================
// 3. DASHBOARD SUMMARY
// ===================================

function updateSummary() {
    let income = 0;
    let expense = 0;

    transactions.forEach(item => {
        if (item.type === "income") {
            income += Number(item.amount);
        } else {
            expense += Number(item.amount);
        }
    });

    document.getElementById("totalIncome").textContent =
        formatMoney(income);

    document.getElementById("totalExpense").textContent =
        formatMoney(expense);

    document.getElementById("balance").textContent =
        formatMoney(income - expense);
}

// ===================================
// 4. DISPLAY TRANSACTIONS
// ===================================

function displayTransactions() {
    const searchText = searchInput.value.toLowerCase();
    const selectedFilter = filterInput.value;

    const filtered = transactions.filter(item => {
        const matchesSearch =
            item.title.toLowerCase().includes(searchText) ||
            item.category.toLowerCase().includes(searchText);

        const matchesType =
            selectedFilter === "all" ||
            item.type === selectedFilter;

        return matchesSearch && matchesType;
    });

    if (filtered.length === 0) {
        transactionList.innerHTML =
            "<p>No matching transactions found.</p>";
        return;
    }

    transactionList.innerHTML = filtered.map(item => `
        <div class="transaction-item">

            <div class="transaction-details">
                <strong>${escapeHTML(item.title)}</strong>
                <p>
                    ${escapeHTML(item.category)} |
                    ${escapeHTML(item.date)}
                </p>
            </div>

            <div class="transaction-amount ${
                item.type === "income" ? "income-text" : "expense-text"
            }">
                ${item.type === "income" ? "+" : "-"}${formatMoney(item.amount)}
            </div>

            <div class="transaction-actions">
                <button class="edit-btn"
                    onclick="editTransaction('${item.id}')">
                    Edit
                </button>

                <button class="delete-btn"
                    onclick="deleteTransaction('${item.id}')">
                    Delete
                </button>
            </div>

        </div>
    `).join("");
}

// ===================================
// 5. ADD AND EDIT TRANSACTIONS
// ===================================

transactionForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const title = titleInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    if (!title || !Number.isFinite(amount) || amount <= 0 || !date) {
        alert("Please enter valid transaction details.");
        return;
    }
     
// Calculate current available balance
const availableBalance = transactions.reduce((balance, item) => {
    if (editingId !== null && item.id === editingId) {
        return balance;
    }

    return balance + (
        item.type === "income"
            ? Number(item.amount)
            : -Number(item.amount)
    );
}, 0);

// Check whether expense exceeds available balance
if (type === "expense" && amount > availableBalance) {
    alert(
        `Warning! Balance is low. Available balance: ${formatMoney(availableBalance)}`
    );
    return;
}

    if (editingId !== null) {
        const index = transactions.findIndex(
            item => item.id === editingId
        );

        if (index !== -1) {
            transactions[index] = {
                ...transactions[index],
                title,
                amount,
                type,
                category,
                date
            };
        }
    } else {
        const transaction = {
            id: Date.now().toString() + Math.random().toString(36).slice(2),
            title,
            amount,
            type,
            category,
            date
        };

        transactions.push(transaction);
    }

    saveData();
    refreshApp();
    resetForm();
});

// ===================================
// 6. EDIT TRANSACTION
// ===================================

function editTransaction(id) {
    const item = transactions.find(
        transaction => transaction.id === id
    );

    if (!item) return;

    editingId = id;

    titleInput.value = item.title;
    amountInput.value = item.amount;
    typeInput.value = item.type;
    categoryInput.value = item.category;
    dateInput.value = item.date;

    document.getElementById("formHeading").textContent =
        "Edit Transaction";

    document.getElementById("submitButton").textContent =
        "Update Transaction";

    document.getElementById("cancelEdit").hidden = false;

    document.getElementById("formHeading").scrollIntoView({
        behavior: "smooth"
    });
}

// ===================================
// 7. DELETE TRANSACTION
// ===================================

function deleteTransaction(id) {
    const item = transactions.find(
        transaction => transaction.id === id
    );

    if (!item) return;

    const confirmed = confirm(
        `Delete "${item.title}" worth ${formatMoney(item.amount)}?`
    );

    if (!confirmed) return;

    transactions = transactions.filter(
        transaction => transaction.id !== id
    );

    if (editingId === id) {
        resetForm();
    }

    saveData();
    refreshApp();
}

// ===================================
// 8. RESET FORM
// ===================================

function resetForm() {
    transactionForm.reset();

    dateInput.value = getLocalDate();

    editingId = null;

    document.getElementById("formHeading").textContent =
        "Add Transaction";

    document.getElementById("submitButton").textContent =
        "Add Transaction";

    document.getElementById("cancelEdit").hidden = true;
}

document.getElementById("cancelEdit").addEventListener(
    "click",
    resetForm
);

// ===================================
// 9. SEARCH AND FILTER
// ===================================

searchInput.addEventListener("input", displayTransactions);
filterInput.addEventListener("change", displayTransactions);

// ===================================
// 10. RECENT TRANSACTIONS
// ===================================

function displayRecentTransactions() {
    const recent = [...transactions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5);

    if (recent.length === 0) {
        recentTransactions.innerHTML =
            "<p>No recent transactions yet.</p>";
        return;
    }

    recentTransactions.innerHTML = recent.map(item => `
        <div class="recent-item">

            <span>
                ${escapeHTML(item.title)}
                (${escapeHTML(item.category)})
            </span>

            <strong class="${
                item.type === "income" ? "income-text" : "expense-text"
            }">
                ${item.type === "income" ? "+" : "-"}${formatMoney(item.amount)}
            </strong>

        </div>
    `).join("");
}

// ===================================
// 11. CATEGORY PIE CHART
// ===================================

function updateCategoryChart() {
    const data = getAnalyticsTransactions();

    const categories = {};

    data.forEach(item => {
        if (item.type === "expense") {
            categories[item.category] =
                (categories[item.category] || 0) +
                Number(item.amount);
        }
    });

    const labels = Object.keys(categories);
    const values = Object.values(categories);

    if (categoryChart) {
        categoryChart.destroy();
    }

    const ctx = document.getElementById("categoryChart");

    categoryChart = new Chart(ctx, {
        type: "pie",
        data: {
            labels: labels.length ? labels : ["No Expenses"],
            datasets: [{
                data: labels.length ? values : [1],
                backgroundColor: labels.length
                    ? [
                        "#2563eb",
                        "#16a34a",
                        "#dc2626",
                        "#f59e0b",
                        "#9333ea",
                        "#0891b2",
                        "#ec4899",
                        "#64748b"
                    ]
                    : ["#9ca3af"]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: document.body.classList.contains("dark-mode")
                            ? "#ffffff" : "#333333"
                    }
                }
            }
        }
    });
}

// ===================================
// 12. MONTHLY BAR CHART
// ===================================

function updateMonthlyChart() {
    const data = getAnalyticsTransactions();

    const monthlyData = {};

    data.forEach(item => {
        const month = item.date.substring(0, 7);

        if (!monthlyData[month]) {
            monthlyData[month] = {
                income: 0,
                expense: 0
            };
        }

        if (item.type === "income") {
            monthlyData[month].income += Number(item.amount);
        } else {
            monthlyData[month].expense += Number(item.amount);
        }
    });

    const months = Object.keys(monthlyData).sort();

    const incomeValues = months.map(
        month => monthlyData[month].income
    );

    const expenseValues = months.map(
        month => monthlyData[month].expense
    );

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    const ctx = document.getElementById("monthlyChart");

    monthlyChart = new Chart(ctx, {
        type: "bar",
        data: {
            labels: months.length ? months : ["No Data"],
            datasets: [
                {
                    label: "Income",
                    data: months.length ? incomeValues : [0],
                    backgroundColor: "#16a34a"
                },
                {
                    label: "Expenses",
                    data: months.length ? expenseValues : [0],
                    backgroundColor: "#dc2626"
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    ticks: {
                        color: document.body.classList.contains("dark-mode")
                            ? "#ffffff" : "#333333"
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: document.body.classList.contains("dark-mode")
                            ? "#ffffff" : "#333333"
                    }
                }
            }
        }
    });
}

// ===================================
// 13. SPENDING INSIGHTS
// ===================================

function updateSpendingInsights() {
    const data = getAnalyticsTransactions();

    const categoryTotals = {};
    let totalSpent = 0;
    let expenseCount = 0;

    data.forEach(item => {
        if (item.type === "expense") {
            const amount = Number(item.amount);

            totalSpent += amount;
            expenseCount++;

            categoryTotals[item.category] =
                (categoryTotals[item.category] || 0) + amount;
        }
    });

    let highestCategory = "None";
    let highestAmount = 0;

    for (const category in categoryTotals) {
        if (categoryTotals[category] > highestAmount) {
            highestAmount = categoryTotals[category];
            highestCategory = category;
        }
    }

    const averageExpense =
        expenseCount > 0 ? totalSpent / expenseCount : 0;

    document.getElementById("highestCategory").textContent =
        highestCategory;

    document.getElementById("transactionCount").textContent =
        data.length;

    document.getElementById("totalSpent").textContent =
        formatMoney(totalSpent);

    document.getElementById("averageExpense").textContent =
        formatMoney(averageExpense);
}

// ===================================
// 14. MONTH FILTER
// ===================================

analyticsMonth.addEventListener("change", function() {
    updateCategoryChart();
    updateMonthlyChart();
    updateSpendingInsights();
});

// ===================================
// 15. CSV EXPORT
// ===================================

function exportToCSV() {
    if (transactions.length === 0) {
        alert("No transactions available to export!");
        return;
    }

    const headers = [
        "Title",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];

    const rows = transactions.map(item => [
        item.title,
        item.amount,
        item.type,
        item.category,
        item.date
    ]);

    function csvValue(value) {
        let text = String(value);

        // Prevent spreadsheet formula injection.
        if (/^[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
    }

    const csv = [headers, ...rows]
        .map(row => row.map(csvValue).join(","))
        .join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "expense_transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.getElementById("exportBtn").addEventListener(
    "click",
    exportToCSV
);

// ===================================
// 16. MONTHLY BUDGET
// ===================================

document.getElementById("saveBudget").addEventListener(
    "click",
    function() {
        const budget = Number(
            document.getElementById("budgetAmount").value
        );

        if (!Number.isFinite(budget) || budget <= 0) {
            alert("Please enter a valid budget amount!");
            return;
        }

        localStorage.setItem("monthlyBudget", budget);

        alert("Monthly budget saved successfully!");

        updateBudget();
    }
);

function updateBudget() {
    const budget = Number(
        localStorage.getItem("monthlyBudget")
    ) || 0;

    const currentMonth = getCurrentMonth();

    const monthlySpent = transactions
        .filter(item =>
            item.type === "expense" &&
            item.date.startsWith(currentMonth)
        )
        .reduce(
            (total, item) => total + Number(item.amount),
            0
        );

    const remaining = budget - monthlySpent;

    document.getElementById("budgetLimit").textContent =
        formatMoney(budget);

    document.getElementById("budgetSpent").textContent =
        formatMoney(monthlySpent);

    document.getElementById("budgetRemaining").textContent =
        formatMoney(remaining);

    const message = document.getElementById("budgetMessage");
    const progress = document.getElementById("budgetProgress");

    progress.className = "";

    if (budget === 0) {
        message.textContent = "Please set your monthly budget.";
        progress.style.width = "0%";
        return;
    }

    const percentage = (monthlySpent / budget) * 100;

    progress.style.width = Math.min(percentage, 100) + "%";

    if (percentage >= 100) {
        progress.classList.add("danger");
        message.textContent =
            "Warning! You have exceeded your monthly budget!";
    } else if (percentage >= 80) {
        progress.classList.add("warning");
        message.textContent =
            "Careful! You are approaching your budget limit.";
    } else {
        message.textContent =
            "You are within your monthly budget!";
    }
}

// ===================================
// 17. DARK MODE
// ===================================

themeToggle.addEventListener("click", function() {
    document.body.classList.toggle("dark-mode");

    const isDark = document.body.classList.contains("dark-mode");

    themeToggle.textContent = isDark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    localStorage.setItem(
        "theme",
        isDark ? "dark" : "light"
    );

    // Recreate charts with matching text colours.
    updateCategoryChart();
    updateMonthlyChart();
});

function loadTheme() {
    const savedTheme = localStorage.getItem("theme");

    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");
        themeToggle.textContent = "☀️ Light Mode";
    } else {
        document.body.classList.remove("dark-mode");
        themeToggle.textContent = "🌙 Dark Mode";
    }
}

// ===================================
// 18. REFRESH ALL APP SECTIONS
// ===================================

function refreshApp() {
    updateSummary();
    displayTransactions();
    displayRecentTransactions();

    updateCategoryChart();
    updateMonthlyChart();
    updateSpendingInsights();

    updateBudget();
}

// ===================================
// 19. INITIAL APP LOAD
// ===================================

function initializeApp() {
    loadTheme();

    dateInput.value = getLocalDate();

    document.getElementById("budgetAmount").value =
        localStorage.getItem("monthlyBudget") || "";

    refreshApp();
}

// ===================================
// 20. EXCEL / CSV IMPORT PREVIEW
// ===================================

let pendingImport = [];

function isDuplicateTransaction(newItem) {
    return transactions.some(existingItem =>
        existingItem.title.trim().toLowerCase() ===
            newItem.title.trim().toLowerCase() &&
        Number(existingItem.amount) === Number(newItem.amount) &&
        existingItem.type === newItem.type &&
        existingItem.category.trim().toLowerCase() ===
            newItem.category.trim().toLowerCase() &&
        existingItem.date === newItem.date
    );
}

function convertImportDate(value) {
    if (typeof value === "number") {
        const parsed = XLSX.SSF.parse_date_code(value);

        if (!parsed) return null;

        return [
            parsed.y,
            String(parsed.m).padStart(2, "0"),
            String(parsed.d).padStart(2, "0")
        ].join("-");
    }

    if (value instanceof Date && !isNaN(value)) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, "0");
        const day = String(value.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    const date = String(value || "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return null;
    }

    const [year, month, day] = date.split("-").map(Number);
    const check = new Date(year, month - 1, day);

    if (
        check.getFullYear() !== year ||
        check.getMonth() !== month - 1 ||
        check.getDate() !== day
    ) {
        return null;
    }

    return date;
}

const importFile = document.getElementById("importFile");
const importBtn = document.getElementById("importBtn");
const importMessage = document.getElementById("importMessage");

const importPreview = document.getElementById("importPreview");
const previewList = document.getElementById("previewList");

importBtn.addEventListener("click", function() {

    const file = importFile.files[0];

    if (!file) {
        alert("Please select an Excel or CSV file.");
        return;
    }

    if (typeof XLSX === "undefined") {
        alert("Excel library could not load. Check your internet connection.");
        return;
    }

    const reader = new FileReader();

    reader.onload = function(event) {

        try {
            const workbook = XLSX.read(event.target.result, {
                type: "array",
                cellDates: true
            });

            const worksheet =
                workbook.Sheets[workbook.SheetNames[0]];

            const rows = XLSX.utils.sheet_to_json(worksheet, {
                defval: ""
            });

            if (rows.length === 0) {
                throw new Error("Spreadsheet is empty.");
            }

            const previewRows = [];

            rows.forEach((row, index) => {

                const normalized = {};

                Object.keys(row).forEach(key => {
                    normalized[key.trim().toLowerCase()] = row[key];
                });

                const title = String(normalized.title || "").trim();
                const amount = Number(normalized.amount);
                const type = String(normalized.type || "")
                    .trim().toLowerCase();
                const category = String(normalized.category || "").trim();
                const date = convertImportDate(normalized.date);

                if (
                    !title ||
                    !Number.isFinite(amount) ||
                    amount <= 0 ||
                    !["income", "expense"].includes(type) ||
                    !category ||
                    !date
                ) {
                    previewRows.push({
                        status: "invalid",
                        row: index + 2,
                        title: title || "Unknown transaction"
                    });
                    return;
                }

                const item = {
                    id: Date.now().toString() +
                        Math.random().toString(36).slice(2),
                    title,
                    amount,
                    type,
                    category,
                    date
                };

                previewRows.push({
                    ...item,
                    status: isDuplicateTransaction(item)
                        ? "duplicate"
                        : "new",
                    row: index + 2
                });
            });

            // Detect duplicates within the same uploaded file too
            const seen = transactions.map(item => ({
                title: item.title.trim().toLowerCase(),
                amount: Number(item.amount),
                type: item.type,
                category: item.category.trim().toLowerCase(),
                date: item.date
            }));

            previewRows.forEach(item => {
                if (item.status !== "new") return;

                const key = [
                    item.title.trim().toLowerCase(),
                    Number(item.amount),
                    item.type,
                    item.category.trim().toLowerCase(),
                    item.date
                ].join("|");

                const exists = seen.some(existing =>
                    [
                        existing.title,
                        existing.amount,
                        existing.type,
                        existing.category,
                        existing.date
                    ].join("|") === key
                );

                if (exists) {
                    item.status = "duplicate";
                } else {
                    seen.push({
                        title: item.title.trim().toLowerCase(),
                        amount: Number(item.amount),
                        type: item.type,
                        category: item.category.trim().toLowerCase(),
                        date: item.date
                    });
                }
            });

            pendingImport = previewRows.filter(
                item => item.status === "new"
            );

            const newCount = pendingImport.length;
            const duplicateCount = previewRows.filter(
                item => item.status === "duplicate"
            ).length;
            const invalidCount = previewRows.filter(
                item => item.status === "invalid"
            ).length;

            document.getElementById("newCount").textContent = newCount;
            document.getElementById("duplicateCount").textContent =
                duplicateCount;
            document.getElementById("invalidCount").textContent =
                invalidCount;

            previewList.innerHTML = previewRows.map(item => {

                const className = {
                    new: "preview-new",
                    duplicate: "preview-duplicate",
                    invalid: "preview-invalid"
                }[item.status];

                return `
                    <div class="preview-item ${className}">
                        <strong>${escapeHTML(item.title)}</strong>
                        <br>
                        Row ${item.row} -
                        ${item.status.toUpperCase()}

                        ${item.status === "new"
                            ? ` | ${formatMoney(item.amount)}`
                            : ""}
                    </div>
                `;
            }).join("");

            importPreview.hidden = false;

            importMessage.textContent =
                "Please review the transactions before importing.";

        } catch (error) {
            alert("Import preview failed: " + error.message);
        }
    };

    reader.onerror = function() {
        alert("Unable to read the selected file.");
    };

    reader.readAsArrayBuffer(file);
});

// Confirm import
document.getElementById("confirmImport").addEventListener(
    "click",
    function() {

        if (pendingImport.length === 0) {
            alert("There are no new transactions to import.");
            return;
        }

        transactions.push(...pendingImport);

        const count = pendingImport.length;

        saveData();
        refreshApp();

        pendingImport = [];
        importPreview.hidden = true;
        importFile.value = "";

        importMessage.textContent =
            count + " transactions imported successfully!";

        alert(importMessage.textContent);
    }
);

// Cancel import
document.getElementById("cancelImport").addEventListener(
    "click",
    function() {

        pendingImport = [];
        importPreview.hidden = true;
        importFile.value = "";

        importMessage.textContent = "Import cancelled.";
    }
);



initializeApp();
