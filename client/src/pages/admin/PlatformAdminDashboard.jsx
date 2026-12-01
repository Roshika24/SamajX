import { useCallback, useEffect, useState } from 'react';
import { api } from '../../utils/api';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';


function DonutChart({ title, total, segments }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = Number(total) || 0;
  let offset = 0;

  return (
    <Card>
      <h3 style={{
        margin: '0 0 16px',
        fontSize: 'var(--text-lg)',
        color: 'var(--color-ink)',
      }}>
        {title}
      </h3>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        flexWrap: 'wrap',
      }}>
        <div style={{ position: 'relative', width: 150, height: 150, flexShrink: 0 }}>
          <svg viewBox="0 0 100 100" width="150" height="150">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="var(--color-surface-sunken)"
              strokeWidth="12"
            />

            {safeTotal > 0 && segments.map((segment, index) => {
              const value = Number(segment.value) || 0;
              const length = (value / safeTotal) * circumference;
              const currentOffset = offset;
              offset += length;

              if (value <= 0) return null;

              return (
                <circle
                  key={segment.label}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="12"
                  strokeDasharray={`${length} ${circumference}`}
                  strokeDashoffset={-currentOffset}
                  transform="rotate(-90 50 50)"
                />
              );
            })}
          </svg>

          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'center',
            textAlign: 'center',
          }}>
            <strong style={{ fontSize: 25, color: 'var(--color-ink)' }}>
              {safeTotal}
            </strong>
            <span style={{ fontSize: 11, color: 'var(--color-ink-muted)' }}>
              Total
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 10, flex: 1 }}>
          {segments.map((segment) => (
            <div key={segment.label} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              fontSize: 'var(--text-sm)',
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: segment.color,
                  display: 'inline-block',
                }} />
                {segment.label}
              </span>
              <strong>{segment.value}</strong>
            </div>
          ))}
        </div>
      </div>

      {safeTotal === 0 && (
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)' }}>
          No data available yet.
        </p>
      )}
    </Card>
  );
}

