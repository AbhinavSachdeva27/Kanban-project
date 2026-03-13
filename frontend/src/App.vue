<script setup>
import { ref, computed, onMounted, watch } from "vue"
import draggable from "vuedraggable"
import axios from "axios"
import confetti from "canvas-confetti"

const API = "http://localhost:5000/tasks"

// --- STATE MANAGEMENT ---
const todo = ref([])
const inProgress = ref([])
const done = ref([])
const isLoading = ref(true) 
const activityLog = ref(JSON.parse(localStorage.getItem('task_logs')) || [])

const showModal = ref(false)
const darkMode = ref(localStorage.getItem('theme') === 'dark')
const toast = ref({ message: "", type: "" })
const search = ref("")
const sortType = ref("Priority")

const newTask = ref({ title: "", desc: "", priority: "Medium", dueDate: "" })
const quickInputs = ref({ "To Do": "", "In Progress": "", "Done": "" })

// --- COMPUTED LOGIC ---
const filteredBoard = computed(() => {
  const filter = (list) => {
    let filtered = list.filter(t => 
      t.title.toLowerCase().includes(search.value.toLowerCase()) ||
      t.description?.toLowerCase().includes(search.value.toLowerCase())
    )
    if (sortType.value === "Priority") {
      const order = { High: 1, Medium: 2, Low: 3 }
      return [...filtered].sort((a, b) => order[a.priority] - order[b.priority])
    }
    return [...filtered].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
  }
  return { todo: filter(todo.value), inProgress: filter(inProgress.value), done: filter(done.value) }
})

const completion = computed(() => {
  const total = todo.value.length + inProgress.value.length + done.value.length
  return total === 0 ? 0 : Math.round((done.value.length / total) * 100)
})

// --- CORE FUNCTIONS ---
async function loadTasks() {
  isLoading.value = true
  try {
    const res = await axios.get(API)
    todo.value = res.data.filter(t => t.status === "To Do")
    inProgress.value = res.data.filter(t => t.status === "In Progress")
    done.value = res.data.filter(t => t.status === "Done")
  } catch (e) { 
    showToast("Server Connection Failed", "error") 
  } finally {
    setTimeout(() => isLoading.value = false, 600)
  }
}

async function createTask() {
  if (!newTask.value.title.trim()) return
  const payload = {
    title: newTask.value.title,
    description: newTask.value.desc,
    status: "To Do",
    priority: newTask.value.priority,
    dueDate: newTask.value.dueDate,
    subtasks: [],
    updatedAt: new Date()
  }
  try {
    const res = await axios.post(API, payload)
    todo.value.push(res.data)
    logActivity(`Created: ${payload.title}`)
    showModal.value = false
    newTask.value = { title: "", desc: "", priority: "Medium", dueDate: "" }
    showToast("Task created")
  } catch (e) {
    showToast("Error saving task", "error")
  }
}

async function quickAdd(status) {
  const val = quickInputs.value[status]
  if (!val.trim()) return
  try {
    const res = await axios.post(API, { title: val, status, priority: "Medium" })
    if (status === "To Do") todo.value.push(res.data)
    else if (status === "In Progress") inProgress.value.push(res.data)
    else done.value.push(res.data)
    quickInputs.value[status] = ""
    logActivity(`Quick-added to ${status}`)
  } catch (e) { showToast("Add failed", "error") }
}

async function toggleSubtask(task, index) {
  task.subtasks[index].completed = !task.subtasks[index].completed
  await axios.patch(`${API}/${task._id}`, { subtasks: task.subtasks }) 
}

async function addSubtask(task) {
  const text = prompt("Enter sub-task:")
  if (!text) return
  if (!task.subtasks) task.subtasks = []
  task.subtasks.push({ text, completed: false })
  await axios.patch(`${API}/${task._id}`, { subtasks: task.subtasks }) 
}

