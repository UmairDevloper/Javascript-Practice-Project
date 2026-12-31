// ==========================================
// 1. SELECT HTML ELEMENTS
// ==========================================

const form = document.querySelector(".task-form");
const taskContainer = document.querySelector("#taskGrid");
const taskCount = document.querySelector("#taskCount");

const titleInput = document.querySelector("#title");
const descriptionInput = document.querySelector("#description");
const categoryInput = document.querySelector("#category");
const priorityInput = document.querySelector("#priority");
const progressInput = document.querySelector("#progress");

const searchTitle = document.querySelector("#searchTitle");
const searchProgress = document.querySelector("#searchProgress");

const sortToggle = document.querySelector("#sortToggle");
const sortMenu = document.querySelector("#sortMenu");

const restoreBtn = document.querySelector(".undoBtn");

const loadingState = document.querySelector("#loadingState");
const apiError = document.querySelector("#apiError");

const submitButton = form?.querySelector('[type="submit"]');

// ==========================================
// 2. CHECK REQUIRED HTML ELEMENTS
// ==========================================

const requiredElements = [
  form,
  taskContainer,
  taskCount,
  titleInput,
  descriptionInput,
  categoryInput,
  priorityInput,
  progressInput,
  searchTitle,
  searchProgress,
  sortToggle,
  sortMenu,
  restoreBtn,
  loadingState,
  apiError,
];

if (requiredElements.some((element) => !element)) {
  console.error("Some required HTML elements are missing.");
  throw new Error("TaskFlow initialization failed.");
}

// ==========================================
// 3. CONFIGURATION AND APPLICATION STATE
// ==========================================

const API_URL = "http://localhost:3000/tasks";

let tasks = [];

let currentSort = "default";

let undoTasks = [];

const priorityValues = {
  low: 1,
  high: 2,
};

const MAX_UNDO_HISTORY = 10;

// ==========================================
// 4. API REQUEST HELPER
// ==========================================

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,

    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP Error: ${response.status}`);
  }

  // DELETE requests do not need a response body.
  if (options.method === "DELETE" || response.status === 204) {
    return null;
  }

  // Read response as text first.
  const responseText = await response.text();

  return responseText ? JSON.parse(responseText) : null;
}

// ==========================================
// 5. API ERROR HANDLING
// ==========================================

function showApiError(message) {
  apiError.textContent = message;
  apiError.hidden = false;
}

function clearApiError() {
  apiError.textContent = "";
  apiError.hidden = true;
}

// ==========================================
// 6. LOAD TASKS FROM API (GET)
// ==========================================

async function loadTasks() {
  loadingState.hidden = false;
  taskContainer.hidden = true;

  clearApiError();

  try {
    const response = await apiRequest(API_URL);

    if (!Array.isArray(response)) {
      throw new Error("Invalid task data received from server.");
    }

    tasks = response;

    updateDisplay();

    console.log("Tasks loaded successfully:", tasks);
  } catch (error) {
    console.error("Failed to load tasks:", error);

    tasks = [];

    updateDisplay();

    showApiError(
      "Unable to load tasks. Please check whether JSON Server is running.",
    );
  } finally {
    loadingState.hidden = true;
    taskContainer.hidden = false;
  }
}

// ==========================================
// 7. TASK VALIDATION
// ==========================================

function taskRestrictions(task, currentTaskId = null) {
  const duplicate = tasks.some((item) => {
    const sameId = String(item.id) === String(currentTaskId);

    const sameTitle =
      item.title.trim().toLowerCase() === task.title.trim().toLowerCase();

    return !sameId && sameTitle;
  });

  if (duplicate) {
    alert("A task with this title already exists.");
    return true;
  }

  return false;
}

// ==========================================
// 8. CREATE TASK (POST)
// ==========================================

async function createTask(task) {
  try {
    const newTask = await apiRequest(API_URL, {
      method: "POST",
      body: JSON.stringify(task),
    });

    if (!newTask) {
      throw new Error("Server did not return the created task.");
    }

    tasks.push(newTask);

    form.reset();

    clearApiError();

    updateDisplay();

    console.log("Task created:", newTask);

    return true;
  } catch (error) {
    console.error("Task creation failed:", error);

    showApiError("Unable to create task. Please try again.");

    return false;
  }
}

// ==========================================
// 9. FORM SUBMISSION
// ==========================================

form.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (submitButton?.disabled) return;

  try {
    const task = {
      title: titleInput.value.trim(),

      description: descriptionInput.value.trim(),

      category: categoryInput.value,

      priority: priorityInput.value,

      progress: progressInput.value,

      createdAt: Date.now(),
    };

    if (!task.title) {
      alert("Please enter a task title.");
      return;
    }

    if (taskRestrictions(task)) {
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Adding...";
    }

    await createTask(task);
  } catch (error) {
    console.error("Form submission failed:", error);

    showApiError("Something went wrong while creating your task.");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.innerHTML = "<span>＋</span> Add Task";
    }
  }
});

// ==========================================
// 10. UPDATE TASK (PATCH)
// ==========================================

async function updateTask(taskId, updatedData) {
  try {
    const updatedTask = await apiRequest(
      `${API_URL}/${encodeURIComponent(taskId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(updatedData),
      },
    );

    const taskIndex = tasks.findIndex(
      (task) => String(task.id) === String(taskId),
    );

    if (taskIndex === -1) {
      throw new Error("Task not found in application state.");
    }

    tasks[taskIndex] = updatedTask || {
      ...tasks[taskIndex],
      ...updatedData,
    };

    clearApiError();

    updateDisplay();

    console.log("Task updated:", tasks[taskIndex]);

    return true;
  } catch (error) {
    console.error("Task update failed:", error);

    showApiError("Unable to update task. Please try again.");

    return false;
  }
}

