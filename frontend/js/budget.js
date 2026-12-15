const API_BASE_URL = "https://personal-finance-tracker-pwdz.onrender.com/";

const BUDGET_API_URL = `${API_BASE_URL}/api/budgets`;
const TRANSACTION_API_URL = `${API_BASE_URL}/api/transactions`;

// ---------- HELPERS ----------

function getToken() {
    return localStorage.getItem("token");
}

function currentMonth() {
    const date = new Date();

    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0");
}

function formatMoney(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN");
}

const icons = {
    Food: "🍔",
    Transport: "🚌",
    Shopping: "🛍️",
    Bills: "🧾",
    Education: "📚",
    Entertainment: "🎬"
};

// ---------- API REQUEST HELPER ----------

async function budgetRequest(url, options = {}) {

    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${getToken()}`,
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Budget request failed.");
    }

    return data;
}

// ---------- FETCH TRANSACTIONS ----------

async function getBudgetSpending() {

    const data = await budgetRequest(TRANSACTION_API_URL);

    const transactions = data.transactions || [];

    const spending = {};
    let total = 0;

    transactions.forEach(function (transaction) {

        if (
            transaction.type === "EXPENSE" &&
            String(transaction.date).startsWith(currentMonth())
        ) {
            const amount = Number(transaction.amount);

            spending[transaction.category] =
                (spending[transaction.category] || 0) + amount;

            total += amount;
        }
    });

    return { spending, total };
}

// ---------- FETCH AND DISPLAY BUDGETS ----------

async function updateBudgetPage() {

    try {

        const month = currentMonth();

        const data = await budgetRequest(
            `${BUDGET_API_URL}?month=${month}`
        );

        const budgets = data.budgets || [];

        const monthlyBudget = budgets.find(
            budget => budget.budget_type === "monthly"
        );

        const categoryBudgets = budgets.filter(
            budget => budget.budget_type === "category"
        );

        const spending = await getBudgetSpending();

        const monthlyAmount = monthlyBudget
            ? Number(monthlyBudget.amount)
            : 0;

        // Monthly summary

        document.getElementById("budgetTotal").innerText =
            monthlyAmount > 0
                ? formatMoney(monthlyAmount)
                : "Not set";

        document.getElementById("budgetSpent").innerText =
            formatMoney(spending.total);

        const remaining = monthlyAmount - spending.total;

        document.getElementById("budgetRemaining").innerText =
            monthlyAmount === 0
                ? "-"
                : remaining >= 0
                    ? formatMoney(remaining)
                    : formatMoney(Math.abs(remaining)) + " over";

        // Monthly input

        document.getElementById("monthlyBudget").value =
            monthlyAmount > 0 ? monthlyAmount : "";

        // Category cards

        const container =
            document.getElementById("categoryCards");

        container.innerHTML = "";

        if (categoryBudgets.length === 0) {

            container.innerHTML =
                "<p>No category budgets yet. Click + Add Category.</p>";

            return;
        }

        categoryBudgets.forEach(function (budget) {

            const limit = Number(budget.amount);

            const spent =
                spending.spending[budget.category] || 0;

            const left = limit - spent;

            const percent = (spent / limit) * 100;

            const width = Math.min(Math.max(percent, 0), 100);

            const leftText = left >= 0
                ? formatMoney(left) + " remaining"
                : formatMoney(Math.abs(left)) + " over budget";

            container.innerHTML += `
                <div class="category-budget-card">

                    <div class="category-title">

                        <div class="category-icon">
                            ${icons[budget.category] || "💳"}
                        </div>

                        <div>
                            <h3>${budget.category}</h3>

                            <p>
                                ${formatMoney(spent)}
                                spent of
                                ${formatMoney(limit)}
                            </p>
                        </div>

                    </div>

                    <div class="progress-bar">
                        <div class="progress"
                             style="width:${width}%;"></div>
                    </div>

                    <div class="budget-details">
                        <span>${Math.round(percent)}% used</span>
                        <strong>${leftText}</strong>
                    </div>

                    <button onclick="removeCategoryBudget(${budget.id})">
                        Remove
                    </button>

                </div>
            `;
        });

    } catch (error) {

        console.error("BUDGET PAGE ERROR:", error);

        document.getElementById("budgetMessage").innerText =
            error.message;
    }
}

// ---------- SAVE MONTHLY BUDGET ----------

document.getElementById("budgetForm").addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        const amount = Number(
            document.getElementById("monthlyBudget").value
        );

        if (!Number.isFinite(amount) || amount <= 0) {
            document.getElementById("budgetMessage").innerText =
                "Enter a valid budget amount.";
            return;
        }

        try {

            const data = await budgetRequest(BUDGET_API_URL, {
                method: "POST",

                body: JSON.stringify({
                    budget_type: "monthly",
                    category: null,
                    amount: amount,
                    month: currentMonth()
                })
            });

            document.getElementById("budgetMessage").innerText =
                data.message;

            await updateBudgetPage();

        } catch (error) {

            document.getElementById("budgetMessage").innerText =
                error.message;
        }
    }
);

// ---------- REMOVE MONTHLY BUDGET ----------

async function removeMonthlyBudget() {

    try {

        const month = currentMonth();

        const data = await budgetRequest(
            `${BUDGET_API_URL}?month=${month}`
        );

        const monthlyBudget = data.budgets.find(
            budget => budget.budget_type === "monthly"
        );

        if (!monthlyBudget) {

            document.getElementById("budgetMessage").innerText =
                "No monthly budget is set.";

            return;
        }

        if (!confirm("Remove your monthly budget?")) {
            return;
        }

        await budgetRequest(
            `${BUDGET_API_URL}/${monthlyBudget.id}`,
            { method: "DELETE" }
        );

        document.getElementById("budgetMessage").innerText =
            "Monthly budget removed successfully!";

        await updateBudgetPage();

    } catch (error) {

        document.getElementById("budgetMessage").innerText =
            error.message;
    }
}

// ---------- SHOW CATEGORY FORM ----------

function showBudgetForm() {

    document.getElementById("categoryBudgetForm").style.display =
        "flex";
}

// ---------- ADD CATEGORY BUDGET ----------

async function addCategoryBudget() {

    const category =
        document.getElementById("budgetCategory").value;

    const amount = Number(
        document.getElementById("categoryAmount").value
    );

    if (
        !category ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        alert("Please select a category and enter a valid amount.");
        return;
    }

    try {

        const data = await budgetRequest(BUDGET_API_URL, {

            method: "POST",

            body: JSON.stringify({
                budget_type: "category",
                category: category,
                amount: amount,
                month: currentMonth()
            })
        });

        document.getElementById("budgetMessage").innerText =
            data.message;

        document.getElementById("categoryBudgetForm").style.display =
            "none";

        document.getElementById("budgetCategory").value = "";
        document.getElementById("categoryAmount").value = "";

        await updateBudgetPage();

    } catch (error) {

        alert(error.message);
    }
}

// ---------- REMOVE CATEGORY BUDGET ----------

async function removeCategoryBudget(id) {

    if (!confirm("Remove this category budget?")) {
        return;
    }

    try {

        const data = await budgetRequest(
            `${BUDGET_API_URL}/${id}`,
            { method: "DELETE" }
        );

        document.getElementById("budgetMessage").innerText =
            data.message;

        await updateBudgetPage();

    } catch (error) {

        alert(error.message);
    }
}

// ---------- USER NAME ----------

const userName = localStorage.getItem("userName");

if (userName) {
    document.getElementById("welcomeUser").innerText =
        "Welcome, " + userName;
}

// ---------- INITIAL LOAD ----------

updateBudgetPage();
