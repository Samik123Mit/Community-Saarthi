import { lazy, Suspense, useState, type ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useIncidents } from '../hooks/useIncidents';
import { Badge } from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';
import type { IncidentStatus, Priority } from '../types';

const BangaloreMap = lazy(() => import('../components/map/BangaloreMap'));

const CAUSE_LABELS: Record<string, string> = {
  pothole: 'Pothole',
  water_leakage: 'Water Leakage',
  broken_streetlight: 'Broken Streetlight',
  garbage_dump: 'Garbage Dump',
  road_damage: 'Road Damage',
  drainage_issue: 'Drainage Issue',
  public_safety: 'Public Safety Hazard',
  encroachment: 'Encroachment',
  other: 'Other',
};

const STATUS_LABELS: Record<string, string> = {
  reported: 'Reported',
  verified: 'Verified',
  in_progress: 'In Progress',
  resolved: 'Resolved',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-[6px] p-5 mb-4 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
      <div className="text-[13px] font-semibold text-[var(--text-primary)] mb-3 pb-2 border-b border-[var(--border)]">{title}</div>
      {children}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex gap-4 py-2 border-b border-[var(--border)] last:border-0">
      <span className="text-[12px] text-[var(--text-secondary)] w-36 flex-shrink-0">{label}</span>
      <span className="text-[13px] text-[var(--text-primary)] font-medium">{value}</span>
    </div>
  );
}

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { incidents, updateIncident, verifyIncident } = useIncidents();
  const incident = incidents.find(i => i.id === id);

  const [activeMediaTab, setActiveMediaTab] = useState<'before' | 'after'>('before');
  const [noteText, setNoteText] = useState('');

  if (!incident) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="text-[24px] font-semibold text-[var(--text-primary)]">Issue Not Found</div>
          <button onClick={() => navigate('/')} className="mt-4 px-4 py-2 bg-[var(--accent)] text-white rounded-[6px] text-[13px] hover:bg-[var(--accent-hover)]">Back to Dashboard</button>
        </div>
      </div>
    );
  }

  const handleVerify = () => {
    verifyIncident(incident.id);
    showToast('Verification vote recorded!', 'success');
  };

  const handleStatusChange = (newStatus: IncidentStatus) => {
    const now = new Date().toISOString();
    updateIncident(incident.id, {
      status: newStatus,
      updatedAt: now,
      resolvedAt: newStatus === 'resolved' ? now : undefined,
      resolutionTimeMin: newStatus === 'resolved' ? 2215 : undefined, // demo simulation time
    });
    showToast(`Status updated to ${STATUS_LABELS[newStatus]}`, 'success');
  };

  const handleAddNote = () => {
    if (!noteText.trim()) return;
    const newNote = {
      text: noteText.trim(),
      timestamp: new Date().toISOString(),
      author: 'City Official',
    };
    updateIncident(incident.id, {
      officerNotes: [...incident.officerNotes, newNote],
    });
    setNoteText('');
    showToast('Resolution log note added', 'success');
  };

  // Determine timeline step index
  const statusSteps: IncidentStatus[] = ['reported', 'verified', 'in_progress', 'resolved'];
  const currentStepIndex = statusSteps.indexOf(incident.status);

  return (
    <div className="overflow-y-auto h-full" style={{ background: 'var(--bg)' }}>
      <div className="max-w-4xl mx-auto px-6 py-6">
        {/* Back */}
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)] hover:text-[var(--accent)] mb-4">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          Back to Dashboard
        </button>

        {/* Overview Header */}
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-[6px] p-6 mb-4 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[20px] font-bold text-[var(--text-primary)]">{incident.id}</span>
                <Badge variant={incident.priority.toLowerCase() as 'high'|'medium'|'low'}>{incident.priority} Severity</Badge>
                <Badge variant={incident.status === 'resolved' ? 'resolved' : incident.status === 'in_progress' ? 'closed' : 'active'}>{STATUS_LABELS[incident.status]}</Badge>
              </div>
              <div className="text-[16px] font-semibold text-[var(--text-secondary)] mt-1">{CAUSE_LABELS[incident.cause] || incident.cause}</div>
              <div className="text-[12px] text-[var(--text-muted)] mt-1">Reported on: {new Date(incident.timeOfIncident).toLocaleString()}</div>
            </div>
            
            {/* Quick Actions (Verify / Status) */}
            <div className="flex flex-col gap-2 min-w-[200px]">
              <div className="flex items-center justify-between gap-3 p-2 bg-[var(--surface-3)] border border-[var(--border)] rounded-[4px]">
                <span className="text-[12px] text-[var(--text-secondary)] font-medium">Verifications: {incident.verificationCount}</span>
                <button
                  onClick={handleVerify}
                  className="px-3 py-1 bg-[var(--accent)] text-white text-[11px] font-semibold rounded hover:bg-[var(--accent-hover)] transition-colors flex items-center gap-1"
                >
                  👍 Verify
                </button>
              </div>
              
              <div className="flex items-center justify-between gap-3 p-2 bg-[var(--surface-3)] border border-[var(--border)] rounded-[4px]">
                <span className="text-[12px] text-[var(--text-secondary)] font-medium">Change Status:</span>
                <select
                  value={incident.status}
                  onChange={(e) => handleStatusChange(e.target.value as IncidentStatus)}
                  className="bg-[var(--card-bg)] text-[12px] text-[var(--text-primary)] border border-[var(--border)] rounded px-1.5 py-0.5 focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="reported">Reported</option>
                  <option value="verified">Verified</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>
          </div>

          {/* 4-State Visual Timeline */}
          <div className="mt-6 pt-4 border-t border-[var(--border)]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-muted)] mb-2 px-1">
              <span>Reported</span>
              <span>Community Verified</span>
              <span>In Progress</span>
              <span>Resolved</span>
            </div>
            <div className="flex items-center relative w-full h-2 bg-[var(--border)] rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-green-500 transition-all duration-500" 
                style={{ width: `${(currentStepIndex / 3) * 100}%` }}
              />
            </div>
            <div className="flex justify-between items-center mt-2 px-2">
              {statusSteps.map((step, idx) => (
                <div 
                  key={step} 
                  className={`w-3.5 h-3.5 rounded-full border-2 -mt-4.5 z-10 flex items-center justify-center transition-all ${
                    idx <= currentStepIndex 
                      ? 'bg-green-500 border-white scale-110 shadow-sm' 
                      : 'bg-[var(--card-bg)] border-[var(--border)]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Media / Before/After Resolution proof */}
        <Section title="Media & Resolution Proof">
          {incident.mediaUrl ? (
            <div>
              {/* Tabs for Before/After if resolved and after image exists */}
              {incident.resolvedMediaUrl && incident.status === 'resolved' ? (
                <div className="flex gap-2 mb-3">
                  <button
                    onClick={() => setActiveMediaTab('before')}
                    className={`px-3 py-1.5 text-[12px] font-semibold rounded transition-colors ${
                      activeMediaTab === 'before'
                        ? 'bg-[#B03A2E] text-white'
                        : 'bg-[var(--surface-3)] text-[var(--text-secondary)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    Before Resolution
                  </button>
                  <button
                    onClick={() => setActiveMediaTab('after')}
                    className={`px-3 py-1.5 text-[12px] font-semibold rounded transition-colors ${
                      activeMediaTab === 'after'
                        ? 'bg-[#27AE60] text-white'
                        : 'bg-[var(--surface-3)] text-[var(--text-secondary)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    After Resolution (Verified)
                  </button>
                </div>
              ) : null}

              {/* Render Image */}
              <div className="relative rounded-[6px] overflow-hidden border border-[var(--border)] bg-black/10 max-h-[350px] flex items-center justify-center">
                {incident.resolvedMediaUrl && incident.status === 'resolved' && activeMediaTab === 'after' ? (
                  <img
                    src={incident.resolvedMediaUrl}
                    alt="After Resolution Proof"
                    className="max-h-[350px] w-full object-cover"
                  />
                ) : (
                  <img
                    src={incident.mediaUrl}
                    alt="Before Resolution State"
                    className="max-h-[350px] w-full object-cover"
                  />
                )}
                <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded font-mono">
                  {incident.resolvedMediaUrl && incident.status === 'resolved' && activeMediaTab === 'after' ? 'Resolution Proof' : 'Original Report'}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center border border-dashed border-[var(--border)] rounded-[6px] text-[12px] text-[var(--text-muted)] bg-[var(--surface-2)]">
              No photo/video media attached to this issue.
            </div>
          )}
        </Section>

        {/* Gemini AI Assessment */}
        <Section title="Powered by Google Gemini — AI Assistant Diagnosis">
          {incident.aiAnalysis ? (
            <div className="bg-[var(--surface-3)] border border-[#2E86C1]/20 rounded-[6px] p-4">
              <div className="flex items-center gap-1.5 text-[#2E86C1] font-semibold text-[13px] mb-3">
                <svg className="animate-pulse" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="12 2 2 22 22 22"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                AI Categorization & Action Plan
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 mb-3">
                <div className="text-[12px]"><span className="text-[var(--text-secondary)] font-medium">Issue Class:</span> <span className="font-semibold text-[var(--text-primary)]">{incident.aiAnalysis.issue_type}</span></div>
                <div className="text-[12px]"><span className="text-[var(--text-secondary)] font-medium">AI Priority Score:</span> <span className="font-semibold text-red-500">{incident.aiAnalysis.priority_score}/100</span></div>
                <div className="text-[12px]"><span className="text-[var(--text-secondary)] font-medium">Assigned Department:</span> <span className="font-semibold text-[var(--text-primary)]">{incident.aiAnalysis.department}</span></div>
                <div className="text-[12px]"><span className="text-[var(--text-secondary)] font-medium">Severity Confidence:</span> <span className="font-semibold text-[var(--text-primary)]">{incident.aiAnalysis.severity}</span></div>
              </div>

              <div className="border-t border-[var(--border)] pt-2.5 mt-2.5">
                <div className="text-[12px] font-semibold text-[var(--text-primary)] mb-1">AI Recommendation:</div>
                <div className="text-[12px] text-[var(--text-secondary)] bg-[var(--card-bg)] border border-[var(--border)] rounded p-2.5 leading-relaxed font-mono italic">
                  "{incident.aiAnalysis.recommendation}"
                </div>
              </div>
            </div>
          ) : (
            <div className="py-4 text-center border border-dashed border-[#2E86C1]/20 rounded-[6px] text-[12px] text-[var(--text-muted)] bg-[var(--surface-3)]">
              This issue was submitted manually without image analysis. Select an image during submission to trigger Gemini Vision classification.
            </div>
          )}
        </Section>

        {/* Location Details & Map */}
        <Section title="Location & Dispatch Route">
          <InfoRow label="Ward / Corridor" value={incident.corridor} />
          {incident.junction && <InfoRow label="Junction Point" value={incident.junction} />}
          <InfoRow label="Exact Address" value={incident.address} />
          {incident.direction && <InfoRow label="Direction of Travel" value={incident.direction} />}
          <div className="mt-3 rounded-[6px] overflow-hidden border border-[var(--border)]" style={{ height: 200 }}>
            <Suspense fallback={<div className="h-full bg-[var(--surface-2)] flex items-center justify-center text-[13px] text-[var(--text-muted)]">Loading map...</div>}>
              <BangaloreMap
                incidents={[incident]}
                height="200px"
                interactive={false}
              />
            </Suspense>
          </div>
        </Section>

        {/* Description & Impact */}
        <Section title="Citizen Report Details">
          <div className="text-[13px] text-[var(--text-primary)] font-medium mb-3 bg-[var(--surface-3)] border border-[var(--border)] p-3.5 rounded-[6px] leading-relaxed">
            "{incident.description || 'No description provided.'}"
          </div>
          <InfoRow label="Impact Priority Score" value={`${incident.impactScore}/100`} />
          <InfoRow label="Public Hazard Level" value={<Badge variant={incident.priority.toLowerCase() as 'high'|'medium'|'low'}>{incident.priority}</Badge>} />
          <InfoRow label="Road Blockage" value={incident.requiresRoadClosure ? 'Requires Full/Partial Closure' : 'No Closure Needed'} />
        </Section>

        {/* Resolution Logs / Officer Notes */}
        <Section title="Issue Resolution Logs & Notes">
          {incident.officerNotes.length === 0 ? (
            <div className="text-[13px] text-[var(--text-muted)] mb-4">No logs added yet.</div>
          ) : (
            <div className="space-y-3 mb-4">
              {incident.officerNotes.map((note, i) => (
                <div key={i} className="border border-[var(--border)] bg-[var(--surface-2)] rounded-[4px] p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[12px] font-bold text-[var(--text-primary)]">{note.author}</span>
                    <span className="text-[11px] text-[var(--text-muted)]">{new Date(note.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-[13px] text-[var(--text-secondary)] whitespace-pre-wrap">{note.text}</p>
                </div>
              ))}
            </div>
          )}

          {/* Add note input */}
          <div className="flex gap-2 border-t border-[var(--border)] pt-4 mt-2">
            <input
              type="text"
              placeholder="Log an action taken or note..."
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
              className="flex-grow border border-[var(--border)] bg-[var(--surface-2)] rounded px-3 py-1.5 text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              onClick={handleAddNote}
              className="px-4 py-1.5 bg-[#2E86C1] text-white text-[13px] font-semibold rounded hover:bg-[#1F51C6] transition-colors"
            >
              Add Log
            </button>
          </div>
        </Section>
      </div>
    </div>
  );
}