async function bulkArchiveDone() {
  if (!confirm(`Archive all ${done.value.length} completed tasks?`)) return
  try {
    for (const task of done.value) {
      await axios.delete(`${API}/${task._id}`)
    }
    done.value = []
    logActivity("Archived all completed tasks")
    showToast("Column cleared")
  } catch (e) { showToast("Archive failed", "error") }
}

async function removeTask(task) {
  if(!confirm("Delete this task?")) return
  try {
    await axios.delete(`${API}/${task._id}`)
    todo.value = todo.value.filter(t => t._id !== task._id)
    inProgress.value = inProgress.value.filter(t => t._id !== task._id)
    done.value = done.value.filter(t => t._id !== task._id)
    logActivity(`Deleted: ${task.title}`)
    showToast("Task removed", "error")
  } catch (e) { showToast("Delete failed", "error") }
}

async function dragUpdate(evt, status) {
  if (evt.added) {
    const task = evt.added.element
    try {
      await axios.patch(`${API}/${task._id}`, { status, updatedAt: new Date() }) 
      logActivity(`Moved ${task.title} to ${status}`)
      if (status === "Done") confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } })
    } catch (e) {
      showToast("Sync Error", "error")
      loadTasks()
    }
  }
}

async function exportCSV() {
  const all = [...todo.value, ...inProgress.value, ...done.value]
  let csv = "Title,Status,Priority,Due Date\n"
  all.forEach(t => csv += `"${t.title}","${t.status}","${t.priority}","${t.dueDate}"\n`)
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `tasks_${new Date().toLocaleDateString()}.csv`
  a.click()
}

function logActivity(msg) {
  activityLog.value.unshift(`${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}: ${msg}`)
  if (activityLog.value.length > 8) activityLog.value.pop()
  localStorage.setItem('task_logs', JSON.stringify(activityLog.value))
}

function showToast(msg, type = "success") {
  toast.value = { message: msg, type }
  setTimeout(() => toast.value = { message: "", type: "" }, 3000)
}

function getTaskAge(date) {
  if(!date) return null
  const diff = Math.floor((new Date() - new Date(date)) / (1000 * 60 * 60))
  return diff > 24 ? `${Math.floor(diff/24)}d stale` : null
}

watch(darkMode, (val) => {
  localStorage.setItem('theme', val ? 'dark' : 'light')
})

onMounted(loadTasks)
</script>

<template>
  <div :class="['app-layout', darkMode ? 'dark-theme' : '']">
    
    <Transition name="toast">
      <div v-if="toast.message" :class="['toast-box', toast.type]">
        {{ toast.message }}
      </div>
    </Transition>

    <aside class="sidebar">
      <div class="brand">
        <div class="brand-logo">TF</div>
        <div class="brand-info">
          <h2>TaskFlow</h2>
          <span class="version">V2.0 PRO</span>
        </div>
      </div>
      
      <nav class="nav">
        <li class="nav-item active">📋 Board View</li>
        <li @click="exportCSV" class="nav-item clickable">📥 Export Assets</li>
        <li @click="darkMode = !darkMode" class="nav-item clickable">
          {{ darkMode ? '☀️ Light' : '🌙 Dark' }} Mode
        </li>
      </nav>

      <div class="activity-feed">
        <h4>System Logs</h4>
        <div class="log-scroll">
          <div v-for="log in activityLog" :key="log" class="log-entry">
            <span class="dot"></span> {{ log }}
          </div>
        </div>
      </div>
    </aside>

    <main class="content">
      <header class="top-bar">
        <div class="greeting">
          <span class="breadcrumb">Workspace / Engineering</span>
          <h1>Task Flow</h1>
          <div class="progress-section">
            <div class="progress-labels">
              <span>Overall Progress</span>
              <span class="pct">{{ completion }}%</span>
            </div>
            <div class="progress-rail">
              <div class="progress-bar" :style="{ width: completion + '%' }"></div>
            </div>
          </div>
        </div>

        <div class="header-actions">
          <div class="search-container">
            <span class="search-icon">🔍</span>
            <input v-model="search" placeholder="Search title or ID..." class="search-input">
          </div>
          <button class="btn-create" @click="showModal = true">＋ New Task</button>
        </div>
      </header>
