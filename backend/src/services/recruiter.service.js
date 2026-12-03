import { RecruiterProfile } from '../models/RecruiterProfile.model.js';
import { NotFoundError } from '../utils/errors.js';

const RECRUITER_WRITABLE_FIELDS = [
  'companyName',
  'companyWebsite',
  'industry',
  'companySize',
  'designation',
  'phone',
  'workEmail',
  'headquartersLocation',
  'description',
];

export async function getOwnProfile(userId) {
  const profile = await RecruiterProfile.findOne({ userId, isDeleted: false });
  if (!profile) {
    throw new NotFoundError('Recruiter profile not found.');
  }
  return profile;
}

export async function upsertOwnProfile(userId, payload) {
  const sanitized = {};
  for (const key of RECRUITER_WRITABLE_FIELDS) {
    if (payload[key] !== undefined) {
      sanitized[key] = payload[key];
    }
  }

  let profile = await RecruiterProfile.findOne({ userId, isDeleted: false });
  if (!profile) {
    profile = new RecruiterProfile({ userId, ...sanitized });
  } else {
    Object.assign(profile, sanitized);
  }

  await profile.save();
  return profile;
}
