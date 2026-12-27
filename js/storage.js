let storageRecovered = false;
const keys = { equipment: "techlend_equipment", borrowers: "techlend_borrowers",
    loans: "techlend_loans", payments: "techlend_payments" };

function sampleData() {
    const equipment = [];
    const names = [
        ["Laptop", "LAP", ["Dell Latitude", "HP ProBook", "Lenovo ThinkPad", "Acer Aspire"], 5000],
        ["Camera", "CAM", ["Canon EOS", "Sony Alpha", "Nikon D3500", "Panasonic Lumix"], 6000],
        ["Projector", "PRJ", ["Epson EB-X", "BenQ MX", "ViewSonic PA", "Optoma HD"], 4000]
    ];
    for (const group of names) {
        for (let i = 0; i < group[2].length; i++) {
            equipment.push(makeEquipment({ assetTag: group[1] + "-000" + (i + 1),
                name: group[2][i], category: group[0], value: group[3] }));
        }
    }
    const borrowers = [
        new Borrower("00088881", "Aisha Mohammed", "Student", "aisha@example.com", "868-555-0101"),
        new Borrower("00088882", "Jordan Joseph", "Student", "jordan@example.com", "868-555-0102"),
        new Borrower("00088883", "Ravi Singh", "Student", "ravi@example.com", "868-555-0103"),
        new Borrower("00088884", "Maya Williams", "Student", "maya@example.com", "868-555-0104"),
        new Borrower("STF-0001", "Andre James", "Staff", "andre@example.com", "868-555-0105"),
        new Borrower("STF-0002", "Priya Ali", "Staff", "priya@example.com", "868-555-0106")
    ];
    // One overdue sample and one current loan make the dashboard useful immediately.
    const loans = [
        new Loan("LN-0001", "CAM-0001", "00088881", addDays(today(), -7),
            addDays(today(), -2), equipment[4].deposit()),
        new Loan("LN-0002", "PRJ-0001", "STF-0001", addDays(today(), -1),
            addDays(today(), 3), equipment[8].deposit())
    ];
    equipment[4].issue();
    equipment[8].issue();
    loans.forEach(loan => loan.refresh());
    return { equipment, borrowers, loans, payments: [] };
}
function readRecords(key, fallback, rebuild) {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const records = JSON.parse(raw);
    if (!Array.isArray(records)) throw new Error("Invalid saved records");
    return records.map(record => {
        if (!record || typeof record !== "object") throw new Error("Invalid record");
        return rebuild(record);
    });
}
function loadData() {
    try {
        const sample = sampleData();
        const present = Object.keys(keys).filter(key => localStorage.getItem(keys[key]) !== null);
        if (present.length === 0) return sample;
        if (present.length !== Object.keys(keys).length) throw new Error("Incomplete storage");
        const equipment = readRecords(keys.equipment, sample.equipment, item => {
            if (!item.assetTag || !item.name || !Number.isFinite(item.value) || item.value <= 0 ||
                !categories.includes(item.category) || !conditions.includes(item.condition) ||
                !statuses.includes(item.status) || !Number.isInteger(item.completedLoans) || item.completedLoans < 0)
                throw new Error("Invalid equipment record");
            return makeEquipment(item);
        });
        const borrowers = readRecords(keys.borrowers, sample.borrowers,
            b => new Borrower(b.id, b.name, b.type, b.email, b.mobile, b.balance));
        const loans = readRecords(keys.loans, sample.loans,
            l => new Loan(l.ref, l.assetTag, l.borrowerId, l.loanDate, l.dueDate,
                l.deposit, l.returnDate, l.charges, l.status));
        const payments = readRecords(keys.payments, [], p => p);
        return { equipment, borrowers, loans, payments };
    } catch (error) {
        storageRecovered = true;
        showMessage("Saved data could not be read. Sample records are temporary until you reset.", true);
        return sampleData();
    }
}
function saveData() {
    if (storageRecovered) {
        showMessage("Storage recovery mode. Reset sample data to replace saved records.", true);
        return false;
    }
    try {
        for (const key of Object.keys(keys)) {
            localStorage.setItem(keys[key], JSON.stringify(data[key]));
        }
        return true;
    } catch (error) {
        showMessage("Could not save data. Check browser storage settings.", true);
        return false;
    }
}
function remember(key, value) {
    try { sessionStorage.setItem("techlend_" + key, value); }
    catch (error) { showMessage("Session preferences could not be saved.", true); }
}
function recall(key, fallback) {
    try { return sessionStorage.getItem("techlend_" + key) || fallback; }
    catch (error) { return fallback; }
}
function saveSpacing(spacing) {
    document.cookie = "techlend_spacing=" + spacing + "; max-age=2592000; path=/; SameSite=Lax";
}
function readSpacing() {
    const cookie = document.cookie.split("; ").find(c => c.startsWith("techlend_spacing="));
    return cookie ? cookie.split("=")[1] : "normal";
}
