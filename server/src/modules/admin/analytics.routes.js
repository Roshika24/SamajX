
'use strict';

const { Router } = require('express');
const { requireAuth } = require('../../middleware/auth');
const { requireRole } = require('../../middleware/roles');
const { success } = require('../../lib/response');
const pool = require('../../db/pool');

const router = Router();

// Only authenticated platform admins can access analytics.
router.use(requireAuth, requireRole('platform_admin'));

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      usersResult,
      reportsResult,
      problemsResult,
      projectsResult,
      universitiesResult,
      trendsResult,
    ] = await Promise.all([

      // Registered users and role-wise distribution.
      pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE role = 'citizen')::int AS citizens,
          COUNT(*) FILTER (WHERE role = 'university_admin')::int AS university_admins,
          COUNT(*) FILTER (WHERE role = 'leader')::int AS leaders,
          COUNT(*) FILTER (WHERE role = 'company')::int AS companies,
          COUNT(*) FILTER (WHERE role = 'platform_admin')::int AS platform_admins
        FROM users
      `),

      // Reports are separate from problems.
      pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'active')::int AS active,
          COUNT(*) FILTER (WHERE status = 'merged')::int AS merged,
          COUNT(*) FILTER (WHERE status = 'split')::int AS split,
          COUNT(*) FILTER (WHERE status = 'deleted')::int AS deleted
        FROM reports
      `),

      // Problem lifecycle status distribution.
      pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'reported')::int AS reported,
          COUNT(*) FILTER (WHERE status = 'open_for_applications')::int AS open_for_applications,
          COUNT(*) FILTER (WHERE status = 'window_closed')::int AS window_closed,
          COUNT(*) FILTER (WHERE status = 'pending_approval')::int AS pending_approval,
          COUNT(*) FILTER (WHERE status = 'claimed')::int AS claimed,
          COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
          COUNT(*) FILTER (WHERE status = 'reopened')::int AS reopened,
          COUNT(*) FILTER (WHERE status = 'unrouted')::int AS unrouted,
          COUNT(*) FILTER (WHERE status = 'resolved_duplicate')::int AS resolved_duplicate,
          COUNT(*) FILTER (WHERE status = 'rejected_spam')::int AS rejected_spam
        FROM problems
      `),

      // Project lifecycle status distribution.
      pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'pending_approval')::int AS pending_approval,
          COUNT(*) FILTER (WHERE status = 'active')::int AS active,
          COUNT(*) FILTER (WHERE status = 'submitted_for_review')::int AS submitted_for_review,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
          COUNT(*) FILTER (WHERE status = 'reopened')::int AS reopened
        FROM projects
      `),

      // University performance through its teams and projects.
      pool.query(`
        SELECT
          u.id,
          u.name,
          COUNT(DISTINCT t.id)::int AS total_teams,
          COUNT(DISTINCT p.id)::int AS total_projects,
          COUNT(DISTINCT p.id) FILTER (
            WHERE p.status = 'completed'
          )::int AS completed_projects
        FROM universities u
        LEFT JOIN teams t ON t.university_id = u.id
        LEFT JOIN projects p ON p.team_id = t.id
        GROUP BY u.id, u.name
        ORDER BY total_projects DESC, u.name ASC
      `),

      // Last 12 months, including months with zero activity.
      pool.query(`
        WITH months AS (
          SELECT generate_series(
            date_trunc('month', CURRENT_DATE) - INTERVAL '11 months',
            date_trunc('month', CURRENT_DATE),
            INTERVAL '1 month'
          ) AS month
        )
        SELECT
          TO_CHAR(m.month, 'Mon YYYY') AS month,
          (
            SELECT COUNT(*)::int FROM users u
            WHERE u.created_at >= m.month
              AND u.created_at < m.month + INTERVAL '1 month'
          ) AS users,
          (
            SELECT COUNT(*)::int FROM reports r
            WHERE r.created_at >= m.month
              AND r.created_at < m.month + INTERVAL '1 month'
          ) AS reports,
          (
            SELECT COUNT(*)::int FROM problems p
            WHERE p.created_at >= m.month
              AND p.created_at < m.month + INTERVAL '1 month'
          ) AS problems,
          (
            SELECT COUNT(*)::int FROM projects p
            WHERE p.created_at >= m.month
              AND p.created_at < m.month + INTERVAL '1 month'
          ) AS projects
        FROM months m
        ORDER BY m.month ASC
      `),
    ]);

    return success(res, {
      users: usersResult.rows[0],
      reports: reportsResult.rows[0],
      problems: problemsResult.rows[0],
      projects: projectsResult.rows[0],
      universities: universitiesResult.rows,
      monthlyTrends: trendsResult.rows,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
