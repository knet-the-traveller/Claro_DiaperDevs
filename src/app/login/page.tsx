"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function LoginPage() {
  const router = useRouter();
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg("Please fill in all credentials.");
      return;
    }
    
    setIsLoading(true);
    setErrorMsg("");

    // Simulate authentication loop
    setTimeout(() => {
      setIsLoading(false);
      if (!isAdminMode) {
        localStorage.setItem("claro_session", "student");
        // Redirect student to finishing chat dashboard
        router.push("/");
      } else {
        localStorage.setItem("claro_session", "staff");
        // Redirect staff to admin dashboard
        router.push("/admin/dashboard");
      }
    }, 1200);
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <div className="relative w-screen h-screen flex justify-center items-center overflow-hidden bg-stone-950 font-sans">
      {/* Blurred Campus Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center filter blur-[6px] scale-[1.08] brightness-[0.65] select-none pointer-events-none transition-all duration-700" 
        style={{ backgroundImage: "url('/campus_exterior.png')" }}
      />
      
      {/* Backdrop Dynamic Tint overlay */}
      <div 
        className={`absolute inset-0 transition-all duration-700 ${
          isAdminMode 
            ? "bg-gradient-to-tr from-stone-950/70 via-brand-maroon-dark/30 to-stone-900/50" 
            : "bg-gradient-to-tr from-brand-maroon/20 via-stone-950/60 to-black/30"
        }`} 
      />

      {/* Top Right Status Indicators */}
      <div className="absolute top-5 right-6 z-40 flex items-center gap-3 bg-white/90 backdrop-blur-md px-4 py-2 rounded-full border border-brand-cream/30 shadow-[0_2px_12px_rgba(0,0,0,0.08)] text-[10px] font-bold tracking-wide uppercase select-none">
        <div className="flex items-center gap-1.5 text-stone-750">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block"></span>
          Portal: Online
        </div>
        <div className="flex items-center gap-1.5 text-stone-750 border-l border-stone-250 pl-3">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse inline-block"></span>
          Wi-Fi: Degraded
        </div>
      </div>

      {/* Login Card Form Container */}
      <div className="relative z-10 w-full max-w-[420px] px-4">
        <div 
          className={`transition-all duration-500 ease-in-out rounded-2xl shadow-2xl p-8 border ${
            isAdminMode 
              ? "bg-[#5a1014]/90 backdrop-blur-lg border-brand-gold-active/20 text-white" 
              : "bg-white border-brand-cream text-stone-800"
          }`}
        >
          {/* Logo / Header Branding */}
          <div className="flex flex-col items-center text-center mb-6">
            <Image 
              src="/claro-logo.png" 
              alt="Claro Logo" 
              width={80} 
              height={80} 
              className="mx-auto mb-4 object-contain"
              priority
            />
            <h2 className="text-xl font-extrabold tracking-tight">
              {isAdminMode ? "PUP CCIS Service Desk" : "Claro Student Portal"}
            </h2>
            <p className={`text-[11px] mt-1 font-medium ${isAdminMode ? "text-brand-maroon-light" : "text-stone-400"}`}>
              {isAdminMode ? "Institutional Administrator Terminal" : "University Service Roadblock Clearing Point"}
            </p>
          </div>

          {/* Segmented Role Toggle Control Switches */}
          <div className={`flex p-1 rounded-xl mb-6 border transition-all ${
            isAdminMode 
              ? "bg-black/20 border-white/5" 
              : "bg-stone-50 border-stone-150"
          }`}>
            <button
              type="button"
              onClick={() => {
                setIsAdminMode(false);
                setErrorMsg("");
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-extrabold tracking-wide cursor-pointer transition-all ${
                !isAdminMode
                  ? "bg-brand-maroon text-white shadow-sm"
                  : "text-stone-400 hover:text-stone-200"
              }`}
            >
              Isko / Iska (Student)
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAdminMode(true);
                setErrorMsg("");
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-extrabold tracking-wide cursor-pointer transition-all ${
                isAdminMode
                  ? "bg-brand-gold-active text-brand-maroon shadow-sm"
                  : "text-stone-400 hover:text-stone-500"
              }`}
            >
              University Staff
            </button>
          </div>

          {/* Error Message banner */}
          {errorMsg && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-red-50 border border-red-250 text-[11px] font-semibold text-red-600 flex items-center gap-1.5">
              <i className="fa-solid fa-circle-exclamation"></i>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Microsoft 365 Federated Sign In */}
            <button
              type="button"
              className={`flex items-center justify-center gap-3 w-full py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer border ${
                isAdminMode 
                  ? "bg-white/10 hover:bg-white/15 border-white/10 text-white" 
                  : "bg-white hover:bg-stone-50 border-stone-200 text-stone-700"
              }`}
            >
              {/* Microsoft Grid Squares Logo */}
              <div className="grid grid-cols-2 gap-[2px] w-[14px] h-[14px]">
                <div className="bg-[#f25022] w-1.5 h-1.5"></div>
                <div className="bg-[#7fba00] w-1.5 h-1.5"></div>
                <div className="bg-[#00a4ef] w-1.5 h-1.5"></div>
                <div className="bg-[#ffb900] w-1.5 h-1.5"></div>
              </div>
              Sign in with Microsoft 365
            </button>

            {/* Separator line */}
            <div className="flex items-center gap-3 w-full my-1">
              <div className={`flex-1 h-[1px] ${isAdminMode ? 'bg-white/10' : 'bg-stone-150'}`}></div>
              <span className="text-[9px] font-extrabold text-stone-400 tracking-wider">OR</span>
              <div className={`flex-1 h-[1px] ${isAdminMode ? 'bg-white/10' : 'bg-stone-150'}`}></div>
            </div>

            {/* Webmail / ID input */}
            <div className="flex flex-col gap-1.5">
              <label className={`text-[10px] font-bold uppercase tracking-wider ${isAdminMode ? 'text-brand-maroon-light' : 'text-stone-500'}`}>
                {isAdminMode ? "Staff Webmail" : "Webmail / Student ID"}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <i className="fa-regular fa-envelope text-xs"></i>
                </span>
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isAdminMode ? "staff.name@pup.edu.ph" : "student@pup.edu.ph (or student no.)"}
                  className={`w-full pl-9 pr-4 py-2.5 rounded-xl text-xs outline-none transition-all border ${
                    isAdminMode
                      ? "bg-black/25 focus:bg-black/35 border-white/10 focus:border-brand-gold-active text-white placeholder-stone-400"
                      : "bg-stone-50/50 focus:bg-white border-stone-200 focus:border-brand-maroon text-stone-850"
                  }`}
                />
              </div>
            </div>

            {/* Password input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className={`text-[10px] font-bold uppercase tracking-wider ${isAdminMode ? 'text-brand-maroon-light' : 'text-stone-500'}`}>
                  Password
                </label>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <i className="fa-solid fa-lock text-xs"></i>
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full pl-9 pr-10 py-2.5 rounded-xl text-xs outline-none transition-all border ${
                    isAdminMode
                      ? "bg-black/25 focus:bg-black/35 border-white/10 focus:border-brand-gold-active text-white placeholder-stone-400"
                      : "bg-stone-50/50 focus:bg-white border-stone-200 focus:border-brand-maroon text-stone-850"
                  }`}
                />
                {/* Toggle Eye Button */}
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-600 transition-colors cursor-pointer"
                >
                  <i className={`fa-regular ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                </button>
              </div>
            </div>

            {/* Submission Action Button */}
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer hover:scale-[1.01] flex justify-center items-center gap-2 mt-2 ${
                isAdminMode
                  ? "bg-red-600 hover:bg-red-700 text-white shadow-red-950/20"
                  : "bg-brand-maroon hover:bg-brand-maroon-hover text-white shadow-brand-maroon/20"
              }`}
            >
              {isLoading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  Authenticating...
                </>
              ) : (
                isAdminMode ? "Access Department Dashboard" : "Enter Claro Portal"
              )}
            </button>
          </form>

          {/* Utility bottom links row */}
          <div className="flex justify-between items-center mt-6 border-t pt-4 border-dashed border-stone-150/20">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                alert("Need help? Please contact CCIS IT support at ccis.it@pup.edu.ph.");
              }}
              className={`text-xs font-semibold transition-colors ${
                isAdminMode ? "text-stone-300 hover:text-brand-gold-active" : "text-stone-500 hover:text-brand-maroon"
              }`}
            >
              Help / Contact IT
            </a>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                alert("Password recovery link has been dispatched to your Microsoft 365 secondary authentication account.");
              }}
              className={`text-xs font-bold transition-colors ${
                isAdminMode ? "text-brand-gold-active hover:text-brand-gold" : "text-brand-gold hover:text-brand-gold-active"
              }`}
            >
              Forgot Password?
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
