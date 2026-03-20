export enum ThemeType {
    Light = 'light',
    Dark = 'dark'
}

export enum ColorThemeType {
    Default = 'default',
    Ocean = 'ocean',
    Forest = 'forest',
    Sunset = 'sunset',
    Lavender = 'lavender'
}

export interface ColorThemeDefinition {
    type: ColorThemeType;
    primaryColor: string;
    primaryDarkenColor: string;
    lightBackground: string;
    lightOnBackground: string;
    lightSurface: string;
    darkBackground: string;
    darkOnBackground: string;
    darkSurface: string;
}

export const ALL_COLOR_THEMES: ColorThemeDefinition[] = [
    {
        type: ColorThemeType.Default,
        primaryColor: '#c67e48',
        primaryDarkenColor: '#b67443',
        lightBackground: '#faf8f4',
        lightOnBackground: '#413935',
        lightSurface: '#ffffff',
        darkBackground: '#060504',
        darkOnBackground: '#fcf0e3',
        darkSurface: '#1a1a1a'
    },
    {
        type: ColorThemeType.Ocean,
        primaryColor: '#1976D2',
        primaryDarkenColor: '#1565C0',
        lightBackground: '#f0f6ff',
        lightOnBackground: '#0d2644',
        lightSurface: '#ffffff',
        darkBackground: '#040c18',
        darkOnBackground: '#d0e8ff',
        darkSurface: '#0d1f33'
    },
    {
        type: ColorThemeType.Forest,
        primaryColor: '#2E7D32',
        primaryDarkenColor: '#1B5E20',
        lightBackground: '#f1f8f1',
        lightOnBackground: '#0d2e0f',
        lightSurface: '#ffffff',
        darkBackground: '#041004',
        darkOnBackground: '#c8f0c8',
        darkSurface: '#0d200d'
    },
    {
        type: ColorThemeType.Sunset,
        primaryColor: '#E65100',
        primaryDarkenColor: '#BF360C',
        lightBackground: '#fff8f0',
        lightOnBackground: '#3e1a00',
        lightSurface: '#ffffff',
        darkBackground: '#180800',
        darkOnBackground: '#ffe0c8',
        darkSurface: '#2a1400'
    },
    {
        type: ColorThemeType.Lavender,
        primaryColor: '#7B1FA2',
        primaryDarkenColor: '#6A1B9A',
        lightBackground: '#f9f0ff',
        lightOnBackground: '#2d0a44',
        lightSurface: '#ffffff',
        darkBackground: '#0f0418',
        darkOnBackground: '#ecd0ff',
        darkSurface: '#1e0a30'
    }
];
