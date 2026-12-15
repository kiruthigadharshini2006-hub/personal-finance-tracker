
const REPORT_API_URL = "https://personal-finance-tracker-pwdz.onrender.com/api/transactions";

function reportMoney(amount) {
    return "₹" + amount.toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

async function updateReports() {

    try {
        const token = localStorage.getItem("token");

        const response = await fetch(REPORT_API_URL, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();
        console.log("Transactions received:", data);
console.log("Transaction list:", data.transactions);

        if (!response.ok) {
            throw new Error(data.message || "Failed to fetch transactions.");
        }

        const month = document.getElementById("reportMonth").value;

        const transactions = (data.transactions || []).filter(t => {
            return !month || String(t.date).startsWith(month);
        });

        let totalIncome = 0;
        let totalExpense = 0;

        const categories = {};

        transactions.forEach(function (t) {

            const amount = Number(t.amount);

            if (t.type === "INCOME") {
                totalIncome += amount;
            }

            if (t.type === "EXPENSE") {
                totalExpense += amount;

                categories[t.category] =
                    (categories[t.category] || 0) + amount;
            }
        });

        const savings = totalIncome - totalExpense;

        const savingsRate = totalIncome > 0
            ? (savings / totalIncome) * 100
            : 0;

        // SUMMARY CARDS

        document.getElementById("reportIncome").innerText =
            reportMoney(totalIncome);

        document.getElementById("reportExpense").innerText =
            reportMoney(totalExpense);

        document.getElementById("reportSavings").innerText =
            reportMoney(savings);

        document.getElementById("reportSavingsRate").innerText =
            savingsRate.toFixed(1) + "%";

        // EXPENSE BREAKDOWN
// EXPENSE BREAKDOWN

const chart = document.querySelector(".chart-container");

chart.innerHTML = "";

const categoryEntries = Object.entries(categories);

if (categoryEntries.length === 0) {

    chart.textContent = "No expenses found for this month.";

} else {

    categoryEntries.sort((a, b) => b[1] - a[1]);

    categoryEntries.forEach(function ([name, amount]) {

        const percentage = totalExpense > 0
            ? (amount / totalExpense) * 100
            : 0;

        const bar = document.createElement("div");
        bar.className = "bar";

        const label = document.createElement("div");
        label.className = "bar-label";
        label.textContent = name;

        const background = document.createElement("div");
        background.className = "bar-background";

        const fill = document.createElement("div");
        fill.className = "bar-fill";
        fill.style.width = percentage + "%";

        background.appendChild(fill);

        const value = document.createElement("span");
        value.textContent =
            reportMoney(amount) + " (" + percentage.toFixed(1) + "%)";

        bar.append(label, background, value);

        chart.appendChild(bar);
    });
}
        // FINANCIAL SUMMARY

        const summary = document.querySelector(".financial-summary");

        summary.innerHTML = "";

        function addSummaryRow(label, value, className = "") {

            const row = document.createElement("div");
            row.className = "summary-row";

            const name = document.createElement("span");
            name.textContent = label;

            const amount = document.createElement("strong");
            amount.className = className;
            amount.textContent = value;

            row.append(name, amount);
            summary.appendChild(row);
        }

        addSummaryRow("Income", "+" + reportMoney(totalIncome), "income-text");

        categoryEntries.forEach(function ([name, amount]) {
            addSummaryRow(name, "-" + reportMoney(amount));
        });

        const totalRow = document.createElement("div");
        totalRow.className = "summary-row total-row";

        const balanceLabel = document.createElement("span");
        balanceLabel.textContent = "Remaining Balance";

        const balance = document.createElement("strong");
        balance.className = "saving-text";
        balance.textContent = reportMoney(savings);

        totalRow.append(balanceLabel, balance);
        summary.appendChild(totalRow);

        // SAVINGS OVERVIEW

        const savingsTitle = document.querySelector(".savings-content h3");
        const savingsText = document.querySelector(".savings-content p");
        const savingsCircle = document.querySelector(".savings-circle span");

        savingsCircle.textContent = Math.round(savingsRate) + "%";

        if (totalIncome === 0 && totalExpense === 0) {
            savingsTitle.textContent = "No Data";
        } else if (savings < 0) {
            savingsTitle.textContent = "Overspent!";
        } else if (savingsRate >= 20) {
            savingsTitle.textContent = "Good Savings!";
        } else {
            savingsTitle.textContent = "Try to save more";
        }

        savingsText.textContent = savings >= 0
            ? `You saved ${reportMoney(savings)} from your total income of ${reportMoney(totalIncome)}.`
            : `You spent ${reportMoney(Math.abs(savings))} more than your income of ${reportMoney(totalIncome)}.`;

    } catch (error) {

        console.error("REPORT ERROR:", error);

        document.querySelector(".chart-container").textContent =
            error.message;
    }
}

// CURRENT MONTH

const now = new Date();

document.getElementById("reportMonth").value =
    now.getFullYear() + "-" +
    String(now.getMonth() + 1).padStart(2, "0");

// MONTH FILTER

document.getElementById("reportMonth").addEventListener(
    "change",
    updateReports
);

// INITIAL LOAD

updateReports();
