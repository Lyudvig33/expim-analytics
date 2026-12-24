import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { STATUS_CODES } from 'http';

@Catch()
export class UnhandledExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(UnhandledExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      return response.status(status).json({
        status: STATUS_CODES[status],
        ...(typeof payload === 'object' ? payload : { message: payload }),
      });
    }
    this.logger.error(exception);
    response
      .status(500)
      .json({ status: STATUS_CODES[500], message: 'err_internal' });
  }
}
