import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ProductClientModule } from './product-client/product-client.module';
import { OrdersModule } from './orders/orders.module';

@Module({
  imports: [ProductClientModule, OrdersModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
