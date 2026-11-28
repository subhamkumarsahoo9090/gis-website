import { AppShell } from "@/components/AppShell";
import AddUserForm from "@/components/AddUserForm";

export default async function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AppShell>
      <AddUserForm userId={id} />
    </AppShell>
  );
}
