import { UserCreateForm } from "@/features/admin/components/user-create-form";
import { UsersTable } from "@/features/admin/components/users-table";

export default function AdminUsersPage() {
  return (
    <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
      <UsersTable />
      <UserCreateForm />
    </div>
  );
}
