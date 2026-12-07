const express = require('express');
const {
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
} = require('../controllers/jobController');
const { protect, optionalAuth } = require('../middleware/auth');
const { authorize } = require('../middleware/roles');

const router = express.Router();

router.get('/', optionalAuth, listJobs);
router.get('/applications/my', protect, getMyApplications);
router.post('/archive-expired', protect, authorize('admin'), archiveJobsEndpoint);
router.patch('/applications/:applicationId/status', protect, updateApplicationStatus);

router.get('/:id', optionalAuth, getJob);
router.post('/', protect, createJob);
router.put('/:id', protect, updateJob);
router.delete('/:id', protect, deleteJob);
router.post('/:id/apply', protect, applyToJob);
router.get('/:id/applications', protect, getJobApplications);

module.exports = router;
