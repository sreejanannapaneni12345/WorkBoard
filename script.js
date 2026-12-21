
const STORAGE_KEY = "taskspace_tasks";

const VALID_STATUSES = [
  "Backlog",
  "In Progress",
  "Blocked",
  "Completed"
];

let tasks = [];

try {
  tasks = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || "[]"
  );

  if (!Array.isArray(tasks)) {
    tasks = [];
  }
} catch {
  tasks = [];
}

// Migrate old Ongoing tasks and remove invalid statuses
tasks = tasks.map(task => ({
  ...task,
  status: VALID_STATUSES.includes(task.status)
    ? task.status
    : "Backlog"
}));

function saveTasks() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(tasks)
  );
}

saveTasks();

// ELEMENTS

const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");

const openModal = document.getElementById("openModal");
const closeModal = document.getElementById("closeModal");
const cancelModal = document.getElementById("cancelModal");

const taskId = document.getElementById("taskId");
const taskName = document.getElementById("taskName");
const taskDescription = document.getElementById("taskDescription");
const taskPriority = document.getElementById("taskPriority");
const taskStatus = document.getElementById("taskStatus");
const taskAssignee = document.getElementById("taskAssignee");
const taskDeadline = document.getElementById("taskDeadline");
const taskNotes = document.getElementById("taskNotes");

const modalTitle = document.getElementById("modalTitle");

// TODAY'S DATE

document.getElementById("today").textContent =
  new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

// MODAL FUNCTIONS

function showModal() {
  taskModal.classList.add("show");
}

function hideModal() {
  taskModal.classList.remove("show");
  taskForm.reset();
  taskId.value = "";
  modalTitle.textContent = "Create New Task";
}

openModal.addEventListener("click", () => {
  hideModal();
  showModal();
});

closeModal.addEventListener("click", hideModal);
cancelModal.addEventListener("click", hideModal);

taskModal.addEventListener("click", event => {
  if (event.target === taskModal) {
    hideModal();
  }
});

// CREATE / UPDATE TASK

taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = taskName.value.trim();

  if (!name) {
    alert("Please enter a task name.");
    return;
  }

  const status = VALID_STATUSES.includes(taskStatus.value)
    ? taskStatus.value
    : "Backlog";

  const taskData = {
    id: taskId.value || (
      crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now())
    ),

    name,
    description: taskDescription.value.trim(),
    priority: taskPriority.value,
    status,
    assignee: taskAssignee.value.trim(),
    deadline: taskDeadline.value,
    notes: taskNotes.value.trim()
  };

  const existingIndex = tasks.findIndex(
    task => task.id === taskData.id
  );

  if (existingIndex !== -1) {
    tasks[existingIndex] = taskData;
  } else {
    tasks.push(taskData);
  }

  saveTasks();
  renderBoard();
  hideModal();
});

// EDIT TASK

function editTask(id) {

  const task = tasks.find(item => item.id === id);

  if (!task) return;

  taskId.value = task.id;
  taskName.value = task.name;
  taskDescription.value = task.description || "";
  taskPriority.value = task.priority || "Medium";
  taskStatus.value = VALID_STATUSES.includes(task.status)
    ? task.status
    : "Backlog";

  taskAssignee.value = task.assignee || "";
  taskDeadline.value = task.deadline || "";
  taskNotes.value = task.notes || "";

  modalTitle.textContent = "Edit Task";

  showModal();
}

// DELETE TASK

function deleteTask(id) {

  if (!confirm("Are you sure you want to delete this task?")) {
    return;
  }

  tasks = tasks.filter(task => task.id !== id);

  saveTasks();
  renderBoard();
}

// CREATE TASK CARD

