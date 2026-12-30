// ==========================================
// 1. SELECT HTML ELEMENTS
// ==========================================

const form = document.querySelector(".task-form");
const taskContainer = document.querySelector("#taskGrid");
const taskCount = document.querySelector("#taskCount");

const searchTitle = document.querySelector("#searchTitle");
const searchProgress = document.querySelector("#searchProgress");

const sortToggle = document.querySelector("#sortToggle");
const sortMenu = document.querySelector("#sortMenu");

// Matches your original HTML class selector.
// If your button uses id="undoBtn", use "#undoBtn" instead.
const restoreBtn = document.querySelector(".undoBtn");

// ==========================================
// 2. CHECK REQUIRED ELEMENTS
// ==========================================

const requiredElements = [
  form,
  taskContainer,
  taskCount,
  searchTitle,
  searchProgress,
  sortToggle,
  sortMenu,
  restoreBtn,
];

if (requiredElements.some((element) => !element)) {
  console.error(
    "Some required HTML elements are missing. Check your selectors.",
  );
  throw new Error("TaskFlow initialization failed.");
}

// ==========================================
// 3. TASK DATA AND CONFIGURATION
// ==========================================

const STORAGE_KEY = "tasks";

let currentSort = "default";
let undoTasks = [];

const priorityValues = {
  low: 1,
  high: 2,
};

// ==========================================
// 4. LOAD TASKS FROM LOCAL STORAGE
// ==========================================

function loadTasks() {
  try {
    const storedTasks = localStorage.getItem(STORAGE_KEY);

    if (!storedTasks) {
      return [];
    }

    const parsedTasks = JSON.parse(storedTasks);

    if (!Array.isArray(parsedTasks)) {
      throw new Error("Invalid task data.");
    }

    return parsedTasks;
  } catch (error) {
    console.error("Loading tasks failed:", error);

    alert("Unable to load saved tasks.");

    return [];
  }
}

let tasks = loadTasks();

// ==========================================
// 5. SAVE TASKS TO LOCAL STORAGE
// ==========================================

function saveTasks(updatedTasks = tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedTasks));

    return true;
  } catch (error) {
    console.error("Saving tasks failed:", error);

    alert("Unable to save tasks. Check browser storage.");

    return false;
  }
}

// ==========================================
// 6. TASK VALIDATION
// ==========================================

function taskRestrictions(task, currentTaskId = null) {
  const duplicate = tasks.some(
    (item) =>
      item.id !== currentTaskId &&
      item.title.toLowerCase() === task.title.toLowerCase(),
  );

  if (duplicate) {
    alert("A task with this title already exists.");
    return true;
  }

  return false;
}

// ==========================================
// 7. CREATE TASK
// ==========================================

form.addEventListener("submit", function (event) {
  event.preventDefault();

  try {
    const task = {
      id: crypto.randomUUID(),

      title: document.querySelector("#title").value.trim(),

      description: document.querySelector("#description").value.trim(),

      category: document.querySelector("#category").value,

      priority: document.querySelector("#priority").value,

      progress: document.querySelector("#progress").value,

      createdAt: Date.now(),
    };

    if (!task.title) {
      alert("Please enter a task title.");
      return;
    }

    if (taskRestrictions(task)) {
      return;
    }

    const updatedTasks = [...tasks, task];

    // Update state only if saving succeeds.
    if (!saveTasks(updatedTasks)) {
      return;
    }

    tasks = updatedTasks;

    form.reset();

    updateDisplay();
  } catch (error) {
    console.error("Task creation failed:", error);

    alert("Unable to create task.");
  }
});

// ==========================================
// 8. SEARCH TASKS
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
// 9. SORT TASKS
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

    case "date-asc":
    default:
      return sortedTasks.sort((a, b) => a.createdAt - b.createdAt);
  }
}

// ==========================================
// 10. UPDATE DISPLAY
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
// 11. DISPLAY TASKS
// ==========================================