// ==========================================
// 11. EDIT TASK
// ==========================================

async function editTask(taskId) {
  try {
    const task = tasks.find((item) => String(item.id) === String(taskId));

    if (!task) {
      throw new Error("Task not found.");
    }

    const updatedTitle = prompt("Enter updated title:", task.title);

    if (updatedTitle === null) return;

    if (updatedTitle.trim() === "") {
      alert("Title cannot be empty.");
      return;
    }

    const updatedDescription = prompt(
      "Enter updated description:",
      task.description || "",
    );

    if (updatedDescription === null) return;

    const updatedData = {
      title: updatedTitle.trim(),
      description: updatedDescription.trim(),
    };

    const updatedTask = {
      ...task,
      ...updatedData,
    };

    if (taskRestrictions(updatedTask, taskId)) {
      return;
    }

    await updateTask(taskId, updatedData);
  } catch (error) {
    console.error("Edit operation failed:", error);

    showApiError("Unable to edit this task.");
  }
}

// ==========================================
// 12. DELETE TASK (DELETE)
// ==========================================

async function deleteTask(taskId) {
  try {
    const task = tasks.find((item) => String(item.id) === String(taskId));

    if (!task) {
      throw new Error("Task not found.");
    }

    const confirmation = confirm("Are you sure you want to delete this task?");

    if (!confirmation) return;

    await apiRequest(`${API_URL}/${encodeURIComponent(taskId)}`, {
      method: "DELETE",
    });

    // Store task for undo only after API deletion succeeds.
    undoTasks.push(task);

    if (undoTasks.length > MAX_UNDO_HISTORY) {
      undoTasks.shift();
    }

    tasks = tasks.filter((item) => String(item.id) !== String(taskId));

    clearApiError();

    updateDisplay();

    console.log("Task deleted:", task);
  } catch (error) {
    console.error("Delete operation failed:", error);

    showApiError("Unable to delete this task. Please try again.");
  }
}

// ==========================================
// 13. UNDO DELETE (POST)
// ==========================================

async function undoDelete() {
  try {
    if (undoTasks.length === 0) {
      alert("No task available to restore.");
      return;
    }

    // Get the most recently deleted task.
    const restoredTask = undoTasks[undoTasks.length - 1];

    // Check whether this ID already exists.
    const alreadyExists = tasks.some(
      (item) => String(item.id) === String(restoredTask.id),
    );

    if (alreadyExists) {
      throw new Error("This task already exists.");
    }

    // Send deleted task back to the server.
    // Preserve its original ID.
    const serverTask = await apiRequest(API_URL, {
      method: "POST",
      body: JSON.stringify(restoredTask),
    });

    if (!serverTask) {
      throw new Error("Server did not return the restored task.");
    }

    // Update local state after successful API response.
    tasks.push(serverTask);

    // Remove from undo history only after successful restoration.
    undoTasks.pop();

    clearApiError();

    updateDisplay();

    console.log("Task restored:", serverTask);
  } catch (error) {
    console.error("Undo operation failed:", error);

    showApiError("Unable to restore the deleted task.");
  }
}

restoreBtn.addEventListener("click", undoDelete);

// ==========================================
// 14. SEARCH TASKS
// ==========================================

function searchTasks() {
  const title = searchTitle.value.trim().toLowerCase();

  const progress = searchProgress.value;

  return tasks.filter((task) => {
    const titleMatch = task.title.toLowerCase().includes(title);

    const progressMatch = progress === "" || task.progress === progress;

    return titleMatch && progressMatch;
  });
}

// ==========================================
// 15. SORT TASKS
// ==========================================

function sortTasks(taskList) {
  const sortedTasks = [...taskList];

  switch (currentSort) {
    case "priority-asc":
      return sortedTasks.sort(
        (a, b) => priorityValues[a.priority] - priorityValues[b.priority],
      );

    case "priority-desc":
      return sortedTasks.sort(
        (a, b) => priorityValues[b.priority] - priorityValues[a.priority],
      );

    case "date-desc":
      return sortedTasks.sort((a, b) => b.createdAt - a.createdAt);

    case "default":
    default:
      return sortedTasks.sort((a, b) => a.createdAt - b.createdAt);
  }
}

// ==========================================
// 16. UPDATE DISPLAY
// ==========================================

