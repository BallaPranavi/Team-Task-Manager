const express = require("express");
const mongoose = require("mongoose");

const app = express();
app.use(express.json());

/* ================== MongoDB ================== */
mongoose.connect("mongodb+srv://pranavi123:pranavi123@cluster0.ieoxjgv.mongodb.net/test")
.then(() => console.log("MongoDB Connected Successfully"))
.catch((err) => console.log("Error connecting MongoDB:", err));


/* ================== SCHEMAS ================== */

// User
const userSchema = new mongoose.Schema({
    name: String,
    email: String,
    password: String,
    role: String
});
const User = mongoose.model("User", userSchema);


// Project
const projectSchema = new mongoose.Schema({
    name: String,
    description: String,
    createdBy: String,
    members: [String]
});
const Project = mongoose.model("Project", projectSchema);


// Task (UPDATED ⭐)
const taskSchema = new mongoose.Schema({
    title: String,
    description: String,
    projectId: String,
    assignedTo: String,
    status: {
        type: String,
        default: "pending"
    },
    dueDate: Date
});
const Task = mongoose.model("Task", taskSchema);


/* ================== AUTH ================== */

// Signup
app.post("/signup", async (req, res) => {
    const { name, email, password, role } = req.body;

    try {
        const user = new User({ name, email, password, role });
        await user.save();

        res.send("User created successfully");
    } catch (err) {
        res.send("Error creating user");
    }
});


// Login
app.post("/login", async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });

        if (!user) return res.send("User not found");
        if (user.password !== password) return res.send("Invalid password");

        res.send("Login successful");
    } catch (err) {
        res.send("Error during login");
    }
});


/* ================== PROJECT ================== */

// Admin only
app.post("/projects", async (req, res) => {
    const { name, description, createdBy, members } = req.body;

    try {
        const user = await User.findOne({ email: createdBy });

        if (!user) return res.send("User not found");
        if (user.role !== "admin") return res.send("Only admin can create projects");

        const project = new Project({
            name,
            description,
            createdBy,
            members
        });

        await project.save();

        res.send("Project created successfully");

    } catch (err) {
        res.send("Error creating project");
    }
});


/* ================== TASKS ================== */

// ⭐ ROLE-BASED TASK CREATION (UPDATED)
app.post("/tasks", async (req, res) => {
    const { title, description, projectId, assignedTo, dueDate, createdBy } = req.body;

    try {
        const user = await User.findOne({ email: createdBy });

        if (!user) {
            return res.send("User not found");
        }

        if (user.role !== "admin") {
            return res.send("Only admin can create tasks");
        }

        const task = new Task({
            title,
            description,
            projectId,
            assignedTo,
            dueDate
        });

        await task.save();

        res.send("Task created successfully");

    } catch (err) {
        res.send("Error creating task");
    }
});


// Update Task
app.put("/tasks/:id", async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    try {
        await Task.findByIdAndUpdate(id, { status });
        res.send("Task updated successfully");
    } catch (err) {
        res.send("Error updating task");
    }
});


// Get tasks by user
app.get("/tasks/:email", async (req, res) => {
    const { email } = req.params;

    try {
        const tasks = await Task.find({ assignedTo: email });
        res.json(tasks);
    } catch (err) {
        res.send("Error fetching tasks");
    }
});


// ⭐ Overdue tasks
app.get("/tasks/overdue", async (req, res) => {
    try {
        const today = new Date();

        const overdueTasks = await Task.find({
            dueDate: { $lt: today },
            status: "pending"
        });

        res.json(overdueTasks);

    } catch (err) {
        res.send("Error fetching overdue tasks");
    }
});


/* ================== DASHBOARD ================== */

app.get("/dashboard", async (req, res) => {
    try {
        const totalTasks = await Task.countDocuments();
        const completedTasks = await Task.countDocuments({ status: "completed" });
        const pendingTasks = await Task.countDocuments({ status: "pending" });

        res.json({
            totalTasks,
            completedTasks,
            pendingTasks
        });

    } catch (err) {
        res.send("Error fetching dashboard");
    }
});


/* ================== SERVER ================== */

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});