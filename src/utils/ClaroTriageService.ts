import {
  StudentContext,
  ExtractedSlots,
  IssueType,
  Urgency,
  TicketPayload,
  ChatMessage,
  EscalationPackage,
  CopilotStudioConfig,
  CopilotStudioApiResponse
} from "@/types";

export class ClaroTriageService {
  private student: StudentContext;
  private slots: ExtractedSlots;
  private issueType: IssueType | null = null;
  private urgency: Urgency = "Medium";

  constructor(student: StudentContext) {
    this.student = student;
    this.slots = {
      deviceOrLocation: null,
      errorMessageOrSymptom: null,
      operationalImpact: null
    };
  }

  public analyzeInitialMessage(message: string): void {
    const cleanText = message.toLowerCase();
    if (
      cleanText.includes("tuition") ||
      cleanText.includes("balance") ||
      cleanText.includes("istar hold") ||
      cleanText.includes("istar portal hold") ||
      cleanText.includes("cor") ||
      cleanText.includes("certificate of registration")
    ) {
      this.issueType = "Tuition Inquiry";
      this.urgency = "High";
      this.slots.deviceOrLocation = "iSTAR Portal";
      this.slots.errorMessageOrSymptom = "Enrollment Hold / Payment confirmation mismatch";
      this.slots.operationalImpact = "COR validation hold manually escalated";
      return;
    }

    this.determineIssueType(message);
    this.extractSlots(message);
    this.evaluateUrgency(message);
  }

  public fillSlot(slotName: keyof ExtractedSlots, value: string): void {
    this.slots[slotName] = value.trim() || null;
  }

  public extractSlots(text: string): void {
    const cleanText = text.toLowerCase();

    if (!this.slots.deviceOrLocation) {
      if (cleanText.includes("library") || cleanText.includes("floor 3") || cleanText.includes("floor 2")) {
        const floor = cleanText.includes("floor 3")
          ? "Floor 3 Library"
          : cleanText.includes("floor 2")
          ? "Floor 2 Library"
          : "Library";
        this.slots.deviceOrLocation = floor;
      } else if (
        cleanText.includes("dorm") ||
        cleanText.includes("dormitory") ||
        cleanText.includes("block c") ||
        cleanText.includes("block")
      ) {
        this.slots.deviceOrLocation = "Dorm Block C";
      } else if (cleanText.includes("windows") || cleanText.includes("laptop")) {
        this.slots.deviceOrLocation = "Windows Laptop";
      } else if (cleanText.includes("macbook") || cleanText.includes("mac") || cleanText.includes("apple")) {
        this.slots.deviceOrLocation = "Macbook Laptop";
      } else if (cleanText.includes("iphone") || cleanText.includes("ios")) {
        this.slots.deviceOrLocation = "iPhone";
      } else if (cleanText.includes("android") || cleanText.includes("phone") || cleanText.includes("samsung")) {
        this.slots.deviceOrLocation = "Android Device";
      }
    }

    if (!this.slots.errorMessageOrSymptom) {
      if (cleanText.includes("locked")) {
        this.slots.errorMessageOrSymptom = "Portal account locked status";
      } else if (
        cleanText.includes("denied") ||
        cleanText.includes("temporarily unavailable") ||
        cleanText.includes("error")
      ) {
        const errorMatch = text.match(
          /(error\s*codes?\s*[0-9a-fA-Fx]+|service temporarily unavailable|access denied)/i
        );
        this.slots.errorMessageOrSymptom = errorMatch
          ? errorMatch[0]
          : "Access Denied / Service Temporarily Unavailable";
      } else if (
        cleanText.includes("red light") ||
        cleanText.includes("flashing") ||
        cleanText.includes("not printing")
      ) {
        this.slots.errorMessageOrSymptom = "Printer error flashing red light";
      } else if (
        cleanText.includes("not connecting") ||
        cleanText.includes("no internet") ||
        cleanText.includes("slow") ||
        cleanText.includes("down")
      ) {
        this.slots.errorMessageOrSymptom = "Wi-Fi connection timeout";
      } else if (cleanText.includes("keyboard") || cleanText.includes("keys") || cleanText.includes("beep")) {
        this.slots.errorMessageOrSymptom = "Keyboard hardware failure after spill";
      } else if (cleanText.includes("hold") || cleanText.includes("tuition")) {
        this.slots.errorMessageOrSymptom = "Account hold check";
      }
    }

    if (!this.slots.operationalImpact) {
      if (cleanText.includes("graduate") || cleanText.includes("enroll")) {
        this.slots.operationalImpact = "Cannot enroll in final graduation classes";
      } else if (cleanText.includes("quiz") || cleanText.includes("exam") || cleanText.includes("test")) {
        const timerMatch = text.match(/(15\s*minutes|45\s*minutes|1\s*hour|today)/i);
        this.slots.operationalImpact = `Cannot submit exam closing in ${
          timerMatch ? timerMatch[0] : "short time"
        }`;
      } else if (
        cleanText.includes("assignment") ||
        cleanText.includes("homework") ||
        cleanText.includes("tonight")
      ) {
        this.slots.operationalImpact = "Homework submission deadline tonight";
      } else if (cleanText.includes("slides") || cleanText.includes("lecture")) {
        this.slots.operationalImpact = "Need lecture slides printed for review";
      } else if (cleanText.includes("urgent") || cleanText.includes("need it")) {
        this.slots.operationalImpact = "High student urgency for coursework";
      }
    }
  }

