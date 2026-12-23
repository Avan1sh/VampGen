import type { Request, Response, NextFunction } from 'express';

/** Error carrying an HTTP status, so routes can signal 400/404/etc. */
export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Route not found' });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  // Unexpected errors can carry internals (Prisma names the database host), so
  // the detail goes to the server log and the client gets a generic message.
  console.error('API error:', err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}
