import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
export const REQUEST_ID_HEADER = 'x-request-id';
export interface RequestWithId extends Request {
  id: string;
}
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header(REQUEST_ID_HEADER);
  const id = incoming && incoming.length <= 128 ? incoming : randomUUID();
  (req as RequestWithId).id = id;
  res.setHeader(REQUEST_ID_HEADER, id);
  next();
}
