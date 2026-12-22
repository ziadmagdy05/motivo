import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import {
  IncomingMessage,
  ServerResponse,
  Server,
} from 'node:http';
import httpProxy from 'http-proxy';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const logger = new Logger('ApiGateway');

  app.enableCors({
    origin: config.getOrThrow<string>('FRONTEND_URL'),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const services = [
    'auth',
    'vehicles',
    'reservations',
    'branches',
    'maintenance',
    'customers',
    'licenses',
    'payments',
    'invoices',
    'rental-contracts',
    'inspections',
    'support-tickets',
    'notifications',
    'reviews',
    'analytics',
  ];

  const targets: Record<string, string> = {};

  for (const service of services) {
    const envName =
      service.toUpperCase().replace(/-/g, '_') +
      '_SERVICE_URL';

    const target = config.get<string>(envName);

    if (target) {
      targets[service] = target;
    }
  }

  const proxy = httpProxy.createProxyServer({
    changeOrigin: true,
    ws: true,
  });

  proxy.on('error', (error, req, res) => {
    logger.error(error.message);

    if (res instanceof ServerResponse) {
      if (!res.headersSent) {
        res.writeHead(502, {
          'Content-Type': 'application/json',
        });

        res.end(JSON.stringify({
          statusCode: 502,
          message: 'Microservice unavailable',
        }));
      } else {
        res.destroy();
      }
    } else {
      res.destroy();
    }
  });

  app.use(
    (req: IncomingMessage, res: ServerResponse) => {
      const url = new URL(
        req.url || '/',
        'http://localhost',
      );

      if (url.pathname === '/health') {
        res.writeHead(200, {
          'Content-Type': 'application/json',
        });

        res.end(JSON.stringify({
          status: 'ok',
          service: 'MOTIVO API Gateway',
          registeredServices: Object.keys(targets),
        }));

        return;
      }

      const match = url.pathname.match(
        /^\/api\/([a-z-]+)(?:\/|$)/,
      );

      const service = match?.[1];

      if (
        !service ||
        !Object.prototype.hasOwnProperty.call(targets, service)
      ) {
        res.writeHead(404, {
          'Content-Type': 'application/json',
        });

        res.end(JSON.stringify({
          message: 'Service not found',
        }));

        return;
      }

      if (
        /^\/api\/vehicles\/[^/]+\/(?:reserve|release)\/?$/i
          .test(url.pathname)
      ) {
        res.writeHead(403, {
          'Content-Type': 'application/json',
        });

        res.end(JSON.stringify({
          message: 'Internal endpoint',
        }));

        return;
      }

      delete req.headers['x-internal-api-key'];

      req.url =
        url.pathname.replace(/^\/api/, '') +
        url.search;

      logger.log(
        `${req.method} ${req.url} -> ${targets[service]}`,
      );

      proxy.web(req, res, {
        target: targets[service],
      });
    },
  );

  const server = app.getHttpServer() as Server;

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(
      req.url || '/',
      'http://localhost',
    );

    if (
      url.pathname === '/socket.io/' &&
      targets.vehicles
    ) {
      proxy.ws(req, socket, head, {
        target: targets.vehicles,
      });
    } else if (
      url.pathname === '/support-socket.io/' &&
      targets['support-tickets']
    ) {
      proxy.ws(req, socket, head, {
        target: targets['support-tickets'],
      });
    } else {
      socket.destroy();
    }
  });

  const port = config.get<number>('PORT', 4000);

  await app.listen(port);

  logger.log(`MOTIVO API Gateway running on port ${port}`);

  logger.log(
    `Registered services: ${Object.keys(targets).join(', ')}`,
  );
}

bootstrap();