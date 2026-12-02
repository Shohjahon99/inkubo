import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Ro‘yxatdan o‘tish" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/kabinet");
  return (
    <div className="container-page flex justify-center py-16">
      <div className="card w-full max-w-md">
        <p className="eyebrow">Bepul boshlang</p>
        <h1 className="h2 mt-1 mb-6">Hisob yaratish</h1>
        <RegisterForm />
      </div>
    </div>
  );
}
