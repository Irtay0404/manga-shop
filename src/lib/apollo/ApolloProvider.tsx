// src/lib/apollo/ApolloProvider.tsx
"use client";

import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import { setContext } from '@apollo/client/link/context';
import { ReactNode } from 'react';

const GRAPHQL_URI = '/api/graphql';

// 1. Создание Auth Link (для передачи JWT-токена)
const authLink = setContext((_, { headers }) => {
  const token = localStorage.getItem('auth_token');
  
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : "",
    }
  };
});

// 2. Создание HTTP Link
const httpLink = new HttpLink({
  uri: GRAPHQL_URI,
});

// 3. Создание Apollo Client
const client = new ApolloClient({
  link: authLink.concat(httpLink), 
  cache: new InMemoryCache({
    // ИСПРАВЛЕНО: connectToDevTools полностью удалено,
    // так как оно должно включаться автоматически через расширение браузера.
    
    // Конфигурация кэша для нормализации данных:
    typePolicies: {
      Query: {
        fields: {
          getAllManga: {
            keyArgs: false, 
            merge(existing = [], incoming) {
              return [...existing, ...incoming];
            },
          },
        },
      },
      User: {
        fields: {
          favorites: {
            merge(existing, incoming) {
              return incoming;
            }
          }
        }
      }
    }
  }),
});

// 4. Компонент-провайдер
export function ApolloProviderWrapper({ children }: { children: ReactNode }) {
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}