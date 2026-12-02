"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Droplets,
  HeartPulse,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { DEMO_ACCOUNTS, DemoAccount, UserRole } from "@/data/surabayaSeed";

const ROLE_ICON: Record<UserRole, typeof ShieldCheck> = {
  super_admin: ShieldCheck,
  operator_rs: Building2,
  operator_pmi: Droplets,
  public: Users,
};

export default function LoginPage() {
  const router = useRouter();
  const [selectedAccount, setSelectedAccount] = useState<DemoAccount>(DEMO_ACCOUNTS[0]);
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState("suramed2026");

  const handleSelectRole = (acc: DemoAccount) => {
    setSelectedAccount(acc);
    setEmail(acc.email);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      localStorage.setItem("suramed_user", JSON.stringify(selectedAccount));
    }
    router.push(`/dashboard?role=${selectedAccount.role}`);
  };

  return (
    <div className="min-h-screen bg-[#EEF5FC] flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#009EB8] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Landing Page
        </Link>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00B4CC] to-[#0086A3] text-white flex items-center justify-center">
            <HeartPulse className="w-4 h-4" />
          </div>
          <span className="font-extrabold text-base text-slate-900">
            Sura<span className="text-[#009EB8]">Med</span>
          </span>
        </div>
      </div>

      {/* Main Centered Auth Card */}
      <div className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 rounded-[28px] bg-white shadow-soft border border-slate-100 overflow-hidden">
        {/* Left: Role Selector Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#00829B] text-white flex flex-col justify-between">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              <UserCheck className="w-3.5 h-3.5" />
              Multi-User Access (RBAC)
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              Pilih Peran untuk Masuk ke Dashboard Simulasi
            </h1>
            <p className="text-xs sm:text-sm text-cyan-50/90 leading-relaxed">
              Hak akses dashboard menyesuaikan peran Anda—mulai dari pemantauan publik hingga
              kontrol penuh simulator RS &amp; PMI Surabaya.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = ROLE_ICON[acc.role];
              const active = selectedAccount.id === acc.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleSelectRole(acc)}
                  className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
                    active
                      ? "bg-white text-slate-900 border-white shadow-lg"
                      : "bg-white/12 text-white border-white/25 hover:bg-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        active ? "bg-cyan-50 text-[#009EB8]" : "bg-white/15 text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    {active && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 text-[#00839E]">
                        Dipilih
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-sm mt-3">{acc.roleLabel}</p>
                  <p
                    className={`text-xs mt-1 leading-relaxed ${
                      active ? "text-slate-500" : "text-cyan-50/85"
                    }`}
                  >
                    {acc.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Login Form */}
        <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-center">
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-slate-900">Masuk ke Akun Anda</h2>
            <p className="text-xs text-slate-500">
              Akun demo otomatis terisi sesuai peran yang Anda pilih di sebelah kiri.
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div className="p-3.5 rounded-2xl bg-[#F4F8FD] border border-sky-100 space-y-0.5">
              <p className="text-[11px] font-semibold text-sky-600 uppercase tracking-wide">
                Profil Aktif
              </p>
              <p className="text-sm font-bold text-slate-900">{selectedAccount.name}</p>
              <p className="text-xs text-slate-500">{selectedAccount.facility}</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Email Pengguna</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Kata Sandi</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#4CC3E8] to-[#2B9FD9] hover:brightness-105 shadow-card-sky flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Masuk ke Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-[11px] text-slate-400 text-center">
            Tahap selanjutnya akan dihubungkan penuh ke Database Multi-User (Prisma ORM).
          </p>
        </div>
      </div>

      <p className="text-center text-xs text-slate-400">
        SuraMed-Flow · SDG 3 Surabaya Emergency &amp; Blood Distribution Sandbox
      </p>
    </div>
  );
}
