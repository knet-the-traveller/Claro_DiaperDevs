"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";

interface FaqItem {
  id: number;
  category: string;
  question: string;
  answer: string;
}

const FAQ_DATA: FaqItem[] = [
  {
    "id": 1,
    "category": "Academic Load",
    "question": "What is the maximum academic load allowed for undergraduate students per semester?",
    "answer": "As a general rule, undergraduate students are not allowed to take more units than specified in their curriculum. However, graduating or academically outstanding students with a GWA of at least 1.75 in the previous regular semester may be permitted by the College Dean to take a maximum of an additional nine (9) units."
  },
  {
    "id": 2,
    "category": "Academic Load",
    "question": "Can I simultaneously enroll in a subject and its prerequisite?",
    "answer": "Generally, no student is allowed to take a subject until the prerequisite has been satisfactorily passed. Exceptions are made under the recommendation of the Dean and approval of the VPAA if: (1) the prerequisite is a repeated subject, (2) the student has superior scholastic standing, or (3) the student is graduating at the end of the term."
  },
  {
    "id": 3,
    "category": "Grading System",
    "question": "What happens if I receive an Incomplete (Inc.) mark?",
    "answer": "An Incomplete (Inc.) mark is temporarily given if a student qualifies for passing but missed a major examination or its equivalent. The requirement must be satisfied within one (1) year from the end of the term; otherwise, the mark automatically converts into a failing grade of '5.0'."
  },
  {
    "id": 4,
    "category": "Grading System",
    "question": "Does a Withdrawn (W) mark affect my General Weighted Average (GWA)?",
    "answer": "No. A Withdrawn Mark (W) is given if a student voluntarily withdraws in writing or is dropped by a faculty member for exceeding allowable absences. A 'W' mark is not converted into a '5.0' and is completely excluded from the computation of the general weighted average."
  },
  {
    "id": 5,
    "category": "Scholastic Delinquency",
    "question": "What are the rules regarding probation and academic dismissal?",
    "answer": "Students who fail 31-50% of their total academic units are placed on probation and their load is reduced by 6 units. Failing 51-75% results in being dropped from the College rolls, while failing more than 75% results in permanent dismissal from the University."
  },
  {
    "id": 6,
    "category": "Graduation Honors",
    "question": "What are the GWA requirements to graduate with Latin Honors?",
    "answer": "To graduate with academic honors, a candidate must meet the following general weighted averages: Summa Cum Laude (1.0000 to 1.1500), Magna Cum Laude (1.1501 to 1.3500), and Cum Laude (1.3501 to 1.6000)."
  },
  {
    "id": 7,
    "category": "Graduation Honors",
    "question": "Can transferees graduate with honors at the University?",
    "answer": "No. Transferees, except those migrating directly from other PUP branches and satellite campuses, are explicitly disqualified from graduating with academic honors."
  },
  {
    "id": 8,
    "category": "Campus Regulations",
    "question": "What are the penalties for lending or using a fake student ID card?",
    "answer": "Using a fake ID, using another person's ID, or lending your official ID to another individual carries strict disciplinary measures: a 1-month suspension for the 1st offense, a 1-semester suspension for the 2nd offense, and permanent Dismissal from the University for the 3rd offense."
  },
  {
    "id": 9,
    "category": "Student Rights",
    "question": "Am I allowed to take major examinations if I have outstanding school fees?",
    "answer": "Yes. Students with outstanding fees retain the right to take their examinations. However, the school reserves the right to suspend subsequent enrollment or withhold the release of official school clearances and credentials until all prior financial delinquencies are fully settled."
  },
  {
    "id": 10,
    "category": "Campus Regulations",
    "question": "What is the official campus curfew and when am I prohibited from staying inside university premises?",
    "answer": "Students are not allowed to stay inside university premises during the official curfew hours of 10:00 PM to 6:00 AM, on Sundays (except for scheduled NSTP/ROTC classes), on official holidays, or during sudden emergency class suspensions."
  }
];

const CATEGORIES = [
  "All",
  "Academic Load",
  "Grading System",
  "Scholastic Delinquency",
  "Graduation Honors",
  "Campus Regulations",
  "Student Rights"
];

