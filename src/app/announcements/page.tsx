"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";

interface Announcement {
  id: number;
  title: string;
  category: "Holiday/Suspension" | "Exam Reschedule" | "Event";
  date: string;
  description: string;
}

const ANNOUNCEMENTS_DATA: Announcement[] = [
  {
    "id": 1,
    "title": "Class Suspension: Heavy Rainfall Advisory",
    "category": "Holiday/Suspension",
    "date": "2026-06-15",
    "description": "Due to the heavy rainfall warning issued by PAGASA for Metro Manila, all face-to-face classes and administrative work at PUP Main Campus are suspended for today. Online classes shall proceed as scheduled. Students and faculty are advised to stay safe and monitor official PUP social media pages for further updates."
  },
  {
    "id": 2,
    "title": "Midterm Examination Schedule Moved",
    "category": "Exam Reschedule",
    "date": "2026-06-20",
    "description": "The CCIS Midterm Examinations originally set for June 20-24, 2026 have been moved to June 27-July 1, 2026 due to the ongoing system maintenance of the university's online learning platform. Updated examination schedules per section will be posted on the department's official Facebook page and through your class advisers."
  },
  {
    "id": 3,
    "title": "PUP Foundation Day Celebration",
    "category": "Event",
    "date": "2026-06-18",
    "description": "Join us in celebrating the Polytechnic University of the Philippines' Founding Anniversary! A week-long celebration featuring academic exhibits, sports fests, cultural performances, and a job fair will be held at the Main Campus from June 18-22, 2026. All students and faculty are encouraged to participate in the various activities lined up for this milestone event."
  },
  {
    "id": 4,
    "title": "Declaration of Special Non-Working Holiday",
    "category": "Holiday/Suspension",
    "date": "2026-06-24",
    "description": "In observance of the Eid'l Adha, June 24, 2026 has been declared a special non-working holiday. All classes, whether face-to-face or online, and administrative work are suspended. Regular classes and office work will resume on the next working day."
  },
  {
    "id": 5,
    "title": "Final Examination Schedule for AY 2025-2026",
    "category": "Exam Reschedule",
    "date": "2026-07-10",
    "description": "Please be informed that the Final Examinations for the Second Semester, AY 2025-2026 will now be held from July 13-17, 2026, moved from the original July 6-10, 2026 schedule. This adjustment was made to accommodate the make-up classes affected by recent class suspensions. Coordinate with your respective instructors for the finalized exam schedule per subject."
  },
  {
    "id": 6,
    "title": "INTE 202 Project Presentation Day",
    "category": "Event",
    "date": "2026-07-02",
    "description": "All BSIT students enrolled in INTE 202 (Application Development and Emerging Technologies) are required to attend the Project Presentation Day on July 2, 2026, 8:00 AM onwards at the CCIS Computer Laboratories. Each group will showcase their developed systems to a panel of faculty members. Attendance is mandatory and counts toward your final project grade."
  },
  {
    "id": 7,
    "title": "Suspension of Classes Due to Power Interruption",
    "category": "Holiday/Suspension",
    "date": "2026-06-12",
    "description": "Due to a scheduled power interruption affecting the Sta. Mesa area from 7:00 AM to 5:00 PM, all face-to-face classes and on-site administrative transactions at PUP Main Campus are suspended for today. Online classes may continue at the discretion of individual faculty members, provided students have access to mobile data or alternative power sources."
  },
  {
    "id": 8,
    "title": "Shift in Quiz and Long Exam Schedules for Statistics Courses",
    "category": "Exam Reschedule",
    "date": "2026-06-22",
    "description": "Due to the university-wide event happening this week, all scheduled quizzes and long examinations for Probability and Statistics courses (originally on June 22-23, 2026) are moved to June 29-30, 2026. Topics covered will remain the same, including probability distributions, joint PMFs, and Chebyshev's Theorem. Please continue reviewing as scheduled."
  },
  {
    "id": 9,
    "title": "Tech Innovation Fair 2026",
    "category": "Event",
    "date": "2026-08-05",
    "description": "The College of Computer and Information Sciences invites all students to the Tech Innovation Fair 2026, happening on August 5-6, 2026 at the PUP Grandstand. This event will feature student-led tech projects, startup pitches, coding competitions, and guest talks from industry professionals. Registration booths will open one week prior to the event."
  },
  {
    "id": 10,
    "title": "Adjusted Class Schedule for Enrollment Week",
    "category": "Holiday/Suspension",
    "date": "2026-08-10",
    "description": "In preparation for the enrollment period for the First Semester, AY 2026-2027, classes for currently enrolled students will be suspended on August 10-11, 2026. Faculty and staff are required to report for enrollment-related duties. Students may use this time to settle their requirements and check their enrollment schedules through the iSTAR portal."
  },
  {
    "id": 11,
    "title": "Career Orientation and Job Fair for Graduating Students",
    "category": "Event",
    "date": "2026-08-15",
    "description": "All graduating students of CCIS are invited to attend the Career Orientation and Job Fair on August 15, 2026 at the PUP Multi-Purpose Hall. Various IT companies and BPOs will be present for on-the-spot interviews and hiring. Bring multiple copies of your resume and dress in business attire."
  }
];

