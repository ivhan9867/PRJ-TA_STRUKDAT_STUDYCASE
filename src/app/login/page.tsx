"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Database,
  Droplets,
  HeartPulse,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { DEMO_ACCOUNTS, DemoAccount, UserRole } from "@/data/surabayaSeed";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";

const ROLE_ICON: Record<UserRole, typeof ShieldCheck> = {
  super_admin: ShieldCheck,
  operator_rs: Building2,
  operator_pmi: Droplets,
  public: Users,
};

export default function LoginPage() {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [selectedAccount, setSelectedAccount] = useState<DemoAccount>(DEMO_ACCOUNTS[0]);
  const [fullName, setFullName] = useState(DEMO_ACCOUNTS[0].name);
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState("suramed2026");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const handleSelectRole = (acc: DemoAccount) => {
    setSelectedAccount(acc);
    setFullName(acc.name);
    setEmail(acc.email);
    setFeedback(null);
  };

  const enterDemoDirectly = (acc: DemoAccount) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("suramed_user", JSON.stringify(acc));
    }
    router.push(`/dashboard?role=${acc.role}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const supabase = getSupabaseClient();

    // If Supabase is not configured yet, smoothly enter Local Demo Sandbox mode
    if (!supabase) {
      enterDemoDirectly({
        ...selectedAccount,
        name: fullName.trim() || selectedAccount.name,
        email: email.trim() || selectedAccount.email,
      });
      return;
    }

    setLoading(true);
    try {
      if (authMode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              name: fullName.trim() || selectedAccount.name,
              role: selectedAccount.role,
              facility: selectedAccount.facility,
            },
          },
        });

        if (error) {
          setFeedback({ type: "error", text: error.message });
          setLoading(false);
          return;
        }

        if (data.session) {
          enterDemoDirectly({
            ...selectedAccount,
            id: data.user?.id ?? selectedAccount.id,
            name: fullName.trim() || selectedAccount.name,
            email: email.trim(),
          });
          return;
        }

        setFeedback({
          type: "success",
          text: "Pendaftaran berhasil! Cek email untuk konfirmasi (atau nonaktifkan Confirm Email di Supabase Auth untuk login instan).",
        });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setFeedback({
            type: "error",
            text: `${error.message}. Belum punya akun di Supabase? Klik tab "Daftar Akun" atau gunakan tombol Masuk Demo Cepat di bawah.`,
          });
          setLoading(false);
          return;
        }

        const role = (data.user?.user_metadata?.role as UserRole) ?? selectedAccount.role;
        const matchedRole = DEMO_ACCOUNTS.find((a) => a.role === role) ?? selectedAccount;
        enterDemoDirectly({
          ...matchedRole,
          id: data.user.id,
          name: (data.user.user_metadata?.name as string) ?? email.trim(),
          email: data.user.email ?? email.trim(),
        });
      }
    } catch {
      setFeedback({ type: "error", text: "Gagal menghubungi server Supabase." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF5FC] flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#009EB8] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Landing Page
        </Link>
        <div className="flex items-center gap-2.5">
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
              isSupabaseConfigured
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-700 border-amber-200"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            {isSupabaseConfigured ? "Supabase PostgreSQL Aktif" : "Mode Sandbox Lokal"}
          </span>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00B4CC] to-[#0086A3] text-white flex items-center justify-center">
              <HeartPulse className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-base text-slate-900">
              Sura<span className="text-[#009EB8]">Med</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Centered Auth Card */}
      <div className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 rounded-[28px] bg-white shadow-soft border border-slate-100 overflow-hidden">
        {/* Left: Role Selector Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#00829B] text-white flex flex-col justify-between">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              <UserCheck className="w-3.5 h-3.5" />
              Multi-User RBAC · Supabase Auth + PostgreSQL
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              Pilih Peran untuk Masuk atau Mendaftar Akun
            </h1>
            <p className="text-xs sm:text-sm text-cyan-50/90 leading-relaxed">
              Setiap akun memiliki hak akses berbeda (RBAC) dan terhubung secara real-time untuk
              pemantauan warga, kontrol RS, hingga distribusi darah UDD PMI Surabaya.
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

        {/* Right: Sign In / Sign Up Form */}
        <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-center">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setFeedback(null);
              }}
              className={`py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                authMode === "login"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setFeedback(null);
              }}
              className={`py-2 rounded-lg text-xs font-extrabold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                authMode === "register"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Daftar Baru
            </button>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-slate-900">
              {authMode === "login" ? "Masuk ke Dashboard" : "Registrasi Multi-User"}
            </h2>
            <p className="text-xs text-slate-500">
              Role terpilih: <strong className="text-sky-700">{selectedAccount.roleLabel}</strong>
            </p>
          </div>

          {feedback && (
            <div
              className={`mt-4 p-3 rounded-xl text-xs font-semibold border ${
                feedback.type === "error"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {authMode === "register" && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition"
                />
              </div>
            )}

            <div className="space-y-1">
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

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Kata Sandi</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#4CC3E8] to-[#2B9FD9] hover:brightness-105 shadow-card-sky flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
            >
              {loading
                ? "Memproses..."
                : authMode === "login"
                  ? "Masuk ke Dashboard"
                  : "Daftar & Masuk Dashboard"}
              <ArrowRight className="w-4 h-4" />
            </button>

            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => enterDemoDirectly(selectedAccount)}
                className="w-full py-2.5 rounded-xl font-bold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
              >
                Masuk Demo Cepat ({selectedAccount.roleLabel})
              </button>
            )}
          </form>

          <p className="mt-5 text-[11px] text-slate-400 text-center">
            {isSupabaseConfigured
              ? "Tersambung ke Supabase Auth & PostgreSQL Multi-User."
              : "Isi NEXT_PUBLIC_SUPABASE_URL & ANON_KEY di .env.local / GitHub Secrets untuk mengaktifkan Cloud PostgreSQL."}
          </p>
        </div>
      </div>

      <p className="text-center text-xs text-slate-400">
        SuraMed-Flow · SDG 3 Surabaya Emergency &amp; Blood Distribution Sandbox
      </p>
    </div>
  );
}
