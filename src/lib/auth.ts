// src/lib/auth.ts
import jwt from 'jsonwebtoken';
import dbConnect from './mongoose';
import User, { IUser } from '../models/User';
import mongoose from 'mongoose';

const JWT_SECRET = process.env.JWT_SECRET;

// Интерфейс для данных, хранимых в JWT
interface ITokenPayload {
  userId: string;
  isAdmin: boolean;
  iat: number; // Issued at
  exp: number; // Expiration
}

// Контекст, который будет доступен всем резолверам
export interface GraphQLContext {
  dbConnect: typeof dbConnect;
  // Упрощаем тип, чтобы избежать конфликтов Mongoose/TS
  currentUser: (IUser & { _id: mongoose.Types.ObjectId }) | null; 
}

/**
 * Извлекает JWT из заголовка Authorization и находит пользователя.
 */
export const getContext = async (req: Request): Promise<GraphQLContext> => {
  await dbConnect();

  let currentUser: (IUser & { _id: mongoose.Types.ObjectId }) | null = null;
  const token = req.headers.get('authorization')?.split(' ')[1]; 

  if (token && JWT_SECRET) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as ITokenPayload;
      // Находим пользователя по ID
      // Используем .lean() для получения простого JS-объекта, который легче типизируется
      const user = await User.findById(decoded.userId).exec(); 
      if (user) {
        // Мы возвращаем полный документ Mongoose, поэтому оставляем этот тип.
        // Ошибка, скорее всего, в Resolvers.ts
        currentUser = user as (IUser & { _id: mongoose.Types.ObjectId }); 
      }
    } catch (e) {
      console.error("JWT verification failed:", e);
    }
  }

  return {
    dbConnect,
    currentUser,
  };
};

/**
 * Проверяет, авторизован ли пользователь.
 * @throws {Error} Если пользователь не авторизован
 */
export const ensureAuthenticated = (context: GraphQLContext): IUser & { _id: mongoose.Types.ObjectId } => {
  if (!context.currentUser) {
    throw new Error('Authentication required.');
  }
  return context.currentUser;
};

/**
 * Проверяет, является ли пользователь администратором.
 * @throws {Error} Если пользователь не администратор
 */
export const ensureAdmin = (context: GraphQLContext): IUser & { _id: mongoose.Types.ObjectId } => {
  const user = ensureAuthenticated(context);
  if (!user.isAdmin) {
    throw new Error('Authorization failed. Admin access required.');
  }
  return user;
};

export const generateAuthToken = (user: IUser): string => {
    return jwt.sign({ userId: user._id, isAdmin: user.isAdmin }, JWT_SECRET!, { expiresIn: '7d' });
};