import prisma from "../prisma";

export async function cancelPendingOrdersForProduct(
  tx: any,
  productId: string,
): Promise<number> {
  const pendingOrders = await tx.order.findMany({
    where: {
      productId,
      status: "PENDING_PAYMENT",
    },
    select: { id: true, quantity: true },
  });

  if (pendingOrders.length === 0) return 0;

  const orderIds = pendingOrders.map((o: { id: string; quantity: number }) => o.id);

  await tx.order.updateMany({
    where: { id: { in: orderIds } },
    data: { status: "CANCELLED" },
  });

  const totalQuantity = pendingOrders.reduce(
    (sum: number, o: { id: string; quantity: number }) => sum + o.quantity,
    0,
  );

  await tx.product.update({
    where: { id: productId },
    data: { lockCount: { decrement: totalQuantity } },
  });

  await tx.stockLock.deleteMany({
    where: { orderId: { in: orderIds } },
  });

  return pendingOrders.length;
}

export function checkProductPayable(product: any): {
  valid: boolean;
  reason?: string;
} {
  if (!product) {
    return { valid: false, reason: "产品不存在" };
  }

  if (product.status !== "ON_SALE") {
    return { valid: false, reason: "产品已下架，无法支付" };
  }

  const now = new Date();
  if (product.saleStartDate && product.saleStartDate > now) {
    return { valid: false, reason: "售卖尚未开始，无法支付" };
  }
  if (product.saleEndDate && product.saleEndDate < now) {
    return { valid: false, reason: "售卖已结束，无法支付" };
  }

  return { valid: true };
}
