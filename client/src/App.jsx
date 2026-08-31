import { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router-dom';
import axios from 'axios';
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const api = axios.create({
  baseURL: '/api',
});

const categories = ['Development', 'Design', 'Data', 'Marketing'];

function App() {
  const [courses, setCourses] = useState([]);
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('edulearn-user');
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('edulearn-token') || '');

  const fetchCourses = async () => {
    try {
      const response = await api.get('/courses');
      setCourses(response.data.courses || []);
    } catch (error) {
      console.error('Failed to fetch courses:', error);
    }
  };

  const fetchCurrentUser = async () => {
    if (!token) return;

    try {
      const response = await api.get('/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const currentUser = response.data.user;
      setUser(currentUser);
      localStorage.setItem('edulearn-user', JSON.stringify(currentUser));
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    }
  };

  useEffect(() => {
    fetchCourses();
    fetchCurrentUser();
  }, [token]);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const nextToken = response.data.token;
      const nextUser = response.data.user;
      localStorage.setItem('edulearn-token', nextToken);
      localStorage.setItem('edulearn-user', JSON.stringify(nextUser));
      setToken(nextToken);
      setUser(nextUser);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed.',
      };
    }
  };

  const register = async (payload) => {
    try {
      const response = await api.post('/auth/register', payload);
      const nextToken = response.data.token;
      const nextUser = response.data.user;
      localStorage.setItem('edulearn-token', nextToken);
      localStorage.setItem('edulearn-user', JSON.stringify(nextUser));
      setToken(nextToken);
      setUser(nextUser);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed.',
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('edulearn-token');
    localStorage.removeItem('edulearn-user');
    setToken('');
    setUser(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<HomePage courses={courses} user={user} login={login} register={register} logout={logout} />}
        />
        <Route
          path="/dashboard"
          element={<DashboardPage user={user} token={token} logout={logout} />}
        />
        <Route path="/course/:courseId" element={<CourseDetailPage courses={courses} user={user} token={token} />} />
      </Routes>
    </BrowserRouter>
  );
}

