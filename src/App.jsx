import { useEffect, useMemo, useState } from 'react';
import {
  adminCloseComplaint,
  adminDashboard,
  assignComplaint,
  closeComplaint,
  createComplaint,
  getApiUrl,
  listComplaints,
  login,
  staffComplaints,
  staffDashboard,
  submitFeedback,
} from './services/api';

function Status({ message, kind }) {
  if (!message) return null;
  return <div className={`status ${kind}`}>{message}</div>;
}

const SUBJECT_OPTIONS = [
  'Login Issue',
  'Password Reset',
  'Access Request',
  'Data Correction',
  'Email/Notification',
  'Performance/Speed',
  'UI/Display',
  'Other',
];

export default function App() {
  const [token, setToken] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState({ message: '', kind: 'info' });
  const [complaints, setComplaints] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);
  const [staffId, setStaffId] = useState('');
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [portal, setPortal] = useState('employee'); // employee | admin | staff
  const [subjectChoice, setSubjectChoice] = useState(SUBJECT_OPTIONS[0]);
  const [customSubject, setCustomSubject] = useState('');
  const [page, setPage] = useState(1);
  const [subTabs, setSubTabs] = useState({
    employee: 'complaints', // complaints | feedback
    admin: 'all', // all | assign | close | dashboard
    staff: 'assigned', // assigned | close | dashboard
  });
  const pageSize = 8;

  const apiUrl = useMemo(() => getApiUrl(), []);
  const totalPages = Math.max(1, Math.ceil((complaints?.length || 0) / pageSize));
  const pagedComplaints = useMemo(() => {
    const start = (page - 1) * pageSize;
    return complaints.slice(start, start + pageSize);
  }, [complaints, page]);

  useEffect(() => {
    const saved = localStorage.getItem('auth');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setToken(parsed.token || '');
        setRole(parsed.role || '');
        setStaffId(parsed.staffId || '');
      } catch {
        /* ignore */
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('auth', JSON.stringify({ token, role, staffId }));
  }, [token, role, staffId]);

  useEffect(() => {
    handleListComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [totalPages, page]);

  const showStatus = (message, kind = 'info') => {
    setStatus({ message, kind });
    setTimeout(() => setStatus({ message: '', kind: 'info' }), 4000);
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const selectedRole = form.get('role');
    const email = form.get('email');

    try {
      const res = await login(selectedRole, selectedRole === 'staff' ? email : undefined);
      setToken(res.token);
      setRole(selectedRole);
      showStatus('Logged in successfully', 'success');
    } catch (err) {
      showStatus(err.message, 'error');
    }
  };

  const handleCreateComplaint = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const finalSubject = subjectChoice === 'Other' ? customSubject : subjectChoice;
    form.set('subject', finalSubject);

    if (!finalSubject || finalSubject.trim().length < 3) {
      showStatus('Subject is required', 'error');
      return;
    }

    try {
      const res = await createComplaint(form);
      showStatus(`Complaint created with id ${res.id}`, 'success');
      event.currentTarget.reset();
      setShowComplaintModal(false);
      setSubjectChoice(SUBJECT_OPTIONS[0]);
      setCustomSubject('');
      handleListComplaints();
    } catch (err) {
      showStatus(err.message, 'error');
    }
  };

  const handleListComplaints = async () => {
    try {
      const res = await listComplaints();
      setComplaints(res);
    } catch (err) {
      showStatus(err.message, 'error');
    }
  };

  const handleAssign = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await assignComplaint(form.get('complaintId'), form.get('assignedTo'), token);
      showStatus('Complaint assigned', 'success');
      event.currentTarget.reset();
      handleListComplaints();
    } catch (err) {
      showStatus(err.message, 'error');
    }
  };

  const handleClose = async (event, isAdmin = false) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const id = form.get('complaintId');
    const resolution = form.get('resolution');
    try {
      if (isAdmin) {
        await adminCloseComplaint(id, resolution, token);
      } else {
        await closeComplaint(id, resolution, token);
      }
      showStatus('Complaint closed', 'success');
      event.currentTarget.reset();
      handleListComplaints();
    } catch (err) {
      showStatus(err.message, 'error');
    }
  };

  const handleFeedback = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const id = form.get('complaintId');
    const satisfied = form.get('satisfied') === 'true';
    const reason = form.get('reason');

    try {
      await submitFeedback(id, { satisfied, reason });
      showStatus('Feedback sent', 'success');
      event.currentTarget.reset();
      setShowFeedbackModal(false);
      handleListComplaints();
    } catch (err) {
      showStatus(err.message, 'error');
    }
  };

  const handleStaffComplaints = async (event) => {
    event.preventDefault();
    const id = staffId;
    try {
      const res = await staffComplaints(id, token);
      setComplaints(res);
      showStatus('Staff complaints fetched', 'success');
    } catch (err) {
      showStatus(err.message, 'error');
    }
  };

  const handleDashboard = async (which) => {
    try {
      const res = which === 'admin' ? await adminDashboard(token) : await staffDashboard(token);
      setDashboardData(res);
      showStatus('Dashboard data loaded', 'success');
    } catch (err) {
      showStatus(err.message, 'error');
    }
  };

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" />
          <div>
            <div className="brand-title">Complaint Portal</div>
            <div className="brand-sub">Backend: {apiUrl}</div>
          </div>
        </div>
        <div className="user-chip">
          <div className="chip-role">{role || 'not logged in'}</div>
          <div className="chip-token">{token || 'token not set'}</div>
        </div>
      </header>

      <main className="page wide">
        <div className="tabs">
          <button className={`tab ${portal === 'employee' ? 'active' : ''}`} onClick={() => setPortal('employee')}>
            Employee
          </button>
          <button className={`tab ${portal === 'admin' ? 'active' : ''}`} onClick={() => setPortal('admin')}>
            Admin
          </button>
          <button className={`tab ${portal === 'staff' ? 'active' : ''}`} onClick={() => setPortal('staff')}>
            Staff
          </button>
        </div>

        <div className="toolbar">
          <div className="toolbar-left">
            <button className="btn ghost" onClick={handleListComplaints}>
              Refresh
            </button>
          </div>
          <form className="inline" onSubmit={handleLogin}>
            <select name="role" defaultValue={role || 'admin'} required>
              <option value="admin">admin</option>
              <option value="staff">staff</option>
            </select>
            <input name="email" type="email" placeholder="staff email (for staff login)" />
            <button type="submit" className="btn muted">Login</button>
          </form>
        </div>

        <Status message={status.message} kind={status.kind} />

        {/* Employee */}
        {portal === 'employee' && (
          <>
            <div className="subtabs">
              <button
                className={`tab ${subTabs.employee === 'complaints' ? 'active' : ''}`}
                onClick={() => setSubTabs((s) => ({ ...s, employee: 'complaints' }))}
              >
                Complaints
              </button>
              <button
                className={`tab ${subTabs.employee === 'feedback' ? 'active' : ''}`}
                onClick={() => setSubTabs((s) => ({ ...s, employee: 'feedback' }))}
              >
                Feedback
              </button>
            </div>

            {subTabs.employee === 'complaints' && (
              <section className="card table-card">
                <div className="card-head">
                  <div>
                    <h2>Complaints</h2>
                    <p className="muted">Your complaints with status, resolution, feedback</p>
                  </div>
                  <div className="card-actions">
                    <button className="btn primary" onClick={() => setShowComplaintModal(true)}>
                      Create
                    </button>
                  </div>
                </div>
                <ComplaintTable complaints={pagedComplaints} roleView={portal} />
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPrev={() => setPage((p) => Math.max(1, p - 1))}
                  onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
                />
              </section>
            )}

            {subTabs.employee === 'feedback' && (
              <section className="card">
                <div className="card-head">
                  <div>
                    <h2>Feedback</h2>
                    <p className="muted">Submit feedback for a resolved complaint</p>
                  </div>
                  <div className="card-actions">
                    <button className="btn primary" onClick={() => setShowFeedbackModal(true)}>Add Feedback</button>
                  </div>
                </div>
                <form onSubmit={handleFeedback} className="stack">
                  <label>
                    Complaint ID
                    <input name="complaintId" required />
                  </label>
                  <label>
                    Satisfied?
                    <select name="satisfied" defaultValue="true">
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </label>
                  <label>
                    Reason (optional)
                    <textarea name="reason" rows="2" />
                  </label>
                  <div className="actions">
                    <button type="submit" className="btn primary">Submit</button>
                  </div>
                </form>
              </section>
            )}
          </>
        )}

        {/* Admin */}
        {portal === 'admin' && (
          <>
            <div className="subtabs">
              <button
                className={`tab ${subTabs.admin === 'all' ? 'active' : ''}`}
                onClick={() => setSubTabs((s) => ({ ...s, admin: 'all' }))}
              >
                All Complaints
              </button>
              <button
                className={`tab ${subTabs.admin === 'assign' ? 'active' : ''}`}
                onClick={() => setSubTabs((s) => ({ ...s, admin: 'assign' }))}
              >
                Assign
              </button>
              <button
                className={`tab ${subTabs.admin === 'close' ? 'active' : ''}`}
                onClick={() => setSubTabs((s) => ({ ...s, admin: 'close' }))}
              >
                Admin Close
              </button>
              <button
                className={`tab ${subTabs.admin === 'dashboard' ? 'active' : ''}`}
                onClick={() => setSubTabs((s) => ({ ...s, admin: 'dashboard' }))}
              >
                Dashboard
              </button>
            </div>

            {subTabs.admin === 'all' && (
              <section className="card table-card">
                <div className="card-head">
                  <div>
                    <h2>All Complaints</h2>
                    <p className="muted">Assign, close, and monitor</p>
                  </div>
                  <div className="card-actions">
                    <button className="btn primary" onClick={() => setShowComplaintModal(true)}>Create</button>
                  </div>
                </div>
                <ComplaintTable complaints={pagedComplaints} roleView={portal} />
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPrev={() => setPage((p) => Math.max(1, p - 1))}
                  onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
                />
              </section>
            )}

            {subTabs.admin === 'assign' && (
              <section className="card">
                <h3>Assign Complaint</h3>
                <form onSubmit={handleAssign} className="stack">
                  <label>
                    Complaint ID
                    <input name="complaintId" required />
                  </label>
                  <label>
                    Assign to staff ID
                    <input name="assignedTo" required />
                  </label>
                  <button type="submit" className="btn primary" disabled={!token}>Assign</button>
                </form>
              </section>
            )}

            {subTabs.admin === 'close' && (
              <section className="card">
                <h3>Admin Close Complaint</h3>
                <form onSubmit={(e) => handleClose(e, true)} className="stack">
                  <label>
                    Complaint ID
                    <input name="complaintId" required />
                  </label>
                  <label>
                    Resolution
                    <textarea name="resolution" rows="2" required />
                  </label>
                  <button type="submit" className="btn primary" disabled={!token}>Admin close</button>
                </form>
              </section>
            )}

            {subTabs.admin === 'dashboard' && (
              <section className="card">
                <h3>Admin Dashboard</h3>
                <div className="actions">
                  <button onClick={() => handleDashboard('admin')} className="btn muted" disabled={!token}>
                    Load dashboard
                  </button>
                </div>
                {dashboardData && (
                  <pre className="pre">{JSON.stringify(dashboardData, null, 2)}</pre>
                )}
              </section>
            )}
          </>
        )}

        {/* Staff */}
        {portal === 'staff' && (
          <>
            <div className="subtabs">
              <button
                className={`tab ${subTabs.staff === 'assigned' ? 'active' : ''}`}
                onClick={() => setSubTabs((s) => ({ ...s, staff: 'assigned' }))}
              >
                Assigned Complaints
              </button>
              <button
                className={`tab ${subTabs.staff === 'close' ? 'active' : ''}`}
                onClick={() => setSubTabs((s) => ({ ...s, staff: 'close' }))}
              >
                Close Complaint
              </button>
              <button
                className={`tab ${subTabs.staff === 'dashboard' ? 'active' : ''}`}
                onClick={() => setSubTabs((s) => ({ ...s, staff: 'dashboard' }))}
              >
                Dashboard
              </button>
            </div>

            {subTabs.staff === 'assigned' && (
              <section className="card table-card">
                <div className="card-head">
                  <div>
                    <h2>Assigned Complaints</h2>
                    <p className="muted">Close with resolution and view status</p>
                  </div>
                  <div className="card-actions">
                    <button className="btn muted" onClick={handleStaffComplaints} disabled={!token}>Reload</button>
                  </div>
                </div>
                <ComplaintTable complaints={pagedComplaints} roleView={portal} />
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPrev={() => setPage((p) => Math.max(1, p - 1))}
                  onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
                />
              </section>
            )}

            {subTabs.staff === 'close' && (
              <section className="card">
                <h3>Close Complaint (staff)</h3>
                <form onSubmit={(e) => handleClose(e, false)} className="stack">
                  <label>
                    Complaint ID
                    <input name="complaintId" required />
                  </label>
                  <label>
                    Resolution
                    <textarea name="resolution" rows="2" required />
                  </label>
                  <button type="submit" className="btn primary" disabled={!token}>Close</button>
                </form>
              </section>
            )}

            {subTabs.staff === 'dashboard' && (
              <section className="card">
                <h3>Staff Dashboard</h3>
                <div className="actions">
                  <button onClick={() => handleDashboard('staff')} className="btn muted" disabled={!token}>
                    Load dashboard
                  </button>
                </div>
                {dashboardData && (
                  <pre className="pre">{JSON.stringify(dashboardData, null, 2)}</pre>
                )}
              </section>
            )}
          </>
        )}
      </main>

      {showComplaintModal && (
        <Modal title="Create Complaint" onClose={() => setShowComplaintModal(false)}>
          <form onSubmit={handleCreateComplaint} className="stack">
            <label>
              Name
              <input name="name" required />
            </label>
            <label>
              Email
              <input name="email" type="email" required />
            </label>
            <label>
              Subject
              <select
                name="subject"
                value={subjectChoice}
                onChange={(e) => setSubjectChoice(e.target.value)}
                required
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            {subjectChoice === 'Other' && (
              <label>
                Custom subject
                <input
                  name="customSubject"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="Enter subject"
                  required
                />
              </label>
            )}
            <label>
              Message
              <textarea name="message" rows="3" required />
            </label>
            <label>
              Priority
              <select name="priority" required>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <label>
              Screenshot (PNG/JPEG, optional)
              <input name="screenshot" type="file" accept="image/png,image/jpeg" />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setShowComplaintModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn primary">Submit</button>
            </div>
          </form>
        </Modal>
      )}

      {showFeedbackModal && (
        <Modal title="Add Feedback" onClose={() => setShowFeedbackModal(false)}>
          <form onSubmit={handleFeedback} className="stack">
            <label>
              Complaint ID
              <input name="complaintId" required />
            </label>
            <label>
              Satisfied?
              <select name="satisfied" defaultValue="true">
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </label>
            <label>
              Reason (optional)
              <textarea name="reason" rows="2" />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setShowFeedbackModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn primary">Submit</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function ComplaintTable({ complaints, roleView }) {
  const cols = roleView === 'staff' ? 8 : 7;
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Subject</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Assigned To</th>
            <th>Resolution</th>
            <th>Feedback</th>
            {roleView === 'staff' && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {!complaints?.length && (
            <tr className="empty-row">
              <td colSpan={cols}>No rows</td>
            </tr>
          )}
          {complaints.map((c) => (
            <tr key={c.id}>
              <td>#{c.id}</td>
              <td>
                <div className="cell-main">{c.subject}</div>
                <div className="cell-sub">{c.email}</div>
              </td>
              <td><span className={`pill ${c.priority}`}>{c.priority}</span></td>
              <td><span className={`pill ${c.status}`}>{c.status}</span></td>
              <td className="muted">{c.assigned_to ?? '—'}</td>
              <td className="muted">{c.resolution ?? '—'}</td>
              <td className="muted">{c.feedback_reason ?? '—'}</td>
              {roleView === 'staff' && (
                <td className="muted">Use Close form</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn ghost small" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Pagination({ page, totalPages, onPrev, onNext }) {
  return (
    <div className="pagination">
      <button className="page-btn" onClick={onPrev} disabled={page <= 1}>
        ‹
      </button>
      <span className="page-num">{page}</span>
      <button className="page-btn" onClick={onNext} disabled={page >= totalPages}>
        ›
      </button>
    </div>
  );
}

