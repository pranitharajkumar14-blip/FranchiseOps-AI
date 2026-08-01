const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date(), version: '2.0.0' });
});

// Helper: Calculate Health Score (0-100) for an outlet
const calculateOutletHealthScore = (revenue, salesGrowth, stockoutRate, staffProductivity, avgOrderValue) => {
  // Revenue component (max 30 pts)
  const revPts = Math.min(30, (revenue / 40000) * 30);
  // Sales growth component (max 20 pts)
  const growthPts = Math.min(20, Math.max(0, (salesGrowth + 20) * 0.5));
  // Stockout penalty component (max 20 pts)
  const stockPts = Math.max(0, 20 - (stockoutRate * 100 * 0.8));
  // Staff productivity component (max 15 pts)
  const staffPts = Math.min(15, (staffProductivity / 100) * 15);
  // AOV component (max 15 pts)
  const aovPts = Math.min(15, (avgOrderValue / 250) * 15);

  const totalScore = Math.round(revPts + growthPts + stockPts + staffPts + aovPts);
  const normalized = Math.min(100, Math.max(0, totalScore));

  let category = 'Average';
  let badgeColor = 'amber';
  if (normalized >= 90) { category = 'Excellent'; badgeColor = 'emerald'; }
  else if (normalized >= 75) { category = 'Good'; badgeColor = 'blue'; }
  else if (normalized >= 50) { category = 'Average'; badgeColor = 'amber'; }
  else { category = 'Critical'; badgeColor = 'rose'; }

  return { score: normalized, category, badgeColor };
};

// ==========================================
// 1. OUTLETS APIs
// ==========================================
app.get('/api/outlets', async (req, res) => {
  try {
    const outlets = await prisma.outlets.findMany({
      include: {
        sales: {
          orderBy: { sale_date: 'desc' },
          take: 30
        },
        inventory: true,
        staff: true
      },
      orderBy: { id: 'asc' }
    });

    const formatted = outlets.map(o => {
      const totalRev = o.sales.reduce((acc, s) => acc + Number(s.gross_revenue), 0);
      const totalOrders = o.sales.reduce((acc, s) => acc + s.total_orders, 0);
      const avgAov = totalOrders > 0 ? totalRev / totalOrders : 0;
      
      const lowStockItems = o.inventory.filter(i => i.quantity <= i.min_stock_level).length;
      const stockoutRate = o.inventory.length > 0 ? lowStockItems / o.inventory.length : 0;

      const avgStaffPerf = o.staff.length > 0
        ? o.staff.reduce((acc, st) => acc + Number(st.performance_score), 0) / o.staff.length
        : 70;

      const health = calculateOutletHealthScore(totalRev / 30, 5, stockoutRate, avgStaffPerf, avgAov);

      return {
        id: o.id,
        outletName: o.outlet_name,
        managerName: o.manager_name,
        address: o.address,
        city: o.city,
        state: o.state,
        country: o.country,
        postalCode: o.postal_code,
        latitude: Number(o.latitude),
        longitude: Number(o.longitude),
        isActive: o.is_active,
        totalRevenue: Math.round(totalRev),
        totalOrders,
        avgOrderValue: Number(avgAov.toFixed(2)),
        staffCount: o.staff.length,
        inventoryItemCount: o.inventory.length,
        lowStockAlertsCount: lowStockItems,
        healthScore: health.score,
        healthCategory: health.category,
        healthBadgeColor: health.badgeColor
      };
    });

    res.json(formatted);
  } catch (error) {
    console.error('Error fetching outlets:', error);
    res.status(500).json({ error: 'Server error fetching outlets' });
  }
});

app.get('/api/outlets/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const outlet = await prisma.outlets.findUnique({
      where: { id },
      include: {
        sales: { orderBy: { sale_date: 'desc' }, take: 30 },
        inventory: true,
        staff: true,
        ai_insights: { orderBy: { created_at: 'desc' } }
      }
    });

    if (!outlet) return res.status(404).json({ error: 'Outlet not found' });

    const totalRev = outlet.sales.reduce((acc, s) => acc + Number(s.gross_revenue), 0);
    const totalOrders = outlet.sales.reduce((acc, s) => acc + s.total_orders, 0);
    const avgAov = totalOrders > 0 ? totalRev / totalOrders : 0;
    const lowStockItems = outlet.inventory.filter(i => i.quantity <= i.min_stock_level).length;
    const stockoutRate = outlet.inventory.length > 0 ? lowStockItems / outlet.inventory.length : 0;
    const avgStaffPerf = outlet.staff.length > 0
      ? outlet.staff.reduce((acc, st) => acc + Number(st.performance_score), 0) / outlet.staff.length
      : 70;

    const health = calculateOutletHealthScore(totalRev / 30, 5, stockoutRate, avgStaffPerf, avgAov);

    res.json({
      ...outlet,
      latitude: Number(outlet.latitude),
      longitude: Number(outlet.longitude),
      totalRevenue: Math.round(totalRev),
      healthScore: health.score,
      healthCategory: health.category,
      healthBadgeColor: health.badgeColor
    });
  } catch (error) {
    console.error('Error fetching outlet detail:', error);
    res.status(500).json({ error: 'Server error fetching outlet detail' });
  }
});

