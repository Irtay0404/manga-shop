// src/models/User.ts
import mongoose, { Schema, Document, Model } from 'mongoose';
import bcrypt from 'bcryptjs';

// Интерфейс для документа Mongoose (без хэша пароля, так как он не должен быть в ответе API)
export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string; // Фактически хранимый хэш
  favorites: mongoose.Schema.Types.ObjectId[]; // Массив избранной манги
  isAdmin: boolean;
  // Методы для модели (например, проверка пароля)
  comparePassword(password: string): Promise<boolean>;
}

// Интерфейс для статических методов (например, хэширование перед сохранением)
interface UserModel extends Model<IUser> {}

// Определение схемы Mongoose
const UserSchema: Schema<IUser, UserModel> = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    favorites: [{ type: Schema.Types.ObjectId, ref: 'Manga' }],
    isAdmin: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

// Middleware: Хэширование пароля перед сохранением (Тема 4)
UserSchema.pre<IUser>('save', async function (next) {
  if (this.isModified('passwordHash')) {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  }
  next();
});

// Метод для проверки пароля
UserSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
  return bcrypt.compare(password, this.passwordHash);
};

// Создание или использование существующей модели
const User: UserModel = (mongoose.models.User ||
  mongoose.model<IUser, UserModel>('User', UserSchema)) as UserModel;

export default User;