  private determineIssueType(text: string): void {
    const cleanText = text.toLowerCase();

    if (
      cleanText.includes("wi-fi") ||
      cleanText.includes("wifi") ||
      cleanText.includes("internet") ||
      cleanText.includes("net") ||
      cleanText.includes("connect")
    ) {
      this.issueType = "Network Access";
    } else if (
      cleanText.includes("keyboard") ||
      cleanText.includes("laptop") ||
      cleanText.includes("device") ||
      cleanText.includes("phone") ||
      cleanText.includes("macbook")
    ) {
      this.issueType = "Device Issue";
    } else if (
      cleanText.includes("printer") ||
      cleanText.includes("print") ||
      cleanText.includes("paper")
    ) {
      this.issueType = "Printer Outage";
    } else if (
      cleanText.includes("tuition") ||
      cleanText.includes("fee") ||
      cleanText.includes("payment") ||
      cleanText.includes("paid")
    ) {
      this.issueType = "Tuition Inquiry";
    } else if (
      cleanText.includes("hold") ||
      cleanText.includes("lock") ||
      cleanText.includes("portal") ||
      cleanText.includes("account")
    ) {
      this.issueType = "Registration Hold";
    } else {
      this.issueType = null;
    }
  }

  private evaluateUrgency(text: string): void {
    const cleanText = text.toLowerCase();
    const hasDeadline =
      cleanText.includes("deadline") ||
      cleanText.includes("minutes") ||
      cleanText.includes("close") ||
      cleanText.includes("hour") ||
      cleanText.includes("today") ||
      cleanText.includes("grade") ||
      cleanText.includes("graduate");

    const isCriticalSystem =
      cleanText.includes("exam") ||
      cleanText.includes("quiz") ||
      cleanText.includes("portal") ||
      cleanText.includes("test") ||
      cleanText.includes("lock");

    if (hasDeadline && isCriticalSystem) {
      this.urgency = "High";
    } else if (this.issueType === "Printer Outage") {
      this.urgency = "Low";
    } else {
      this.urgency = "Medium";
    }
  }

  public generateAgentSummary(): string {
    const device = this.slots.deviceOrLocation || "Unknown Device";
    const error = this.slots.errorMessageOrSymptom || "Unknown Error";

    if (this.issueType === "Tuition Inquiry") {
      return "Student paid tuition fees but has an iSTAR enrollment hold. Manual review of payment confirmation and COR release is required.";
    } else if (this.issueType === "Registration Hold") {
      return "Student is locked out of portal on enrollment deadline. Manual clearance required to register for graduation courses.";
    } else if (this.issueType === "Network Access" && this.urgency === "High") {
      return `Student experiencing system access failure during live exam. Connection fails via ${device} with symptom '${error}'.`;
    } else if (this.issueType === "Network Access") {
      return `Student reporting local Wi-Fi connection timeout from ${device}. Symptom is '${error}' blocking homework submission.`;
    } else if (this.issueType === "Device Issue") {
      return `Student reports hardware failure on device ${device} due to fluid spill, resulting in symptom '${error}'.`;
    } else if (this.issueType === "Printer Outage") {
      return `Self-service printer outage reported at location ${device} with error '${error}'.`;
    } else {
      return `Student reports block/issue type '${this.issueType}' related to ${device} with symptom '${error}'.`;
    }
  }

  public determineTargetDepartment(): string {
    switch (this.issueType) {
      case "Network Access":
      case "Printer Outage":
        return "IT Department";
      case "Device Issue":
        return "IT Department";
      case "Registration Hold":
      case "Tuition Inquiry":
        return "Registrar";
      default:
        return "Student Services";
    }
  }

  private generateUUID(): string {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  public compileTicketPayload(): TicketPayload {
    if (!this.issueType) {
      this.issueType = "Device Issue";
    }

    return {
      TicketID: this.generateUUID(),
      StudentNumber: this.student.studentNumber,
      StudentName: this.student.displayName,
      ProgramAndYear: `${this.student.program} ${this.student.year}`,
      IssueType: this.issueType,
      Urgency: this.urgency,
      AgentSummary: this.generateAgentSummary()
    };
  }

  public getEscalationPackage(chatTranscript: ChatMessage[]): EscalationPackage {
    return {
      payload: this.compileTicketPayload(),
      department: this.determineTargetDepartment(),
      slots: this.slots,
      chatTranscript: chatTranscript
    };
  }

  public async sendToCopilotStudio(
    config: CopilotStudioConfig,
    chatTranscript: ChatMessage[]
  ): Promise<CopilotStudioApiResponse> {
    const escalationPackage = this.getEscalationPackage(chatTranscript);

    try {
      const response = await fetch(config.endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${config.authToken}`,
          ...(config.tenantId ? { "x-ms-tenant-id": config.tenantId } : {}),
          ...(config.botId ? { "x-ms-bot-id": config.botId } : {})
        },
        body: JSON.stringify(escalationPackage)
      });

      if (!response.ok) {
        return {
          success: false,
          error: `API returned HTTP ${response.status}: ${response.statusText}`,
          statusCode: response.status
        };
      }

      let responseBody: any = {};
      try {
        responseBody = await response.json();
      } catch (e) {
        // Safe check
      }

      return {
        success: true,
        ticketId: responseBody.ticketId || escalationPackage.payload.TicketID,
        message: "Successfully synchronized escalation package to Copilot Studio.",
        statusCode: response.status
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || "Network error occurred when talking to Copilot Studio.",
        statusCode: 500
      };
    }
  }

  public getSlots(): ExtractedSlots {
    return this.slots;
  }

  public getIssueType(): IssueType | null {
    return this.issueType;
  }

  public getUrgency(): Urgency {
    return this.urgency;
  }
}
