import { REQUIRED_CONTENT_LANGUAGES } from '$lib/content-language';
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
	if (!state) return 'Folio 不存在。';
	if (!state.folioHasTranslation) {
		return '精选或公开发布前，请先保存 Folio 的任意一种语言内容。';
	}
	if (state.hasSouler && !state.soulerChecked) {
		return '精选或公开发布 Folio 前，需要先确认所选思想家。';
	}
	if (state.hasSouler && !state.soulerHasTranslation) {
		return '精选或公开发布前，请先保存所选思想家的任意一种语言内容。';
	}
	if (!state.allThemesHaveTranslation) {
		return '精选或公开发布前，请先为全部所选主题各保存任意一种语言内容。';
	}
	return null;
}
