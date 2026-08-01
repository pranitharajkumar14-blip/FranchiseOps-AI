const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Clean existing tables (in proper dependency order)
  await prisma.ai_insights.deleteMany({});
  await prisma.staff_attendance.deleteMany({});
  await prisma.inventory_movements.deleteMany({});
  await prisma.staff.deleteMany({});
  await prisma.inventory.deleteMany({});
  await prisma.sales.deleteMany({});
  await prisma.outlets.deleteMany({});

  console.log('Cleared existing data.');

  // 1. Seed Outlets
  const outletsData = [
    {
      outlet_name: "Connaught Place Central",
      manager_name: "Rajesh Kumar",
      address: "Inner Circle, Connaught Place",
      city: "New Delhi",
      state: "Delhi",
      country: "India",
      postal_code: "110001",
      latitude: 28.6315,
      longitude: 77.2167,
      is_active: true
    },
    {
      outlet_name: "Bandra West Hub",
      manager_name: "Priya Sharma",
      address: "Linking Road, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      country: "India",
      postal_code: "400050",
      latitude: 19.0596,
      longitude: 72.8295,
      is_active: true
    },
    {
      outlet_name: "Indiranagar Flagship",
      manager_name: "Arjun Mehta",
      address: "100 Feet Road, Indiranagar",
      city: "Bengaluru",
      state: "Karnataka",
      country: "India",
      postal_code: "560038",
      latitude: 12.9784,
      longitude: 77.6408,
      is_active: true
    },
    {
      outlet_name: "Hitec City Cyber",
      manager_name: "Suresh Reddy",
      address: "Cyber Towers Road, Hitec City",
      city: "Hyderabad",
      state: "Telangana",
      country: "India",
      postal_code: "500081",
      latitude: 17.4435,
      longitude: 78.3772,
      is_active: true
    },
    {
      outlet_name: "T. Nagar Premium",
      manager_name: "Lakshmi Narayanan",
      address: "Usman Road, T. Nagar",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      postal_code: "600017",
      latitude: 13.0418,
      longitude: 80.2341,
      is_active: true
    },
    {
      outlet_name: "Koregaon Park Bistro",
      manager_name: "Neha Joshi",
      address: "North Main Road, Koregaon Park",
      city: "Pune",
      state: "Maharashtra",
      country: "India",
      postal_code: "411001",
      latitude: 18.5362,
      longitude: 73.8940,
      is_active: true
    },
    {
      outlet_name: "Park Street Express",
      manager_name: "Amitabh Banerjee",
      address: "Park Street, Near Chowringhee",
      city: "Kolkata",
      state: "West Bengal",
      country: "India",
      postal_code: "700016",
      latitude: 22.5551,
      longitude: 88.3517,
      is_active: true
    },
    {
      outlet_name: "SG Highway Square",
      manager_name: "Vikram Patel",
      address: "SG Highway, Bodakdev",
      city: "Ahmedabad",
      state: "Gujarat",
      country: "India",
      postal_code: "380054",
      latitude: 23.0396,
      longitude: 72.5066,
      is_active: true
    },
    {
      outlet_name: "MI Road Heritage",
      manager_name: "Ananya Rathore",
      address: "Mirza Ismail Road",
      city: "Jaipur",
      state: "Rajasthan",
      country: "India",
      postal_code: "302001",
      latitude: 26.9157,
      longitude: 75.8118,
      is_active: true
    },
    {
      outlet_name: "Sector 17 Plaza",
      manager_name: "Karan Singh",
      address: "Sector 17-C",
      city: "Chandigarh",
      state: "Punjab",
      country: "India",
      postal_code: "160017",
      latitude: 30.7398,
      longitude: 76.7827,
      is_active: true
    }
  ];

  const createdOutlets = [];
  for (const o of outletsData) {
    const outlet = await prisma.outlets.create({ data: o });
    createdOutlets.push(outlet);
  }
  console.log(`Seeded ${createdOutlets.length} outlets.`);

  // 2. Seed Sales (30 days of sales per outlet)
  const today = new Date();
  let totalSalesCount = 0;

  for (const outlet of createdOutlets) {
    // Determine performance tier for realistic variation
    const isTop = [1, 2, 3].includes(outlet.id);
    const isUnderperforming = [7, 9].includes(outlet.id);

    const baseRevenue = isTop ? 45000 : isUnderperforming ? 14000 : 28000;
    const baseOrders = isTop ? 220 : isUnderperforming ? 75 : 140;

    for (let i = 29; i >= 0; i--) {
      const saleDate = new Date(today);
      saleDate.setDate(today.getDate() - i);

      // Add random variation (+/- 20%)
      const variation = 0.85 + Math.random() * 0.3;
      const grossRevenue = Math.round(baseRevenue * variation);
      const totalOrders = Math.round(baseOrders * variation);
      const customerCount = Math.round(totalOrders * 1.15);
      const operatingCost = Math.round(grossRevenue * (isUnderperforming ? 0.82 : 0.62));
      const netProfit = grossRevenue - operatingCost;
      const avgOrderVal = totalOrders > 0 ? parseFloat((grossRevenue / totalOrders).toFixed(2)) : 0;

      const upi = Math.round(grossRevenue * 0.6);
      const card = Math.round(grossRevenue * 0.3);
      const cash = grossRevenue - upi - card;

      await prisma.sales.create({
        data: {
          outlet_id: outlet.id,
          sale_date: saleDate,
          total_orders: totalOrders,
          customer_count: customerCount,
          gross_revenue: grossRevenue,
          operating_cost: operatingCost,
          net_profit: netProfit,
          average_order_value: avgOrderVal,
          payment_cash: cash,
          payment_card: card,
          payment_upi: upi
        }
      });
      totalSalesCount++;
    }
  }
  console.log(`Seeded ${totalSalesCount} sales records.`);

  // 3. Seed Inventory
  const catalogItems = [
    { name: "Arabica Coffee Beans (1kg)", sku: "CB-ARB-01", cat: "Coffee & Beverage", min: 15, price: 1200, supplier: "Western Ghats Coffee Co." },
    { name: "Full Cream Milk (1L)", sku: "DRY-MLK-01", cat: "Dairy", min: 40, price: 65, supplier: "Amul Fresh Dairy" },
    { name: "Oat Milk (1L Barista)", sku: "DRY-MLK-02", cat: "Dairy", min: 12, price: 210, supplier: "Alt Milk Organics" },
    { name: "Paper Cups (12oz, Pack 50)", sku: "PKG-CUP-12", cat: "Packaging", min: 30, price: 350, supplier: "EcoPack Solutions" },
    { name: "Caramel Syrup (750ml)", sku: "SYR-CAR-75", cat: "Syrups & Flavors", min: 8, price: 680, supplier: "Monin India" },
    { name: "Vanilla Syrup (750ml)", sku: "SYR-VAN-75", cat: "Syrups & Flavors", min: 8, price: 680, supplier: "Monin India" },
    { name: "Butter Croissant (Frozen Box 24)", sku: "BAK-CRS-24", cat: "Bakery & Food", min: 10, price: 1400, supplier: "BakeArt Artisan" },
    { name: "Paneer Tikka Sandwich Bread", sku: "BAK-BRD-01", cat: "Bakery & Food", min: 15, price: 85, supplier: "Modern Bakers" },
    { name: "Espresso Machine Cleaning Powder", sku: "CLN-ESP-01", cat: "Supplies", min: 5, price: 890, supplier: "Cafetto Cleaners" },
    { name: "Matcha Green Tea Powder (250g)", sku: "TEA-MTC-25", cat: "Coffee & Beverage", min: 6, price: 1850, supplier: "Kyoto Tea Traders" }
  ];

  let inventoryCount = 0;
  for (const outlet of createdOutlets) {
    for (const item of catalogItems) {
      // Intentionally simulate low stock on some items for underperforming stores
      let qty = Math.floor(Math.random() * 50) + 10;
      if (outlet.id === 7 || outlet.id === 9) {
        if (Math.random() < 0.4) qty = Math.floor(Math.random() * item.min); // Force low stock alert!
      }

      const inv = await prisma.inventory.create({
        data: {
          outlet_id: outlet.id,
          item_name: item.name,
          sku: item.sku,
          category: item.cat,
          quantity: qty,
          min_stock_level: item.min,
          unit_price: item.price,
          supplier_name: item.supplier,
          supplier_contact: "+91 98765 43210",
          last_restocked: new Date(today.getTime() - Math.random() * 7 * 86400000)
        }
      });
      inventoryCount++;

      // Seed movement log
      await prisma.inventory_movements.create({
        data: {
          inventory_id: inv.id,
          movement_type: "RESTOCK",
          quantity: qty + 20,
          unit_cost: item.price * 0.7,
          notes: "Initial inventory setup restock"
        }
      });
    }
  }
  console.log(`Seeded ${inventoryCount} inventory items & movements.`);

  // 4. Seed Staff
  const roles = [
    { role: "Store Manager", salary: 55000, shift: "Morning" },
    { role: "Senior Barista", salary: 32000, shift: "Morning" },
    { role: "Junior Barista", salary: 22000, shift: "Evening" },
    { role: "Cashier & Service", salary: 20000, shift: "Evening" },
    { role: "Inventory Specialist", salary: 26000, shift: "Morning" }
  ];

  const firstNames = ["Rohan", "Siddharth", "Aisha", "Kavya", "Deepak", "Tanvi", "Rahul", "Pooja", "Manish", "Sneha"];
  const lastNames = ["Sharma", "Verma", "Gupta", "Deshmukh", "Nair", "Iyer", "Chawla", "Sen", "Patil", "Rao"];

  let staffCount = 0;
  for (const outlet of createdOutlets) {
    const numStaff = outlet.id === 7 ? 2 : 5; // Understaffed store simulation

    for (let s = 0; s < numStaff; s++) {
      const roleObj = roles[s % roles.length];
      const fn = firstNames[(outlet.id * 3 + s) % firstNames.length];
      const ln = lastNames[(outlet.id * 2 + s) % lastNames.length];
      const perfScore = outlet.id === 7 ? 62.5 : 88.0 + (s * 2);
      const attRate = outlet.id === 7 ? 78.0 : 96.0;

      const member = await prisma.staff.create({
        data: {
          outlet_id: outlet.id,
          first_name: fn,
          last_name: ln,
          email: `${fn.toLowerCase()}.${ln.toLowerCase()}@franchiseops.ai`,
          phone: `+91 91234 ${10000 + outlet.id * 100 + s}`,
          role: roleObj.role,
          salary: roleObj.salary,
          shift: roleObj.shift,
          performance_score: perfScore,
          attendance_rate: attRate,
          status: "ACTIVE",
          hire_date: new Date(2025, Math.floor(Math.random() * 12), 15)
        }
      });
      staffCount++;

      // Seed staff attendance for recent days
      for (let d = 0; d < 7; d++) {
        const wDate = new Date(today);
        wDate.setDate(today.getDate() - d);
        await prisma.staff_attendance.create({
          data: {
            staff_id: member.id,
            work_date: wDate,
            status: d === 3 && outlet.id === 7 ? "ABSENT" : "PRESENT",
            hours_worked: d === 3 && outlet.id === 7 ? 0 : 8.0,
            orders_handled: Math.floor(Math.random() * 45) + 15
          }
        });
      }
    }
  }
  console.log(`Seeded ${staffCount} staff members & attendance logs.`);

  // 5. Seed AI Insights
  const insightsData = [
    {
      outlet_id: 1,
      agent_type: "PERFORMANCE",
      category: "FORECAST",
      title: "Connaught Place Peak Weekend Demand Alert",
      description: "AI predictive model projects a 28% spike in weekend footfall. Revenue expected to exceed ₹52,000/day.",
      impact_score: 92,
      action_item: "Increase barista shift coverage between 4 PM - 9 PM this Saturday."
    },
    {
      outlet_id: 7,
      agent_type: "PERFORMANCE",
      category: "ALERT",
      title: "Park Street Store Health Score Critical (46/100)",
      description: "Store exhibits low daily orders (75/day vs average 140/day) and 22% stockout rate on core Arabica beans.",
      impact_score: 95,
      action_item: "Emergency stock replenishment needed. Conduct manager review meeting."
    },
    {
      outlet_id: 2,
      agent_type: "INVENTORY",
      category: "RECOMMENDATION",
      title: "Bandra West Fast-Moving Item Replenishment",
      description: "Oat Milk inventory depleted 3.5x faster than regional average due to vegan beverage promo.",
      impact_score: 85,
      action_item: "Increase minimum stock threshold from 12L to 30L."
    },
    {
      outlet_id: 7,
      agent_type: "STAFF",
      category: "ALERT",
      title: "Understaffing Detected at Park Street Express",
      description: "Store is operating with only 2 active staff members, leading to 14-minute average wait times.",
      impact_score: 90,
      action_item: "Reassign 2 baristas from Kolkata regional buffer or approve 2 new hires."
    },
    {
      outlet_id: 3,
      agent_type: "PERFORMANCE",
      category: "HEALTH",
      title: "Indiranagar Flagship Achieves Excellent Score (96/100)",
      description: "Highest revenue growth (+18.4% YoY) and 98% customer satisfaction score across all metrics.",
      impact_score: 88,
      action_item: "Document SOP best practices to replicate across new Southern region outlets."
    }
  ];

  for (const insight of insightsData) {
    await prisma.ai_insights.create({ data: insight });
  }
  console.log(`Seeded ${insightsData.length} AI insights.`);

  console.log('Seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
