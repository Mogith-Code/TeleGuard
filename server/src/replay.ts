import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const ALARM_EVENTS = [
  { type: "Fiber Optical Trunk Cut", severity: "Critical", status: "down" },
  { type: "BBU High VSWR Reflectance", severity: "Major", status: "overloaded" },
  { type: "Baseband Over-Temperature Shutdown", severity: "Critical", status: "down" },
  { type: "AC Mains Power Failure / UPS Drain", severity: "Critical", status: "down" },
  { type: "MIMO Antenna Array Sector Fault", severity: "Major", status: "maintenance" },
  { type: "Backhaul Latency Spike (>300ms)", severity: "Minor", status: "overloaded" }
];

async function triggerReplayStep() {
  const sites = await prisma.cellSite.findMany();
  if (sites.length === 0) {
    console.log("⚠️ No cell sites found in database. Run seed first!");
    return;
  }

  const site = sites[Math.floor(Math.random() * sites.length)];
  const event = ALARM_EVENTS[Math.floor(Math.random() * ALARM_EVENTS.length)];

  const alarm = await prisma.alarm.create({
    data: {
      siteId: site.id,
      type: event.type,
      severity: event.severity
    }
  });

  const updatedSite = await prisma.cellSite.update({
    where: { id: site.id },
    data: {
      status: event.status,
      signalQuality: event.status === "down" ? 0 : Math.floor(Math.random() * 35) + 40
    }
  });

  console.log(`[${new Date().toLocaleTimeString()}] ⚡ REPLAY FEED: Alarm raised on ${updatedSite.name}`);
  console.log(`   Type: ${alarm.type} | Severity: ${alarm.severity} | New Status: ${updatedSite.status.toUpperCase()}`);
}

async function startReplayLoop() {
  console.log("=================================================");
  console.log("📡 TeleGuard AI Network Live Feed Replay Simulator");
  console.log("Injecting random network alarm every 6 seconds...");
  console.log("Press Ctrl+C to stop.");
  console.log("=================================================");

  // Fire once immediately
  await triggerReplayStep();

  // Loop every 6 seconds
  setInterval(async () => {
    try {
      await triggerReplayStep();
    } catch (err) {
      console.error("Error in replay step:", err);
    }
  }, 6000);
}

startReplayLoop();
