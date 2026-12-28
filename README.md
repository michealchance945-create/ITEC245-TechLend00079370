# TechLend – Campus Equipment Loan and Maintenance System

Name: Micheal Chance
Student ID: 00079370
Course: ITEC 245 – Introduction to Scripting Languages

TechLend helps the campus Equipment Desk manage equipment, borrowers, loans, fees and maintenance. It uses HTML, CSS and JavaScript.

## My parameters

My Student ID ends in 0.

- P1: 5 days maximum for student loans.
- P2: TT$15 late fee per day.
- P3: Service equipment after every 4 completed loans.
- P4: TT$20 camera fee per day for students.

## How to run

1. Extract the ZIP file.
2. Open index.html in a browser, or open the project in VS Code and use Live Server.
3. The website starts with sample equipment, borrowers and loans.
4. To reset test data, go to Reports > Settings > Reset sample data and confirm.

Live Server is recommended so the browser can save cookies properly.

## Files

- index.html – webpage and forms.
- css/styles.css – website design.
- js/config.js – parameters and date/money functions.
- js/models.js – equipment, borrower and loan classes.
- js/storage.js – saving and loading data.
- js/validation.js – checking form inputs and loan rules.
- js/ui.js – displaying records and totals.
- js/app.js – handling buttons and forms.
- assets/images – COSTAATT logo.

## Testing

The application was tested to check its business rules, fee calculations, form validation and browser storage. Testing results and debugging evidence are included in the technical report.

## GitHub

Repository link: (https://github.com/michealchance945-create/ITEC245-TechLend00079370)

The existing Git history is in docs/techlend-history.bundle. The commits were made during development 

## Known issues

- Data is saved in one browser, not shared between computers.
- Clearing browser storage removes saved records.
- Cookie settings may not work when index.html is opened directly.
- There is no login, database or receipt printing feature.

## References

- COSTAATT ITEC 245 project brief – project requirements and business rules.
- COSTAATT logo – image supplied for the website.

### YouTube study references

- [Bro Code – JavaScript Inheritance](https://www.youtube.com/watch?v=DqUPa0D2N78) – parent and child classes.
- [Traversy Media – JavaScript OOP Crash Course](https://www.youtube.com/watch?v=vDJpGenyHaA) – classes, constructors and prototypes.
- [Web Dev Simplified – Array Methods](https://www.youtube.com/watch?v=R8rmfD9Y5-c) – map, filter, find and reduce.
- [Web Dev Simplified – DOM Manipulation](https://www.youtube.com/watch?v=y17RuWkWdn8) – updating webpage elements.
- [Web Dev Simplified – Form Validation](https://www.youtube.com/watch?v=In0nB0ABaUk) – checking form inputs.
- [Web Dev Simplified – Browser Storage](https://www.youtube.com/watch?v=GihQAC1I39Q) – localStorage, sessionStorage and cookies.
- [Web Dev Simplified – Closures](https://www.youtube.com/watch?v=3a0I8ICR1Vg) – understanding the loan reference counter.
- [Web Dev Simplified – Event Delegation](https://www.youtube.com/watch?v=cOoP8-NPLSo) – handling table buttons.
- [W3Schools – JavaScript Tutorial](https://www.w3schools.com/js/) – Helped me understand JavaScript functions, arrays, classes and form validation.