<div class="kanban-grid">
  <div v-for="col in ['To Do', 'In Progress', 'Done']" :key="col" class="column">
    <div class="col-header-wrap">
      <div class="col-title">
        <span class="indicator" :class="col.replace(' ', '-').toLowerCase()"></span>
        <h3>{{ col }}</h3>
        <span class="count">{{ col === 'To Do' ? filteredBoard.todo.length : col === 'In Progress' ? filteredBoard.inProgress.length : filteredBoard.done.length }}</span>
      </div>
      <button v-if="col === 'Done' && done.length > 0" class="btn-archive" @click="bulkArchiveDone">Archive All</button>
    </div>

    <div class="quick-add-container">
      <input v-model="quickInputs[col]" @keyup.enter="quickAdd(col)" placeholder="Quick task..." class="input-quick">
    </div>

    <div v-if="isLoading" class="skeleton-list">
      <div v-for="i in 3" :key="i" class="skeleton-card"></div>
    </div>

    <draggable 
      v-else
      :list="col === 'To Do' ? filteredBoard.todo : col === 'In Progress' ? filteredBoard.inProgress : filteredBoard.done" 
      group="tasks" 
      item-key="_id" 
      class="drag-area"
          >
            <template #item="{ element }">
              <div class="task-card" :class="element.priority">
                <div class="card-header-meta">
                  <span :class="['priority-pill', element.priority]">{{ element.priority }}</span>
                  <span v-if="getTaskAge(element.updatedAt)" class="age-label">{{ getTaskAge(element.updatedAt) }}</span>
                </div>
                <h4>{{ element.title }}</h4>
                <p class="description">{{ element.description || 'No description provided.' }}</p>

                <div v-if="element.subtasks?.length" class="subtask-box">
                  <div class="sub-progress">
                    <div class="sub-bar" :style="{ width: (element.subtasks.filter(s => s.completed).length / element.subtasks.length * 100) + '%' }"></div>
                  </div>
                  <div v-for="(sub, i) in element.subtasks" :key="i" class="sub-row">
                    <label class="custom-checkbox">
                      <input type="checkbox" :checked="sub.completed" @change="toggleSubtask(element, i)">
                      <span class="checkmark"></span>
                    </label>
                    <span :class="{ 'is-done': sub.completed }" class="sub-text">{{ sub.text }}</span>
                  </div>
                </div>

                <div class="card-footer">
                  <div class="footer-left">
                    <button class="btn-sub" @click="addSubtask(element)">＋ Subtask</button>
                  </div>
                  <div class="footer-right">
                    <button class="btn-del" @click="removeTask(element)" title="Remove Task">
                      <span class="icon-bold">🗑️</span>
                    </button>
                  </div>
                </div>
              </div>
            </template>
          </draggable>
        </div>
      </div>
    </main>

    <Transition name="modal">
      <div v-if="showModal" class="modal-dim" @click.self="showModal = false">
        <div class="modal-panel">
          <header class="modal-header">
            <h2>Compose Task</h2>
            <button class="close-modal" @click="showModal = false">✕</button>
          </header>
          <div class="form-body">
            <div class="form-group">
              <label>Task Summary</label>
              <input v-model="newTask.title" placeholder="What needs to be done?">
            </div>
            <div class="form-group">
              <label>Detailed Context</label>
              <textarea v-model="newTask.desc" placeholder="Describe requirements..."></textarea>
            </div>
            <div class="form-row-grid">
              <div class="form-group">
                <label>Priority Level</label>
                <select v-model="newTask.priority">
                  <option>High</option><option>Medium</option><option>Low</option>
                </select>
              </div>
              <div class="form-group">
                <label>Target Date</label>
                <input type="date" v-model="newTask.dueDate">
              </div>
            </div>
          </div>
          <footer class="modal-footer">
            <button @click="showModal = false" class="btn-cancel">Discard</button>
            <button @click="createTask" class="btn-save">Publish Task</button>
          </footer>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style>
