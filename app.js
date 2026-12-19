const STORAGE_KEY = "pulseboard_tasks_v1";
const THEME_KEY = "pulseboard_theme_v1";

const DEFAULT_TASKS = [
  { id: 1, title: "Design responsive navigation shell", tag: "Design", priority: "High", status: "done", owner: "Jordan" },
  { id: 2, title: "Implement task filtering and search", tag: "Frontend", priority: "High", status: "in-progress", owner: "Alex" },
  { id: 3, title: "Connect analytics endpoint", tag: "API", priority: "Medium", status: "todo", owner: "Sam" },
  { id: 4, title: "Verify keyboard accessibility & contrast", tag: "QA", priority: "Medium", status: "in-progress", owner: "Jordan" },
  { id: 5, title: "Add dark mode token overrides", tag: "Frontend", priority: "Low", status: "done", owner: "Taylor" }
];

const WEEKLY_DATA = [
  { day: "Mon", count: 5 },
  { day: "Tue", count: 8 },
  { day: "Wed", count: 6 },
  { day: "Thu", count: 11 },
  { day: "Fri", count: 9 },
  { day: "Sat", count: 4 },
  { day: "Sun", count: 7 }
];

let tasks = loadTasks();
let currentFilter = "all";
let searchQuery = "";

const elements = {
  taskList: document.getElementById("task-list"),
  emptyState: document.getElementById("empty-state"),
  visibleCount: document.getElementById("visible-count"),
  navTaskCount: document.getElementById("nav-task-count"),
  kpiTotal: document.getElementById("kpi-total"),
  kpiProgress: document.getElementById("kpi-progress"),
  kpiDone: document.getElementById("kpi-done"),
  kpiRate: document.getElementById("kpi-rate"),
  barChart: document.getElementById("bar-chart"),
  searchInput: document.getElementById("search-input"),
  modal: document.getElementById("task-modal"),
  taskForm: document.getElementById("task-form"),
  titleInput: document.getElementById("task-title-input"),
  tagInput: document.getElementById("task-tag-input"),
  priorityInput: document.getElementById("task-priority-input"),
  sidebar: document.getElementById("sidebar"),
  toastContainer: document.getElementById("toast-container")
};

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [...DEFAULT_TASKS];
  } catch {
    return [...DEFAULT_TASKS];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "light";
  document.documentElement.setAttribute("data-theme", saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem(THEME_KEY, next);
  showToast(`Switched to ${next} mode`);
}

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  elements.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 2400);
}

function cycleStatus(status) {
  const order = ["todo", "in-progress", "done"];
  return order[(order.indexOf(status) + 1) % order.length];
}

function formatStatusLabel(status) {
  if (status === "in-progress") return "In Progress";
  if (status === "done") return "Done";
  return "To Do";
}

function renderKPIs() {
  const total = tasks.length;
  const inProgress = tasks.filter(t => t.status === "in-progress").length;
  const done = tasks.filter(t => t.status === "done").length;
  const rate = total ? Math.round((done / total) * 100) : 0;

  elements.kpiTotal.textContent = total;
  elements.kpiProgress.textContent = inProgress;
  elements.kpiDone.textContent = done;
  elements.kpiRate.textContent = `${rate}% completion rate`;
  elements.navTaskCount.textContent = total;
}

