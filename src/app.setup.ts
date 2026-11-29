import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppLogger } from './common/logging/app-logger.service';
import { AppConfigService } from './config/app-config.service';
export async function setupApp(app: INestApplication): Promise<INestApplication> {
  const config = app.get(AppConfigService);
  AppLogger.configure({ level: config.logLevel, format: config.logFormat });
  const logger = await app.resolve(AppLogger);
  app.useLogger(logger.setContext('Nest'));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );
  app.enableShutdownHooks();
  if (config.swaggerEnabled) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('taskflow-api')
        .setDescription('Task management REST API with JWT auth and RBAC')
        .setVersion('1.0.0')
        .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' })
        .build(),
    );
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }
  return app;
}
