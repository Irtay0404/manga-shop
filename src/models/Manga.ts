// src/models/Manga.ts
import mongoose, { Schema, Document, Model } from 'mongoose';

// 1. Определение интерфейса для документа Mongoose
export interface IManga extends Document {
  title: string;
  author: string;
  description: string;
  price: number;
  slug: string; // Для создания URL, например, /manga/naruto-v1
  imageUrl: string; // Обложка
  genre: string[];
  stock: number; // Наличие на складе
  publishedYear: number;
  createdBy: mongoose.Schema.Types.ObjectId; // Связь с пользователем
  createdAt: Date;
  updatedAt: Date;
}

// 2. Определение схемы Mongoose
const MangaSchema: Schema<IManga> = new Schema(
  {
    title: { type: String, required: true, unique: true, trim: true },
    author: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    slug: { type: String, required: true, unique: true },
    imageUrl: { type: String, required: true },
    genre: [{ type: String, required: true }],
    stock: { type: Number, required: true, min: 0, default: 0 },
    publishedYear: { type: Number, required: true },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User', // Ссылка на модель User
      required: true,
    },
  },
  {
    timestamps: true, // Автоматическое добавление createdAt и updatedAt
  }
);

// 3. Создание или использование существующей модели
// Это важно для Next.js, чтобы избежать переопределения моделей при HMR
const Manga: Model<IManga> = (mongoose.models.Manga ||
  mongoose.model<IManga>('Manga', MangaSchema)) as Model<IManga>;

export default Manga;