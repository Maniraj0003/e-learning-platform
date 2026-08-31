const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'edu-mentor-secret';
const db = new sqlite3.Database('./platform.db');

app.use(cors());
app.use(express.json());

const sanitizeUser = (user) => {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
};

const createToken = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
    expiresIn: '7d',
  });

const getUserByEmail = (email) =>
  new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });

const getUserById = (id) =>
  new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });

const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

const seedData = () => {
  const demoPassword = bcrypt.hashSync('password123', 10);

  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'student',
        avatar TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS courses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        level TEXT NOT NULL,
        description TEXT,
        price INTEGER DEFAULT 0,
        rating REAL DEFAULT 0,
        learners INTEGER DEFAULT 0,
        duration TEXT,
        thumbnail TEXT,
        instructor_id INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS lessons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        course_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        duration TEXT,
        type TEXT DEFAULT 'video',
        content TEXT,
        order_index INTEGER DEFAULT 0
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS enrollments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        course_id INTEGER NOT NULL,
        progress INTEGER DEFAULT 0,
        completed BOOLEAN DEFAULT 0,
        enrolled_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      INSERT OR IGNORE INTO users (id, name, email, password, role, avatar)
      VALUES
        (1, 'Aisha Admin', 'admin@edulearn.com', ?, 'admin', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80'),
        (2, 'Daniel Lee', 'instructor@edulearn.com', ?, 'instructor', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'),
        (3, 'Priya Sharma', 'student@edulearn.com', ?, 'student', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80')
    `, [demoPassword, demoPassword, demoPassword]);

    db.run(`
      INSERT OR IGNORE INTO courses (id, title, category, level, description, price, rating, learners, duration, thumbnail, instructor_id)
      VALUES
        (1, 'Full Stack Web Development', 'Development', 'Beginner', 'Learn frontend and backend fundamentals while building real-world web applications.', 49, 4.8, 12840, '12 weeks', 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80', 2),
        (2, 'UI/UX Design Essentials', 'Design', 'Intermediate', 'Create interfaces that are clean, modern, and conversion-focused with practical design systems.', 39, 4.7, 9540, '8 weeks', 'https://images.unsplash.com/photo-1522542550221-31fd19575a2d?auto=format&fit=crop&w=1200&q=80', 2),
        (3, 'Data Science Fundamentals', 'Data', 'Beginner', 'Understand statistics, data analysis, and machine learning concepts with hands-on projects.', 59, 4.9, 16420, '10 weeks', 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80', 2)
    `);

    db.run(`
      INSERT OR IGNORE INTO lessons (id, course_id, title, duration, type, content, order_index)
      VALUES
        (1, 1, 'Introduction to Web Development', '08:30', 'video', 'Overview of web development lifecycle and project setup.', 1),
        (2, 1, 'HTML, CSS, and Responsive Design', '15:40', 'video', 'Build clean layouts using modern CSS practices.', 2),
        (3, 1, 'Backend with Node.js', '21:25', 'video', 'Create APIs, handle routing, and manage data flows.', 3),
        (4, 2, 'Design Thinking Fundamentals', '11:14', 'video', 'Learn how to solve problems with user-centered design.', 1),
        (5, 2, 'Wireframes and User Flows', '18:00', 'video', 'Map the path from first click to final action.', 2),
        (6, 2, 'Color, Typography, and UI Systems', '14:35', 'video', 'Design cohesive experiences with reusable patterns.', 3),
        (7, 3, 'Statistics for Data Science', '16:00', 'video', 'Understand central tendency, variance, and distributions.', 1),
        (8, 3, 'Data Cleaning and Analysis', '19:45', 'video', 'Prepare data pipelines and clean real datasets.', 2),
        (9, 3, 'Machine Learning Basics', '22:10', 'video', 'Learn the building blocks for predictive modeling.', 3)
    `);

    db.run(`
      INSERT OR IGNORE INTO enrollments (id, user_id, course_id, progress, completed, enrolled_at)
      VALUES
        (1, 3, 1, 64, 0, '2025-06-01 09:15:00'),
        (2, 3, 2, 28, 0, '2025-06-12 11:30:00')
    `);
  });
};

seedData();

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'EduLearn Platform' });
});

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role = 'student' } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }

  try {
    const existingUser = await getUserByEmail(email.toLowerCase());
    if (existingUser) {
      return res.status(409).json({ message: 'This email is already registered.' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    db.run(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email.toLowerCase(), hashedPassword, role],
      function (err) {
        if (err) {
          return res.status(500).json({ message: 'Unable to create account.' });
        }

        const newUser = {
          id: this.lastID,
          name,
          email: email.toLowerCase(),
          role,
        };

        return res.status(201).json({
          token: createToken(newUser),
          user: sanitizeUser(newUser),
        });
      }
    );
  } catch (error) {
    return res.status(500).json({ message: 'Registration failed.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const user = await getUserByEmail(email.toLowerCase());

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const safeUser = sanitizeUser(user);
    res.json({ token: createToken(safeUser), user: safeUser });
  } catch (error) {
    return res.status(500).json({ message: 'Login failed.' });
  }
});

app.get('/api/me', requireAuth, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({ user: sanitizeUser(user) });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch profile.' });
  }
});

app.get('/api/courses', (req, res) => {
  db.all(
    `SELECT c.*, u.name as instructor_name, (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) as enrolled_count
     FROM courses c
     LEFT JOIN users u ON u.id = c.instructor_id
     ORDER BY c.id DESC`,
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ message: 'Failed to load courses.' });
      }

      return res.json({ courses: rows });
    }
  );
});

app.get('/api/courses/:id', (req, res) => {
  db.get(
    `SELECT c.*, u.name as instructor_name
     FROM courses c
     LEFT JOIN users u ON u.id = c.instructor_id
     WHERE c.id = ?`,
    [req.params.id],
    (err, course) => {
      if (err) {
        return res.status(500).json({ message: 'Unable to fetch course.' });
      }

      if (!course) {
        return res.status(404).json({ message: 'Course not found.' });
      }

      db.all(
        'SELECT * FROM lessons WHERE course_id = ? ORDER BY order_index ASC',
        [req.params.id],
        (lessonErr, lessons) => {
          if (lessonErr) {
            return res.status(500).json({ message: 'Unable to fetch lessons.' });
          }

          return res.json({ course: { ...course, lessons } });
        }
      );
    }
  );
});

app.post('/api/courses/:id/enroll', requireAuth, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  db.get(
    'SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?',
    [userId, id],
    (err, row) => {
      if (err) {
        return res.status(500).json({ message: 'Failed to enroll in course.' });
      }

      if (row) {
        return res.json({ message: 'You are already enrolled in this course.' });
      }

      db.run(
        'INSERT INTO enrollments (user_id, course_id, progress, completed) VALUES (?, ?, 0, 0)',
        [userId, id],
        function (insertErr) {
          if (insertErr) {
            return res.status(500).json({ message: 'Enrollment failed.' });
          }

          return res.status(201).json({ message: 'Enrollment successful.' });
        }
      );
    }
  );
});

app.get('/api/dashboard', requireAuth, async (req, res) => {
  const user = await getUserById(req.user.id);

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  if (user.role === 'student') {
    db.all(
      `SELECT c.*, e.progress, e.completed
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       WHERE e.user_id = ?
       ORDER BY e.enrolled_at DESC`,
      [user.id],
      (err, rows) => {
        if (err) {
          return res.status(500).json({ message: 'Failed to load student dashboard.' });
        }

        return res.json({
          role: 'student',
          stats: {
            enrolled: rows.length,
            completed: rows.filter((row) => row.completed).length,
            allProgress: rows.reduce((sum, row) => sum + row.progress, 0) / (rows.length || 1),
          },
          courses: rows,
          nextLesson: 'Responsive Design Systems',
          achievements: ['HTML Mastery', 'API Basics', 'UI Practice'],
        });
      }
    );
    return;
  }

  if (user.role === 'instructor') {
    db.all(
      'SELECT * FROM courses WHERE instructor_id = ? ORDER BY id DESC',
      [user.id],
      (err, rows) => {
        if (err) {
          return res.status(500).json({ message: 'Failed to load instructor dashboard.' });
        }

        return res.json({
          role: 'instructor',
          stats: {
            courses: rows.length,
            students: 1284,
            completion: 87,
          },
          courses: rows,
          recentUploads: ['Course launch', 'Assignment review', 'Live session'],
        });
      }
    );
    return;
  }

  db.all(
    'SELECT * FROM courses ORDER BY id DESC LIMIT 5',
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ message: 'Failed to load admin dashboard.' });
      }

      return res.json({
        role: 'admin',
        stats: {
          totalUsers: 3480,
          totalCourses: rows.length,
          activeLearners: 2140,
          monthlyRevenue: 28950,
        },
        courses: rows,
        recentActivity: ['3 new course approvals', '7 refund reviews', '12 student inquiries'],
      });
    }
  );
});

app.get('/api/admin/stats', requireAuth, async (req, res) => {
  const user = await getUserById(req.user.id);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required.' });
  }

  db.get(
    `SELECT
      (SELECT COUNT(*) FROM users) as totalUsers,
      (SELECT COUNT(*) FROM courses) as totalCourses,
      (SELECT COUNT(*) FROM enrollments) as totalEnrollments`,
    [],
    (err, stats) => {
      if (err) {
        return res.status(500).json({ message: 'Unable to compute analytics.' });
      }

      return res.json({
        totalUsers: stats.totalUsers,
        totalCourses: stats.totalCourses,
        totalEnrollments: stats.totalEnrollments,
        revenue: 28950,
        completionRate: 78,
      });
    }
  );
});

app.listen(PORT, () => {
  console.log(`EduLearn backend running on http://localhost:${PORT}`);
});