/* CSS Reset & Variables */
:root {
  --bg: #f8fafc;
  --side: #ffffff;
  --card: #ffffff;
  --text: #0f172a;
  --muted: #64748b;
  --primary: #4f46e5;
  --primary-light: #eef2ff;
  --border: #e2e8f0;
  --col-bg: #f1f5f9;
}

.dark-theme {
  --bg: #020617;
  --side: #0f172a;
  --card: #1e293b;
  --text: #f8fafc; /* This is the light text color */
  --muted: #94a3b8;
  --border: #334155;
  --col-bg: #0f172a;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Inter', system-ui, sans-serif; background: var(--bg); color: var(--text); -webkit-font-smoothing: antialiased; }

.app-layout { display: flex; height: 100vh; overflow: hidden; }
/* Fix for disappearing text in Dark Mode */
.app-layout { 
  display: flex; 
  height: 100vh; 
  overflow: hidden; 
  color: var(--text); /* Forces root text color */
}

/* Specific overrides for Dark Mode visibility */
.dark-theme .brand h2,
.dark-theme .nav-item,
.dark-theme .greeting h1,
.dark-theme .col-title h3,
.dark-theme .task-card h4,
.dark-theme .modal-panel h2 {
  color: var(--text) !important;
}

/* Sidebar fix */
.dark-theme .sidebar {
  color: var(--text);
  border-right: 1px solid var(--border);
}

/* Nav Item fix */
.dark-theme .nav-item {
  color: var(--text);
}
/* SIDEBAR */
.sidebar { width: 280px; background: var(--side); border-right: 1px solid var(--border); padding: 2.5rem 1.5rem; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 10px; margin-bottom: 3rem; padding-left: 0.5rem; }
.brand-logo { background: var(--primary); color: white; width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.2rem; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3); }
.brand-info h2 { font-size: 1.2rem; font-weight: 700; letter-spacing: -0.02em; }
.version { font-size: 10px; font-weight: 700; color: var(--primary); background: var(--primary-light); padding: 2px 6px; border-radius: 4px; }

.nav { list-style: none; flex: 1; }
.nav-item { padding: 12px 16px; border-radius: 10px; margin-bottom: 8px; font-weight: 600; font-size: 0.95rem; color: var(--muted); display: flex; align-items: center; gap: 12px; transition: 0.2s; }
.nav-item.active { background: var(--primary-light); color: var(--primary); }
.nav-item.clickable { cursor: pointer; }
.nav-item.clickable:hover { color: var(--primary); background: var(--primary-light); }

.activity-feed { border-top: 1px solid var(--border); padding-top: 2rem; }
.activity-feed h4 { font-size: 11px; text-transform: uppercase; color: var(--muted); letter-spacing: 0.05em; margin-bottom: 1rem; }
.log-scroll { font-size: 11px; max-height: 150px; overflow-y: auto; color: var(--muted); }
.log-entry { padding: 8px 0; border-bottom: 1px solid var(--border); display: flex; align-items: flex-start; gap: 8px; }
.dot { min-width: 6px; height: 6px; background: var(--primary); border-radius: 50%; margin-top: 4px; }

/* MAIN CONTENT */
.content { flex: 1; padding: 3rem; overflow-y: auto; }
.top-bar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 3rem; }
.breadcrumb { font-size: 12px; color: var(--muted); font-weight: 600; margin-bottom: 8px; display: block; }
.greeting h1 { font-size: 2.2rem; font-weight: 800; letter-spacing: -0.03em; margin-bottom: 1.5rem; }

