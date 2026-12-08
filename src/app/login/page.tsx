"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  Plus,
  User,
} from "lucide-react";
import { DEMO_ACCOUNTS, UserRole } from "@/data/surabayaSeed";
import { assetPath } from "@/lib/assetPath";
import {
  formatFirebaseAuthError,
  isFirebaseConfigured,
  missingFirebaseKeys,
  registerWithFirebaseEmail,
  resolveFirebaseUserRole,
  signInWithFirebaseEmail,
  signInWithFirebaseGoogle,
  signOutFirebase,
} from "@/lib/firebase/client";
import { getSupabaseClient } from "@/lib/supabase/client";

const ROLE_OPTIONS: Array<{ value: UserRole; label: string; facility: string }> = [
  { value: "public", label: "Masyarakat / Pasien", facility: "Warga Kota Surabaya" },
  { value: "operator_rs", label: "Tenaga Kesehatan / Operator RS", facility: "RS Rujukan Surabaya" },
  { value: "operator_pmi", label: "Petugas UDD PMI Surabaya", facility: "UDD PMI Embong Ploso" },
];

const STAFF_CREDENTIALS: Array<{
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}> = [
  {
    id: "usr-superadmin-temp",
    name: "Super Admin",
    email: "superadmin@suramed.id",
    password: "SuramedAdmin2026!",
    role: "super_admin",
  },
  {
    id: "usr-nakes-suramed",
    name: "dr. Hendra Wijaya, Sp.PD",
    email: "nakes@suramed.id",
    password: "SuramedNakes2026!",
    role: "operator_rs",
  },
  {
    id: "usr-pmi-suramed",
    name: "Ns. Rina Kartika",
    email: "pmi@suramed.id",
    password: "SuramedPmi2026!",
    role: "operator_pmi",
  },
];

const STAFF_ACCOUNT_IDS = new Set(STAFF_CREDENTIALS.map((c) => c.id));

