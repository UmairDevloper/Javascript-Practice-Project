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

// ==========================================
// 2. TASK DATA
// ==========================================

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

let currentSort = "default";

// ==========================================
// 3. SAVE TASKS
// ==========================================

function saveTasks() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

// ==========================================
// 4. CREATE TASK
// ==========================================

function taskRestrictions(task) {
  const taskExisted = tasks.some(item => 
    item.title.toLowerCase() === task.title.toLowerCase());
  
    if(taskExisted){
      alert("A task with this title already exists.");
      return true;
    }
    return false;
}

form.addEventListener("submit", function (event) {
  event.preventDefault();

  const task = {
    id: crypto.randomUUID(),

    title: document.querySelector("#title").value.trim(),

    description: document.querySelector("#description").value.trim(),

    category: document.querySelector("#category").value,

    priority: document.querySelector("#priority").value,

    progress: document.querySelector("#progress").value,

    createdAt: Date.now(),
  };

  if (taskRestrictions(task)) {
    return
  }
  tasks.push(task);
  saveTasks();
  form.reset();
  updateDisplay();
});

// ==========================================
// 5. SEARCH TASKS
// ==========================================

function searchTasks() {
  const title = searchTitle.value.trim().toLowerCase();

  const progress = searchProgress.value;

  return tasks.filter(function (task) {
    const titleMatch = task.title.toLowerCase().includes(title);

    const progressMatch = progress === "" || task.progress === progress;

    return titleMatch && progressMatch;
  });
}

// ==========================================
// 6. SORT TASKS
// ==========================================

function sortTasks(taskList) {
  const priorityValues = {
    low: 1,
    high: 2,
  };

  switch (currentSort) {
    case "priority-asc":
      return taskList.toSorted(
        (a, b) => priorityValues[a.priority] - priorityValues[b.priority],
      );

    case "priority-desc":
      return taskList.toSorted(
        (a, b) => priorityValues[b.priority] - priorityValues[a.priority],
      );

    case "date-desc":
      return taskList.toSorted((a, b) => b.createdAt - a.createdAt);

    case "date-asc":
      return taskList.toSorted((a, b) => a.createdAt - b.createdAt);

    default:
      return taskList.toSorted((a, b) => a.createdAt - b.createdAt);
  }
}

// ==========================================
// 7. UPDATE DISPLAY
// ==========================================

function updateDisplay() {
  const filteredTasks = searchTasks();

  const sortedTasks = sortTasks(filteredTasks);

  displayTasks(sortedTasks);
}

// ==========================================
// 8. DISPLAY TASKS
// ==========================================

function displayTasks(taskList) {
  taskContainer.innerHTML = "";

  taskCount.textContent = `${taskList.length} ${taskList.length === 1 ? "Task" : "Tasks"}`;

  if (taskList.length === 0) {
    const emptyMessage = document.createElement("div");

    emptyMessage.classList.add("no-tasks");

    const heading = document.createElement("h3");

    heading.textContent = "No Tasks Found!";

    const description = document.createElement("p");

    description.textContent = "Try creating a task or changing your search.";

    emptyMessage.append(heading, description);

    taskContainer.appendChild(emptyMessage);

    return;
  }

  taskList.forEach(function (task) {
    const card = document.createElement("div");

    card.classList.add("task-card");

    // HEADER

    const header = document.createElement("div");

    header.classList.add("card-header");

    const title = document.createElement("h3");

    title.textContent = task.title;

    const status = document.createElement("span");

    status.classList.add("status-badge", task.progress);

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

    // ADD EVERYTHING TO CARD

    card.append(header, description, meta, date, actions);

    taskContainer.appendChild(card);
  });
}

// ==========================================
// 9. EDIT AND DELETE TASKS
// ==========================================

taskContainer.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const taskId = button.dataset.id;

  const action = button.dataset.action;

  const task = tasks.find((item) => item.id === taskId);

  if (!task) return;

  // DELETE

  if (action === "delete") {
    const confirmation = confirm("Are you sure you want to delete this task?");

    if (!confirmation) return;

    tasks = tasks.filter((item) => item.id !== taskId);

    saveTasks();

    updateDisplay();
  }

  // EDIT

  if (action === "edit") {
    const updatedTitle = prompt("Enter updated title:", task.title);

    if (updatedTitle === null || updatedTitle.trim() === "") return;

    const updatedDescription = prompt(
      "Enter updated description:",
      task.description,
    );

    if (updatedDescription === null || updatedDescription.trim() === "") return;

    task.title = updatedTitle.trim();

    task.description = updatedDescription.trim();

    saveTasks();

    updateDisplay();
  }
});

// ==========================================
// 10. SEARCH EVENT LISTENERS
// ==========================================

searchTitle.addEventListener("input", updateDisplay);

searchProgress.addEventListener("change", updateDisplay);

// ==========================================
// 11. OPEN AND CLOSE SORT MENU
// ==========================================

sortToggle.addEventListener("click", function () {
  const isOpen = !sortMenu.hidden;

  sortMenu.hidden = isOpen;

  sortToggle.setAttribute("aria-expanded", String(!isOpen));
});

// ==========================================
// 12. SELECT SORTING OPTION
// ==========================================

sortMenu.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-sort]");

  if (!button) return;

  currentSort = button.dataset.sort;

  // Highlight selected option

  sortMenu.querySelectorAll("button[data-sort]").forEach(function (item) {
    item.classList.toggle("active", item === button);
  });

  // Close dropdown

  sortMenu.hidden = true;

  sortToggle.setAttribute("aria-expanded", "false");

  // Update tasks

  updateDisplay();
});

// ==========================================
// 13. CLOSE MENU WHEN CLICKING OUTSIDE
// ==========================================

document.addEventListener("click", function (event) {
  if (!sortToggle.contains(event.target) && !sortMenu.contains(event.target)) {
    sortMenu.hidden = true;

    sortToggle.setAttribute("aria-expanded", "false");
  }
});

// ==========================================
// 14. CLOSE MENU WITH ESCAPE KEY
// ==========================================

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    sortMenu.hidden = true;

    sortToggle.setAttribute("aria-expanded", "false");
  }
});

// ==========================================
// 15. INITIAL DISPLAY
// ==========================================

updateDisplay();
