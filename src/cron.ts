import cron from "node-cron";
import prisma from "./prisma";
import { cancelPendingOrdersForProduct } from "./services/orderService";
import { releaseLock } from "./services/inventoryService";

export function startCronJobs() {
  cron.schedule("* * * * *", async () => {
    try {
      await handleExpiredProducts();
    } catch (e) {
      console.error("[Cron] 处理过期产品失败:", e);
    }
  });

  cron.schedule("*/5 * * * *", async () => {
    try {
      await releaseExpiredStockLocks();
    } catch (e) {
      console.error("[Cron] 释放超时库存锁定失败:", e);
    }
  });

  console.log("[Cron] 定时任务已启动");
}

async function handleExpiredProducts() {
  const now = new Date();
  const expiredProducts = await prisma.product.findMany({
    where: {
      status: "ON_SALE",
      saleEndDate: {
        not: null,
        lt: now,
      },
    },
    select: { id: true, name: true },
  });

  if (expiredProducts.length === 0) return;

  let totalCancelledOrders = 0;
  for (const product of expiredProducts) {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const cancelledCount = await cancelPendingOrdersForProduct(
          tx,
          product.id,
        );

        await tx.product.update({
          where: { id: product.id },
          data: { status: "OFF_SALE" },
        });

        return cancelledCount;
      });
      totalCancelledOrders += result;
    } catch (e) {
      console.error(
        `[Cron] 处理过期产品 ${product.name} (${product.id}) 失败:`,
        e,
      );
    }
  }

  console.log(
    `[Cron] 已自动下架 ${expiredProducts.length} 款过期产品，取消 ${totalCancelledOrders} 笔待支付订单`,
  );
}

async function releaseExpiredStockLocks() {
  const now = new Date();
  const expiredLocks = await prisma.stockLock.findMany({
    where: {
      expiresAt: { lt: now },
    },
  });

  if (expiredLocks.length === 0) return;

  await prisma.$transaction(async (tx) => {
    for (const lock of expiredLocks) {
      await releaseLock(tx, lock.productId, lock.quantity);

      await tx.order.updateMany({
        where: { id: lock.orderId, status: "PENDING_PAYMENT" },
        data: { status: "CANCELLED" },
      });
    }

    await tx.stockLock.deleteMany({
      where: { id: { in: expiredLocks.map((l) => l.id) } },
    });
  });

  console.log(`[Cron] 已释放 ${expiredLocks.length} 条超时库存锁定`);
}
