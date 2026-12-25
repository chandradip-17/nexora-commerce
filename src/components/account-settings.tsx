"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { changePassword, deleteAccount } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { passwordSchema } from "@/lib/validation";
import { Button, Field } from "./ui";

export function AccountSettings() {
  const router = useRouter();
  const toast = useStore((s) => s.toast);
  const [change, setChange] = useState({ current: "", password: "" });
  const [changeErrors, setChangeErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState<"change" | "delete" | null>(null);

  async function submitChange(e: React.FormEvent) {
    e.preventDefault();
    const next = passwordSchema.safeParse(change.password);
    const found: Record<string, string> = {};
    if (!change.current) found.current = "Enter your current password.";
    if (!next.success) found.password = next.error.issues[0].message;
    setChangeErrors(found);
    if (Object.keys(found).length) return;
    setBusy("change");
    const result = await changePassword(change.current, change.password);
    setBusy(null);
    if (!result.ok) return setChangeErrors(result.fields ?? { form: result.error });
    setChange({ current: "", password: "" });
    toast("Password changed. Other devices are signed out");
  }

  async function submitDelete(e: React.FormEvent) {
    e.preventDefault();
    if (!confirm) return setDeleteError("Enter your current password.");
    setDeleteError("");
    setBusy("delete");
    const result = await deleteAccount(confirm);
    setBusy(null);
    if (!result.ok) return setDeleteError(result.error);
    toast("Your account is deleted");
    router.push("/");
  }

  return (
    <section aria-labelledby="settings" className="border-t border-rule">
      <div className="wrap grid gap-14 py-16 lg:grid-cols-2 lg:gap-24">
        <form onSubmit={submitChange} noValidate className="max-w-md">
          <h2 id="settings" className="mb-6 text-title">Change your password</h2>
          <Field label="Current password" type="password" name="current" autoComplete="current-password" value={change.current} onChange={(e) => setChange({ ...change, current: e.target.value })} error={changeErrors.current} />
          <Field label="New password" type="password" name="password" autoComplete="new-password" hint="At least 8 characters" value={change.password} onChange={(e) => setChange({ ...change, password: e.target.value })} error={changeErrors.password} />
          {changeErrors.form && <p role="alert" className="pb-3 text-danger">{changeErrors.form}</p>}
          <Button type="submit" className="mt-4" disabled={busy !== null}>{busy === "change" ? "Saving" : "Change password"}</Button>
        </form>
        <div className="max-w-md">
          <h2 className="mb-4 text-title">Delete your account</h2>
          <p className="mb-6 text-muted">This removes your account, saved things and orders from our database for good.</p>
          {asking ? (
            <form onSubmit={submitDelete} noValidate>
              <Field label="Password to confirm" type="password" name="confirm" autoComplete="current-password" autoFocus value={confirm} onChange={(e) => setConfirm(e.target.value)} error={deleteError} />
              <div className="flex flex-wrap gap-2.5">
                <Button type="submit" variant="outline" className="border-danger! text-danger" disabled={busy !== null}>{busy === "delete" ? "Deleting" : "Delete for good"}</Button>
                <Button variant="quiet" onClick={() => { setAsking(false); setConfirm(""); setDeleteError(""); }}>Keep my account</Button>
              </div>
            </form>
          ) : <Button variant="outline" onClick={() => setAsking(true)}>Delete account</Button>}
        </div>
      </div>
    </section>
  );
}
