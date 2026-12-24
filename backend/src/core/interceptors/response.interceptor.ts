import { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { STATUS_CODES } from 'http';
import { map, Observable } from 'rxjs';

/** Same envelope as spesen: `{ results, status, count? }`. */
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<object> {
    return next.handle().pipe(
      map((res) => {
        const response = context.switchToHttp().getResponse();
        const body: Record<string, unknown> = {
          results: res?.results ?? res,
          status: STATUS_CODES[response.statusCode],
        };
        if (res?.count !== undefined) body.count = res.count;
        return body;
      }),
    );
  }
}
