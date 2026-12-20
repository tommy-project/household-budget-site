// HomeLedger views: HTML builders for every page. Every value that comes
// from data or from user input is escaped before it reaches the page.

import {
  CATEGORIES,
  CATEGORY_NAMES,
  MONTH_LABEL,
  OCTOBER_SUMMARY,
  categoryColor,
  formatDate,
  formatMoney,
  overBudgetCategories,
  plannedSavings,
  remaining,
  saveState,
  spentByCategory,
  state,
  topCategory,
  totalAllocated,
  totalIncome,
  totalSpent,
} from './data.js';

export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pct(part, whole) {
  if (!whole) return 0;
  return Math.min(100, Math.round((part / whole) * 100));
}

function bar(percent, color) {
  return (
    '<div class="bar"><span class="bar-fill" style="width:' +
    percent +
    '%;background:' +
    color +
    '"></span></div>'
  );
}

function categoryOptions(selected) {
  return CATEGORY_NAMES.map(
    (name) =>
      '<option value="' + esc(name) + '"' + (name === selected ? ' selected' : '') + '>' + esc(name) + '</option>',
  ).join('');
}

// --- Dashboard ------------------------------------------------------------

// Figures for the dashboard month. November is the live month; October is
// a read-only summary used by the month selector.
export function dashboardFigures() {
  if (state.month === 'october') {
    return {
      label: OCTOBER_SUMMARY.label,
      income: OCTOBER_SUMMARY.income,
      spent: OCTOBER_SUMMARY.spent,
      remaining: OCTOBER_SUMMARY.income - OCTOBER_SUMMARY.spent,
      saved: OCTOBER_SUMMARY.saved,
      byCategory: OCTOBER_SUMMARY.byCategory,
      readOnly: true,
    };
  }
  return {
    label: MONTH_LABEL,
    income: totalIncome(),
    spent: totalSpent(),
    remaining: remaining(),
    saved: plannedSavings(),
    byCategory: spentByCategory(),
    readOnly: false,
  };
}

function transactionRow(tx) {
  return (
    '<li class="tx-row"><span class="tx-date">' +
    esc(formatDate(tx.date)) +
    '</span><span class="tx-desc">' +
    esc(tx.description) +
    '</span><span class="tx-cat" style="--cat:' +
    categoryColor(tx.category) +
    '">' +
    esc(tx.category) +
    '</span><span class="tx-amount">' +
    esc(formatMoney(tx.amount)) +
    '</span></li>'
  );
}

export function dashboardView() {
  const fig = dashboardFigures();
  const spent = fig.byCategory;
  const recent = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 5);
  const upcoming = state.bills
    .filter((b) => !b.paid)
    .sort((a, b) => (a.due < b.due ? -1 : 1))
    .slice(0, 4);

  const bars = CATEGORIES.map((cat) => {
    const amount = spent[cat.name] || 0;
    const allocated = state.allocations[cat.name] || 0;
    const over = amount > allocated;
    return (
      '<li class="cat-row"><span class="cat-name">' +
      esc(cat.name) +
      '</span>' +
      bar(pct(amount, allocated), cat.color) +
      '<span class="cat-figures">' +
      esc(formatMoney(amount)) +
      ' of ' +
      esc(formatMoney(allocated)) +
      (over ? ' <span class="badge badge-over">over budget</span>' : '') +
      '</span></li>'
    );
  }).join('');

  const billsHtml = upcoming
    .map(
      (b) =>
        '<li class="bill-row"><span class="bill-name">' +
        esc(b.name) +
        '</span><span class="bill-due">Due ' +
        esc(formatDate(b.due)) +
        '</span><span class="bill-amount">' +
        esc(formatMoney(b.amount)) +
        '</span></li>',
    )
    .join('');

  return (
    '<section class="page-head">' +
    '<h1>' +
    esc(HOUSEHOLD_LABEL) +
    '</h1>' +
    '<p class="lede">A calm month, on one page: what came in, what went out, and what is left for the goals that matter.</p>' +
    monthSelectorHtml() +
    '</section>' +
    '<section class="cards" aria-label="Month totals">' +
    statCard('Monthly income', fig.income, 'Salary and freelance, before the month is planned.') +
    statCard('Spent so far', fig.spent, 'Everything recorded in ' + esc(fig.label) + '.') +
    statCard('Planned savings', fig.saved, 'Set aside first: ' + esc(((fig.saved / fig.income) * 100).toFixed(1)) + '% of income.') +
    statCard('Remaining', fig.remaining, 'Income minus spent. Still unassigned.') +
    '</section>' +
    '<section class="panel"><h2>Spending by category</h2>' +
    '<ul class="cat-list">' +
    bars +
    '</ul></section>' +
    (fig.readOnly
      ? '<section class="panel"><h2>October detail</h2><p>October 2026 is shown as a summary: income ' +
        esc(formatMoney(fig.income)) +
        ', spent ' +
        esc(formatMoney(fig.spent)) +
        ', remaining ' +
        esc(formatMoney(fig.remaining)) +
        '. Transaction-level detail is kept for the current month, November 2026.</p></section>'
      : '<div class="two-col">' +
        '<section class="panel"><h2>Recent transactions</h2><ul class="tx-list">' +
        recent.map(transactionRow).join('') +
        '</ul><p class="more-link"><a href="#/expenses">See all expenses &rarr;</a></p></section>' +
        '<section class="panel"><h2>Upcoming bills</h2><ul class="bill-list">' +
        billsHtml +
        '</ul><p class="more-link"><a href="#/bills">See all bills &rarr;</a></p></section>' +
        '</div>') +
    methodologyHtml()
  );
}

