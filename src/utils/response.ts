import { Response } from "express";

export function success(res: Response, data: unknown, message = "success") {
  res.json({
    code: 0,
    message,
    data,
  });
}

export function fail(
  res: Response,
  message: string,
  code = 400,
  statusCode = 200,
) {
  res.status(statusCode).json({
    code,
    message,
    data: null,
  });
}
