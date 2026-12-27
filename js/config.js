// Micheal Chance | Student ID: 00079370
// P1 = 5 days, P2 = TT$15/day, P3 = 4 loans, P4 = TT$20/day
const P1 = 5;
const P2 = 15;
const P3 = 4;
const P4 = 20;
const DAY = 86400000;
const categories = ["Laptop", "Camera", "Projector"];
const conditions = ["Good", "Fair", "Damaged"];
const statuses = ["Available", "On Loan", "Under Maintenance", "Service Due", "Retired"];

function today() {
    const now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") +
        "-" + String(now.getDate()).padStart(2, "0");
}
function daysBetween(start, end) {
    return Math.ceil((Date.parse(end) - Date.parse(start)) / DAY);
}
function addDays(date, days) {
    return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}
const money = function (value) {
    return "TT$" + Number(value).toFixed(2);
};
function roundMoney(value) {
    return Math.round(value * 100) / 100;
}
