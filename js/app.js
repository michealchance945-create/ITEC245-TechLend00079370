let data;
let nextRef;
let editingId = "";
let returningRef = "";
let payingId = "";

function update(message) {
    const saved = saveData();
    renderAll();
    if (saved) showMessage(message);
}
function refreshLoans() {
    let changed = false;
    data.loans.forEach(loan => {
        const oldStatus = loan.status;
        loan.refresh();
        if (oldStatus !== loan.status) changed = true;
    });
    if (changed) saveData();
    renderDashboard();
    renderLoans();
    renderReports();
}
function clearBorrowerForm() {
    editingId = "";
    field("borrowerId").disabled = false;
    field("borrowerType").disabled = false;
    field("borrowerForm").querySelector("h2").textContent = "Register borrower";
}
function submitBorrower(event) {
    event.preventDefault();
    if (!reportErrors(event.currentTarget, validateBorrower(editingId))) return;
    if (editingId) {
        const borrower = data.borrowers.find(b => b.id === editingId);
        borrower.name = value("borrowerName");
        borrower.email = value("email");
        borrower.mobile = value("mobile");
    } else {
        data.borrowers.push(new Borrower(value("borrowerId"), value("borrowerName"),
            value("borrowerType"), value("email"), value("mobile")));
    }
    event.currentTarget.reset();
    clearBorrowerForm();
    update("Borrower saved successfully.");
}
function submitEquipment(event) {
    event.preventDefault();
    if (!reportErrors(event.currentTarget, validateEquipment())) return;
    const item = makeEquipment({ assetTag: value("assetTag"), category: value("category"),
        name: value("modelName"), value: Number(value("replacementValue")), condition: value("condition"),
        status: value("condition") === "Damaged" ? "Under Maintenance" : "Available" });
    data.equipment.push(item);
    event.currentTarget.reset();
    update("Equipment added.");
}
function submitLoan(event) {
    event.preventDefault();
    const item = data.equipment.find(i => i.assetTag === value("loanAsset"));
    const borrower = data.borrowers.find(b => b.id === value("loanBorrower"));
    const errors = checkLoan(item, borrower, value("loanDate"), value("dueDate"));
    if (!reportErrors(event.currentTarget, errors)) return;
    const loan = new Loan(nextRef(), item.assetTag, borrower.id, value("loanDate"),
        value("dueDate"), item.deposit());
    item.issue();
    loan.refresh();
    data.loans.push(loan);
    event.currentTarget.reset();
    setLoanDates();
    update("Issued " + loan.ref + ". Collect deposit: " + money(loan.deposit));
}
function setLoanDates() {
    field("loanDate").value = today();
    field("dueDate").value = addDays(today(), 1);
}
function editBorrower(id) {
    const b = data.borrowers.find(borrower => borrower.id === id);
    if (!b) return showMessage("Borrower not found.", true);
    editingId = id;
    field("borrowerType").value = b.type;
    field("borrowerId").value = b.id;
    field("borrowerName").value = b.name;
    field("email").value = b.email;
    field("mobile").value = b.mobile;
    field("borrowerId").disabled = true;
    field("borrowerType").disabled = true;
    field("borrowerForm").querySelector("h2").textContent = "Edit borrower";
    clearErrors(field("borrowerForm"));
    field("borrowerName").focus();
}
function deleteBorrower(id) {
    if (activeLoans(id).length) return showMessage("Cannot delete: borrower has an active or overdue loan.", true);
    const b = data.borrowers.find(b => b.id === id);
    if (!b) return showMessage("Borrower not found.", true);
    if (b.balance > 0) return showMessage("Clear the unpaid balance before deleting.", true);
    if (!confirm("Delete this borrower?")) return;
    data.borrowers = data.borrowers.filter(b => b.id !== id);
    if (editingId === id) field("borrowerForm").reset();
    update("Borrower deleted.");
}
function openReturn(ref) {
    const loan = data.loans.find(l => l.ref === ref);
    if (!loan || loan.status === "Returned") return showMessage("Open loan not found.", true);
    returningRef = ref;
    field("returnForm").hidden = false;
    field("returnName").textContent = loan.ref + " - " + loan.assetTag + " - " + loan.borrowerId;
    field("returnForm").reset();
    clearErrors(field("returnForm"));
    field("returnDate").value = today();
    previewReturn();
    field("returnDate").focus();
}
function returnDetails() {
    const loan = data.loans.find(l => l.ref === returningRef);
    if (!loan) return null;
    const item = data.equipment.find(i => i.assetTag === loan.assetTag);
    const borrower = data.borrowers.find(b => b.id === loan.borrowerId);
    if (!item || !borrower || loan.status === "Returned") return null;
    return { loan, item, borrower };
}
function validReturnDate(loan) {
    const date = value("returnDate");
    return date && date >= loan.loanDate && date <= today();
}
function previewReturn() {
    const details = returnDetails();
    if (!details || !validReturnDate(details.loan)) return renderSettlement(null);
    renderSettlement(details.loan.settlement(details.item, details.borrower,
        value("returnCondition"), value("returnDate")));
}
function submitReturn(event) {
    event.preventDefault();
    const details = returnDetails();
    if (!details) return showMessage("Loan or linked record missing.", true);
    const errors = {};
    if (!validReturnDate(details.loan)) errors.returnDate = "Return date must be between loan date and today.";
    if (!conditions.includes(value("returnCondition"))) errors.returnCondition = "Select a condition.";
    if (!field("confirmReturn").checked) errors.confirmReturn = "Confirm that the equipment was received.";
    if (!reportErrors(event.currentTarget, errors)) return;
    const { loan, item, borrower } = details;
    const condition = value("returnCondition");
    const charges = loan.settlement(item, borrower, condition, value("returnDate"));
    if (!item.receive(condition)) return showMessage("Item is not on loan.", true);
    loan.charges = charges;
    loan.returnDate = value("returnDate");
    loan.status = "Returned";
    if (charges.settlement > 0) borrower.balance = roundMoney(borrower.balance + charges.settlement);
    field("returnForm").hidden = true;
    returningRef = "";
    const result = charges.settlement < 0 ? "Refund " + money(-charges.settlement) :
        "Balance added: " + money(charges.settlement);
    update("Return completed. " + result + ". Item: " + item.status);
}
function openPayment(id) {
    const b = data.borrowers.find(b => b.id === id);
    if (!b) return showMessage("Borrower not found.", true);
    payingId = id;
    field("paymentForm").hidden = false;
    field("paymentName").textContent = b.name + " owes " + money(b.balance);
    field("paymentForm").reset();
    clearErrors(field("paymentForm"));
    field("paymentAmount").value = b.balance.toFixed(2);
    field("paymentAmount").focus();
}
function submitPayment(event) {
    event.preventDefault();
    const b = data.borrowers.find(b => b.id === payingId);
    if (!b) return showMessage("Borrower not found.", true);
    const amount = Number(value("paymentAmount"));
    const errors = {};
    if (!Number.isFinite(amount) || amount <= 0 || amount > b.balance ||
        amount !== roundMoney(amount)) errors.paymentAmount = "Enter an amount up to " + money(b.balance) + " (max 2 decimals).";
    if (!reportErrors(event.currentTarget, errors)) return;
    b.balance = roundMoney(b.balance - amount);
    data.payments.push({ borrowerId: b.id, amount, date: today() });
    field("paymentForm").hidden = true;
    payingId = "";
    update("Payment of " + money(amount) + " recorded.");
}

