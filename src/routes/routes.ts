import { Router, Request, Response } from "express";
import prisma from "../prisma";
import { success, fail } from "../utils/response";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const { status, page = "1", pageSize = "10" } = req.query;
    const where: any = {};
    if (status) where.status = status;

    const total = await prisma.route.count({ where });
    const list = await prisma.route.findMany({
      where,
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { createdAt: "desc" },
      include: {
        stations: { orderBy: { sequence: "asc" } },
        _count: {
          select: { scenicSpots: true, products: true },
        },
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
    const route = await prisma.route.findUnique({
      where: { id },
      include: {
        stations: { orderBy: { sequence: "asc" } },
        scenicSpots: true,
        carriageServices: true,
        souvenirs: true,
      },
    });
    if (!route) return fail(res, "专线不存在", 404);
    success(res, route);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/", async (req: Request, res: Response) => {
  try {
    const {
      name,
      code,
      description,
      departureCity,
      arrivalCity,
      distance,
      durationHours,
      coverImage,
    } = req.body;
    if (!name || !code || !departureCity || !arrivalCity) {
      return fail(res, "缺少必填参数");
    }
    const existing = await prisma.route.findUnique({ where: { code } });
    if (existing) return fail(res, "专线编码已存在");

    const route = await prisma.route.create({
      data: {
        name,
        code,
        description,
        departureCity,
        arrivalCity,
        distance,
        durationHours,
        coverImage,
      },
    });
    success(res, route);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.put("/:id", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const route = await prisma.route.update({
      where: { id },
      data: req.body,
    });
    success(res, route);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    await prisma.route.delete({ where: { id } });
    success(res, null);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/:id/stations", async (req: Request, res: Response) => {
  try {
    const routeId = req.params.id as string;
    const stations = await prisma.station.findMany({
      where: { routeId },
      orderBy: { sequence: "asc" },
    });
    success(res, stations);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/:id/stations", async (req: Request, res: Response) => {
  try {
    const routeId = req.params.id as string;
    const { name, code, sequence, arrivalTime, departureTime, stayMinutes } =
      req.body;
    const station = await prisma.station.create({
      data: {
        routeId,
        name,
        code,
        sequence: Number(sequence),
        arrivalTime,
        departureTime,
        stayMinutes: stayMinutes ? Number(stayMinutes) : undefined,
      },
    });
    success(res, station);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/:id/scenic-spots", async (req: Request, res: Response) => {
  try {
    const routeId = req.params.id as string;
    const spots = await prisma.scenicSpot.findMany({
      where: { routeId },
      include: { station: true },
    });
    success(res, spots);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/:id/scenic-spots", async (req: Request, res: Response) => {
  try {
    const routeId = req.params.id as string;
    const {
      name,
      description,
      ticketPrice,
      level,
      address,
      stationId,
      coverImage,
    } = req.body;
    const spot = await prisma.scenicSpot.create({
      data: {
        routeId,
        name,
        description,
        ticketPrice: Number(ticketPrice),
        level,
        address,
        stationId,
        coverImage,
      },
    });
    success(res, spot);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/:id/carriage-services", async (req: Request, res: Response) => {
  try {
    const routeId = req.params.id as string;
    const services = await prisma.carriageService.findMany({
      where: { routeId },
    });
    success(res, services);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/:id/carriage-services", async (req: Request, res: Response) => {
  try {
    const routeId = req.params.id as string;
    const { name, description, price, category, image } = req.body;
    const service = await prisma.carriageService.create({
      data: {
        routeId,
        name,
        description,
        price: Number(price),
        category,
        image,
      },
    });
    success(res, service);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.get("/:id/souvenirs", async (req: Request, res: Response) => {
  try {
    const routeId = req.params.id as string;
    const souvenirs = await prisma.souvenir.findMany({
      where: { routeId },
    });
    success(res, souvenirs);
  } catch (e: any) {
    fail(res, e.message);
  }
});

router.post("/:id/souvenirs", async (req: Request, res: Response) => {
  try {
    const routeId = req.params.id as string;
    const { name, description, price, stock, image } = req.body;
    const souvenir = await prisma.souvenir.create({
      data: {
        routeId,
        name,
        description,
        price: Number(price),
        stock: Number(stock || 0),
        image,
      },
    });
    success(res, souvenir);
  } catch (e: any) {
    fail(res, e.message);
  }
});

export default router;
