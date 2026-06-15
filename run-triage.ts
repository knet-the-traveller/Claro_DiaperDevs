import { ClaroTriageService } from './src/utils/ClaroTriageService';
import { StudentContext, ChatMessage } from './src/types';

// 1. Mock the authenticated student data coming from your UI/Portal session
const mockStudent: StudentContext = {
    studentNumber: "2021-12345-MN-0",
    displayName: "Juan dela Cruz",
    program: "BSIT",
    year: "3rd Year"
};

// 2. Initialize the service
const triageService = new ClaroTriageService(mockStudent);

// 3. Simulate a student's unstructured/emotional message
const studentMessage = "I can't connect my laptop to the campus Wi-Fi network and I have a lab exam starting in 15 minutes!!! Pls fix this ASAP.";

// 4. Run the triage sequence
// Step A: Feed the chaotic raw message into the parser to auto-extract slot values
triageService.analyzeInitialMessage(studentMessage);

// Step B: Mock a basic conversation transcript array required by your package setup
const mockTranscript: ChatMessage[] = [
    { sender: "student", text: studentMessage, timestamp: new Date().toISOString() }
];

// Step C: Compile the full high-fidelity package payload
const processedTicket = triageService.getEscalationPackage(mockTranscript);

console.log("================ CLARO HIGH-FIDELITY CASE PACKAGE ================");
console.log(JSON.stringify(processedTicket, null, 2));