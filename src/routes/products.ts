import { Router, Request, Response } from "express";
import prisma from "../prisma";
import { success, fail } from "../utils/response";
import { cancelPendingOrdersForProduct } from "../services/orderService";
import dayjs from "dayjs";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const {
      routeId,
      type,
      status,
      keyword,
      page = "1",
      pageSize = "10",
    } = req.query;
    const where: any = {};
    if (routeId) where.routeId = routeId;
    if (type) where.type = type;
    if (status) where.status = status;
    if (keyword) {
      where.OR = [
        { name: { contains: keyword as string } },
        { code: { contains: keyword as string } },
      ];
    }

    const total = await prisma.product.count({ where });
    const list = await prisma.product.findMany({
      where,
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { createdAt: "desc" },
      include: {
        route: { select: { id: true, name: true, code: true } },
        _count: { select: { orders: true } },
      },
    });

    const listWithStock = list.map((p) => ({
      ...p,
      availableStock: p.totalStock - p.soldCount - p.lockCount,
    }));

    success(res, {
      list: listWithStock,
      total,
      page: Number(page),
      pageSize: Number(pageSize),
    });
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        route: true,
        scenicItems: { include: { scenicSpot: true } },
        serviceItems: { include: { carriageService: true } },
        souvenirItems: { include: { souvenir: true } },
      },
    });
    if (!product) return fail(res, "产品不存在", 404);

    const result = {
      ...product,
      availableStock:
        product.totalStock - product.soldCount - product.lockCount,
    };
    success(res, result);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/", async (req: Request, res: Response) => {
  try {
    const {
      routeId,
      name,
      code,
      type,
      groupCode,
      description,
      price,
      originalPrice,
      totalStock,
      saleStartDate,
      saleEndDate,
      travelDate,
      maxRebookCount,
      refundRuleType,
      refundRuleDesc,
      coverImage,
      features,
      scenicItems = [],
      serviceItems = [],
      souvenirItems = [],
    } = req.body;

    if (!routeId || !name || !code || !type || !price || !totalStock) {
      return fail(res, "缺少必填参数");
    }

    const existing = await prisma.product.findUnique({ where: { code } });
    if (existing) return fail(res, "产品编码已存在");

    const route = await prisma.route.findUnique({ where: { id: routeId } });
    if (!route) return fail(res, "所属专线不存在");

    const product = await prisma.product.create({
      data: {
        routeId,
        name,
        code,
        type,
        groupCode: groupCode || null,
        description,
        price: Number(price),
        originalPrice: Number(originalPrice || price),
        totalStock: Number(totalStock),
        saleStartDate: saleStartDate ? new Date(saleStartDate) : null,
        saleEndDate: saleEndDate ? new Date(saleEndDate) : null,
        travelDate: travelDate ? new Date(travelDate) : null,
        maxRebookCount:
          maxRebookCount !== undefined ? Number(maxRebookCount) : 2,
        refundRuleType: refundRuleType || "FULL_REFUND",
        refundRuleDesc,
        coverImage,
        features,
        scenicItems: {
          create: scenicItems.map((item: any) => ({
            scenicSpotId: item.scenicSpotId,
            quantity: Number(item.quantity || 1),
          })),
        },
        serviceItems: {
          create: serviceItems.map((item: any) => ({
            carriageServiceId: item.carriageServiceId,
            quantity: Number(item.quantity || 1),
          })),
        },
        souvenirItems: {
          create: souvenirItems.map((item: any) => ({
            souvenirId: item.souvenirId,
            quantity: Number(item.quantity || 1),
          })),
        },
      },
      include: {
        scenicItems: { include: { scenicSpot: true } },
        serviceItems: { include: { carriageService: true } },
        souvenirItems: { include: { souvenir: true } },
      },
    });

    success(res, product);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.put("/:id", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const {
      name,
      description,
      groupCode,
      price,
      originalPrice,
      totalStock,
      saleStartDate,
      saleEndDate,
      travelDate,
      maxRebookCount,
      refundRuleType,
      refundRuleDesc,
      coverImage,
      features,
      status,
    } = req.body;

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return fail(res, "产品不存在");

    const updated = await prisma.product.update({
      where: { id },
      data: {
        name,
        description,
        groupCode: groupCode !== undefined ? groupCode : undefined,
        price: price ? Number(price) : undefined,
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
        totalStock: totalStock ? Number(totalStock) : undefined,
        saleStartDate: saleStartDate ? new Date(saleStartDate) : undefined,
        saleEndDate: saleEndDate ? new Date(saleEndDate) : undefined,
        travelDate: travelDate ? new Date(travelDate) : undefined,
        maxRebookCount:
          maxRebookCount !== undefined ? Number(maxRebookCount) : undefined,
        refundRuleType,
        refundRuleDesc,
        coverImage,
        features,
        status,
      },
    });

    success(res, updated);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/:id/on-sale", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return fail(res, "产品不存在");
    if (product.status === "ON_SALE") return fail(res, "产品已上架");

    const now = new Date();
    if (product.saleEndDate && product.saleEndDate < now) {
      return fail(res, "售卖周期已结束，无法上架");
    }
    if (product.totalStock <= product.soldCount) {
      return fail(res, "库存不足，无法上架");
    }

    const updated = await prisma.product.update({
      where: { id },
      data: { status: "ON_SALE" },
    });
    success(res, updated);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/:id/off-sale", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return fail(res, "产品不存在");
    if (product.status === "OFF_SALE") return fail(res, "产品已下架");

    const result = await prisma.$transaction(async (tx) => {
      const cancelledCount = await cancelPendingOrdersForProduct(tx, id);

      const updated = await tx.product.update({
        where: { id },
        data: { status: "OFF_SALE" },
      });

      return { updated, cancelledCount };
    });

    success(res, {
      ...result.updated,
      cancelledPendingOrders: result.cancelledCount,
    });
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/:id/stock", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        totalStock: true,
        soldCount: true,
        lockCount: true,
        status: true,
      },
    });
    if (!product) return fail(res, "产品不存在");

    const availableStock =
      product.totalStock - product.soldCount - product.lockCount;
    success(res, {
      ...product,
      availableStock,
      isOnSale: product.status === "ON_SALE" && availableStock > 0,
    });
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const product = await prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { orders: true } } },
    });
    if (!product) return fail(res, "产品不存在");
    if (product._count.orders > 0) {
      return fail(res, "产品已有订单，无法删除");
    }

    await prisma.product.delete({ where: { id } });
    success(res, null);
  } catch (e: any) {
    fail(res, e.message);
  }
});

export default router;
