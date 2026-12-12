const Job = require('../models/Job');
const Application = require('../models/Application');
const { AppError, asyncHandler, sendSuccess } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { escapeRegex, isValidObjectId, publicUserSummary } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');
const { archiveExpiredAndCompletedJobs } = require('../services/archiveService');
const env = require('../config/env');

const listJobs = asyncHandler(async (req, res) => {
  await archiveExpiredAndCompletedJobs();

  const { page, limit, skip } = getPagination(req.query, 12);
  const { search, category, location, status, jobType, includeArchived, mine } = req.query;

  const filter = {};
  if (mine === 'true' && req.user) {
    filter.creator = req.user._id;
  } else {
    filter.isModeratedHidden = false;
    if (includeArchived !== 'true') {
      filter.isArchived = false;
    }
  }

  if (category && category !== 'All') filter.category = category;
  if (status && status !== 'All') filter.status = status;
  if (jobType && jobType !== 'All') filter.jobType = jobType;
  if (location && location.trim()) {
    filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };
  }
  if (search && search.trim()) {
    const rx = escapeRegex(search.trim());
    filter.$or = [
      { title: { $regex: rx, $options: 'i' } },
      { description: { $regex: rx, $options: 'i' } },
      { location: { $regex: rx, $options: 'i' } },
      { category: { $regex: rx, $options: 'i' } },
    ];
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('creator', 'name role location avatar'),
    Job.countDocuments(filter),
  ]);

  const formatted = jobs.map((job) => {
    const obj = job.toObject();
    obj.creator = publicUserSummary(job.creator);
    return obj;
  });

  sendSuccess(
    res,
    { jobs: formatted, categories: Job.CATEGORIES },
    'Jobs fetched successfully.',
    200,
    buildPaginationMeta(total, page, limit)
  );
});

const getJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid job ID.', 400);

  const job = await Job.findById(id).populate('creator', 'name role location bio avatar');
  if (!job) throw new AppError('Job listing not found.', 404);

  if (
    job.isModeratedHidden &&
    (!req.user || (req.user.role !== 'admin' && String(job.creator._id) !== String(req.user._id)))
  ) {
    throw new AppError('This job listing is currently unavailable.', 404);
  }

  let myApplication = null;
  let applicantCount = 0;

  if (req.user) {
    myApplication = await Application.findOne({ job: job._id, applicant: req.user._id });
    if (String(job.creator._id) === String(req.user._id) || req.user.role === 'admin') {
      applicantCount = await Application.countDocuments({ job: job._id });
    }
  }

  const obj = job.toObject();
  obj.creator = publicUserSummary(job.creator);

  sendSuccess(res, {
    job: obj,
    hasApplied: Boolean(myApplication),
    myApplication,
    applicantCount,
  });
});

const createJob = asyncHandler(async (req, res) => {
  const { title, description, category, location, salary, jobType, image, expiryDays } = req.body;

  if (!title || !description || !category || !location || !salary) {
    throw new AppError('Title, description, category, location, and salary are required.', 400);
  }

  const days = Math.max(1, Math.min(365, Number(expiryDays) || env.JOB_ARCHIVE_AFTER_DAYS));
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const job = await Job.create({
    title,
    description,
    category,
    location,
    salary,
    jobType: jobType || 'Full-Time',
    image: image || '',
    creator: req.user._id,
    expiresAt,
  });

  await job.populate('creator', 'name role location avatar');
  const obj = job.toObject();
  obj.creator = publicUserSummary(job.creator);

  sendSuccess(res, { job: obj }, 'Job listing created successfully.', 201);
});

const updateJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid job ID.', 400);

  const job = await Job.findById(id);
  if (!job) throw new AppError('Job listing not found.', 404);

  const isOwner = String(job.creator) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the job creator or an administrator can update this job.', 403);
  }

  const { title, description, category, location, salary, jobType, image, status, isArchived } = req.body;
  if (title !== undefined) job.title = title;
  if (description !== undefined) job.description = description;
  if (category !== undefined) job.category = category;
  if (location !== undefined) job.location = location;
  if (salary !== undefined) job.salary = salary;
  if (jobType !== undefined) job.jobType = jobType;
  if (image !== undefined) job.image = image;
  if (status !== undefined) {
    if (!['Open', 'In Progress', 'Completed'].includes(status)) {
      throw new AppError('Invalid job status. Allowed: Open, In Progress, Completed.', 400);
    }
    job.status = status;
  }
  if (isArchived !== undefined) {
    job.isArchived = Boolean(isArchived);
    job.archivedAt = job.isArchived ? new Date() : null;
  }

  await job.save();
  await job.populate('creator', 'name role location avatar');
  const obj = job.toObject();
  obj.creator = publicUserSummary(job.creator);

  sendSuccess(res, { job: obj }, 'Job listing updated successfully.');
});

const deleteJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid job ID.', 400);

  const job = await Job.findById(id);
  if (!job) throw new AppError('Job listing not found.', 404);

  const isOwner = String(job.creator) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the job creator or an administrator can delete this job.', 403);
  }

  await Application.deleteMany({ job: job._id });
  await job.deleteOne();

  sendSuccess(res, {}, 'Job listing deleted successfully.');
});

const applyToJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid job ID.', 400);

  const job = await Job.findById(id);
  if (!job || job.isModeratedHidden) {
    throw new AppError('Job listing not found.', 404);
  }
  if (job.isArchived || job.status === 'Completed') {
    throw new AppError('This job is no longer accepting applications.', 400);
  }
  if (String(job.creator) === String(req.user._id)) {
    throw new AppError('You cannot apply to your own job listing.', 400);
  }

  const existing = await Application.findOne({ job: job._id, applicant: req.user._id });
  if (existing) {
    throw new AppError('You have already applied for this job.', 409);
  }

  const application = await Application.create({
    job: job._id,
    applicant: req.user._id,
    coverNote: String(req.body.coverNote || '').trim(),
    status: 'Pending',
    statusHistory: [
      {
        status: 'Pending',
        changedBy: req.user._id,
        note: 'Application submitted',
      },
    ],
  });

  await createNotification({
    recipient: job.creator,
    actor: req.user._id,
    type: 'job_application',
    title: 'New Job Application',
    message: `${req.user.name} applied for "${job.title}".`,
    link: `/jobs/${job._id}`,
  });

  sendSuccess(res, { application }, 'Application submitted successfully.', 201);
});

const getJobApplications = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw new AppError('Invalid job ID.', 400);

  const job = await Job.findById(id);
  if (!job) throw new AppError('Job listing not found.', 404);

  const isOwner = String(job.creator) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the job creator can view applicants.', 403);
  }

  const applications = await Application.find({ job: job._id })
    .sort({ createdAt: -1 })
    .populate('applicant', 'name email phone location bio skills avatar');

  sendSuccess(res, { applications, job });
});

const getMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ applicant: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: 'job',
      select: 'title category location salary jobType status isArchived creator createdAt',
      populate: { path: 'creator', select: 'name location' },
    });

  sendSuccess(res, { applications });
});

const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { applicationId } = req.params;
  const { status, note = '' } = req.body;

  if (!isValidObjectId(applicationId)) {
    throw new AppError('Invalid application ID.', 400);
  }
  if (!['Accepted', 'Rejected', 'Completed'].includes(status)) {
    throw new AppError('Status must be Accepted, Rejected, or Completed.', 400);
  }

  const application = await Application.findById(applicationId).populate('job');
  if (!application) throw new AppError('Application not found.', 404);

  const job = application.job;
  const isOwner = String(job.creator) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Only the job creator or administrator can update application status.', 403);
  }

  if (application.status === 'Rejected' && status === 'Completed') {
    throw new AppError('Cannot mark a rejected application as completed.', 400);
  }
  if (application.status === 'Pending' && status === 'Completed') {
    throw new AppError('Application must be accepted before marking as completed.', 400);
  }

  application.status = status;
  application.statusHistory.push({
    status,
    changedBy: req.user._id,
    note: String(note || '').trim(),
  });
  await application.save();

  if (status === 'Accepted' && job.status === 'Open') {
    job.status = 'In Progress';
    await job.save();
  } else if (status === 'Completed' && job.status !== 'Completed') {
    job.status = 'Completed';
    await job.save();
  }

  await createNotification({
    recipient: application.applicant,
    actor: req.user._id,
    type: 'application_status',
    title: `Application ${status}`,
    message: `Your application for "${job.title}" was marked as ${status}.`,
    link: '/applications',
  });

  sendSuccess(res, { application }, `Application ${status.toLowerCase()} successfully.`);
});

const archiveJobsEndpoint = asyncHandler(async (req, res) => {
  const days = req.body.days || req.query.days;
  const result = await archiveExpiredAndCompletedJobs(days);
  sendSuccess(res, result, `Archived ${result.archivedCount} expired or completed job(s).`);
});

module.exports = {
  listJobs,
  getJob,
  createJob,
  updateJob,
  deleteJob,
  applyToJob,
  getJobApplications,
  getMyApplications,
  updateApplicationStatus,
  archiveJobsEndpoint,
};
