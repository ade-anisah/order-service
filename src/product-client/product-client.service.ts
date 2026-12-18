import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

export interface ProductData {
  id: number;
  name: string;
  slug: string;
  price: number;
  stock: number;
}

// Bentuk response Product Service: dibungkus TransformInterceptor
interface ProductServiceResponse {
  statusCode: number;
  message: string;
  data: ProductData;
  timestamp: string;
}

type UpstreamError = AxiosError<{ message?: string | string[] }>;

@Injectable()
export class ProductClientService {
  private readonly logger = new Logger(ProductClientService.name);

  constructor(private readonly httpService: HttpService) {}

  async findProductById(productId: number): Promise<ProductData | null> {
    const startedAt = Date.now();
    try {
      this.logger.log(`--> GET /products/${productId} (Product Service)`);

      const response = await firstValueFrom(
        this.httpService.get<ProductServiceResponse>(`/products/${productId}`),
      );

      this.logger.log(
        `<-- GET /products/${productId} ${response.status} ${Date.now() - startedAt}ms`,
      );
      return response.data.data;
    } catch (error) {
      const upstreamError = error as UpstreamError;
      if (upstreamError.response?.status === 404) {
        this.logger.warn(`<-- GET /products/${productId} 404 produk tidak ditemukan`);
        return null;
      }
      throw this.translateError(upstreamError, `GET /products/${productId}`);
    }
  }

  async reduceStock(productId: number, quantity: number): Promise<void> {
    const startedAt = Date.now();
    try {
      this.logger.log(
        `--> PATCH /products/${productId}/reduce-stock (quantity: ${quantity})`,
      );

      const response = await firstValueFrom(
        this.httpService.patch(`/products/${productId}/reduce-stock`, { quantity }),
      );

      this.logger.log(
        `<-- PATCH /products/${productId}/reduce-stock ${response.status} ${Date.now() - startedAt}ms`,
      );
    } catch (error) {
      throw this.translateError(
        error as UpstreamError,
        `PATCH /products/${productId}/reduce-stock`,
      );
    }
  }

  private translateError(error: UpstreamError, action: string): HttpException {
    const status = error.response?.status;

    if (status === 404) {
      this.logger.warn(`${action} dijawab 404`);
      return new NotFoundException('Produk tidak ditemukan di Product Service');
    }

    if (status === 400) {
      const upstream = error.response?.data?.message;
      const message = Array.isArray(upstream)
        ? upstream.join(', ')
        : upstream ?? 'Permintaan ditolak oleh Product Service';
      this.logger.warn(`${action} dijawab 400: ${message}`);
      return new BadRequestException(message);
    }

    if (error.code === 'ECONNREFUSED') {
      this.logger.error(`Product Service tidak dapat dihubungi (${action})`);
      return new ServiceUnavailableException('Product Service sedang tidak tersedia');
    }

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      this.logger.error(`Request ke Product Service timeout (${action})`);
      return new GatewayTimeoutException('Product Service timeout');
    }

    this.logger.error(`Error saat ${action}: ${error.message} (code: ${error.code})`);
    return new BadGatewayException('Gagal berkomunikasi dengan Product Service');
  }
}