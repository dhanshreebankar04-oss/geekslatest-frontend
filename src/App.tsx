import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import axios from 'axios';
import {
  Upload, Briefcase, FileText, CheckCircle,
  MapPin, Building2, X, Trash2, PlusCircle, UserCheck, ShieldCheck,
  Search, Bookmark, LogIn, LogOut, Zap, Shield, TrendingUp,
  LayoutDashboard, PanelLeftClose, PanelLeftOpen, Menu, Sparkles,
  GraduationCap, Calendar, Landmark, Laptop, BookOpen, Info
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const LOCATION_FILTERS = ['All', 'Indore', 'Remote', 'Bengaluru', 'Pune'];
const CATEGORY_FILTERS = ['All', 'IT Jobs', 'Govt Jobs', 'Bank Jobs', 'Internships'];
const BATCH_FILTERS = ['All', '2024', '2025', '2026', '2027'];
const DEGREE_FILTERS = ['All', 'B.Tech/BE', 'BCA/MCA', 'B.Sc/B.Com', 'Any Degree'];

interface JobMatch {
  id: number;
  company: string;
  role: string;
  location: string;
  category?: string;
  batch?: string;
  degree?: string;
  match_score?: number;
}

interface AnalysisResult {
  score: number;
  extracted_skills: string[];
  suggestions: string[];
}

interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'candidate' | 'recruiter';
}

type CandidateSection = 'overview' | 'jobs' | 'analyzer' | 'saved' | 'interview' | 'about';
type RecruiterSection = 'manage' | 'post';

const DUMMY_JOBS: JobMatch[] = [
  { id: 101, company: 'Infosys', role: 'Python Backend Developer', location: 'Indore', category: 'IT Jobs', batch: '2025', degree: 'B.Tech/BE', match_score: 92 },
  { id: 102, company: 'GammaEdge Technologies', role: 'Python AI Fresher', location: 'Indore', category: 'IT Jobs', batch: '2026', degree: 'B.Tech/BE', match_score: 88 },
  { id: 103, company: 'TCS Digital', role: 'FastAPI & PostgreSQL Engineer', location: 'Remote', category: 'IT Jobs', batch: '2025', degree: 'BCA/MCA', match_score: 84 },
  { id: 104, company: 'Impetus Technologies', role: 'Generative AI Intern', location: 'Indore', category: 'Internships', batch: '2027', degree: 'B.Tech/BE', match_score: 81 },
  { id: 105, company: 'Zoho', role: 'Full Stack Developer (React + Python)', location: 'Remote', category: 'IT Jobs', batch: '2024', degree: 'Any Degree', match_score: 79 },
  { id: 106, company: 'Yash Technologies', role: 'Junior Software Engineer', location: 'Indore', category: 'IT Jobs', batch: '2026', degree: 'B.Tech/BE', match_score: 76 },
  { id: 107, company: 'Persistent Systems', role: 'AI/ML Engineer (Python)', location: 'Pune', category: 'IT Jobs', batch: '2025', degree: 'B.Tech/BE', match_score: 90 },
  { id: 108, company: 'Accenture', role: 'Associate Software Engineer', location: 'Bengaluru', category: 'IT Jobs', batch: '2026', degree: 'BCA/MCA', match_score: 86 },
  { id: 109, company: 'Wipro', role: 'Python Automation Intern', location: 'Remote', category: 'Internships', batch: '2027', degree: 'B.Tech/BE', match_score: 83 },
  { id: 110, company: 'State Bank of India (SBI)', role: 'Probationary Officer (PO)', location: 'Indore', category: 'Bank Jobs', batch: '2025', degree: 'Any Degree', match_score: 80 },
  { id: 111, company: 'IBPS', role: 'Specialist Officer (IT Officer)', location: 'Pune', category: 'Bank Jobs', batch: '2026', degree: 'B.Tech/BE', match_score: 85 },
  { id: 112, company: 'HDFC Bank', role: 'Software & Data Analyst Trainee', location: 'Bengaluru', category: 'Bank Jobs', batch: '2026', degree: 'B.Sc/B.Com', match_score: 78 },
  { id: 113, company: 'ISRO', role: 'Scientist/Engineer SC (Computer Science)', location: 'Bengaluru', category: 'Govt Jobs', batch: '2025', degree: 'B.Tech/BE', match_score: 89 },
  { id: 114, company: 'DRDO', role: 'Junior Research Fellow (AI/ML)', location: 'Pune', category: 'Govt Jobs', batch: '2026', degree: 'B.Tech/BE', match_score: 87 },
  { id: 115, company: 'MPPSC', role: 'Assistant Programmer (IT Dept)', location: 'Indore', category: 'Govt Jobs', batch: '2024', degree: 'BCA/MCA', match_score: 82 },
  { id: 116, company: 'Razorpay', role: 'Backend Engineering Intern', location: 'Remote', category: 'Internships', batch: '2027', degree: 'B.Tech/BE', match_score: 84 },
];