export default function PlatformAdminDashboard() {
  const [universities, setUniversities] = useState([]);
  const [flags, setFlags] = useState([]);
  const [analytics, setAnalytics] = useState(null);
const [analyticsError, setAnalyticsError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(null);

  const refresh = useCallback(async () => {
  const [result, flagResult, analyticsResult] = await Promise.all([
    api.get('/universities?verified=false&limit=100'),
    api.get('/problems/moderation/flags?limit=50')
      .catch(() => ({ data: [] })),
    api.get('/admin/analytics/overview')
      .catch((e) => ({ data: null, error: e.message })),
  ]);

  setUniversities(result.data || []);
  setFlags(flagResult.data || []);
  setAnalytics(analyticsResult.data || null);
  setAnalyticsError(analyticsResult.error || '');
}, []);

  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, [refresh]);

  async function verify(id) {
    setBusy(id);
    setError('');
    setNotice('');
    try {
      await api.patch(`/universities/${id}/verify`, {});
      setNotice(`University #${id} has been officially verified.`);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function reviewFlag(id, status) {
    setBusy(`flag-${id}`);
    setError('');
    setNotice('');
    try {
      await api.patch(`/problems/moderation/flags/${id}`, { status });
      setNotice(`Moderation flag #${id} resolved as ${status}.`);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 28, maxWidth: 1040, margin: '0 auto' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-primary)' }}>
            PLATFORM GOVERNANCE
          </span>
          <Badge variant="warning">{universities.length} Pending Campuses</Badge>
          <Badge variant="neutral">{flags.length} Flagged Reports</Badge>
        </div>
        <h1 style={{ fontSize: 'var(--text-3xl)', fontWeight: 800, color: 'var(--color-ink)', margin: '0 0 6px 0' }}>
          Platform Administration
        </h1>
        <p style={{ color: 'var(--color-ink-light)', fontSize: 'var(--text-base)', margin: 0 }}>
          Manage trusted university credentials and moderate community-reported content to protect platform integrity.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-danger)',
            fontSize: 'var(--text-sm)',
          }}
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          style={{
            padding: '14px 18px',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: 'var(--radius-lg)',
            color: 'var(--color-emerald-700, #047857)',
            fontSize: 'var(--text-sm)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span>✓</span>
          <span>{notice}</span>
        </div>
      )}


      {/* Platform Analytics Overview */}
      <section style={{ display: 'grid', gap: 16 }}>
        <div>
          <h2 style={{
            fontSize: 'var(--text-xl)',
            fontWeight: 700,
            color: 'var(--color-ink)',
            margin: 0,
          }}>
            Platform Analytics
          </h2>
          <p style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--color-ink-muted)',
            margin: '4px 0 0',
          }}>
            Real-time overview of platform activity and growth.
          </p>
        </div>

        {analyticsError && (
          <p role="alert" style={{ color: 'var(--color-danger)' }}>
            Analytics unavailable: {analyticsError}
          </p>
        )}

        {!analytics ? (
          <Card>
            <p style={{ color: 'var(--color-ink-muted)' }}>
              Loading platform analytics...
            </p>
          </Card>
        ) : (
          <>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 14,
            }}>
              {[
                {
                  label: 'Total Users',
                  value: analytics.users.total,
                  detail: 'Registered platform accounts',
                },
                {
                  label: 'Total Reports',
                  value: analytics.reports.total,
                  detail: 'Community-submitted reports',
                },
                {
                  label: 'Total Problems',
                  value: analytics.problems.total,
                  detail: 'Identified civic problems',
                },
                {
                  label: 'Total Projects',
                  value: analytics.projects.total,
                  detail: `${analytics.projects.completed} completed`,
                },
              ].map((item) => (
                <Card key={item.label}>
                  <div style={{ display: 'grid', gap: 8 }}>
                    <span style={{
                      color: 'var(--color-ink-muted)',
                      fontSize: 'var(--text-sm)',
                      fontWeight: 600,
                    }}>
                      {item.label}
                    </span>
                    <strong style={{
                      fontSize: 'var(--text-3xl)',
                      color: 'var(--color-primary)',
                      fontWeight: 800,
                    }}>
                      {item.value}
                    </strong>
                    <span style={{
                      color: 'var(--color-ink-light)',
                      fontSize: 'var(--text-xs)',
                    }}>
                      {item.detail}
                    </span>
                  </div>
                </Card>
              ))}
            </div>

            
<div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
  gap: 16,
}}>
  <DonutChart
    title="User Distribution"
    total={analytics.users.total}
    segments={[
      { label: 'Citizens', value: analytics.users.citizens, color: '#2563eb' },
      { label: 'University Admins', value: analytics.users.university_admins, color: '#10b981' },
      { label: 'Student Leaders', value: analytics.users.leaders, color: '#f59e0b' },
      { label: 'Companies', value: analytics.users.companies, color: '#8b5cf6' },
      { label: 'Platform Admins', value: analytics.users.platform_admins, color: '#ef4444' },
    ]}
  />

  <DonutChart
    title="Report Status"
    total={analytics.reports.total}
    segments={[
      { label: 'Active', value: analytics.reports.active, color: '#2563eb' },
      { label: 'Merged', value: analytics.reports.merged, color: '#10b981' },
      { label: 'Split', value: analytics.reports.split, color: '#f59e0b' },
      { label: 'Deleted', value: analytics.reports.deleted, color: '#ef4444' },
    ]}
  />

  <DonutChart
    title="Problem Lifecycle"
    total={analytics.problems.total}
    segments={[
      { label: 'Reported', value: analytics.problems.reported, color: '#2563eb' },
      { label: 'Pending Approval', value: analytics.problems.pending_approval, color: '#f59e0b' },
      { label: 'In Progress', value: analytics.problems.in_progress, color: '#8b5cf6' },
      { label: 'Completed', value: analytics.problems.completed, color: '#10b981' },
      { label: 'Rejected Spam', value: analytics.problems.rejected_spam, color: '#ef4444' },
    ]}
  />

  <DonutChart
    title="Project Status"
    total={analytics.projects.total}
    segments={[
      { label: 'Pending Approval', value: analytics.projects.pending_approval, color: '#f59e0b' },
      { label: 'Active', value: analytics.projects.active, color: '#2563eb' },
      { label: 'Submitted for Review', value: analytics.projects.submitted_for_review, color: '#8b5cf6' },
      { label: 'Completed', value: analytics.projects.completed, color: '#10b981' },
      { label: 'Reopened', value: analytics.projects.reopened, color: '#ef4444' },
    ]}
  />