const getDepartment = (category: string, title: string) => {
  const t = title.toLowerCase();
  if (
    t.includes("ccis") ||
    t.includes("inte 202") ||
    t.includes("statistics") ||
    t.includes("tech innovation") ||
    t.includes("career orientation")
  ) {
    return "College of Computer and Information Sciences (CCIS)";
  }
  if (category === "Holiday/Suspension") {
    return "Office of the President / PUP Administration";
  }
  if (category === "Exam Reschedule") {
    return "Office of the Vice President for Academic Affairs";
  }
  return "Office of Student Affairs & Services";
};

export default function AnnouncementsPage() {
  const router = useRouter();
  const [isStudent, setIsStudent] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [activeTab, setActiveTab] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Authentication check
  useEffect(() => {
    const session = localStorage.getItem("claro_session");
    if (!session) {
      router.push("/login");
    } else if (session === "staff") {
      router.push("/admin/dashboard");
    } else {
      setIsStudent(true);
    }
  }, [router]);

  const handleCardClick = (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
  };

  const closeInspectorModal = () => {
    setSelectedAnnouncement(null);
  };

  const getCategoryStyles = (category: string) => {
    switch (category) {
      case "Holiday/Suspension":
        return {
          borderClass: "border-l-red-500",
          pillClass: "bg-red-50 text-red-700 border-red-200",
          avatarClass: "bg-red-50 text-red-600",
          code: "HS"
        };
      case "Exam Reschedule":
        return {
          borderClass: "border-l-amber-500",
          pillClass: "bg-amber-50 text-amber-700 border-amber-200",
          avatarClass: "bg-amber-50 text-amber-600",
          code: "EX"
        };
      case "Event":
      default:
        return {
          borderClass: "border-l-teal-500",
          pillClass: "bg-teal-50 text-teal-700 border-teal-200",
          avatarClass: "bg-teal-50 text-teal-600",
          code: "EV"
        };
    }
  };

  // Filter and Search logic
  const filteredAnnouncements = ANNOUNCEMENTS_DATA.filter(ann => {
    const matchesTab = activeTab === "All" || ann.category === activeTab;
    const dept = getDepartment(ann.category, ann.title);
    const matchesSearch = ann.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          ann.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          dept.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  if (!isStudent) {
    return null;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-brand-cream select-none">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Dynamic Header Block (Cohesive Card Banner Design) */}
        <header className="p-6 pb-2 flex-shrink-0 flex flex-col">
          <div className="bg-brand-maroon border border-brand-gold-active/30 rounded-2xl overflow-hidden shadow-md">
            {/* Top Maroon Section */}
            <div className="p-6 flex flex-col gap-1.5">
              <span className="text-[10px] font-extrabold text-brand-gold-active tracking-wider uppercase">
                CAMPUS BROADCASTS
              </span>
              <h1 className="text-white text-2xl font-extrabold tracking-tight">
                University Notices & Academic Advisories
              </h1>
            </div>
            {/* Connected Bottom Accent Strip */}
            <div className="bg-[#f5f4f0] px-6 py-2.5 flex items-center border-t border-brand-gold-active/15">
              <span className="w-2 h-2 rounded-full bg-brand-gold-active inline-block mr-2 animate-pulse"></span>
              <span className="text-[10px] font-bold text-brand-maroon uppercase tracking-wide">
                Notice board active — stay informed about scheduling updates and academic bulletins.
              </span>
            </div>
          </div>
        </header>

        {/* Toolbar & Filter Bar */}
        <div className="px-6 py-2 flex flex-col sm:flex-row gap-4 items-center justify-between flex-shrink-0">
          {/* Category Tabs */}
          <div className="flex bg-white p-1 rounded-xl border border-brand-cream shadow-sm flex-shrink-0">
            {["All", "Holiday/Suspension", "Exam Reschedule", "Event"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === tab
                    ? "bg-brand-maroon text-white shadow-sm"
                    : "text-stone-500 hover:text-brand-maroon hover:bg-stone-50"
                }`}
              >
                {tab === "All" ? "All Broadcasts" : tab}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
              <i className="fa-solid fa-magnifying-glass text-xs"></i>
            </span>
            <input
              type="text"
              placeholder="Search advisories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-brand-cream rounded-xl text-xs text-stone-700 outline-none focus:border-brand-maroon shadow-sm transition-all"
            />
          </div>
        </div>

        {/* Announcements Scroll Viewport */}
        <main className="flex-1 overflow-y-auto px-6 pb-6 mt-2">
          {filteredAnnouncements.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAnnouncements.map((ann) => {
                const styles = getCategoryStyles(ann.category);
                const dept = getDepartment(ann.category, ann.title);
                return (
                  <div
                    key={ann.id}
                    onClick={() => handleCardClick(ann)}
                    className={`bg-white border border-brand-cream rounded-xl p-5 flex gap-4 shadow-sm border-l-4 ${styles.borderClass} transition-all duration-300 ease-in-out hover:-translate-y-1.5 hover:shadow-md cursor-pointer`}
                  >
                    {/* Left circular avatar token */}
                    <div className={`w-11 h-11 rounded-full flex justify-center items-center flex-shrink-0 font-extrabold text-[13px] ${styles.avatarClass}`}>
                      {styles.code}
                    </div>

                    {/* Right content flow */}
                    <div className="flex-1 flex flex-col min-w-0">
                      <h3 className="text-slate-900 font-semibold text-sm line-clamp-1 leading-snug">
                        {ann.title}
                      </h3>
                      
                      {/* Metadata row */}
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <div className="flex items-center text-stone-400 text-[10px]">
                          <i className="fa-regular fa-calendar mr-1"></i>
                          <span>{ann.date}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full border text-[9px] font-extrabold tracking-wide uppercase ${styles.pillClass}`}>
                          {ann.category}
                        </span>
                      </div>

                      {/* Advisory description */}
                      <p className="text-xs text-slate-500 line-clamp-3 mt-2.5 leading-relaxed">
                        {ann.description}
                      </p>

                      {/* Department attribution */}
                      <span className="text-[9px] text-stone-400 mt-3 font-medium truncate italic">
                        Issued by: {dept}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-center text-stone-400 border border-dashed border-brand-cream bg-white/50 rounded-2xl gap-2.5">
              <i className="fa-solid fa-inbox text-3xl text-stone-300"></i>
              <p className="text-xs font-semibold">No campus broadcasts found matching your criteria</p>
              <p className="text-[10px] text-stone-400">Try adjusting your category filter or search keywords</p>
            </div>
          )}
        </main>
      </div>

      {/* Modal Inspector Overlay */}
      {selectedAnnouncement && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-5">
          <div className="bg-white border border-brand-cream rounded-2xl w-full max-w-[550px] max-h-[85vh] flex flex-col shadow-2xl animate-slide-up">
            <div className="px-5 py-4 border-b border-brand-cream flex justify-between items-center">
              <span className="text-brand-maroon text-xs font-bold uppercase tracking-wider">
                <i className="fa-solid fa-bullhorn mr-1.5"></i> Notice Details
              </span>
              <button
                className="bg-none border-none text-stone-500 hover:text-stone-800 text-lg cursor-pointer"
                onClick={closeInspectorModal}
              >
                &times;
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex flex-col gap-4">
              {/* Header Info */}
              <div className="flex gap-4 items-start">
                <div className={`w-12 h-12 rounded-full flex justify-center items-center flex-shrink-0 font-extrabold text-sm ${getCategoryStyles(selectedAnnouncement.category).avatarClass}`}>
                  {getCategoryStyles(selectedAnnouncement.category).code}
                </div>
                <div className="flex-1 min-w-0">
                  <span className={`px-2.5 py-0.5 rounded-full border text-[9px] font-extrabold tracking-wide uppercase ${getCategoryStyles(selectedAnnouncement.category).pillClass}`}>
                    {selectedAnnouncement.category}
                  </span>
                  <h2 className="text-stone-900 text-base font-bold mt-2 leading-snug">
                    {selectedAnnouncement.title}
                  </h2>
                  <div className="flex items-center text-stone-400 text-xs mt-1.5 gap-2">
                    <i className="fa-regular fa-calendar"></i>
                    <span>Issued on {selectedAnnouncement.date}</span>
                  </div>
                </div>
              </div>

              {/* Main Body */}
              <div className="border-t border-brand-cream pt-4 mt-2">
                <p className="text-stone-700 text-xs leading-relaxed whitespace-pre-line font-medium">
                  {selectedAnnouncement.description}
                </p>
              </div>

              {/* Footer Attribution Card */}
              <div className="bg-stone-50 p-4 rounded-xl border border-brand-cream flex justify-between items-center text-xs text-stone-600 mt-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-stone-400 font-bold uppercase">Issuing Authority</span>
                  <span className="font-semibold text-stone-800">
                    {getDepartment(selectedAnnouncement.category, selectedAnnouncement.title)}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      alert("Link copied to clipboard!");
                    }}
                    className="bg-white border border-brand-cream hover:bg-brand-cream px-3 py-1.5 rounded-lg text-[10px] font-bold text-stone-600 transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                  >
                    <i className="fa-solid fa-link text-[9px]"></i> Copy Link
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