.progress-section { width: 300px; }
.progress-labels { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; margin-bottom: 8px; color: var(--muted); }
.pct { color: var(--primary); }
.progress-rail { width: 100%; height: 8px; background: var(--border); border-radius: 20px; overflow: hidden; }
.progress-bar { height: 100%; background: var(--primary); transition: 1s cubic-bezier(0.4, 0, 0.2, 1); }

.header-actions { display: flex; gap: 1rem; align-items: center; }
.search-container { position: relative; }
.search-icon { position: absolute; left: 14px; top: 12px; font-size: 14px; opacity: 0.5; }
.search-input { padding: 12px 16px 12px 42px; border-radius: 12px; border: 1px solid var(--border); background: var(--card); color: var(--text); width: 280px; font-weight: 500; transition: 0.2s; }
.btn-create { background: var(--primary); color: white; border: none; padding: 12px 24px; border-radius: 12px; cursor: pointer; font-weight: 700; transition: 0.2s; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.2); }

/* KANBAN GRID */
.kanban-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; height: calc(100vh - 350px); }
.column { background: var(--col-bg); border-radius: 20px; padding: 1.5rem; display: flex; flex-direction: column; }
.col-header-wrap { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
.btn-archive { background: none; border: none; font-size: 10px; font-weight: 800; color: var(--primary); cursor: pointer; text-transform: uppercase; }

.col-title { display: flex; align-items: center; gap: 10px; }
.col-title h3 { font-size: 1rem; font-weight: 700; color: var(--text); }
.indicator { width: 8px; height: 8px; border-radius: 50%; }
.to-do { background: #94a3b8; }
.in-progress { background: #f59e0b; }
.done { background: #10b981; }
.count { background: var(--card); border: 1px solid var(--border); padding: 2px 10px; border-radius: 20px; font-size: 11px; font-weight: 800; color: var(--muted); }

.quick-add-container { margin-bottom: 1.5rem; }
.input-quick { width: 100%; padding: 12px; border: 1.5px dashed var(--border); border-radius: 12px; background: transparent; color: var(--text); font-weight: 600; transition: 0.2s; }
.input-quick:focus { border-style: solid; border-color: var(--primary); background: var(--card); outline: none; }

/* CARDS */
.drag-area { flex: 1; overflow-y: auto; padding-right: 4px; }
.task-card { background: var(--card); border: 1px solid var(--border); padding: 1.5rem; border-radius: 16px; margin-bottom: 1.2rem; cursor: grab; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); transition: 0.2s; }
.task-card:hover { transform: translateY(-4px); border-color: var(--primary); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); }

.card-header-meta { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.priority-pill { font-size: 9px; font-weight: 800; padding: 4px 10px; border-radius: 20px; text-transform: uppercase; color: white; }
.High { background: #ef4444; } .Medium { background: #f59e0b; } .Low { background: #10b981; }
.age-label { font-size: 10px; color: #ef4444; font-weight: 800; }

.task-card h4 { font-size: 1.05rem; font-weight: 700; margin-bottom: 8px; line-height: 1.3; }
.description { font-size: 13px; color: var(--muted); margin-bottom: 1.2rem; line-height: 1.5; }

/* Subtask UI */
.subtask-box { background: var(--col-bg); border-radius: 12px; padding: 12px; margin-bottom: 1rem; border: 1px solid var(--border); }
.sub-progress { width: 100%; height: 4px; background: var(--border); border-radius: 10px; margin-bottom: 10px; overflow: hidden; }
.sub-bar { height: 100%; background: var(--primary); transition: 0.4s; }
.sub-row { font-size: 11px; display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.sub-text { font-weight: 600; color: var(--text); }
.is-done { text-decoration: line-through; opacity: 0.4; }

/* Custom Checkbox */
.custom-checkbox { position: relative; width: 16px; height: 16px; cursor: pointer; }
.custom-checkbox input { opacity: 0; width: 0; height: 0; }
.checkmark { position: absolute; top: 0; left: 0; height: 16px; width: 16px; background-color: var(--border); border-radius: 4px; }
.custom-checkbox input:checked ~ .checkmark { background-color: var(--primary); }
.checkmark:after { content: ""; position: absolute; display: none; left: 5px; top: 2px; width: 3px; height: 7px; border: solid white; border-width: 0 2px 2px 0; transform: rotate(45deg); }
.custom-checkbox input:checked ~ .checkmark:after { display: block; }

.card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 1rem; border-top: 1px solid var(--border); }
.btn-sub { background: none; border: none; color: var(--primary); font-size: 11px; font-weight: 800; cursor: pointer; }

/* PROFESSIONAL BOLD DELETE ICON */
.btn-del {
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.icon-bold {
  font-size: 20px;
  /* Senior Developer Trick: Layered drop-shadow makes emojis appear "Bolder" and sharper */
  filter: 
    drop-shadow(0.5px 0 0 #ef4444) 
    drop-shadow(-0.5px 0 0 #ef4444) 
    sepia(100%) 
    hue-rotate(330deg) 
    saturate(800%) 
    brightness(0.9);
  opacity: 0.7;
}

.btn-del:hover {
  background-color: rgba(239, 68, 68, 0.12); /* Subtle red highlight */
  transform: scale(1.15);
}

.btn-del:hover .icon-bold {
  opacity: 1;
  filter: 
    drop-shadow(0 0 8px rgba(239, 68, 68, 0.4))
    sepia(100%) 
    hue-rotate(330deg) 
    saturate(1000%);
}

.btn-del:active {
  transform: scale(0.95);
}

/* SKELETONS */
.skeleton-card { height: 120px; background: var(--border); border-radius: 16px; margin-bottom: 1.2rem; position: relative; overflow: hidden; opacity: 0.5; }
.skeleton-card::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent); animation: shimmer 1.5s infinite; }
@keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }

/* MODAL */
.modal-dim { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.modal-panel { background: var(--side); padding: 3rem; border-radius: 24px; width: 550px; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); }
.modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
.modal-header h2 { font-size: 1.5rem; font-weight: 800; letter-spacing: -0.02em; }
.close-modal { background: var(--col-bg); border: none; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-weight: 800; color: var(--muted); }

.form-group { margin-bottom: 1.5rem; }
.form-group label { display: block; font-size: 12px; font-weight: 800; margin-bottom: 8px; color: var(--muted); text-transform: uppercase; }
.form-group input, .form-group textarea, .form-group select { width: 100%; padding: 14px; border-radius: 12px; border: 1.5px solid var(--border); background: var(--bg); color: var(--text); font-weight: 600; }
.form-row-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }

.modal-footer { display: flex; gap: 1rem; margin-top: 1rem; }
.btn-save { flex: 2; background: var(--primary); color: white; border: none; padding: 16px; border-radius: 14px; font-weight: 800; cursor: pointer; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3); }
.btn-cancel { flex: 1; background: var(--col-bg); color: var(--muted); border: none; padding: 16px; border-radius: 14px; font-weight: 800; cursor: pointer; }

/* TOAST */
.toast-box { position: fixed; top: 32px; right: 32px; padding: 16px 32px; border-radius: 14px; background: #1e293b; color: white; z-index: 2000; font-weight: 700; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); border-left: 4px solid var(--primary); }
.error { border-left-color: #ef4444; }

/* Transitions */
.toast-enter-active, .toast-leave-active { transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
.toast-enter-from { transform: translateX(100px); opacity: 0; }
.toast-leave-to { opacity: 0; transform: scale(0.9); }

.modal-enter-active, .modal-leave-active { transition: all 0.3s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; transform: translateY(20px); }
</style>