import type { Plugin } from 'vite';

export function translate(file: string, code: string, find?: (text: string) => string | undefined): string;
export function visibleTexts(file: string, code: string): string[];
export function missingEnglish(): Record<string, string[]>;
export function unusedEnglish(): Record<string, string[]>;
export function englishPlugin(): Plugin;
