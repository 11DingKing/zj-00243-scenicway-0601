import express from "express";
import cors from "cors";
import routesRouter from "./routes/routes";
import productsRouter from "./routes/products";
import ordersRouter from "./routes/orders";
import statsRouter from "./routes/stats";
import { startCronJobs } from "./cron";

const app = express();
const PORT = process.env.PORT || 5200;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", (req, res) => {
  res.json({
    code: 0,
    message: "ok",
    data: {
      timestamp: new Date().toISOString(),
      service: "scenicway-railway",
      version: "1.0.0",
    },
  });
});

app.use("/api/routes", routesRouter);
app.use("/api/products", productsRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/stats", statsRouter);

app.use((req, res) => {
  res.status(404).json({
    code: 404,
    message: "接口不存在",
    data: null,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 服务已启动: http://localhost:${PORT}`);
  console.log(`📊 健康检查: http://localhost:${PORT}/health`);
  console.log(``);
  console.log(`📚 API 接口:`);
  console.log(`   - 专线管理:   GET/POST /api/routes`);
  console.log(`   - 产品管理:   GET/POST /api/products`);
  console.log(`   - 订单管理:   GET/POST /api/orders`);
  console.log(`   - 统计分析:   GET /api/stats/overview`);
  startCronJobs();
});

export default app;