function HomePage({ courses, user, login, register, logout }) {
  const [authMode, setAuthMode] = useState('login');
  const [errorMessage, setErrorMessage] = useState('');
  const [formData, setFormData] = useState({
    name: 'Priya Sharma',
    email: 'student@edulearn.com',
    password: 'password123',
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    const result = authMode === 'login'
      ? await login(formData.email, formData.password)
      : await register({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: 'student',
        });

    if (!result.success) {
      setErrorMessage(result.message);
    }
  };

  const featured = courses.slice(0, 3);

  return (
    <div className="page-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <div className="brand-mark">E</div>
          <div>
            <strong>EduLearn</strong>
            <small>Learning platform</small>
          </div>
        </div>

        <nav className="nav-links">
          <a href="#courses">Courses</a>
          <a href="#features">Features</a>
          <a href="#reviews">Reviews</a>
          <Link to="/dashboard">Dashboard</Link>
        </nav>

        {user ? (
          <div className="auth-actions">
            <span className="user-pill">Hi, {user.name}</span>
            <button className="secondary-btn" onClick={logout}>Log out</button>
          </div>
        ) : (
          <div className="auth-actions">
            <button className="secondary-btn" onClick={() => setAuthMode('login')}>Login</button>
            <button className="primary-btn" onClick={() => setAuthMode('register')}>Get started</button>
          </div>
        )}
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <span className="badge">Future-ready learning</span>
            <h1>Master skills with a modern learning experience.</h1>
            <p>
              Build career confidence with guided courses, project-based learning, and actionable progress tracking.
            </p>

            <div className="hero-actions">
              <a href="#courses" className="primary-btn">Browse courses</a>
              {user ? <Link to="/dashboard" className="secondary-btn">Open dashboard</Link> : null}
            </div>

            <div className="stats-row">
              <div>
                <strong>12k+</strong>
                <span>Active learners</span>
              </div>
              <div>
                <strong>96%</strong>
                <span>Completion rate</span>
              </div>
              <div>
                <strong>4.8/5</strong>
                <span>Course rating</span>
              </div>
            </div>
          </div>

          <div className="auth-card">
            <div className="auth-tabs">
              <button className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>
                Login
              </button>
              <button className={authMode === 'register' ? 'active' : ''} onClick={() => setAuthMode('register')}>
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {authMode === 'register' ? (
                <label>
                  Full name
                  <input type="text" name="name" value={formData.name} onChange={handleChange} />
                </label>
              ) : null}

              <label>
                Email
                <input type="email" name="email" value={formData.email} onChange={handleChange} />
              </label>

              <label>
                Password
                <input type="password" name="password" value={formData.password} onChange={handleChange} />
              </label>

              {errorMessage ? <p className="error-text">{errorMessage}</p> : null}

              <button type="submit" className="primary-btn auth-submit">
                {authMode === 'login' ? 'Login to your account' : 'Create free account'}
              </button>
            </form>

            <div className="demo-box">
              <small>Demo account</small>
              <p>admin@edulearn.com / password123</p>
            </div>
          </div>
        </section>

        <section className="category-strip" id="features">
          {categories.map((category) => (
            <div key={category} className="category-chip">{category}</div>
          ))}
        </section>

        <section className="section-block" id="courses">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Featured courses</span>
              <h2>Explore our most popular programs</h2>
            </div>
            <a href="#" className="text-link">View all courses</a>
          </div>

          <div className="course-grid">
            {featured.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </section>

        <section className="section-block feature-grid">
          <FeatureCard title="Project-based learning" description="Build real applications and portfolio-ready work." />
          <FeatureCard title="Expert mentorship" description="Learn from instructors with practical industry experience." />
          <FeatureCard title="Progress analytics" description="Track performance with measurable milestone insights." />
        </section>

        <section className="section-block reviewers" id="reviews">
          <div className="review-card">
            <p>“The course structure and mentor support made my transition into product design much easier.”</p>
            <strong>— Riya S., UX Designer</strong>
          </div>
          <div className="review-card">
            <p>“This feels like a real learning platform, not just static class content.”</p>
            <strong>— Arjun M., Full Stack Developer</strong>
          </div>
          <div className="review-card">
            <p>“The dashboard keeps me focused with weekly progress and practical outcomes.”</p>
            <strong>— Neha P., Analyst</strong>
          </div>
        </section>
      </main>
    </div>
  );
}

function CourseCard({ course }) {
  return (
    <Link to={`/course/${course.id}`} className="course-card">
      <div className="course-image" style={{ backgroundImage: `url(${course.thumbnail})` }} />
      <div className="course-content">
        <span className="course-tag">{course.category}</span>
        <h3>{course.title}</h3>
        <p>{course.description}</p>
        <div className="meta-row">
          <span>⭐ {course.rating}</span>
          <span>{course.duration}</span>
          <span>{course.learners?.toLocaleString()} learners</span>
        </div>
        <div className="price-row">
          <strong>${course.price}</strong>
          <span>Enroll now</span>
        </div>
      </div>
    </Link>
  );
}

function FeatureCard({ title, description }) {
  return (
    <div className="feature-card">
      <div className="icon-bubble">✓</div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

function DashboardPage({ user, token, logout }) {
  const [dashboard, setDashboard] = useState(null);

  useEffect(() => {
    const loadDashboard = async () => {
      if (!user || !token) return;

      try {
        const response = await api.get('/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setDashboard(response.data);
      } catch (error) {
        console.error('Dashboard fetch failed', error);
      }
    };

    loadDashboard();
  }, [user, token]);

  if (!user) {
    return (
      <div className="page-shell empty-state">
        <h2>Please login to access the dashboard.</h2>
        <Link className="primary-btn" to="/">Back to home</Link>
      </div>
    );
  }

  if (!dashboard) {
    return <div className="page-shell empty-state">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="brand-wrap">
          <div className="brand-mark">E</div>
          <div>
            <strong>EduLearn</strong>
            <small>Control center</small>
          </div>
        </div>

        <nav className="side-nav">
          <Link to="/">Overview</Link>
          <Link to="/dashboard">My courses</Link>
          <Link to="/dashboard">Assignments</Link>
          <Link to="/dashboard">Messages</Link>
          <Link to="/dashboard">Settings</Link>
        </nav>

        <button className="secondary-btn full-width" onClick={logout}>Logout</button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <span className="section-kicker">Dashboard</span>
            <h2>Welcome back, {user.name}</h2>
          </div>
          <div className="topbar-user">
            <span className="user-pill">{user.role}</span>
            <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80" alt="avatar" />
          </div>
        </header>

        {dashboard.role === 'student' ? <StudentDashboard data={dashboard} /> : null}
        {dashboard.role === 'instructor' ? <InstructorDashboard data={dashboard} /> : null}
        {dashboard.role === 'admin' ? <AdminDashboard data={dashboard} /> : null}
      </main>
    </div>
  );
}

function StudentDashboard({ data }) {
  const chartData = [
    { name: 'Week 1', progress: 24 },
    { name: 'Week 2', progress: 38 },
    { name: 'Week 3', progress: 55 },
    { name: 'Week 4', progress: 64 },
    { name: 'Week 5', progress: 78 },
  ];

  return (
    <>
      <section className="stats-grid">
        <StatCard label="Enrolled courses" value={data.stats.enrolled || 0} helper="Across current track" />
        <StatCard label="Completion" value={`${Math.round(data.stats.allProgress || 0)}%`} helper="Average progress" />
        <StatCard label="Completed" value={data.stats.completed || 0} helper="Courses finished" />
        <StatCard label="Next lesson" value={data.nextLesson} helper="Continue today" />
      </section>

      <section className="dashboard-panels">
        <div className="panel large-panel">
          <div className="panel-header">
            <h3>Learning progress</h3>
            <span>Updated this week</span>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="progress" fill="#5b5ce0" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>Achievements</h3>
            <span>Milestones</span>
          </div>
          <ul className="list-stack">
            {data.achievements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading small-gap">
          <div>
            <span className="section-kicker">My learning</span>
            <h3>Active courses</h3>
          </div>
        </div>

        <div className="course-grid dashboard-courses">
          {data.courses.map((course) => (
            <div key={course.id} className="mini-card">
              <div className="mini-thumb" style={{ backgroundImage: `url(${course.thumbnail})` }} />
              <div className="mini-copy">
                <h4>{course.title}</h4>
                <p>{course.progress}% complete</p>
                <div className="progress-bar">
                  <span style={{ width: `${course.progress}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function InstructorDashboard({ data }) {
  const chartData = [
    { name: 'Jan', students: 220 },
    { name: 'Feb', students: 340 },
    { name: 'Mar', students: 490 },
    { name: 'Apr', students: 560 },
    { name: 'May', students: 740 },
  ];

  return (
    <>
      <section className="stats-grid">
        <StatCard label="Courses" value={data.stats.courses} helper="Published" />
        <StatCard label="Students" value={data.stats.students.toLocaleString()} helper="Enrolled" />
        <StatCard label="Completion" value={`${data.stats.completion}%`} helper="Average completion" />
        <StatCard label="Uploads" value={data.recentUploads.length} helper="This month" />
      </section>

      <div className="dashboard-panels">
        <div className="panel large-panel">
          <div className="panel-header">
            <h3>Enrollment trend</h3>
            <span>Last 5 months</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="students" fill="#39b088" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>Recent activity</h3>
            <span>Today</span>
          </div>
          <ul className="list-stack">
            {data.recentUploads.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      </div>
    </>
  );
}

function AdminDashboard({ data }) {
  const chartData = [
    { name: 'Jan', revenue: 18000 },
    { name: 'Feb', revenue: 21000 },
    { name: 'Mar', revenue: 23500 },
    { name: 'Apr', revenue: 26800 },
    { name: 'May', revenue: 28950 },
  ];

  return (
    <>
      <section className="stats-grid">
        <StatCard label="Total users" value={data.stats.totalUsers.toLocaleString()} helper="Across roles" />
        <StatCard label="Courses" value={data.stats.totalCourses} helper="Published" />
        <StatCard label="Active learners" value={data.stats.activeLearners.toLocaleString()} helper="This month" />
        <StatCard label="Revenue" value={`$${data.stats.monthlyRevenue.toLocaleString()}`} helper="Monthly total" />
      </section>

      <div className="dashboard-panels">
        <div className="panel large-panel">
          <div className="panel-header">
            <h3>Revenue overview</h3>
            <span>Last 5 months</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="revenue" fill="#ff8b5e" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>Recent activity</h3>
            <span>Platform</span>
          </div>
          <ul className="list-stack">
            {data.recentActivity.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      </div>
    </>
  );
}

function StatCard({ label, value, helper }) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{helper}</small>
    </div>
  );
}

function CourseDetailPage({ courses, user, token }) {
  const { courseId } = useParams();
  const course = useMemo(
    () => courses.find((item) => String(item.id) === String(courseId)),
    [courses, courseId]
  );
  const [detail, setDetail] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!course) return;

    const fetchDetail = async () => {
      try {
        const response = await api.get(`/courses/${course.id}`);
        setDetail(response.data.course);
      } catch (error) {
        console.error('Failed to fetch detail', error);
      }
    };

    fetchDetail();
  }, [course]);

  const handleEnroll = async () => {
    if (!user) {
      setMessage('Please login to enroll in this course.');
      return;
    }

    try {
      const response = await api.post(`/courses/${course.id}/enroll`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessage(response.data.message || 'Enrollment successful');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Something went wrong');
    }
  };

  if (!course || !detail) {
    return <div className="page-shell empty-state">Loading course...</div>;
  }

  return (
    <div className="page-shell detail-shell">
      <header className="topbar detail-bar">
        <Link to="/" className="brand-wrap brand-link">
          <div className="brand-mark">E</div>
          <div>
            <strong>EduLearn</strong>
            <small>Course details</small>
          </div>
        </Link>
        <div className="auth-actions">
          <Link className="secondary-btn" to="/dashboard">Dashboard</Link>
          <Link className="primary-btn" to="/">Back home</Link>
        </div>
      </header>

      <main className="course-detail-card">
        <div className="detail-hero" style={{ backgroundImage: `url(${course.thumbnail})` }}>
          <div className="overlay-card">
            <span className="course-tag">{course.category}</span>
            <h1>{course.title}</h1>
            <p>{course.description}</p>
            <div className="meta-row detail-meta">
              <span>⭐ {course.rating}</span>
              <span>{course.learners?.toLocaleString()} learners</span>
              <span>{course.duration}</span>
            </div>
            <div className="detail-actions">
              <button className="primary-btn" onClick={handleEnroll}>Enroll now</button>
              <span className="detail-price">${course.price}</span>
            </div>
            {message ? <p className="success-text">{message}</p> : null}
          </div>
        </div>

        <section className="detail-body">
          <div className="detail-overview">
            <h3>What you’ll learn</h3>
            <ul>
              <li>Build a complete product from idea to implementation</li>
              <li>Apply practical design and development patterns</li>
              <li>Use real project workflows and evaluation checkpoints</li>
              <li>Track progress and build confidence through guided exercises</li>
            </ul>
          </div>

          <div className="detail-curriculum">
            <h3>Course curriculum</h3>
            <div className="lesson-list">
              {detail.lessons.map((lesson) => (
                <div key={lesson.id} className="lesson-item">
                  <div>
                    <strong>{lesson.title}</strong>
                    <small>{lesson.duration}</small>
                  </div>
                  <span>{lesson.type}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