const HOUSEHOLD_LABEL = 'The Rivera Family — November 2026';

function statCard(label, value, note) {
  return (
    '<article class="stat-card"><p class="stat-label">' +
    esc(label) +
    '</p><p class="stat-value">' +
    esc(formatMoney(value)) +
    '</p><p class="stat-note">' +
    esc(note) +
    '</p></article>'
  );
}

function monthSelectorHtml() {
  return (
    '<div class="month-switch"><label for="month-select">Month</label>' +
    '<select id="month-select">' +
    '<option value="november"' +
    (state.month === 'november' ? ' selected' : '') +
    '>November 2026</option>' +
    '<option value="october"' +
    (state.month === 'october' ? ' selected' : '') +
    '>October 2026</option>' +
    '</select>' +
    (state.month === 'october'
      ? '<p class="month-note">Showing the October 2026 summary. October is read-only; edits apply to November.</p>'
      : '') +
    '</div>'
  );
}

function methodologyHtml() {
  return (
    '<section class="panel method"><h2>How HomeLedger works</h2>' +
    '<ol class="method-steps">' +
    '<li><strong>Plan first.</strong> Income is split into ten categories plus savings, before the month begins. November: $4,800 in, $3,750 planned, $1,050 saved.</li>' +
    '<li><strong>Record everything.</strong> Every purchase is logged with a date, a category, and an amount. Spent totals are always the sum of the transactions, never typed by hand.</li>' +
    '<li><strong>Compare honestly.</strong> Each category shows spent against planned. Food is the only category over budget this month, and it says so plainly.</li>' +
    '<li><strong>Keep what is left.</strong> Income minus spent is the remaining balance. What is not spent stays available for goals and next month.</li>' +
    '</ol></section>'
  );
}

// --- Budget ---------------------------------------------------------------

