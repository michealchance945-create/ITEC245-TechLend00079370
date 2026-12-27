let messageTimer;
function showMessage(message, error = false) {
    const box = field("message");
    box.textContent = message;
    box.classList.toggle("failure", error);
    box.hidden = false;
    clearTimeout(messageTimer);
    if (!error) messageTimer = setTimeout(() => box.hidden = true, 6000);
}
function navigate(section) {
    const target = field(section);
    if (!target) section = "dashboard";
    document.querySelectorAll("main > section").forEach(panel => panel.hidden = panel.id !== section);
    document.querySelectorAll(".nav-button").forEach(button => {
        const active = button.dataset.section === section;
        button.classList.toggle("active", active);
        if (active) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
    });
    remember("section", section);
}
function element(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
}
function button(label, action, id, disabled = false) {
    const el = element("button", label);
    el.type = "button";
    el.className = "secondary";
    el.dataset.action = action;
    el.dataset.id = id;
    el.disabled = disabled;
    return el;
}
// Each table provides its own callback to turn one record into cells.
function renderTable(id, records, columnCount, makeCells, empty) {
    const body = field(id);
    while (body.firstChild) body.removeChild(body.firstChild);
    if (!records.length) {
        const row = document.createElement("tr");
        const cell = element("td", empty);
        cell.colSpan = columnCount;
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }
    records.forEach(record => {
        const row = document.createElement("tr");
        if (record.status === "Overdue") row.classList.add("overdue");
        makeCells(record).forEach(value => {
            const cell = document.createElement("td");
            if (Array.isArray(value)) value.forEach(btn => cell.appendChild(btn));
            else cell.textContent = value;
            row.appendChild(cell);
        });
        body.appendChild(row);
    });
}
function metrics(id, entries) {
    const area = field(id);
    area.replaceChildren();
    entries.forEach(entry => {
        const card = document.createElement("div");
        card.className = "metric";
        card.append(element("span", entry[0]), element("strong", entry[1]));
        area.appendChild(card);
    });
}
function totals() {
    const open = data.loans.filter(l => l.status !== "Returned");
    const overdue = open.filter(l => l.status === "Overdue");
    const collected = data.loans.reduce((sum, l) => sum + (l.charges ? l.charges.collected : 0), 0)
        + data.payments.reduce((sum, p) => sum + p.amount, 0);
    const balance = data.borrowers.reduce((sum, b) => sum + b.balance, 0);
    return { open, overdue, collected, balance };
}
function renderDashboard() {
    const summary = totals();
    metrics("metrics", [
        ["Equipment items", data.equipment.length],
        ["Available", data.equipment.filter(i => i.status === "Available").length],
        ["Active loans (incl. overdue)", summary.open.length],
        ["Overdue loans", summary.overdue.length],
        ["Fees collected", money(summary.collected)],
        ["Unpaid balances", money(summary.balance)]
    ]);
    field("statusSummary").replaceChildren();
    statuses.forEach(status => {
        const count = data.equipment.filter(i => i.status === status).length;
        field("statusSummary").appendChild(element("span", status + ": " + count));
    });
    renderTable("overdueRows", summary.overdue, 6, l => {
        const item = data.equipment.find(i => i.assetTag === l.assetTag);
        return [l.ref, l.borrowerId, l.assetTag, l.dueDate, l.daysOverdue(),
            item ? money(l.lateFee(item)) : "Unknown asset"];
    }, "No overdue loans. Everything is on time.");
}
function renderEquipment() {
    const search = value("equipmentSearch").toLowerCase();
    const category = value("categoryFilter");
    const status = value("statusFilter");
    const order = value("sortDirection") === "asc" ? 1 : -1;
    const key = value("sortBy");
    const list = data.equipment.filter(i =>
        (i.assetTag + " " + i.name).toLowerCase().includes(search) &&
        (category === "All" || i.category === category) &&
        (status === "All" || i.status === status));
    list.sort((a, b) => {
        if (a[key] > b[key]) return order;
        if (a[key] < b[key]) return -order;
        return 0;
    });
    field("equipmentCount").textContent = list.length + " item(s)";
    renderTable("equipmentRows", list, 8, i => [
        i.assetTag, i.name, i.category, money(i.value), i.condition, i.status, i.completedLoans,
        [button("Service", "service", i.assetTag,
            i.status !== "Under Maintenance" && i.status !== "Service Due"),
        button("Retire", "retire", i.assetTag, i.status === "On Loan" || i.status === "Retired")]
    ], "No equipment matches these filters.");
}
function renderBorrowers() {
    const search = value("borrowerSearch").toLowerCase();
    const list = data.borrowers.filter(b =>
        (b.id + " " + b.name + " " + b.email).toLowerCase().includes(search));
    field("borrowerCount").textContent = list.length + " borrower(s)";
    renderTable("borrowerRows", list, 7, b => [
        b.id, b.name, b.type, b.email, b.mobile, money(b.balance),
        [button("Edit", "edit", b.id), button("Delete", "delete", b.id),
        button("Pay", "pay", b.id, b.balance <= 0)]
    ], "No borrowers match your search.");
}
function fillSelect(id, records, makeOption) {
    const select = field(id);
    const old = select.value;
    select.replaceChildren(new Option("Choose...", ""));
    records.map(makeOption).forEach(option => select.appendChild(option));
    if (Array.from(select.options).some(o => o.value === old)) select.value = old;
}
function renderLoanOptions() {
    fillSelect("loanBorrower", data.borrowers, b => new Option(b.id + " - " + b.name, b.id));
    fillSelect("loanAsset", data.equipment, i => new Option(
        i.assetTag + " - " + i.name + " (" + i.status + ")", i.assetTag));
}
function renderLoans() {
    renderTable("loanRows", data.loans, 8, l => [
        l.ref, l.borrowerId, l.assetTag, l.loanDate, l.dueDate, money(l.deposit),
        l.status, [button("Return", "return", l.ref, l.status === "Returned")]
    ], "No loans recorded. Issue a loan to get started.");
}
function renderReports() {
    const summary = totals();
    const returned = data.loans.filter(l => l.status === "Returned" && l.charges);
    const deposits = summary.open.reduce((sum, l) => sum + l.deposit, 0);
    metrics("reportMetrics", [
        ["Fees collected", money(summary.collected)],
        ["Unpaid balances", money(summary.balance)],
        ["Deposits held", money(deposits)]
    ]);
    renderTable("reportRows", returned, 8, l => [
        l.ref, l.borrowerId, l.assetTag, money(l.charges.usage), money(l.charges.late),
        money(l.charges.damage), money(l.deposit), money(l.charges.settlement)
    ], "No completed loans yet.");
    renderTable("paymentRows", data.payments, 3, p => [p.borrowerId, p.date, money(p.amount)],
        "No outstanding-balance payments yet.");
}
function renderAll() {
    renderDashboard();
    renderEquipment();
    renderBorrowers();
    renderLoanOptions();
    renderLoans();
    renderReports();
}
function renderSettlement(charges) {
    const area = field("settlement");
    area.replaceChildren();
    if (!charges) return;
    const entries = [
        ["Days used", charges.days], ["Usage fee", money(charges.usage)],
        ["Late fee", money(charges.late)], ["Damage charge", money(charges.damage)],
        ["Deposit held", money(charges.deposit)],
        [charges.settlement < 0 ? "Refund" : "Amount due", money(Math.abs(charges.settlement))]
    ];
    entries.forEach(entry => {
        const box = document.createElement("div");
        box.append(element("span", entry[0]), element("strong", entry[1]));
        area.appendChild(box);
    });
}
