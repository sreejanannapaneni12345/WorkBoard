
document.addEventListener("DOMContentLoaded", function () {

  // =====================================
  // CONFIGURATION
  // =====================================

  const STORAGE_KEY = "taskspace_tasks";
  const THEME_KEY = "taskspace_theme";

  const VALID_STATUSES = [
    "Backlog",
    "In Progress",
    "Blocked",
    "Completed"
  ];

  let tasks = [];

  // =====================================
  // LOAD SAVED TASKS
  // =====================================

  function loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];

      tasks = Array.isArray(parsed) ? parsed : [];

      // Migrate old Ongoing tasks into Backlog
      tasks = tasks.map(task => ({
        ...task,
        status: VALID_STATUSES.includes(task.status)
          ? task.status
          : "Backlog"
      }));

      saveTasks();

    } catch (error) {
      console.error("Loading tasks failed:", error);
      tasks = [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(tasks)
      );

      return true;

    } catch (error) {
      console.error("Saving tasks failed:", error);
      return false;
    }
  }

  // =====================================
  // HTML ELEMENTS
  // =====================================

  const taskModal = document.getElementById("taskModal");
  const taskForm = document.getElementById("taskForm");

  const openModal = document.getElementById("openModal");
  const closeModal = document.getElementById("closeModal");
  const cancelModal = document.getElementById("cancelModal");

  const saveTaskButton = document.getElementById("saveTaskButton");

  const taskId = document.getElementById("taskId");
  const taskName = document.getElementById("taskName");
  const taskDescription = document.getElementById("taskDescription");
  const taskPriority = document.getElementById("taskPriority");
  const taskStatus = document.getElementById("taskStatus");
  const taskAssignee = document.getElementById("taskAssignee");
  const taskDeadline = document.getElementById("taskDeadline");
  const taskNotes = document.getElementById("taskNotes");

  const modalTitle = document.getElementById("modalTitle");
  const themeToggle = document.getElementById("themeToggle");

  // Check that essential elements exist
  if (
    !taskModal ||
    !taskForm ||
    !openModal ||
    !taskName ||
    !taskStatus ||
    !saveTaskButton
  ) {
    console.error("TaskSpace: Required HTML elements are missing.");
    return;
  }

  // =====================================
  // DATE
  // =====================================

  const todayElement = document.getElementById("today");

  if (todayElement) {
    todayElement.textContent = new Date().toLocaleDateString(
      "en-US",
      {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
      }
    );
  }

  // =====================================
  // MODAL FUNCTIONS
  // =====================================

  function showModal() {
    taskModal.classList.add("show");
    taskName.focus();
  }

  function hideModal() {
    taskModal.classList.remove("show");
    taskForm.reset();

    taskId.value = "";
    modalTitle.textContent = "Create New Task";
    saveTaskButton.disabled = false;
    saveTaskButton.textContent = "Save Task";
  }

  openModal.addEventListener("click", function () {
    hideModal();
    showModal();
  });

  closeModal.addEventListener("click", hideModal);
  cancelModal.addEventListener("click", hideModal);

  taskModal.addEventListener("click", function (event) {
    if (event.target === taskModal) {
      hideModal();
    }
  });

  // =====================================
  // CREATE / UPDATE TASK
  // =====================================

  taskForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const name = taskName.value.trim();

    if (!name) {
      alert("Please enter a task name.");
      taskName.focus();
      return;
    }

    const selectedStatus = VALID_STATUSES.includes(taskStatus.value)
      ? taskStatus.value
      : "Backlog";

    const id = taskId.value || (
      window.crypto &&
      typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID()
        : "task-" + Date.now() + "-" + Math.random().toString(36).slice(2)
    );

    const taskData = {
      id: id,
      name: name,
      description: taskDescription.value.trim(),
      priority: taskPriority.value,
      status: selectedStatus,
      assignee: taskAssignee.value.trim(),
      deadline: taskDeadline.value,
      notes: taskNotes.value.trim()
    };

    const existingIndex = tasks.findIndex(
      task => String(task.id) === String(id)
    );

    if (existingIndex !== -1) {
      tasks[existingIndex] = taskData;
    } else {
      tasks.push(taskData);
    }

    // Save before closing the modal
    saveTaskButton.disabled = true;
    saveTaskButton.textContent = "Saving...";

    const saved = saveTasks();

    if (!saved) {
      saveTaskButton.disabled = false;
      saveTaskButton.textContent = "Save Task";

      alert(
        "Unable to save your task. Your browser storage may be unavailable or full."
      );

      return;
    }

    // Refresh the dashboard
    renderBoard();

    // Close modal only after successful save
    hideModal();

  });

  // =====================================
  // EDIT TASK
  // =====================================

  function editTask(id) {

    const task = tasks.find(
      item => String(item.id) === String(id)
    );

    if (!task) return;

    taskId.value = task.id;
    taskName.value = task.name || "";
    taskDescription.value = task.description || "";
    taskPriority.value = task.priority || "Medium";

    taskStatus.value = VALID_STATUSES.includes(task.status)
      ? task.status
      : "Backlog";

    taskAssignee.value = task.assignee || "";
    taskDeadline.value = task.deadline || "";
    taskNotes.value = task.notes || "";

    modalTitle.textContent = "Edit Task";
    saveTaskButton.textContent = "Update Task";

    showModal();
  }

  // =====================================
  // DELETE TASK
  // =====================================

  function deleteTask(id) {

    const confirmed = confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    const previousTasks = [...tasks];

    tasks = tasks.filter(
      task => String(task.id) !== String(id)
    );

    if (!saveTasks()) {
      tasks = previousTasks;
      alert("Unable to delete task. Please try again.");
      return;
    }

    renderBoard();
  }

  // =====================================
  // CREATE TASK CARD
  // =====================================

  function createTaskCard(task) {

    const card = document.createElement("div");

    card.className = "task-card";
    card.draggable = true;
    card.dataset.id = task.id;

    // Task name
    const heading = document.createElement("h4");
    heading.textContent = task.name || "Untitled Task";

    card.appendChild(heading);

    // Description
    if (task.description) {
      const description = document.createElement("p");

      description.className = "task-description";
      description.textContent = task.description;

      card.appendChild(description);
    }

    // Priority and deadline
    const meta = document.createElement("div");

    meta.className = "task-meta";

    const priority = document.createElement("span");

    priority.className = "priority " + (
      ["Low", "Medium", "High", "Critical"].includes(task.priority)
        ? task.priority
        : "Medium"
    );

    priority.textContent = task.priority || "Medium";

    meta.appendChild(priority);

    if (task.deadline) {
      const deadline = document.createElement("span");

      deadline.className = "task-deadline";
      deadline.textContent = "Due: " + task.deadline;

      meta.appendChild(deadline);
    }

    card.appendChild(meta);

    // Assignee
    if (task.assignee) {
      const assignee = document.createElement("p");

      assignee.className = "task-assignee";
      assignee.textContent = "Assigned to: " + task.assignee;

      card.appendChild(assignee);
    }

    // Notes
    if (task.notes) {
      const notes = document.createElement("p");

      notes.className = "task-notes";
      notes.textContent = "Notes: " + task.notes;

      card.appendChild(notes);
    }

    // Actions
    const actions = document.createElement("div");

    actions.className = "task-actions";

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.title = "Edit task";
    editButton.innerHTML = '<i data-lucide="pencil"></i>';

    editButton.addEventListener("click", function () {
      editTask(task.id);
    });

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.title = "Delete task";
    deleteButton.innerHTML = '<i data-lucide="trash-2"></i>';

    deleteButton.addEventListener("click", function () {
      deleteTask(task.id);
    });

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    card.appendChild(actions);

    // DRAG START
    card.addEventListener("dragstart", function (event) {

      event.dataTransfer.setData(
        "text/plain",
        String(task.id)
      );

      event.dataTransfer.effectAllowed = "move";

      card.classList.add("dragging");

    });

    // DRAG END
    card.addEventListener("dragend", function () {

      card.classList.remove("dragging");

      document.querySelectorAll(".task-list").forEach(list => {
        list.classList.remove("drag-over");
      });

    });

    return card;
  }

  // =====================================
  // DRAG AND DROP
  // =====================================

  document.querySelectorAll(".task-list").forEach(list => {

    list.addEventListener("dragover", function (event) {

      event.preventDefault();

      list.classList.add("drag-over");

    });

    list.addEventListener("dragleave", function () {

      list.classList.remove("drag-over");

    });

    list.addEventListener("drop", function (event) {

      event.preventDefault();

      list.classList.remove("drag-over");

      const id = event.dataTransfer.getData("text/plain");
      const newStatus = list.dataset.status;

      if (!VALID_STATUSES.includes(newStatus)) return;

      const task = tasks.find(
        item => String(item.id) === String(id)
      );

      if (!task) return;

      const oldStatus = task.status;

      task.status = newStatus;

      if (!saveTasks()) {
        task.status = oldStatus;

        alert("Unable to update task status.");

        renderBoard();
        return;
      }

      renderBoard();

    });

  });

  // =====================================
  // UPDATE STATISTICS
  // =====================================

  function updateStatistics() {

    document.getElementById("totalCount").textContent =
      tasks.length;

    document.getElementById("progressCount").textContent =
      tasks.filter(
        task => task.status === "In Progress"
      ).length;

    document.getElementById("completedCount").textContent =
      tasks.filter(
        task => task.status === "Completed"
      ).length;

    document.getElementById("blockedCount").textContent =
      tasks.filter(
        task => task.status === "Blocked"
      ).length;

  }

  // =====================================
  // RENDER BOARD
  // =====================================

  function renderBoard() {

    VALID_STATUSES.forEach(status => {

      const list = document.querySelector(
        '.task-list[data-status="' + status + '"]'
      );

      if (!list) return;

      list.innerHTML = "";

      const filteredTasks = tasks.filter(
        task => task.status === status
      );

      filteredTasks.forEach(task => {

        list.appendChild(
          createTaskCard(task)
        );

      });

      const column = list.closest(".column");

      if (column) {

        const count = column.querySelector(".column-count");

        if (count) {
          count.textContent = filteredTasks.length;
        }

      }

    });

    updateStatistics();

    if (window.lucide) {
      window.lucide.createIcons();
    }

  }

  // =====================================
  // DARK / LIGHT THEME
  // =====================================

  function updateThemeButton() {

    const darkMode = document.body.classList.contains("dark");

    themeToggle.innerHTML = darkMode
      ? '<i data-lucide="sun"></i><span>Switch Theme</span>'
      : '<i data-lucide="moon"></i><span>Switch Theme</span>';

    if (window.lucide) {
      window.lucide.createIcons();
    }

  }

  const savedTheme = localStorage.getItem(THEME_KEY);

  if (savedTheme === "dark") {
    document.body.classList.add("dark");
  }

  themeToggle.addEventListener("click", function () {

    document.body.classList.toggle("dark");

    const darkMode = document.body.classList.contains("dark");

    localStorage.setItem(
      THEME_KEY,
      darkMode ? "dark" : "light"
    );

    updateThemeButton();

  });

  // =====================================
  // INITIALIZE APPLICATION
  // =====================================

  loadTasks();

  updateThemeButton();

  renderBoard();

});