</div>

          </>
        )}
      </section>

      {/* University Verification Queue */}
      <section style={{ display: 'grid', gap: 14 }}>
        <div>
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
            University Verification Queue ({universities.length})
          </h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-muted)', margin: '4px 0 0 0' }}>
            Campuses requiring vetting before promo codes become active for student leaders.
          </p>
        </div>

        {universities.length ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {universities.map((uni) => (
              <Card key={uni.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <Badge variant="warning">Verification Needed</Badge>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>
                        ID #{uni.id}
                      </span>
                    </div>
                    <h3 style={{ margin: '0 0 4px 0', fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-ink)' }}>
                      {uni.name}
                    </h3>
                    <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--color-ink-light)' }}>
                      📍 {[uni.city, uni.state, uni.country].filter(Boolean).join(', ') || 'Location unassigned'}
                    </p>
                    {uni.website && (
                      <div style={{ marginTop: 6 }}>
                        <a
                          href={uni.website}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: 'var(--text-xs)', color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 600 }}
                        >
                          🔗 Institutional Website ↗
                        </a>
                      </div>
                    )}
                  </div>

                  <Button
                    variant="primary"
                    onClick={() => verify(uni.id)}
                    loading={busy === uni.id}
                  >
                    ✓ Verify University
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState
              title="No Universities Awaiting Verification"
              message="All registered institutions are verified. New campus registrations will appear here."
            />
          </Card>
        )}
      </section>

      {/* Moderation Flags Queue */}
      <section style={{ display: 'grid', gap: 14 }}>
        <div>
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
            Community Moderation Queue ({flags.length})
          </h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-muted)', margin: '4px 0 0 0' }}>
            Citizen-flagged discussions, false reports, or offensive content for moderator action.
          </p>
        </div>

        {flags.length ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {flags.map((flag) => (
              <Card key={flag.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                  <div style={{ display: 'grid', gap: 6, maxWidth: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Badge variant="danger">FLAGGED</Badge>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>
                        Flag #{flag.id} · {new Date(flag.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <strong style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink)' }}>
                      Reason: "{flag.reason || 'Flagged for moderator review'}"
                    </strong>
                    {flag.content && (
                      <div
                        style={{
                          padding: '8px 12px',
                          backgroundColor: 'var(--color-surface-sunken)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: 'var(--text-xs)',
                          color: 'var(--color-ink-light)',
                        }}
                      >
                        Content: {flag.content}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <Button
                      size="small"
                      variant="secondary"
                      onClick={() => reviewFlag(flag.id, 'dismissed')}
                      loading={busy === `flag-${flag.id}`}
                    >
                      Dismiss Flag
                    </Button>
                    <Button
                      size="small"
                      variant="danger"
                      onClick={() => reviewFlag(flag.id, 'actioned')}
                      loading={busy === `flag-${flag.id}`}
                    >
                      Remove / Action
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState
              title="Moderation Queue is Clear"
              message="No community comments or reports are currently flagged for review."
            />
          </Card>
        )}
      </section>
    </div>
  );
}
