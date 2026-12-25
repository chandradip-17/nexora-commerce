"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { signIn, signUp } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { supabaseConfigured } from "@/lib/supabase/client";
import { emailSchema, passwordSchema } from "@/lib/validation";
import { SafeImage } from "./product-image";
import { Button, Field, LinkButton } from "./ui";

function Shell({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  const user = useStore((s) => s.user);
  return (
    <div className="wrap grid gap-10 py-6 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-2 lg:gap-20">
      <div className="relative hidden overflow-hidden rounded-card bg-plate-sand lg:block"><SafeImage src="/images/scenes/armchair.webp" alt="An armchair in a quiet, sunlit room" sizes="45vw" priority /></div>
      <div className="mx-auto flex w-full max-w-md flex-col justify-center py-8">
        <h1 className="text-section">{title}</h1>
        <p className="mt-4 mb-8 text-muted">{text}</p>
        {user ? <div><p className="mb-5">You are signed in as <strong>{user.name}</strong>.</p><LinkButton href="/profile">Go to your profile</LinkButton></div> : children}
        {!supabaseConfigured && <p className="mt-8 rounded-field bg-lavender px-4 py-3 text-[0.95rem] text-violet-deep">Demo accounts live only in this browser. This is not secure sign-in, so please do not reuse a real password.</p>}
      </div>
    </div>
  );
}

export function SignInForm() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const email = emailSchema.safeParse(form.email);
    const found = { email: email.success ? undefined : email.error.issues[0].message, password: form.password ? undefined : "Enter your password." };
    setErrors(found);
    if (!email.success || found.password) return;
    setBusy(true);
    const result = await signIn(email.data, form.password);
    setBusy(false);
    if (result.ok) router.push("/profile");
    else setErrors({ form: result.error });
  }
  return (
    <Shell title="Welcome back" text="Sign in to pick up your bag, wishlist and orders.">
      <form onSubmit={submit} noValidate className="space-y-2">
        <Field label="Email" type="email" name="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <Field label="Password" type="password" name="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
        {errors.form && <p role="alert" className="pb-3 text-danger">{errors.form}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "Signing in" : "Sign in"}</Button>
      </form>
      <p className="mt-6">New here? <Link href="/register" className="font-semibold underline underline-offset-4">Create an account</Link></p>
    </Shell>
  );
}

export function SignUpForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const email = emailSchema.safeParse(form.email);
    const password = passwordSchema.safeParse(form.password);
    const found = { name: form.name.trim().length > 1 ? undefined : "Tell us what to call you.", email: email.success ? undefined : email.error.issues[0].message, password: password.success ? undefined : password.error.issues[0].message };
    setErrors(found);
    if (!email.success || !password.success || found.name) return;
    setBusy(true);
    const result = await signUp(form.name.trim(), email.data, form.password);
    setBusy(false);
    if (!result.ok) return setErrors({ form: result.error });
    if (result.notice) return setNotice(result.notice);
    router.push("/profile");
  }
  return (
    <Shell title="Make it yours" text="An account keeps your wishlist, orders and taste in one place.">
      {notice ? <p role="status" className="text-lg">{notice}</p> : (
        <form onSubmit={submit} noValidate className="space-y-2">
          <Field label="Name" name="name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
          <Field label="Email" type="email" name="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
          <Field label="Password" type="password" name="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} hint="At least 8 characters" />
          {errors.form && <p role="alert" className="pb-3 text-danger">{errors.form}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "Creating your account" : "Create account"}</Button>
        </form>
      )}
      <p className="mt-6">Already have one? <Link href="/login" className="font-semibold underline underline-offset-4">Sign in</Link></p>
    </Shell>
  );
}
