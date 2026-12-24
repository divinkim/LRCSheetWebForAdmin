import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { providers } from "@/index";
import { LoginAdminResponseDto, RefreshTokenResponseDto } from "./types/global";

async function refreshAccessToken(token: any) {
    try {
        const refreshedTokens = await providers.API.post<RefreshTokenResponseDto>(
            providers.APIUrl,
            "refresh-token",
            null,
            { refreshToken: token.refreshToken }
        );

        return {
            ...token,
            authToken: refreshedTokens.data.accessToken,
            refreshToken: refreshedTokens.data.refreshToken ?? token.refreshToken,
            //expiration dans 10 minutes (en ms)
            authTokenExpiresIn: Date.now() + 60 * 60 * 1000,
            error: null, // Reset en cas de succès
        };
    } catch (error) {
        console.error("Erreur Refresh Token:", error);
        return {
            ...token,
            error: "RefreshAccessTokenError",
        };
    }
}

export const authOptions = {
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) return null;

                try {
                    const res = await providers.API.post<LoginAdminResponseDto>(
                        providers.APIUrl,
                        "admin/login",
                        null,
                        {
                            email: credentials.email,
                            password: credentials.password,
                        }
                    );

                    const fullname = res.admin.fullname ?? `${res.admin.firstname ?? ""} ${res.admin.lastname ?? ""}`.trim();
                    const role = res.admin.role ?? res.admin.adminRole ?? "ENTERPRISE_ADMIN";
                    return {
                        id: String(res.admin.id),
                        fullname,
                        // firstname: res.admin.firstname ?? fullname.split(" ")[0] ?? "",
                        // lastname: res.admin.lastname ?? fullname.split(" ").slice(1).join(" "),
                        email: res.admin.email,
                        photo: res.admin.photo ?? res.admin.image ?? null,
                        image: res.admin.image ?? res.admin.photo ?? null,
                        authToken: res.admin.authToken,
                        refreshToken: res.admin.refreshToken,
                        role,
                        adminRole: role,
                        EnterpriseId: res.admin.EnterpriseId,
                        MainEnterpriseId: res.admin.Enterprise?.MainEnterpriseId ?? res.admin.EnterpriseId,
                        ServiceTypeId: res.admin.ServiceTypeId ?? null,
                        status: res.admin.status ?? true
                    };
                } catch (error) {
                    throw new Error(
                        error instanceof Error ? error.message : "Erreur inconnue"
                    );
                }
            },
        }),
    ],

    callbacks: {
        async jwt({ token, user }: any) {
            //Première connexion : enregistrement et initialisation de l'expiration
            if (user) {
                return {
                    ...token,
                    id: user.id,
                    fullname: user.fullname,
                    firstname: user.firstname,
                    lastname: user.lastname,
                    photo: user.photo,
                    authToken: user.authToken,
                    refreshToken: user.refreshToken,
                    role: user.role,
                    adminRole: user.role ?? user.adminRole,
                    EnterpriseId: user.EnterpriseId,
                    MainEnterpriseId: user.MainEnterpriseId,
                    ServiceTypeId: user.ServiceTypeId,
                    status: user.status,
                    //DÉFINITION DE L'EXPIRATION : 10 min à partir de maintenant
                    authTokenExpiresIn: Date.now() + 60 * 60 * 1000,
                };
            }

            if (Date.now() < (token.authTokenExpiresIn as number)) {
                return token;
            }
            return await refreshAccessToken(token);
        },

        async session({ session, token }: any) {
            if (token) {
                session.user = {
                    ...session.user,
                    id: token.id,
                    fullname: token.fullname,
                    firstname: token.firstname,
                    lastname: token.lastname,
                    photo: token.photo,
                    authToken: token.authToken,
                    refreshToken: token.refreshToken,
                    role: token.role,
                    adminRole: token.adminRole,
                    EnterpriseId: token.EnterpriseId,
                    MainEnterpriseId: token.MainEnterpriseId,
                    ServiceTypeId: token.ServiceTypeId,
                    status: token.status,
                };
                //Erreur de refresh à la session pour que le client sache quand déconnecter
                session.error = token.error;
            }
            return session;
        },
    },

    pages: {
        signIn: "/",
    },

    session: {
        strategy: "jwt" as const,
        maxAge: 7 * 24 * 60 * 60, //7 jours (durée égale au refreshToken backend)
    },

    secret: process.env.NEXTAUTH_SECRET,
};