// One click listener handles every table action, including dynamically created rows.
function tableAction(event) {
    const clicked = event.target.closest("button[data-action]");
    if (!clicked) return;
    const id = clicked.dataset.id;
    switch (clicked.dataset.action) {
        case "edit": editBorrower(id); break;
        case "delete": deleteBorrower(id); break;
        case "pay": openPayment(id); break;
        case "return": openReturn(id); break;
        case "service": {
            const item = data.equipment.find(i => i.assetTag === id);
            if (item && item.service()) update("Equipment marked serviced.");
            else showMessage("Cannot service this item.", true);
            break;
        }
        case "retire": {
            const item = data.equipment.find(i => i.assetTag === id);
            if (item && confirm("Retire this equipment?") && item.retire()) update("Equipment retired.");
            break;
        }
    }
}
class TablePreference {
    constructor() {
        this.spacing = readSpacing();
        this.apply();
        // bind keeps this pointing to the TablePreference instance when clicked.
        field("spacing").addEventListener("click", this.toggle.bind(this));
    }
    apply() {
        document.body.classList.toggle("compact", this.spacing === "compact");
        field("spacing").textContent = this.spacing === "compact" ? "Use normal tables" : "Use compact tables";
    }
    toggle() {
        this.spacing = this.spacing === "compact" ? "normal" : "compact";
        this.apply();
        saveSpacing(this.spacing);
    }
}
function start() {
    data = loadData();
    nextRef = createRefGenerator(data.loans);
    saveData();
    new TablePreference();
    const forms = [
        ["borrowerForm", submitBorrower], ["equipmentForm", submitEquipment],
        ["loanForm", submitLoan], ["returnForm", submitReturn], ["paymentForm", submitPayment]
    ];
    forms.forEach(pair => {
        field(pair[0]).addEventListener("submit", pair[1]);
        field(pair[0]).addEventListener("reset", () => clearErrors(field(pair[0])));
    });
    field("borrowerForm").addEventListener("reset", clearBorrowerForm);
    field("loanForm").addEventListener("reset", () => setTimeout(setLoanDates, 0));
    document.querySelectorAll("[data-section], [data-go]").forEach(btn =>
        btn.addEventListener("click", () => navigate(btn.dataset.section || btn.dataset.go)));
    document.querySelectorAll(".table-wrap").forEach(table => table.addEventListener("click", tableAction));
    const filterIds = ["equipmentSearch", "categoryFilter", "statusFilter", "sortBy", "sortDirection", "borrowerSearch"];
    filterIds.forEach(id => {
        field(id).value = recall(id, field(id).value);
        field(id).addEventListener("input", () => {
            remember(id, value(id));
            renderEquipment();
            renderBorrowers();
        });
    });
    field("returnDate").addEventListener("input", previewReturn);
    field("returnCondition").addEventListener("change", previewReturn);
    field("cancelReturn").addEventListener("click", () => {
        field("returnForm").hidden = true;
        returningRef = "";
    });
    field("cancelPayment").addEventListener("click", () => {
        field("paymentForm").hidden = true;
        payingId = "";
    });
    field("reset").addEventListener("click", () => {
        if (!confirm("Replace all TechLend records with sample data?")) return;
        storageRecovered = false;
        data = sampleData();
        nextRef = createRefGenerator(data.loans);
        field("borrowerForm").reset();
        field("returnForm").hidden = true;
        field("paymentForm").hidden = true;
        returningRef = "";
        payingId = "";
        filterIds.forEach(id => {
            if (field(id).tagName === "SELECT") field(id).selectedIndex = 0;
            else field(id).value = "";
            remember(id, value(id));
        });
        update("Sample data restored.");
    });
    setLoanDates();
    navigate(recall("section", "dashboard"));
    refreshLoans();
    renderAll();
    // Re-check overdue status every minute while the officer works.
    setInterval(refreshLoans, 60000);
}
start();
