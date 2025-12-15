// src/app/api/graphql/route.ts

import { ApolloServer } from '@apollo/server';
import { startServerAndCreateNextHandler } from '@as-integrations/next';
import { typeDefs } from '../../../graphql/schema';
import { resolvers } from '../../../graphql/resolvers';
import { getContext } from '../../../lib/auth';

// 1. Создаем экземпляр ApolloServer
const server = new ApolloServer({
  typeDefs,
  resolvers,
});

// 2. Создаем Next.js Route Handler
const handler = startServerAndCreateNextHandler(server, {
  // Тип контекста в Next.js App Router: { req: Request, res: Response }
  // Мы принимаем объект и деструктурируем 'req'
  context: async ({ req }) => {
    // getContext принимает стандартный объект Request
    return getContext(req);
  },
});

// 3. Экспортируем обработчики GET и POST для Next.js
export async function GET(request: Request) {
  return handler(request);
}

export async function POST(request: Request) {
  return handler(request);
}