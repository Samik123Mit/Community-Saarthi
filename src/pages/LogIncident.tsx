import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import BangaloreMap from '../components/map/BangaloreMap';
import { Badge } from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';
import { useMLScore } from '../hooks/useMLScore';
import { useIncidents } from '../hooks/useIncidents';
import { useEvents } from '../context/EventsContext';
import { CORRIDORS } from '../data/corridors';
import { JUNCTIONS } from '../data/junctions';
import { estimateManpower } from '../utils/manpowerEstimator';
import type { IncidentCause, Incident, ImpactLevel } from '../types';

const CAUSES: { value: IncidentCause; label: string }[] = [
  { value: 'pothole', label: 'Pothole' },
  { value: 'water_leakage', label: 'Water Leakage' },
  { value: 'broken_streetlight', label: 'Broken Streetlight' },
  { value: 'garbage_dump', label: 'Garbage Dump' },
  { value: 'road_damage', label: 'Road Damage' },
  { value: 'drainage_issue', label: 'Drainage Issue' },
  { value: 'public_safety', label: 'Public Safety Hazard' },
  { value: 'encroachment', label: 'Encroachment' },
  { value: 'other', label: 'Other' },
];

function generateId() {
  return 'CSID' + String(Math.floor(10000 + Math.random() * 90000));
}

