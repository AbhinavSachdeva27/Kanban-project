const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const taskRoutes = require("./routes/taskRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/tasks", taskRoutes);

mongoose.connect("mongodb://127.0.0.1:27017/kanbanDB")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));

app.get("/", (req, res) => {
  res.send("Kanban Backend Running");
});

app.get("/add-task", async (req, res) => {

  const Task = require("./models/Task");

  const newTask = new Task({
    title: "Build Kanban UI",
    description: "Create draggable board",
    status: "To Do"
  });

  await newTask.save();

  res.send("Task Added Successfully");

});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});