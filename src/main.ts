import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';
import { AppLogger } from './common/logging/app-logger.service';
import { AppConfigService } from './config/app-config.service';
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  await setupApp(app);
  const config = app.get(AppConfigService);
  await app.listen(config.port);
  const logger = (await app.resolve(AppLogger)).setContext('Bootstrap');
  logger.info('server started', {
    port: config.port,
    env: config.nodeEnv,
    docs: config.swaggerEnabled ? '/docs' : 'disabled',
  });
}
bootstrap().catch((err: unknown) => {
  console.error('Fatal error during bootstrap', err);
  process.exit(1);
});