function createTaskCard(task) {

  const card = document.createElement("div");

  card.className = "task-card";
  card.draggable = true;
  card.dataset.id = task.id;

  const heading = document.createElement("h4");
  heading.textContent = task.name;

  card.appendChild(heading);

  if (task.description) {
    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description;
    card.appendChild(description);
  }

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const priority = document.createElement("span");
  priority.className = `priority ${task.priority}`;
  priority.textContent = task.priority;

  meta.appendChild(priority);

  if (task.deadline) {
    const deadline = document.createElement("span");
    deadline.className = "task-deadline";
    deadline.textContent = "Due: " + task.deadline;
    meta.appendChild(deadline);
  }

  card.appendChild(meta);

  if (task.assignee) {
    const assignee = document.createElement("p");
    assignee.className = "task-assignee";
    assignee.textContent = "Assigned to: " + task.assignee;
    card.appendChild(assignee);
  }

  if (task.notes) {
    const notes = document.createElement("p");
    notes.className = "task-notes";
    notes.textContent = "Notes: " + task.notes;
    card.appendChild(notes);
  }

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.title = "Edit task";
  editButton.innerHTML = '<i data-lucide="pencil"></i>';

  editButton.addEventListener("click", () => {
    editTask(task.id);
  });

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.title = "Delete task";
  deleteButton.innerHTML = '<i data-lucide="trash-2"></i>';

  deleteButton.addEventListener("click", () => {
    deleteTask(task.id);
  });

  actions.appendChild(editButton);
  actions.appendChild(deleteButton);

  card.appendChild(actions);

  // DRAG EVENTS

  card.addEventListener("dragstart", event => {
    event.dataTransfer.setData("text/plain", task.id);
    event.dataTransfer.effectAllowed = "move";

    card.classList.add("dragging");
  });

  card.addEventListener("dragend", () => {
    card.classList.remove("dragging");

    document.querySelectorAll(".task-list").forEach(list => {
      list.classList.remove("drag-over");
    });
  });

  return card;
}

// DRAG AND DROP

document.querySelectorAll(".task-list").forEach(list => {

  list.addEventListener("dragover", event => {
    event.preventDefault();
    list.classList.add("drag-over");
  });

  list.addEventListener("dragleave", () => {
    list.classList.remove("drag-over");
  });

  list.addEventListener("drop", event => {

    event.preventDefault();

    list.classList.remove("drag-over");

    const id = event.dataTransfer.getData("text/plain");
    const newStatus = list.dataset.status;

    if (!VALID_STATUSES.includes(newStatus)) return;

    const task = tasks.find(item => item.id === id);

    if (!task) return;

    task.status = newStatus;

    saveTasks();
    renderBoard();

  });

});

// UPDATE STATISTICS

function updateStatistics() {

  document.getElementById("totalCount").textContent =
    tasks.length;

  document.getElementById("progressCount").textContent =
    tasks.filter(task => task.status === "In Progress").length;

  document.getElementById("completedCount").textContent =
    tasks.filter(task => task.status === "Completed").length;

  document.getElementById("blockedCount").textContent =
    tasks.filter(task => task.status === "Blocked").length;

}

// RENDER BOARD

function renderBoard() {

  VALID_STATUSES.forEach(status => {

    const list = document.querySelector(
      `.task-list[data-status="${status}"]`
    );

    if (!list) return;

    list.innerHTML = "";

    const filteredTasks = tasks.filter(
      task => task.status === status
    );

    filteredTasks.forEach(task => {
      list.appendChild(createTaskCard(task));
    });

    const column = list.closest(".column");

    const count = column.querySelector(".column-count");

    count.textContent = filteredTasks.length;

  });

  updateStatistics();

  // Refresh Lucide icons
  if (window.lucide) {
    lucide.createIcons();
  }

}

// DARK / LIGHT THEME

const themeToggle = document.getElementById("themeToggle");

const savedTheme = localStorage.getItem("taskspace_theme");

if (savedTheme === "dark") {
  document.body.classList.add("dark");
}

function updateThemeButton() {

  const darkMode = document.body.classList.contains("dark");

  themeToggle.innerHTML = darkMode
    ? '<i data-lucide="sun"></i><span>Switch Theme</span>'
    : '<i data-lucide="moon"></i><span>Switch Theme</span>';

  if (window.lucide) {
    lucide.createIcons();
  }

}

themeToggle.addEventListener("click", () => {

  document.body.classList.toggle("dark");

  const darkMode = document.body.classList.contains("dark");

  localStorage.setItem(
    "taskspace_theme",
    darkMode ? "dark" : "light"
  );

  updateThemeButton();

});

// INITIALIZE

updateThemeButton();
renderBoard();

if (window.lucide) {
  lucide.createIcons();
}
