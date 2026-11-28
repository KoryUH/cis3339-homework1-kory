const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = express();
app.use(cors());
app.use(express.json());

const studentSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    studentId: { type: String, required: true, trim: true, unique: true },
    phone: { type: String, required: true, trim: true },
    zip: { type: String, required: true, trim: true }
});

const courseSchema = new mongoose.Schema({
    courseId: { type: String, required: true, trim: true, unique: true },
    name: { type: String, required: true, trim: true }
});

const enrollmentSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true }
});

enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

const Student = mongoose.model('Student', studentSchema);
const Course = mongoose.model('Course', courseSchema);
const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
let databaseReady = false;
let reconnectTimer = null;

function requireDatabase(req, res, next) {
    if (databaseReady && mongoose.connection.readyState === 1) {
        next();
        return;
    }
    res.status(503).json({
        error: 'MongoDB is unavailable. Start MongoDB Community Edition and try again.'
    });
}

app.get('/api/health', (req, res) => {
    res.json({
        database: databaseReady ? 'connected' : 'disconnected',
        mongodbUri: mongoUri
    });
});

app.use('/api', requireDatabase);
app.use(['/find-student', '/add-student', '/delete-student'], requireDatabase);

function sendError(res, error) {
    console.error(error);
    if (error.code === 11000) {
        return res.status(409).json({ error: 'That record already exists.' });
    }
    if (error.name === 'ValidationError') {
        return res.status(400).json({ error: error.message });
    }
    if (error.name === 'CastError') {
        return res.status(400).json({ error: 'Invalid record ID.' });
    }
    return res.status(500).json({ error: 'An unexpected server error occurred.' });
}

// Original student endpoints are kept for compatibility.
app.post('/find-student', async (req, res) => {
    try {
        if (!req.body.name) {
            return res.status(400).json({ error: 'Student name is required' });
        }
        const student = await Student.findOne({
            name: { $regex: '^' + req.body.name + '$', $options: 'i' }
        });
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }
        res.json({
            name: student.name,
            id: student.studentId,
            phone: student.phone,
            zip: student.zip
        });
    } catch (error) {
        sendError(res, error);
    }
});

app.post('/add-student', async (req, res) => {
    try {
        const { name, id, phone, zip } = req.body;
        if (!name || !id || !phone || !zip) {
            return res.status(400).json({ error: 'All fields (name, id, phone, zip) are required' });
        }
        const student = await Student.create({
            name: name,
            studentId: id,
            phone: phone,
            zip: zip
        });
        res.status(201).json({
            message: 'Student added successfully',
            student: student
        });
    } catch (error) {
        sendError(res, error);
    }
});

app.post('/delete-student', async (req, res) => {
    try {
        if (!req.body.name) {
            return res.status(400).json({ error: 'Student name is required' });
        }
        const student = await Student.findOne({
            name: { $regex: '^' + req.body.name + '$', $options: 'i' }
        });
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }
        await Enrollment.deleteMany({ student: student._id });
        await Student.deleteOne({ _id: student._id });
        res.json({ message: 'Student deleted successfully', student: student });
    } catch (error) {
        sendError(res, error);
    }
});

// Student routes used by the Vue application.
app.get('/api/students', async (req, res) => {
    try {
        const students = await Student.find().sort({ name: 1 });
        res.json(students);
    } catch (error) {
        sendError(res, error);
    }
});

app.get('/api/students/search', async (req, res) => {
    try {
        const name = (req.query.name || '').trim();
        if (!name) {
            return res.status(400).json({ error: 'Student name is required.' });
        }
        const students = await Student.find({
            name: { $regex: name, $options: 'i' }
        }).sort({ name: 1 });
        res.json(students);
    } catch (error) {
        sendError(res, error);
    }
});

app.post('/api/students', async (req, res) => {
    try {
        const student = await Student.create({
            name: req.body.name,
            studentId: req.body.studentId,
            phone: req.body.phone,
            zip: req.body.zip
        });
        res.status(201).json(student);
    } catch (error) {
        sendError(res, error);
    }
});

app.delete('/api/students/:id', async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.status(404).json({ error: 'Student not found.' });
        }
        await Enrollment.deleteMany({ student: student._id });
        await Student.deleteOne({ _id: student._id });
        res.json({ message: 'Student deleted successfully.' });
    } catch (error) {
        sendError(res, error);
    }
});

// Course routes.
app.get('/api/courses', async (req, res) => {
    try {
        const courses = await Course.find().sort({ courseId: 1 });
        res.json(courses);
    } catch (error) {
        sendError(res, error);
    }
});

app.post('/api/courses', async (req, res) => {
    try {
        const course = await Course.create({
            courseId: req.body.courseId,
            name: req.body.name
        });
        res.status(201).json(course);
    } catch (error) {
        sendError(res, error);
    }
});

app.delete('/api/courses/:id', async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) {
            return res.status(404).json({ error: 'Course not found.' });
        }
        await Enrollment.deleteMany({ course: course._id });
        await Course.deleteOne({ _id: course._id });
        res.json({ message: 'Course deleted successfully.' });
    } catch (error) {
        sendError(res, error);
    }
});

// Enrollment routes.
app.get('/api/enrollments', async (req, res) => {
    try {
        if (!req.query.courseId) {
            return res.status(400).json({ error: 'Course ID is required.' });
        }
        const enrollments = await Enrollment.find({ course: req.query.courseId })
            .populate('student', 'name studentId phone zip');
        const students = [];
        for (let i = 0; i < enrollments.length; i++) {
            if (enrollments[i].student) {
                students.push(enrollments[i].student);
            }
        }
        res.json(students);
    } catch (error) {
        sendError(res, error);
    }
});

app.post('/api/enrollments', async (req, res) => {
    try {
        const student = await Student.findById(req.body.studentId);
        const course = await Course.findById(req.body.courseId);
        if (!student || !course) {
            return res.status(404).json({ error: 'Student or course not found.' });
        }
        const enrollment = await Enrollment.create({
            student: student._id,
            course: course._id
        });
        res.status(201).json(enrollment);
    } catch (error) {
        sendError(res, error);
    }
});

const frontendPath = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendPath));

app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

const PORT = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cis3339_homework1';

async function start() {
    app.listen(PORT, () => {
        console.log(`Application running at http://localhost:${PORT}`);
    });

    await connectToMongo();
}

async function connectToMongo() {
    try {
        await mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS: 3000
        });
        await Promise.all([
            Student.init(),
            Course.init(),
            Enrollment.init()
        ]);
        databaseReady = true;
        console.log('Connected to MongoDB.');
        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
    } catch (error) {
        databaseReady = false;
        console.error('MongoDB is not available:', error.message);
        console.error('The web server is running, but database operations will return an error until MongoDB starts.');
        reconnectTimer = setTimeout(connectToMongo, 5000);
    }
}

start();
