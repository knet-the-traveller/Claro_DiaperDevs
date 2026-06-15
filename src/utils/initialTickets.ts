export interface TrackedTicket {
  id: string;
  department: string;
  status: "ESCALATED" | "RESOLVED" | "PENDING" | "CANCELLED";
  title: string;
  time: string;
  createdAt: string;
  resolvedAt?: string;
  triageTime?: number;
  wasEscalated?: boolean;
  isSeed?: boolean;
  transcript?: { sender: "Student" | "AI"; text: string; time: string }[];
  milestones?: { event: string; time: string; color?: string }[];
  payload?: {
    TicketID: string;
    StudentNumber: string;
    StudentName: string;
    ProgramAndYear: string;
    IssueType: string;
    Urgency: "High" | "Medium" | "Low";
    AgentSummary: string;
  };
}

export const initialSharedTickets: TrackedTicket[] = [
  // --- RESOLVED TICKETS (3 tickets) ---
  {
    id: "1041",
    department: "Finance",
    status: "RESOLVED",
    title: "Tuition Inquiry",
    time: "June 10, 2026, 02:15 PM",
    createdAt: "2026-06-10T11:15:00Z",
    resolvedAt: "2026-06-10T14:15:00Z",
    triageTime: 3.0,
    wasEscalated: false,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "When is the deadline for tuition payment adjustments?", time: "Jun 10, 11:10 AM" },
      { sender: "AI", text: "Tuition fee adjustments can be processed until June 15. Your account is clear.", time: "Jun 10, 11:15 AM" }
    ],
    milestones: [
      { event: "Student reported issue", time: "Jun 10, 11:10 AM" },
      { event: "Resolved by Claro AI", time: "Jun 10, 11:15 AM", color: "green" }
    ],
    payload: {
      TicketID: "TK-1041",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Tuition Inquiry",
      Urgency: "Medium",
      AgentSummary: "Enquiry on tuition fee adjustments and dropping deadlines."
    }
  },
  {
    id: "1039",
    department: "IT Department",
    status: "RESOLVED",
    title: "Network Access",
    time: "June 08, 2026, 11:20 AM",
    createdAt: "2026-06-08T08:50:00Z",
    resolvedAt: "2026-06-08T11:20:00Z",
    triageTime: 2.5,
    wasEscalated: false,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "I cannot connect to the Wi-Fi in the library Floor 3.", time: "Jun 08, 08:50 AM" },
      { sender: "AI", text: "Please try refreshing your credentials or updating IP profile. Connecting is now successful.", time: "Jun 08, 11:20 AM" }
    ],
    milestones: [
      { event: "Student reported issue", time: "Jun 08, 08:50 AM" },
      { event: "Resolved by Claro AI", time: "Jun 08, 11:20 AM", color: "green" }
    ],
    payload: {
      TicketID: "TK-1039",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Network Access",
      Urgency: "Medium",
      AgentSummary: "Local Wi-Fi authentication issues in Library Floor 3. User unable to connect using student portal password."
    }
  },
  {
    id: "1051",
    department: "Registrar",
    status: "RESOLVED",
    title: "Registration Hold",
    time: "June 12, 2026, 02:00 PM",
    createdAt: "2026-06-12T10:00:00Z",
    resolvedAt: "2026-06-12T14:00:00Z",
    triageTime: 4.0,
    wasEscalated: false,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "I need to request my Transcript of Records (TOR) evaluation copy.", time: "Jun 12, 10:00 AM" },
      { sender: "AI", text: "Evaluating files. Your document request has been processed and is ready.", time: "Jun 12, 02:00 PM" }
    ],
    milestones: [
      { event: "Student requested document", time: "Jun 12, 10:00 AM" },
      { event: "Resolved by Claro AI", time: "Jun 12, 02:00 PM", color: "green" }
    ],
    payload: {
      TicketID: "TK-1051",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Registration Hold",
      Urgency: "Medium",
      AgentSummary: "Student successfully requested evaluation copy of TOR."
    }
  },

  // --- ACTIVE ESCALATED/PENDING TICKETS (21 tickets) ---
  // IT Department (10 active tickets)
  {
    id: "1045",
    department: "IT Department",
    status: "ESCALATED",
    title: "Device Issue",
    time: "June 11, 2026, 01:20 PM",
    createdAt: "2026-06-11T13:20:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-1045",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Device Issue",
      Urgency: "Medium",
      AgentSummary: "Student reporting keyboard hardware failure on windows laptop after fluid spill."
    }
  },
  {
    id: "1042",
    department: "IT Department",
    status: "ESCALATED",
    title: "Registration Hold",
    time: "June 11, 2026, 10:45 AM",
    createdAt: "2026-06-11T10:45:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-1042",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Registration Hold",
      Urgency: "High",
      AgentSummary: "Student accounts lockout during deadline day. Direct IT administrator action is required to bypass security block."
    }
  },
  {
    id: "1048",
    department: "IT Department",
    status: "ESCALATED",
    title: "Portal Account Lockout",
    time: "June 11, 2026, 11:15 AM",
    createdAt: "2026-06-11T11:15:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-1048",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Portal Account Lockout",
      Urgency: "High",
      AgentSummary: "Portal account locked during enrollment deadline day. Urgent IT intervention required."
    }
  },
  {
    id: "1049",
    department: "IT Department",
    status: "ESCALATED",
    title: "System Access Failure",
    time: "June 11, 2026, 07:30 AM",
    createdAt: "2026-06-11T07:30:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-1049",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "System Access Failure",
      Urgency: "High",
      AgentSummary: "System access failure during live lab exam. Student unable to open the exam portal."
    }
  },
  {
    id: "1037",
    department: "IT Department",
    status: "ESCALATED",
    title: "Printer Outage",
    time: "June 07, 2026, 11:20 AM",
    createdAt: "2026-06-07T11:20:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-1037",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Printer Outage",
      Urgency: "Low",
      AgentSummary: "Paper jam error reported on the student printer in the Main Library Floor 2 copier room."
    }
  },
  {
    id: "1050",
    department: "IT Department",
    status: "ESCALATED",
    title: "Library Printer Offline",
    time: "June 06, 2026, 04:10 PM",
    createdAt: "2026-06-06T16:10:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-1050",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Printer Outage",
      Urgency: "Low",
      AgentSummary: "Self-service printer offline on Floor 3 of the library due to print head failure."
    }
  },
  {
    id: "A1B2C3D4",
    department: "IT Department",
    status: "ESCALATED",
    title: "Network Access",
    time: "June 11, 2026, 02:31 PM",
    createdAt: "2026-06-11T14:28:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "Hi, I cannot connect my Android phone to the PUP student Wi-Fi. It keeps prompting for credentials but failing.", time: "Jun 11, 02:28 PM" },
      { sender: "AI", text: "Hello! To assist you better, are you currently at Dorm Block C, the Main Library, or another campus facility?", time: "Jun 11, 02:29 PM" },
      { sender: "Student", text: "I am in the Main Library Floor 3.", time: "Jun 11, 02:30 PM" },
      { sender: "AI", text: "Understood. Library Floor 3 network point requires manual IP profile refreshes. Escalating to IT Department queue.", time: "Jun 11, 02:31 PM" }
    ],
    milestones: [
      { event: "Student reported issue", time: "Jun 11, 02:28 PM" },
      { event: "AI attempted troubleshooting", time: "Jun 11, 02:29 PM" },
      { event: "AI extracted context & classified intent", time: "Jun 11, 02:30 PM" },
      { event: "Escalated to IT Department queue", time: "Jun 11, 02:31 PM" }
    ],
    payload: {
      TicketID: "TK-A1B2C3D4",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Network Access",
      Urgency: "High",
      AgentSummary: "Student cannot connect phone to campus Wi-Fi after multiple manual attempts."
    }
  },
  {
    id: "E5F6G7H8",
    department: "IT Department",
    status: "ESCALATED",
    title: "Device Issue",
    time: "June 11, 2026, 01:20 PM",
    createdAt: "2026-06-11T13:10:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "Help! My Windows laptop shows a blue screen with error 0xc000000f and won't boot.", time: "Jun 11, 01:10 PM" },
      { sender: "AI", text: "Hello Maria. That error usually points to a corrupted BCD registry. Did this happen after an update or fluid spill?", time: "Jun 11, 01:12 PM" },
      { sender: "Student", text: "I spilled a bit of coffee near the trackpad this morning. Then it froze and blue screened.", time: "Jun 11, 01:15 PM" },
      { sender: "AI", text: "I see. Spillage could have shorted the motherboard components or drive connections. Compiling IT triage ticket.", time: "Jun 11, 01:20 PM" }
    ],
    milestones: [
      { event: "Student reported issue", time: "Jun 11, 01:10 PM" },
      { event: "AI attempted troubleshooting", time: "Jun 11, 01:12 PM" },
      { event: "AI extracted context & classified intent", time: "Jun 11, 01:15 PM" },
      { event: "Escalated to IT Department queue", time: "Jun 11, 01:20 PM" }
    ],
    payload: {
      TicketID: "TK-E5F6G7H8",
      StudentNumber: "2022-67890-AB-1",
      StudentName: "Maria Santos",
      ProgramAndYear: "BSCS 2nd Year",
      IssueType: "Device Issue",
      Urgency: "Medium",
      AgentSummary: "Student laptop will not boot. Error code 0xc000000f displayed on screen."
    }
  },
  {
    id: "I9J0K1L2",
    department: "IT Department",
    status: "ESCALATED",
    title: "Printer Outage",
    time: "June 11, 2026, 09:30 AM",
    createdAt: "2026-06-11T09:12:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "Is the student printer on Floor 3 library down? It says offline when I send files.", time: "Jun 11, 09:12 AM" },
      { sender: "AI", text: "Hello Pedro. Let me check the online status. Floor 3 printer shows active connection but low toner/paper jam.", time: "Jun 11, 09:15 AM" },
      { sender: "Student", text: "I checked and the screen shows offline error. There's no paper jam visible.", time: "Jun 11, 09:20 AM" },
      { sender: "AI", text: "Understood. The spooler might need a hard restart on-site. Scheduling a technician review.", time: "Jun 11, 09:30 AM" }
    ],
    milestones: [
      { event: "Student reported issue", time: "Jun 11, 09:12 AM" },
      { event: "AI attempted troubleshooting", time: "Jun 11, 09:15 AM" },
      { event: "AI extracted context & classified intent", time: "Jun 11, 09:20 AM" },
      { event: "Escalated to IT Department queue", time: "Jun 11, 09:30 AM" }
    ],
    payload: {
      TicketID: "TK-I9J0K1L2",
      StudentNumber: "2020-11111-CD-2",
      StudentName: "Pedro Reyes",
      ProgramAndYear: "BSECE 4th Year",
      IssueType: "Printer Outage",
      Urgency: "Low",
      AgentSummary: "Student reports Library Floor 3 printer showing offline status since this morning."
    }
  },
  {
    id: "IT01",
    department: "IT Department",
    status: "ESCALATED",
    title: "Network Access",
    time: "June 13, 2026, 09:00 AM",
    createdAt: "2026-06-13T09:00:00Z",
    triageTime: 2.5,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-IT01",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Network Access",
      Urgency: "Medium",
      AgentSummary: "Student reports being unable to connect to the campus Wi-Fi network from the ICT Lab."
    }
  },

  // Registrar (4 active tickets)
  {
    id: "1046",
    department: "Registrar",
    status: "ESCALATED",
    title: "Registration Hold",
    time: "June 11, 2026, 08:45 AM",
    createdAt: "2026-06-11T08:45:00Z",
    triageTime: 4.0,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-1046",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Registration Hold",
      Urgency: "Medium",
      AgentSummary: "Student inquiry on registration hold status for the upcoming semester enrollment."
    }
  },
  {
    id: "R1D2F3G4",
    department: "Registrar",
    status: "ESCALATED",
    title: "Registration Hold",
    time: "June 11, 2026, 02:31 PM",
    createdAt: "2026-06-11T14:28:00Z",
    triageTime: 4.0,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "I settled my balance three days ago but my COR isn't showing up on my iSTAR account.", time: "Jun 11, 02:28 PM" },
      { sender: "AI", text: "Our records confirm the transaction. I am escalating this to the Registrar's system queue to manually refresh and release your enrollment validation token.", time: "Jun 11, 02:29 PM" }
    ],
    milestones: [
      { event: "Student reported issue", time: "Jun 11, 02:28 PM" },
      { event: "AI checked transaction log", time: "Jun 11, 02:29 PM" },
      { event: "AI verified payment clearance", time: "Jun 11, 02:30 PM" },
      { event: "Escalated to Registrar manual queue", time: "Jun 11, 02:31 PM" }
    ],
    payload: {
      TicketID: "TK-R1D2F3G4",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Registration Hold",
      Urgency: "High",
      AgentSummary: "Student paid fees but the iSTAR portal has not generated the official COR for the current term."
    }
  },
  {
    id: "R5H6J7K8",
    department: "Registrar",
    status: "ESCALATED",
    title: "Registration Hold",
    time: "June 11, 2026, 01:15 PM",
    createdAt: "2026-06-11T13:10:00Z",
    triageTime: 4.0,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "Hi, I need my TOR copy urgently for a scholarship application deadline next Monday.", time: "Jun 11, 01:10 PM" },
      { sender: "AI", text: "I understand the urgency. I will escalate your student record request to the Registrar's document issuance team.", time: "Jun 11, 01:12 PM" }
    ],
    milestones: [
      { event: "Student requested evaluation copy", time: "Jun 11, 01:10 PM" },
      { event: "AI verified academic record status", time: "Jun 11, 01:12 PM" },
      { event: "Escalated to Registrar document queue", time: "Jun 11, 01:15 PM" }
    ],
    payload: {
      TicketID: "TK-R5H6J7K8",
      StudentNumber: "2022-67890-AB-1",
      StudentName: "Maria Santos",
      ProgramAndYear: "BSCS 2nd Year",
      IssueType: "Registration Hold",
      Urgency: "Medium",
      AgentSummary: "Urgent request for evaluation copies for an external scholarship board deadline."
    }
  },
  {
    id: "REG01",
    department: "Registrar",
    status: "ESCALATED",
    title: "Registration Hold",
    time: "June 13, 2026, 10:30 AM",
    createdAt: "2026-06-13T10:30:00Z",
    triageTime: 4.0,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-REG01",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Registration Hold",
      Urgency: "Medium",
      AgentSummary: "iSTAR Portal Enrollment Hold due to missing Form 137 from high school record."
    }
  },

  // Finance (1 active ticket)
  {
    id: "9688",
    department: "Finance",
    status: "ESCALATED",
    title: "GCash Tuition Payment Not Reflecting on Student Portal",
    time: "June 11, 2026, 10:30 AM",
    createdAt: "2026-06-11T07:30:00Z",
    triageTime: 3.0,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "I paid my tuition via GCash yesterday but it's still not reflecting on my portal. Can you check?", time: "Jun 11, 10:30 AM" },
      { sender: "AI", text: "Hello! Online payments via GCash take up to 24-48 hours to reconcile. I will route this to Finance for payment verification.", time: "Jun 11, 10:32 AM" }
    ],
    milestones: [
      { event: "Student reported payment issue", time: "Jun 11, 10:30 AM" },
      { event: "AI verified transaction receipt", time: "Jun 11, 10:32 AM" },
      { event: "Escalated to Finance queue", time: "Jun 11, 10:35 AM" }
    ],
    payload: {
      TicketID: "TK-9688",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "Tuition Inquiry",
      Urgency: "High",
      AgentSummary: "GCash Tuition Payment Not Reflecting on Student Portal. Student uploaded transaction slip showing successful transfer."
    }
  },

  // Medical Services (1 active ticket)
  {
    id: "M1N2B3V4",
    department: "Medical Services",
    status: "ESCALATED",
    title: "General Inquiry",
    time: "June 11, 2026, 09:20 AM",
    createdAt: "2026-06-11T09:12:00Z",
    triageTime: 1.5,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "Hi, I need to book a schedule for my mandatory physical/dental profiling this semester.", time: "Jun 11, 09:12 AM" },
      { sender: "AI", text: "Certainly! I have extracted your student profile. Routing this request to the Health Services medical clerk to lock in your dental checkup slot.", time: "Jun 11, 09:15 AM" }
    ],
    milestones: [
      { event: "Student requested dental appointment", time: "Jun 11, 09:12 AM" },
      { event: "AI validated slot availability", time: "Jun 11, 09:15 AM" },
      { event: "Escalated to Medical Clinic queue", time: "Jun 11, 09:20 AM" }
    ],
    payload: {
      TicketID: "TK-M1N2B3V4",
      StudentNumber: "2020-11111-CD-2",
      StudentName: "Pedro Reyes",
      ProgramAndYear: "BSECE 4th Year",
      IssueType: "General Inquiry",
      Urgency: "Low",
      AgentSummary: "Student requesting appointment slot for mandatory dental health profiling and routine cleaning."
    }
  },

  // Student Services (5 active tickets)
  {
    id: "1047",
    department: "Student Services",
    status: "PENDING",
    title: "General Inquiry",
    time: "June 10, 2026, 11:00 AM",
    createdAt: "2026-06-10T11:00:00Z",
    triageTime: 3.2,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-1047",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "General Inquiry",
      Urgency: "Medium",
      AgentSummary: "Student requesting advice on laptop keyboard diagnostics center locations."
    }
  },
  {
    id: "S1A2D3F4",
    department: "Student Services",
    status: "ESCALATED",
    title: "General Inquiry",
    time: "June 11, 2026, 10:18 AM",
    createdAt: "2026-06-11T10:15:00Z",
    triageTime: 3.2,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "Where can I request the certification for the student transit discount on my Beep Card?", time: "Jun 11, 10:15 AM" },
      { sender: "AI", text: "Concessionary transit validations are processed via Student Welfare. Sending your request to the Student Housing & Services office to prepare your certificate.", time: "Jun 11, 10:16 AM" }
    ],
    milestones: [
      { event: "Student requested transit discount certification", time: "Jun 11, 10:15 AM" },
      { event: "AI validated student enrollment", time: "Jun 11, 10:16 AM" },
      { event: "Escalated to Student Services queue", time: "Jun 11, 10:18 AM" }
    ],
    payload: {
      TicketID: "TK-S1A2D3F4",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "General Inquiry",
      Urgency: "Medium",
      AgentSummary: "Student is requesting formal university certification to update their transit concessionary card."
    }
  },
  {
    id: "S5B6C7D8",
    department: "Student Services",
    status: "ESCALATED",
    title: "General Inquiry",
    time: "June 11, 2026, 11:35 AM",
    createdAt: "2026-06-11T11:30:00Z",
    triageTime: 3.2,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "Has the scholarship allowance for this month been released yet? I haven't received the stipend.", time: "Jun 11, 11:30 AM" },
      { sender: "AI", text: "Allowances are pending finance release. Escalating to Student Welfare coordinator to check individual disbursement status.", time: "Jun 11, 11:32 AM" }
    ],
    milestones: [
      { event: "Student requested allowance status", time: "Jun 11, 11:30 AM" },
      { event: "AI checked allocation roster", time: "Jun 11, 11:32 AM" },
      { event: "Escalated to Student Services queue", time: "Jun 11, 11:35 AM" }
    ],
    payload: {
      TicketID: "TK-S5B6C7D8",
      StudentNumber: "2022-67890-AB-1",
      StudentName: "Maria Santos",
      ProgramAndYear: "BSCS 2nd Year",
      IssueType: "General Inquiry",
      Urgency: "Medium",
      AgentSummary: "Student requesting update on monthly stipend release for university scholars."
    }
  },
  {
    id: "S9D0E1F2",
    department: "Student Services",
    status: "ESCALATED",
    title: "General Inquiry",
    time: "June 11, 2026, 08:50 AM",
    createdAt: "2026-06-11T08:45:00Z",
    triageTime: 3.2,
    wasEscalated: true,
    isSeed: true,
    transcript: [
      { sender: "Student", text: "I lost my ID card yesterday. How do I apply for a replacement ID?", time: "Jun 11, 08:45 AM" },
      { sender: "AI", text: "Lost IDs require an affidavit of loss. Escalating to Student Affairs desk to issue the payment slip and replacement form.", time: "Jun 11, 08:47 AM" }
    ],
    milestones: [
      { event: "Student reported lost ID", time: "Jun 11, 08:45 AM" },
      { event: "AI verified account details", time: "Jun 11, 08:47 AM" },
      { event: "Escalated to Student Services queue", time: "Jun 11, 08:50 AM" }
    ],
    payload: {
      TicketID: "TK-S9D0E1F2",
      StudentNumber: "2020-11111-CD-2",
      StudentName: "Pedro Reyes",
      ProgramAndYear: "BSECE 4th Year",
      IssueType: "General Inquiry",
      Urgency: "Low",
      AgentSummary: "Student lost ID card and needs instructions to request a replacement badge."
    }
  },
  {
    id: "STUD01",
    department: "Student Services",
    status: "PENDING",
    title: "General Inquiry",
    time: "June 14, 2026, 08:00 AM",
    createdAt: "2026-06-14T08:00:00Z",
    triageTime: 3.2,
    wasEscalated: true,
    isSeed: true,
    payload: {
      TicketID: "TK-STUD01",
      StudentNumber: "2021-12345-MN-0",
      StudentName: "Juan dela Cruz",
      ProgramAndYear: "BSIT 3rd Year",
      IssueType: "General Inquiry",
      Urgency: "Low",
      AgentSummary: "Student requesting ID replacement payment slip clearance."
    }
  }
];
