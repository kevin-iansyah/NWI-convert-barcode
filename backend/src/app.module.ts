import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { ClsModule } from 'nestjs-cls';
import { Request } from 'express';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { MaterialItemModule } from './material-item/material-item.module';
import { StickerModule } from './sticker/sticker.module';
import { MachineModule } from './machine/machine.module';
import { WarehouseModule } from './warehouse/warehouse.module';
import { PackingModule } from './packing/packing.module';

@Module({
  imports: [
    // 1. Membaca .env di root folder (../.env) maupun di folder lokal backend (.env)
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),

    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        setup: (cls, req: Request) => {
          const forwarded = req.headers['x-forwarded-for'];
          const ipAddress = Array.isArray(forwarded)
            ? forwarded[0]
            : typeof forwarded === 'string'
              ? forwarded
              : req.ip;

          cls.set(
            'ip_address',
            String(ipAddress || 'Unknown IP').replace('::ffff:', ''),
          );

          const authHeader =
            req.headers['authorization'] || req.headers['Authorization'];

          if (
            typeof authHeader === 'string' &&
            authHeader.startsWith('Bearer ')
          ) {
            try {
              const token = authHeader.split(' ')[1];
              const base64Payload = token.split('.')[1];

              const payload = JSON.parse(
                Buffer.from(base64Payload, 'base64').toString(),
              ) as { nik?: unknown };

              if (payload && typeof payload.nik === 'string') {
                cls.set('user_nik', payload.nik);
              }
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
            } catch (e) {
              // Abaikan error parsing
            }
          }
        },
      },
    }),

    ScheduleModule.forRoot(),

    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),

    // 2. Koneksi Database Utama
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mariadb',
        host:
          configService.get<string>('DB_HOST') ||
          process.env.DB_HOST ||
          '127.0.0.1',
        port:
          Number(configService.get<number>('DB_PORT') || process.env.DB_PORT) ||
          3306,
        username:
          configService.get<string>('DB_USER') ||
          configService.get<string>('DB_USERNAME') ||
          process.env.DB_USER ||
          process.env.DB_USERNAME ||
          'root',
        password:
          configService.get<string>('DB_PASSWORD') ||
          process.env.DB_PASSWORD ||
          '',
        database:
          configService.get<string>('DB_NAME') ||
          configService.get<string>('DB_DATABASE') ||
          process.env.DB_NAME ||
          process.env.DB_DATABASE ||
          'qc_form_db',
        timezone: '+07:00',
        autoLoadEntities: true,
        synchronize: true,
        logging: ['schema', 'error'],
      }),
    }),

    AuthModule,
    UserModule,
    MaterialItemModule,
    StickerModule,
    MachineModule,
    WarehouseModule,
    PackingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
