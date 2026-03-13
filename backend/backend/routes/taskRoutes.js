const express = require("express")
const router = express.Router()
const Task = require("../models/Task")

// GET all tasks
router.get("/", async (req, res) => {

  const tasks = await Task.find()
  res.json(tasks)

})

// CREATE task
router.post("/", async (req, res) => {

  const task = new Task(req.body)
  await task.save()

  res.json(task)

})

// UPDATE task status
router.patch("/:id", async (req, res) => {

  const updatedTask = await Task.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true }
  )

  res.json(updatedTask)

})

// DELETE task
router.delete("/:id", async (req, res) => {

  const deletedTask = await Task.findByIdAndDelete(req.params.id)

  res.json(deletedTask)

})

module.exports = router