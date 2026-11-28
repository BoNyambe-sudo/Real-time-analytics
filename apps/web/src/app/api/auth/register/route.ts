import { NextResponse } from 'next/server';
import { getMongoConnection } from '@realtime/shared';
import { UserModel, OrganizationModel } from '@realtime/shared';
import bcrypt from 'bcrypt';

export async function POST(req: Request) {
  const body = await req.json();
  const { name, email, password } = body;

  if (!name || !email || !password) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  if (password.length < 8) {
    return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
  }

  await getMongoConnection();
  const User = UserModel;
  const Organization = OrganizationModel;

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
  }

  // Create or get default organization
  let org = await Organization.findOne({ slug: 'default' });
  if (!org) {
    org = await Organization.create({ name: 'Default Organization', slug: 'default' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    orgId: org._id,
    role: 'viewer',
  });

  return NextResponse.json(
    {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      orgId: user.orgId.toString(),
      role: user.role,
    },
    { status: 201 }
  );
}
