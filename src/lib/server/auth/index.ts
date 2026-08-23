import { env } from '$env/dynamic/private';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin } from 'better-auth/plugins/admin';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { db } from '$lib/server/db';
import { sendSignInCode } from '$lib/server/email/service';

const AUTH_HOSTS = ['folio.echoversa.com', 'dev-folio.brucehuang9909.workers.dev', 'localhost:*'];
const DEFAULT_USER_NAME = 'Anonymous';

export function getAuth() {
	return betterAuth({
		baseURL: {
			allowedHosts: AUTH_HOSTS
		},
		secret: env.BETTER_AUTH_SECRET,
		database: drizzleAdapter(db, { provider: 'pg', usePlural: true }),
		databaseHooks: {
			user: {
				create: {
					before: async (user) => {
						const providerName = user.name?.trim();
						const providerImage = user.image?.trim();

						return {
							data: {
								...user,
								name: providerName || DEFAULT_USER_NAME,
								image: providerImage || null
							}
						};
					}
				}
			}
		},
		user: {
			additionalFields: {
				accessExpiresAt: {
					type: 'date',
					required: true,
					input: false,
					returned: true,
					defaultValue: () => new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
				}
			}
		},
		socialProviders: {
			google: {
				clientId: env.GOOGLE_CLIENT_ID,
				clientSecret: env.GOOGLE_CLIENT_SECRET
			}
		},
		account: {
			accountLinking: {
				enabled: true
			}
		},
		advanced: {
			backgroundTasks: {
				handler: (promise) => {
					const executionContext = getRequestEvent().platform?.ctx;
					if (executionContext) executionContext.waitUntil(promise);
					else void promise.catch((error) => console.error('Background auth task failed', error));
				}
			}
		},
		plugins: [
			admin({
				defaultRole: 'user'
			}),
			emailOTP({
				expiresIn: 300,
				allowedAttempts: 3,
				storeOTP: 'hashed',
				async sendVerificationOTP({ email, otp, type }) {
					if (type !== 'sign-in') return;

					const emailBinding = getRequestEvent().platform?.env.EMAIL;
					if (!emailBinding) throw new Error('Cloudflare Email Sending binding is unavailable.');

					await sendSignInCode(emailBinding, email, otp);
				}
			}),
			sveltekitCookies(getRequestEvent) // make sure this is the last plugin in the array
		]
	});
}

export type Auth = ReturnType<typeof getAuth>;
export type AuthSession = Auth['$Infer']['Session'];