export function budgetView() {
  const spent = spentByCategory();
  const rows = CATEGORIES.map((cat) => {
    const allocated = Number(state.allocations[cat.name] || 0);
    const amount = spent[cat.name] || 0;
    const diff = allocated - amount;
    const badge =
      amount > allocated
        ? '<span class="badge badge-over">over by ' + esc(formatMoney(amount - allocated)) + '</span>'
        : '<span class="badge badge-under">under by ' + esc(formatMoney(diff)) + '</span>';
    return (
      '<li class="budget-row"><div class="budget-top"><span class="cat-name">' +
      esc(cat.name) +
      '</span>' +
      badge +
      '</div>' +
      bar(pct(amount, allocated), cat.color) +
      '<div class="budget-figures"><span>' +
      esc(formatMoney(amount)) +
      ' spent</span><span>of ' +
      esc(formatMoney(allocated)) +
      ' planned</span><label class="alloc-edit">Plan $<input type="number" min="0" step="1" inputmode="numeric" value="' +
      allocated +
      '" data-alloc="' +
      esc(cat.name) +
      '" aria-label="Planned amount for ' +
      esc(cat.name) +
      '"></label></div></li>'
    );
  }).join('');

  return (
    '<section class="page-head"><h1>Budget planner</h1>' +
    '<p class="lede">November 2026: ' +
    esc(formatMoney(totalAllocated())) +
    ' planned across ten categories, ' +
    esc(formatMoney(plannedSavings())) +
    ' saved first. Change a planned amount and save to see every total update.</p></section>' +
    '<section class="panel"><ul class="budget-list">' +
    rows +
    '</ul>' +
    '<div class="form-actions"><button type="button" class="btn" id="save-allocations">Save planned amounts</button>' +
    '<span class="form-hint" id="alloc-status" role="status"></span></div></section>'
  );
}

// --- Expenses -------------------------------------------------------------

export const expenseFilter = { search: '', category: 'All' };

