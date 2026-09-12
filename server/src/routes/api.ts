import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { buildCase } from "../services/caseBuilder.js";
import { runAllChecks } from "../services/checks.js";
import { aggregateVerdict, processVerdictOutcome } from "../services/aggregator.js";

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/customers — list all seeded customers for role selection
 */
router.get("/customers", async (req, res) => {
  try {
    const customers = await prisma.customer.findMany({
      include: {
        package: true,
        site: true,
        _count: { select: { complaints: true, notifications: true } }
      }
    });
    res.json(customers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/customers/:customerId/details — full customer info & logs
 */
router.get("/customers/:customerId/details", async (req, res) => {
  try {
    const { customerId } = req.params;
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        package: true,
        site: true,
        notifications: { orderBy: { createdAt: "desc" } },
        credits: { orderBy: { createdAt: "desc" } },
        usageLogs: { orderBy: { date: "asc" }, take: 14 },
        billingLogs: { orderBy: { date: "asc" }, take: 14 }
      }
    });

    if (!customer) {
      return res.status(404).json({ error: "Customer not found" });
    }

    res.json(customer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/complaints — submit complaint & trigger diagnostic pipeline
 */
router.post("/complaints", async (req, res) => {
  try {
    const { customerId, type, userNote } = req.body;

    if (!customerId || !type) {
      return res.status(400).json({ error: "customerId and type are required" });
    }

    // 1. Create open complaint
    const complaint = await prisma.complaint.create({
      data: {
        customerId,
        type,
        userNote: userNote || null,
        status: "checking"
      }
    });

    // KICK OFF DIAGNOSTIC PIPELINE (Synchronously for demo responsiveness)
    // Step 1: Case Builder
    const caseData = await buildCase(complaint.id);

    // Step 2: Run 5 Checks
    const checkResults = await runAllChecks(caseData);

    // Save check results string
    await prisma.complaint.update({
      where: { id: complaint.id },
      data: { checkResults: JSON.stringify(checkResults) }
    });

    // Step 3: AI Aggregator
    const verdict = await aggregateVerdict(caseData, checkResults);

    // Step 4: Process outcome & update final status
    await processVerdictOutcome(complaint.id, verdict);

    // Fetch updated complaint
    const updated = await prisma.complaint.findUnique({
      where: { id: complaint.id },
      include: { customer: { include: { site: true, package: true } } }
    });

    res.status(201).json(updated);
  } catch (err: any) {
    console.error("Error creating complaint:", err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/complaints/:customerId — customer specific complaints
 */
router.get("/complaints/customer/:customerId", async (req, res) => {
  try {
    const { customerId } = req.params;
    const complaints = await prisma.complaint.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      include: {
        customer: { include: { site: true, package: true } }
      }
    });
    res.json(complaints);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/complaints — all complaints (for NOC & Support Agent)
 */
router.get("/complaints", async (req, res) => {
  try {
    const complaints = await prisma.complaint.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: {
          include: { site: true, package: true }
        }
      }
    });
    res.json(complaints);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/sites — all cell sites & active alarms
 */
router.get("/sites", async (req, res) => {
  try {
    const sites = await prisma.cellSite.findMany({
      include: {
        alarms: { orderBy: { createdAt: "desc" }, take: 3 },
        _count: { select: { customers: true, fieldTickets: true } }
      }
    });
    res.json(sites);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/sites/:siteId/dispatch — dispatch field engineer team
 */
router.post("/sites/:siteId/dispatch", async (req, res) => {
  try {
    const { siteId } = req.params;
    const { title, description, assignedTo } = req.body;

    const ticket = await prisma.fieldTicket.create({
      data: {
        siteId,
        title: title || `Manual Dispatch for Site ${siteId.substring(0, 8)}`,
        description: description || "Manual NOC dispatch for line check and sector reset.",
        assignedTo: assignedTo || "Field Engineering Team Bravo"
      }
    });

    res.status(201).json(ticket);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/field-tickets — get active and resolved field tickets
 */
router.get("/field-tickets", async (req, res) => {
  try {
    const tickets = await prisma.fieldTicket.findMany({
      orderBy: { createdAt: "desc" },
      include: { site: true }
    });
    res.json(tickets);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/field-tickets/:ticketId/resolve — Field Engineer repair completion
 */
router.post("/field-tickets/:ticketId/resolve", async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { resolutionReport } = req.body;

    const ticket = await prisma.fieldTicket.findUnique({
      where: { id: ticketId },
      include: { site: true }
    });

    if (!ticket) {
      return res.status(404).json({ error: "Field ticket not found" });
    }

    // 1. Update Ticket
    await prisma.fieldTicket.update({
      where: { id: ticketId },
      data: {
        status: "repaired",
        resolutionReport: resolutionReport || "Replaced damaged RRU sector antenna, cleared fiber cut fault, and restored baseline power levels.",
        resolvedAt: new Date()
      }
    });

    // 2. Restore Site Status to 'up' & signal quality to 98%
    await prisma.cellSite.update({
      where: { id: ticket.siteId },
      data: {
        status: "up",
        signalQuality: 98
      }
    });

    // 3. Resolve all open/ticketed complaints for customers on this site
    const siteCustomers = await prisma.customer.findMany({
      where: { siteId: ticket.siteId }
    });

    const customerIds = siteCustomers.map((c) => c.id);

    await prisma.complaint.updateMany({
      where: {
        customerId: { in: customerIds },
        status: { in: ["open", "checking", "ticketed"] }
      },
      data: {
        status: "resolved"
      }
    });

    // 4. Send Notifications to affected customers
    for (const cust of siteCustomers) {
      await prisma.notification.create({
        data: {
          customerId: cust.id,
          title: "✅ Service Restored",
          message: `Field Engineer team has completed repairs on tower ${ticket.site.name}. All 4G/5G mobile services have been restored to full capacity.`
        }
      });
    }

    res.json({ message: "Field ticket resolved, site restored to UP status, and customers notified.", ticketId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/admin/simulate-feed — Trigger network anomaly simulator
 */
router.post("/admin/simulate-feed", async (req, res) => {
  try {
    const sites = await prisma.cellSite.findMany();
    if (sites.length === 0) {
      return res.status(400).json({ error: "No cell sites seeded" });
    }

    // Pick random site
    const randomSite = sites[Math.floor(Math.random() * sites.length)];
    const alarmTypes = [
      { type: "Fiber Optical Cut", severity: "Critical", status: "down" },
      { type: "High VSWR Antenna Reflectance", severity: "Major", status: "overloaded" },
      { type: "BBU Over-temperature Shutdown", severity: "Critical", status: "down" },
      { type: "Grid Power Blackout / Battery Run-down", severity: "Critical", status: "down" },
      { type: "MIMO Sector Transceiver Fault", severity: "Major", status: "maintenance" }
    ];

    const chosenAlarm = alarmTypes[Math.floor(Math.random() * alarmTypes.length)];

    // 1. Insert Alarm
    const alarm = await prisma.alarm.create({
      data: {
        siteId: randomSite.id,
        type: chosenAlarm.type,
        severity: chosenAlarm.severity
      }
    });

    // 2. Flip Site Status
    const updatedSite = await prisma.cellSite.update({
      where: { id: randomSite.id },
      data: {
        status: chosenAlarm.status,
        signalQuality: chosenAlarm.status === "down" ? 0 : Math.floor(Math.random() * 40) + 35
      }
    });

    // 3. Automatically trigger open complaints or auto-create outage ticket
    const siteCustomers = await prisma.customer.findMany({ where: { siteId: randomSite.id } });

    res.json({
      message: `Simulated Live Feed Event: Alarm raised on ${updatedSite.name}`,
      alarm,
      site: updatedSite,
      impactedCustomersCount: siteCustomers.length
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/customers/:customerId/credits — Issue goodwill credit (Admin action)
 */
router.post("/customers/:customerId/credits", async (req, res) => {
  try {
    const { customerId } = req.params;
    const { amount, reason } = req.body;

    const credit = await prisma.creditLog.create({
      data: {
        customerId,
        amount: parseFloat(amount) || 10.0,
        reason: reason || "System Admin Goodwill Credit",
        issuedBy: "System Administrator"
      }
    });

    await prisma.notification.create({
      data: {
        customerId,
        title: "🎁 Goodwill Credit Received",
        message: `A credit of $${(parseFloat(amount) || 10).toFixed(2)} was added to your balance: "${credit.reason}".`
      }
    });

    res.status(201).json(credit);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/complaints/:complaintId/speed-test — Simulate customer speed test (Need Info loop)
 */
router.post("/complaints/:complaintId/speed-test", async (req, res) => {
  try {
    const { complaintId } = req.params;
    const { downloadMbps, uploadMbps, latencyMs } = req.body;

    const dSpeed = downloadMbps || Math.floor(Math.random() * 80) + 40;
    const uSpeed = uploadMbps || Math.floor(Math.random() * 30) + 15;
    const latency = latencyMs || Math.floor(Math.random() * 20) + 15;

    const complaint = await prisma.complaint.findUnique({ where: { id: complaintId } });
    if (!complaint) return res.status(404).json({ error: "Complaint not found" });

    let verdictObj: any = {};
    try {
      verdictObj = JSON.parse(complaint.verdict || "{}");
    } catch {}

    verdictObj.speedTestResults = { downloadMbps: dSpeed, uploadMbps: uSpeed, latencyMs: latency };
    verdictObj.reason = `Interactive Speed Test completed: ${dSpeed} Mbps Down / ${uSpeed} Mbps Up (${latency} ms Ping). Connection speed is within 5G performance target.`;
    verdictObj.verdict = `Speed Test Verified: ${dSpeed} Mbps Down`;

    const updated = await prisma.complaint.update({
      where: { id: complaintId },
      data: {
        status: "resolved",
        verdict: JSON.stringify(verdictObj)
      }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/alarms — recent alarms stream
 */
router.get("/alarms", async (req, res) => {
  try {
    const alarms = await prisma.alarm.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { site: true }
    });
    res.json(alarms);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
