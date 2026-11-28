import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, maxlength: 255 },
    passwordHash: { type: String, required: true },
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    role: { type: String, enum: ['admin', 'viewer'], default: 'viewer' },
  },
  { timestamps: true, versionKey: false }
);

const OrganizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, maxlength: 64 },
  },
  { timestamps: true, versionKey: false }
);

export const UserModel = mongoose.models.User ?? mongoose.model('User', UserSchema);
export const OrganizationModel =
  mongoose.models.Organization ?? mongoose.model('Organization', OrganizationSchema);