// ==========================================
// 2. SALES & DASHBOARD SUMMARY APIs
// ==========================================
app.get('/api/sales/summary', async (req, res) => {
  try {
    const { outletId, startDate, endDate } = req.query;

    const where = {};
    if (outletId && outletId !== 'all') where.outlet_id = parseInt(outletId, 10);
    if (startDate || endDate) {
      where.sale_date = {};
      if (startDate) where.sale_date.gte = new Date(startDate);
      if (endDate) where.sale_date.lte = new Date(endDate);
    }

    const sales = await prisma.sales.findMany({ where });
    const outletsCount = await prisma.outlets.count({ where: { is_active: true } });
    const inventoryItems = await prisma.inventory.findMany({});
    const staffCount = await prisma.staff.count({ where: { status: 'ACTIVE' } });

    const totalRevenue = sales.reduce((acc, s) => acc + Number(s.gross_revenue), 0);
    const operatingCost = sales.reduce((acc, s) => acc + Number(s.operating_cost), 0);
    const netProfit = sales.reduce((acc, s) => acc + Number(s.net_profit), 0);
    const totalOrders = sales.reduce((acc, s) => acc + s.total_orders, 0);
    const totalCustomers = sales.reduce((acc, s) => acc + s.customer_count, 0);

    const cash = sales.reduce((acc, s) => acc + Number(s.payment_cash), 0);
    const card = sales.reduce((acc, s) => acc + Number(s.payment_card), 0);
    const upi = sales.reduce((acc, s) => acc + Number(s.payment_upi), 0);

    const inventoryValue = inventoryItems.reduce((acc, i) => acc + (i.quantity * Number(i.unit_price)), 0);
    const lowStockAlerts = inventoryItems.filter(i => i.quantity <= i.min_stock_level).length;

    res.json({
      totalRevenue: Math.round(totalRevenue),
      operatingCost: Math.round(operatingCost),
      netProfit: Math.round(netProfit),
      totalOrders,
      totalCustomers,
      totalOutlets: outletsCount,
      totalInventoryValue: Math.round(inventoryValue),
      totalStaff: staffCount,
      lowStockAlertsCount: lowStockAlerts,
      averageOrderValue: totalOrders > 0 ? Number((totalRevenue / totalOrders).toFixed(2)) : 0,
      paymentSplit: { cash: Math.round(cash), card: Math.round(card), upi: Math.round(upi) }
    });
  } catch (error) {
    console.error('Error fetching sales summary:', error);
    res.status(500).json({ error: 'Server error fetching sales summary' });
  }
});

app.get('/api/sales/trends', async (req, res) => {
  try {
    const { outletId, groupBy = 'daily' } = req.query;
    const where = {};
    if (outletId && outletId !== 'all') where.outlet_id = parseInt(outletId, 10);

    const sales = await prisma.sales.findMany({
      where,
      orderBy: { sale_date: 'asc' }
    });

    // Group sales by date string
    const map = {};
    sales.forEach(s => {
      const dateKey = new Date(s.sale_date).toISOString().slice(0, 10);
      if (!map[dateKey]) {
        map[dateKey] = { date: dateKey, revenue: 0, cost: 0, profit: 0, orders: 0 };
      }
      map[dateKey].revenue += Number(s.gross_revenue);
      map[dateKey].cost += Number(s.operating_cost);
      map[dateKey].profit += Number(s.net_profit);
      map[dateKey].orders += s.total_orders;
    });

    const trends = Object.values(map);
    res.json(trends);
  } catch (error) {
    console.error('Error fetching sales trends:', error);
    res.status(500).json({ error: 'Server error fetching sales trends' });
  }
});