function filteredTransactions() {
  const needle = expenseFilter.search.trim().toLowerCase();
  return state.transactions
    .filter((tx) => {
      if (expenseFilter.category !== 'All' && tx.category !== expenseFilter.category) return false;
      if (needle && !tx.description.toLowerCase().includes(needle)) return false;
      return true;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function expensesView() {
  const list = filteredTransactions();
  const rows =
    list.length === 0
      ? '<li class="empty-state">No transactions match.<br>Try a different search, or clear the category filter to see all ' +
        state.transactions.length +
        ' transactions.</li>'
      : list
          .map(
            (tx) =>
              '<li class="tx-row tx-row-full"><span class="tx-date">' +
              esc(formatDate(tx.date)) +
              '</span><span class="tx-desc">' +
              esc(tx.description) +
              '</span><span class="tx-cat" style="--cat:' +
              categoryColor(tx.category) +
              '">' +
              esc(tx.category) +
              '</span><span class="tx-amount">' +
              esc(formatMoney(tx.amount)) +
              '</span><button type="button" class="btn btn-small btn-danger" data-delete="' +
              esc(tx.id) +
              '">Delete</button></li>',
          )
          .join('');

  return (
    '<section class="page-head"><h1>Expenses</h1>' +
    '<p class="lede">Every purchase in November 2026, ' +
    esc(formatMoney(totalSpent())) +
    ' in total. Search, filter, add, or remove — the totals follow.</p></section>' +
    '<section class="panel"><form id="add-expense" class="form-grid">' +
    '<label>Description<input type="text" id="exp-desc" required maxlength="80" placeholder="e.g. Weekly groceries"></label>' +
    '<label>Amount ($) <input type="number" id="exp-amount" required min="0.01" step="0.01" inputmode="decimal" placeholder="0.00"></label>' +
    '<label>Category<select id="exp-category">' +
    categoryOptions('Food') +
    '</select></label>' +
    '<label>Date<input type="date" id="exp-date" value="2026-11-27" min="2026-11-01" max="2026-11-30" required></label>' +
    '<button type="submit" class="btn">Add expense</button>' +
    '</form></section>' +
    '<section class="panel"><div class="filter-row">' +
    '<label class="filter-search">Search<input type="search" id="expense-search" value="' +
    esc(expenseFilter.search) +
    '" placeholder="Search descriptions" aria-label="Search expenses"></label>' +
    '<label>Category<select id="expense-filter"><option value="All">All categories</option>' +
    CATEGORY_NAMES.map(
      (name) => '<option value="' + esc(name) + '"' + (expenseFilter.category === name ? ' selected' : '') + '>' + esc(name) + '</option>',
    ).join('') +
    '</select></label></div>' +
    '<p class="list-count">' +
    list.length +
    ' of ' +
    state.transactions.length +
    ' transactions</p>' +
    '<ul class="tx-list" id="expense-list">' +
    rows +
    '</ul></section>'
  );
}

// --- Income ---------------------------------------------------------------

export function incomeView() {
  const rows = state.income
    .map(
      (item) =>
        '<li class="income-row"><span class="income-source">' +
        esc(item.source) +
        '</span><span class="income-note">' +
        esc(item.note || '') +
        '</span><span class="income-amount">' +
        esc(formatMoney(item.amount)) +
        '</span></li>',
    )
    .join('');

  return (
    '<section class="page-head"><h1>Income</h1>' +
    '<p class="lede">November 2026 brings in ' +
    esc(formatMoney(totalIncome())) +
    ' from two sources. Add a source and the dashboard, budget, and reports all update.</p></section>' +
    '<section class="panel"><ul class="income-list">' +
    rows +
    '</ul>' +
    '<p class="total-line">Total monthly income: <strong>' +
    esc(formatMoney(totalIncome())) +
    '</strong></p></section>' +
    '<section class="panel"><h2>Add income</h2><form id="add-income" class="form-grid">' +
    '<label>Source<input type="text" id="inc-source" required maxlength="60" placeholder="e.g. Side project"></label>' +
    '<label>Amount ($) <input type="number" id="inc-amount" required min="0.01" step="0.01" inputmode="decimal" placeholder="0.00"></label>' +
    '<label>Note<input type="text" id="inc-note" maxlength="80" placeholder="e.g. Paid weekly"></label>' +
    '<button type="submit" class="btn">Add income</button>' +
    '</form></section>'
  );
}

// --- Goals ----------------------------------------------------------------

export function goalsView() {
  const cards = state.goals
    .map((goal) => {
      const percent = pct(goal.saved, goal.target);
      return (
        '<article class="goal-card"><h3>' +
        esc(goal.name) +
        '</h3><p class="goal-note">' +
        esc(goal.note || '') +
        '</p>' +
        bar(percent, '#2e6b4f') +
        '<p class="goal-figures"><strong>' +
        esc(formatMoney(goal.saved)) +
        '</strong> of ' +
        esc(formatMoney(goal.target)) +
        ' &middot; ' +
        percent +
        '%</p>' +
        '<p class="goal-remaining">' +
        esc(formatMoney(goal.target - goal.saved)) +
        ' to go</p>' +
        '<form class="contribute-form" data-goal="' +
        esc(goal.id) +
        '"><label>Add contribution ($) <input type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="0.00"></label>' +
        '<button type="submit" class="btn btn-small">Add</button></form></article>'
      );
    })
    .join('');

  const totalSaved = state.goals.reduce((sum, g) => sum + Number(g.saved || 0), 0);
  const totalTarget = state.goals.reduce((sum, g) => sum + Number(g.target || 0), 0);

  return (
    '<section class="page-head"><h1>Savings goals</h1>' +
    '<p class="lede">' +
    esc(formatMoney(totalSaved)) +
    ' saved toward ' +
    esc(formatMoney(totalTarget)) +
    ' of goals. Contributions move the bar right away.</p></section>' +
    '<section class="goal-grid">' +
    cards +
    '</section>'
  );
}

// --- Bills ----------------------------------------------------------------

export function billsView() {
  const unpaid = state.bills
    .filter((b) => !b.paid)
    .sort((a, b) => (a.due < b.due ? -1 : 1));
  const paid = state.bills.filter((b) => b.paid);

  const unpaidRows = unpaid
    .map(
      (b) =>
        '<li class="bill-row bill-row-full"><span class="bill-name">' +
        esc(b.name) +
        '</span><span class="bill-due">Due ' +
        esc(formatDate(b.due)) +
        '</span><span class="bill-amount">' +
        esc(formatMoney(b.amount)) +
        '</span><button type="button" class="btn btn-small" data-pay="' +
        esc(b.id) +
        '">Mark paid</button></li>',
    )
    .join('');

  const paidRows =
    paid.length === 0
      ? '<li class="empty-state">No bills paid yet.</li>'
      : paid
          .map(
            (b) =>
              '<li class="bill-row"><span class="bill-name">' +
              esc(b.name) +
              '</span><span class="bill-due">Paid</span><span class="bill-amount">' +
              esc(formatMoney(b.amount)) +
              '</span></li>',
          )
          .join('');

  const unpaidTotal = unpaid.reduce((sum, b) => sum + Number(b.amount || 0), 0);

  return (
    '<section class="page-head"><h1>Bills</h1>' +
    '<p class="lede">' +
    unpaid.length +
    ' bills still due, ' +
    esc(formatMoney(unpaidTotal)) +
    ' in total. Mark a bill paid and it moves down the list.</p></section>' +
    '<section class="panel"><h2>Upcoming</h2><ul class="bill-list">' +
    (unpaidRows || '<li class="empty-state">All bills are paid. Well done.</li>') +
    '</ul></section>' +
    '<section class="panel"><h2>Paid</h2><ul class="bill-list">' +
    paidRows +
    '</ul></section>'
  );
}

// --- Reports --------------------------------------------------------------

export function reportsView() {
  const income = totalIncome();
  const spent = totalSpent();
  const spentCats = spentByCategory();
  const top = topCategory();
  const over = overBudgetCategories();
  const maxSpent = Math.max(...CATEGORY_NAMES.map((n) => spentCats[n] || 0), 1);

  const breakdown = CATEGORIES.map((cat) => {
    const amount = spentCats[cat.name] || 0;
    const share = income ? ((amount / spent) * 100).toFixed(1) : '0.0';
    return (
      '<li class="cat-row"><span class="cat-name">' +
      esc(cat.name) +
      '</span>' +
      bar(pct(amount, maxSpent), cat.color) +
      '<span class="cat-figures">' +
      esc(formatMoney(amount)) +
      ' &middot; ' +
      share +
      '% of spending</span></li>'
    );
  }).join('');

  return (
    '<section class="page-head"><h1>Reports</h1>' +
    '<p class="lede">November 2026 in summary: ' +
    esc(formatMoney(income)) +
    ' in, ' +
    esc(formatMoney(spent)) +
    ' out, ' +
    esc(formatMoney(remaining())) +
    ' remaining.</p></section>' +
    '<section class="cards" aria-label="Month summary">' +
    statCard('Income', income, 'Salary $4,200 + freelance $600.') +
    statCard('Expenses', spent, '18 transactions across ten categories.') +
    statCard('Planned savings', plannedSavings(), '21.9% of income, set aside first.') +
    statCard('Remaining', remaining(), 'Unassigned money at month end.') +
    '</section>' +
    '<section class="panel"><h2>Income vs expenses</h2>' +
    '<div class="compare"><div class="compare-row"><span class="cat-name">Income</span>' +
    bar(100, '#2e6b4f') +
    '<span class="cat-figures">' +
    esc(formatMoney(income)) +
    '</span></div>' +
    '<div class="compare-row"><span class="cat-name">Expenses</span>' +
    bar(pct(spent, income), '#d1495b') +
    '<span class="cat-figures">' +
    esc(formatMoney(spent)) +
    ' (' +
    pct(spent, income) +
    '% of income)</span></div></div>' +
    '<p class="insight">' +
    insightLine() +
    '</p></section>' +
    '<section class="panel"><h2>Category breakdown</h2>' +
    '<ul class="cat-list">' +
    breakdown +
    '</ul>' +
    '<p class="top-callout">Top spending category: <strong>' +
    esc(top) +
    '</strong> at ' +
    esc(formatMoney(spentCats[top])) +
    '.' +
    (over.length
      ? ' Over budget: <strong>' +
        esc(over.join(', ')) +
        '</strong>.'
      : ' Nothing is over budget.') +
    '</p></section>'
  );
}

function insightLine() {
  const top = topCategory();
  const spentCats = spentByCategory();
  const over = overBudgetCategories();
  const overText = over
    .map(
      (name) =>
        esc(name) +
        ' is over budget by ' +
        esc(formatMoney(spentCats[name] - state.allocations[name])) +
        ' (' +
        esc(formatMoney(spentCats[name])) +
        ' spent against ' +
        esc(formatMoney(state.allocations[name])) +
        ' planned)',
    )
    .join('; ');
  return (
    'Spending insight: the largest category is ' +
    esc(top) +
    ' at ' +
    esc(formatMoney(spentCats[top])) +
    ', and ' +
    (overText || 'no category is over budget') +
    '.'
  );
}
