
const STORAGE_KEY = "taskspace_tasks";
const THEME_KEY = "taskspace_theme";

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const modal = document.getElementById("taskModal");
const form = document.getElementById("taskForm");

const fields = {
  id: document.getElementById("taskId"),
  name: document.getElementById("taskName"),
  description: document.getElementById("taskDescription"),
  priority: document.getElementById("taskPriority"),
  status: document.getElementById("taskStatus"),
  assignee: document.getElementById("taskAssignee"),
  deadline: document.getElementById("taskDeadline"),
  notes: document.getElementById("taskNotes")
};

// DATE

document.getElementById("today").textContent =
  new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

// MODAL

function openModal(task = null) {
  form.reset();

  fields.id.value = "";

  if (task) {
    fields.id.value = task.id;
    fields.name.value = task.name;
    fields.description.value = task.description;
    fields.priority.value = task.priority;
    fields.status.value = task.status;
    fields.assignee.value = task.assignee;
    fields.deadline.value = task.deadline;
    fields.notes.value = task.notes;

    document.getElementById("modalTitle").textContent =
      "Edit Task";
  } else {
    document.getElementById("modalTitle").textContent =
      "Create New Task";
  }

  modal.classList.add("show");
}

function closeModal() {
  modal.classList.remove("show");
}

document.getElementById("openModal")
  .addEventListener("click", () => openModal());

document.getElementById("closeModal")
  .addEventListener("click", closeModal);

document.getElementById("cancelModal")
  .addEventListener("click", closeModal);

modal.addEventListener("click", e => {
  if (e.target === modal) closeModal();
});

// SAVE TASK

form.addEventListener("submit", e => {
  e.preventDefault();

  const existingId = fields.id.value;

  const task = {
    id: existingId || crypto.randomUUID(),
    name: fields.name.value.trim(),
    description: fields.description.value.trim(),
    priority: fields.priority.value,
    status: fields.status.value,
    assignee: fields.assignee.value.trim(),
    deadline: fields.deadline.value,
    notes: fields.notes.value.trim()
  };

  if (!task.name) return;

  if (existingId) {
    tasks = tasks.map(t =>
      t.id === existingId ? task : t
    );
  } else {
    tasks.push(task);
  }

  saveTasks();
  closeModal();
});

// STORAGE

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  renderBoard();
}

// RENDER BOARD

function renderBoard() {

  const lists = document.querySelectorAll(".task-list");

  lists.forEach(list => {
    list.innerHTML = "";
  });

  const statuses = [
    "Ongoing",
    "Backlog",
    "In Progress",
    "Blocked",
    "Completed"
  ];

  statuses.forEach(status => {

    const list = document.querySelector(
      `.task-list[data-status="${status}"]`
    );

    const matchingTasks = tasks.filter(
      task => task.status === status
    );

    const column = list.closest(".column");

    column.querySelector(".column-count").textContent =
      matchingTasks.length;

    if (!matchingTasks.length) {
      list.innerHTML =
        '<div class="empty-state">Drop tasks here or add a new one</div>';
    }

    matchingTasks.forEach(task => {

      const card = document.createElement("article");

      card.className = "task-card";
      card.draggable = true;
      card.dataset.id = task.id;

      const priority = document.createElement("span");
      priority.className = `priority ${task.priority}`;
      priority.textContent = task.priority;

      const title = document.createElement("h4");
      title.textContent = task.name;

      const description = document.createElement("p");
      description.className = "task-description";
      description.textContent = task.description || "No description added.";

      const meta = document.createElement("div");
      meta.className = "task-meta";

      const assignee = document.createElement("span");
      assignee.textContent = task.assignee
        ? `👤 ${task.assignee}`
        : "👤 Unassigned";

      const deadline = document.createElement("span");
      deadline.textContent = task.deadline
        ? `📅 ${task.deadline}`
        : "📅 No deadline";

      meta.append(assignee, deadline);

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const editButton = document.createElement("button");
      editButton.textContent = "Edit";
      editButton.type = "button";
      editButton.addEventListener("click", () => {
        openModal(task);
      });

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Delete";
      deleteButton.type = "button";
      deleteButton.addEventListener("click", () => {
        deleteTask(task.id);
      });

      actions.append(editButton, deleteButton);

      card.append(
        priority,
        title,
        description,
        meta,
        actions
      );

      card.addEventListener("dragstart", e => {
        card.classList.add("dragging");
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
      });

      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
      });

      list.appendChild(card);
    });
  });

  updateStats();
  setupDropZones();

  if (window.lucide) lucide.createIcons();
}

// DELETE

function deleteTask(id) {
  if (!confirm("Delete this task?")) return;

  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
}

// DRAG AND DROP

function setupDropZones() {

  document.querySelectorAll(".column").forEach(column => {

    column.ondragover = e => {
      e.preventDefault();
      column.classList.add("drag-over");
    };

    column.ondragleave = e => {
      if (!column.contains(e.relatedTarget)) {
        column.classList.remove("drag-over");
      }
    };

    column.ondrop = e => {
      e.preventDefault();

      column.classList.remove("drag-over");

      const id = e.dataTransfer.getData("text/plain");
      const newStatus = column.dataset.status;

      tasks = tasks.map(task =>
        task.id === id
          ? { ...task, status: newStatus }
          : task
      );

      saveTasks();
    };
  });
}

// DASHBOARD STATS

function updateStats() {

  document.getElementById("totalCount").textContent =
    tasks.length;

  document.getElementById("progressCount").textContent =
    tasks.filter(t => t.status === "In Progress").length;

  document.getElementById("completedCount").textContent =
    tasks.filter(t => t.status === "Completed").length;

  document.getElementById("blockedCount").textContent =
    tasks.filter(t => t.status === "Blocked").length;
}

// DARK / LIGHT THEME

function applyTheme(theme) {

  document.body.classList.toggle("dark", theme === "dark");

  localStorage.setItem(THEME_KEY, theme);

  const icon = document.querySelector("#themeToggle svg");

  if (icon) {
    icon.setAttribute(
      "data-lucide",
      theme === "dark" ? "sun" : "moon"
    );
    lucide.createIcons();
  }
}

document.getElementById("themeToggle")
  .addEventListener("click", () => {

    const isDark = document.body.classList.contains("dark");

    applyTheme(isDark ? "light" : "dark");
  });

// INITIALIZE

applyTheme(localStorage.getItem(THEME_KEY) || "light");

renderBoard();
