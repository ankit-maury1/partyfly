import AdminUser, { type IAdminUser } from "@/models/AdminUser";
import { createEmailLookup } from "@/lib/pii-encryption";

type AdminUserUpdates = Partial<
  Pick<
    IAdminUser,
    "name" | "password" | "provider" | "role" | "isActive" | "avatar"
  >
>;

export async function findAdminUserByEmail(
  email: string
): Promise<IAdminUser | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await AdminUser.findOne({
    emailLookup: createEmailLookup(normalizedEmail),
  });
  if (user) return user;

  const legacyRecord = await AdminUser.collection.findOne({
    email: normalizedEmail,
    emailLookup: { $exists: false },
  });
  if (!legacyRecord) return null;

  const legacyUser = AdminUser.hydrate(legacyRecord);
  legacyUser.email = legacyUser.email;
  legacyUser.name = legacyUser.name;
  legacyUser.avatar = legacyUser.avatar;
  await legacyUser.save();
  return legacyUser;
}

export async function upsertAdminUserByEmail(
  email: string,
  updates: AdminUserUpdates
): Promise<IAdminUser> {
  const normalizedEmail = email.trim().toLowerCase();
  const user =
    (await findAdminUserByEmail(normalizedEmail)) ??
    new AdminUser({ email: normalizedEmail });

  user.email = normalizedEmail;
  Object.assign(user, updates);
  await user.save();
  return user;
}

