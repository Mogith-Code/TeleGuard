import { GoogleGenAI } from "@google/genai";
import { CaseData } from "./caseBuilder.js";

export interface CheckResult {
  flag: boolean;
  detail: string;
}

export interface AllCheckResults {
  coverage: CheckResult;
  signal: CheckResult;
  usage: CheckResult;
  billing: CheckResult;
  device: CheckResult;
}

// Initialize Gemini Client safely
const apiKey = process.env.GEMINI_API_KEY || "";
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

/**
 * 1. Coverage Check (Deterministic System Check)
 */
export function checkCoverage(caseData: CaseData): CheckResult {
  const isUp = caseData.site.status === "up";
  const hasCriticalAlarm = caseData.recentAlarms.some((a) => a.severity === "Critical");
  const flagged = !isUp || hasCriticalAlarm;

  let detail = `Site ${caseData.site.name} is operating normally.`;
  if (caseData.site.status === "down") {
    detail = `CRITICAL OUTAGE: Site ${caseData.site.name} is currently DOWN.`;
  } else if (caseData.site.status === "overloaded") {
    detail = `CAPACITY WARNING: Site ${caseData.site.name} is currently OVERLOADED (${caseData.site.signalQuality}% signal).`;
  } else if (caseData.site.status === "maintenance") {
    detail = `SCHEDULED MAINTENANCE: Site ${caseData.site.name} is undergoing maintenance.`;
  } else if (hasCriticalAlarm) {
    detail = `ALARM FLAGGED: Site ${caseData.site.name} has active critical alarms (${caseData.recentAlarms[0]?.type}).`;
  }

  return { flag: flagged, detail };
}

/**
 * 2. Signal & Propagation Check (System + Heuristic)
 */
export function checkSignal(caseData: CaseData): CheckResult {
  const lowSignal = caseData.site.signalQuality < 70;
  const no5G = !caseData.customer.is5GCapable && caseData.package.name.includes("5G");
  const flagged = lowSignal || no5G;

  let detail = `Cell tower signal quality is optimal (${caseData.site.signalQuality}%).`;
  if (no5G) {
    detail = `HANDSET MISMATCH: Customer has ${caseData.package.name} package but handset ${caseData.customer.deviceModel} does not support 5G frequencies.`;
  } else if (lowSignal) {
    detail = `SIGNAL ATTENUATION: Tower signal strength dropped to ${caseData.site.signalQuality}% (indoor obstruction or distance loss).`;
  }

  return { flag: flagged, detail };
}

/**
 * 3. Usage Anomaly Check (Gemini AI call with fallback)
 */
export async function checkUsage(caseData: CaseData): Promise<CheckResult> {
  const history = caseData.usageHistory;
  if (!history || history.length === 0) {
    return { flag: false, detail: "No usage history recorded." };
  }

  const recentDay = history[history.length - 1];
  const previousDays = history.slice(0, history.length - 1);
  const avgUsage = previousDays.reduce((acc, curr) => acc + curr.dataUsedMb, 0) / (previousDays.length || 1);

  // If Gemini API Key is configured, attempt call
  if (ai) {
    try {
      const prompt = `You are analyzing a mobile customer's data usage for anomalies.

Customer's usage over the last 14 days (MB per day):
${JSON.stringify(history, null, 2)}

Return ONLY a JSON object: { "flag": boolean, "detail": string }
- flag: true if the most recent day's usage (${recentDay.dataUsedMb} MB) is a significant anomaly compared to the customer's average daily usage of ${avgUsage.toFixed(1)} MB.
- detail: one sentence explaining your reasoning.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "";
      const parsed = JSON.parse(text);
      if (typeof parsed.flag === "boolean" && typeof parsed.detail === "string") {
        return parsed;
      }
    } catch (err) {
      console.warn("Usage Gemini check failed, fallback to local rule:", err);
    }
  }

  // Safe Fallback Rule
  const ratio = recentDay ? recentDay.dataUsedMb / (avgUsage || 1) : 1;
  const isAnomaly = ratio >= 2.5 && recentDay.dataUsedMb > 1500;
  return {
    flag: isAnomaly,
    detail: isAnomaly
      ? `ANOMALY DETECTED: Most recent daily usage (${(recentDay.dataUsedMb / 1024).toFixed(2)} GB) is ${(ratio).toFixed(1)}x higher than 14-day baseline average (${(avgUsage / 1024).toFixed(2)} GB).`
      : `Data usage pattern is within standard expected variance (${(recentDay.dataUsedMb / 1024).toFixed(2)} GB vs baseline ${(avgUsage / 1024).toFixed(2)} GB).`
  };
}

/**
 * 4. Billing Check (Gemini AI call with fallback)
 */
export async function checkBilling(caseData: CaseData): Promise<CheckResult> {
  const billingLogs = caseData.billingHistory;

  if (ai) {
    try {
      const prompt = `You are checking whether a billing deduction is explained by a customer's plan.

Customer's package: ${JSON.stringify(caseData.package, null, 2)}
Recent billing entries: ${JSON.stringify(billingLogs, null, 2)}

Return ONLY a JSON object: { "flag": boolean, "detail": string }
- flag: true if any deduction is NOT explained by the base price ($${caseData.package.price}) or a listed add-on (${caseData.package.addons.join(", ")})
- detail: one sentence explaining which charge is unexplained, or confirming everything is accounted for.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "";
      const parsed = JSON.parse(text);
      if (typeof parsed.flag === "boolean" && typeof parsed.detail === "string") {
        return parsed;
      }
    } catch (err) {
      console.warn("Billing Gemini check failed, fallback to local rule:", err);
    }
  }

  // Safe Fallback Rule
  const unexplainedLog = billingLogs.find(
    (b) => b.isExtra || (b.amount > caseData.package.price && !caseData.package.addons.some((a) => b.description.toLowerCase().includes(a.toLowerCase())))
  );

  return {
    flag: Boolean(unexplainedLog),
    detail: unexplainedLog
      ? `UNEXPLAINED DEDUCTION: Unregistered charge of $${unexplainedLog.amount.toFixed(2)} ("${unexplainedLog.description}") on ${unexplainedLog.date} does not match plan price ($${caseData.package.price}) or active add-ons.`
      : `All billing entries match the base plan rate ($${caseData.package.price}) and active subscriptions.`
  };
}

/**
 * 5. Device & SIM Diagnostic Check (Deterministic System Check)
 */
export function checkDevice(caseData: CaseData): CheckResult {
  const oldSim = caseData.customer.simAgeYears > 4;
  const flagged = oldSim;

  let detail = `Device ${caseData.customer.deviceModel} and SIM (Age: ${caseData.customer.simAgeYears} yrs) are fully compatible with current network provisioning.`;
  if (oldSim) {
    detail = `LEGACY SIM CARD: SIM card is ${caseData.customer.simAgeYears} years old and lacks provisioned profile support for modern VoLTE/5G SA towers.`;
  }

  return { flag: flagged, detail };
}

/**
 * Run all 5 checks concurrently
 */
export async function runAllChecks(caseData: CaseData): Promise<AllCheckResults> {
  const coverage = checkCoverage(caseData);
  const signal = checkSignal(caseData);
  const device = checkDevice(caseData);
  const usage = await checkUsage(caseData);
  const billing = await checkBilling(caseData);

  return { coverage, signal, usage, billing, device };
}
