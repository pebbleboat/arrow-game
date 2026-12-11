export const fonts = {
  headingSemiBold: 'Fredoka-SemiBold',
  headingBold: 'Fredoka-Bold',
  bodySemiBold: 'Nunito-SemiBold',
  bodyBold: 'Nunito-Bold',
  bodyExtraBold: 'Nunito-ExtraBold',
} as const;

export const MAX_FONT_SCALE = 1.3;

export const typography = {
  logo: {
    fontFamily: fonts.headingBold,
    fontSize: 44,
    lineHeight: 50,
  },
  h1: {
    fontFamily: fonts.headingBold,
    fontSize: 32,
    lineHeight: 38,
  },
  h2: {
    fontFamily: fonts.headingBold,
    fontSize: 24,
    lineHeight: 30,
  },
  h3: {
    fontFamily: fonts.headingSemiBold,
    fontSize: 20,
    lineHeight: 26,
  },
  stat: {
    fontFamily: fonts.headingBold,
    fontSize: 22,
    lineHeight: 28,
  },
  statHero: {
    fontFamily: fonts.headingBold,
    fontSize: 42,
    lineHeight: 48,
  },
  button: {
    fontFamily: fonts.headingBold,
    fontSize: 18,
    lineHeight: 22,
  },
  buttonSmall: {
    fontFamily: fonts.headingSemiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  body: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyBold: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
  },
  captionBold: {
    fontFamily: fonts.bodyExtraBold,
    fontSize: 13,
    lineHeight: 18,
  },
} as const;
