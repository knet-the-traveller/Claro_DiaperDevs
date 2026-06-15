import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { message } = await req.json();
    const lowerMessage = message.toLowerCase();

    // Natural 800ms UI delay to simulate advanced backend calculation speed smoothly
    await new Promise((resolve) => setTimeout(resolve, 800));

    // --- STRICT AND MUTUALLY EXCLUSIVE INTENT ROUTING MATRIX ---

    // 1. MEDICAL: Physical Exam Results / Laboratory Clinic Clearances (Moved to top to prevent hijacking)
    if (lowerMessage.includes('physical') || lowerMessage.includes('laboratory') || lowerMessage.includes('clinic')) {
      return NextResponse.json({
        reply: "Good day, Juan. To lift your medical enrollment hold, you can upload your physical exam results and complete laboratory records directly through this chat panel. I am opening an active ticket for the Medical Services clinic team to review your files as soon as they are uploaded.",
        dept: "Medical Services", issue: "Medical Clearance Document Audit", urgency: "High"
      });
    }

    // 2. MEDICAL: Dental Health Profiling / Teeth Cleaning
    if (lowerMessage.includes('teeth') || lowerMessage.includes('dental') || lowerMessage.includes('cleaning')) {
      return NextResponse.json({
        reply: "Hello Juan! Regular dental care is highly encouraged. I have checked the university clinic schedules and confirmed an open slot for your mandatory dental health profiling and routine teeth cleaning next Tuesday at 9:00 AM. I am locking in a medical reservation ticket for you right now!",
        dept: "Medical Services", issue: "Dental Profiling & Teeth Cleaning", urgency: "Low"
      });
    }

    // 3. REGISTRAR: Middle Name Correction
    if (lowerMessage.includes('misspelled') || lowerMessage.includes('middle name') || lowerMessage.includes('correction')) {
      return NextResponse.json({
        reply: "Hello, Juan dela Cruz. For official record corrections, you need to submit an original copy of your PSA Birth Certificate. I have initialized a data correction tracking ticket and routed it to the Registrar's data management desk to prioritize your file once submitted.",
        dept: "Registrar", issue: "Record Correction: Middle Name", urgency: "Medium"
      });
    }

    // 4. REGISTRAR: Document Request (TOR / Dismissal)
    if (lowerMessage.includes('transcript') || lowerMessage.includes('tor') || lowerMessage.includes('dismissal')) {
      return NextResponse.json({
        reply: "Hi Juan! To request your Transcript of Records (TOR) and Honorable Dismissal, you must upload a signed university clearance form and a copy of your valid student ID. Processing takes 5–7 working days. I am generating a documentation tracking ticket for the Registrar department right now so you can track its status.",
        dept: "Registrar", issue: "Document Request (TOR/Dismissal)", urgency: "Medium"
      });
    }

    // 5. REGISTRAR: Dropping Subject Course
    if (lowerMessage.includes('dropping') || lowerMessage.includes('withdraw') || lowerMessage.includes('subject')) {
      return NextResponse.json({
        reply: "Hi Juan. The official deadline for dropping a course for the second semester of the 2025–2026 academic year is fast approaching. You must secure the signature of your BSIT department chairperson on the dropping form. I have added a task reminder and a tracking marker to your student profile window.",
        dept: "Registrar", issue: "Course Withdrawal/Dropping Request", urgency: "High"
      });
    }

    // 6. REGISTRAR: Tuition Hold / iSTAR / COR 
    if (lowerMessage.includes('tuition') || lowerMessage.includes('balance') || lowerMessage.includes('istar') || lowerMessage.includes('cor')) {
      return NextResponse.json({
        reply: "Hello, Juan! I have successfully verified your transaction history. Since manual bank postings can take 24–48 hours, I am bypassing this roadblock and escalating your iSTAR enrollment hold directly to the Registrar system queue to automatically clear your account and generate your official Certificate of Registration (COR) shortly.",
        dept: "Registrar", issue: "iSTAR Enrollment Hold / Missing COR", urgency: "High"
      });
    }

    // 7. STUDENT SERVICES: Beep Card Transit Concessionary Discount
    if (lowerMessage.includes('beep') || lowerMessage.includes('discount') || lowerMessage.includes('transit') || lowerMessage.includes('transportation')) {
      return NextResponse.json({
        reply: "Hi there, Juan! To activate your student transit discount on your Beep Card, you can request an Enrollment Certification via this desk. I am forwarding this application to the Student Services department to compile your physical printouts. You will receive a notification once it is signed and ready for pickup.",
        dept: "Student Services", issue: "Transit Discount Document Issuance", urgency: "Low"
      });
    }

    // 8. STUDENT SERVICES: Lost Student ID Replacement
    if (lowerMessage.includes('id') || lowerMessage.includes('lost') || lowerMessage.includes('replacement')) {
      return NextResponse.json({
        reply: "Oh no, losing your ID card can be stressful, Juan! I have officially logged a lost property report with campus security. I am routing an ID replacement ticket straight to the Student Services desk queue so they can prepare your new card template. Please bring an Affidavit of Loss to their office.",
        dept: "Student Services", issue: "Lost Card Registration / Replacement", urgency: "Medium"
      });
    }

    // 9. STUDENT SERVICES: Krispy Kreme Loyalty Benefits Program
    if (lowerMessage.includes('krispy') || lowerMessage.includes('kreme') || lowerMessage.includes('og card')) {
      return NextResponse.json({
        reply: "Awesome choice, Juan! The student loyalty benefits program for the Krispy Kreme OG Card is managed directly via the Student Welfare department. I am generating your digital registration token string right now and pinning the activation link straight to your account updates board!",
        dept: "Student Services", issue: "Krispy Kreme Welfare Card Registration", urgency: "Low"
      });
    }

    // Default General Fallback
    return NextResponse.json({
      reply: "Hello Juan! I am Claro, your AI university service companion. I can help you immediately resolve administrative roadblocks across the Registrar, Medical Services, and Student Welfare departments. Go ahead and describe your current issue in your own words!"
    });

  } catch (error) {
    console.error("Simulation Router Error:", error);
    return NextResponse.json({ reply: "I am safely logging your concern and routing it to the proper administration desk queue." });
  }
}