const INTERVIEW_TOPICS = [
  { title: 'Python & OOP', items: ['Decorators, Generators & GIL', 'List vs Tuple vs Set complexity', 'Four pillars of OOP with code examples'] },
  { title: 'FastAPI & Backend', items: ['Async vs Sync endpoints in FastAPI', 'JWT authentication & password hashing', 'SQLAlchemy ORM queries & migrations'] },
  { title: 'DSA & Problem Solving', items: ['Arrays, HashMaps & Two Pointers', 'Trees, Graphs & BFS/DFS basics', 'Time & Space complexity analysis'] },
  { title: 'SQL & DBMS', items: ['JOINs (INNER, LEFT, RIGHT, FULL)', 'Indexing & Query Optimization', 'Normalization (1NF, 2NF, 3NF)'] },
  { title: 'HR & Behavioral', items: ['Tell me about yourself (2-min pitch)', 'Project architecture & challenges', 'Why should we hire you?'] },
];

function BrandLogo({ size = 36 }: { size?: number }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '999px',
          background: 'linear-gradient(135deg, #0ea5e9, #0369a1)',
          border: '2px solid #7dd3fc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          fontWeight: 800,
          fontSize: `${Math.round(size * 0.36)}px`,
          flexShrink: 0,
        }}
      >
        GL
      </div>
    );
  }

  return (
    <img
      src="/logo.png"
      alt="GeeksLatest"
      onError={() => setImgFailed(true)}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '999px',
        objectFit: 'cover',
        background: '#eef2f6',
        border: '2px solid #0ea5e9',
        flexShrink: 0,
      }}
    />
  );
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('geekslatest_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', role: 'candidate' as 'candidate' | 'recruiter' });
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [candidateSection, setCandidateSection] = useState<CandidateSection>('overview');
  const [recruiterSection, setRecruiterSection] = useState<RecruiterSection>('manage');

  const [jobs, setJobs] = useState<JobMatch[]>(DUMMY_JOBS);
  const [savedJobIds, setSavedJobIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('geekslatest_saved_jobs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [batchFilter, setBatchFilter] = useState('All');
  const [degreeFilter, setDegreeFilter] = useState('All');

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [coverLetter, setCoverLetter] = useState<{ role: string; text: string } | null>(null);
  const [newJob, setNewJob] = useState({ company: '', role: '', location: '' });

  const fetchJobs = async () => {
    try {
      const res = await axios.get(`${API_URL}/jobs/`);
      if (Array.isArray(res.data) && res.data.length > 0) {
        setJobs(res.data);
      } else {
        setJobs(DUMMY_JOBS);
      }
    } catch (err) {
      console.warn('Backend unavailable, showing showcase jobs.', err);
      setJobs(DUMMY_JOBS);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    localStorage.setItem('geekslatest_saved_jobs', JSON.stringify(savedJobIds));
  }, [savedJobIds]);

  const requireAuth = (actionMessage: string): boolean => {
    if (!user) {
      setAuthError('');
      setAuthNotice(actionMessage);
      setAuthMode('login');
      setAuthModalOpen(true);
      setMobileMenuOpen(false);
      return false;
    }
    return true;
  };

  const openSignIn = () => {
    setAuthNotice('');
    setAuthError('');
    setAuthMode('login');
    setAuthModalOpen(true);
    setMobileMenuOpen(false);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const payload = authMode === 'login'
        ? { email: authForm.email, password: authForm.password }
        : authForm;
      const res = await axios.post(`${API_URL}${endpoint}`, payload);
      localStorage.setItem('geekslatest_token', res.data.token);
      localStorage.setItem('geekslatest_user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      setAuthModalOpen(false);
      setAuthNotice('');
      setAuthForm({ name: '', email: '', password: '', role: 'candidate' });
    } catch (err: any) {
      setAuthError(err?.response?.data?.detail || 'Authentication failed. Check backend.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('geekslatest_token');
    localStorage.removeItem('geekslatest_user');
    setUser(null);
    setMobileMenuOpen(false);
  };

  const toggleSaveJob = (id: number) => {
    setSavedJobIds((prev) =>
      prev.includes(id) ? prev.filter((savedId) => savedId !== id) : [...prev, id]
    );
  };

  const handleApplyJob = (job: JobMatch) => {
    if (!requireAuth(`Please sign in or create an account to apply for ${job.role} at ${job.company}.`)) {
      return;
    }
    alert(`Applied to ${job.role} at ${job.company}!`);
  };

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!requireAuth('Please sign in or create an account to analyze your resume PDF.')) {
      e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const [analyzeRes, matchRes] = await Promise.all([
        axios.post(`${API_URL}/ai/analyze-resume`, formData),
        axios.post(`${API_URL}/ai/match-jobs`, formData),
      ]);
      setAnalysis(analyzeRes.data);
      setJobs(matchRes.data.matches);
    } catch (err) {
      console.error(err);
      alert('Error processing PDF. Make sure the backend API is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddJob = async (e: FormEvent) => {
    e.preventDefault();
    if (!newJob.company || !newJob.role || !newJob.location) return;
    await axios.post(`${API_URL}/jobs/`, newJob);
    setNewJob({ company: '', role: '', location: '' });
    await fetchJobs();
    setRecruiterSection('manage');
  };

  const handleDeleteJob = async (id: number) => {
    try {
      await axios.delete(`${API_URL}/jobs/${id}`);
      setJobs((prev) => prev.filter((job) => job.id !== id));
      setSavedJobIds((prev) => prev.filter((savedId) => savedId !== id));
    } catch (err) {
      console.error(err);
      alert('Could not delete job. Check backend terminal.');
    }
  };

  const handleGenerateCoverLetter = async (job: JobMatch) => {
    if (!requireAuth(`Please sign in or create an account to generate an AI cover letter for ${job.role}.`)) {
      return;
    }
    const res = await axios.post(`${API_URL}/ai/cover-letter/${job.id}`);
    setCoverLetter({ role: `${job.role} @ ${job.company}`, text: res.data.cover_letter });
  };

  const selectCandidate = (section: CandidateSection, presetCategory?: string) => {
    if (section === 'analyzer' && !requireAuth('Please sign in or create an account to access the AI Resume Analyzer.')) {
      return;
    }
    if (presetCategory) {
      setCategoryFilter(presetCategory);
    } else if (section === 'jobs') {
      setCategoryFilter('All');
    }
    setCandidateSection(section);
    setMobileMenuOpen(false);
  };

  const selectRecruiter = (section: RecruiterSection) => {
    setRecruiterSection(section);
    setMobileMenuOpen(false);
  };

  const isRecruiter = user?.role === 'recruiter';
  const savedCount = jobs.filter((job) => savedJobIds.includes(job.id)).length;
  const showLabels = sidebarOpen || mobileMenuOpen;

  const baseList =
    candidateSection === 'saved'
      ? jobs.filter((job) => savedJobIds.includes(job.id))
      : jobs;

  const filteredJobs = baseList.filter((job) => {
    const matchesSearch =
      job.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.company.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesLocation =
      locationFilter === 'All' ||
      job.location.toLowerCase().includes(locationFilter.toLowerCase());

    const matchesCategory =
      categoryFilter === 'All' ||
      (job.category || 'IT Jobs') === categoryFilter;

    const matchesBatch =
      batchFilter === 'All' ||
      job.batch === batchFilter;

    const matchesDegree =
      degreeFilter === 'All' ||
      job.degree === degreeFilter;

    return matchesSearch && matchesLocation && matchesCategory && matchesBatch && matchesDegree;
  });

  const renderNavButton = (
    active: boolean,
    onClick: () => void,
    icon: React.ReactNode,
    label: string,
    badge?: number
  ) => (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: showLabels ? 'space-between' : 'center',
        gap: '10px',
        padding: '9px 12px',
        borderRadius: '10px',
        border: 'none',
        cursor: 'pointer',
        background: active ? 'rgba(14, 165, 233, 0.2)' : 'transparent',
        color: active ? '#38bdf8' : '#cbd5e1',
        fontWeight: active ? 700 : 500,
        fontSize: '13.5px',
        transition: 'all 0.18s ease',
      }}
      title={!showLabels ? label : undefined}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {icon}
        {showLabels && <span>{label}</span>}
      </span>
      {showLabels && badge !== undefined && (
        <span style={{
          fontSize: '11px',
          fontWeight: 700,
          padding: '2px 7px',
          borderRadius: '999px',
          background: active ? '#0284c7' : '#162a45',
          color: '#fff',
        }}>
          {badge}
        </span>
      )}
    </button>
  );

  const renderJobCard = (job: JobMatch, idx: number) => {
    const isSaved = savedJobIds.includes(job.id);
    return (
      <div
        key={job.id}
        className="saas-card job-card animate-fade-up"
        style={{ animationDelay: `${idx * 25}ms` }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
            {job.category && (
              <span style={{ background: '#f1f5f9', color: '#0b192c', padding: '2px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 700 }}>
                {job.category}
              </span>
            )}
            {job.batch && (
              <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 600 }}>
                Batch {job.batch}
              </span>
            )}
            {job.degree && (
              <span style={{ background: '#f0fdf4', color: '#15803d', padding: '2px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 600 }}>
                {job.degree}
              </span>
            )}
          </div>
          <h3 style={{ margin: '0 0 6px', fontSize: '17px', fontWeight: 700, color: '#0b192c' }}>{job.role}</h3>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '13px', color: '#475569' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Building2 size={14} color="#0284c7" /> {job.company}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><MapPin size={14} color="#0284c7" /> {job.location}</span>
          </div>
        </div>

        <div className="job-card-actions">
          {job.match_score !== undefined && (
            <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '4px 12px', borderRadius: '999px', fontWeight: 700, fontSize: '12px' }}>
              {job.match_score}% Match
            </span>
          )}
          <div className="job-card-buttons">
            <button
              onClick={() => toggleSaveJob(job.id)}
              title={isSaved ? 'Remove bookmark' : 'Save job'}
              className="btn-subtle"
              style={{
                padding: '8px',
                display: 'flex',
                alignItems: 'center',
                background: isSaved ? '#e0f2fe' : '#f8fafc',
                color: isSaved ? '#0284c7' : '#475569',
                borderColor: isSaved ? '#7dd3fc' : '#d5dde7',
              }}
            >
              <Bookmark size={15} fill={isSaved ? '#0284c7' : 'none'} />
            </button>
            <button
              onClick={() => handleGenerateCoverLetter(job)}
              className="btn-subtle"
              style={{ padding: '8px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '5px' }}
            >
              <FileText size={14} /> AI Cover Letter
            </button>
            <button
              onClick={() => handleApplyJob(job)}
              className="btn-primary btn-apply"
              style={{ padding: '8px 16px', fontSize: '13px' }}
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    );
  };

  const countByCategory = (cat: string) => jobs.filter((j) => j.category === cat).length;

  return (
    <div className="app-shell">
      {/* MOBILE OVERLAY */}
      <div
        className={`mobile-overlay ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* RESPONSIVE SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'} ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        {/* Brand Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: showLabels ? 'space-between' : 'center',
          padding: '0 4px 12px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}>
          {showLabels && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <BrandLogo size={36} />
              <div style={{ lineHeight: 1.1 }}>
                <div style={{ fontSize: '17px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                  Geeks<span style={{ color: '#38bdf8' }}>Latest</span>
                </div>
                <div style={{ fontSize: '9px', letterSpacing: '0.08em', color: '#94a3b8', fontWeight: 700, marginTop: '2px' }}>
                  STAY UPDATED. GET HIRED.
                </div>
              </div>
            </div>
          )}
          <button
            className="desktop-collapse-btn"
            onClick={() => setSidebarOpen((prev) => !prev)}
            style={{ background: '#162a45', color: '#cbd5e1', border: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
          </button>
          {mobileMenuOpen && (
            <button
              onClick={() => setMobileMenuOpen(false)}
              style={{ background: '#162a45', color: '#cbd5e1', border: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer', display: 'flex' }}
              aria-label="Close menu"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Account / Sign In right at the top */}
        <div className="sidebar-auth-box">
          {user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {showLabels && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                  {user.role === 'recruiter' ? <ShieldCheck size={16} color="#38bdf8" /> : <UserCheck size={16} color="#7dd3fc" />}
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontWeight: 700, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user.name}</div>
                    <div style={{ color: '#94a3b8', textTransform: 'capitalize' }}>{user.role}</div>
                  </div>
                </div>
              )}
              <button
                onClick={handleLogout}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  background: '#1e3a5f', color: '#fff', border: 'none', padding: '8px', borderRadius: '8px',
                  cursor: 'pointer', fontSize: '13px', fontWeight: 600,
                }}
                title="Logout"
              >
                <LogOut size={14} /> {showLabels && 'Logout'}
              </button>
            </div>
          ) : (
            <button
              onClick={openSignIn}
              className="btn-primary"
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '9px', fontSize: '13px' }}
              title="Sign In"
            >
              <LogIn size={15} /> {showLabels && 'Sign In / Sign Up'}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {!isRecruiter ? (
            <>
              {renderNavButton(candidateSection === 'overview', () => selectCandidate('overview'), <LayoutDashboard size={17} />, 'Dashboard')}
              {renderNavButton(candidateSection === 'jobs' && categoryFilter === 'All', () => selectCandidate('jobs', 'All'), <Briefcase size={17} />, 'All Jobs', jobs.length)}
              {renderNavButton(candidateSection === 'analyzer', () => selectCandidate('analyzer'), <Upload size={17} />, 'Resume Analyzer')}
              {renderNavButton(candidateSection === 'saved', () => selectCandidate('saved'), <Bookmark size={17} />, 'Saved Jobs', savedCount)}

              {showLabels && (
                <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', color: '#64748b', padding: '10px 12px 4px', textTransform: 'uppercase' }}>
                  Job Categories
                </div>
              )}
              {renderNavButton(candidateSection === 'jobs' && categoryFilter === 'IT Jobs', () => selectCandidate('jobs', 'IT Jobs'), <Laptop size={17} />, 'IT Jobs', countByCategory('IT Jobs'))}
              {renderNavButton(candidateSection === 'jobs' && categoryFilter === 'Govt Jobs', () => selectCandidate('jobs', 'Govt Jobs'), <Landmark size={17} />, 'Govt Jobs', countByCategory('Govt Jobs'))}
              {renderNavButton(candidateSection === 'jobs' && categoryFilter === 'Bank Jobs', () => selectCandidate('jobs', 'Bank Jobs'), <Building2 size={17} />, 'Bank Jobs', countByCategory('Bank Jobs'))}
              {renderNavButton(candidateSection === 'jobs' && categoryFilter === 'Internships', () => selectCandidate('jobs', 'Internships'), <GraduationCap size={17} />, 'Internships', countByCategory('Internships'))}

              {showLabels && (
                <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', color: '#64748b', padding: '10px 12px 4px', textTransform: 'uppercase' }}>
                  Resources
                </div>
              )}
              {renderNavButton(candidateSection === 'interview', () => selectCandidate('interview'), <BookOpen size={17} />, 'Interview Prep')}
              {renderNavButton(candidateSection === 'about', () => selectCandidate('about'), <Info size={17} />, 'About GeeksLatest')}
            </>
          ) : (
            <>
              {renderNavButton(recruiterSection === 'manage', () => selectRecruiter('manage'), <Briefcase size={17} />, 'Manage Jobs', jobs.length)}
              {renderNavButton(recruiterSection === 'post', () => selectRecruiter('post'), <PlusCircle size={17} />, 'Post a Job')}
            </>
          )}
        </div>

        {/* Bottom Sidebar Info Card */}
        {showLabels && (
          <div className="sidebar-tip-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#38bdf8', fontWeight: 700, marginBottom: '4px' }}>
              <Sparkles size={14} /> Career Tip
            </div>
            <div>
              Filter by <strong>Batch</strong> or <strong>Degree</strong> in Find Jobs to discover roles tailored to you.
            </div>
          </div>
        )}
      </aside>

      {/* MAIN WORKSPACE AREA */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header className="top-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div style={{ fontWeight: 700, fontSize: '16px', color: '#0b192c' }}>
              {isRecruiter
                ? recruiterSection === 'manage' ? 'Manage Posted Jobs' : 'Post a New Job'
                : candidateSection === 'overview' ? 'Dashboard Overview'
                : candidateSection === 'jobs' ? (categoryFilter === 'All' ? 'Find Jobs' : categoryFilter)
                : candidateSection === 'analyzer' ? 'AI Resume Analyzer'
                : candidateSection === 'interview' ? 'Interview Preparation'
                : candidateSection === 'about' ? 'About GeeksLatest'
                : 'Saved Jobs'}
            </div>
          </div>

          {user ? (
            <button
              onClick={handleLogout}
              className="btn-subtle"
              style={{ padding: '7px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
            >
              <LogOut size={14} /> Logout
            </button>
          ) : (
            <button
              onClick={openSignIn}
              className="btn-primary"
              style={{ padding: '8px 16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
            >
              <LogIn size={14} /> Sign In
            </button>
          )}
        </header>

        <main className="main-content">
          {/* CANDIDATE: DASHBOARD OVERVIEW */}
          {!isRecruiter && candidateSection === 'overview' && (
            <div className="animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="hero-banner">
                <div>
                  <div style={{ fontSize: '11px', letterSpacing: '0.12em', color: '#bae6fd', fontWeight: 700, marginBottom: '6px' }}>
                    — STAY UPDATED. GET HIRED. —
                  </div>
                  <h1 style={{ margin: '0 0 6px', fontSize: '24px', fontWeight: 800 }}>
                    {user ? `Welcome back, ${user.name}` : 'Smart Career Matching Powered by AI'}
                  </h1>
                  <p style={{ margin: 0, fontSize: '14px', color: '#e0f2fe' }}>
                    Explore IT Jobs, Govt Jobs, Bank Jobs & Internships filtered by Batch and Degree.
                  </p>
                </div>
                <button
                  onClick={() => selectCandidate('analyzer')}
                  style={{
                    background: '#ffffff', color: '#0b192c', border: 'none', borderRadius: '9px',
                    padding: '10px 18px', fontSize: '13px', fontWeight: 700, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px',
                  }}
                >
                  <Upload size={15} color="#0284c7" /> Analyze Resume
                </button>
              </div>

              <div className="kpi-grid">
                <div className="saas-card kpi-card" onClick={() => selectCandidate('jobs', 'All')}>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>OPEN ROLES</div>
                  <div style={{ fontSize: '30px', fontWeight: 800, color: '#0b192c', marginTop: '6px' }}>{jobs.length}</div>
                </div>
                <div className="saas-card kpi-card" onClick={() => selectCandidate('saved')}>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>SAVED JOBS</div>
                  <div style={{ fontSize: '30px', fontWeight: 800, color: '#0284c7', marginTop: '6px' }}>{savedCount}</div>
                </div>
                <div className="saas-card kpi-card" onClick={() => selectCandidate('analyzer')}>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>LATEST ATS SCORE</div>
                  <div style={{ fontSize: '30px', fontWeight: 800, color: analysis ? (analysis.score >= 75 ? '#0284c7' : '#475569') : '#94a3b8', marginTop: '6px' }}>
                    {analysis ? `${analysis.score}/100` : '—'}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h2 style={{ margin: 0, fontSize: '18px' }}>Top Job Matches</h2>
                  <button
                    onClick={() => selectCandidate('jobs', 'All')}
                    className="btn-subtle"
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    View all ({jobs.length})
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {jobs.slice(0, 5).map((job, idx) => renderJobCard(job, idx))}
                </div>
              </div>
            </div>
          )}

          {/* CANDIDATE: FIND JOBS / SAVED JOBS */}
          {!isRecruiter && (candidateSection === 'jobs' || candidateSection === 'saved') && (
            <div className="animate-fade-up">
              <div className="saas-card" style={{ padding: '16px', marginBottom: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Search size={18} color="#64748b" style={{ position: 'absolute', left: '12px' }} />
                  <input
                    type="text"
                    placeholder="Search by job role or company (e.g. Python, SBI, ISRO)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px 10px 38px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>

                {/* Category Filter Pills */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 700, minWidth: '68px' }}>Category:</span>
                  {CATEGORY_FILTERS.map((cat) => {
                    const active = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        onClick={() => setCategoryFilter(cat)}
                        style={{
                          padding: '5px 12px', borderRadius: '999px',
                          border: active ? '1px solid #0284c7' : '1px solid #cbd5e1',
                          background: active ? '#0284c7' : '#f8fafc',
                          color: active ? '#fff' : '#0b192c',
                          fontSize: '12.5px', fontWeight: 600, cursor: 'pointer',
                        }}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                {/* Batch, Degree & Location Dropdowns */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Calendar size={13} color="#0284c7" /> Jobs By Batch</span>
                    <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}>
                      {BATCH_FILTERS.map((b) => <option key={b} value={b}>{b === 'All' ? 'All Batches' : `${b} Batch`}</option>)}
                    </select>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><GraduationCap size={13} color="#0284c7" /> Jobs By Degree</span>
                    <select value={degreeFilter} onChange={(e) => setDegreeFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}>
                      {DEGREE_FILTERS.map((d) => <option key={d} value={d}>{d === 'All' ? 'All Degrees' : d}</option>)}
                    </select>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><MapPin size={13} color="#0284c7" /> Location</span>
                    <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}>
                      {LOCATION_FILTERS.map((l) => <option key={l} value={l}>{l === 'All' ? 'All Locations' : l}</option>)}
                    </select>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {filteredJobs.map((job, idx) => renderJobCard(job, idx))}
                {filteredJobs.length === 0 && (
                  <div className="saas-card" style={{ padding: '28px', color: '#64748b', textAlign: 'center' }}>
                    {candidateSection === 'saved'
                      ? 'No saved jobs yet. Click the bookmark icon on any job card to save it here.'
                      : 'No jobs match your selected filters. Try resetting Category, Batch, or Degree to All.'}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CANDIDATE: INTERVIEW PREP */}
          {!isRecruiter && candidateSection === 'interview' && (
            <div className="animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="saas-card" style={{ padding: '22px' }}>
                <h2 style={{ margin: '0 0 6px', fontSize: '20px', color: '#0b192c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BookOpen size={20} color="#0284c7" /> Technical & HR Interview Prep
                </h2>
                <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b' }}>
                  Quick revision checklists for Python, FastAPI, SQL, DSA, and behavioral interviews.
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                {INTERVIEW_TOPICS.map((topic) => (
                  <div key={topic.title} className="saas-card" style={{ padding: '20px' }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: '16px', color: '#0b192c' }}>{topic.title}</h3>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {topic.items.map((item) => (
                        <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '13px', color: '#334155' }}>
                          <CheckCircle size={15} color="#0284c7" style={{ flexShrink: 0, marginTop: '2px' }} /> {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CANDIDATE: ABOUT GEEKSLATEST */}
          {!isRecruiter && candidateSection === 'about' && (
            <div className="animate-fade-up saas-card" style={{ padding: '28px', maxWidth: '760px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                <BrandLogo size={46} />
                <div>
                  <h2 style={{ margin: 0, fontSize: '22px', color: '#0b192c' }}>About GeeksLatest</h2>
                  <div style={{ fontSize: '12px', color: '#0284c7', fontWeight: 700, letterSpacing: '0.06em' }}>
                    STAY UPDATED. GET HIRED.
                  </div>
                </div>
              </div>
              <p style={{ fontSize: '14.5px', color: '#334155', lineHeight: 1.65 }}>
                GeeksLatest is an AI-powered job portal designed for freshers, graduates, and experienced professionals. Browse verified opportunities across <strong>IT Jobs</strong>, <strong>Govt Jobs</strong>, <strong>Bank Jobs</strong>, and <strong>Internships</strong>—filtered effortlessly by your <strong>Batch</strong>, <strong>Degree</strong>, and <strong>Location</strong>.
              </p>
              <p style={{ fontSize: '14.5px', color: '#334155', lineHeight: 1.65 }}>
                Sign in to unlock the <strong>AI Resume Analyzer</strong> for instant ATS scoring, personalized role match percentages, and one-click AI cover letters tailored to every listing.
              </p>

              {/* Community & Social Links */}
              <div style={{ marginTop: '22px', paddingTop: '18px', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0b192c', marginBottom: '12px' }}>
                  Join Our Community for Daily Job Alerts
                </div>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <a
                    href="https://whatsapp.com/channel/0029VbACU232Jl8Cqwusq106"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 18px',
                      borderRadius: '9px',
                      background: '#16a34a',
                      color: '#ffffff',
                      textDecoration: 'none',
                      fontWeight: 700,
                      fontSize: '13.5px',
                      boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)',
                    }}
                  >
                    Join WhatsApp Channel
                  </a>
                  <a
                    href="https://www.instagram.com/geekslatest.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 18px',
                      borderRadius: '9px',
                      background: 'linear-gradient(135deg, #f58529, #dd2a7b, #8134af)',
                      color: '#ffffff',
                      textDecoration: 'none',
                      fontWeight: 700,
                      fontSize: '13.5px',
                      boxShadow: '0 4px 12px rgba(221, 42, 123, 0.25)',
                    }}
                  >
                    Follow @geekslatest.in on Instagram
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* CANDIDATE: RESUME ANALYZER */}
          {!isRecruiter && candidateSection === 'analyzer' && (
            <div className={`animate-fade-up analyzer-grid ${analysis ? 'has-results' : ''}`}>
              <div className="saas-card" style={{ padding: '26px' }}>
                <h2 style={{ margin: '0 0 10px', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Upload size={20} color="#0284c7" /> Upload Resume (PDF)
                </h2>
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
                  Upload your PDF resume to extract skills, get an ATS score, and automatically rank matching jobs.
                </p>
                <div style={{ border: '2px dashed #7dd3fc', borderRadius: '10px', padding: '20px', textAlign: 'center', background: '#f0f9ff' }}>
                  <input type="file" accept=".pdf" onChange={handleResumeUpload} style={{ width: '100%', fontSize: '13px' }} />
                </div>
                {loading && <p style={{ color: '#0284c7', marginTop: '12px', fontSize: '13px', fontWeight: 600 }}>Analyzing resume with AI...</p>}
              </div>

              {analysis && (
                <div className="saas-card" style={{ padding: '26px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '17px' }}>AI Resume Score</h3>
                    <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '999px', background: '#e0f2fe', color: '#0369a1' }}>
                      ATS Ready
                    </span>
                  </div>
                  <div style={{ fontSize: '44px', fontWeight: 800, color: analysis.score >= 75 ? '#0284c7' : '#475569', margin: '10px 0' }}>
                    {analysis.score}<span style={{ fontSize: '18px', color: '#94a3b8' }}>/100</span>
                  </div>

                  <h4 style={{ fontSize: '12px', margin: '16px 0 8px', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Suggestions</h4>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {analysis.suggestions.map((s, idx) => (
                      <li key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#334155' }}>
                        <CheckCircle size={15} color="#0284c7" style={{ flexShrink: 0 }} /> {s}
                      </li>
                    ))}
                  </ul>

                  <h4 style={{ fontSize: '12px', margin: '18px 0 8px', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Extracted Skills</h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {analysis.extracted_skills.map((skill) => (
                      <span key={skill} style={{ background: '#e0f2fe', color: '#0369a1', padding: '4px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 600 }}>
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* RECRUITER: MANAGE JOBS */}
          {isRecruiter && recruiterSection === 'manage' && (
            <div className="animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {jobs.map((job) => (
                <div key={job.id} className="saas-card job-card">
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '16px', color: '#0b192c' }}>{job.role}</h3>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '13px', color: '#64748b' }}>
                      <span>{job.company}</span>
                      <span>•</span>
                      <span>{job.location}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteJob(job.id)}
                    style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* RECRUITER: POST A JOB */}
          {isRecruiter && recruiterSection === 'post' && (
            <form onSubmit={handleAddJob} className="saas-card animate-fade-up" style={{ padding: '26px', maxWidth: '520px', width: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h2 style={{ margin: '0 0 4px', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <PlusCircle size={20} color="#0284c7" /> Post a New Job
              </h2>
              <p style={{ margin: '0 0 6px', fontSize: '13px', color: '#64748b' }}>
                Listings published here immediately appear in the Candidate Portal.
              </p>
              <input placeholder="Company (e.g. Infosys)" value={newJob.company} onChange={(e) => setNewJob({ ...newJob, company: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Role (e.g. Python Backend Developer)" value={newJob.role} onChange={(e) => setNewJob({ ...newJob, role: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Location (e.g. Indore / Remote)" value={newJob.location} onChange={(e) => setNewJob({ ...newJob, location: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <button type="submit" className="btn-primary" style={{ padding: '11px', fontSize: '14px' }}>
                Publish Job
              </button>
            </form>
          )}
        </main>
      </div>

      {/* SPLIT LOGIN / SIGNUP MODAL */}
      {authModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11, 25, 44, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 50 }}>
          <div className="animate-modal auth-modal-card">
            <div className="auth-brand-panel">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
                  <BrandLogo size={44} />
                  <div style={{ lineHeight: 1.1 }}>
                    <div style={{ fontSize: '20px', fontWeight: 800 }}>GeeksLatest</div>
                    <div style={{ fontSize: '9px', letterSpacing: '0.1em', color: '#bae6fd', fontWeight: 700, marginTop: '2px' }}>
                      STAY UPDATED. GET HIRED.
                    </div>
                  </div>
                </div>
                <h2 style={{ fontSize: '26px', lineHeight: 1.25, margin: '0 0 12px' }}>
                  {authMode === 'login' ? 'Welcome back!' : 'Start your AI job search'}
                </h2>
                <p style={{ fontSize: '13px', color: '#e0f2fe', lineHeight: 1.5, margin: 0 }}>
                  Connect your resume with verified tech opportunities and manage applications in one workspace.
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '28px', fontSize: '13px', color: '#f0f9ff' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Zap size={16} color="#7dd3fc" /> Instant ATS Resume Scoring</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><TrendingUp size={16} color="#7dd3fc" /> Smart Role Match Percentages</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Shield size={16} color="#7dd3fc" /> Dedicated Recruiter & Candidate Portals</div>
              </div>
            </div>

            <form onSubmit={handleAuthSubmit} style={{ padding: '28px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '20px', color: '#0b192c' }}>{authMode === 'login' ? 'Sign In' : 'Create Account'}</h3>
                <button type="button" onClick={() => { setAuthModalOpen(false); setAuthNotice(''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
              </div>

              {authNotice && (
                <div style={{ background: '#e0f2fe', color: '#0369a1', border: '1px solid #7dd3fc', padding: '9px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 500 }}>
                  {authNotice}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: '#eef2f6', padding: '4px', borderRadius: '10px' }}>
                <button type="button" onClick={() => { setAuthMode('login'); setAuthError(''); }} style={{ padding: '8px', borderRadius: '7px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '13px', background: authMode === 'login' ? '#fff' : 'transparent', color: authMode === 'login' ? '#0b192c' : '#64748b', boxShadow: authMode === 'login' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>Sign In</button>
                <button type="button" onClick={() => { setAuthMode('register'); setAuthError(''); }} style={{ padding: '8px', borderRadius: '7px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '13px', background: authMode === 'register' ? '#fff' : 'transparent', color: authMode === 'register' ? '#0b192c' : '#64748b', boxShadow: authMode === 'register' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>Sign Up</button>
              </div>

              {authError && <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '9px 12px', borderRadius: '8px', fontSize: '13px' }}>{authError}</div>}

              {authMode === 'register' && (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Full Name</label>
                  <input placeholder="e.g. Bhumi Sharma" required value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Email Address</label>
                <input type="email" placeholder="you@example.com" required value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Password</label>
                <input type="password" placeholder="Enter your password" required value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
              </div>

              {authMode === 'register' && (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Account Type</label>
                  <select value={authForm.role} onChange={(e) => setAuthForm({ ...authForm, role: e.target.value as 'candidate' | 'recruiter' })} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}>
                    <option value="candidate">Candidate (Job Seeker)</option>
                    <option value="recruiter">Recruiter (Post & Manage Jobs)</option>
                  </select>
                </div>
              )}

              <button type="submit" className="btn-primary" style={{ padding: '11px', fontSize: '14px', marginTop: '4px' }}>
                {authMode === 'login' ? 'Sign In to GeeksLatest' : 'Create Free Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* AI Cover Letter Modal */}
      {coverLetter && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11, 25, 44, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 50 }}>
          <div className="animate-modal" style={{ background: '#fff', padding: '22px', borderRadius: '14px', maxWidth: '550px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 60px rgba(11,25,44,0.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '17px', color: '#0b192c' }}>AI Cover Letter — {coverLetter.role}</h3>
              <button onClick={() => setCoverLetter(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
            </div>
            <textarea rows={10} value={coverLetter.text} onChange={(e) => setCoverLetter({ ...coverLetter, text: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
            <button onClick={() => { navigator.clipboard.writeText(coverLetter.text); alert('Copied to clipboard!'); }} className="btn-primary" style={{ marginTop: '12px', padding: '10px 16px', fontSize: '14px', width: '100%' }}>
              Copy Cover Letter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}