export default function LogIncident() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { getScore } = useMLScore();
  const { addIncident } = useIncidents();
  const { events } = useEvents();
  const [step, setStep] = useState(1);
  const [clickPin, setClickPin] = useState<{ lat: number; lng: number } | null>(null);
  
  // Image Upload State
  const [imgPreview, setImgPreview] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const [form, setForm] = useState({
    cause: '' as IncidentCause | '',
    corridor: '',
    junction: '',
    address: '',
    direction: '',
    timeOfIncident: new Date().toISOString().slice(0, 16),
    description: '',
    requiresRoadClosure: false,
    lat: 12.9716,
    lng: 77.5946,
    image: '',
    mimeType: '',
    aiAnalysis: null as Incident['aiAnalysis'] | null,
  });

  const set = (key: string, val: unknown) => setForm(f => ({ ...f, [key]: val }));

  const scoreData = form.cause && form.corridor && form.timeOfIncident
    ? getScore(form.cause as IncidentCause, form.corridor, form.timeOfIncident, form.requiresRoadClosure)
    : null;

  const handleMapClick = (lat: number, lng: number) => {
    setClickPin({ lat, lng });
    set('lat', lat);
    set('lng', lng);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setImgPreview(previewUrl);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = (reader.result as string).split(',')[1];
      set('image', base64Data);
      set('mimeType', file.type);

      // Trigger Gemini API vision analysis
      setAiLoading(true);
      setAiError('');
      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64Data, mimeType: file.type })
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Failed to analyze image');
        }
        const data = await res.json();
        
        // Pre-fill form from Gemini response
        setForm(f => ({
          ...f,
          cause: (data.issue_type?.toLowerCase()?.replace(/\s+/g, '_') || 'other') as IncidentCause,
          description: data.summary || '',
          aiAnalysis: data,
          image: base64Data,
          mimeType: file.type
        }));
        showToast('Gemini Vision analysis completed successfully!', 'success');
      } catch (err: any) {
        console.error(err);
        setAiError(err.message || 'Gemini API not configured or connection failed');
        showToast('Gemini analysis failed. Please specify details manually.', 'info');
      } finally {
        setAiLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const nearbyEvents = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return events.filter(evt =>
      (evt.status === 'planned' || evt.status === 'active') &&
      (evt.date === today || Math.abs(new Date(evt.date).getTime() - Date.now()) < 3 * 24 * 60 * 60 * 1000) &&
      (form.corridor === '' || evt.affectedCorridors.some(c => c === form.corridor || form.corridor === ''))
    ).slice(0, 3);
  }, [form.corridor, events]);

  const handleSubmit = (isDraft: boolean) => {
    const now = new Date().toISOString();
    const incident: Incident = {
      id: generateId(),
      cause: form.cause as IncidentCause,
      corridor: form.corridor || 'Non-corridor',
      junction: form.junction,
      address: form.address,
      lat: form.lat,
      lng: form.lng,
      priority: form.aiAnalysis?.severity as any || scoreData?.level || 'Low',
      status: 'reported',
      requiresRoadClosure: form.requiresRoadClosure,
      description: form.description,
      direction: form.direction,
      timeOfIncident: form.timeOfIncident,
      createdAt: now,
      updatedAt: now,
      impactScore: form.aiAnalysis?.priority_score || scoreData?.score || 0,
      impactLevel: (form.aiAnalysis?.severity || scoreData?.level || 'Low') as ImpactLevel,
      officerNotes: [],
      mediaUrl: form.image ? `data:${form.mimeType};base64,${form.image}` : '',
      aiAnalysis: form.aiAnalysis || undefined,
      verificationCount: 0,
    };
    addIncident(incident);
    showToast(isDraft ? `Draft saved as ${incident.id}` : `Issue ${incident.id} reported successfully`, 'success');
    navigate('/');
  };

  const labelClass = 'block text-[12px] font-medium text-[var(--text-secondary)] mb-1';
  const inputClass = 'w-full border border-[var(--border)] bg-[var(--input-bg)] rounded-[6px] px-3 py-2 text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]';

  return (
    <div className="relative w-full" style={{ height: 'calc(100vh - 48px)' }}>
      {/* Map fills the entire content area */}
      <div className="absolute inset-0" style={{ zIndex: 0 }}>
        <BangaloreMap height="100%" interactive={true} onMapClick={handleMapClick} clickPin={clickPin} />
      </div>

      {/* Backdrop — darkens map behind panel */}
      <div
        className="fixed bg-black/20"
        style={{ top: 48, left: 240, right: 400, bottom: 0, zIndex: 40, pointerEvents: 'none' }}
      />

      {/* Slide-in panel — fixed so nothing clips it */}
      <div
        className="fixed top-0 right-0 bottom-0 bg-[var(--surface-2)] border-l border-[var(--border)] flex flex-col"
        style={{ width: 400, top: 48, zIndex: 50, boxShadow: '-2px 0 8px rgba(0,0,0,0.12)' }}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <div className="text-[15px] font-semibold text-[var(--text-primary)]">Report Issue</div>
          <div className="flex items-center gap-2 mt-2">
            {[1,2,3].map(s => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold ${step >= s ? 'bg-[var(--accent)] text-white' : 'bg-[var(--surface-3)] text-[var(--text-muted)] border border-[var(--border)]'}`}>{s}</div>
                {s < 3 && <div className={`h-0.5 w-8 ${step > s ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'}`} />}
              </div>
            ))}
            <span className="ml-2 text-[12px] text-[var(--text-muted)]">Step {step}/3</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {step === 1 && (
            <div className="space-y-4">
              {/* Image Uploader */}
              <div>
                <label className={labelClass}>Upload Issue Image *</label>
                <input type="file" accept="image/*" className={inputClass} onChange={handleImageChange} />
                {imgPreview && (
                  <img
                    src={imgPreview}
                    alt="Preview"
                    style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '6px', marginTop: '10px', border: '1px solid var(--border)' }}
                  />
                )}
              </div>

              {/* Gemini Progress and Error indicator */}
              {aiLoading && (
                <div style={{ background: 'var(--surface-3)', border: '1px solid var(--border)', borderRadius: '6px', padding: '12px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>🤖 Gemini Vision analyzing image...</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>Classifying issue category, severity, and resolution recommendation.</div>
                </div>
              )}

              {aiError && (
                <div style={{ background: 'rgba(176,58,46,0.08)', border: '1px solid rgba(176,58,46,0.25)', borderRadius: '6px', padding: '12px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--red)' }}>⚠️ Gemini Setup Required</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>{aiError}</div>
                </div>
              )}

              {/* Category */}
              <div>
                <label className={labelClass}>Issue Category *</label>
                <select className={inputClass} value={form.cause} onChange={e => set('cause', e.target.value)}>
                  <option value="">Select category</option>
                  {CAUSES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>

              {/* Corridor */}
              <div>
                <label className={labelClass}>Corridor / Ward Area *</label>
                <select className={inputClass} value={form.corridor} onChange={e => set('corridor', e.target.value)}>
                  <option value="">Select ward corridor</option>
                  {CORRIDORS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              
              <div>
                <label className={labelClass}>Junction / Landmark</label>
                <select className={inputClass} value={form.junction} onChange={e => set('junction', e.target.value)}>
                  <option value="">Select landmark</option>
                  {JUNCTIONS.map(j => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>

              <div>
                <label className={labelClass}>Address</label>
                <input className={inputClass} value={form.address} onChange={e => set('address', e.target.value)} placeholder="e.g. Richmond Road, Ward 5" />
              </div>

              <div>
                <label className={labelClass}>Time of Issue *</label>
                <input type="datetime-local" className={inputClass} value={form.timeOfIncident} onChange={e => set('timeOfIncident', e.target.value)} />
              </div>

              <div className="text-[12px] text-[var(--nav-active-text)] bg-[var(--nav-active-bg)] border border-[var(--section-events-border)] rounded p-2">
                Click on the map to pin the issue location
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Description *</label>
                <textarea
                  className={`${inputClass} resize-none`}
                  rows={4}
                  value={form.description}
                  onChange={e => set('description', e.target.value)}
                  placeholder="Describe the community issue..."
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="roadClosure"
                  checked={form.requiresRoadClosure}
                  onChange={e => set('requiresRoadClosure', e.target.checked)}
                  className="w-4 h-4"
                />
                <label htmlFor="roadClosure" className="text-[13px] text-[var(--text-primary)]">Requires Road / Lane Closure</label>
              </div>

              {/* Gemini AI Assessment card */}
              {form.aiAnalysis && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(66, 133, 244, 0.04), rgba(147, 51, 234, 0.04))',
                  border: '1px solid rgba(147, 51, 234, 0.25)',
                  borderRadius: '8px',
                  padding: '14px',
                  marginTop: '12px'
                }}>
                  <div style={{ fontSize: '10px', color: '#A855F7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                    🤖 Powered by Google Gemini
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    AI Classification: {form.aiAnalysis.issue_type}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {form.aiAnalysis.summary}
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px', fontSize: '11px' }}>
                    <div style={{ background: 'var(--surface-3)', padding: '6px 8px', borderRadius: '4px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>AI Severity</span>
                      <strong style={{ color: 'var(--text-primary)', display: 'block', marginTop: '2px' }}>{form.aiAnalysis.severity}</strong>
                    </div>
                    <div style={{ background: 'var(--surface-3)', padding: '6px 8px', borderRadius: '4px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>AI Department</span>
                      <strong style={{ color: 'var(--text-primary)', display: 'block', marginTop: '2px' }}>{form.aiAnalysis.department}</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="text-[14px] font-semibold text-[var(--text-primary)] mb-3">AI Resolution Recommendations</div>

              {form.aiAnalysis ? (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(66, 133, 244, 0.04), rgba(147, 51, 234, 0.04))',
                  border: '1px solid rgba(147, 51, 234, 0.25)',
                  borderRadius: '8px',
                  padding: '14px'
                }}>
                  <div style={{ fontSize: '10px', color: '#A855F7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                    🤖 Gemini Resolution Action
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 600, lineHeight: 1.4 }}>
                    {form.aiAnalysis.recommendation}
                  </div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '12px', borderTop: '1px solid var(--border)', paddingTop: '10px', fontSize: '11px' }}>
                    <div>
                      <span style={{ color: 'var(--text-secondary)' }}>Priority Score</span>
                      <strong style={{ color: 'var(--accent)', display: 'block', fontSize: '14px', marginTop: '2px' }}>{form.aiAnalysis.priority_score}/100</strong>
                    </div>
                    <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Severity</span>
                      <strong style={{ color: 'var(--text-primary)', display: 'block', fontSize: '12px', marginTop: '2px' }}>{form.aiAnalysis.severity}</strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  No AI Analysis available. Run analysis in Step 1 by uploading an image.
                </div>
              )}

              {/* Impact clearance estimates */}
              {scoreData && (
                <>
                  {[
                    { label: 'Overall Impact', value: form.aiAnalysis?.priority_score || scoreData.score },
                    { label: 'Infrastructure Damage', value: Math.round((form.aiAnalysis?.priority_score || scoreData.score) * 0.85) },
                    { label: 'Resolution Urgency', value: Math.round((form.aiAnalysis?.priority_score || scoreData.score) * 0.9) },
                  ].map(bar => (
                    <div key={bar.label}>
                      <div className="flex justify-between text-[12px] text-[var(--text-secondary)] mb-1">
                        <span>{bar.label}</span>
                        <span className="font-medium text-[var(--text-primary)]">{bar.value}/100</span>
                      </div>
                      <div className="h-2 bg-[var(--surface-3)] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${bar.value}%`,
                            background: bar.value >= 80 ? 'var(--red)' : bar.value >= 50 ? 'var(--amber)' : 'var(--green)'
                          }}
                        />
                      </div>
                    </div>
                  ))}

                  <div className="bg-[var(--surface-3)] rounded-[6px] p-3 space-y-2 mt-4">
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[var(--text-secondary)]">Est. Resolution Time</span>
                      <span className="font-medium text-[var(--text-primary)]">
                        {form.aiAnalysis?.issue_type?.includes('Streetlight') ? '24 hours' : scoreData.clearance}
                      </span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[var(--text-secondary)]">Suggested Manpower</span>
                      <span className="font-medium text-[var(--text-primary)] text-right text-[12px]">
                        {estimateManpower((form.aiAnalysis?.severity || scoreData.level) as ImpactLevel, form.requiresRoadClosure)}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[var(--border)] flex gap-3">
          {step > 1 && (
            <button
              onClick={() => setStep(s => s - 1)}
              className="px-4 py-2 text-[13px] border border-[var(--border)] rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--surface-3)]"
            >Back</button>
          )}
          {step < 3 && (
            <button
              onClick={() => setStep(s => s + 1)}
              className="flex-1 px-4 py-2 text-[13px] bg-[var(--accent)] text-white rounded-[6px] hover:bg-[var(--accent-hover)] font-medium"
              disabled={!form.cause || !form.corridor}
            >Next</button>
          )}
          {step === 3 && (
            <>
              <button
                onClick={() => handleSubmit(false)}
                className="flex-1 px-4 py-2 text-[13px] bg-[var(--accent)] text-white rounded-[6px] hover:bg-[var(--accent-hover)] font-medium"
              >Report Issue</button>
              <button
                onClick={() => handleSubmit(true)}
                className="px-4 py-2 text-[13px] border border-[var(--border)] rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--surface-3)]"
              >Save Draft</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
