import { GoogleGenAI } from "@google/genai";
import { PrismaClient } from "@prisma/client";
import { CaseData } from "./caseBuilder.js";
import { AllCheckResults } from "./checks.js";

const prisma = new PrismaClient();

export interface Verdict {
  verdict: string;
  cause: "network" | "billing" | "device" | "unclear";
  confidence: number;
  reason: string;
  site_wide: boolean;
  recommended_action: string;
}

const apiKey = process.env.GEMINI_API_KEY || "";
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export async function aggregateVerdict(caseData: CaseData, checkResults: AllCheckResults): Promise<Verdict> {
  // Try Gemini AI aggregator call first
  if (ai) {
    try {
      const prompt = `You are the root-cause aggregator for a telecom self-care platform. Given a customer's case and the results of 5 diagnostic checks, determine the most likely cause of their reported problem.

Customer Case:
- Complaint Type: ${caseData.complaint.type}
- Customer Name: ${caseData.customer.name}
- User Note: "${caseData.complaint.userNote || "None"}"
- Cell Site: ${caseData.site.name} (Status: ${caseData.site.status})

Diagnostic Check Results:
- Coverage Check: ${JSON.stringify(checkResults.coverage)}
- Signal Check: ${JSON.stringify(checkResults.signal)}
- Usage Check: ${JSON.stringify(checkResults.usage)}
- Billing Check: ${JSON.stringify(checkResults.billing)}
- Device Check: ${JSON.stringify(checkResults.device)}

Return ONLY a JSON object matching this schema:
{
  "verdict": string (a short human-readable summary),
  "cause": "network" | "billing" | "device" | "unclear",
  "confidence": number between 0.0 and 1.0,
  "reason": string (2-3 sentences explaining the reasoning, referencing which checks support this conclusion),
  "site_wide": boolean (true ONLY if the coverage check flagged the site as down or overloaded, suggesting all site customers are impacted),
  "recommended_action": string (suggested action such as auto-refund, field ticket, settings push, or speed test)
}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "";
      const parsed = JSON.parse(text) as Verdict;
      if (parsed.verdict && parsed.cause && typeof parsed.confidence === "number") {
        return parsed;
      }
    } catch (err) {
      console.warn("Aggregator Gemini call failed, fallback to local aggregator logic:", err);
    }
  }

  // Robust Rule-Based Aggregator Engine Fallback
  return fallbackAggregator(caseData, checkResults);
}

function fallbackAggregator(caseData: CaseData, checks: AllCheckResults): Verdict {
  const { coverage, signal, usage, billing, device } = checks;

  // Branch 1: Site Coverage Issue (Network fault)
  if (coverage.flag) {
    const isDown = caseData.site.status === "down";
    return {
      verdict: isDown
        ? `Cell tower ${caseData.site.name} is completely down.`
        : `Cell tower ${caseData.site.name} is experience network degradation (${caseData.site.status}).`,
      cause: "network",
      confidence: 0.96,
      reason: `Coverage diagnostic flagged site status as "${caseData.site.status}". ${coverage.detail}`,
      site_wide: true,
      recommended_action: isDown
        ? "Broadcast site outage alert & dispatch field engineering team for hardware repair."
        : "Re-route traffic to adjacent cell sector & notify subscribers of temporary degradation."
    };
  }

  // Branch 2: Unexplained Billing Charge
  if (billing.flag) {
    return {
      verdict: "Unauthorized or unexplained billing charge identified.",
      cause: "billing",
      confidence: 0.91,
      reason: `Billing check flagged a charge discrepancy. ${billing.detail}`,
      site_wide: false,
      recommended_action: "Automatically issue goodwill bill adjustment & credit customer balance."
    };
  }

  // Branch 3: High Usage Data Spike
  if (usage.flag) {
    return {
      verdict: "Data speed throttling due to extreme usage consumption.",
      cause: "billing",
      confidence: 0.88,
      reason: `Usage check flagged a heavy daily data spike. ${usage.detail}`,
      site_wide: false,
      recommended_action: "Suggest high-speed data add-on pack or reset billing cycle quota."
    };
  }

  // Branch 4: Signal / Handset Mismatch
  if (signal.flag || device.flag) {
    return {
      verdict: "Handset frequency configuration or physical signal loss issue.",
      cause: "device",
      confidence: 0.82,
      reason: `Device/Signal check identified compatibility or attenuation issues. ${signal.detail} ${device.detail}`,
      site_wide: false,
      recommended_action: "Push APN & VoLTE provisioning profile updates to customer's handset."
    };
  }

  // Branch 5: Unclear / Need Information
  return {
    verdict: "Network telemetry normal; further device diagnostics required.",
    cause: "unclear",
    confidence: 0.55,
    reason: "All automated system and AI checks report normal operating parameters. Customer issue may stem from indoor Wi-Fi interference or background app consumption.",
    site_wide: false,
    recommended_action: "Prompt customer to perform interactive speed test and restart device radio."
  };
}

/**
 * Executes post-verdict workflows and status updates
 */
export async function processVerdictOutcome(complaintId: string, verdict: Verdict): Promise<void> {
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: { customer: true }
  });

  if (!complaint) return;

  let newStatus = "ticketed";

  if (verdict.site_wide) {
    newStatus = "resolved"; // Site-wide outage handled via broadcast & field ticket

    // 1. Broadcast Outage Notification to ALL customers on this site
    const siteCustomers = await prisma.customer.findMany({
      where: { siteId: complaint.customer.siteId }
    });

    for (const cust of siteCustomers) {
      await prisma.notification.create({
        data: {
          customerId: cust.id,
          title: `⚠️ Service Alert: ${complaint.customer.name}'s Cell Site`,
          message: `Cell Tower (${complaint.customer.siteId}) is currently experiencing outage/degradation. Field engineers have been dispatched. Expected resolution in 2-3 hours.`
        }
      });
    }

    // 2. Ensure a Field Ticket exists for NOC/Field Team
    const existingTicket = await prisma.fieldTicket.findFirst({
      where: { siteId: complaint.customer.siteId, status: { in: ["assigned", "in_progress"] } }
    });

    if (!existingTicket) {
      await prisma.fieldTicket.create({
        data: {
          siteId: complaint.customer.siteId,
          title: `Site Outage Repair: ${complaint.customer.siteId}`,
          description: `Site flagged as ${verdict.verdict}. Triggered by complaint #${complaint.id.substring(0, 8)}. ${verdict.reason}`,
          assignedTo: "Field Tech Unit Delta"
        }
      });
    }
  } else if (verdict.confidence >= 0.75 && (verdict.cause === "billing" || verdict.cause === "device")) {
    newStatus = "resolved";

    if (verdict.cause === "billing") {
      // Issue Goodwill Refund Credit
      await prisma.creditLog.create({
        data: {
          customerId: complaint.customerId,
          amount: 15.99,
          reason: `Auto-refund for billing anomaly detected in Complaint #${complaint.id.substring(0, 8)}`,
          issuedBy: "TeleGuard Autonomous AI Agent"
        }
      });

      await prisma.notification.create({
        data: {
          customerId: complaint.customerId,
          title: "💳 Credit Refund Issued",
          message: "Our AI billing check detected an unexplained deduction and automatically credited $15.99 back to your account."
        }
      });
    } else if (verdict.cause === "device") {
      await prisma.notification.create({
        data: {
          customerId: complaint.customerId,
          title: "📲 Device Provisioning Sent",
          message: "We have pushed updated APN & 5G network configuration profiles directly to your smartphone."
        }
      });
    }
  } else if (verdict.cause === "unclear" || verdict.confidence < 0.65) {
    newStatus = "need_info";
  }

  // Update complaint with status and verdict JSON
  await prisma.complaint.update({
    where: { id: complaintId },
    data: {
      status: newStatus,
      verdict: JSON.stringify(verdict)
    }
  });
}