function displayTasks(taskList) {
  taskContainer.innerHTML = "";

  const fragment = document.createDocumentFragment();

  taskCount.textContent = `${taskList.length} ${
    taskList.length === 1 ? "Task" : "Tasks"
  }`;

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

    status.classList.add(
      "status-badge",
      task.progress.toLowerCase().replace(/\s+/g, "-"),
    );

    status.textContent = task.progress;

    header.append(title, status);

    // DESCRIPTION

    const description = document.createElement("p");

    description.classList.add("task-description");

    description.textContent = task.description;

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

    date.textContent = `Created: ${new Date(task.createdAt).toLocaleString()}`;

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
// 12. DELETE TASK
// ==========================================

function deleteTask(taskId) {
  try {
    const task = tasks.find((item) => item.id === taskId);

    if (!task) {
      throw new Error("Task not found.");
    }

    const confirmation = confirm("Are you sure you want to delete this task?");

    if (!confirmation) return;

    const updatedTasks = tasks.filter((item) => item.id !== taskId);

    // Save first. Do not change application state if saving fails.
    if (!saveTasks(updatedTasks)) {
      return;
    }

    // Save the deleted task for undo.
    undoTasks.push(task);

    // Limit undo history to the latest 10 deletions.
    if (undoTasks.length > 10) {
      undoTasks.shift();
    }

    tasks = updatedTasks;

    updateDisplay();
  } catch (error) {
    console.error("Delete operation failed:", error);

    alert("Unable to delete this task.");
  }
}

// ==========================================
// 13. EDIT TASK
// ==========================================

function editTask(taskId) {
  try {
    const task = tasks.find((item) => item.id === taskId);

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
      task.description,
    );

    if (updatedDescription === null) return;

    const updatedTask = {
      ...task,
      title: updatedTitle.trim(),
      description: updatedDescription.trim(),
    };

    if (taskRestrictions(updatedTask, taskId)) {
      return;
    }

    const updatedTasks = tasks.map((item) =>
      item.id === taskId ? updatedTask : item,
    );

    if (!saveTasks(updatedTasks)) {
      return;
    }

    tasks = updatedTasks;

    updateDisplay();
  } catch (error) {
    console.error("Edit operation failed:", error);

    alert("Unable to edit this task.");
  }
}

// ==========================================
// 14. EVENT DELEGATION
// ==========================================

taskContainer.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-action]");

  if (!button || !taskContainer.contains(button)) {
    return;
  }

  const taskId = button.dataset.id;

  const action = button.dataset.action;

  if (action === "delete") {
    deleteTask(taskId);
  }

  if (action === "edit") {
    editTask(taskId);
  }
});

// ==========================================
// 15. UNDO DELETE
// ==========================================

function undoDelete() {
  try {
    if (undoTasks.length === 0) {
      alert("No task available to restore.");
      return;
    }

    // Read the last deleted task without removing it yet.
    const restoredTask = undoTasks[undoTasks.length - 1];

    // Prevent accidental duplicate IDs.
    const alreadyExists = tasks.some((item) => item.id === restoredTask.id);

    if (alreadyExists) {
      throw new Error("This task already exists.");
    }

    const updatedTasks = [...tasks, restoredTask];

    // Persist before modifying the arrays.
    if (!saveTasks(updatedTasks)) {
      return;
    }

    tasks = updatedTasks;

    // Remove from undo history only after successful saving.
    undoTasks.pop();

    updateDisplay();

    console.log("Task restored successfully:", restoredTask);
  } catch (error) {
    console.error("Undo operation failed:", error);

    alert("Unable to restore the deleted task.");
  }
}

restoreBtn.addEventListener("click", undoDelete);

// ==========================================
// 16. SEARCH EVENT LISTENERS
// ==========================================

searchTitle.addEventListener("input", updateDisplay);

searchProgress.addEventListener("change", updateDisplay);

// ==========================================
// 17. OPEN AND CLOSE SORT MENU
// ==========================================

sortToggle.addEventListener("click", function () {
  const isOpen = !sortMenu.hidden;

  sortMenu.hidden = isOpen;

  sortToggle.setAttribute("aria-expanded", String(!isOpen));
});

// ==========================================
// 18. SELECT SORTING OPTION
// ==========================================

sortMenu.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-sort]");

  if (!button || !sortMenu.contains(button)) {
    return;
  }

  currentSort = button.dataset.sort;

  // Highlight selected option.

  sortMenu.querySelectorAll("button[data-sort]").forEach(function (item) {
    item.classList.toggle("active", item === button);
  });

  // Close dropdown.

  sortMenu.hidden = true;

  sortToggle.setAttribute("aria-expanded", "false");

  updateDisplay();
});

// ==========================================
// 19. CLOSE MENU WHEN CLICKING OUTSIDE
// ==========================================

document.addEventListener("click", function (event) {
  if (!sortToggle.contains(event.target) && !sortMenu.contains(event.target)) {
    sortMenu.hidden = true;

    sortToggle.setAttribute("aria-expanded", "false");
  }
});

// ==========================================
// 20. CLOSE MENU WITH ESCAPE KEY
// ==========================================

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    sortMenu.hidden = true;

    sortToggle.setAttribute("aria-expanded", "false");
  }
});

// ==========================================
// 21. INITIAL DISPLAY
// ==========================================

updateDisplay();

console.log("TaskFlow initialized successfully.");
