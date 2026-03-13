# 🚀 TaskFlow – Advanced Drag & Drop Kanban Board

TaskFlow is a **modern full-stack Kanban task management system** built with **Vue 3, Node.js, Express, and MongoDB**.
It allows users to manage tasks visually using a **drag-and-drop workflow board** with advanced features like subtasks, activity logs, CSV export, dark mode, and real-time task status updates.

This project demonstrates **frontend-backend integration**, **REST API communication**, and **modern UI/UX design principles**.

---

# 📌 Project Overview

TaskFlow helps users organize work efficiently through a Kanban workflow consisting of:

* **To Do**
* **In Progress**
* **Done**

Users can:

* Create tasks dynamically
* Drag tasks across workflow stages
* Track subtasks and progress
* View activity logs
* Export task data
* Switch between dark and light themes

The application follows a **client-server architecture**, where the Vue frontend communicates with a Node.js backend using REST APIs.

---

# 🧱 Tech Stack

## Frontend

* Vue 3 (Composition API)
* Vue Draggable
* Axios
* CSS3 (custom design system)
* Canvas Confetti (UI effects)

## Backend

* Node.js
* Express.js

## Database

* MongoDB

---

# 🏗️ System Architecture

```
User Interface (Vue.js)
        │
        │ Axios HTTP Requests
        ▼
Node.js Express API Server
        │
        │ CRUD Operations
        ▼
MongoDB Database
```

### Workflow Example

1. User creates a task in the Vue UI
2. Vue sends a **POST request using Axios**
3. Express backend processes the request
4. MongoDB stores the task document
5. Backend returns the saved task
6. UI updates automatically

---

# ✨ Key Features

## 1️⃣ Interactive Kanban Board

The application contains three workflow columns:

* **To Do**
* **In Progress**
* **Done**

Tasks can be **dragged between columns** using drag-and-drop functionality.

---

## 2️⃣ Dynamic Task Creation

Users can create tasks using a modal form.

Each task contains:

* Title
* Description
* Priority
* Due Date
* Status
* Subtasks

---

## 3️⃣ Drag-and-Drop Synchronization

When a task is moved between columns:

* Vue detects the drag event
* Axios sends a **PATCH request**
* Express updates the database
* MongoDB stores the new task status

Example:

```javascript
await axios.patch(`/tasks/${task._id}`, { status: "Done" })
```

---

## 4️⃣ Subtask Management

Each task can include multiple subtasks.

Features include:

* Add subtask
* Mark subtask complete
* Track subtask completion progress

---

## 5️⃣ Task Priority Levels

Tasks are categorized into:

* 🔴 High Priority
* 🟡 Medium Priority
* 🟢 Low Priority

Priority helps users identify critical tasks quickly.

---

## 6️⃣ Activity Log System

The application records user actions such as:

* Task creation
* Task deletion
* Task movement between columns

This allows tracking project activity.

---

## 7️⃣ Dark Mode Support

Users can toggle between:

* **Light Mode**
* **Dark Mode**

The selected theme is saved in **localStorage**.

---

## 8️⃣ CSV Export

Users can export all tasks as a **CSV file** for reporting or data analysis.

---

## 9️⃣ Confetti Animation

When a task is moved to the **Done column**, a confetti animation appears to provide visual feedback.

---

## 🔟 Archive Completed Tasks

Users can remove all completed tasks from the **Done column** with a single action.

---

# 📂 Project Structure

```
kanban-project
│
├── backend
│   │
│   ├── models
│   │   └── Task.js
│   │
│   ├── routes
│   │   └── tasks.js
│   │
│   ├── server.js
│   └── package.json
│
├── frontend
│   │
│   ├── src
│   │   ├── App.vue
│   │   ├── main.js
│   │   └── assets
│   │
│   └── package.json
│
└── README.md
```

---

# ⚙️ Installation Guide

## 1️⃣ Clone the Repository

```bash
git clone https://github.com/yourusername/kanban-project.git
cd kanban-project
```

---

# 🚀 Running the Backend

Navigate to the backend folder:

```bash
cd backend
cd backend
```

Install dependencies:

```bash
npm install
```

Start the server:

```bash
node server.js
```

Backend will run on:

```
http://localhost:5000
```

---

# 🎨 Running the Frontend

Navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend will run on:

```
http://localhost:5173
```

---

# 🗄️ MongoDB Setup

Make sure MongoDB is running locally.

Default database connection:

```
mongodb://localhost:27017/taskflow
```

MongoDB stores task documents with the following fields:

```
title
description
status
priority
dueDate
subtasks
updatedAt
```

---

# 🔌 REST API Endpoints

## Get All Tasks

```
GET /tasks
```

Returns all tasks stored in the database.

---

## Create Task

```
POST /tasks
```

Creates a new task.

---

## Update Task Status

```
PATCH /tasks/:id
```

Updates task status when moved between columns.

---

## Delete Task

```
DELETE /tasks/:id
```

Deletes a task from the database.

---

# 🔄 Data Flow Explanation

Frontend communicates with backend using **Axios HTTP requests**.

Example when dragging a task:

```
User drags task
        │
Vue detects drag event
        │
Axios PATCH request
        │
Express API updates MongoDB
        │
Updated task returned
        │
Frontend UI updates
```

---

# 📊 Performance Considerations

* Vue reactive state management using `ref()` and `computed()`
* Efficient filtering and rendering
* Backend updates only when task status changes
* Skeleton loading improves user experience

---

# 🧠 Architectural Decisions

### Why Vue Composition API?

Composition API provides better logic organization and reusability compared to the Options API.

### Why MongoDB?

MongoDB allows flexible schema design, making it ideal for tasks with optional subtasks.

### Why REST APIs?

REST APIs provide a simple and scalable way to connect frontend and backend services.

---

# 🔮 Future Improvements

Potential future enhancements include:

* User authentication system
* Multi-user collaboration
* Real-time updates using WebSockets
* Task comments and attachments
* Notification system
* Mobile optimization

---


