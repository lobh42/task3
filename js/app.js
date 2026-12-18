'use strict';

// Task state is loaded once, then every change is saved to localStorage.
const STORAGE_KEY = 'taskflow-todos-v1';
let tasks = loadTasks();
let currentFilter = 'all';
let editingTaskId = null;

const elements = {
  form: document.querySelector('#todoForm'),
  input: document.querySelector('#todoInput'),
  list: document.querySelector('#taskList'),
  empty: document.querySelector('#emptyState'),
  emptyTitle: document.querySelector('#emptyTitle'),
  emptyMessage: document.querySelector('#emptyMessage'),
  count: document.querySelector('#taskCount'),
  allCount: document.querySelector('#allCount'),
  activeCount: document.querySelector('#activeCount'),
  completedCount: document.querySelector('#completedCount'),
  remaining: document.querySelector('#remainingText'),
  progressText: document.querySelector('#progressText'),
  progressBar: document.querySelector('#progressBar'),
  clearCompleted: document.querySelector('#clearCompleted'),
  filters: document.querySelector('.filters'),
  toast: document.querySelector('#toast'),
  dialog: document.querySelector('#editDialog'),
  editForm: document.querySelector('#editForm'),
  editInput: document.querySelector('#editInput')
};

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved.filter(task =>
      task && typeof task.id === 'string' && typeof task.text === 'string'
      && typeof task.completed === 'boolean'
    ) : [];
  } catch (error) {
    console.warn('Could not read saved tasks:', error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    showToast('Could not save tasks in this browser.');
    console.error('Could not save tasks:', error);
  }
}

function createId() {
  return window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getVisibleTasks() {
  if (currentFilter === 'active') return tasks.filter(task => !task.completed);
  if (currentFilter === 'completed') return tasks.filter(task => task.completed);
  return tasks;
}

function renderTasks() {
  const visibleTasks = getVisibleTasks();
  const completed = tasks.filter(task => task.completed).length;
  const active = tasks.length - completed;
  const percentage = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  elements.list.replaceChildren();

  // Build each task with DOM methods (never insert user text as HTML).
  visibleTasks.forEach(task => {
    const item = document.createElement('li');
    item.className = `task-item${task.completed ? ' completed' : ''}`;
    item.dataset.id = task.id;

    const checkbox = document.createElement('input');
    checkbox.className = 'task-check';
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.completed ? 'active' : 'completed'}`);
    checkbox.dataset.action = 'toggle';

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editButton = document.createElement('button');
    editButton.className = 'icon-button';
    editButton.type = 'button';
    editButton.textContent = '✎';
    editButton.title = 'Edit task';
    editButton.setAttribute('aria-label', `Edit ${task.text}`);
    editButton.dataset.action = 'edit';

    const deleteButton = document.createElement('button');
    deleteButton.className = 'icon-button delete';
    deleteButton.type = 'button';
    deleteButton.textContent = '×';
    deleteButton.title = 'Delete task';
    deleteButton.setAttribute('aria-label', `Delete ${task.text}`);
    deleteButton.dataset.action = 'delete';

    actions.append(editButton, deleteButton);
    item.append(checkbox, text, actions);
    elements.list.append(item);
  });

  elements.count.textContent = tasks.length;
  elements.allCount.textContent = tasks.length;
  elements.activeCount.textContent = active;
  elements.completedCount.textContent = completed;
  elements.remaining.textContent = `You have ${active} ${active === 1 ? 'task' : 'tasks'} left`;
  elements.progressText.textContent = `${percentage}% done`;
  elements.progressBar.style.width = `${percentage}%`;

  const isEmpty = visibleTasks.length === 0;
  elements.empty.hidden = !isEmpty;
  elements.list.hidden = isEmpty;

  if (isEmpty) {
    const messages = {
      all: ['A fresh start.', 'Add your first task and make today count.'],
      active: ['All caught up!', 'There are no active tasks right now.'],
      completed: ['Nothing completed yet.', 'Finish a task and it will show up here.']
    };
    elements.emptyTitle.textContent = messages[currentFilter][0];
    elements.emptyMessage.textContent = messages[currentFilter][1];
  }

  elements.filters.querySelectorAll('[data-filter]').forEach(button => {
    const selected = button.dataset.filter === currentFilter;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => elements.toast.classList.remove('show'), 2200);
}

// CREATE
elements.form.addEventListener('submit', event => {
  event.preventDefault();
  const text = elements.input.value.trim();
  if (!text) return;
  tasks.unshift({ id: createId(), text, completed: false, createdAt: new Date().toISOString() });
  saveTasks();
  renderTasks();
  elements.form.reset();
  elements.input.focus();
  showToast('Task added successfully');
});

// EVENT DELEGATION: one listener handles checkbox, edit and delete actions.
elements.list.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const item = button.closest('.task-item');
  if (!item) return;
  const task = tasks.find(entry => entry.id === item.dataset.id);
  if (!task) return;

  if (button.dataset.action === 'edit') openEditDialog(task);
  if (button.dataset.action === 'delete') {
    tasks = tasks.filter(entry => entry.id !== task.id);
    saveTasks();
    renderTasks();
    showToast('Task deleted');
  }
});

// UPDATE completion state (checkbox event is also delegated from the list).
elements.list.addEventListener('change', event => {
  if (!event.target.matches('input[data-action="toggle"]')) return;
  const item = event.target.closest('.task-item');
  const task = tasks.find(entry => entry.id === item?.dataset.id);
  if (!task) return;
  task.completed = event.target.checked;
  saveTasks();
  renderTasks();
});

function openEditDialog(task) {
  editingTaskId = task.id;
  elements.editInput.value = task.text;
  elements.dialog.showModal();
  elements.editInput.focus();
}

// UPDATE task text
elements.editForm.addEventListener('submit', event => {
  event.preventDefault();
  const newText = elements.editInput.value.trim();
  if (!newText || !editingTaskId) return;
  const task = tasks.find(entry => entry.id === editingTaskId);
  if (task) {
    task.text = newText;
    saveTasks();
    renderTasks();
    showToast('Task updated');
  }
  closeEditDialog();
});

function closeEditDialog() {
  elements.dialog.close();
  editingTaskId = null;
}
document.querySelector('#closeDialog').addEventListener('click', closeEditDialog);
document.querySelector('#cancelEdit').addEventListener('click', closeEditDialog);

// FILTER
elements.filters.addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  currentFilter = button.dataset.filter;
  renderTasks();
});

// DELETE completed tasks in one action.
elements.clearCompleted.addEventListener('click', () => {
  const before = tasks.length;
  tasks = tasks.filter(task => !task.completed);
  if (tasks.length === before) {
    showToast('No completed tasks to clear');
    return;
  }
  saveTasks();
  renderTasks();
  showToast('Completed tasks cleared');
});

document.querySelector('#todayLabel').textContent = new Intl.DateTimeFormat(undefined, {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
}).format(new Date());

renderTasks();
