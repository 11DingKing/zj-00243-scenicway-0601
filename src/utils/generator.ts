import dayjs from "dayjs";

let orderSeq = 0;
let ticketSeq = 0;

export function generateOrderNo(): string {
  const dateStr = dayjs().format("YYYYMMDDHHmmss");
  orderSeq = (orderSeq + 1) % 10000;
  const seqStr = String(orderSeq).padStart(4, "0");
  return `TR${dateStr}${seqStr}`;
}

export function generateTicketCode(): string {
  const dateStr = dayjs().format("YYYYMMDDHHmmss");
  ticketSeq = (ticketSeq + 1) % 100000;
  const seqStr = String(ticketSeq).padStart(5, "0");
  return `TK${dateStr}${seqStr}`;
}