const NETWORK_HIGHLIGHTS = [
  { value: "13 RS", label: "Rujukan 5 Wilayah" },
  { value: "UDD PMI", label: "Stok & Donor Live" },
  { value: "Triase", label: "IGD & ICU Real-Time" },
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
      if (STAFF_ACCOUNT_IDS.has(userObj.id)) {
        sessionStorage.setItem("suramed_admin_session", "verified");
      } else {
        sessionStorage.removeItem("suramed_admin_session");
      }
    }
    router.push("/dashboard");
  };

  const handleGoogleSignIn = async () => {
    setFeedback(null);

    if (!isFirebaseConfigured) {
      setFeedback({
        type: "error",
        text: `Konfigurasi Firebase belum terbaca pada build ini (kosong: ${missingFirebaseKeys.join(", ")}). Pastikan tersimpan di Environment Variables (Vercel / GitHub Secrets), lalu jalankan ulang deploy.`,
      });
      return;
    }

    setGoogleLoading(true);
    try {
      const fbUser = await signInWithFirebaseGoogle();
      const userEmail = fbUser.email ?? "";
      const resolvedRole = resolveFirebaseUserRole(
        userEmail,
        authMode === "register" ? registerRole : "public"
      );
      persistLocalUserAndEnter({
        id: fbUser.uid,
        name: fbUser.displayName || userEmail.split("@")[0] || "Pengguna",
        email: userEmail,
        role: resolvedRole,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: formatFirebaseAuthError(err),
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

    // Built-in official staff credentials (Super Admin, Nakes, & Petugas PMI)
    const matchedStaff =
      authMode === "login"
        ? STAFF_CREDENTIALS.find(
            (acc) => acc.email === normalizedEmail && acc.password === password
          )
        : undefined;

    if (matchedStaff) {
      setLoading(true);
      try {
        await signOutFirebase().catch(() => {});
        if (supabase) {
          await supabase.auth.signOut().catch(() => {});
        }
        persistLocalUserAndEnter({
          id: matchedStaff.id,
          name: matchedStaff.name,
          email: matchedStaff.email,
          role: matchedStaff.role,
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    // Primary Email/Password Auth: Firebase
    if (isFirebaseConfigured) {
      setLoading(true);
      try {
        if (authMode === "register") {
          const cleanName = fullName.trim() || normalizedEmail.split("@")[0];
          const fbUser = await registerWithFirebaseEmail(
            cleanName,
            normalizedEmail,
            password,
            registerRole
          );
          persistLocalUserAndEnter({
            id: fbUser.uid,
            name: cleanName,
            email: fbUser.email ?? normalizedEmail,
            role: resolveFirebaseUserRole(fbUser.email, registerRole),
          });
          return;
        }

        const fbUser = await signInWithFirebaseEmail(normalizedEmail, password);
        const userEmail = fbUser.email ?? normalizedEmail;
        persistLocalUserAndEnter({
          id: fbUser.uid,
          name: fbUser.displayName || userEmail.split("@")[0] || "Pengguna",
          email: userEmail,
          role: resolveFirebaseUserRole(userEmail, "public"),
        });
        return;
      } catch (err) {
        setFeedback({ type: "error", text: formatFirebaseAuthError(err) });
      } finally {
        setLoading(false);
      }
      return;
    }

    // Fallback Email/Password Auth: Supabase
    if (!supabase) {
      setFeedback({
        type: "error",
        text: "Layanan autentikasi belum terkonfigurasi. Silakan lengkapi konfigurasi Firebase.",
      });
      return;
    }

    setLoading(true);
    try {
      if (authMode === "register") {
        const cleanName = fullName.trim() || normalizedEmail.split("@")[0];
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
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
            email: normalizedEmail,
            role: registerRole,
          });
          return;
        }

        setFeedback({
          type: "success",
          text: "Akun berhasil dibuat. Periksa email Anda untuk verifikasi, lalu masuk kembali.",
        });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) {
          setFeedback({
            type: "error",
            text: "Email atau kata sandi belum sesuai. Pastikan akun sudah terdaftar atau gunakan akun Super Admin sementara.",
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
          email: data.user.email ?? normalizedEmail,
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
    <div
      className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8"
      style={{
        backgroundColor: "#F4F8FD",
        backgroundImage:
          "radial-gradient(circle at 12% 8%, rgba(27, 132, 242, 0.11) 0%, transparent 44%), radial-gradient(circle at 88% 92%, rgba(15, 76, 129, 0.08) 0%, transparent 46%)",
      }}
    >
      {/* Unified Minimalist Split Frame */}
      <main className="w-full max-w-[1120px] bg-white rounded-[28px] shadow-[0_24px_70px_rgba(11,57,96,0.09)] border border-slate-200/75 p-2.5 sm:p-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[660px] gap-2.5 sm:gap-3">
          {/* LEFT PANEL: CRISP MINIMALIST AUTH FORM */}
          <div className="lg:col-span-6 px-5 py-6 sm:px-10 sm:py-9 lg:px-12 flex flex-col justify-between">
            {/* Minimal Top Header Inside White Panel */}
            <div className="flex items-center justify-between gap-3">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0F4C81] to-[#1B84F2] text-white flex items-center justify-center shadow-xs">
                  <HeartPulse className="w-4 h-4" />
                </div>
                <span className="font-bold text-base tracking-tight text-[#0B3960]">
                  Sura<span className="text-[#1B84F2]">Med</span>
                </span>
              </Link>

              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/75 text-xs font-semibold text-slate-600 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Beranda
              </Link>
            </div>

            {/* Form Body */}
            <div className="my-8 sm:my-10 max-w-[400px] w-full mx-auto">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF6FF] border border-[#D4E8FF] text-[#0F4C81] text-[11px] font-semibold mb-4">
                <Plus className="w-3 h-3 stroke-[2.6] text-[#1B84F2]" />
                <span>Layanan Kesehatan Surabaya 24/7</span>
              </div>

              <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-[#0F172A] leading-[1.15]">
                {authMode === "login" ? "Masuk ke SuraMed" : "Buat Akun Baru"}
              </h1>
              <p className="text-xs sm:text-[13.5px] text-slate-500 mt-2 leading-relaxed">
                {authMode === "login"
                  ? "Akses layanan rumah sakit rujukan, antrean pasien, dan informasi stok darah PMI Kota Surabaya."
                  : "Daftarkan akun Anda untuk memulai pemantauan dan layanan kesehatan terpadu."}
              </p>

              {/* Minimal Pill Mode Switch */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-slate-100 mt-6 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setFeedback(null);
                  }}
                  className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                    authMode === "login"
                      ? "bg-white text-[#0F172A] shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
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
                  className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                    authMode === "register"
                      ? "bg-white text-[#0F172A] shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Daftar Akun
                </button>
              </div>

              {feedback && (
                <div
                  className={`mb-4 p-3 rounded-xl text-xs font-medium border leading-relaxed ${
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
                          placeholder="Nama lengkap Anda"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Kategori Pengguna
                      </label>
                      <select
                        value={registerRole}
                        onChange={(e) => setRegisterRole(e.target.value as UserRole)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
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
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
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
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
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

                {/* Primary Pill CTA Button (LifeAid Style) */}
                <button
                  type="submit"
                  disabled={loading || googleLoading}
                  className="w-full mt-2 py-2.5 pl-6 pr-2.5 rounded-full font-semibold text-sm text-white bg-[#1B84F2] hover:bg-[#136FD3] shadow-md shadow-blue-500/20 flex items-center justify-between transition cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {loading
                      ? "Memproses..."
                      : authMode === "login"
                        ? "Masuk Sekarang"
                        : "Daftar & Masuk"}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-white text-[#1B84F2] flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                  </span>
                </button>
              </form>

              {/* Divider + Google Sign-In Below Email Form */}
              <div className="relative my-5 flex items-center justify-center">
                <div className="w-full border-t border-slate-200/80" />
                <span className="bg-white px-3 text-[11px] font-medium text-slate-400 whitespace-nowrap">
                  atau lanjutkan dengan
                </span>
                <div className="w-full border-t border-slate-200/80" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || loading}
                className="w-full py-2.5 px-5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 transition cursor-pointer disabled:opacity-60"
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
                      : "Daftar dengan Google"}
                </span>
              </button>
            </div>

            {/* Quiet Footer Note Inside White Panel */}
            <p className="text-[11px] text-slate-400 text-center sm:text-left">
              © 2026 SuraMed · Privasi akun &amp; data medis terjaga.
            </p>
          </div>

          {/* RIGHT PANEL: ARCHITECTURAL EDITORIAL DOCTOR PORTRAIT & UNIFIED TELEMETRY DOCK */}
          <div className="lg:col-span-6 relative rounded-[22px] overflow-hidden bg-[#EAECEF] min-h-[520px] sm:min-h-[540px] lg:min-h-full">
            {/* Centered 3:4 Natural-Light Editorial Portrait */}
            <img
              src={assetPath("/images/login-doctor.jpg")}
              alt="Dokter layanan medis terpadu Kota Surabaya"
              decoding="async"
              fetchPriority="high"
              className="absolute inset-0 w-full h-full object-cover object-[50%_10%] lg:object-[50%_18%]"
            />

            {/* Subtle Architectural Dark-Navy Bottom Vignette */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(11,37,69,0.08) 0%, rgba(11,37,69,0) 34%, rgba(11,37,69,0.28) 54%, rgba(8,31,58,0.86) 78%, rgba(6,24,46,0.97) 100%)",
              }}
            />

            {/* Clean Top Context Bar */}
            <div className="relative z-10 p-5 sm:p-6 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-white/60 text-[11px] font-semibold text-[#0B3960] shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                SuraMed · Kota Surabaya
              </span>

              <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-[#0B3960]/45 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white/95">
                Siaga 24 Jam
              </span>
            </div>

            {/* Unified Bottom Editorial Copy + Hairline 3-Column Glass Telemetry Dock */}
            <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-7 space-y-4">
              <div className="space-y-1.5">
                <h2 className="text-[20px] sm:text-[22px] font-bold text-white tracking-tight leading-snug max-w-[360px]">
                  Koordinasi Layanan Medis Surabaya dalam Satu Portal
                </h2>
                <p className="text-xs text-sky-100/85 leading-relaxed max-w-[380px]">
                  Pantau antrean IGD, ketersediaan bed ICU rumah sakit rujukan, dan stok darah UDD PMI secara terpadu.
                </p>
              </div>

              <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 px-3 py-3.5 grid grid-cols-3 divide-x divide-white/20 text-center">
                {NETWORK_HIGHLIGHTS.map((item) => (
                  <div key={item.value} className="px-2">
                    <p className="text-sm sm:text-[15px] font-bold text-white tracking-tight leading-none">
                      {item.value}
                    </p>
                    <p className="text-[10.5px] text-sky-100/80 font-medium mt-1.5 leading-tight">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
