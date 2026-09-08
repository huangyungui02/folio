import { REQUIRED_CONTENT_LANGUAGES } from '$lib/content-language';
import { m } from '$lib/paraglide/messages';
import {
	getAdminFolios,
	getAdminSoulers,
	getAdminThemes,
	getFolioPublicationState,
	getSoulerTranslationLanguages
} from './repository';

export async function getAdminFolioContent() {
	const [themes, soulers, folios] = await Promise.all([
		getAdminThemes(),
		getAdminSoulers(),
		getAdminFolios()
	]);
	return { themes, soulers, folios };
}

export async function hasRequiredSoulerTranslations(soulerId: string) {
	const translations = await getSoulerTranslationLanguages(soulerId);
	const languages = new Set(translations.map((translation) => translation.lang));
	return REQUIRED_CONTENT_LANGUAGES.every((language) => languages.has(language));
}

export async function validateFolioPublication(folioId: string) {
	const state = await getFolioPublicationState(folioId);
	if (!state) return m.admin_folio_not_found();
	if (!state.folioHasTranslation) {
		return m.admin_folio_translation_required();
	}
	if (state.hasSouler && !state.soulerChecked) {
		return m.admin_selected_souler_confirmation_required();
	}
	if (state.hasSouler && !state.soulerHasTranslation) {
		return m.admin_selected_souler_translation_required();
	}
	if (!state.allThemesHaveTranslation) {
		return m.admin_selected_themes_translation_required();
	}
	return null;
}
