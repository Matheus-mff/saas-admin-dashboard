import { redirect } from "next/navigation";

import { getValidatedSession } from "@/auth";

import RegisterForm from "@/components/forms/RegisterForm/RegisterForm";

export default async function RegisterPage() {
  const session = await getValidatedSession();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="auth-shell flex min-h-screen items-center justify-center p-5 sm:p-8">
      <RegisterForm />
    </main>
  );
}
