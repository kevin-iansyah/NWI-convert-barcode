import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { join } from 'path';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 1. Izinkan CORS untuk semua request dari Gateway Nginx
  app.enableCors();

  // 2. Set Global Prefix '/api' (Sesuai routing Nginx /qc-checksheet/api/)
  app.setGlobalPrefix('api');

  // 3. Serve folder uploads sebagai file statis (foto bukti NG/Toleransi, dst)
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads/' });

  // 4. Pasang ValidationPipe Global (Otomatis memvalidasi DTO & membuang input sampah)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // 5. Tarik Port dari .env (Fallback 8045) & Wajib Buka ke Host '0.0.0.0' untuk Docker
  const port = process.env.BACKEND_PORT || process.env.PORT || 8045;
  await app.listen(port, '0.0.0.0');

  logger.log(
    `🚀 QC CheckSheet Backend successfully listening on: http://0.0.0.0:${port}/api`,
  );
}

void bootstrap();
