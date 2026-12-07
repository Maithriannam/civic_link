const Job = require('../models/Job');
const env = require('../config/env');

async function archiveExpiredAndCompletedJobs(daysOverride) {
  const days = Math.max(1, Number(daysOverride) || env.JOB_ARCHIVE_AFTER_DAYS);
  const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const now = new Date();

  const result = await Job.updateMany(
    {
      isArchived: false,
      $or: [
        { expiresAt: { $lte: now } },
        { status: 'Completed', updatedAt: { $lte: cutoffDate } },
      ],
    },
    {
      $set: { isArchived: true, archivedAt: now },
    }
  );

  return {
    archivedCount: result.modifiedCount || 0,
    archiveAfterDays: days,
  };
}

module.exports = { archiveExpiredAndCompletedJobs };
