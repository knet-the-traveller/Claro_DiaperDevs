"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [profileName, setProfileName] = React.useState("Juan dela Cruz");
  const [profileNo, setProfileNo] = React.useState("2021-12345-MN-0");
  const [profileMeta, setProfileMeta] = React.useState("BSIT • 3rd Year");
  const [avatar, setAvatar] = React.useState("JD");

  React.useEffect(() => {
    const session = localStorage.getItem("claro_session");
    if (session === "staff") {
      setProfileName("Prof. CCIS Staff");
      setProfileNo("CCIS Administrator");
      setProfileMeta("IT Department");
      setAvatar("CS");
    } else {
      setProfileName("Juan dela Cruz");
      setProfileNo("2021-12345-MN-0");
      setProfileMeta("BSIT • 3rd Year");
      setAvatar("JD");
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("claro_session");
    router.push("/login");
  };

  // Helper function to check if link is active
  const isActive = (path: string) => {
    return pathname === path;
  };

  const activeClass = "bg-brand-gold-active text-brand-maroon font-semibold text-sm rounded-xl shadow-md";
  const inactiveClass = "text-brand-maroon-light hover:text-brand-cream hover:bg-white/5 font-medium text-sm rounded-xl";

  return (
    <aside className="w-[240px] bg-brand-maroon flex flex-col p-6 gap-6 h-screen flex-shrink-0 select-none">
      {/* Brand logo */}
      <div className="flex items-center gap-3 bg-transparent p-2">
        <Image 
          src="/claro-logo.png" 
          alt="Claro Logo" 
          width={32} 
          height={32} 
          className="object-contain"
        />
        <span className="text-xl font-bold text-white">Claro</span>
      </div>

      {/* Authenticated Student Profile Card */}
      <div className="flex flex-col gap-2.5 py-3 border-b border-white/10">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-[36px] h-[36px] bg-brand-gold-active text-brand-maroon rounded-full flex justify-center items-center font-bold text-xs flex-shrink-0">
              {avatar}
            </div>
            <div className="flex flex-col overflow-hidden text-left">
              <span className="text-xs font-semibold text-brand-cream truncate">{profileName}</span>
              <span className="text-[9px] text-brand-maroon-light truncate">{profileNo}</span>
              <span className="text-[9px] text-brand-maroon-light truncate">{profileMeta}</span>
            </div>
          </div>
          <button 
            type="button"
            onClick={handleLogout}
            title="Log Out"
            className="text-brand-maroon-light hover:text-brand-cream hover:bg-white/10 p-2 rounded-lg transition-all border-none bg-transparent cursor-pointer flex-shrink-0"
          >
            <i className="fa-solid fa-right-from-bracket text-xs"></i>
          </button>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex flex-col gap-2 flex-1">
        <Link 
          href="/" 
          className={`flex items-center gap-3 px-4 py-3 transition-all ${isActive('/') ? activeClass : inactiveClass}`}
        >
          <i className="fa-solid fa-folder-open"></i> My Issues
        </Link>
        
        <Link 
          href="/ticket-history" 
          className={`flex items-center gap-3 px-4 py-3 transition-all ${isActive('/ticket-history') ? activeClass : inactiveClass}`}
        >
          <i className="fa-solid fa-clock-rotate-left"></i> Ticket History
        </Link>
        
        <Link 
          href="/announcements" 
          className={`flex items-center gap-3 px-4 py-3 transition-all ${isActive('/announcements') ? activeClass : inactiveClass}`}
        >
          <i className="fa-solid fa-bullhorn"></i> Announcements
        </Link>
        
        <Link 
          href="/faq" 
          className={`flex items-center gap-3 px-4 py-3 transition-all ${isActive('/faq') ? activeClass : inactiveClass}`}
        >
          <i className="fa-solid fa-circle-question"></i> FAQ
        </Link>
      </nav>
    </aside>
  );
}
