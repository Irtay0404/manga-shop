// src/graphql/resolvers.ts
// Используем стандартный тип Resolver, который можно импортировать из 'graphql'
// или получить из '@apollo/server', если установить его как зависимость.
// В данном случае, мы будем использовать тип из самого Apollo Server (если он установлен как зависимость)
// или стандартный тип, если он не конфликтует.
// Самый надежный способ - использовать тип Resolver из 'graphql', который является основой.
import { GraphQLResolveInfo, subscribe } from 'graphql';
import { GraphQLContext, ensureAuthenticated, ensureAdmin, generateAuthToken } from '../lib/auth';
import Manga, { IManga } from '../models/Manga';
import User, { IUser } from '../models/User';
import Order from '../models/Order';
import Review from '../models/Review';
import mongoose from 'mongoose'; // Добавляем mongoose для типизации

// Вручную определяем базовый тип Резолвера, чтобы избежать проблем с импортом IResolvers
type Resolver<TSource, TArgs> = (
  source: TSource,
  args: TArgs,
  context: GraphQLContext,
  info: GraphQLResolveInfo
) => any;

// Определяем базовый интерфейс для ResolversMap
interface ResolversMap {
  [key: string]: {
    [key: string]: Resolver<any, any>;
  };
}


// Вспомогательная функция для расчета среднего рейтинга
const calculateAverageRating = async (mangaId: mongoose.Types.ObjectId): Promise<number> => {
    const result = await Review.aggregate([
        { $match: { manga: mangaId } },
        { $group: { _id: null, averageRating: { $avg: '$rating' } } }
    ]);
    return result[0]?.averageRating || 0;
};


// 1. Резолверы
// Мы используем ResolversMap вместо IResolvers<any, GraphQLContext>
export const resolvers: ResolversMap = {
  // --- Типы ---
  Manga: {
    // Вложенный резолвер для получения пользователя, создавшего мангу
    createdBy: async (parent: IManga) => {
      return User.findById(parent.createdBy);
    },
    // Вложенный резолвер для получения отзывов
    reviews: async (parent: IManga) => {
      // populate('user') нужен, чтобы заполнить поле user в Review
      return Review.find({ manga: parent._id } as any).populate('user'); 
    },
    // Вложенный резолвер для среднего рейтинга
    averageRating: async (parent: IManga) => {
        return calculateAverageRating(parent._id);
    }
  },

  User: {
    // Вложенный резолвер для получения избранной манги
    favorites: async (parent: IUser) => {
      return Manga.find({ _id: { $in: parent.favorites } } as any);
    }
  },

  Review: {
    // Вложенный резолвер для получения пользователя
    user: async (parent) => {
        return User.findById(parent.user);
    },
    // Вложенный резолвер для получения манги
    manga: async (parent) => {
        return Manga.findById(parent.manga);
    }
  },

  // --- Запросы (Query) ---
  Query: {
    // Получить всю мангу
    getAllManga: async (parent, { limit = 10, offset = 0, genre }, context) => {
        // ... (тело остается тем же)
        const filter: any = {};
        if (genre) {
            filter.genre = genre;
        }
        return Manga.find(filter).skip(offset).limit(limit);
    },
    // Получить мангу по ID
    getMangaById: async (parent, { id }, context) => {
        // ... (тело остается тем же)
        return Manga.findById(id);
    },
    // Получить текущего авторизованного пользователя (me)
    me: async (parent, args, context) => {
        // ... (тело остается тем же)
        return context.currentUser;
    },
    // Получить заказы пользователя
    getUserOrders: async (parent, args, context) => {
        const user = ensureAuthenticated(context); // Требуем авторизации
        return Order.find({ user: user._id } as any).sort({ createdAt: -1 });
    },
  },

  // --- Мутации (Mutation) ---
  Mutation: {
    // 1. Регистрация
    register: async (parent, { name, email, password }) => {
        // ... (тело остается тем же)
        // Проверяем, существует ли пользователь
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            throw new Error('User with this email already exists.');
        }

        // Создаем пользователя (пароль хэшируется в User.ts pre('save') middleware)
        const newUser = new User({ name, email, passwordHash: password }); // passwordHash временно хранит пароль
        await newUser.save();

        // Генерируем токен и возвращаем Payload
        const token = generateAuthToken(newUser);
        return { token, user: newUser };
    },

    // 2. Логин
    login: async (parent, { email, password }) => {
        // ... (тело остается тем же)
        const user = await User.findOne({ email });
        if (!user) {
            throw new Error('Invalid credentials.');
        }

        // Проверяем пароль
        const isValid = await user.comparePassword(password);
        if (!isValid) {
            throw new Error('Invalid credentials.');
        }

        // Генерируем токен
        const token = generateAuthToken(user);
        return { token, user };
    },

    // 3. Создание манги (Админ)
    createManga: async (parent, { input }, context) => {
        const admin = ensureAdmin(context); // Требуем админ-права
        const manga = new Manga({
            ...input,
            createdBy: admin._id,
        });
        await manga.save();
        return manga;
    },

    // 4. Добавление отзыва
    addReview: async (parent, { mangaId, rating, comment }, context) => {
        const user = ensureAuthenticated(context);
        // Проверяем существование манги
        const manga = await Manga.findById(mangaId);
        if (!manga) {
            throw new Error('Manga not found.');
        }
        
        // Проверяем, нет ли уже отзыва от этого пользователя на эту мангу (уникальный индекс)
        const existingReview = await Review.findOne({ user: user._id, manga: mangaId } as any);
        if (existingReview) {
            throw new Error('You have already reviewed this manga.');
        }

        const newReview = new Review({
            user: user._id,
            manga: mangaId,
            rating,
            comment,
        });
        await newReview.save();

        // Важно: возвращаем отзыв с заполненным полем user для клиента
        return newReview.populate('user');
    },

    // 5. Добавление/удаление из избранного
    toggleFavorite: async (parent, { mangaId }, context) => {
        const user = ensureAuthenticated(context);

        // Проверяем, есть ли манга уже в избранном
        const isFavorite = user.favorites.includes(mangaId);

        if (isFavorite) {
            // Удаляем
            user.favorites = user.favorites.filter(id => id.toString() !== mangaId);
        } else {
            // Добавляем
            user.favorites.push(mangaId as any);
        }

        await user.save();
        
        // Возвращаем обновленного пользователя с заполненными избранными
        return user.populate('favorites');
    },

    // 6. Создание заказа (Упрощенная версия)
    createOrder: async (parent, { items }, context) => {
        const user = ensureAuthenticated(context);

        // 1. Находим все товары по ID
        const mangaItems = await Manga.find({ _id: { $in: items } });
        if (mangaItems.length !== items.length) {
             throw new Error("One or more items in the order do not exist.");
        }

        // 2. Создаем массив OrderItem и считаем общую цену
        let totalPrice = 0;
        const orderItems = mangaItems.map(manga => {
            totalPrice += manga.price;
            return {
                manga: manga._id,
                title: manga.title,
                quantity: 1, // В упрощенном примере количество всегда 1
                price: manga.price
            }
        });

        // 3. Создаем заказ
        const newOrder = new Order({
            user: user._id,
            items: orderItems,
            totalPrice: totalPrice,
        });

        await newOrder.save();
        return newOrder.populate('user');
    },
  },
};