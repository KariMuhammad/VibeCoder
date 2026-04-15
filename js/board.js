// ============================================
// board.js — KanbanBoard Core (Class, Init, CRUD, Utilities)
// ============================================

class KanbanBoard {
  constructor() {
    this.tasks = JSON.parse(localStorage.getItem("kanbanTasks")) || [];
    this.users = JSON.parse(localStorage.getItem("kanbanUsers")) || [];
    this.achievements = JSON.parse(localStorage.getItem("achievements")) || {};
    this.draggedTask = null;
    this.editingTaskId = null;
    this.init();
  }

  // ---- Initialization ----
  init() {
    this.setupEventListeners();
    this.createDefaultUsers();
    this.render();
  }

  setupEventListeners() {
    document.getElementById("newTaskBtn").addEventListener("click", () => this.openTaskModal());
    document.getElementById("taskForm").addEventListener("submit", (e) => this.handleCreateTask(e));
    document.getElementById("addUserBtn").addEventListener("click", () => this.openUserModal());
    document.getElementById("userForm").addEventListener("submit", (e) => this.handleCreateUser(e));
    document.getElementById("leaderboardBtn").addEventListener("click", () => this.openLeaderboard());
    document.getElementById("editTaskForm").addEventListener("submit", (e) => this.handleEditTask(e));
    document.getElementById("duplicateTaskBtn").addEventListener("click", () => this.duplicateTask());
    document.getElementById("addSubtaskBtn").addEventListener("click", () => this.addSubtask());
    document.getElementById("logTimeBtn").addEventListener("click", () => this.logTime());

    document.querySelectorAll(".close-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => e.target.closest(".modal").classList.remove("active"));
    });
    document.querySelectorAll(".close-btn-alt").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.target.closest(".modal").classList.remove("active");
      });
    });
    document.querySelectorAll(".modal").forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("active");
      });
    });

    document.getElementById("searchInput").addEventListener("input", (e) => this.handleSearch(e.target.value));
    this.setupDragAndDrop();
  }

  createDefaultUsers() {
    if (this.users.length === 0) {
      this.users = [
        { id: "user1", name: "Alice", color: "blue", points: 0, tasks: 0 },
        { id: "user2", name: "Bob", color: "green", points: 0, tasks: 0 },
        { id: "user3", name: "Carol", color: "purple", points: 0, tasks: 0 },
      ];
      this.save();
    }
  }

  // ---- Modals ----
  openTaskModal() {
    const modal = document.getElementById("taskModal");
    modal.classList.add("active");
    const select = document.getElementById("taskAssignee");
    select.innerHTML = '<option value="">Select a user...</option>';
    this.users.forEach((u) => {
      const opt = document.createElement("option");
      opt.value = u.id;
      opt.textContent = u.name;
      select.appendChild(opt);
    });
  }

  openUserModal() {
    document.getElementById("userModal").classList.add("active");
  }

  openLeaderboard() {
    document.getElementById("leaderboardModal").classList.add("active");
    this.renderLeaderboard();
  }

  // ---- CRUD ----
  handleCreateTask(e) {
    e.preventDefault();
    const title = document.getElementById("taskTitle").value;
    const desc = document.getElementById("taskDesc").value;
    const priority = document.getElementById("taskPriority").value;
    const assigneeId = document.getElementById("taskAssignee").value;
    const points = parseInt(document.getElementById("taskPoints").value) || 10;

    if (!title.trim()) { this.showToast("Please enter a task title", "error"); return; }

    this.tasks.push({
      id: Date.now().toString(), title, desc, priority,
      assigneeId: assigneeId || null, points, status: "todo",
      createdAt: new Date().toISOString(),
      activityLog: [{ type: "created", timestamp: new Date().toISOString() }],
      subtasks: [], tags: [], dueDate: null, estimatedHours: null, timeLog: [],
    });

    this.save();
    this.render();
    e.target.reset();
    document.getElementById("taskModal").classList.remove("active");
    this.showToast(`✨ Task "${title}" created!`, "success");
  }

  handleCreateUser(e) {
    e.preventDefault();
    const name = document.getElementById("userName").value;
    const color = document.querySelector('input[name="color"]:checked').value;
    if (!name.trim()) { this.showToast("Please enter a name", "error"); return; }

    this.users.push({ id: "user" + Date.now(), name, color, points: 0, tasks: 0 });
    this.save();
    this.render();
    e.target.reset();
    document.getElementById("userModal").classList.remove("active");
    this.showToast(`👋 ${name} joined the team!`, "success");
  }

  deleteTask(taskId) {
    this.tasks = this.tasks.filter((t) => t.id !== taskId);
    this.save();
    this.render();
    this.showToast("Task deleted", "info");
  }

  handleSearch(query) {
    query = query.toLowerCase();
    document.querySelectorAll(".task-card").forEach((card) => {
      const title = card.querySelector(".task-title").textContent.toLowerCase();
      const desc = (card.querySelector(".task-desc")?.textContent || "").toLowerCase();
      card.style.display = title.includes(query) || desc.includes(query) ? "" : "none";
    });
  }

  updateTaskStatus(taskId, newStatus) {
    const task = this.tasks.find((t) => t.id === taskId);
    const oldStatus = task.status;
    task.status = newStatus;
    if (!task.activityLog) task.activityLog = [];
    task.activityLog.push({ type: "status_changed", timestamp: new Date().toISOString(), newStatus, oldStatus });

    if (newStatus === "done" && oldStatus !== "done") {
      const user = this.users.find((u) => u.id === task.assigneeId);
      if (user) {
        user.points += task.points;
        user.tasks += 1;
        this.checkAchievements(user);
        this.showToast(`🎉 ${user.name} earned ${task.points} points!`, "success");
      }
    }
    this.save();
    this.render();
  }

  // ---- Achievements ----
  checkAchievements(user) {
    if (!this.achievements[user.id]) this.achievements[user.id] = [];
    const defs = [
      { id: "first_task", name: "First Steps", condition: user.tasks >= 1 },
      { id: "task_master", name: "Task Master", condition: user.tasks >= 5 },
      { id: "speedster", name: "Speedster", condition: user.tasks >= 10 },
      { id: "legendary", name: "Legendary", condition: user.tasks >= 25 },
      { id: "points_500", name: "500 Points", condition: user.points >= 500 },
      { id: "points_1000", name: "1000 Points", condition: user.points >= 1000 },
    ];
    defs.forEach((a) => {
      if (a.condition && !this.achievements[user.id].includes(a.id)) {
        this.achievements[user.id].push(a.id);
        this.showToast(`🏆 ${user.name} unlocked: ${a.name}!`, "info");
      }
    });
    this.save();
  }

  // ---- Utilities ----
  showToast(message, type = "info") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => toast.classList.remove("show"), 3000);
  }

  save() {
    localStorage.setItem("kanbanTasks", JSON.stringify(this.tasks));
    localStorage.setItem("kanbanUsers", JSON.stringify(this.users));
    localStorage.setItem("achievements", JSON.stringify(this.achievements));
  }
}
