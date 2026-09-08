import { z } from 'zod';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_CHARACTERS = 20;
const PAYLOAD_BITS = 44n;
const SIGNATURE_BITS = 56n;
const TIME_BITS = 35n;
const TIME_UNITS_PER_SECOND = 16;
const CUSTOM_EPOCH_MS = Date.UTC(2026, 0, 1);
const MAX_TIME_UNITS = 2 ** Number(TIME_BITS) - 1;
const PAYLOAD_BYTES = 6;
const SIGNATURE_BYTES = 7;
const encoder = new TextEncoder();

export const redemptionCreditsSchema = z.number().int().min(1).max(511);
const canonicalRedemptionCodeSchema = z
	.string()
	.transform((code) =>
		code.toUpperCase().replace(/[\s-]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1')
	)
	.pipe(
		z
			.string()
			.length(CODE_CHARACTERS)
			.regex(/^[0-9A-HJKMNP-TV-Z]+$/)
	);

export type VerifiedRedemptionCode = {
	id: string;
	code: string;
	credits: number;
	issuedAt: Date;
};

export class InvalidRedemptionCodeError extends Error {
	constructor() {
		super('Invalid redemption code.');
		this.name = 'InvalidRedemptionCodeError';
	}
}

function validatedSecret(secret: string) {
	const bytes = encoder.encode(secret);
	if (bytes.byteLength < 32)
		throw new Error('REDEMPTION_CODE_SECRET must contain at least 32 bytes.');
	return bytes;
}

async function signingKey(secret: string) {
	return crypto.subtle.importKey(
		'raw',
		validatedSecret(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
}

function numberToBytes(value: bigint, byteLength: number) {
	const bytes = new Uint8Array(byteLength);
	let remaining = value;
	for (let index = byteLength - 1; index >= 0; index -= 1) {
		bytes[index] = Number(remaining & 0xffn);
		remaining >>= 8n;
	}
	return bytes;
}

function bytesToNumber(bytes: Uint8Array) {
	let value = 0n;
	for (const byte of bytes) value = (value << 8n) | BigInt(byte);
	return value;
}

function encodeBase32(value: bigint) {
	const characters = Array<string>(CODE_CHARACTERS);
	let remaining = value;
	for (let index = CODE_CHARACTERS - 1; index >= 0; index -= 1) {
		characters[index] = ALPHABET[Number(remaining & 31n)];
		remaining >>= 5n;
	}
	if (remaining !== 0n) throw new Error('Redemption code value exceeds 100 bits.');
	return characters.join('');
}

function decodeCharacter(character: string) {
	return ALPHABET.indexOf(character);
}

function decodeBase32(value: string) {
	let decoded = 0n;
	for (const character of value) {
		const digit = decodeCharacter(character);
		decoded = (decoded << 5n) | BigInt(digit);
	}
	return decoded;
}

function normalizeCode(code: string) {
	const result = canonicalRedemptionCodeSchema.safeParse(code);
	if (!result.success) throw new InvalidRedemptionCodeError();
	return result.data;
}

function formatCode(code: string) {
	return code.match(/.{5}/g)?.join('-') ?? code;
}

function timeUnitsFor(date: Date) {
	const milliseconds = date.getTime();
	if (!Number.isFinite(milliseconds)) throw new Error('A valid generation time is required.');
	const units = Math.floor(((milliseconds - CUSTOM_EPOCH_MS) * TIME_UNITS_PER_SECOND) / 1000);
	if (units < 0 || units > MAX_TIME_UNITS)
		throw new Error('Redemption code generation time is outside the supported range.');
	return units;
}

function dateForTimeUnits(units: number) {
	return new Date(CUSTOM_EPOCH_MS + Math.floor((units * 1000) / TIME_UNITS_PER_SECOND));
}

function encodePayload(timeUnits: number, credits: number) {
	return (BigInt(timeUnits) << 9n) | BigInt(credits);
}

function decodePayload(payload: bigint) {
	const credits = Number(payload & 0x1ffn);
	const timeUnits = Number(payload >> 9n);
	const validCredits = redemptionCreditsSchema.safeParse(credits);
	if (!validCredits.success) throw new InvalidRedemptionCodeError();
	return { credits: validCredits.data, issuedAt: dateForTimeUnits(timeUnits) };
}

async function signatureFor(payload: bigint, secret: string) {
	const signature = await crypto.subtle.sign(
		'HMAC',
		await signingKey(secret),
		numberToBytes(payload, PAYLOAD_BYTES)
	);
	return new Uint8Array(signature).slice(0, SIGNATURE_BYTES);
}

function signaturesMatch(actual: Uint8Array, expected: Uint8Array) {
	if (actual.byteLength !== expected.byteLength) return false;
	const workersSubtle = crypto.subtle as SubtleCrypto & {
		timingSafeEqual?: (left: ArrayBufferView, right: ArrayBufferView) => boolean;
	};
	if (workersSubtle.timingSafeEqual) {
		return workersSubtle.timingSafeEqual(actual, expected);
	}

	// Node's Web Crypto does not expose the Workers timingSafeEqual extension used in production.
	let difference = 0;
	for (let index = 0; index < actual.byteLength; index += 1) {
		difference |= actual[index] ^ expected[index];
	}
	return difference === 0;
}

async function hashCode(canonicalCode: string) {
	const digest = new Uint8Array(
		await crypto.subtle.digest('SHA-256', encoder.encode(canonicalCode))
	);
	return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function generateRedemptionCode(credits: number, secret: string, now = new Date()) {
	const validCredits = redemptionCreditsSchema.parse(credits);
	const timeUnits = timeUnitsFor(now);
	const payload = encodePayload(timeUnits, validCredits);
	const signature = bytesToNumber(await signatureFor(payload, secret));
	const canonicalCode = encodeBase32((payload << SIGNATURE_BITS) | signature);

	return {
		code: formatCode(canonicalCode),
		credits: validCredits,
		issuedAt: dateForTimeUnits(timeUnits)
	};
}

export async function verifyRedemptionCode(
	code: string,
	secret: string
): Promise<VerifiedRedemptionCode> {
	try {
		const encoded = decodeBase32(normalizeCode(code));
		const payload = encoded >> SIGNATURE_BITS;
		if (payload >= 1n << PAYLOAD_BITS) throw new InvalidRedemptionCodeError();

		const actualSignature = numberToBytes(encoded & ((1n << SIGNATURE_BITS) - 1n), SIGNATURE_BYTES);
		const expectedSignature = await signatureFor(payload, secret);
		if (!signaturesMatch(actualSignature, expectedSignature))
			throw new InvalidRedemptionCodeError();

		const canonicalCode = encodeBase32(encoded);
		return {
			id: await hashCode(canonicalCode),
			code: formatCode(canonicalCode),
			...decodePayload(payload)
		};
	} catch (error) {
		if (error instanceof InvalidRedemptionCodeError) throw error;
		throw new InvalidRedemptionCodeError();
	}
}
