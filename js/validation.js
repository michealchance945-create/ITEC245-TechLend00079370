const patterns = {
    Student: /^\d{8}$/,
    Staff: /^STF-\d{4}$/,
    mobile: /^868-\d{3}-\d{4}$/,
    Laptop: /^LAP-\d{4}$/,
    Camera: /^CAM-\d{4}$/,
    Projector: /^PRJ-\d{4}$/
};
function field(id) { return document.getElementById(id); }
function value(id) { return field(id).value.trim(); }
function clearErrors(form) {
    form.querySelectorAll(".error").forEach(el => el.textContent = "");
    form.querySelectorAll("[aria-invalid]").forEach(el => {
        el.removeAttribute("aria-invalid");
        el.classList.remove("invalid");
    });
}
function reportErrors(form, errors) {
    clearErrors(form);
    const ids = Object.keys(errors);
    for (const id of ids) {
        field(id + "Error").textContent = errors[id];
        field(id).setAttribute("aria-invalid", "true");
        field(id).classList.add("invalid");
    }
    if (ids.length) field(ids[0]).focus();
    return ids.length === 0;
}
function validateBorrower(editId = "") {
    const errors = {};
    const type = value("borrowerType");
    const id = value("borrowerId");
    if (!patterns[type] || !patterns[type].test(id))
        errors.borrowerId = type === "Staff" ? "Use STF- followed by 4 digits." : "Use exactly 8 digits.";
    else if (id !== editId && data.borrowers.some(b => b.id === id))
        errors.borrowerId = "This borrower ID already exists.";
    if (!value("borrowerName")) errors.borrowerName = "Enter a full name.";
    if (!value("email") || !field("email").checkValidity()) errors.email = "Enter a valid email.";
    if (!patterns.mobile.test(value("mobile"))) errors.mobile = "Use 868-XXX-XXXX.";
    return errors;
}
function validateEquipment() {
    const errors = {};
    const category = value("category");
    const tag = value("assetTag");
    if (!patterns[category] || !patterns[category].test(tag))
        errors.assetTag = "Asset tag must match the category, followed by 4 digits.";
    else if (data.equipment.some(item => item.assetTag === tag))
        errors.assetTag = "This asset tag already exists.";
    if (!value("modelName")) errors.modelName = "Enter the equipment name.";
    if (!value("replacementValue") || !Number.isFinite(Number(value("replacementValue"))) ||
        Number(value("replacementValue")) <= 0)
        errors.replacementValue = "Enter a value above zero.";
    if (!conditions.includes(value("condition"))) errors.condition = "Select a condition.";
    return errors;
}
function activeLoans(id) {
    return data.loans.filter(loan => loan.borrowerId === id && loan.status !== "Returned");
}
function checkLoan(item, borrower, start, due, date = today()) {
    const errors = {};
    if (!borrower) errors.loanBorrower = "Select a registered borrower.";
    if (!item) errors.loanAsset = "Select registered equipment.";
    if (!start || !Number.isFinite(Date.parse(start)) || start > date) errors.loanDate = "Select today or an earlier date.";
    if (!due || !Number.isFinite(Date.parse(due)) || !start || daysBetween(start, due) <= 0)
        errors.dueDate = "Due date must be after the loan date.";
    if (borrower && start && due) {
        const maxDays = borrower.type === "Student" ? P1 : 14;
        if (daysBetween(start, due) > maxDays)
            errors.dueDate = "Maximum loan length is " + maxDays + " days.";
        const current = activeLoans(borrower.id);
        const limit = borrower.type === "Student" ? 2 : 4;
        if (current.some(loan => loan.daysOverdue(date) > 0) || borrower.balance > 100)
            errors.loanBorrower = "Borrower blocked: overdue loan or balance above TT$100.";
        else if (current.length >= limit)
            errors.loanBorrower = "Active loan limit reached (" + limit + ").";
    }
    if (item && borrower && !item.canBorrow(borrower.type))
        errors.loanAsset = "Only staff may borrow projectors.";
    else if (item && item.status !== "Available")
        errors.loanAsset = "Item is not available (" + item.status + ").";
    return errors;
}
