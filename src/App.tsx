import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import axios from 'axios';
import {
  Upload, Briefcase, FileText, CheckCircle,
  MapPin, Building2, X, Trash2, PlusCircle, UserCheck, ShieldCheck,
  Search, Bookmark, LogIn, LogOut, Zap, Shield, TrendingUp,
  LayoutDashboard, PanelLeftClose, PanelLeftOpen
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const LOCATION_FILTERS = ['All', 'Indore', 'Remote'];

interface JobMatch {
  id: number;
  company: string;
  role: string;
  location: string;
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

type CandidateSection = 'overview' | 'jobs' | 'analyzer' | 'saved';
type RecruiterSection = 'manage' | 'post';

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

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [candidateSection, setCandidateSection] = useState<CandidateSection>('overview');
  const [recruiterSection, setRecruiterSection] = useState<RecruiterSection>('manage');

  const [jobs, setJobs] = useState<JobMatch[]>([]);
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
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [coverLetter, setCoverLetter] = useState<{ role: string; text: string } | null>(null);
  const [newJob, setNewJob] = useState({ company: '', role: '', location: '' });

  const fetchJobs = async () => {
    try {
      const res = await axios.get(`${API_URL}/jobs/`);
      setJobs(res.data);
    } catch (err) {
      console.error('Failed to load jobs', err);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    localStorage.setItem('geekslatest_saved_jobs', JSON.stringify(savedJobIds));
  }, [savedJobIds]);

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
      setAuthForm({ name: '', email: '', password: '', role: 'candidate' });
    } catch (err: any) {
      setAuthError(err?.response?.data?.detail || 'Authentication failed. Check backend.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('geekslatest_token');
    localStorage.removeItem('geekslatest_user');
    setUser(null);
  };

  const toggleSaveJob = (id: number) => {
    setSavedJobIds((prev) =>
      prev.includes(id) ? prev.filter((savedId) => savedId !== id) : [...prev, id]
    );
  };

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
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
      alert('Error processing PDF. Make sure FastAPI is running on port 8000.');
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
    const res = await axios.post(`${API_URL}/ai/cover-letter/${job.id}`);
    setCoverLetter({ role: `${job.role} @ ${job.company}`, text: res.data.cover_letter });
  };

  const isRecruiter = user?.role === 'recruiter';
  const savedCount = jobs.filter((job) => savedJobIds.includes(job.id)).length;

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

    return matchesSearch && matchesLocation;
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
        justifyContent: sidebarOpen ? 'space-between' : 'center',
        gap: '10px',
        padding: '10px 12px',
        borderRadius: '10px',
        border: 'none',
        cursor: 'pointer',
        background: active ? 'rgba(14, 165, 233, 0.2)' : 'transparent',
        color: active ? '#38bdf8' : '#cbd5e1',
        fontWeight: active ? 700 : 500,
        fontSize: '14px',
        transition: 'all 0.18s ease',
      }}
      title={!sidebarOpen ? label : undefined}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {icon}
        {sidebarOpen && <span>{label}</span>}
      </span>
      {sidebarOpen && badge !== undefined && (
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
        className="saas-card animate-fade-up"
        style={{
          padding: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap',
          animationDelay: `${idx * 40}ms`,
        }}
      >
        <div>
          <div style={{ color: '#f59e0b', fontSize: '13px', marginBottom: '4px' }}>★★★★★</div>
          <h3 style={{ margin: '0 0 6px', fontSize: '17px', fontWeight: 700, color: '#0b192c' }}>{job.role}</h3>
          <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: '#475569' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Building2 size={14} color="#0284c7" /> {job.company}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><MapPin size={14} color="#0284c7" /> {job.location}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          {job.match_score !== undefined && (
            <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '4px 12px', borderRadius: '999px', fontWeight: 700, fontSize: '12px' }}>
              {job.match_score}% Match
            </span>
          )}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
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
              onClick={() => alert(`Applied to ${job.role} at ${job.company}!`)}
              className="btn-primary"
              style={{ padding: '8px 16px', fontSize: '13px' }}
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#eef2f6' }}>
      {/* COLLAPSIBLE LEFT SIDEBAR */}
      <aside style={{
        width: sidebarOpen ? '252px' : '74px',
        background: '#0b192c',
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '18px 12px',
        transition: 'width 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        position: 'sticky',
        top: 0,
        height: '100vh',
        flexShrink: 0,
        borderRight: '1px solid #162a45',
      }}>
        <div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: sidebarOpen ? 'space-between' : 'center',
            padding: '0 4px 18px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            marginBottom: '18px',
          }}>
            {sidebarOpen && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src="/logo.png"
                  alt="GeeksLatest"
                  style={{ width: '36px', height: '36px', borderRadius: '999px', objectFit: 'cover', background: '#eef2f6', border: '2px solid #0ea5e9' }}
                />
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
              onClick={() => setSidebarOpen((prev) => !prev)}
              style={{
                background: '#162a45',
                color: '#cbd5e1',
                border: 'none',
                borderRadius: '8px',
                padding: '6px',
                cursor: 'pointer',
                display: 'flex',
              }}
              title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              {sidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {!isRecruiter ? (
              <>
                {renderNavButton(
                  candidateSection === 'overview',
                  () => setCandidateSection('overview'),
                  <LayoutDashboard size={18} />,
                  'Dashboard'
                )}
                {renderNavButton(
                  candidateSection === 'jobs',
                  () => setCandidateSection('jobs'),
                  <Briefcase size={18} />,
                  'Find Jobs',
                  jobs.length
                )}
                {renderNavButton(
                  candidateSection === 'analyzer',
                  () => setCandidateSection('analyzer'),
                  <Upload size={18} />,
                  'Resume Analyzer'
                )}
                {renderNavButton(
                  candidateSection === 'saved',
                  () => setCandidateSection('saved'),
                  <Bookmark size={18} />,
                  'Saved Jobs',
                  savedCount
                )}
              </>
            ) : (
              <>
                {renderNavButton(
                  recruiterSection === 'manage',
                  () => setRecruiterSection('manage'),
                  <Briefcase size={18} />,
                  'Manage Jobs',
                  jobs.length
                )}
                {renderNavButton(
                  recruiterSection === 'post',
                  () => setRecruiterSection('post'),
                  <PlusCircle size={18} />,
                  'Post a Job'
                )}
              </>
            )}
          </div>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {user ? (
            <>
              {sidebarOpen && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', background: '#162a45', borderRadius: '10px', fontSize: '12px' }}>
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
                  background: '#1e3a5f', color: '#fff', border: 'none', padding: '9px', borderRadius: '9px',
                  cursor: 'pointer', fontSize: '13px', fontWeight: 600,
                }}
                title="Logout"
              >
                <LogOut size={15} /> {sidebarOpen && 'Logout'}
              </button>
            </>
          ) : (
            <button
              onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
              className="btn-primary"
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px', fontSize: '13px' }}
              title="Sign In"
            >
              <LogIn size={15} /> {sidebarOpen && 'Sign In'}
            </button>
          )}
        </div>
      </aside>

      {/* MAIN WORKSPACE AREA */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{
          background: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid #dce3ec',
          padding: '14px 28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}>
          <div style={{ fontWeight: 700, fontSize: '16px', color: '#0b192c' }}>
            {isRecruiter
              ? recruiterSection === 'manage' ? 'Manage Posted Jobs' : 'Post a New Job'
              : candidateSection === 'overview' ? 'Dashboard Overview'
              : candidateSection === 'jobs' ? 'Find Jobs'
              : candidateSection === 'analyzer' ? 'AI Resume Analyzer'
              : 'Saved Jobs'}
          </div>
          <span style={{ fontSize: '12px', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
            <span className="live-dot" /> API Live
          </span>
        </header>

        <main style={{ padding: '24px 28px', maxWidth: '1120px', width: '100%', margin: '0 auto' }}>
          {/* CANDIDATE: DASHBOARD OVERVIEW */}
          {!isRecruiter && candidateSection === 'overview' && (
            <div className="animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{
                background: 'linear-gradient(135deg, #0b192c 0%, #0284c7 100%)',
                color: '#fff', borderRadius: '16px', padding: '26px 28px',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px',
                boxShadow: '0 10px 30px rgba(11, 25, 44, 0.16)',
              }}>
                <div>
                  <div style={{ fontSize: '11px', letterSpacing: '0.12em', color: '#bae6fd', fontWeight: 700, marginBottom: '6px' }}>
                    — STAY UPDATED. GET HIRED. —
                  </div>
                  <h1 style={{ margin: '0 0 6px', fontSize: '24px', fontWeight: 800 }}>
                    {user ? `Welcome back, ${user.name}` : 'Smart Career Matching Powered by AI'}
                  </h1>
                  <p style={{ margin: 0, fontSize: '14px', color: '#e0f2fe' }}>
                    Upload your resume PDF to get an instant ATS score, extract skills, and rank job matches.
                  </p>
                </div>
                <button
                  onClick={() => setCandidateSection('analyzer')}
                  style={{
                    background: '#ffffff', color: '#0b192c', border: 'none', borderRadius: '9px',
                    padding: '10px 18px', fontSize: '13px', fontWeight: 700, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px',
                  }}
                >
                  <Upload size={15} color="#0284c7" /> Analyze Resume
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                <div className="saas-card" style={{ padding: '20px', cursor: 'pointer' }} onClick={() => setCandidateSection('jobs')}>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>OPEN ROLES</div>
                  <div style={{ fontSize: '30px', fontWeight: 800, color: '#0b192c', marginTop: '6px' }}>{jobs.length}</div>
                </div>
                <div className="saas-card" style={{ padding: '20px', cursor: 'pointer' }} onClick={() => setCandidateSection('saved')}>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>SAVED JOBS</div>
                  <div style={{ fontSize: '30px', fontWeight: 800, color: '#0284c7', marginTop: '6px' }}>{savedCount}</div>
                </div>
                <div className="saas-card" style={{ padding: '20px', cursor: 'pointer' }} onClick={() => setCandidateSection('analyzer')}>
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
                    onClick={() => setCandidateSection('jobs')}
                    className="btn-subtle"
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    View all
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {jobs.slice(0, 3).map((job, idx) => renderJobCard(job, idx))}
                  {jobs.length === 0 && (
                    <div className="saas-card" style={{ padding: '24px', color: '#64748b', textAlign: 'center' }}>
                      No jobs posted yet. Sign in as a Recruiter to add jobs.
                    </div>
                  )}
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
                    placeholder="Search by job role or company (e.g. Python, Infosys)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px 10px 38px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '13px', color: '#64748b', marginRight: '4px', fontWeight: 500 }}>Location:</span>
                  {LOCATION_FILTERS.map((loc) => {
                    const active = locationFilter === loc;
                    return (
                      <button
                        key={loc}
                        onClick={() => setLocationFilter(loc)}
                        style={{
                          padding: '6px 14px', borderRadius: '999px',
                          border: active ? '1px solid #0284c7' : '1px solid #cbd5e1',
                          background: active ? '#0284c7' : '#f8fafc',
                          color: active ? '#fff' : '#0b192c',
                          fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                        }}
                      >
                        {loc}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {filteredJobs.map((job, idx) => renderJobCard(job, idx))}
                {filteredJobs.length === 0 && (
                  <div className="saas-card" style={{ padding: '28px', color: '#64748b', textAlign: 'center' }}>
                    {candidateSection === 'saved'
                      ? 'No saved jobs yet. Click the bookmark icon on any job card to save it here.'
                      : 'No jobs match your search or location filter.'}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CANDIDATE: RESUME ANALYZER */}
          {!isRecruiter && candidateSection === 'analyzer' && (
            <div className="animate-fade-up" style={{ display: 'grid', gridTemplateColumns: analysis ? '1fr 1.2fr' : '1fr', gap: '20px', maxWidth: analysis ? '100%' : '560px' }}>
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
                        <CheckCircle size={15} color="#0284c7" /> {s}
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
                <div key={job.id} className="saas-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '16px', color: '#0b192c' }}>{job.role}</h3>
                    <div style={{ display: 'flex', gap: '12px', fontSize: '13px', color: '#64748b' }}>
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
              {jobs.length === 0 && (
                <div className="saas-card" style={{ padding: '24px', color: '#64748b', textAlign: 'center' }}>
                  No jobs posted yet. Click <strong>Post a Job</strong> in the sidebar to publish one.
                </div>
              )}
            </div>
          )}

          {/* RECRUITER: POST A JOB */}
          {isRecruiter && recruiterSection === 'post' && (
            <form onSubmit={handleAddJob} className="saas-card animate-fade-up" style={{ padding: '26px', maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11, 25, 44, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 50 }}>
          <div className="animate-modal" style={{ background: '#fff', borderRadius: '18px', maxWidth: '820px', width: '100%', overflow: 'hidden', display: 'grid', gridTemplateColumns: '1fr 1.15fr', boxShadow: '0 24px 60px rgba(11, 25, 44, 0.28)' }}>
            <div style={{ background: 'linear-gradient(155deg, #0b192c 0%, #0284c7 100%)', color: '#fff', padding: '36px 28px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
                  <img
                    src="/logo.png"
                    alt="GeeksLatest"
                    style={{ width: '44px', height: '44px', borderRadius: '999px', objectFit: 'cover', background: '#eef2f6', border: '2px solid #7dd3fc' }}
                  />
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

            <form onSubmit={handleAuthSubmit} style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '20px', color: '#0b192c' }}>{authMode === 'login' ? 'Sign In' : 'Create Account'}</h3>
                <button type="button" onClick={() => setAuthModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
              </div>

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
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11, 25, 44, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 50 }}>
          <div className="animate-modal" style={{ background: '#fff', padding: '24px', borderRadius: '14px', maxWidth: '550px', width: '100%', boxShadow: '0 24px 60px rgba(11,25,44,0.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, color: '#0b192c' }}>AI Cover Letter — {coverLetter.role}</h3>
              <button onClick={() => setCoverLetter(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
            </div>
            <textarea rows={10} value={coverLetter.text} onChange={(e) => setCoverLetter({ ...coverLetter, text: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
            <button onClick={() => { navigator.clipboard.writeText(coverLetter.text); alert('Copied to clipboard!'); }} className="btn-primary" style={{ marginTop: '12px', padding: '10px 16px', fontSize: '14px' }}>
              Copy Cover Letter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}