import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export interface CaseData {
  complaint: {
    id: string;
    type: string;
    userNote: string | null;
    createdAt: Date;
  };
  customer: {
    id: string;
    name: string;
    phone: string;
    simAgeYears: number;
    deviceModel: string;
    is5GCapable: boolean;
  };
  package: {
    id: string;
    name: string;
    dataLimitGb: number;
    price: number;
    addons: string[];
  };
  site: {
    id: string;
    name: string;
    region: string;
    status: string;
    signalQuality: number;
    lat: number;
    lng: number;
  };
  usageHistory: Array<{ date: string; dataUsedMb: number }>;
  billingHistory: Array<{ date: string; amount: number; description: string; isExtra: boolean }>;
  recentAlarms: Array<{ id: string; type: string; severity: string; createdAt: Date }>;
}

export async function buildCase(complaintId: string): Promise<CaseData> {
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: {
      customer: {
        include: {
          package: true,
          site: true
        }
      }
    }
  });

  if (!complaint) {
    throw new Error(`Complaint not found: ${complaintId}`);
  }

  const customerId = complaint.customerId;
  const siteId = complaint.customer.siteId;

  // Fetch 14 days of usage logs
  const usageLogs = await prisma.usageLog.findMany({
    where: { customerId },
    orderBy: { date: "asc" },
    take: 14
  });

  // Fetch 14 days of billing logs
  const billingLogs = await prisma.billingLog.findMany({
    where: { customerId },
    orderBy: { date: "asc" },
    take: 14
  });

  // Fetch recent alarms for site
  const alarms = await prisma.alarm.findMany({
    where: { siteId },
    orderBy: { createdAt: "desc" },
    take: 5
  });

  let parsedAddons: string[] = [];
  try {
    parsedAddons = JSON.parse(complaint.customer.package.addons);
  } catch {
    parsedAddons = [complaint.customer.package.addons];
  }

  return {
    complaint: {
      id: complaint.id,
      type: complaint.type,
      userNote: complaint.userNote,
      createdAt: complaint.createdAt
    },
    customer: {
      id: complaint.customer.id,
      name: complaint.customer.name,
      phone: complaint.customer.phone,
      simAgeYears: complaint.customer.simAgeYears,
      deviceModel: complaint.customer.deviceModel,
      is5GCapable: complaint.customer.is5GCapable
    },
    package: {
      id: complaint.customer.package.id,
      name: complaint.customer.package.name,
      dataLimitGb: complaint.customer.package.dataLimitGb,
      price: complaint.customer.package.price,
      addons: parsedAddons
    },
    site: {
      id: complaint.customer.site.id,
      name: complaint.customer.site.name,
      region: complaint.customer.site.region,
      status: complaint.customer.site.status,
      signalQuality: complaint.customer.site.signalQuality,
      lat: complaint.customer.site.lat,
      lng: complaint.customer.site.lng
    },
    usageHistory: usageLogs.map((u) => ({
      date: u.date.toISOString().split("T")[0],
      dataUsedMb: u.dataUsedMb
    })),
    billingHistory: billingLogs.map((b) => ({
      date: b.date.toISOString().split("T")[0],
      amount: b.amount,
      description: b.description,
      isExtra: b.isExtra
    })),
    recentAlarms: alarms.map((a) => ({
      id: a.id,
      type: a.type,
      severity: a.severity,
      createdAt: a.createdAt
    }))
  };
}
