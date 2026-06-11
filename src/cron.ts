import cron from "node-cron";
import prisma from "./prisma";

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
  });

  if (expiredProducts.length > 0) {
    await prisma.product.updateMany({
      where: {
        id: { in: expiredProducts.map((p) => p.id) },
      },
      data: { status: "OFF_SALE" },
    });
    console.log(`[Cron] 已自动下架 ${expiredProducts.length} 款过期产品`);
  }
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
      await tx.product.update({
        where: { id: lock.productId },
        data: { lockCount: { decrement: lock.quantity } },
      });

      await tx.order.updateMany({
        where: { id: lock.orderId, status: "PENDING_PAYMENT" },
        data: { status: "CANCELLED" },
      });

      const product = await tx.product.findUnique({
        where: { id: lock.productId },
      });
      if (product && product.status === "SOLD_OUT") {
        const available =
          product.totalStock -
          product.soldCount -
          product.lockCount +
          lock.quantity;
        if (available > 0 && product.saleEndDate && product.saleEndDate > now) {
          await tx.product.update({
            where: { id: lock.productId },
            data: { status: "ON_SALE" },
          });
        }
      }
    }

    await tx.stockLock.deleteMany({
      where: { id: { in: expiredLocks.map((l) => l.id) } },
    });
  });

  console.log(`[Cron] 已释放 ${expiredLocks.length} 条超时库存锁定`);
}
