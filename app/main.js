// HomeLedger router and render orchestration. One route per page; the hash
// is the whole address, so every page is a plain link and a refresh away.

import {
  budgetView,
  billsView,
  dashboardView,
  expensesView,
  expenseFilter,
  goalsView,
  incomeView,
  reportsView,
} from './views.js';
import { saveState, state } from './data.js';

const app = document.getElementById('app');

const ROUTES = {
  '': { view: dashboardView, name: 'dashboard' },
  budget: { view: budgetView, name: 'budget' },
  expenses: { view: expensesView, name: 'expenses' },
  income: { view: incomeView, name: 'income' },
  goals: { view: goalsView, name: 'goals' },
  bills: { view: billsView, name: 'bills' },
  reports: { view: reportsView, name: 'reports' },
};

function currentRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const key = hash.split('?')[0].split('/')[0];
  return ROUTES[key] ? key : '';
}

function render() {
  window.__shotReady = false;
  const route = currentRoute();
  const entry = ROUTES[route];
  app.innerHTML = entry.view();
  document.querySelectorAll('.main-nav a').forEach((link) => {
    link.classList.toggle('active', link.dataset.route === entry.name);
  });
  bindPage(route);
  // Let the browser paint before signalling readiness to a screenshot.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.__shotReady = true;
    });
  });
}

function bindPage(route) {
  if (route === '') {
    const select = document.getElementById('month-select');
    if (select) {
      select.addEventListener('change', () => {
        state.month = select.value === 'october' ? 'october' : 'november';
        saveState();
        render();
      });
    }
  }

  if (route === 'budget') {
    const save = document.getElementById('save-allocations');
    const status = document.getElementById('alloc-status');
    if (save) {
      save.addEventListener('click', () => {
        let changed = false;
        document.querySelectorAll('[data-alloc]').forEach((input) => {
          const name = input.getAttribute('data-alloc');
          const value = Math.max(0, Math.round(Number(input.value) || 0));
          if (state.allocations[name] !== value) {
            state.allocations[name] = value;
            changed = true;
          }
        });
        if (changed) saveState();
        if (status) status.textContent = 'Planned amounts saved.';
        render();
      });
    }
  }

  if (route === 'expenses') {
    const form = document.getElementById('add-expense');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const description = document.getElementById('exp-desc').value.trim();
        const amount = Number(document.getElementById('exp-amount').value);
        const category = document.getElementById('exp-category').value;
        const date = document.getElementById('exp-date').value;
        if (!description || !(amount > 0) || !date) return;
        state.transactions.push({
          id: 'u' + Date.now().toString(36),
          date,
          description,
          category,
          amount: Math.round(amount * 100) / 100,
        });
        saveState();
        form.reset();
        document.getElementById('exp-date').value = '2026-11-27';
        render();
      });
    }
    const search = document.getElementById('expense-search');
    if (search) {
      search.addEventListener('input', () => {
        expenseFilter.search = search.value;
        refreshExpenseList();
      });
    }
    const filter = document.getElementById('expense-filter');
    if (filter) {
      filter.addEventListener('change', () => {
        expenseFilter.category = filter.value;
        refreshExpenseList();
      });
    }
  }

  if (route === 'income') {
    const form = document.getElementById('add-income');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const source = document.getElementById('inc-source').value.trim();
        const amount = Number(document.getElementById('inc-amount').value);
        const note = document.getElementById('inc-note').value.trim();
        if (!source || !(amount > 0)) return;
        state.income.push({
          id: 'u' + Date.now().toString(36),
          source,
          amount: Math.round(amount * 100) / 100,
          note,
        });
        saveState();
        render();
      });
    }
  }

  if (route === 'goals') {
    document.querySelectorAll('.contribute-form').forEach((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const goalId = form.getAttribute('data-goal');
        const input = form.querySelector('input[type="number"]');
        const amount = Number(input.value);
        if (!(amount > 0)) return;
        const goal = state.goals.find((g) => g.id === goalId);
        if (!goal) return;
        goal.saved = Math.round((Number(goal.saved) + amount) * 100) / 100;
        saveState();
        render();
      });
    });
  }

  // Delegated clicks live on #app, which survives innerHTML swaps, so
  // remove before re-adding: otherwise every render stacks a duplicate.
  app.removeEventListener('click', onExpenseClick);
  app.removeEventListener('click', onBillClick);
  if (route === 'expenses') app.addEventListener('click', onExpenseClick);
  if (route === 'bills') app.addEventListener('click', onBillClick);
}

function onExpenseClick(event) {
  const button = event.target.closest('[data-delete]');
  if (!button) return;
  const id = button.getAttribute('data-delete');
  const index = state.transactions.findIndex((tx) => tx.id === id);
  if (index === -1) return;
  state.transactions.splice(index, 1);
  saveState();
  render();
}

function onBillClick(event) {
  const button = event.target.closest('[data-pay]');
  if (!button) return;
  const id = button.getAttribute('data-pay');
  const bill = state.bills.find((b) => b.id === id);
  if (!bill) return;
  bill.paid = true;
  saveState();
  render();
}

function refreshExpenseList() {
  // Re-render the page, then put the cursor back in the search box so a
  // running search is not interrupted.
  const caret = document.getElementById('expense-search');
  const value = caret ? caret.value : '';
  const start = caret ? caret.selectionStart : 0;
  const end = caret ? caret.selectionEnd : 0;
  render();
  const next = document.getElementById('expense-search');
  if (next) {
    next.focus();
    next.setSelectionRange(start, end);
  }
  void value;
}

window.addEventListener('hashchange', render);
render();
