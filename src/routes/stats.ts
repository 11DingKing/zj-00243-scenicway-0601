import { Router, Request, Response } from "express";
import prisma from "../prisma";
import { success, fail } from "../utils/response";

const router = Router();

router.get("/overview", async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    const where: any = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    const [
      totalOrders,
      totalRevenue,
      paidOrders,
      refundedOrders,
      totalProducts,
      onSaleProducts,
      totalRebookRecords,
    ] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.aggregate({
        where: { ...where, status: { in: ["PAID", "ISSUED", "USED"] } },
        _sum: { totalAmount: true },
      }),
      prisma.order.count({
        where: { ...where, status: { in: ["PAID", "ISSUED", "USED"] } },
      }),
      prisma.order.count({
        where: { ...where, status: { in: ["REFUNDED", "PARTIAL_REFUNDED"] } },
      }),
      prisma.product.count(),
      prisma.product.count({ where: { status: "ON_SALE" } }),
      prisma.rebookRecord.count({
        where: where.createdAt ? { createdAt: where.createdAt } : undefined,
      }),
    ]);

    const refundRate = paidOrders > 0 ? (refundedOrders / paidOrders) * 100 : 0;
    const rebookRate =
      paidOrders > 0 ? (totalRebookRecords / paidOrders) * 100 : 0;

    success(res, {
      totalOrders,
      paidOrders,
      refundedOrders,
      refundRate: Number(refundRate.toFixed(2)),
      totalRebookRecords,
      rebookRate: Number(rebookRate.toFixed(2)),
      totalRevenue: totalRevenue._sum.totalAmount || 0,
      totalProducts,
      onSaleProducts,
    });
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/products", async (req: Request, res: Response) => {
  try {
    const {
      routeId,
      type,
      sortBy = "soldCount",
      sortOrder = "desc",
      limit = "10",
    } = req.query;

    const where: any = {};
    if (routeId) where.routeId = routeId;
    if (type) where.type = type;

    const products = await prisma.product.findMany({
      where,
      include: {
        route: { select: { id: true, name: true, code: true } },
        _count: { select: { orders: true } },
      },
    });

    const productIds = products.map((p) => p.id);

    const orders = await prisma.order.findMany({
      where: { productId: { in: productIds } },
      include: { tickets: true },
    });

    const rebookRecords = await prisma.rebookRecord.findMany({
      where: {
        OR: [
          { fromProductId: { in: productIds } },
          { toProductId: { in: productIds } },
        ],
      },
    });

    const statsMap = new Map();

    for (const product of products) {
      const productOrders = orders.filter((o) => o.productId === product.id);
      const paidOrders = productOrders.filter((o) =>
        ["PAID", "ISSUED", "USED", "REFUNDED", "PARTIAL_REFUNDED"].includes(
          o.status,
        ),
      );
      const refundedOrders = productOrders.filter(
        (o) => o.status === "REFUNDED" || o.status === "PARTIAL_REFUNDED",
      );
      const usedOrders = productOrders.filter((o) => o.status === "USED");

      const allTickets = productOrders.flatMap((o) => o.tickets);
      const usedTickets = allTickets.filter((t) => t.status === "USED");
      const rebookedTickets = allTickets.filter((t) => t.rebookCount > 0);
      const totalTickets = allTickets.filter(
        (t) => t.status !== "REFUNDED",
      ).length;

      const salesAmount = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      const refundAmount = refundedOrders.reduce(
        (sum, o) => sum + (o.refundAmount || 0),
        0,
      );

      const rebookedOut = rebookRecords.filter(
        (r) => r.fromProductId === product.id,
      ).length;
      const rebookedIn = rebookRecords.filter(
        (r) => r.toProductId === product.id,
      ).length;

      const salesRate =
        product.totalStock > 0
          ? (product.soldCount / product.totalStock) * 100
          : 0;
      const refundRate =
        paidOrders.length > 0
          ? (refundedOrders.length / paidOrders.length) * 100
          : 0;
      const useRate =
        totalTickets > 0 ? (usedTickets.length / totalTickets) * 100 : 0;
      const rebookRate =
        totalTickets > 0 ? (rebookedTickets.length / totalTickets) * 100 : 0;

      statsMap.set(product.id, {
        productId: product.id,
        productName: product.name,
        productCode: product.code,
        productType: product.type,
        routeName: product.route.name,
        totalStock: product.totalStock,
        soldCount: product.soldCount,
        salesRate: Number(salesRate.toFixed(2)),
        paidOrders: paidOrders.length,
        refundedOrders: refundedOrders.length,
        refundRate: Number(refundRate.toFixed(2)),
        rebookedTickets: rebookedTickets.length,
        rebookedOut,
        rebookedIn,
        rebookRate: Number(rebookRate.toFixed(2)),
        salesAmount: Number(salesAmount.toFixed(2)),
        refundAmount: Number(refundAmount.toFixed(2)),
        totalTickets,
        usedTickets: usedTickets.length,
        useRate: Number(useRate.toFixed(2)),
      });
    }

    let statsList = Array.from(statsMap.values());

    statsList.sort((a: any, b: any) => {
      const aVal = a[sortBy as string] || 0;
      const bVal = b[sortBy as string] || 0;
      return sortOrder === "desc" ? bVal - aVal : aVal - bVal;
    });

    statsList = statsList.slice(0, Number(limit));

    success(res, statsList);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/products/best-seller", async (req: Request, res: Response) => {
  try {
    const { routeId, limit = "5" } = req.query;
    const where: any = {};
    if (routeId) where.routeId = routeId;

    const products = await prisma.product.findMany({
      where,
      orderBy: { soldCount: "desc" },
      take: Number(limit),
      include: {
        route: { select: { id: true, name: true } },
      },
    });

    const result = products.map((p) => ({
      id: p.id,
      name: p.name,
      code: p.code,
      type: p.type,
      price: p.price,
      soldCount: p.soldCount,
      totalStock: p.totalStock,
      salesRate:
        p.totalStock > 0
          ? Number(((p.soldCount / p.totalStock) * 100).toFixed(2))
          : 0,
      routeName: p.route.name,
    }));

    success(res, result);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/products/poor-seller", async (req: Request, res: Response) => {
  try {
    const { routeId, limit = "5" } = req.query;
    const where: any = { status: { in: ["ON_SALE", "OFF_SALE"] } };
    if (routeId) where.routeId = routeId;

    const products = await prisma.product.findMany({
      where,
      orderBy: { soldCount: "asc" },
      take: Number(limit),
      include: {
        route: { select: { id: true, name: true } },
      },
    });

    const result = products.map((p) => ({
      id: p.id,
      name: p.name,
      code: p.code,
      type: p.type,
      price: p.price,
      soldCount: p.soldCount,
      totalStock: p.totalStock,
      salesRate:
        p.totalStock > 0
          ? Number(((p.soldCount / p.totalStock) * 100).toFixed(2))
          : 0,
      routeName: p.route.name,
      status: p.status,
    }));

    success(res, result);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/routes", async (req: Request, res: Response) => {
  try {
    const routes = await prisma.route.findMany({
      include: {
        products: true,
        _count: { select: { products: true } },
      },
    });

    const routeIds = routes.map((r) => r.id);
    const orders = await prisma.order.findMany({
      where: { product: { routeId: { in: routeIds } } },
      include: { tickets: true, product: true },
    });

    const routeProductIds = new Map<string, string[]>();
    for (const route of routes) {
      routeProductIds.set(
        route.id,
        route.products.map((p) => p.id),
      );
    }

    const allRouteProductIds = Array.from(routeProductIds.values()).flat();
    const rebookRecords = await prisma.rebookRecord.findMany({
      where: {
        OR: [
          { fromProductId: { in: allRouteProductIds } },
          { toProductId: { in: allRouteProductIds } },
        ],
      },
    });

    const result = routes.map((route) => {
      const routeProducts = route.products;
      const rpIds = routeProductIds.get(route.id) || [];
      const routeOrders = orders.filter((o) =>
        routeProducts.some((p) => p.id === o.productId),
      );
      const paidOrders = routeOrders.filter((o) =>
        ["PAID", "ISSUED", "USED", "REFUNDED", "PARTIAL_REFUNDED"].includes(
          o.status,
        ),
      );
      const refundedOrders = routeOrders.filter(
        (o) => o.status === "REFUNDED" || o.status === "PARTIAL_REFUNDED",
      );

      const totalSold = routeProducts.reduce((sum, p) => sum + p.soldCount, 0);
      const totalStock = routeProducts.reduce(
        (sum, p) => sum + p.totalStock,
        0,
      );
      const totalRevenue = paidOrders.reduce(
        (sum, o) => sum + o.totalAmount,
        0,
      );
      const totalRefund = refundedOrders.reduce(
        (sum, o) => sum + (o.refundAmount || 0),
        0,
      );

      const allTickets = routeOrders.flatMap((o) => o.tickets);
      const usedTickets = allTickets.filter((t) => t.status === "USED");
      const rebookedTickets = allTickets.filter((t) => t.rebookCount > 0);
      const validTickets = allTickets.filter(
        (t) => t.status !== "REFUNDED",
      ).length;

      const routeRebooked = rebookRecords.filter(
        (r) => rpIds.includes(r.fromProductId) || rpIds.includes(r.toProductId),
      ).length;

      return {
        routeId: route.id,
        routeName: route.name,
        routeCode: route.code,
        productCount: route._count.products,
        totalStock,
        totalSold,
        salesRate:
          totalStock > 0
            ? Number(((totalSold / totalStock) * 100).toFixed(2))
            : 0,
        paidOrders: paidOrders.length,
        refundedOrders: refundedOrders.length,
        refundRate:
          paidOrders.length > 0
            ? Number(
                ((refundedOrders.length / paidOrders.length) * 100).toFixed(2),
              )
            : 0,
        rebookedCount: routeRebooked,
        rebookedTickets: rebookedTickets.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalRefund: Number(totalRefund.toFixed(2)),
        useRate:
          validTickets > 0
            ? Number(((usedTickets.length / validTickets) * 100).toFixed(2))
            : 0,
      };
    });

    result.sort((a, b) => b.totalSold - a.totalSold);

    success(res, result);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/sales-trend", async (req: Request, res: Response) => {
  try {
    const { days = "7", productId, routeId } = req.query;
    const dayCount = Number(days);

    const dates = [];
    for (let i = dayCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split("T")[0]);
    }

    const where: any = {
      status: {
        in: ["PAID", "ISSUED", "USED", "REFUNDED", "PARTIAL_REFUNDED"],
      },
    };
    if (productId) where.productId = productId;
    if (routeId) where.product = { routeId };

    const startDate = new Date(dates[0]);
    const endDate = new Date(dates[dates.length - 1]);
    endDate.setHours(23, 59, 59, 999);
    where.createdAt = { gte: startDate, lte: endDate };

    const [orders, rebookRecords] = await Promise.all([
      prisma.order.findMany({
        where,
        include: { product: true },
      }),
      prisma.rebookRecord.findMany({
        where: where.createdAt ? { createdAt: where.createdAt } : undefined,
      }),
    ]);

    const dailyStats = dates.map((date) => {
      const dayOrders = orders.filter(
        (o) => o.createdAt.toISOString().split("T")[0] === date,
      );
      const orderCount = dayOrders.length;
      const revenue = dayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      const refundCount = dayOrders.filter(
        (o) => o.status === "REFUNDED" || o.status === "PARTIAL_REFUNDED",
      ).length;
      const rebookCount = rebookRecords.filter(
        (r) => r.createdAt.toISOString().split("T")[0] === date,
      ).length;

      return {
        date,
        orderCount,
        revenue: Number(revenue.toFixed(2)),
        refundCount,
        rebookCount,
      };
    });

    success(res, dailyStats);
  } catch (e: any) {
    fail(res, e.message);
  }
});

export default router;