export default function FAQPage() {
  const router = useRouter();
  const [isStudent, setIsStudent] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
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

  const handleToggle = (id: number) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Academic Load":
        return "bg-slate-50 text-slate-700 border-slate-200";
      case "Grading System":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Scholastic Delinquency":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "Graduation Honors":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Campus Regulations":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "Student Rights":
      default:
        return "bg-blue-50 text-blue-700 border-blue-200";
    }
  };

  // Filter and search computation
  const filteredFAQs = FAQ_DATA.filter((item) => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const matchesSearch =
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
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
                INSTITUTIONAL KNOWLEDGE
              </span>
              <h1 className="text-white text-2xl font-extrabold tracking-tight">
                Frequently Asked Questions
              </h1>
            </div>
            {/* Connected Bottom Accent Strip */}
            <div className="bg-[#f5f4f0] px-6 py-2.5 flex items-center border-t border-brand-gold-active/15">
              <span className="w-2 h-2 rounded-full bg-brand-gold-active inline-block mr-2 animate-pulse"></span>
              <span className="text-[10px] font-bold text-brand-maroon uppercase tracking-wide">
                Handbooks & Guidelines — Clear explanations for academic regulations.
              </span>
            </div>
          </div>
        </header>

        {/* Toolbar & Filter Bar */}
        <div className="px-6 py-2 flex flex-col xl:flex-row gap-4 items-center justify-between flex-shrink-0">
          {/* Category Tabs */}
          <div className="flex bg-white p-1 rounded-xl border border-brand-cream shadow-sm flex-wrap gap-1 flex-shrink-0">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => {
                  setActiveCategory(category);
                  setExpandedId(null); // Close expanded FAQ when changing category
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  activeCategory === category
                    ? "bg-brand-maroon text-white shadow-sm"
                    : "text-stone-500 hover:text-brand-maroon hover:bg-stone-50"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full xl:w-72">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
              <i className="fa-solid fa-magnifying-glass text-xs"></i>
            </span>
            <input
              type="text"
              placeholder="Search handbook guidelines..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setExpandedId(null); // Close expanded FAQ when typing search
              }}
              className="w-full pl-9 pr-4 py-2 bg-white border border-brand-cream rounded-xl text-xs text-stone-700 outline-none focus:border-brand-maroon shadow-sm transition-all"
            />
          </div>
        </div>

        {/* Accordion List Viewport */}
        <main className="flex-1 overflow-y-auto px-6 pb-6 mt-2 flex flex-col gap-4">
          {filteredFAQs.length > 0 ? (
            <div className="flex flex-col gap-3 max-w-4xl">
              {filteredFAQs.map((faq) => {
                const isExpanded = expandedId === faq.id;
                const badgeColor = getCategoryColor(faq.category);
                return (
                  <div
                    key={faq.id}
                    className="bg-white border border-brand-cream rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md cursor-pointer overflow-hidden"
                    onClick={() => handleToggle(faq.id)}
                  >
                    {/* Header trigger line */}
                    <div className="flex justify-between items-center p-5 select-none font-semibold text-stone-800 text-sm">
                      <div className="flex-1 pr-4 flex items-center gap-3 min-w-0">
                        <span className={`px-2 py-0.5 rounded-full border text-[9px] font-extrabold tracking-wide uppercase flex-shrink-0 ${badgeColor}`}>
                          {faq.category}
                        </span>
                        <span className="truncate block font-semibold text-stone-850">
                          {faq.question}
                        </span>
                      </div>
                      
                      {/* Chevron swap indicator */}
                      <i className={`fa-solid fa-chevron-down text-stone-400 text-xs transition-transform duration-300 flex-shrink-0 ${
                        isExpanded ? "rotate-180 text-brand-maroon" : ""
                      }`}></i>
                    </div>

                    {/* Collapsible Answer Block */}
                    <div
                      className={`transition-all duration-300 ease-in-out overflow-hidden ${
                        isExpanded
                          ? "max-h-96 opacity-100 border-t border-brand-cream/60"
                          : "max-h-0 opacity-0 pointer-events-none"
                      }`}
                    >
                      <div className="p-5 bg-stone-50/50 text-xs text-stone-600 leading-relaxed font-medium">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-center text-stone-400 border border-dashed border-brand-cream bg-white/50 rounded-2xl gap-2.5 max-w-4xl">
              <i className="fa-solid fa-inbox text-3xl text-stone-300"></i>
              <p className="text-xs font-semibold">No handbook guidelines found matching your search</p>
              <p className="text-[10px] text-stone-400">Try adjusting your filters or search keywords</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
