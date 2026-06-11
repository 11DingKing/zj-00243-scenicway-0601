import prisma from "../prisma";

export function computeAvailable(product: {
  totalStock: number;
  soldCount: number;
  lockCount: number;
}): number {
  return product.totalStock - product.soldCount - product.lockCount;
}

export async function lockStock(
  tx: any,
  productId: string,
  quantity: number,
): Promise<{ available: number }> {
  const updated = await tx.product.update({
    where: { id: productId },
    data: { lockCount: { increment: quantity } },
  });
  const available = computeAvailable(updated);
  if (available < 0) {
    throw new Error("库存不足");
  }
  await syncProductStatus(tx, productId, updated);
  return { available };
}

export async function confirmStock(
  tx: any,
  productId: string,
  quantity: number,
): Promise<void> {
  const updated = await tx.product.update({
    where: { id: productId },
    data: {
      soldCount: { increment: quantity },
      lockCount: { decrement: quantity },
    },
  });
  await syncProductStatus(tx, productId, updated);
}

export async function releaseLock(
  tx: any,
  productId: string,
  quantity: number,
): Promise<void> {
  const updated = await tx.product.update({
    where: { id: productId },
    data: { lockCount: { decrement: quantity } },
  });
  await syncProductStatus(tx, productId, updated);
}

export async function releaseSold(
  tx: any,
  productId: string,
  quantity: number,
): Promise<void> {
  const updated = await tx.product.update({
    where: { id: productId },
    data: { soldCount: { decrement: quantity } },
  });
  await syncProductStatus(tx, productId, updated);
}

export async function rebookStock(
  tx: any,
  fromProductId: string,
  toProductId: string,
  quantity: number,
): Promise<void> {
  const updatedFrom = await tx.product.update({
    where: { id: fromProductId },
    data: { soldCount: { decrement: quantity } },
  });
  await syncProductStatus(tx, fromProductId, updatedFrom);

  const updatedTo = await tx.product.update({
    where: { id: toProductId },
    data: { soldCount: { increment: quantity } },
  });
  await syncProductStatus(tx, toProductId, updatedTo);
}

async function syncProductStatus(
  tx: any,
  productId: string,
  updatedProduct: { status: string; totalStock: number; soldCount: number; lockCount: number; saleEndDate?: Date | null },
): Promise<void> {
  const available = computeAvailable(updatedProduct);

  if (available <= 0 && updatedProduct.status === "ON_SALE") {
    await tx.product.update({
      where: { id: productId },
      data: { status: "SOLD_OUT" },
    });
    return;
  }

  if (available > 0 && updatedProduct.status === "SOLD_OUT") {
    const saleEndDate = updatedProduct.saleEndDate;
    if (saleEndDate && saleEndDate > new Date()) {
      await tx.product.update({
        where: { id: productId },
        data: { status: "ON_SALE" },
      });
    }
  }
}
