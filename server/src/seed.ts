import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting TeleGuard AI Database Seed...");

  // Clear existing database records
  await prisma.notification.deleteMany();
  await prisma.creditLog.deleteMany();
  await prisma.fieldTicket.deleteMany();
  await prisma.alarm.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.billingLog.deleteMany();
  await prisma.usageLog.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.package.deleteMany();
  await prisma.cellSite.deleteMany();

  // 1. Create 5 Packages
  const packages = await Promise.all([
    prisma.package.create({
      data: {
        name: "Basic Flex 10GB",
        dataLimitGb: 10,
        price: 29.99,
        addons: JSON.stringify(["HD Voice", "Free SMS"])
      }
    }),
    prisma.package.create({
      data: {
        name: "Pro 5G Unlimited",
        dataLimitGb: 100,
        price: 59.99,
        addons: JSON.stringify(["5G Speed Boost", "International Roaming", "Hotspot 15GB"])
      }
    }),
    prisma.package.create({
      data: {
        name: "Family Ultra 5G",
        dataLimitGb: 200,
        price: 89.99,
        addons: JSON.stringify(["Multi-SIM Shared", "5G Ultra Wideband", "StreamPass HD"])
      }
    }),
    prisma.package.create({
      data: {
        name: "Business Premier 5G",
        dataLimitGb: 300,
        price: 119.99,
        addons: JSON.stringify(["Priority Network QOS", "Global Roaming Pass", "Static IP"])
      }
    }),
    prisma.package.create({
      data: {
        name: "Lite Starter 5GB",
        dataLimitGb: 5,
        price: 19.99,
        addons: JSON.stringify(["VoLTE Calling"])
      }
    })
  ]);

  console.log(`✅ Created ${packages.length} Packages.`);

  // 2. Create 25 Cell Sites with realistic lat/lng and status
  const siteData = [
    { name: "Tower 01 — Metro Financial Hub", region: "Downtown Metro", lat: 40.7128, lng: -74.006, status: "up", signalQuality: 98 },
    { name: "Tower 02 — Central Park North", region: "Downtown Metro", lat: 40.7851, lng: -73.9683, status: "up", signalQuality: 95 },
    { name: "Tower 03 — Tech Harbor Terminal", region: "Industrial Zone", lat: 40.7061, lng: -74.0089, status: "down", signalQuality: 0 }, // Injected downed site
    { name: "Tower 04 — Uptown Plaza Sector", region: "Uptown Metro", lat: 40.7925, lng: -73.9515, status: "up", signalQuality: 92 },
    { name: "Tower 05 — Airport International", region: "Transit Corridor", lat: 40.6413, lng: -73.7781, status: "overloaded", signalQuality: 58 },
    { name: "Tower 06 — Midtown South Node", region: "Downtown Metro", lat: 40.7484, lng: -73.9857, status: "up", signalQuality: 96 },
    { name: "Tower 07 — Suburban West Mall", region: "Suburban North", lat: 40.8322, lng: -74.1352, status: "up", signalQuality: 91 },
    { name: "Tower 08 — East River Crossing", region: "Waterfront", lat: 40.7081, lng: -73.9571, status: "up", signalQuality: 88 },
    { name: "Tower 09 — University Campus South", region: "Education District", lat: 40.7295, lng: -73.9965, status: "up", signalQuality: 97 },
    { name: "Tower 10 — Grand Central Junction", region: "Downtown Metro", lat: 40.7527, lng: -73.9772, status: "up", signalQuality: 94 },
    { name: "Tower 11 — North Suburban Ridge", region: "Suburban North", lat: 40.9125, lng: -73.8951, status: "up", signalQuality: 89 },
    { name: "Tower 12 — Harbor Light Lighthouse", region: "Waterfront", lat: 40.6892, lng: -74.0445, status: "maintenance", signalQuality: 65 },
    { name: "Tower 13 — Silicon Alley Tower", region: "Downtown Metro", lat: 40.7411, lng: -73.9897, status: "up", signalQuality: 99 },
    { name: "Tower 14 — Westside Highway Node", region: "Downtown Metro", lat: 40.7589, lng: -74.0021, status: "up", signalQuality: 93 },
    { name: "Tower 15 — Brooklyn Heights Station", region: "South District", lat: 40.696, lng: -73.9933, status: "up", signalQuality: 90 },
    { name: "Tower 16 — Queens Boulevard Sector", region: "East Corridor", lat: 40.7423, lng: -73.8821, status: "up", signalQuality: 92 },
    { name: "Tower 17 — Long Island Gateway", region: "East Corridor", lat: 40.7512, lng: -73.8123, status: "up", signalQuality: 87 },
    { name: "Tower 18 — Staten Island South Point", region: "South District", lat: 40.5211, lng: -74.2155, status: "up", signalQuality: 91 },
    { name: "Tower 19 — Meadowlands Stadium Tower", region: "Suburban West", lat: 40.8136, lng: -74.0744, status: "up", signalQuality: 95 },
    { name: "Tower 20 — Newark Transit Center", region: "Transit Corridor", lat: 40.7357, lng: -74.1724, status: "up", signalQuality: 89 },
    { name: "Tower 21 — Liberty Island Macro Cell", region: "Waterfront", lat: 40.6895, lng: -74.0447, status: "up", signalQuality: 96 },
    { name: "Tower 22 — Bronx Zoo North sector", region: "North District", lat: 40.8506, lng: -73.877, status: "up", signalQuality: 93 },
    { name: "Tower 23 — Flushing Meadows Park", region: "East Corridor", lat: 40.7498, lng: -73.8448, status: "up", signalQuality: 94 },
    { name: "Tower 24 — Highbridge Node", region: "North District", lat: 40.8415, lng: -73.9312, status: "up", signalQuality: 90 },
    { name: "Tower 25 — Battery Park Terminal", region: "Downtown Metro", lat: 40.7033, lng: -74.017, status: "up", signalQuality: 97 }
  ];

  const sites = [];
  for (const s of siteData) {
    const created = await prisma.cellSite.create({ data: s });
    sites.push(created);
  }

  console.log(`✅ Created ${sites.length} Cell Sites.`);

  // 3. Create 10 Customers with realistic data
  const customerNames = [
    { name: "Alex Chen", phone: "+1 555-0142", deviceModel: "iPhone 15 Pro Max", is5GCapable: true, simAgeYears: 1 },
    { name: "Sarah Jenkins", phone: "+1 555-0188", deviceModel: "Samsung Galaxy S24 Ultra", is5GCapable: true, simAgeYears: 2 },
    { name: "Marcus Vance", phone: "+1 555-0219", deviceModel: "Google Pixel 8 Pro", is5GCapable: true, simAgeYears: 1 },
    { name: "Elena Rostova", phone: "+1 555-0344", deviceModel: "iPhone 13 Mini", is5GCapable: true, simAgeYears: 5 }, // Injected legacy SIM
    { name: "David Kim", phone: "+1 555-0492", deviceModel: "OnePlus 12", is5GCapable: true, simAgeYears: 1 },
    { name: "Rachel Taylor", phone: "+1 555-0581", deviceModel: "iPhone 14", is5GCapable: true, simAgeYears: 2 },
    { name: "Carlos Mendez", phone: "+1 555-0633", deviceModel: "Samsung Galaxy A54 5G", is5GCapable: true, simAgeYears: 3 },
    { name: "Hannah Abbott", phone: "+1 555-0720", deviceModel: "Google Pixel 7a", is5GCapable: true, simAgeYears: 1 },
    { name: "Vijay Patel", phone: "+1 555-0811", deviceModel: "Motorola Edge 5G", is5GCapable: true, simAgeYears: 2 },
    { name: "Olivia Wright", phone: "+1 555-0955", deviceModel: "iPhone 15", is5GCapable: true, simAgeYears: 1 }
  ];

  const customers = [];
  for (let i = 0; i < customerNames.length; i++) {
    const pkg = packages[i % packages.length];
    // Assign customer 3 (Marcus Vance) to the downed site (Tower 03)
    const site = i === 2 ? sites[2] : sites[i % sites.length];

    const c = await prisma.customer.create({
      data: {
        ...customerNames[i],
        packageId: pkg.id,
        siteId: site.id
      }
    });
    customers.push(c);
  }

  console.log(`✅ Created ${customers.length} Customers.`);

  // 4. Seed 14 Days Usage & Billing Logs per customer
  const now = new Date();

  for (let i = 0; i < customers.length; i++) {
    const customer = customers[i];
    const pkg = packages[i % packages.length];

    // Inject usage spike anomaly into Customer 1 (Sarah Jenkins) & Customer 6 (Carlos Mendez)
    const hasUsageSpike = i === 1 || i === 6;

    // Inject unexplained billing charge into Customer 0 (Alex Chen) & Customer 4 (David Kim)
    const hasBillingAnomaly = i === 0 || i === 4;

    for (let day = 13; day >= 0; day--) {
      const logDate = new Date(now.getTime() - day * 24 * 60 * 60 * 1000);

      // Usage Log
      let dailyMb = Math.floor(Math.random() * 800) + 400; // Baseline 400MB - 1200MB
      if (hasUsageSpike && day === 0) {
        dailyMb = 4850; // Injected 4.8GB spike on most recent day!
      }

      await prisma.usageLog.create({
        data: {
          customerId: customer.id,
          date: logDate,
          dataUsedMb: dailyMb
        }
      });

      // Billing Log
      let chargeAmount = pkg.price / 14;
      let desc = `Base Subscription Daily Allocation (${pkg.name})`;
      let isExtra = false;

      if (hasBillingAnomaly && day === 2) {
        chargeAmount = 15.99;
        desc = "Unregistered Premium Content Access Fee #8849";
        isExtra = true;
      }

      await prisma.billingLog.create({
        data: {
          customerId: customer.id,
          date: logDate,
          amount: parseFloat(chargeAmount.toFixed(2)),
          description: desc,
          isExtra
        }
      });
    }
  }

  console.log("✅ Seeded 14 Days of Usage and Billing telemetry with 4 injected anomalies.");

  // 5. Seed Alarms for Downed / Overloaded sites
  await prisma.alarm.create({
    data: {
      siteId: sites[2].id, // Tower 03 (Down)
      type: "Fiber Optical Trunk Severed",
      severity: "Critical",
      createdAt: new Date(now.getTime() - 45 * 60 * 1000)
    }
  });

  await prisma.alarm.create({
    data: {
      siteId: sites[4].id, // Tower 05 (Overloaded)
      type: "BBU Sector Capacity Limit Exceeded",
      severity: "Major",
      createdAt: new Date(now.getTime() - 15 * 60 * 1000)
    }
  });

  console.log("✅ Seeded initial Cell Tower Alarms.");
  console.log("🚀 TeleGuard AI Database Seeding Complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
