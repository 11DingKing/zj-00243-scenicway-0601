import { Router, Request, Response } from "express";
import prisma from "../prisma";
import { success, fail } from "../utils/response";
import { generateOrderNo, generateTicketCode } from "../utils/generator";
import dayjs from "dayjs";

const router = Router();

const LOCK_DURATION_MINUTES = 30;

router.get("/", async (req: Request, res: Response) => {
  try {
    const {
      productId,
      status,
      passengerPhone,
      startDate,
      endDate,
      page = "1",
      pageSize = "10",
    } = req.query;

    const where: any = {};
    if (productId) where.productId = productId;
    if (status) where.status = status;
    if (passengerPhone) where.passengerPhone = passengerPhone;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    const total = await prisma.order.count({ where });
    const list = await prisma.order.findMany({
      where,
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { createdAt: "desc" },
      include: {
        tickets: true,
        product: { select: { id: true, name: true, code: true, type: true } },
      },
    });

    success(res, {
      list,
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
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        tickets: true,
        product: {
          include: {
            route: { select: { id: true, name: true, code: true } },
            scenicItems: { include: { scenicSpot: true } },
          },
        },
      },
    });
    if (!order) return fail(res, "订单不存在", 404);
    success(res, order);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/", async (req: Request, res: Response) => {
  try {
    const {
      productId,
      quantity = 1,
      passengerName,
      passengerPhone,
      passengerIdCard,
      travelDate,
    } = req.body;

    if (!productId || !passengerName || !passengerPhone) {
      return fail(res, "缺少必填参数");
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        scenicItems: { include: { scenicSpot: true } },
      },
    });
    if (!product) return fail(res, "产品不存在");

    if (product.status !== "ON_SALE") {
      return fail(res, "产品未上架，无法购买");
    }

    const now = new Date();
    if (product.saleStartDate && product.saleStartDate > now) {
      return fail(res, "售卖尚未开始");
    }
    if (product.saleEndDate && product.saleEndDate < now) {
      return fail(res, "售卖已结束");
    }

    const qty = Number(quantity);
    if (qty <= 0) return fail(res, "购买数量不正确");

    const availableStock =
      product.totalStock - product.soldCount - product.lockCount;
    if (availableStock < qty) {
      return fail(res, "库存不足");
    }

    const orderNo = generateOrderNo();
    const totalAmount = product.price * qty;

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id: productId },
        data: { lockCount: { increment: qty } },
      });

      const newAvailable =
        updated.totalStock - updated.soldCount - updated.lockCount;
      if (newAvailable < 0) {
        throw new Error("库存不足");
      }

      const order = await tx.order.create({
        data: {
          orderNo,
          productId,
          productName: product.name,
          productType: product.type,
          quantity: qty,
          unitPrice: product.price,
          totalAmount,
          status: "PENDING_PAYMENT",
          passengerName,
          passengerPhone,
          passengerIdCard,
          travelDate: travelDate ? new Date(travelDate) : null,
        },
      });

      await tx.stockLock.create({
        data: {
          productId,
          orderId: order.id,
          quantity: qty,
          expiresAt: dayjs().add(LOCK_DURATION_MINUTES, "minute").toDate(),
        },
      });

      if (updated.totalStock - updated.soldCount - updated.lockCount <= 0) {
        await tx.product.update({
          where: { id: productId },
          data: { status: "SOLD_OUT" },
        });
      }

      return order;
    });

    success(res, result);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/:id/pay", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        product: {
          include: {
            scenicItems: { include: { scenicSpot: true } },
          },
        },
      },
    });
    if (!order) return fail(res, "订单不存在");
    if (order.status !== "PENDING_PAYMENT")
      return fail(res, "订单状态不允许支付");

    const stockLock = await prisma.stockLock.findFirst({
      where: { orderId: order.id },
    });
    if (stockLock && stockLock.expiresAt < new Date()) {
      return fail(res, "订单已超时，请重新下单");
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
        },
      });

      await tx.product.update({
        where: { id: order.productId },
        data: {
          soldCount: { increment: order.quantity },
          lockCount: { decrement: order.quantity },
        },
      });

      if (stockLock) {
        await tx.stockLock.delete({ where: { id: stockLock.id } });
      }

      const ticketsData: any[] = [];
      for (const item of order.product.scenicItems) {
        for (let i = 0; i < item.quantity * order.quantity; i++) {
          ticketsData.push({
            orderId: order.id,
            scenicSpotId: item.scenicSpotId,
            scenicSpotName: item.scenicSpot.name,
            ticketCode: generateTicketCode(),
            status: "UNUSED",
          });
        }
      }

      if (ticketsData.length > 0) {
        await tx.orderTicket.createMany({ data: ticketsData });
      }

      await tx.order.update({
        where: { id: order.id },
        data: { status: "ISSUED", issuedAt: new Date() },
      });

      return tx.order.findUnique({
        where: { id: order.id },
        include: { tickets: true },
      });
    });

    success(res, result);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/:id/cancel", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) return fail(res, "订单不存在");
    if (order.status !== "PENDING_PAYMENT")
      return fail(res, "订单状态不允许取消");

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED" },
      });

      await tx.product.update({
        where: { id: order.productId },
        data: { lockCount: { decrement: order.quantity } },
      });

      const lock = await tx.stockLock.findFirst({
        where: { orderId: order.id },
      });
      if (lock) {
        await tx.stockLock.delete({ where: { id: lock.id } });
      }

      const product = await tx.product.findUnique({
        where: { id: order.productId },
      });
      if (product && product.status === "SOLD_OUT") {
        const available =
          product.totalStock -
          product.soldCount -
          product.lockCount +
          order.quantity;
        if (
          available > 0 &&
          product.saleEndDate &&
          product.saleEndDate > new Date()
        ) {
          await tx.product.update({
            where: { id: order.productId },
            data: { status: "ON_SALE" },
          });
        }
      }
    });

    success(res, null);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/tickets/:ticketId/use", async (req: Request, res: Response) => {
  try {
    const ticketId = req.params.ticketId as string;
    const ticket = await prisma.orderTicket.findUnique({
      where: { id: ticketId },
      include: { order: true },
    });
    if (!ticket) return fail(res, "票券不存在");
    if (ticket.status !== "UNUSED") return fail(res, "票券已使用或已退票");

    const result = await prisma.$transaction(async (tx) => {
      const usedTicket = await tx.orderTicket.update({
        where: { id: ticket.id },
        data: { status: "USED", usedAt: new Date() },
      });

      const remainingTickets = await tx.orderTicket.count({
        where: { orderId: ticket.orderId, status: "UNUSED" },
      });

      if (remainingTickets === 0) {
        const currentOrder = await tx.order.findUnique({
          where: { id: ticket.orderId },
        });
        const newStatus =
          currentOrder?.status === "PARTIAL_REFUNDED"
            ? "PARTIAL_REFUNDED"
            : "USED";
        await tx.order.update({
          where: { id: ticket.orderId },
          data: { status: newStatus, usedAt: new Date() },
        });
      }

      return usedTicket;
    });

    success(res, result);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/:id/refund", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const order = await prisma.order.findUnique({
      where: { id },
      include: { tickets: true, product: true },
    });
    if (!order) return fail(res, "订单不存在");

    if (!["PAID", "ISSUED"].includes(order.status)) {
      return fail(res, "订单状态不允许退票");
    }

    const usedTickets = order.tickets.filter((t: any) => t.status === "USED");
    const unusedTickets = order.tickets.filter(
      (t: any) => t.status === "UNUSED",
    );
    const hasUsed = usedTickets.length > 0;

    let refundAmount = 0;
    let refundType = "full";

    if (order.product.refundRuleType === "NO_REFUND") {
      return fail(res, "该产品不支持退票");
    }

    if (hasUsed) {
      if (order.product.refundRuleType === "FULL_REFUND") {
        if (order.tickets.length > 1) {
          refundType = "partial";
          const perTicketPrice = order.totalAmount / order.tickets.length;
          refundAmount = perTicketPrice * unusedTickets.length;
        } else {
          return fail(res, "已核销产品不可全额退票");
        }
      } else if (order.product.refundRuleType === "PARTIAL_REFUND") {
        refundType = "partial";
        const perTicketPrice = order.totalAmount / order.tickets.length;
        refundAmount = perTicketPrice * unusedTickets.length * 0.8;
      }
    } else {
      refundAmount = order.totalAmount;
      refundType = "full";
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: hasUsed ? "PARTIAL_REFUNDED" : "REFUNDED",
          refundedAt: new Date(),
          refundAmount,
        },
      });

      if (unusedTickets.length > 0) {
        await tx.orderTicket.updateMany({
          where: { id: { in: unusedTickets.map((t: any) => t.id) } },
          data: { status: "REFUNDED" },
        });
      }

      // 仅全额退款（无已核销票）才把整单份额退回库存；
      // 部分退款时该份已被消费，不能重新计入可售
      if (!hasUsed) {
        await tx.product.update({
          where: { id: order.productId },
          data: { soldCount: { decrement: order.quantity } },
        });
      }

      const product = await tx.product.findUnique({
        where: { id: order.productId },
      });
      if (product && product.status === "SOLD_OUT") {
        const available =
          product.totalStock - product.soldCount - product.lockCount;
        if (
          available > 0 &&
          product.saleEndDate &&
          product.saleEndDate > new Date()
        ) {
          await tx.product.update({
            where: { id: order.productId },
            data: { status: "ON_SALE" },
          });
        }
      }

      return tx.order.findUnique({
        where: { id: order.id },
        include: { tickets: true },
      });
    });

    success(res, {
      order: result,
      refundType,
      refundAmount,
      message: hasUsed ? "联游票已部分核销，按未使用数量退票" : "全额退票成功",
    });
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/by-order-no/:orderNo", async (req: Request, res: Response) => {
  try {
    const orderNo = req.params.orderNo as string;
    const order = await prisma.order.findUnique({
      where: { orderNo },
      include: { tickets: true, product: true },
    });
    if (!order) return fail(res, "订单不存在", 404);
    success(res, order);
  } catch (e: any) {
    fail(res, e.message);
  }
});

export default router;
