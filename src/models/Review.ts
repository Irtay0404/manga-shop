// src/models/Review.ts
import mongoose, { Schema, Document, Model } from 'mongoose';

// Интерфейс для документа Отзыва
export interface IReview extends Document {
  user: mongoose.Schema.Types.ObjectId; // Кто оставил отзыв
  manga: mongoose.Schema.Types.ObjectId; // К какой манге
  rating: number; // Оценка от 1 до 5
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

// Схема Отзыва
const ReviewSchema: Schema<IReview> = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    manga: {
      type: Schema.Types.ObjectId,
      ref: 'Manga',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

// Создание индекса для уникальности: один пользователь может оставить один отзыв на одну мангу
ReviewSchema.index({ user: 1, manga: 1 }, { unique: true });

// Создание или использование существующей модели
const Review: Model<IReview> = (mongoose.models.Review ||
  mongoose.model<IReview>('Review', ReviewSchema)) as Model<IReview>;

export default Review;