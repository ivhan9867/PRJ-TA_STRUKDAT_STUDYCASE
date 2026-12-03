"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  Droplets,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { DEMO_ACCOUNTS, UserRole } from "@/data/surabayaSeed";
import { assetPath } from "@/lib/assetPath";
import { getSupabaseClient } from "@/lib/supabase/client";

const ROLE_OPTIONS: Array<{ value: UserRole; label: string; facility: string }> = [
  { value: "public", label: "Masyarakat / Pasien", facility: "Warga Kota Surabaya" },
  { value: "operator_rs", label: "Tenaga Kesehatan / Operator RS", facility: "RS Rujukan Surabaya" },
  { value: "operator_pmi", label: "Petugas UDD PMI Surabaya", facility: "UDD PMI Embong Ploso" },
  { value: "super_admin", label: "Administrator Command Center", facility: "Command Center Surabaya" },
];

export default function LoginPage() {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [registerRole, setRegisterRole] = useState<UserRole>("public");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const persistLocalUserAndEnter = (userObj: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  }) => {
    const matchedTemplate =
      DEMO_ACCOUNTS.find((a) => a.role === userObj.role) ?? DEMO_ACCOUNTS[3];
    const finalProfile = {
      ...matchedTemplate,
      id: userObj.id,
      name: userObj.name,
      email: userObj.email,
      role: userObj.role,
    };
    if (typeof window !== "undefined") {
      localStorage.setItem("suramed_user", JSON.stringify(finalProfile));
    }
    router.push("/dashboard");
  };

  const handleGoogleSignIn = async () => {
    setFeedback(null);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setFeedback({
        type: "error",
        text: "Layanan autentikasi Google belum terkonfigurasi pada environment ini.",
      });
      return;
    }

    setGoogleLoading(true);
    try {
      const redirectUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${assetPath("/dashboard/")}`
          : undefined;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setFeedback({
          type: "error",
          text: `Login Google belum aktif di server autentikasi (${error.message}). Pastikan provider Google sudah diaktifkan di dashboard autentikasi.`,
        });
        setGoogleLoading(false);
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Tidak dapat memulai autentikasi Google saat ini. Silakan coba lagi.",
      });
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const supabase = getSupabaseClient();
    const roleMeta =
      ROLE_OPTIONS.find((r) => r.value === registerRole) ?? ROLE_OPTIONS[0];
    const normalizedEmail = email.trim().toLowerCase();

    // Temporary Super Admin account while Firebase / Google Auth setup is pending
    if (
      authMode === "login" &&
      normalizedEmail === "superadmin@suramed.id" &&
      password === "SuramedAdmin2026!"
    ) {
      setLoading(true);
      try {
        if (supabase) {
          await supabase.auth.signOut().catch(() => {});
        }
        persistLocalUserAndEnter({
          id: "usr-superadmin-temp",
          name: "Super Admin",
          email: "superadmin@suramed.id",
          role: "super_admin",
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!supabase) {
      setFeedback({
        type: "error",
        text: "Layanan autentikasi belum terkonfigurasi. Silakan periksa pengaturan environment.",
      });
      return;
    }

    setLoading(true);
    try {
      if (authMode === "register") {
        const cleanName = fullName.trim() || email.split("@")[0];
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              name: cleanName,
              role: registerRole,
              facility: roleMeta.facility,
            },
          },
        });

        if (error) {
          setFeedback({ type: "error", text: error.message });
          setLoading(false);
          return;
        }

        if (data.session && data.user) {
          persistLocalUserAndEnter({
            id: data.user.id,
            name: cleanName,
            email: email.trim(),
            role: registerRole,
          });
          return;
        }

        setFeedback({
          type: "success",
          text: "Akun berhasil dibuat! Silakan periksa email Anda untuk verifikasi, lalu masuk kembali.",
        });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setFeedback({
            type: "error",
            text: "Email atau kata sandi belum sesuai. Pastikan akun sudah terdaftar atau gunakan Masuk dengan Google.",
          });
          setLoading(false);
          return;
        }

        const role = (data.user?.user_metadata?.role as UserRole) ?? "public";
        const displayName =
          (data.user?.user_metadata?.name as string) ??
          data.user?.email?.split("@")[0] ??
          "Pengguna";

        persistLocalUserAndEnter({
          id: data.user.id,
          name: displayName,
          email: data.user.email ?? email.trim(),
          role,
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal terhubung ke layanan autentikasi. Periksa koneksi internet Anda.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F2F8FD] via-[#EAF4FC] to-[#E6F6F9] flex flex-col justify-between p-4 sm:p-6">
      {/* Minimal Clean Top Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-3 py-1">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#009EB8] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>

        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#00B4CC] to-[#0086A3] text-white flex items-center justify-center shadow-sm">
            <HeartPulse className="w-4 h-4" />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-sm sm:text-base text-slate-900">
              Sura<span className="text-[#009EB8]">Med</span>
            </span>
            <span className="block text-[9.5px] font-bold tracking-wider text-slate-400 uppercase">
              Surabaya Medical
            </span>
          </div>
        </Link>
      </header>

      {/* Main Split Card: LEFT = Professional Login Form, RIGHT = Editorial Medical Visual */}
      <main className="max-w-5xl w-full mx-auto my-6 sm:my-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-[28px] bg-white shadow-xl shadow-cyan-950/8 border border-white/80 overflow-hidden animate-[fadeIn_0.45s_ease]">
          {/* LEFT: CLEAN PROFESSIONAL AUTH FORM */}
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight">
                {authMode === "login" ? "Selamat Datang Kembali" : "Buat Akun SuraMed"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                {authMode === "login"
                  ? "Masuk untuk mengakses layanan rumah sakit dan informasi PMI Kota Surabaya."
                  : "Daftarkan akun Anda untuk memulai layanan kesehatan terpadu Surabaya."}
              </p>
            </div>

            {/* Clean Segmented Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mt-6 mb-5">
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
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setFeedback(null);
                }}
                className={`py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  authMode === "register"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Daftar Akun
              </button>
            </div>

            {feedback && (
              <div
                className={`mb-4 p-3 rounded-xl text-xs font-semibold border leading-relaxed ${
                  feedback.type === "error"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {authMode === "register" && (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Nama Lengkap</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Masukkan nama lengkap Anda"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Kategori Pengguna</label>
                    <select
                      value={registerRole}
                      onChange={(e) => setRegisterRole(e.target.value as UserRole)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:bg-white transition"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Alamat Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Kata Sandi</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="w-full mt-2 py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#00A8C8] to-[#0B7CC0] hover:brightness-105 shadow-card-sky flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? "Memproses..."
                  : authMode === "login"
                    ? "Masuk Sekarang"
                    : "Daftar & Masuk"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Subtle Divider + Google OAuth Sign-In Button Positioned Cleanly Below Email Form */}
            <div className="relative my-5 flex items-center justify-center">
              <div className="w-full border-t border-slate-200" />
              <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 whitespace-nowrap">
                atau lanjutkan dengan
              </span>
              <div className="w-full border-t border-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || loading}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-800 text-xs sm:text-sm font-bold shadow-xs flex items-center justify-center gap-2.5 transition cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>
                {googleLoading
                  ? "Menghubungkan ke Google..."
                  : authMode === "login"
                    ? "Lanjutkan dengan Google"
                    : "Daftar Cepat dengan Google"}
              </span>
            </button>

            <p className="mt-5 text-[11px] text-slate-400 text-center">
              Data akun dan privasi pasien dilindungi sesuai standar layanan kesehatan SuraMed.
            </p>
          </div>

          {/* RIGHT: CLEAN EDITORIAL MEDICAL SHOWCASE PANEL (Zero Testing Boxes!) */}
          <div className="lg:col-span-6 relative bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#007B94] text-white p-7 sm:p-10 flex flex-col justify-between overflow-hidden">
            {/* Soft Ambient Rings */}
            <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full border border-white/15" />

            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Jaringan Layanan Medis Surabaya</span>
              </div>
              <h2 className="text-2xl sm:text-[27px] font-extrabold leading-tight tracking-tight">
                Satu pintu akses layanan rumah sakit dan PMI Kota Surabaya.
              </h2>
              <p className="text-xs sm:text-sm text-cyan-50/90 leading-relaxed max-w-md">
                Pantau ketersediaan bed ruang rawat, percepat koordinasi rujukan gawat darurat,
                dan ketahui informasi stok darah secara akurat.
              </p>
            </div>

            {/* Integrated Doctor Portrait + Floating Micro Highlights */}
            <div className="relative z-10 mt-6 flex flex-col items-center">
              <div className="relative w-full max-w-[300px] sm:max-w-[320px]">
                {/* Floating mini card 1 */}
                <div className="hidden sm:flex items-center gap-2.5 absolute -left-8 top-8 z-20 bg-white/95 text-slate-800 px-3 py-2 rounded-2xl shadow-lg animate-float-slow">
                  <span className="w-7 h-7 rounded-full bg-cyan-100 text-[#009EB8] flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5" />
                  </span>
                  <div className="text-[11px] leading-tight">
                    <p className="font-extrabold">13 RS Rujukan</p>
                    <p className="text-slate-500 text-[10px]">5 Wilayah Surabaya</p>
                  </div>
                </div>

                {/* Floating mini card 2 */}
                <div
                  className="hidden sm:flex items-center gap-2.5 absolute -right-6 bottom-8 z-20 bg-white/95 text-slate-800 px-3 py-2 rounded-2xl shadow-lg animate-float-slow"
                  style={{ animationDelay: "1.8s" }}
                >
                  <span className="w-7 h-7 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                    <Droplets className="w-3.5 h-3.5" />
                  </span>
                  <div className="text-[11px] leading-tight">
                    <p className="font-extrabold">UDD PMI Aktif</p>
                    <p className="text-slate-500 text-[10px]">Stok &amp; Distribusi Darah</p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-t-[110px] rounded-b-3xl border border-white/25 bg-white/10 shadow-xl">
                  <img
                    src={assetPath("/images/doctor-slide-2.jpg")}
                    alt="Dokter SuraMed Surabaya"
                    decoding="async"
                    className="w-full h-[250px] sm:h-[285px] object-cover object-top"
                    style={{
                      maskImage:
                        "radial-gradient(ellipse 92% 94% at 50% 42%, black 70%, transparent 100%)",
                      WebkitMaskImage:
                        "radial-gradient(ellipse 92% 94% at 50% 42%, black 70%, transparent 100%)",
                    }}
                  />
                </div>
              </div>

              {/* Clean bottom trust strip */}
              <div className="mt-5 w-full grid grid-cols-3 gap-2 text-center bg-white/12 backdrop-blur-sm border border-white/20 rounded-2xl p-3">
                <div>
                  <p className="text-base font-extrabold">13+</p>
                  <p className="text-[10px] text-cyan-100 font-medium">RS Surabaya</p>
                </div>
                <div className="border-x border-white/20">
                  <p className="text-base font-extrabold">24/7</p>
                  <p className="text-[10px] text-cyan-100 font-medium">Pantau IGD</p>
                </div>
                <div>
                  <p className="text-base font-extrabold inline-flex items-center justify-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    Live
                  </p>
                  <p className="text-[10px] text-cyan-100 font-medium">Stok PMI</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-slate-400 py-1">
        © 2026 SuraMed · Surabaya Medical Network
      </footer>
    </div>
  );
}