function updateDisplay() {
  try {
    const filteredTasks = searchTasks();

    const sortedTasks = sortTasks(filteredTasks);

    displayTasks(sortedTasks);
  } catch (error) {
    console.error("Display update failed:", error);
  }
}

// ==========================================
// 17. DISPLAY TASKS
// ==========================================

function displayTasks(taskList) {
  taskContainer.innerHTML = "";

  const fragment = document.createDocumentFragment();

  taskCount.textContent = `${taskList.length} ${taskList.length === 1 ? "Task" : "Tasks"}`;

  // EMPTY STATE

  if (taskList.length === 0) {
    const emptyMessage = document.createElement("div");

    emptyMessage.classList.add("no-tasks");

    const heading = document.createElement("h3");

    heading.textContent = "No Tasks Found!";

    const description = document.createElement("p");

    description.textContent = "Try creating a task or changing your search.";

    emptyMessage.append(heading, description);

    fragment.appendChild(emptyMessage);

    taskContainer.appendChild(fragment);

    return;
  }

  // CREATE TASK CARDS

  taskList.forEach(function (task) {
    const card = document.createElement("div");

    card.classList.add("task-card");

    // HEADER

    const header = document.createElement("div");

    header.classList.add("card-header");

    const title = document.createElement("h3");

    title.textContent = task.title;

    const status = document.createElement("span");

    const statusClass = task.progress.toLowerCase().replace(/\s+/g, "-");

    status.classList.add("status-badge", statusClass);

    status.textContent = task.progress;

    header.append(title, status);

    // DESCRIPTION

    const description = document.createElement("p");

    description.classList.add("task-description");

    description.textContent = task.description || "No description provided.";

    // CATEGORY AND PRIORITY

    const meta = document.createElement("div");

    meta.classList.add("task-meta");

    const category = document.createElement("span");

    category.classList.add("category-badge");

    category.textContent = task.category;

    const priority = document.createElement("span");

    priority.classList.add("priority-badge", task.priority);

    priority.textContent = task.priority;

    meta.append(category, priority);

    // DATE

    const date = document.createElement("p");

    date.classList.add("task-date");

    date.textContent = `Created: ${new Date(Number(task.createdAt)).toLocaleString()}`;

    // ACTION BUTTONS

    const actions = document.createElement("div");

    actions.classList.add("card-actions");

    const editButton = document.createElement("button");

    editButton.type = "button";

    editButton.classList.add("edit-btn");

    editButton.dataset.action = "edit";

    editButton.dataset.id = task.id;

    editButton.textContent = "✏️ Edit";

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";

    deleteButton.classList.add("delete-btn");

    deleteButton.dataset.action = "delete";

    deleteButton.dataset.id = task.id;

    deleteButton.textContent = "🗑️ Delete";

    actions.append(editButton, deleteButton);

    card.append(header, description, meta, date, actions);

    fragment.appendChild(card);
  });

  taskContainer.appendChild(fragment);
}

// ==========================================
// 18. EVENT DELEGATION
// ==========================================

taskContainer.addEventListener("click", async function (event) {
  const button = event.target.closest("button[data-action]");

  if (!button || !taskContainer.contains(button)) {
    return;
  }

  const taskId = button.dataset.id;

  const action = button.dataset.action;

  if (action === "delete") {
    await deleteTask(taskId);
  }

  if (action === "edit") {
    await editTask(taskId);
  }
});

// ==========================================
// 19. SEARCH EVENT LISTENERS
// ==========================================

searchTitle.addEventListener("input", updateDisplay);

searchProgress.addEventListener("change", updateDisplay);

// ==========================================
// 20. OPEN AND CLOSE SORT MENU
// ==========================================

sortToggle.addEventListener("click", function () {
  const isOpen = !sortMenu.hidden;

  sortMenu.hidden = isOpen;

  sortToggle.setAttribute("aria-expanded", String(!isOpen));
});

// ==========================================
// 21. SELECT SORTING OPTION
// ==========================================

sortMenu.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-sort]");

  if (!button || !sortMenu.contains(button)) {
    return;
  }

  currentSort = button.dataset.sort;

  // Highlight selected option.
  sortMenu.querySelectorAll("button[data-sort]").forEach((item) => {
    item.classList.toggle("active", item === button);
  });

  // Close dropdown.
  sortMenu.hidden = true;

  sortToggle.setAttribute("aria-expanded", "false");

  updateDisplay();
});

// ==========================================
// 22. CLOSE MENU WHEN CLICKING OUTSIDE
// ==========================================

document.addEventListener("click", function (event) {
  if (!sortToggle.contains(event.target) && !sortMenu.contains(event.target)) {
    sortMenu.hidden = true;

    sortToggle.setAttribute("aria-expanded", "false");
  }
});

// ==========================================
// 23. CLOSE MENU WITH ESCAPE KEY
// ==========================================

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    sortMenu.hidden = true;

    sortToggle.setAttribute("aria-expanded", "false");
  }
});

// ==========================================
// 24. INITIALIZE APPLICATION
// ==========================================

loadTasks();

console.log("TaskFlow initialized successfully.");
