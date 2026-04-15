/**
 * ============================================
 * Karim AI Assistant — Task Quest Chatbot
 * Features: Create, Delete, Move, and List tasks via AI
 * ============================================
 */

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const MODEL = "gpt-4o-mini";

// ---- Tool Definitions ----
const TOOLS = [
  {
    type: "function",
    function: {
      name: "create_task",
      description: "Create a new task on the Kanban board",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "The task title" },
          desc: { type: "string", description: "Detailed description" },
          priority: { type: "string", enum: ["low", "medium", "high"] },
          points: { type: "number", description: "Points for completion" },
          status: {
            type: "string",
            enum: ["todo", "progress", "review", "done"],
            description: "The column to place the task in",
          },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_task",
      description: "Delete a task from the board by its title",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Title of the task to delete" },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "move_task",
      description: "Move a task to a different column/status",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Title of the task to move" },
          status: {
            type: "string",
            enum: ["todo", "progress", "review", "done"],
            description: "Destination column",
          },
        },
        required: ["title", "status"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_tasks",
      description:
        "List all tasks currently on the board, grouped by their column/status",
      parameters: { type: "object", properties: {} },
    },
  },
];

// ---- System Prompt ----
const SYSTEM_PROMPT = `You are Karim AI, a helpful assistant for the 'Task Quest' Kanban board.
You can manage tasks with these tools:
- create_task: Add a new task (default status: todo, priority: medium, points: 10)
- delete_task: Remove a task by title
- move_task: Move a task to another column (todo, progress, review, done)
- list_tasks: Show all tasks grouped by column
Keep responses concise and friendly. Use emoji sparingly.`;

// ============================================
// AIQuestAssistant Class
// ============================================
class AIQuestAssistant {
  /** @param {void} */
  constructor() {
    /** @type {Array<Object>} Chat history for the OpenAI API */
    this.history = [{ role: "system", content: SYSTEM_PROMPT }];
    this.isOpen = false;
    this.init();
  }

  // ---- Setup ----
  init() {
    this.injectHTML();
    this.setupListeners();
  }

  /** Injects the chatbot widget HTML into the page */
  injectHTML() {
    const container = document.createElement("div");
    container.id = "chatbot-container";
    container.innerHTML = `
      <div id="chatbot-window">
        <div class="chat-header">
          <span style="font-weight:600;">✨ Karim Assistant</span>
          <div style="display:flex;gap:8px;align-items:center;">
            <button id="clear-chat" class="chat-clear-btn">Clear</button>
            <button id="close-chat" style="background:transparent;border:none;color:white;cursor:pointer;font-size:1rem;">✕</button>
          </div>
        </div>
        <div class="chat-messages" id="chat-msgs">
          <div class="msg bot">Hi! I'm <b>Karim AI</b>. I can manage your board!<br><br>
            <b>What I can do:</b><br>
            ✨ <b>Create</b> — "Add a task to fix the header"<br>
            📤 <b>Move</b> — "Move task X to Done"<br>
            🗑️ <b>Delete</b> — "Delete task Y"<br>
            📋 <b>List</b> — "Show all tasks"
          </div>
        </div>
        <div class="chat-input-area">
          <textarea class="chat-input" placeholder="Type a message..." rows="1" id="chat-input"></textarea>
          <button class="chat-send-btn" id="chat-send">▶</button>
        </div>
      </div>
      <div id="chatbot-bubble">💬</div>
    `;
    document.body.appendChild(container);
  }