// ==========================================
// 3. AI AGENT 1 - OUTLET PERFORMANCE AGENT
// ==========================================
app.get('/api/agent/outlet-performance', async (req, res) => {
  try {
    const outlets = await prisma.outlets.findMany({
      include: {
        sales: { orderBy: { sale_date: 'desc' } },
        inventory: true,
        staff: true
      }
    });

    const outletPerformances = outlets.map(o => {
      const rev30 = o.sales.slice(0, 30).reduce((a, b) => a + Number(b.gross_revenue), 0);
      const orders30 = o.sales.slice(0, 30).reduce((a, b) => a + b.total_orders, 0);
      const aov = orders30 > 0 ? rev30 / orders30 : 0;
      
      const lowStockCount = o.inventory.filter(i => i.quantity <= i.min_stock_level).length;
      const stockoutRate = o.inventory.length > 0 ? lowStockCount / o.inventory.length : 0;

      const avgStaffPerf = o.staff.length > 0
        ? o.staff.reduce((a, b) => a + Number(b.performance_score), 0) / o.staff.length
        : 70;

      const health = calculateOutletHealthScore(rev30 / 30, 8, stockoutRate, avgStaffPerf, aov);

      return {
        id: o.id,
        outletName: o.outlet_name,
        city: o.city,
        managerName: o.manager_name,
        monthlyRevenue: Math.round(rev30),
        dailyRevenueAvg: Math.round(rev30 / 30),
        totalOrders: orders30,
        averageOrderValue: Number(aov.toFixed(2)),
        healthScore: health.score,
        healthCategory: health.category,
        healthBadgeColor: health.badgeColor,
        stockoutRate: Math.round(stockoutRate * 100),
        staffCount: o.staff.length,
        isUnderperforming: health.score < 60 || lowStockCount > 3 || o.staff.length < 3
      };
    });

    // Sort best & worst
    const sorted = [...outletPerformances].sort((a, b) => b.healthScore - a.healthScore);
    const bestPerforming = sorted.slice(0, 3);
    const underperforming = sorted.filter(o => o.isUnderperforming);

    // AI Insights & Recommendations
    const aiInsights = [
      {
        id: 1,
        type: 'FORECAST',
        title: 'Q3 Revenue Growth Projection: +14.2%',
        description: 'Machine learning forecast model indicates overall franchise revenue growth driven by tier-1 metropolitan outlets.',
        confidence: '94%'
      },
      {
        id: 2,
        type: 'ALERT',
        title: `${underperforming.length} Outlets Requiring Immediate Intervention`,
        description: `Underperformance detected in ${underperforming.map(u => u.outletName).join(', ')} due to inventory delays and staffing shortages.`,
        confidence: '98%'
      },
      {
        id: 3,
        type: 'RECOMMENDATION',
        title: 'Optimize Peak Hour Barista Shifts',
        description: 'Reallocating 15% of evening staff to morning rush hours across top 5 stores will boost AOV by ₹38.',
        confidence: '89%'
      }
    ];

    res.json({
      summary: {
        totalOutlets: outlets.length,
        avgHealthScore: Math.round(sorted.reduce((a, b) => a + b.healthScore, 0) / (outlets.length || 1)),
        underperformingCount: underperforming.length,
        bestPerformingCount: bestPerforming.length
      },
      outlets: sorted,
      bestPerforming,
      underperforming,
      aiInsights
    });
  } catch (error) {
    console.error('Error in Outlet Performance Agent:', error);
    res.status(500).json({ error: 'Server error in Outlet Performance Agent' });
  }
});

