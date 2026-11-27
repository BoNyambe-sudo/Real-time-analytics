import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { IncomingHttpHeaders } from 'node:http';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(
    req: { headers: IncomingHttpHeaders; correlationId?: string },
    res: { setHeader: (name: string, value: string) => void },
    next: () => void
  ) {
    const correlationId = (req.headers['x-correlation-id'] as string | undefined) || randomUUID();
    req.correlationId = correlationId;
    res.setHeader('x-correlation-id', correlationId);
    next();
  }
}
