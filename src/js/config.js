/**
 * ============================================================================
 *  A LITTLE SURPRISE FOR YOU — CENTRAL CONFIGURATION
 * ============================================================================
 *  Edit the personal love letter, captions, asset paths, or timing here.
 *  All scenes read directly from SITE_CONFIG so you never need to touch
 *  animation or layout code just to customize your message or assets.
 */

export const SITE_CONFIG = {
  recipient: 'Sithmi',
  title: 'A Little Surprise For You ❤️',
  yearFrom: 2026,
  yearTo: 2027,

  // Local midnight of January 1, 2027 (year, monthIndex 0-11, day, hour, min, sec)
  targetDate: {
    year: 2027,
    month: 0,
    day: 1,
    hour: 0,
    minute: 0,
    second: 0,
  },

  // Media assets — simply drop your files at these exact paths
  assets: {
    photo1: {
      src: 'public/images/photo1.jpg',
      alt: 'One special moment',
      caption: 'One special moment...',
      placeholderTitle: 'First Special Photograph',
      placeholderHint: 'Place your photo at public/images/photo1.jpg',
    },
    photo2: {
      src: 'public/images/photo2.jpg',
      alt: 'Another little memory',
      caption: 'Another little memory to keep close to my heart.',
      placeholderTitle: 'Second Special Photograph',
      placeholderHint: 'Place your photo at public/images/photo2.jpg',
    },
    music: {
      src: 'public/audio/background-music.mp3',
      targetVolume: 0.42,
      fadeInDurationMs: 2400,
      fadeOutDurationMs: 550,
    },
  },

  // Scene 01 — Mysterious Intro
  intro: {
    line1: 'Hey Sithmi...',
    line2: 'I made something special for you.',
    title: 'A Little Surprise For You ❤️',
    ctaLabel: 'OPEN YOUR SURPRISE',
  },

  // Scene 02 — Cinematic Heart Reveal
  heartReveal: {
    line1: 'Before this new year begins...',
    line2: "There's something I want you to know.",
    autoAdvanceDelayMs: 3600,
  },

  // Scene 04 — Personal Love Letter (EDIT YOUR MESSAGE HERE)
  letter: {
    label: 'A Letter For You',
    message: `Dear Sithmi,

Before the year comes to an end, I just want to remind you how special you are.

Thank you for being a beautiful part of my life.

I hope this new year brings you endless happiness, beautiful moments, new opportunities, and everything your heart wishes for.

No matter what happens, I hope we continue creating memories worth remembering.

You deserve all the happiness in the world.

With love,
Someone who thinks you're special ❤️`,
    typingSpeedMs: 32,
  },

  // Scene 06 — New Year Celebration
  celebration: {
    goodbyeText: 'Goodbye 2026...',
    helloText: 'HELLO 2027!',
    arrivedSubtitle: 'A brand new year begins — wishing you light, warmth, and wonder.',
    countdownLabel: 'Counting every moment until 2027',
    tapHint: 'Tap anywhere in the sky to light a firework',
  },

  // Scene 07 — Final Romantic Message
  finale: {
    heading: 'Happy New Year, Sithmi ❤️',
    paragraphs: [
      'May this new year bring you more smiles, more happiness, and countless beautiful moments.',
      'And I hope I get to be part of some of those moments too.',
      "Here's to another year of beautiful memories.",
      'You are special. Always remember that. ❤️',
    ],
    // Final question + direct WhatsApp reply box
    promise: {
      kicker: 'One Last Question',
      question: 'Will you stay with me forever? ❤️',
      placeholder: 'Write your reply here...',
      buttonLabel: 'Send on WhatsApp',
      // Your WhatsApp number in international format (no "+" or spaces)
      // Example for Sri Lanka (076 449 2047 -> 94764492047)
      whatsappNumber: '94764492047',
      messagePrefix: 'Will you stay with me forever? ❤️\n\nMy answer:\n',
      emptyHint: 'Please write a little reply before sending ❤️',
      missingNumberHint: 'Please set your WhatsApp number in src/js/config.js',
    },
    footer: 'Made with ❤️, just for you.',
  },
};
