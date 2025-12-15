// src/graphql/schema.ts
import { gql } from 'graphql-tag';

// Определяем базовую схему GraphQL
export const typeDefs = gql`
  # ====================================================================
  # 1. Типы Данных (Mongoose Models)
  # ====================================================================

  # --- Тип Манги ---
  type Manga {
    _id: ID!
    title: String!
    author: String!
    description: String!
    price: Float!
    slug: String!
    imageUrl: String!
    genre: [String!]!
    stock: Int!
    publishedYear: Int!
    # Связь с пользователем, который добавил
    createdBy: User!
    createdAt: String!
    updatedAt: String!
    reviews: [Review!] # Добавляем массив отзывов
    averageRating: Float
  }

  # --- Тип Пользователя (для отображения, без секретов) ---
  type User {
    _id: ID!
    name: String!
    email: String!
    isAdmin: Boolean!
    favorites: [Manga!]
    createdAt: String!
  }

  # --- Тип Отзыва ---
  type Review {
    _id: ID!
    user: User!
    manga: Manga!
    rating: Int!
    comment: String!
    createdAt: String!
  }

  # --- Тип Товара в Заказе ---
  type OrderItem {
    manga: Manga! # Ссылка на мангу
    title: String!
    quantity: Int!
    price: Float!
  }

  # --- Тип Заказа ---
  type Order {
    _id: ID!
    user: User!
    items: [OrderItem!]!
    totalPrice: Float!
    isPaid: Boolean!
    status: String!
    createdAt: String!
  }

  # --- Тип Токена/Авторизации ---
  type AuthPayload {
    token: String!
    user: User!
  }

  # ====================================================================
  # 2. Input-Типы для Мутаций
  # ====================================================================

  # Input для создания/обновления манги
  input MangaInput {
    title: String!
    author: String!
    description: String!
    price: Float!
    slug: String!
    imageUrl: String!
    genre: [String!]!
    stock: Int!
    publishedYear: Int!
  }

  # ====================================================================
  # 3. Запросы (Query)
  # ====================================================================
  type Query {
    # Получить всю мангу (с пагинацией и фильтрацией)
    getAllManga(limit: Int, offset: Int, genre: String): [Manga!]!
    # Получить мангу по ID
    getMangaById(id: ID!): Manga
    # Получить текущего авторизованного пользователя
    me: User
    # Получить заказы пользователя
    getUserOrders: [Order!]!
  }

  # ====================================================================
  # 4. Мутации (Mutation)
  # ====================================================================
  type Mutation {
    # Аутентификация: Регистрация (Тема 4)
    register(name: String!, email: String!, password: String!): AuthPayload!
    # Аутентификация: Логин (Тема 4)
    login(email: String!, password: String!): AuthPayload!

    # Управление товарами (нужна админ-роль)
    createManga(input: MangaInput!): Manga!
    updateManga(id: ID!, input: MangaInput!): Manga!
    deleteManga(id: ID!): Boolean!

    # Действия пользователя
    addReview(mangaId: ID!, rating: Int!, comment: String!): Review!
    toggleFavorite(mangaId: ID!): User! # Добавить/удалить из избранного
    
    # Заказы (Корзина - это локальный стейт, Заказ - это мутация)
    createOrder(items: [ID!]!): Order! # Упрощенный пример: принимает только ID манги
  }
`;