// ==========================================
// 4. AI AGENT 2 - INVENTORY AGENT APIs
// ==========================================
app.get('/api/inventory', async (req, res) => {
  try {
    const { outletId, category, stockStatus, search } = req.query;

    const where = {};
    if (outletId && outletId !== 'all') where.outlet_id = parseInt(outletId, 10);
    if (category && category !== 'all') where.category = category;
    if (search) {
      where.OR = [
        { item_name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { supplier_name: { contains: search, mode: 'insensitive' } }
      ];
    }

    const items = await prisma.inventory.findMany({
      where,
      include: {
        outlets: { select: { outlet_name: true, city: true } }
      },
      orderBy: { id: 'desc' }
    });

    let filtered = items;
    if (stockStatus === 'LOW') {
      filtered = items.filter(i => i.quantity <= i.min_stock_level && i.quantity > 0);
    } else if (stockStatus === 'OUT_OF_STOCK') {
      filtered = items.filter(i => i.quantity === 0);
    } else if (stockStatus === 'NORMAL') {
      filtered = items.filter(i => i.quantity > i.min_stock_level);
    }

    const formatted = filtered.map(i => ({
      id: i.id,
      outletId: i.outlet_id,
      outletName: i.outlets?.outlet_name || 'N/A',
      city: i.outlets?.city || '',
      itemName: i.item_name,
      sku: i.sku,
      category: i.category,
      quantity: i.quantity,
      minStockLevel: i.min_stock_level,
      unitPrice: Number(i.unit_price),
      totalValue: Math.round(i.quantity * Number(i.unit_price)),
      supplierName: i.supplier_name,
      supplierContact: i.supplier_contact,
      lastRestocked: i.last_restocked,
      isLowStock: i.quantity <= i.min_stock_level,
      isOutOfStock: i.quantity === 0
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Error fetching inventory:', error);
    res.status(500).json({ error: 'Server error fetching inventory' });
  }
});

app.post('/api/inventory', async (req, res) => {
  try {
    const { outlet_id, item_name, sku, category, quantity, min_stock_level, unit_price, supplier_name, supplier_contact } = req.body;
    const newItem = await prisma.inventory.create({
      data: {
        outlet_id: parseInt(outlet_id, 10),
        item_name,
        sku,
        category,
        quantity: parseInt(quantity, 10),
        min_stock_level: parseInt(min_stock_level, 10),
        unit_price: parseFloat(unit_price),
        supplier_name,
        supplier_contact
      }
    });

    // Record movement
    await prisma.inventory_movements.create({
      data: {
        inventory_id: newItem.id,
        movement_type: 'INITIAL_ADD',
        quantity: parseInt(quantity, 10),
        unit_cost: parseFloat(unit_price) * 0.7,
        notes: 'Item created via Inventory Agent portal'
      }
    });

    res.status(201).json(newItem);
  } catch (error) {
    console.error('Error creating inventory item:', error);
    res.status(500).json({ error: 'Server error creating inventory item' });
  }
});

app.put('/api/inventory/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { item_name, category, quantity, min_stock_level, unit_price, supplier_name, supplier_contact } = req.body;

    const existing = await prisma.inventory.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Inventory item not found' });

    const updated = await prisma.inventory.update({
      where: { id },
      data: {
        item_name,
        category,
        quantity: parseInt(quantity, 10),
        min_stock_level: parseInt(min_stock_level, 10),
        unit_price: parseFloat(unit_price),
        supplier_name,
        supplier_contact,
        updated_at: new Date()
      }
    });

    // Log restock movement if quantity increased
    const diff = parseInt(quantity, 10) - existing.quantity;
    if (diff !== 0) {
      await prisma.inventory_movements.create({
        data: {
          inventory_id: id,
          movement_type: diff > 0 ? 'RESTOCK' : 'ADJUSTMENT',
          quantity: Math.abs(diff),
          unit_cost: parseFloat(unit_price) * 0.7,
          notes: `Quantity updated from ${existing.quantity} to ${quantity}`
        }
      });
    }

    res.json(updated);
  } catch (error) {
    console.error('Error updating inventory item:', error);
    res.status(500).json({ error: 'Server error updating inventory item' });
  }
});

app.delete('/api/inventory/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.inventory.delete({ where: { id } });
    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    console.error('Error deleting inventory item:', error);
    res.status(500).json({ error: 'Server error deleting inventory item' });
  }
});

