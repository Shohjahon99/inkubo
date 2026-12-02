import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Kirish" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/kabinet");
  return (
    <div className="container-page flex justify-center py-16">
      <div className="card w-full max-w-md">
        <p className="eyebrow">Xush kelibsiz</p>
        <h1 className="h2 mt-1 mb-6">Inkubo’ga kirish</h1>
        <LoginForm />
      </div>
    </div>
  );
}
