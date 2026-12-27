class Equipment {
    #status;
    #completedLoans;
    constructor(assetTag, name, category, value, condition = "Good",
        status = "Available", completedLoans = 0) {
        this.assetTag = assetTag;
        this.name = name;
        this.category = category;
        this.value = value;
        this.condition = condition;
        this.#status = status;
        this.#completedLoans = completedLoans;
    }
    get status() { return this.#status; }
    get completedLoans() { return this.#completedLoans; }
    dailyFee(type) { return 0; }
    deposit() { return 0; }
    canBorrow(type) { return true; }
    issue() {
        if (this.status !== "Available") return false;
        this.#status = "On Loan";
        return true;
    }
    receive(condition) {
        if (this.status !== "On Loan" || !conditions.includes(condition)) return false;
        this.condition = condition;
        this.#completedLoans++;
        if (condition === "Damaged") this.#status = "Under Maintenance";
        else if (this.completedLoans % P3 === 0) this.#status = "Service Due";
        else this.#status = "Available";
        return true;
    }
    service() {
        if (this.status !== "Under Maintenance" && this.status !== "Service Due") return false;
        this.condition = "Good";
        this.#status = "Available";
        return true;
    }
    retire() {
        if (this.status === "On Loan" || this.status === "Retired") return false;
        this.#status = "Retired";
        return true;
    }
    // JSON does not include private fields automatically.
    toJSON() {
        return { assetTag: this.assetTag, name: this.name, category: this.category,
            value: this.value, condition: this.condition, status: this.status,
            completedLoans: this.completedLoans };
    }
}
class Laptop extends Equipment {
    constructor(tag, name, value, condition, status, count) {
        super(tag, name, "Laptop", value, condition, status, count);
    }
    dailyFee(type) { return 0; }
}
class Camera extends Equipment {
    constructor(tag, name, value, condition, status, count) {
        super(tag, name, "Camera", value, condition, status, count);
    }
    dailyFee(type) { return type === "Staff" ? 0 : P4; }
    deposit() { return roundMoney(this.value * 0.1); }
}
class Projector extends Equipment {
    constructor(tag, name, value, condition, status, count) {
        super(tag, name, "Projector", value, condition, status, count);
    }
    canBorrow(type) { return type === "Staff"; }
    dailyFee(type) { return type === "Staff" ? 0 : 40; }
    deposit() { return roundMoney(this.value * 0.1); }
}

function makeEquipment(data) {
    const args = [data.assetTag, data.name, data.value, data.condition, data.status,
        data.completedLoans];
    switch (data.category) {
        case "Laptop": return new Laptop(...args);
        case "Camera": return new Camera(...args);
        case "Projector": return new Projector(...args);
        default: throw new Error("Unknown category");
    }
}

class Borrower {
    constructor(id, name, type, email, mobile, balance = 0) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.email = email;
        this.mobile = mobile;
        this.balance = balance;
    }
}

class Loan {
    constructor(ref, assetTag, borrowerId, loanDate, dueDate, deposit,
        returnDate = null, charges = null, status = "Active") {
        this.ref = ref;
        this.assetTag = assetTag;
        this.borrowerId = borrowerId;
        this.loanDate = loanDate;
        this.dueDate = dueDate;
        this.deposit = deposit;
        this.returnDate = returnDate;
        this.charges = charges;
        this.status = status;
    }
    daysOverdue(date = this.returnDate || today()) {
        return Math.max(0, daysBetween(this.dueDate, date));
    }
    lateFee(item, date = this.returnDate || today()) {
        return roundMoney(Math.min(this.daysOverdue(date) * P2, item.value * 0.5));
    }
    refresh(date = today()) {
        if (this.status !== "Returned") {
            this.status = this.daysOverdue(date) > 0 ? "Overdue" : "Active";
        }
    }
    settlement(item, borrower, condition, date = today()) {
        const days = Math.max(1, daysBetween(this.loanDate, date));
        const usage = roundMoney(days * item.dailyFee(borrower.type));
        const late = this.lateFee(item, date);
        const damage = condition === "Damaged" ? roundMoney(item.value * 0.2) : 0;
        const total = roundMoney(usage + late + damage);
        return { days, usage, late, damage, deposit: this.deposit, total,
            settlement: roundMoney(total - this.deposit),
            collected: roundMoney(Math.min(total, this.deposit)) };
    }
}

// The returned function remembers the counter without exposing it globally.
function createRefGenerator(loans) {
    let counter = 0;
    for (const loan of loans) {
        const number = Number(loan.ref.slice(3));
        if (number > counter) counter = number;
    }
    return function () {
        counter++;
        return "LN-" + String(counter).padStart(4, "0");
    };
}