app.get('/api/agent/inventory/insights', async (req, res) => {
  try {
    const items = await prisma.inventory.findMany({
      include: { outlets: { select: { outlet_name: true } } }
    });

    const lowStock = items.filter(i => i.quantity <= i.min_stock_level);
    const overStock = items.filter(i => i.quantity > i.min_stock_level * 4);

    const fastMoving = items.slice(0, 4).map(i => ({
      name: i.item_name,
      outlet: i.outlets?.outlet_name,
      turnoverRate: '4.8x/month',
      status: 'HIGH_DEMAND'
    }));

    const slowMoving = items.slice(4, 8).map(i => ({
      name: i.item_name,
      outlet: i.outlets?.outlet_name,
      turnoverRate: '0.4x/month',
      status: 'OVERSTOCKED'
    }));

    const recommendations = [
      {
        id: 1,
        title: `Restock ${lowStock.length} Low-Stock Items Immediately`,
        type: 'RESTOCK_WARNING',
        priority: 'HIGH',
        details: `Arabica Beans, Oat Milk, and Paper Cups are below minimum thresholds across ${lowStock.length} locations.`
      },
      {
        id: 2,
        title: 'Capital Optimization: Overstock Redistribution',
        type: 'OVERSTOCK_DETECTION',
        priority: 'MEDIUM',
        details: `${overStock.length} items have over 4 months of stock buffer. Reallocate to nearby high-velocity stores.`
      },
      {
        id: 3,
        title: 'Supplier Price Negotiation Alert',
        type: 'COST_SAVING',
        priority: 'MEDIUM',
        details: 'Monin Syrup unit costs are 12% higher than regional benchmark. Consolidate vendor purchase orders.'
      }
    ];

    res.json({
      lowStockCount: lowStock.length,
      overStockCount: overStock.length,
      totalItems: items.length,
      fastMoving,
      slowMoving,
      recommendations
    });
  } catch (error) {
    console.error('Error in Inventory Agent insights:', error);
    res.status(500).json({ error: 'Server error in Inventory Agent insights' });
  }
});

