import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ProductClientService } from '../product-client/product-client.service';
import { CreateOrderDto } from './dto/create-order.dto';

export interface Order {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: string;
  createdAt: Date;
}

@Injectable()
export class OrdersService {
  private orders: Order[] = [];
  private nextId = 1;

  constructor(private readonly productClientService: ProductClientService) {}

  findAll(): Order[] {
    return this.orders;
  }

  findOne(id: number): Order {
    const order = this.orders.find(o => o.id === id);
    if (!order) {
      throw new NotFoundException(`Order dengan ID ${id} tidak ditemukan`);
    }
    return order;
  }

  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    // 1. Ambil data produk dari Product Service
    const product = await this.productClientService.findProductById(createOrderDto.productId);
    if (!product) {
      throw new NotFoundException(`Produk dengan ID ${createOrderDto.productId} tidak ditemukan`);
    }

    // 2. Validasi stok
    if (product.stock < createOrderDto.quantity) {
      throw new BadRequestException(
        `Stok produk tidak cukup. Tersedia ${product.stock}, diminta ${createOrderDto.quantity}`,
      );
    }

    // 3. Kurangi stok lewat Product Service
    await this.productClientService.reduceStock(product.id, createOrderDto.quantity);

    // 4. Simpan order
    const order: Order = {
      id: this.nextId++,
      productId: product.id,
      productName: product.name,
      quantity: createOrderDto.quantity,
      unitPrice: product.price,
      totalPrice: product.price * createOrderDto.quantity,
      status: 'CREATED',
      createdAt: new Date(),
    };
    this.orders.push(order);
    return order;
  }
}