// src/models/Order.ts
import mongoose, { Schema, Document, Model } from 'mongoose';

// Интерфейс для отдельного товара в заказе
export interface IOrderItem {
  manga: mongoose.Schema.Types.ObjectId;
  title: string;
  quantity: number;
  price: number;
}

// Интерфейс для документа Заказа
export interface IOrder extends Document {
  user: mongoose.Schema.Types.ObjectId; // Кто сделал заказ
  items: IOrderItem[]; // Список товаров в заказе
  totalPrice: number;
  isPaid: boolean;
  paidAt?: Date;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

// Схема для отдельного товара в заказе (не отдельная коллекция)
const OrderItemSchema: Schema<IOrderItem> = new Schema({
  manga: {
    type: Schema.Types.ObjectId,
    ref: 'Manga',
    required: true,
  },
  title: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
});

// Схема Заказа
const OrderSchema: Schema<IOrder> = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: [OrderItemSchema], // Вложенный массив товаров
    totalPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

// Создание или использование существующей модели
const Order: Model<IOrder> = (mongoose.models.Order ||
  mongoose.model<IOrder>('Order', OrderSchema)) as Model<IOrder>;

export default Order;