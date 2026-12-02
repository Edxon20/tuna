import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

export * from "@prisma/client";

const globalForDb = globalThis as unknown as {
  __tunaPool?: Pool;
  __tunaPrisma?: PrismaClient;
};

let poolInstance: Pool | undefined = globalForDb.__tunaPool;
let prismaInstance: PrismaClient | undefined = globalForDb.__tunaPrisma;

export function getPool(): Pool {
  if (!poolInstance) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is not defined.");
    }

    poolInstance = new Pool({
      connectionString,
      max: process.env.NODE_ENV === "production" ? 3 : 10,
    });

    if (process.env.NODE_ENV !== "production") {
      globalForDb.__tunaPool = poolInstance;
    }
  }

  return poolInstance;
}

export function getPrisma(): PrismaClient {
  if (!prismaInstance) {
    const adapter = new PrismaPg(getPool());
    prismaInstance = new PrismaClient({
      adapter,
    });

    if (process.env.NODE_ENV !== "production") {
      globalForDb.__tunaPrisma = prismaInstance;
    }
  }

  return prismaInstance;
}

export const pool: Pool = new Proxy({} as Pool, {
  get(_target, prop) {
    const target = getPool();
    const value = Reflect.get(target, prop, target);
    return typeof value === "function" ? value.bind(target) : value;
  },
  set(_target, prop, value) {
    return Reflect.set(getPool(), prop, value);
  },
  has(_target, prop) {
    return Reflect.has(getPool(), prop);
  },
  ownKeys() {
    return Reflect.ownKeys(getPool());
  },
  getOwnPropertyDescriptor(_target, prop) {
    return Reflect.getOwnPropertyDescriptor(getPool(), prop);
  },
});

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (prop === "then") {
      return undefined;
    }
    if (prop === "_runtimeDataModel" && !prismaInstance && !process.env.DATABASE_URL) {
      return undefined;
    }
    const target = getPrisma();
    const value = Reflect.get(target, prop, target);
    return typeof value === "function" ? value.bind(target) : value;
  },
  set(_target, prop, value) {
    return Reflect.set(getPrisma(), prop, value);
  },
  has(_target, prop) {
    return Reflect.has(getPrisma(), prop);
  },
  ownKeys() {
    return Reflect.ownKeys(getPrisma());
  },
  getOwnPropertyDescriptor(_target, prop) {
    return Reflect.getOwnPropertyDescriptor(getPrisma(), prop);
  },
});