  /** Binds all event listeners for the chatbot widget */
  setupListeners() {
    const bubble = document.getElementById("chatbot-bubble");
    const chatWindow = document.getElementById("chatbot-window");
    const closeBtn = document.getElementById("close-chat");
    const clearBtn = document.getElementById("clear-chat");
    const sendBtn = document.getElementById("chat-send");
    const input = document.getElementById("chat-input");

    bubble.addEventListener("click", () => {
      this.isOpen = !this.isOpen;
      chatWindow.classList.toggle("active", this.isOpen);
      if (this.isOpen) input.focus();
    });

    closeBtn.addEventListener("click", () => {
      this.isOpen = false;
      chatWindow.classList.remove("active");
    });

    clearBtn.addEventListener("click", () => this.clearChat());
    sendBtn.addEventListener("click", () => this.handleUserMessage());
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        this.handleUserMessage();
      }
    });
  }

  // ---- Chat Logic ----

  /** Clears the chat history and message UI */
  clearChat() {
    this.history = [{ role: "system", content: SYSTEM_PROMPT }];
    const msgs = document.getElementById("chat-msgs");
    msgs.innerHTML = `<div class="msg bot">Chat cleared. How can I help?</div>`;
  }

  /** Handles a user message: adds to UI, sends to AI */
  async handleUserMessage() {
    const input = document.getElementById("chat-input");
    const text = input.value.trim();
    if (!text) return;

    this.addMessageToUI(text, "user");
    input.value = "";

    this.history.push({ role: "user", content: text });

    try {
      this.setLoading(true);
      await this.getAIResponse();
    } catch (error) {
      console.error("Karim AI Error:", error);
      this.addMessageToUI(
        "Sorry, I had trouble connecting. Please try again.",
        "bot",
      );
    } finally {
      this.setLoading(false);
    }
  }

  /** Sends the conversation to OpenAI and processes the response */
  async getAIResponse() {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: this.history,
        tools: TOOLS,
        tool_choice: "auto",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI API Error:", data);
      throw new Error(data.error?.message || `API Error: ${response.status}`);
    }

    const message = data.choices[0].message;

    // Handle tool calls
    if (message.tool_calls) {
      for (const toolCall of message.tool_calls) {
        const result = this.handleToolCall(toolCall);
        this.history.push(message);
        this.history.push({
          role: "tool",
          tool_call_id: toolCall.id,
          name: toolCall.function.name,
          content: result,
        });
        return this.getAIResponse();
      }
    }

    // Regular text response
    if (message.content) {
      this.addMessageToUI(message.content, "bot");
      this.history.push({ role: "assistant", content: message.content });
    }
  }

  // ---- Tool Call Router ----

  /**
   * Routes a tool call to the appropriate handler
   * @param {Object} toolCall - The tool call from OpenAI
   * @returns {string} Result message
   */
  handleToolCall(toolCall) {
    const args = JSON.parse(toolCall.function.arguments);

    switch (toolCall.function.name) {
      case "create_task": {
        const ok = this.addTaskToBoard(args);
        return ok
          ? `✅ Task "${args.title}" added to ${args.status || "todo"}.`
          : `❌ Failed to add task. Board is not initialized.`;
      }
      case "delete_task": {
        const ok = this.deleteTaskFromBoard(args.title);
        return ok
          ? `✅ Task "${args.title}" deleted.`
          : `❌ Could not find task "${args.title}".`;
      }
      case "move_task": {
        const ok = this.moveTaskOnBoard(args.title, args.status);
        return ok
          ? `✅ Moved "${args.title}" to ${args.status}.`
          : `❌ Could not find task "${args.title}".`;
      }
      case "list_tasks": {
        return this.getTaskList();
      }
      default:
        return `❌ Unknown tool: ${toolCall.function.name}`;
    }
  }

  // ---- Board Operations ----

  /**
   * Creates a new task on the board
   * @param {Object} params - Task parameters
   * @returns {boolean} Success
   */
  addTaskToBoard({
    title,
    desc = "",
    priority = "medium",
    points = 10,
    status = "todo",
  }) {
    if (!window.board) return false;

    const task = {
      id: Date.now().toString(),
      title,
      desc,
      priority,
      assigneeId: null,
      points,
      status,
      createdAt: new Date().toISOString(),
      activityLog: [
        {
          type: "created",
          timestamp: new Date().toISOString(),
          by: "Karim AI",
        },
      ],
      subtasks: [],
      tags: ["AI-Generated"],
      dueDate: null,
      estimatedHours: null,
      timeLog: [],
    };

    window.board.tasks.push(task);
    window.board.save();
    window.board.render();
    window.board.showToast(`✨ AI added: ${title}`, "success");
    return true;
  }

  /**
   * Deletes a task by title (case-insensitive)
   * @param {string} title
   * @returns {boolean} Success
   */
  deleteTaskFromBoard(title) {
    if (!window.board) return false;
    const task = window.board.tasks.find(
      (t) => t.title.toLowerCase() === title.toLowerCase(),
    );
    if (!task) return false;
    window.board.deleteTask(task.id);
    return true;
  }

  /**
   * Moves a task to a new status/column (case-insensitive title match)
   * @param {string} title
   * @param {string} newStatus
   * @returns {boolean} Success
   */
  moveTaskOnBoard(title, newStatus) {
    if (!window.board) return false;
    const task = window.board.tasks.find(
      (t) => t.title.toLowerCase() === title.toLowerCase(),
    );
    if (!task) return false;

    task.status = newStatus;
    task.activityLog.push({
      type: "status_changed",
      timestamp: new Date().toISOString(),
      by: "Karim AI",
      newStatus,
    });

    window.board.save();
    window.board.render();
    window.board.showToast(`📤 AI moved: ${title}`, "info");
    return true;
  }

  /**
   * Returns a formatted summary of all tasks on the board
   * @returns {string} Task summary
   */
  getTaskList() {
    if (!window.board) return "Board is not initialized.";
    const tasks = window.board.tasks;
    if (tasks.length === 0) return "The board is empty — no tasks found.";

    const columns = { todo: [], progress: [], review: [], done: [] };
    tasks.forEach((t) => {
      if (columns[t.status]) columns[t.status].push(t.title);
    });

    const labels = {
      todo: "📝 To Do",
      progress: "⚡ In Progress",
      review: "👀 Review",
      done: "✅ Done",
    };

    let summary = `Board has ${tasks.length} task(s):\n`;
    for (const [key, items] of Object.entries(columns)) {
      if (items.length > 0) {
        summary += `\n${labels[key]} (${items.length}):\n`;
        items.forEach((t) => (summary += `  • ${t}\n`));
      }
    }
    return summary;
  }

  // ---- UI Helpers ----

  /**
   * Adds a message bubble to the chat UI
   * @param {string} text - Message content
   * @param {string} role - 'user' or 'bot'
   */
  addMessageToUI(text, role) {
    const msgs = document.getElementById("chat-msgs");
    const msgDiv = document.createElement("div");
    msgDiv.className = `msg ${role}`;

    if (role === "bot") {
      // Render bot messages as HTML (basic sanitization)
      msgDiv.innerHTML = text
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\n/g, "<br>")
        .replace(/\*\*(.*?)\*\*/g, "<b>$1</b>");
    } else {
      msgDiv.textContent = text;
    }

    msgs.appendChild(msgDiv);
    msgs.scrollTop = msgs.scrollHeight;
  }

  /**
   * Toggles the loading spinner on the send button
   * @param {boolean} isLoading
   */
  setLoading(isLoading) {
    const sendBtn = document.getElementById("chat-send");
    if (isLoading) {
      sendBtn.innerHTML = '<div class="spinner"></div>';
      sendBtn.disabled = true;
    } else {
      sendBtn.innerHTML = "▶";
      sendBtn.disabled = false;
    }
  }
}

// ---- Bootstrap ----
window.addEventListener("load", () => {
  setTimeout(() => {
    window.aiAssistant = new AIQuestAssistant();
  }, 500);
});
