import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { MailerModule } from '@nestjs-modules/mailer';
import { createMailerOptions } from './mail/https-mail.transport';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { OrdersModule } from './orders/orders.module';
import { WeatherModule } from './weather/weather.module';
import { ChatModule } from './chat/chat.module';
import { UsersModule } from './users/users.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { StripeModule } from './stripe/stripe.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ProductsModule } from './products/products.module'; // ✅ SME Feature: Product Catalog

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000, // 1 นาที (milliseconds)
          limit: 100, // Global fallback — Per-route จะ override เป็นค่าเฉพาะของแต่ละเส้นทาง
        },
      ],
      // จำกัดให้ Global ThrottlerGuard ทำงานเฉพาะ HTTP เพื่อไม่กระทบ WebSocket GPS
      skipIf: (context) => context.getType() !== 'http',
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    MailerModule.forRootAsync({
      useFactory: () => createMailerOptions(process.env),
    }),
    OrdersModule,
    WeatherModule,
    ChatModule,
    UsersModule,
    StripeModule,
    NotificationsModule,
    ProductsModule, // ✅ SME Feature: Product Catalog API
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