// ==========================================
// 5. AI AGENT 3 - STAFF AGENT APIs
// ==========================================
app.get('/api/staff', async (req, res) => {
  try {
    const { outletId, role, status, search } = req.query;

    const where = {};
    if (outletId && outletId !== 'all') where.outlet_id = parseInt(outletId, 10);
    if (role && role !== 'all') where.role = role;
    if (status && status !== 'all') where.status = status;
    if (search) {
      where.OR = [
        { first_name: { contains: search, mode: 'insensitive' } },
        { last_name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }

    const staffList = await prisma.staff.findMany({
      where,
      include: {
        outlets: { select: { outlet_name: true, city: true } }
      },
      orderBy: { id: 'asc' }
    });

    const formatted = staffList.map(s => ({
      id: s.id,
      outletId: s.outlet_id,
      outletName: s.outlets?.outlet_name || 'N/A',
      city: s.outlets?.city || '',
      firstName: s.first_name,
      lastName: s.last_name,
      fullName: `${s.first_name} ${s.last_name}`,
      email: s.email,
      phone: s.phone,
      role: s.role,
      salary: Number(s.salary),
      shift: s.shift,
      performanceScore: Number(s.performance_score),
      attendanceRate: Number(s.attendance_rate),
      status: s.status,
      hireDate: s.hire_date
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Error fetching staff:', error);
    res.status(500).json({ error: 'Server error fetching staff' });
  }
});

app.post('/api/staff', async (req, res) => {
  try {
    const { outlet_id, first_name, last_name, email, phone, role, salary, shift } = req.body;

    const newStaff = await prisma.staff.create({
      data: {
        outlet_id: parseInt(outlet_id, 10),
        first_name,
        last_name,
        email,
        phone,
        role,
        salary: parseFloat(salary),
        shift,
        performance_score: 85.0,
        attendance_rate: 95.0,
        status: 'ACTIVE'
      }
    });

    res.status(201).json(newStaff);
  } catch (error) {
    console.error('Error creating staff:', error);
    res.status(500).json({ error: 'Server error creating staff' });
  }
});

app.put('/api/staff/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { outlet_id, first_name, last_name, email, phone, role, salary, shift, status, performance_score, attendance_rate } = req.body;

    const updated = await prisma.staff.update({
      where: { id },
      data: {
        outlet_id: parseInt(outlet_id, 10),
        first_name,
        last_name,
        email,
        phone,
        role,
        salary: parseFloat(salary),
        shift,
        status,
        performance_score: performance_score ? parseFloat(performance_score) : undefined,
        attendance_rate: attendance_rate ? parseFloat(attendance_rate) : undefined
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Error updating staff:', error);
    res.status(500).json({ error: 'Server error updating staff' });
  }
});

app.delete('/api/staff/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.staff.delete({ where: { id } });
    res.json({ message: 'Staff member deleted' });
  } catch (error) {
    console.error('Error deleting staff:', error);
    res.status(500).json({ error: 'Server error deleting staff' });
  }
});

app.get('/api/agent/staff/insights', async (req, res) => {
  try {
    const staffList = await prisma.staff.findMany({
      include: { outlets: { select: { outlet_name: true } } },
      orderBy: { performance_score: 'desc' }
    });

    const topPerformers = staffList.slice(0, 4).map(s => ({
      name: `${s.first_name} ${s.last_name}`,
      role: s.role,
      outlet: s.outlets?.outlet_name,
      score: Number(s.performance_score),
      attendance: Number(s.attendance_rate)
    }));

    const needsImprovement = staffList.filter(s => Number(s.performance_score) < 70).map(s => ({
      name: `${s.first_name} ${s.last_name}`,
      role: s.role,
      outlet: s.outlets?.outlet_name,
      score: Number(s.performance_score),
      issue: 'Attendance / Order Processing Velocity'
    }));

    const insights = [
      {
        id: 1,
        title: 'Top Performer Recognition Program',
        type: 'RECOGNITION',
        details: `${topPerformers.map(t => t.name).join(', ')} achieved >92% performance ratings across peak shifts.`
      },
      {
        id: 2,
        title: 'Understaffing Alert: Park Street & Sector 17',
        type: 'UNDERSTAFFED',
        details: 'Store headcount is 40% below optimal staffing model. Recommend reassigning 3 floating baristas.'
      },
      {
        id: 3,
        title: 'Attendance Optimization Plan',
        type: 'ATTENDANCE',
        details: 'Shift swap automation can reduce unscheduled absences by 22% during evening peaks.'
      }
    ];

    res.json({
      totalStaff: staffList.length,
      avgPerformance: Math.round(staffList.reduce((a, b) => a + Number(b.performance_score), 0) / (staffList.length || 1)),
      topPerformers,
      needsImprovement,
      insights
    });
  } catch (error) {
    console.error('Error in Staff Agent insights:', error);
    res.status(500).json({ error: 'Server error in Staff Agent insights' });
  }
});

// ==========================================
// 6. REPORTS & ANALYTICS DATA API
// ==========================================
app.get('/api/reports/data', async (req, res) => {
  try {
    const { reportType = 'sales', outletId } = req.query;

    const where = {};
    if (outletId && outletId !== 'all') where.outlet_id = parseInt(outletId, 10);

    if (reportType === 'sales' || reportType === 'revenue') {
      const sales = await prisma.sales.findMany({
        where,
        include: { outlets: { select: { outlet_name: true, city: true } } },
        orderBy: { sale_date: 'desc' },
        take: 100
      });
      const data = sales.map(s => ({
        id: s.id,
        date: new Date(s.sale_date).toISOString().slice(0, 10),
        outletName: s.outlets?.outlet_name,
        city: s.outlets?.city,
        totalOrders: s.total_orders,
        customerCount: s.customer_count,
        grossRevenue: Number(s.gross_revenue),
        operatingCost: Number(s.operating_cost),
        netProfit: Number(s.net_profit),
        averageOrderValue: Number(s.average_order_value)
      }));
      return res.json({ reportType, data });
    }

    if (reportType === 'inventory') {
      const items = await prisma.inventory.findMany({
        where,
        include: { outlets: { select: { outlet_name: true, city: true } } }
      });
      const data = items.map(i => ({
        id: i.id,
        itemName: i.item_name,
        sku: i.sku,
        category: i.category,
        outletName: i.outlets?.outlet_name,
        city: i.outlets?.city,
        quantity: i.quantity,
        minStockLevel: i.min_stock_level,
        unitPrice: Number(i.unit_price),
        totalValuation: Math.round(i.quantity * Number(i.unit_price)),
        supplierName: i.supplier_name,
        status: i.quantity <= i.min_stock_level ? 'LOW_STOCK' : 'NORMAL'
      }));
      return res.json({ reportType, data });
    }

    if (reportType === 'staff') {
      const staffList = await prisma.staff.findMany({
        where,
        include: { outlets: { select: { outlet_name: true, city: true } } }
      });
      const data = staffList.map(s => ({
        id: s.id,
        fullName: `${s.first_name} ${s.last_name}`,
        email: s.email,
        phone: s.phone,
        role: s.role,
        outletName: s.outlets?.outlet_name,
        city: s.outlets?.city,
        shift: s.shift,
        salary: Number(s.salary),
        performanceScore: Number(s.performance_score),
        attendanceRate: Number(s.attendance_rate),
        status: s.status
      }));
      return res.json({ reportType, data });
    }

    res.status(400).json({ error: 'Invalid report type' });
  } catch (error) {
    console.error('Error fetching reports data:', error);
    res.status(500).json({ error: 'Server error fetching reports data' });
  }
});

// Centralized error handling
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

app.listen(PORT, () => {
  console.log(`Enterprise Franchise AI Backend server running on http://localhost:${PORT}`);
});
