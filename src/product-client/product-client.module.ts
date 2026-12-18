import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ProductClientService } from './product-client.service';

@Module({
  imports: [
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
      baseURL: 'http://localhost:3002',
    }),
  ],
  providers: [ProductClientService],
  exports: [ProductClientService],
})
export class ProductClientModule {}