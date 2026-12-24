import NextAuth, { DefaultSession } from "next-auth";
import { JWT } from "next-auth/jwt";

declare module "next-auth" {
  // 1. Pour la variable 'user' dans authorize() et jwt()
  interface User {
    id: string;
    fullname?: string | null;
    firstname?: string;
    lastname?: string;
    photo?: string | null;
    authToken?: string;
    refreshToken?: string;
    role?: string;
    adminRole?: string;
    EnterpriseId?: number | string;
    MainEnterpriseId?: number | string;
    ServiceTypeId?: number | null;
    status?: boolean;
  }

  // 2. Pour 'session.user' dans useSession() et getServerSession()
  interface Session {
    user: {
      id: string;
      fullname?: string | null;
      firstname?: string;
      lastname?: string;
      photo?: string | null;
      authToken?: string;
      refreshToken?: string;
      role?: string;
      adminRole?: string;
      EnterpriseId?: number | string;
      MainEnterpriseId?: number | string;
      ServiceTypeId?: number | null;
      status?: boolean;
    } & DefaultSession["user"];
    error?: string;
  }
}

declare module "next-auth/jwt" {
  // 3. Pour la variable 'token' dans jwt() et session()
  interface JWT {
    id?: string;
    fullname?: string | null;
    firstname?: string;
    lastname?: string;
    photo?: string | null;
    authToken?: string;
    refreshToken?: string;
    role?: string;
    adminRole?: string;
    EnterpriseId?: number | string;
    MainEnterpriseId?: number | string;
    ServiceTypeId?: number | null;
    status?: boolean;
    authTokenExpiresIn?: number;
    error?: string;
  }
}