function renderTasks() {
  const query = searchQuery.trim().toLowerCase();
  const filtered = tasks.filter(task => {
    const matchesFilter = currentFilter === "all" || task.status === currentFilter;
    const matchesSearch =
      !query ||
      task.title.toLowerCase().includes(query) ||
      task.tag.toLowerCase().includes(query) ||
      task.owner.toLowerCase().includes(query);
    return matchesFilter && matchesSearch;
  });

  elements.taskList.innerHTML = "";
  elements.visibleCount.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? "item" : "items"}`;
  elements.emptyState.classList.toggle("hidden", filtered.length > 0);

  filtered.forEach(task => {
    const li = document.createElement("li");
    li.className = "task-item";

    const isDone = task.status === "done";
    li.innerHTML = `
      <div class="task-left">
        <button class="status-toggle ${isDone ? "done" : ""}" data-action="toggle" data-id="${task.id}" aria-label="Toggle task completion">
          ${isDone ? "&#10003;" : ""}
        </button>
        <div class="task-info">
          <span class="task-title ${isDone ? "done" : ""}">${escapeHtml(task.title)}</span>
          <span class="task-meta">${escapeHtml(task.priority)} priority &middot; ${escapeHtml(task.owner)}</span>
        </div>
      </div>
      <div class="task-right">
        <span class="tag">${escapeHtml(task.tag)}</span>
        <button class="status-chip ${task.status}" data-action="cycle" data-id="${task.id}" title="Click to advance status">
          ${formatStatusLabel(task.status)}
        </button>
        <button class="delete-btn" data-action="delete" data-id="${task.id}" aria-label="Delete task">&times;</button>
      </div>
    `;
    elements.taskList.appendChild(li);
  });
}

function renderChart() {
  const max = Math.max(...WEEKLY_DATA.map(d => d.count));
  elements.barChart.innerHTML = "";

  WEEKLY_DATA.forEach(item => {
    const col = document.createElement("div");
    col.className = "bar-col";
    const pct = Math.round((item.count / max) * 100);
    col.innerHTML = `
      <div class="bar" style="height: ${pct}%" title="${item.day}: ${item.count} tasks"></div>
      <span class="bar-label">${item.day}</span>
    `;
    elements.barChart.appendChild(col);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function openModal() {
  elements.modal.classList.remove("hidden");
  elements.titleInput.focus();
}

function closeModal() {
  elements.modal.classList.add("hidden");
  elements.taskForm.reset();
}

function bindEvents() {
  document.getElementById("theme-toggle").addEventListener("click", toggleTheme);
  document.getElementById("open-modal-btn").addEventListener("click", openModal);
  document.getElementById("close-modal-btn").addEventListener("click", closeModal);
  document.getElementById("cancel-modal-btn").addEventListener("click", closeModal);
  document.getElementById("menu-toggle").addEventListener("click", () => {
    elements.sidebar.classList.toggle("open");
  });

  elements.modal.addEventListener("click", e => {
    if (e.target === elements.modal) closeModal();
  });

  elements.searchInput.addEventListener("input", e => {
    searchQuery = e.target.value;
    renderTasks();
  });

  document.querySelectorAll(".pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderTasks();
    });
  });

  document.getElementById("clear-filters-btn").addEventListener("click", () => {
    currentFilter = "all";
    searchQuery = "";
    elements.searchInput.value = "";
    document.querySelectorAll(".pill").forEach(p => {
      p.classList.toggle("active", p.dataset.filter === "all");
    });
    renderTasks();
  });

  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
      document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
      item.classList.add("active");
      elements.sidebar.classList.remove("open");
      const view = item.dataset.view;
      document.getElementById("page-title").textContent =
        view === "tasks" ? "Sprint Tasks" : view === "analytics" ? "Velocity Analytics" : "Workspace Overview";
    });
  });

  elements.taskList.addEventListener("click", e => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;

    if (action === "toggle") {
      tasks = tasks.map(t => (t.id === id ? { ...t, status: t.status === "done" ? "todo" : "done" } : t));
    } else if (action === "cycle") {
      tasks = tasks.map(t => (t.id === id ? { ...t, status: cycleStatus(t.status) } : t));
    } else if (action === "delete") {
      tasks = tasks.filter(t => t.id !== id);
      showToast("Task deleted");
    }

    saveTasks();
    renderKPIs();
    renderTasks();
  });

  elements.taskForm.addEventListener("submit", e => {
    e.preventDefault();
    const title = elements.titleInput.value.trim();
    if (!title) return;

    const newTask = {
      id: Date.now(),
      title,
      tag: elements.tagInput.value,
      priority: elements.priorityInput.value,
      status: "todo",
      owner: "Jordan"
    };

    tasks.unshift(newTask);
    saveTasks();
    renderKPIs();
    renderTasks();
    closeModal();
    showToast("Task added");
  });
}

initTheme();
bindEvents();
renderKPIs();
renderTasks();
renderChart();
